import fs from 'node:fs';
import path from 'node:path';
import {Readable} from 'node:stream';
import {pipeline} from 'node:stream/promises';
fs.mkdirSync('dist/vendor/wasm',{recursive:true});
const files=['index.html','style.css','app.js','global-tracker.js','recovery.js','flow-tracker.js','skier-flow.js','gate-aware.js','gate-sequence.js','image-refine.js','clean-anchor.js','anchor-propagation.js','bidirectional-tracker.js','tail-recovery.js','camera-motion.js','identity-reselect.js','identity-lock.js','appearance-recovery.js','occlusion-propagation.js','trajectory-overlay.js','gate-anchored.js'];
for(const f of files)fs.copyFileSync(f,path.join('dist',f));
const pkg='node_modules/@mediapipe/tasks-vision';
if(!fs.existsSync(pkg))throw Error('npm install required');
fs.copyFileSync(path.join(pkg,'vision_bundle.mjs'),'dist/vendor/vision_bundle.mjs');
for(const f of fs.readdirSync(path.join(pkg,'wasm')))if(f.endsWith('.wasm')||f.endsWith('.js'))fs.copyFileSync(path.join(pkg,'wasm',f),path.join('dist/vendor/wasm',f));
async function download(url,dest){const c=new AbortController(),timer=setTimeout(()=>c.abort(),120000);try{const r=await fetch(url,{signal:c.signal});if(!r.ok||!r.body)throw Error('Download failed '+r.status+' '+url);await pipeline(Readable.fromWeb(r.body),fs.createWriteStream(dest))}finally{clearTimeout(timer)}}
for(const [name,url] of [['efficientdet_lite0.tflite','https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/float32/1/efficientdet_lite0.tflite'],['efficientdet_lite2.tflite','https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite2/float16/latest/efficientdet_lite2.tflite']]){
 const dest='dist/vendor/'+name,local='vendor/'+name;
 if(fs.existsSync(local))fs.copyFileSync(local,dest);else await download(url,dest);
 if(fs.statSync(dest).size<100000)throw Error('Invalid model '+name);
}
if(fs.existsSync('vendor/opencv.js'))fs.copyFileSync('vendor/opencv.js','dist/vendor/opencv.js');else await download('https://docs.opencv.org/4.12.0/opencv.js','dist/vendor/opencv.js');
if(fs.statSync('dist/vendor/opencv.js').size<100000)throw Error('Invalid OpenCV.js');
console.log('SkiVision V6.7.6a gate-anchored tracking build');
