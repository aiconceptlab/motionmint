import {cp,mkdir} from 'node:fs/promises';
await mkdir('public/wasm',{recursive:true});
await cp('node_modules/@mediapipe/tasks-vision/wasm','public/wasm',{recursive:true});
await cp('node_modules/@mediapipe/tasks-vision/LICENSE','public/wasm/LICENSE');
await cp('node_modules/@mediapipe/tasks-vision/NOTICE','public/wasm/NOTICE');
