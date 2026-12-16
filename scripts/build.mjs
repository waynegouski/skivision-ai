import fs from 'node:fs';
import path from 'node:path';
import {Readable} from 'node:stream';
import {pipeline} from 'node:stream/promises';
const out='dist';fs.mkdirSync(path.join(out,'vendor','wasm'),{recursive:true});
const files=['index.html','style.css','app.js','global-tracker.js','recovery.js','flow-tracker.js','skier-flow.js','gate-aware.js','gate-sequence.js','image-refine.js','clean-anchor.js','anchor-propagation.js','bidirectional-tracker.js','tail-recovery.js','multiview-tracker.js','weighted-fusion.js'];
for(const f of files)fs.copyFileSync(f,path.join(out,f));
const base='node_modules/@mediapipe/tasks-vision';
if(!fs.existsSync(base))throw Error('MediaPipe npm package missing; run npm install');
fs.copyFileSync(path.join(base,'vision_bundle.mjs'),path.join(out,'vendor','vision_bundle.mjs'));
for(const f of fs.readdirSync(path.join(base,'wasm')))if(/\.(wasm|js)$/.test(f))fs.copyFileSync(path.join(base,'wasm',f),path.join(out,'vendor','wasm',f));
async function model(name,url){const dest=path.join(out,'vendor',name),local=path.join('vendor',name);
 if(fs.existsSync(local)){fs.copyFileSync(local,dest);return}
 const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),90000);
 try{const res=await fetch(url,{signal:ctl.signal});if(!res.ok||!res.body)throw Error(`${name}: HTTP ${res.status}`);await pipeline(Readable.fromWeb(res.body),fs.createWriteStream(dest))}finally{clearTimeout(timer)}
 if(fs.statSync(dest).size<100000)throw Error(`${name} is too small`)}
await model('efficientdet_lite0.tflite','https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/float32/1/efficientdet_lite0.tflite');
await model('efficientdet_lite2.tflite','https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite2/float32/1/efficientdet_lite2.tflite');
console.log('V6.6.20 build complete');
