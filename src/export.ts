import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {animation,neutral,takeSchema,type Take} from './motion';
import {robot,disposeObject} from './avatar';
export async function exportGlb(take:Take){
 takeSchema.parse(take);
 const avatar=robot();avatar.apply(neutral);
 try{const data=await new GLTFExporter().parseAsync(avatar.root,{binary:true,animations:[animation(take)],trs:true});if(!(data instanceof ArrayBuffer))throw Error('GLB export failed');return data;}
 finally{disposeObject(avatar.root);}
}
export function download(data:BlobPart,type:string,name:string){const url=URL.createObjectURL(new Blob([data],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);}
