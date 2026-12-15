import fs from 'node:fs';import path from 'node:path';import {Readable} from 'node:stream';import {pipeline} from 'node:stream/promises';
fs.mkdirSync('dist/vendor',{recursive:true});for(const name of ['index.html','style.css','app.js','opencv-worker.js'])fs.copyFileSync(name,path.join('dist',name));
const source='vendor/opencv.js',dest='dist/vendor/opencv.js';
if(fs.existsSync(source))fs.copyFileSync(source,dest);
else{console.log('No local OpenCV.js; attempting official build-time download');const c=new AbortController(),timer=setTimeout(()=>c.abort(),90000);try{const r=await fetch('https://docs.opencv.org/4.12.0/opencv.js',{signal:c.signal});if(!r.ok||!r.body)throw Error('OpenCV download HTTP '+r.status);await pipeline(Readable.fromWeb(r.body),fs.createWriteStream(dest))}finally{clearTimeout(timer)}}
if(fs.statSync(dest).size<100000)throw Error('OpenCV.js too small');console.log('OpenCV.js ready',fs.statSync(dest).size,'bytes');
