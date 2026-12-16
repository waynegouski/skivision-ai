'use strict';
import {FilesetResolver,ImageSegmenter} from './vendor/vision_bundle.mjs';
import {Tracker} from './tracker.js';
import {enhanceSkierMask} from './equipment.js';
const $=id=>document.getElementById(id),W=640,H=360,OW=1280,OH=720;
const A=document.createElement('video'),B=document.createElement('video');
[A,B].forEach(v=>{v.muted=true;v.playsInline=true;v.preload='auto'});
const canvas=$('canvas'),ctx=canvas.getContext('2d');
const sample=document.createElement('canvas');sample.width=W;sample.height=H;
const sc=sample.getContext('2d',{willReadFrequently:true});
const tracker=new Tracker(W,H);
let worker=null,seg=null,cvReady=false,segReady=false,pending=null,seq=0,urls=[null,null];
let frames=[],config=null,analyzing=false,cancel=false,playing=false,raf=0,clock=0,pausedAt=0;
let recording=null,recordURL=null,exportCancelled=false;
let lastGoodMask=null,missingMaskFrames=0;
const set=(id,s)=>$(id).textContent=s;
function controls(){const ok=cvReady&&segReady&&Number.isFinite(A.duration)&&Number.isFinite(B.duration);$('analyze').disabled=!ok;$('preview').disabled=!frames.length;$('generate').disabled=!frames.length}
function models(){set('models',cvReady&&segReady?'✅ OpenCV 和 MediaPipe 已就绪':cvReady?'OpenCV 已就绪，等待 MediaPipe':segReady?'MediaPipe 已就绪，等待 OpenCV':'模型加载中...')}
function workerInit(){const w=new Worker('./opencv-worker.js');worker=w;w.onmessage=e=>{const m=e.data;if(m.type==='ready'){cvReady=true;models();controls()}else if(m.type==='error'){set('models','OpenCV: '+m.message);if(pending){pending.reject(Error(m.message));pending=null}}else if(m.type==='result'&&pending?.id===m.id){const p=pending;pending=null;p.resolve(m)}};w.onerror=e=>set('models','Worker: '+e.message)}
async function segInit(){try{const f=await FilesetResolver.forVisionTasks('./vendor/wasm');seg=await ImageSegmenter.createFromOptions(f,{baseOptions:{modelAssetPath:'./vendor/selfie_segmenter.tflite',delegate:'CPU'},runningMode:'IMAGE',outputConfidenceMasks:true,outputCategoryMask:false});segReady=true;models();controls()}catch(e){set('models','MediaPipe: '+e.message)}}
function upload(id,v,i){$(id).addEventListener('change',()=>{const f=$(id).files?.[0];if(!f)return;if(urls[i])URL.revokeObjectURL(urls[i]);urls[i]=URL.createObjectURL(f);v.src=urls[i];v.load();frames=[];config=null;stopPlayback();controls();v.onloadedmetadata=()=>{set(i?'infoB':'infoA',`${f.name} · ${v.duration.toFixed(2)}s`);controls()};v.onerror=()=>set(i?'infoB':'infoA','视频解码失败：'+v.error?.code)})}
upload('fileA',A,0);upload('fileB',B,1);
function params(){const x=Number($('startA').value),y=Number($('startB').value),fps=Math.max(2,Math.min(15,Math.round(Number($('fps').value)||5))),confidence=Math.max(.1,Math.min(.9,Number($('confidence').value)||.4)),requested=Number($('duration').value);if(!Number.isFinite(A.duration)||!Number.isFinite(B.duration)||![x,y].every(Number.isFinite)||x<0||y<0)return null;const available=Math.min(A.duration-x,B.duration-y)-.08;if(available<=0)return null;return {x,y,fps,confidence,duration:requested>0?Math.min(requested,available):available}}
function seek(v,t){return new Promise((resolve,reject)=>{if(Math.abs(v.currentTime-t)<.012&&v.readyState>=2)return resolve();let done=false;const finish=()=>{if(done)return;done=true;clearTimeout(timer);v.removeEventListener('seeked',finish);resolve()};v.addEventListener('seeked',finish);const timer=setTimeout(()=>{v.removeEventListener('seeked',finish);reject(Error('视频定位超时'))},5000);v.currentTime=t})}
function grab(v){sc.drawImage(v,0,0,W,H);return sc.getImageData(0,0,W,H)}
function maskFrom(img,threshold){const tmp=document.createElement('canvas');tmp.width=W;tmp.height=H;tmp.getContext('2d').putImageData(img,0,0);const r=seg.segment(tmp);try{const mask=r.confidenceMasks?.[0];if(!mask)throw Error('No person confidence mask');const vals=mask.getAsFloat32Array(),mw=mask.width,mh=mask.height,rgba=new Uint8ClampedArray(mw*mh*4);for(let i=0;i<vals.length;i++){const j=i*4;rgba[j]=rgba[j+1]=rgba[j+2]=255;rgba[j+3]=Math.round(255*Math.max(0,Math.min(1,(vals[i]-threshold)/.18)))}const sm=document.createElement('canvas');sm.width=mw;sm.height=mh;sm.getContext('2d').putImageData(new ImageData(rgba,mw,mh),0,0);const big=document.createElement('canvas');big.width=W;big.height=H;big.getContext('2d').drawImage(sm,0,0,W,H);const d=big.getContext('2d').getImageData(0,0,W,H).data,out=new Uint8Array(W*H);for(let i=0;i<out.length;i++)out[i]=d[i*4+3];return out}finally{r.close?.()}}
function match(a,b){return new Promise((resolve,reject)=>{const id=++seq;pending={id,resolve,reject};const aa=new Uint8Array(a.data),bb=new Uint8Array(b.data);worker.postMessage({type:'match',id,w:W,h:H,a:aa.buffer,b:bb.buffer},[aa.buffer,bb.buffer]);setTimeout(()=>{if(pending?.id===id){pending=null;reject(Error('配准超时'))}},16000)})}
function project(h,x,y){const d=h[6]*x+h[7]*y+h[8];return Math.abs(d)<1e-8?null:[(h[0]*x+h[1]*y+h[2])/d,(h[3]*x+h[4]*y+h[5])/d]}
function triangle(g,src,dst,layer){const [a,b,c]=src,[u,v,z]=dst,den=a[0]*(b[1]-c[1])+b[0]*(c[1]-a[1])+c[0]*(a[1]-b[1]);if(Math.abs(den)<1e-6)return;const ax=(u[0]*(b[1]-c[1])+v[0]*(c[1]-a[1])+z[0]*(a[1]-b[1]))/den,ay=(u[1]*(b[1]-c[1])+v[1]*(c[1]-a[1])+z[1]*(a[1]-b[1]))/den,bx=(u[0]*(c[0]-b[0])+v[0]*(a[0]-c[0])+z[0]*(b[0]-a[0]))/den,by=(u[1]*(c[0]-b[0])+v[1]*(a[0]-c[0])+z[1]*(b[0]-a[0]))/den;g.save();g.beginPath();g.moveTo(...u);g.lineTo(...v);g.lineTo(...z);g.closePath();g.clip();g.setTransform(ax,ay,bx,by,u[0]-ax*a[0]-bx*a[1],u[1]-ay*a[0]-by*a[1]);g.drawImage(layer,0,0);g.restore()}
// Local high-resolution segmentation: use the last tracked region as a crop,
// while periodically running the full-frame model to recover lost targets.
function cropMaskFrom(frame, box, confidence) {
  if(!box)return maskFrom(frame,confidence);
  const [x0,y0,x1,y1]=box, bw=Math.max(18,x1-x0+1),bh=Math.max(24,y1-y0+1);
  const left=Math.max(0,Math.floor(x0-bw*.25)),right=Math.min(W,Math.ceil(x1+bw*.25));
  const top=Math.max(0,Math.floor(y0-bh*.20)),bottom=Math.min(H,Math.ceil(y1+bh*.40));
  if(right-left<10||bottom-top<10)return maskFrom(frame,confidence);
  const src=document.createElement('canvas');src.width=W;src.height=H;
  src.getContext('2d').putImageData(frame,0,0);
  const crop=document.createElement('canvas');crop.width=384;crop.height=384;
  crop.getContext('2d').drawImage(src,left,top,right-left,bottom-top,0,0,384,384);
  const result=seg.segment(crop);
  try {
    const conf=result.confidenceMasks?.[0];if(!conf)return maskFrom(frame,confidence);
    const values=conf.getAsFloat32Array(),mw=conf.width,mh=conf.height;
    const raw=new Uint8ClampedArray(mw*mh*4);
    for(let i=0;i<values.length;i++){
      const k=i*4;raw[k]=raw[k+1]=raw[k+2]=255;
      raw[k+3]=Math.round(255*Math.max(0,Math.min(1,(values[i]-confidence)/.18)));
    }
    const mc=document.createElement('canvas');mc.width=mw;mc.height=mh;
    mc.getContext('2d').putImageData(new ImageData(raw,mw,mh),0,0);
    const full=document.createElement('canvas');full.width=W;full.height=H;
    full.getContext('2d').drawImage(mc,left,top,right-left,bottom-top);
    const pixels=full.getContext('2d').getImageData(0,0,W,H).data;
    const mask=new Uint8Array(W*H);for(let i=0;i<mask.length;i++)mask[i]=pixels[i*4+3];
    return mask;
  } finally {result.close?.()}
}
function stabilizeSkierMask(current, trackedState) {
  const hasMask=current.some(v=>v>110);
  if(hasMask){
    missingMaskFrames=0;
    // Temporal alpha smoothing: retain weak body/leg pixels for two frames.
    const out=new Uint8Array(current.length);
    for(let i=0;i<out.length;i++)out[i]=lastGoodMask?Math.max(current[i],Math.round(lastGoodMask[i]*.35)):current[i];
    lastGoodMask=new Uint8Array(out);
    return {mask:out,state:'detected'};
  }
  missingMaskFrames++;
  if(lastGoodMask && missingMaskFrames<=2 && trackedState!=='jump_rejected'){
    // Use CURRENT B frame pixels through a decaying last-known mask.
    // This is an explicitly marked fallback, not reliable motion tracking.
    const factor=missingMaskFrames===1?.45:.20;
    return {mask:Uint8Array.from(lastGoodMask,v=>Math.round(v*factor)),state:'temporary_fallback'};
  }
  return {mask:new Uint8Array(current.length),state:'missing'};
}
function mappedLayer(b,mask,h){const output=document.createElement('canvas');output.width=W;output.height=H;if(!h)return output;const layer=document.createElement('canvas');layer.width=W;layer.height=H;const l=layer.getContext('2d');l.putImageData(b,0,0);const raw=new Uint8ClampedArray(W*H*4);for(let i=0;i<mask.length;i++){raw[i*4]=raw[i*4+1]=raw[i*4+2]=255;raw[i*4+3]=mask[i]}const mc=document.createElement('canvas');mc.width=W;mc.height=H;mc.getContext('2d').putImageData(new ImageData(raw,W,H),0,0);l.globalCompositeOperation='destination-in';l.drawImage(mc,0,0);l.globalCompositeOperation='source-over';const g=output.getContext('2d'),n=8;for(let y=0;y<n;y++)for(let x=0;x<n;x++){const p=[[x*W/n,y*H/n],[(x+1)*W/n,y*H/n],[(x+1)*W/n,(y+1)*H/n],[x*W/n,(y+1)*H/n]],q=p.map(v=>project(h,...v));if(q.some(v=>!v))continue;triangle(g,[p[0],p[1],p[2]],[q[0],q[1],q[2]],layer);triangle(g,[p[0],p[2],p[3]],[q[0],q[2],q[3]],layer)}return output}
function draw(i){if(!frames.length)return;const f=frames[Math.max(0,Math.min(frames.length-1,i))];ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,OW,OH);ctx.drawImage(f,0,0)}
function stopPlayback(){playing=false;cancelAnimationFrame(raf)}
$('analyze').onclick=async()=>{const p=params();if(!p||analyzing){set('status','请确认两个视频已加载且时间有效');return}stopPlayback();analyzing=true;cancel=false;frames=[];config=p;pausedAt=0;tracker.reset();lastGoodMask=null;missingMaskFrames=0;let previous=null,ok=0;controls();const total=Math.max(1,Math.ceil(p.duration*p.fps));try{for(let i=0;i<total;i++){if(cancel)break;const t=i/p.fps;await Promise.all([seek(A,p.x+t),seek(B,p.y+t)]);const a=grab(A),b=grab(B),predicted=tracker.predict(),raw=(predicted&&tracker.misses===0&&i%4!==0)?cropMaskFrom(b,predicted,p.confidence):maskFrom(b,p.confidence),tracked=tracker.update(raw),enhanced=enhanceSkierMask(tracked.mask,b,tracked.box,previous,W,H,{pad:10,motionThreshold:36});previous=b;const stabilized=stabilizeSkierMask(enhanced.mask,tracked.state);const m=await match(a,b);const layer=m.ok?mappedLayer(b,stabilized.mask,m.H):null;const frame=document.createElement('canvas');frame.width=OW;frame.height=OH;const g=frame.getContext('2d');g.drawImage(A,0,0,OW,OH);if(layer)g.drawImage(layer,0,0,OW,OH);frames.push(frame);if(m.ok)ok++;$('progress').value=Math.round((i+1)/total*100);set('status',`已分析 ${i+1}/${total} 帧；配准成功 ${ok} 帧`);await new Promise(r=>setTimeout(r,0))}}catch(e){set('status','分析中断：'+e.message)}finally{analyzing=false;controls();if(frames.length)draw(0);set('status',`追踪统计：${tracker.stats().detected}/${tracker.stats().frames} 帧，最长漏检 ${tracker.stats().longestMiss} 帧，拒绝跳变 ${tracker.stats().switchRejects} 次`);set('exportStatus',frames.length?`已生成 ${frames.length} 帧合成画面，可预览或生成视频。`:'尚无可用合成画面')}};
$('cancel').onclick=()=>{cancel=true};
function tick(now){if(!playing)return;const t=(now-clock)/1000+pausedAt;draw(Math.floor(t*config.fps));if(t>=(frames.length-1)/config.fps){stopPlayback();pausedAt=0;return}raf=requestAnimationFrame(tick)}
$('preview').onclick=()=>{if(!frames.length||playing)return;playing=true;clock=performance.now();raf=requestAnimationFrame(tick)};
$('pause').onclick=()=>{if(playing){pausedAt=Math.min((frames.length-1)/config.fps,(performance.now()-clock)/1000+pausedAt);stopPlayback()}};
$('stopExport').onclick=()=>{exportCancelled=true};
$('generate').onclick=async()=>{if(!frames.length||recording)return;if(!canvas.captureStream||typeof MediaRecorder==='undefined'){set('exportStatus','浏览器不支持 WebM 录制');return}const mime=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'].find(m=>MediaRecorder.isTypeSupported(m));if(!mime){set('exportStatus','无可用 WebM 编码器');return}stopPlayback();exportCancelled=false;$('generate').disabled=true;const stream=canvas.captureStream(0),track=stream.getVideoTracks()[0];if(typeof track?.requestFrame!=='function'){set('exportStatus','浏览器不支持手动采帧');stream.getTracks().forEach(t=>t.stop());$('generate').disabled=false;return}const parts=[];recording=new MediaRecorder(stream,{mimeType:mime});const done=new Promise((resolve,reject)=>{recording.ondataavailable=e=>{if(e.data.size)parts.push(e.data)};recording.onerror=e=>reject(e.error||Error('Recorder error'));recording.onstop=()=>resolve(new Blob(parts,{type:mime}))});try{recording.start(500);const start=performance.now();for(let i=0;i<frames.length;i++){if(exportCancelled)break;draw(i);track.requestFrame();$('exportProgress').value=Math.round((i+1)/frames.length*100);set('exportStatus',`编码 ${i+1}/${frames.length} 帧`);const delay=start+(i+1)*1000/config.fps-performance.now();if(delay>0)await new Promise(r=>setTimeout(r,delay))}if(recording.state!=='inactive')recording.stop();const blob=await done;if(!blob.size)throw Error('空视频');if(recordURL)URL.revokeObjectURL(recordURL);recordURL=URL.createObjectURL(blob);const v=$('videoResult');v.src=recordURL;v.style.display='block';v.load();$('download').href=recordURL;$('download').style.display='inline-block';set('exportStatus',exportCancelled?'已生成部分视频':'已生成 WebM，可播放并下载')}catch(e){set('exportStatus','生成失败：'+e.message);if(recording?.state!=='inactive')recording.stop()}finally{recording=null;stream.getTracks().forEach(t=>t.stop());$('generate').disabled=false}};
workerInit();segInit();
