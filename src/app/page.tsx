'use client';
import {useEffect,useRef,useState} from 'react';
import {AudioLines,Camera,Film,Download,Play,Pause,Upload,RotateCcw,Move3d,ScanLine,StopCircle} from 'lucide-react';
import type {Take,Frame,Rotations,Landmark} from '../motion';
import {poseAt,neutral,takeSchema} from '../motion';
import {makeTracker,recordFrame,finish,seek,drawLandmarks} from '../pose';
import {download,exportGlb} from '../export';
import AvatarView from '../view';
const base=process.env.NEXT_PUBLIC_BASE_PATH||'';
type Phase='ready'|'loading'|'recording'|'processing'|'done';
export default function Studio(){
 const video=useRef<HTMLVideoElement>(null),overlay=useRef<HTMLCanvasElement>(null),fileUrl=useRef<string|null>(null),stream=useRef<MediaStream|null>(null),generation=useRef(0),phaseRef=useRef<Phase>('ready'),syncStart=useRef(0),currentPose=useRef<Rotations>(neutral);
 const [phase,setPhase]=useState<Phase>('ready'),[status,setStatus]=useState('Load the sample, a local video or your webcam.'),[source,setSource]=useState('CDC sample clip'),[mode,setMode]=useState<'sample'|'upload'|'camera'>('sample'),[take,setTake]=useState<Take|null>(null),[progress,setProgress]=useState(0),[playing,setPlaying]=useState(false),[time,setTime]=useState(0),[avatar,setAvatar]=useState('Original MINT-01'),[avatarUrl,setAvatarUrl]=useState<string|null>(null),[viewError,setViewError]=useState(''),[exporting,setExporting]=useState(false);
 const busy=phase==='loading'||phase==='recording'||phase==='processing';
 const landmarks=useRef<{t:number;points:Landmark[]}[]>([]);
 function showLandmarks(t:number){const list=landmarks.current;const frame=list.find(f=>f.t>=t+syncStart.current)??list.at(-1);if(frame&&overlay.current)drawLandmarks(overlay.current,frame.points);}
 function phaseTo(value:Phase){phaseRef.current=value;setPhase(value);}
 function stopCamera(){stream.current?.getTracks().forEach(t=>t.stop());stream.current=null;}
 function clearTake(){setTake(null);setPlaying(false);setTime(0);setProgress(0);currentPose.current=neutral;landmarks.current=[];overlay.current?.getContext('2d')?.clearRect(0,0,overlay.current.width,overlay.current.height);}
 useEffect(()=>()=>{generation.current++;stopCamera();if(fileUrl.current)URL.revokeObjectURL(fileUrl.current);},[]);
 useEffect(()=>{if(!take||!playing)return;let raf=0,start=performance.now()-time*1000;
 const tick=()=>{const t=Math.min(take.duration,(performance.now()-start)/1000);setTime(t);currentPose.current=poseAt(take,t);if(mode!=='camera')showLandmarks(t);if(t>=take.duration){setPlaying(false);video.current?.pause();return;}raf=requestAnimationFrame(tick);};raf=requestAnimationFrame(tick);return()=>cancelAnimationFrame(raf);
 // Start playback from the selected timeline position only.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[playing,take]);
 function resetInput(next:'sample'|'upload',file?:File){
  generation.current++;stopCamera();clearTake();phaseTo('ready');setMode(next);if(fileUrl.current)URL.revokeObjectURL(fileUrl.current);fileUrl.current=file?URL.createObjectURL(file):null;
  const v=video.current!;v.pause();v.srcObject=null;v.src=fileUrl.current??base+'/demo.mp4';v.load();setSource(file?file.name:'CDC sample clip');setStatus('Ready. Extract up to five seconds.');
 }
 async function startCamera(){
  if(!navigator.mediaDevices?.getUserMedia){setStatus('Camera requires HTTPS or localhost. You can upload a video instead.');return;}
  generation.current++;const id=generation.current;clearTake();phaseTo('loading');setStatus('Requesting camera permission…');
  try{const s=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:640},height:{ideal:480},facingMode:'user'},audio:false});if(id!==generation.current){s.getTracks().forEach(t=>t.stop());return;}stopCamera();stream.current=s;const v=video.current!;v.pause();v.removeAttribute('src');v.srcObject=s;await v.play();setMode('camera');setSource('Webcam');phaseTo('ready');setStatus('Frame your shoulders, elbows, wrists and hips, then capture.');}
  catch(e){if(id===generation.current){phaseTo('ready');setStatus('Camera unavailable. Check permissions or upload a video.');}}
 }
 async function capture(){
  if(busy)return;
  const id=++generation.current,v=video.current!,c=overlay.current!;clearTake();phaseTo('loading');setStatus('Loading MediaPipe Pose Landmarker…');
  let tracker:Awaited<ReturnType<typeof makeTracker>>|null=null;
  try{
   // Decode the bundled clip from a local Blob so seeking works even on static
   // hosts which do not support HTTP byte-range requests.
   if(mode==='sample'&&!fileUrl.current){
    const response=await fetch(base+'/demo.mp4');
    if(!response.ok)throw Error('Sample video could not load.');
    const blob=await response.blob();if(id!==generation.current)return;
    fileUrl.current=URL.createObjectURL(blob);
    await new Promise<void>((resolve,reject)=>{
     const timer=setTimeout(()=>reject(Error('Sample video could not decode.')),5000);
     v.addEventListener('loadeddata',()=>{clearTimeout(timer);resolve();},{once:true});
     v.src=fileUrl.current!;v.load();
    });
   }
   if(v.readyState<2)throw Error('Video is still loading. Try again.');
   tracker=await makeTracker();if(id!==generation.current)return;
   c.width=v.videoWidth;c.height=v.videoHeight;
   const frames:Frame[]=[];let attempted=0;
   const camera=mode==='camera';
   if(camera){if(!stream.current)throw Error('Enable the camera again.');await v.play();}
   else {v.pause();await seek(v,0);}
   phaseTo(camera?'recording':'processing');setStatus(camera?'Recording upper-body motion…':'Extracting pose landmarks…');const start=performance.now();
   const limit=camera?5:Math.min(5,v.duration);if(!Number.isFinite(limit)||limit<.5)throw Error('Choose a video at least half a second long.');
   for(let i=0;;i++){
    if(id!==generation.current)return;
    const t=camera?(performance.now()-start)/1000:i/15;
    if(t>=limit)break;
    if(!camera)await seek(v,t);
    if(id!==generation.current)return;
    const detected=recordFrame(tracker,v,c,t,Math.round(t*1000)+1,frames.at(-1)?.rotations);attempted++;
    if(detected.rotations){frames.push({t,rotations:detected.rotations});landmarks.current.push({t,points:detected.landmarks});currentPose.current=detected.rotations;}
    setProgress(Math.min(100,t/limit*100));
    await new Promise(r=>setTimeout(r,camera?45:0));
   }
   const result=takeSchema.parse(finish(frames,attempted,source));syncStart.current=frames[0].t;setTake(result);setProgress(100);currentPose.current=result.frames[0].rotations;setTime(0);phaseTo('done');setStatus(`${result.accepted}/${result.attempted} frames tracked · ${result.duration.toFixed(2)} s ready to replay.`);
   if(camera){v.pause();stopCamera();c.getContext('2d')?.clearRect(0,0,c.width,c.height);}else{await seek(v,syncStart.current);showLandmarks(0);}
  }catch(e){if(id===generation.current){phaseTo('ready');setStatus(e instanceof Error?e.message:'Tracking failed. Try another clip.');}}
  finally{tracker?.close();}
 }
 function cancel(){generation.current++;stopCamera();video.current?.pause();phaseTo('ready');setStatus('Capture cancelled.');setProgress(0);}
 function scrub(t:number){if(!take)return;setPlaying(false);video.current?.pause();setTime(t);currentPose.current=poseAt(take,t);if(mode!=='camera'&&video.current){video.current.currentTime=syncStart.current+t;showLandmarks(t);}}
 function play(){if(!take)return;if(playing){setPlaying(false);video.current?.pause();return;}let start=time;if(start>=take.duration-.01){start=0;setTime(0);currentPose.current=poseAt(take,0);}if(mode!=='camera'&&video.current){video.current.currentTime=syncStart.current+start;void video.current.play().catch(()=>{});}setPlaying(true);}
 async function saveGlb(){if(!take)return;setExporting(true);try{const data=await exportGlb(take);download(data,'model/gltf-binary','motionmint-animated.glb');setStatus('Animated MINT-01 GLB exported.');}catch(e){setStatus(e instanceof Error?e.message:'GLB export failed');}finally{setExporting(false);}}
 return <main className="studio"><header><a href="https://aiconceptlab.dev">AI CONCEPT LAB <span>// 3D LAB</span></a><span className="badge"><i/> LOCAL MOTION CAPTURE</span></header>
 <section className="intro"><div><p className="kicker">MOTION TO ANIMATION</p><h1>Motion<span>Mint.</span></h1><p>Move your body. Transfer the motion. Export your take.</p></div><div className="format"><Move3d size={20}/><span>UPPER BODY<br/><b>6 rotation tracks</b></span></div></section>
 <div className="steps"><span>01 <b>Capture</b></span><span>02 <b>Retarget</b></span><span className={take?'active':''}>03 <b>Export</b></span><span className="progress"><i style={{width:progress+'%'}}/></span></div>
 <div className="work"><section className="panel input"><div className="panelhead"><div><h2>Source movement</h2><p>{source} · {mode==='camera'?'live':'video'}</p></div><span className="tag">{phase==='recording'?'REC':busy?'PROCESSING':'INPUT'}</span></div><div className="video-frame"><video ref={video} src={base+'/demo.mp4'} playsInline muted preload="auto" onError={()=>setStatus('Video could not load. Try another MP4.')}/><canvas ref={overlay} className="overlay"/><div className="view-label"><ScanLine size={15}/> POSE LANDMARKS</div></div><div className="source-actions"><button disabled={busy} onClick={()=>resetInput('sample')}><Film size={16}/> Sample</button><label className={'button '+(busy?'disabled':'')}><Upload size={15}/> Upload video<input disabled={busy} hidden type="file" accept="video/*" onChange={e=>{const f=e.target.files?.[0];if(f&&f.size<=100*1024*1024)resetInput('upload',f);else if(f)setStatus('Choose a clip under 100 MB.');e.target.value='';}}/></label><button disabled={busy} onClick={()=>void startCamera()}><Camera size={16}/> Webcam</button></div><button className="primary capture" disabled={busy} onClick={()=>void capture()}><ScanLine size={18}/>{mode==='camera'?'Capture 5 seconds':'Extract 5-second take'}</button>{busy&&<button className="cancel" onClick={cancel}><StopCircle size={16}/> Cancel</button>}<small>Camera and local clips stay in your browser. The demo clip is a public-domain CDC excerpt.</small></section>
 <section className="panel avatar"><div className="panelhead"><div><h2>Retarget preview</h2><p>{avatar} · upper body</p></div><span className="tag cyan">3D VIEW</span></div><div className="avatar-frame"><AvatarView pose={currentPose} vrmUrl={avatarUrl} onError={setViewError}/><div className="view-label"><Move3d size={15}/> ORBIT TO INSPECT</div></div><div className="source-actions"><label className={'button '+(busy?'disabled':'')}><Upload size={15}/> Load VRM<input hidden disabled={busy} type="file" accept=".vrm" onChange={e=>{const f=e.target.files?.[0];if(f&&f.size<=40*1024*1024){if(avatarUrl)URL.revokeObjectURL(avatarUrl);setAvatarUrl(URL.createObjectURL(f));setAvatar(f.name);setViewError('');}else if(f)setViewError('Choose a VRM up to 40 MB.');}}/></label><button disabled={busy} onClick={()=>{if(avatarUrl)URL.revokeObjectURL(avatarUrl);setAvatarUrl(null);setAvatar('Original MINT-01');setViewError('');}}><RotateCcw size={15}/> Default rig</button></div>{viewError&&<span className="error">{viewError}</span>}<small>Original articulated humanoid · VRM preview using humanoid bone mapping. GLB export includes MINT-01.</small></section>
 <aside className="panel take"><div className="panelhead"><h2>Take inspector</h2><span className="tag">{take?'READY':'STANDBY'}</span></div><div className="metrics"><div><span>DURATION</span><strong>{take?take.duration.toFixed(2):'0.00'}<em> s</em></strong></div><div><span>TRACKED FRAMES</span><strong>{take?take.accepted:'—'}<em>{take?'/'+take.attempted:''}</em></strong></div></div><div className="track-list"><h3>Animation channels</h3>{['Spine','Head','Left upper arm','Left forearm','Right upper arm','Right forearm'].map(name=><div key={name}><span className={take?'ok':''}/>{name}<span>{take?'✓':'—'}</span></div>)}</div><div className="export"><button disabled={!take||exporting} onClick={()=>take&&download(JSON.stringify(take,null,2),'application/json','motionmint-take.json')}><Download size={16}/> Keyframes JSON</button><button className="primary" disabled={!take||exporting} onClick={()=>void saveGlb()}><Download size={16}/> Animated GLB</button></div><small>Upper-body rotations only. No finger capture or ground-contact solving.</small></aside></div>
 <section className="timeline"><div className="timeline-top"><button disabled={!take} onClick={play}>{playing?<Pause size={18}/>:<Play size={18}/>} {playing?'Pause':'Play take'}</button><span>{time.toFixed(2)} / {(take?.duration??0).toFixed(2)} s</span><span className="timeline-source">{take?take.source:'No take yet'}</span></div><input aria-label="Animation timeline" type="range" min={0} max={take?.duration??5} step=".01" value={time} disabled={!take} onChange={e=>scrub(+e.target.value)}/><div className="ticks"><span>0s</span><span>1s</span><span>2s</span><span>3s</span><span>4s</span><span>5s</span></div></section><div className="status" role="status"><AudioLines size={17}/>{status}</div></main>;
}
