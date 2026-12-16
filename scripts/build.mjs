import fs from 'node:fs';
import path from 'node:path';
import {Readable} from 'node:stream';
import {pipeline} from 'node:stream/promises';
const out='dist';fs.mkdirSync(path.join(out,'vendor','wasm'),{recursive:true});
for(const f of ['index.html','style.css','app.js'])fs.copyFileSync(f,path.join(out,f));
const base='node_modules/@mediapipe/tasks-vision';if(!fs.existsSync(base))throw Error('MediaPipe npm dependency missing');
fs.copyFileSync(path.join(base,'vision_bundle.mjs'),path.join(out,'vendor','vision_bundle.mjs'));
for(const f of fs.readdirSync(path.join(base,'wasm')))if(/\.(js|wasm)$/.test(f))fs.copyFileSync(path.join(base,'wasm',f),path.join(out,'vendor','wasm',f));
async function model(name,url){const dest=path.join(out,'vendor',name),local=path.join('vendor',name);if(fs.existsSync(local)){fs.copyFileSync(local,dest)}else{const c=new AbortController(),timer=setTimeout(()=>c.abort(),90000);try{const res=await fetch(url,{signal:c.signal});if(!res.ok||!res.body)throw Error(`${name} download HTTP ${res.status}`);await pipeline(Readable.fromWeb(res.body),fs.createWriteStream(dest))}finally{clearTimeout(timer)}}if(fs.statSync(dest).size<100000)throw Error('Model too small: '+name)}
await model('efficientdet_lite0.tflite','https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/float32/1/efficientdet_lite0.tflite');
await model('efficientdet_lite2.tflite','https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite2/float32/1/efficientdet_lite2.tflite');
await model('mobilenet_v3_small.tflite','https://storage.googleapis.com/mediapipe-models/image_embedder/mobilenet_v3_small/float32/1/mobilenet_v3_small.tflite');
console.log('V6.6.19a ReID feasibility build complete');
