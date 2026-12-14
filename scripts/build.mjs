import fs from 'node:fs';import path from 'node:path';import {Readable} from 'node:stream';import {pipeline} from 'node:stream/promises';
fs.mkdirSync('dist/vendor',{recursive:true});
for(const name of ['index.html','style.css','app.js','opencv-worker.js'])fs.copyFileSync(name,path.join('dist',name));
const source='vendor/opencv.js',dest='dist/vendor/opencv.js';
if(fs.existsSync(source))fs.copyFileSync(source,dest);
else{const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),90000);try{const res=await fetch('https://docs.opencv.org/4.12.0/opencv.js',{signal:controller.signal});if(!res.ok||!res.body)throw Error('OpenCV fetch HTTP '+res.status);await pipeline(Readable.fromWeb(res.body),fs.createWriteStream(dest))}finally{clearTimeout(timeout)}}
if(fs.statSync(dest).size<100000)throw Error('OpenCV.js file too small');console.log('Built dist/vendor/opencv.js:',fs.statSync(dest).size,'bytes');
