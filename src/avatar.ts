import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {BONE_NAMES,type Rotations,type BoneName,neutral} from './motion';

export function robot(){
 const root=new T.Group();root.name='MINT-01';
 const bones={} as Record<BoneName,T.Bone>;
 const material=(color:string,metalness=.5,roughness=.32,emissive?:string)=>new T.MeshStandardMaterial({color,metalness,roughness,emissive,emissiveIntensity:emissive?.length?1.15:0});
 const shell=material('#c5d5dd',.72,.24),dark=material('#182631',.62,.31),mint=material('#54d6b7',.3,.22),glow=material('#76ffe2',.1,.3,'#25eac4'),visor=material('#142f3e',.86,.13),gold=material('#c3966c',.67,.29);
 function mesh(parent:T.Object3D,geometry:T.BufferGeometry,mat:T.Material,position:T.Vector3Tuple){const m=new T.Mesh(geometry,mat);m.position.set(...position);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
 function box(parent:T.Object3D,size:T.Vector3Tuple,position:T.Vector3Tuple,mat:T.Material,radius=.035){return mesh(parent,new RoundedBoxGeometry(...size,3,radius),mat,position);}
 function ball(parent:T.Object3D,radius:number,position:T.Vector3Tuple,mat:T.Material){return mesh(parent,new T.SphereGeometry(radius,24,16),mat,position);}
 function cyl(parent:T.Object3D,r1:number,r2:number,length:number,position:T.Vector3Tuple,mat:T.Material,rotate=0){const m=mesh(parent,new T.CylinderGeometry(r1,r2,length,24),mat,position);m.rotation.z=rotate;return m;}
 function bone(name:BoneName,parent:T.Object3D,pos:T.Vector3Tuple){const b=new T.Bone();b.name=name;b.position.set(...pos);parent.add(b);bones[name]=b;return b;}
 box(root,[.34,.19,.23],[0,.91,0],dark);
 box(root,[.28,.13,.245],[0,.96,.01],mint);
 for(const side of [-1,1]){
  const x=side*.095;
  ball(root,.09,[x,.81,0],dark);cyl(root,.075,.09,.32,[x,.64,0],shell);
  box(root,[.13,.19,.16],[x,.63,.035],shell);ball(root,.065,[x,.44,0],gold);
  cyl(root,.057,.085,.31,[x,.27,0],dark);box(root,[.14,.235,.17],[x,.26,.033],shell);
  box(root,[.15,.095,.25],[x,.065,.045],dark);box(root,[.12,.06,.21],[x,.09,.06],shell);
  box(root,[.11,.012,.08],[x,.11,.14],glow,.006);
 }
 const spine=bone('spine',root,[0,1.04,0]);
 cyl(spine,.11,.105,.18,[0,.02,0],dark);
 box(spine,[.37,.32,.25],[0,.22,0],shell,.07);
 box(spine,[.31,.20,.045],[0,.23,.139],dark,.027);
 box(spine,[.23,.035,.025],[0,.28,.169],glow,.012);
 for(const s of [-1,1]){box(spine,[.075,.23,.23],[s*.17,.19,0],mint);box(spine,[.08,.12,.02],[s*.12,.185,.16],gold,.015);}
 box(spine,[.17,.09,.03],[0,.12,.16],visor);
 cyl(spine,.075,.08,.135,[0,.42,0],dark);
 const head=bone('head',spine,[0,.47,0]);
 box(head,[.25,.25,.23],[0,.13,0],shell,.065);
 box(head,[.208,.105,.045],[0,.16,.12],visor,.033);
 box(head,[.144,.021,.022],[0,.17,.148],glow,.009);
 for(const s of [-1,1]){const e=cyl(head,.056,.056,.035,[s*.134,.13,0],mint,Math.PI/2);box(head,[.03,.055,.05],[s*.149,.13,0],dark);}
 box(head,[.085,.03,.025],[0,.073,.126],dark);
 for(const [name,s] of [['left',1],['right',-1]] as const){
  const upper=bone(`${name}UpperArm`,spine,[s*.245,.30,0]);
  ball(upper,.087,[0,0,0],dark);
  box(upper,[.15,.18,.17],[s*.06,.018,0],shell,.045);
  cyl(upper,.053,.065,.24,[s*.17,0,0],dark,Math.PI/2);
  box(upper,[.19,.105,.13],[s*.16,0,.014],shell,.025);
  box(upper,[.095,.02,.025],[s*.16,.05,.067],glow,.007);
  const lower=bone(`${name}LowerArm`,upper,[s*.29,0,0]);
  ball(lower,.068,[0,0,0],gold);
  cyl(lower,.047,.07,.21,[s*.13,0,0],dark,Math.PI/2);
  box(lower,[.195,.12,.13],[s*.13,0,0],mint,.035);
  box(lower,[.13,.035,.035],[s*.13,.045,.05],shell,.012);
  box(lower,[.102,.075,.09],[s*.275,0,0],dark,.02);
  for(let f=0;f<3;f++)box(lower,[.053,.017,.02],[s*.326,-.025+f*.025,.006],shell,.006);
 }
 function apply(r:Rotations){for(const name of BONE_NAMES)bones[name].quaternion.fromArray(r[name]);}
 apply(neutral);return{root,bones,apply};
}
export function disposeObject(object:T.Object3D){object.traverse(node=>{if(node instanceof T.Mesh){node.geometry.dispose();for(const mat of Array.isArray(node.material)?node.material:[node.material]){mat.dispose();}}});}
