import {test} from 'node:test';
import assert from 'node:assert/strict';
import {retarget,poseAt,animation,neutral,takeSchema,type Landmark,type Take} from '../src/motion';
function points(){const p=Array.from({length:33},()=>({x:0,y:0,z:0,visibility:1} satisfies Landmark));p[11]={x:.2,y:-.5,z:0,visibility:1};p[12]={x:-.2,y:-.5,z:0,visibility:1};p[23]={x:.1,y:0,z:0,visibility:1};p[24]={x:-.1,y:0,z:0,visibility:1};p[13]={x:.5,y:-.5,z:0,visibility:1};p[15]={x:.7,y:-.5,z:0,visibility:1};p[14]={x:-.5,y:-.5,z:0,visibility:1};p[16]={x:-.7,y:-.5,z:0,visibility:1};return p;}
test('T-pose maps to identity rotations',()=>{const r=retarget(points())!;assert.ok(Math.abs(r.leftUpperArm[3]-1)<.00001);assert.ok(Math.abs(r.rightLowerArm[3]-1)<.00001)});
test('raising an arm changes the correct track',()=>{const p=points();p[13].y=-.8;p[15].y=-1;assert.notDeepEqual(retarget(p)?.leftUpperArm,neutral.leftUpperArm);assert.deepEqual(retarget(p)?.rightUpperArm,neutral.rightUpperArm)});
test('rejects low visibility',()=>{const p=points();p[15].visibility=.1;assert.equal(retarget(p),null)});
test('clip has six quaternion channels and validates timeline',()=>{const frames=Array.from({length:9},(_,i)=>({t:i/8,rotations:neutral}));const take:Take={version:1,source:'test',duration:1,frames,attempted:9,accepted:9};assert.equal(takeSchema.safeParse(take).success,true);assert.equal(animation(take).tracks.length,6);assert.deepEqual(poseAt(take,.5),neutral)});
