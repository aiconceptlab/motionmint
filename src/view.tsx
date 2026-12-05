'use client';
import {useEffect,useRef,type MutableRefObject} from 'react';
import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {VRMLoaderPlugin,VRMUtils,type VRM,type VRMHumanBoneName} from '@pixiv/three-vrm';
import {robot,disposeObject} from './avatar';
import {BONE_NAMES,type Rotations} from './motion';
export default function AvatarView({pose,vrmUrl,onError}:{pose:MutableRefObject<Rotations>;vrmUrl:string|null;onError:(s:string)=>void}){
 const host=useRef<HTMLDivElement>(null),sceneRef=useRef<T.Scene|null>(null),rig=useRef<ReturnType<typeof robot>|null>(null),current=useRef<VRM|null>(null);
 useEffect(()=>{
  const el=host.current!;let renderer:T.WebGLRenderer;
  try{renderer=new T.WebGLRenderer({antialias:true,alpha:false});}catch{onError('WebGL is unavailable. Motion keyframes can still be exported.');return;}
  const scene=new T.Scene();scene.background=new T.Color('#111e2a');scene.fog=new T.Fog('#111e2a',6,12);sceneRef.current=scene;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.75));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.35;el.appendChild(renderer.domElement);
  const camera=new T.PerspectiveCamera(36,1,.05,30);camera.position.set(.56,1.42,3.38);
  const controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,.98,0);controls.enableDamping=true;controls.minDistance=2;controls.maxDistance=7;controls.update();
  scene.add(new T.HemisphereLight('#d5faff','#253e4a',2.2));
  const key=new T.DirectionalLight('#fff0d4',3.3);key.position.set(3,5,4);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-3;key.shadow.camera.right=3;key.shadow.camera.top=3;key.shadow.camera.bottom=-3;scene.add(key);
  const rim=new T.DirectionalLight('#6cdfff',2.8);rim.position.set(-4,2,-3);scene.add(rim);
  const floor=new T.Mesh(new T.PlaneGeometry(200,200),new T.MeshStandardMaterial({color:'#162936',roughness:.72}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
  const disk=new T.Mesh(new T.CylinderGeometry(.87,.94,.045,80),new T.MeshStandardMaterial({color:'#253e4d',metalness:.67,roughness:.36}));disk.position.y=-.018;disk.receiveShadow=true;scene.add(disk);
  const ring=new T.Mesh(new T.TorusGeometry(.87,.013,8,90),new T.MeshBasicMaterial({color:'#73f7d7'}));ring.rotation.x=-Math.PI/2;ring.position.y=.008;scene.add(ring);
  const grid=new T.GridHelper(12,24,'#315767','#203643');grid.position.y=-.045;scene.add(grid);
  const avatar=robot();rig.current=avatar;scene.add(avatar.root);
  const resize=()=>{const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();};const observer=new ResizeObserver(resize);observer.observe(el);resize();
  const clock=new T.Clock();
  renderer.setAnimationLoop(()=>{const delta=Math.min(.1,clock.getDelta());if(current.current){const vrm=current.current;for(const name of BONE_NAMES)vrm.humanoid.getNormalizedBoneNode(name as VRMHumanBoneName)?.quaternion.fromArray(pose.current[name]);vrm.update(delta);}else avatar.apply(pose.current);controls.update();renderer.render(scene,camera);});
  return()=>{observer.disconnect();renderer.setAnimationLoop(null);controls.dispose();if(current.current){VRMUtils.deepDispose(current.current.scene);current.current=null;}disposeObject(scene);renderer.dispose();renderer.domElement.remove();sceneRef.current=null;rig.current=null;};
 },[pose,onError]);
 useEffect(()=>{
  const scene=sceneRef.current,avatar=rig.current;if(!scene||!avatar)return;
  let cancelled=false;
  if(current.current){scene.remove(current.current.scene);VRMUtils.deepDispose(current.current.scene);current.current=null;}
  avatar.root.visible=true;
  if(!vrmUrl)return;
  const loader=new GLTFLoader();loader.register(parser=>new VRMLoaderPlugin(parser));
  loader.loadAsync(vrmUrl).then(gltf=>{const vrm=gltf.userData.vrm as VRM|undefined;if(!vrm)throw Error('This file does not contain a VRM humanoid.');if(cancelled){VRMUtils.deepDispose(vrm.scene);return;}VRMUtils.rotateVRM0(vrm);const box=new T.Box3().setFromObject(vrm.scene);const height=box.max.y-box.min.y;if(Number.isFinite(height)&&height>0){vrm.scene.scale.setScalar(1.77/height);vrm.scene.position.y=-box.min.y*1.77/height;}scene.add(vrm.scene);current.current=vrm;avatar.root.visible=false;onError('');}).catch(e=>{if(!cancelled)onError(e instanceof Error?e.message:'VRM could not be loaded');});
  return()=>{cancelled=true;};
 },[vrmUrl,onError]);
 return <div ref={host} className="three-view" aria-label="3D animated humanoid"/>;
}
