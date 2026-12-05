import type {PoseLandmarker,PoseLandmarkerResult} from '@mediapipe/tasks-vision';
import {retarget,type Frame,type Take,type Rotations,type Landmark} from './motion';
const base=process.env.NEXT_PUBLIC_BASE_PATH||'';
export async function makeTracker():Promise<PoseLandmarker>{
 const {FilesetResolver,PoseLandmarker}=await import('@mediapipe/tasks-vision');
 const resolver=await FilesetResolver.forVisionTasks(base+'/wasm');
 const opts={baseOptions:{modelAssetPath:base+'/models/pose_landmarker_lite.task',delegate:'CPU' as const},runningMode:'VIDEO' as const,numPoses:1,minPoseDetectionConfidence:.45,minPosePresenceConfidence:.45,minTrackingConfidence:.45};
 return PoseLandmarker.createFromOptions(resolver,opts);
}
const connections=[[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24],[7,8]];
export function drawPose(canvas:HTMLCanvasElement,result:PoseLandmarkerResult){
 drawLandmarks(canvas,result.landmarks[0]??[]);
}
export function drawLandmarks(canvas:HTMLCanvasElement,p:Landmark[]){
 const ctx=canvas.getContext('2d');if(!ctx)return;
 ctx.clearRect(0,0,canvas.width,canvas.height);
 if(!p.length)return;
 ctx.lineWidth=3;ctx.strokeStyle='#65ffcf';ctx.fillStyle='#ffcb83';
 for(const [a,b] of connections){if(!p[a]||!p[b]||(p[a].visibility??1)<.4||(p[b].visibility??1)<.4)continue;ctx.beginPath();ctx.moveTo(p[a].x*canvas.width,p[a].y*canvas.height);ctx.lineTo(p[b].x*canvas.width,p[b].y*canvas.height);ctx.stroke();}
 for(const i of [0,7,8,11,12,13,14,15,16,23,24]){if(!p[i]||(p[i].visibility??1)<.4)continue;ctx.beginPath();ctx.arc(p[i].x*canvas.width,p[i].y*canvas.height,4.2,0,Math.PI*2);ctx.fill();}
}
export function recordFrame(tracker:PoseLandmarker,video:HTMLVideoElement,canvas:HTMLCanvasElement,time:number,stamp:number,previous?:Rotations){
 const result=tracker.detectForVideo(video,stamp);
 drawPose(canvas,result);
 return {rotations:retarget(result.worldLandmarks[0]??[],previous),landmarks:result.landmarks[0]??[]};
}
export function finish(frames:Frame[],attempted:number,source:string):Take{
 if(frames.length<8||frames.length/attempted<.55)throw Error('Too few reliable upper-body frames. Keep your shoulders, elbows, wrists and hips visible and try again.');
 const start=frames[0].t,normalized=frames.map(f=>({t:f.t-start,rotations:f.rotations}));
 return {version:1,source,duration:normalized.at(-1)!.t,frames:normalized,accepted:normalized.length,attempted};
}
export async function seek(video:HTMLVideoElement,time:number){
 if(Math.abs(video.currentTime-time)<.001&&video.readyState>=2)return;
 await new Promise<void>((resolve,reject)=>{
  const timer=setTimeout(()=>{cleanup();reject(Error('Video could not seek. Try a short MP4.'));},5000);
  const done=()=>{cleanup();resolve();};
  function cleanup(){clearTimeout(timer);video.removeEventListener('seeked',done);}
  video.addEventListener('seeked',done,{once:true});video.currentTime=time;
 });
}
