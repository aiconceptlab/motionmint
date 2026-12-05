import {Matrix4,Quaternion,Vector3,AnimationClip,QuaternionKeyframeTrack} from 'three';
import {z} from 'zod';
export const BONE_NAMES=['spine','head','leftUpperArm','leftLowerArm','rightUpperArm','rightLowerArm'] as const;
export type BoneName=typeof BONE_NAMES[number];
type Q=[number,number,number,number];
export type Rotations=Record<BoneName,Q>;
export type Frame={t:number;rotations:Rotations};
export type Landmark={x:number;y:number;z:number;visibility?:number};
export type Take={version:1;source:string;duration:number;frames:Frame[];attempted:number;accepted:number};
const qSchema=z.tuple([z.number(),z.number(),z.number(),z.number()]);
export const takeSchema=z.object({version:z.literal(1),source:z.string().max(200),duration:z.number().min(.2).max(5.2),attempted:z.number().int().positive(),accepted:z.number().int().positive(),frames:z.array(z.object({t:z.number().min(0).max(5.2),rotations:z.object(Object.fromEntries(BONE_NAMES.map(n=>[n,qSchema])) as Record<BoneName,typeof qSchema>)})).min(8).max(180)}).superRefine((take,ctx)=>{
 if(take.frames.some((f,i)=>i>0&&f.t<=take.frames[i-1].t)||take.frames[0].t!==0||Math.abs(take.frames.at(-1)!.t-take.duration)>.001||take.accepted!==take.frames.length||take.accepted>take.attempted)ctx.addIssue({code:'custom',message:'Invalid timeline'});
 for(const f of take.frames)for(const n of BONE_NAMES)if(Math.abs(Math.hypot(...f.rotations[n])-1)>.01)ctx.addIssue({code:'custom',message:'Invalid rotation'});
});
const v=(p:Landmark)=>new Vector3(p.x,-p.y,-p.z);
const quality=(landmarks:Landmark[],ids:number[])=>ids.every(i=>landmarks[i]&&Number.isFinite(landmarks[i].x)&&Number.isFinite(landmarks[i].y)&&Number.isFinite(landmarks[i].z)&&(landmarks[i].visibility??1)>.4);
const midpoint=(a:Vector3,b:Vector3)=>a.clone().add(b).multiplyScalar(.5);
const arr=(q:Quaternion):Q=>q.toArray() as Q;
const axis=(sign:number)=>new Vector3(sign,0,0);
function basis(horizontal:Vector3,up:Vector3){
 if(horizontal.lengthSq()<1e-8||up.lengthSq()<1e-8)return null;
 const x=horizontal.normalize(),z=x.clone().cross(up).normalize();
 if(z.lengthSq()<1e-8)return null;
 const y=z.clone().cross(x).normalize();
 return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x,y,z));
}
export function retarget(points:Landmark[],previous?:Rotations):Rotations|null{
 if(!quality(points,[11,12,13,14,15,16,23,24]))return null;
 const p=points.map(v);
 const torso=basis(p[11].clone().sub(p[12]),midpoint(p[11],p[12]).sub(midpoint(p[23],p[24])));
 if(!torso)return null;
 let head=new Quaternion();
 if(quality(points,[0,7,8])){
  const across=p[7].clone().sub(p[8]);
  const headUp=midpoint(p[7],p[8]).sub(p[0]); // nose is below eye/ear midpoint
  const headWorld=basis(across,headUp);
  if(headWorld){head=torso.clone().invert().multiply(headWorld);if(head.angleTo(new Quaternion())>1.0)head.identity();}
 }
 const result={spine:arr(torso),head:arr(head)} as Rotations;
 for(const [side,sign,s,e,w] of [['left',1,11,13,15],['right',-1,12,14,16]] as const){
  const upper=p[e].clone().sub(p[s]),lower=p[w].clone().sub(p[e]);
  if(upper.lengthSq()<1e-8||lower.lengthSq()<1e-8)return null;
  upper.normalize().applyQuaternion(torso.clone().invert());
  const uq=new Quaternion().setFromUnitVectors(axis(sign),upper);
  lower.normalize().applyQuaternion(torso.clone().multiply(uq).invert());
  const lq=new Quaternion().setFromUnitVectors(axis(sign),lower);
  result[`${side}UpperArm`]=arr(uq);
  result[`${side}LowerArm`]=arr(lq);
 }
 if(previous)for(const n of BONE_NAMES)result[n]=arr(new Quaternion(...previous[n]).slerp(new Quaternion(...result[n]),.46));
 return result;
}
export function poseAt(take:Take,time:number):Rotations {
 const frames=take.frames;
 if(time<=0)return frames[0].rotations;
 const i=frames.findIndex(f=>f.t>=time);
 if(i<0)return frames.at(-1)!.rotations;
 const a=frames[i-1],b=frames[i],alpha=(time-a.t)/(b.t-a.t);
 return Object.fromEntries(BONE_NAMES.map(name=>[name,arr(new Quaternion(...a.rotations[name]).slerp(new Quaternion(...b.rotations[name]),alpha))])) as Rotations;
}
export function animation(take:Take){
 return new AnimationClip('MotionMint upper body',take.duration,BONE_NAMES.map(name=>new QuaternionKeyframeTrack(name+'.quaternion',take.frames.map(f=>f.t),take.frames.flatMap(f=>f.rotations[name]))));
}
export const neutral=Object.fromEntries(BONE_NAMES.map(n=>[n,[0,0,0,1]])) as Rotations;
