import fs from 'node:fs';import path from 'node:path';import {Readable} from 'node:stream';import {pipeline} from 'node:stream/promises';
fs.mkdirSync('dist/vendor/wasm',{recursive:true});
for(const n of ['index.html','style.css','app.js','opencv-worker.js'])fs.copyFileSync(n,path.join('dist',n));
const pkg='node_modules/@mediapipe/tasks-vision';
if(!fs.existsSync(pkg))throw Error('Run npm install first');
fs.copyFileSync(path.join(pkg,'vision_bundle.mjs'),'dist/vendor/vision_bundle.mjs');
for(const f of fs.readdirSync(path.join(pkg,'wasm')))if(f.endsWith('.wasm')||f.endsWith('.js'))fs.copyFileSync(path.join(pkg,'wasm',f),path.join('dist/vendor/wasm',f));
async function download(url,dest){const c=new AbortController(),timer=setTimeout(()=>c.abort(),90000);try{const r=await fetch(url,{signal:c.signal});if(!r.ok||!r.body)throw Error(`${url} HTTP ${r.status}`);await pipeline(Readable.fromWeb(r.body),fs.createWriteStream(dest))}finally{clearTimeout(timer)}}
if(fs.existsSync('vendor/opencv.js'))fs.copyFileSync('vendor/opencv.js','dist/vendor/opencv.js');else await download('https://docs.opencv.org/4.12.0/opencv.js','dist/vendor/opencv.js');
if(fs.existsSync('vendor/selfie_segmenter.tflite'))fs.copyFileSync('vendor/selfie_segmenter.tflite','dist/vendor/selfie_segmenter.tflite');else await download('https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite','dist/vendor/selfie_segmenter.tflite');
for(const file of ['dist/vendor/opencv.js','dist/vendor/selfie_segmenter.tflite'])if(fs.statSync(file).size<100000)throw Error(`Invalid model asset: ${file}`);
console.log('V5.3 build ready: OpenCV.js, MediaPipe WASM and segmentation model');
