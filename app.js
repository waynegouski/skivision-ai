'use strict';
import {FilesetResolver,ImageSegmenter,ObjectDetector} from './vendor/vision_bundle.mjs';
const $=id=>document.getElementById(id),W=640,H=360,OW=1280,OH=720,A=document.createElement('video'),B=document.createElement('video');
[A,B].forEach(v=>{v.muted=true;v.playsInline=true;v.preload='auto'});
const canvas=$('result'),ctx=canvas.getContext('2d'),scratch=document.createElement('canvas');scratch.width=W;scratch.height=H;const sc=scratch.getContext('2d',{willReadFrequently:true});
let worker,segmenter,detector,cvReady=false,segReady=false,detReady=false,pending=null,seq=0,urls=[null,null],frames=[],config=null,analyzing=false,cancel=false,playing=false,raf=0,clock=0,paused=0,recording=null,recordURL=null,exportCancelled=false;
const status=(id,s)=>$(id).textContent=s;
function controls(){const ok=cvReady&&segReady&&detReady&&Number.isFinite(A.duration)&&Number.isFinite(B.duration);$('analyze').disabled=!ok;$('preview').disabled=!frames.length;$('generate').disabled=!frames.length;$('frame').max=Math.max(0,frames.length-1)}
function initWorker(){worker=new Worker('./opencv-worker.js');worker.onmessage=e=>{const m=e.data;if(m.type==='ready'){cvReady=true;models();controls()}else if(m.type==='error'){status('models','OpenCV: '+m.message);pending?.reject(Error(m.message));pending=null}else if(m.type==='result'&&pending?.id===m.id){const p=pending;pending=null;p.resolve(m)}};worker.onerror=e=>status('models','Worker: '+e.message)}
async function initSegmenter(){try{const f=await FilesetResolver.forVisionTasks('./vendor/wasm');segmenter=await ImageSegmenter.createFromOptions(f,{baseOptions:{modelAssetPath:'./vendor/selfie_segmenter.tflite',delegate:'CPU'},runningMode:'IMAGE',outputConfidenceMasks:true,outputCategoryMask:false});segReady=true;models();controls()}catch(e){status('models','MediaPipe: '+e.message)}}
function models(){status('models',cvReady&&segReady&&detReady?'✅ OpenCV / 人物检测 / 局部分割已就绪':`初始化中：OpenCV ${cvReady?'✓':'…'} / 检测 ${detReady?'✓':'…'} / 分割 ${segReady?'✓':'…'}`)}
async function initDetector(){try{const f=await FilesetResolver.forVisionTasks('./vendor/wasm');detector=await ObjectDetector.createFromOptions(f,{baseOptions:{modelAssetPath:'./vendor/efficientdet_lite0.tflite',delegate:'CPU'},runningMode:'IMAGE',scoreThreshold:.18,maxResults:10,categoryAllowlist:['person']});detReady=true;models();controls()}catch(e){status('models','人物检测初始化失败：'+e.message)}}
// V6.5.8: occlusion-aware target reacquisition. Predicted boxes are NOT rendered as people.
let lastBox=null,missed=0,detectedFrames=0,failedFrames=0;
let velocity=[0,0],lastConfirmed=null,reacquired=0,occlusionEvents=0,searchPhase='initial';
let recentAreas=[],lastDetectionReason='INITIAL',lastCandidateCount=0,maskFailures=0,registrationFailures=0;
const boxCenter=r=>[r.x+r.w/2,r.y+r.h/2];
function predictedBox(){
 if(!lastBox)return null;
 const scale=Math.min(8,missed+1),dx=velocity[0]*scale,dy=velocity[1]*scale;
 return {x:lastBox.x+dx,y:lastBox.y+dy,w:lastBox.w,h:lastBox.h};
}
function detectSkier(b){
 const source=document.createElement('canvas');source.width=W;source.height=H;source.getContext('2d').putImageData(b,0,0);
 const detections=detector.detect(source).detections||[];
 const boxes=detections.filter(d=>d.categories?.some(c=>c.categoryName==='person'))
 .map(d=>{const r=d.boundingBox;return {x:r.originX,y:r.originY,w:r.width,h:r.height,score:d.categories.find(c=>c.categoryName==='person').score}})
 .filter(r=>r.w>=5&&r.h>=9&&r.x>=0&&r.y>=0&&r.x+r.w<=W+2&&r.y+r.h<=H+2);
 const predicted=predictedBox(),anchor=missed>15?lastConfirmed:(predicted||lastConfirmed);
 lastCandidateCount=boxes.length;let rejectedDistance=0,rejectedSize=0;
 let best=null,bestScore=-Infinity;
 for(const candidate of boxes){
  const [cx,cy]=boxCenter(candidate),[px,py]=anchor?boxCenter(anchor):[cx,cy];
  const dist=Math.hypot(cx-px,cy-py);
  const searchRadius=anchor?(missed<=5?Math.max(45,Math.max(anchor.w,anchor.h)*2):missed<=15?Math.min(180,65+missed*8):Math.min(240,110+missed*5)):Infinity;
  if(dist>searchRadius){rejectedDistance++;continue;}
  const referenceArea=recentAreas.length?recentAreas.reduce((a,b)=>a+b,0)/recentAreas.length:(lastConfirmed?lastConfirmed.w*lastConfirmed.h:0);
  const candidateArea=candidate.w*candidate.h;
  const sizeRatio=referenceArea?Math.max(candidateArea,referenceArea)/Math.max(1,Math.min(candidateArea,referenceArea)):1;
  if(anchor&&sizeRatio>8){rejectedSize++;continue;}
  const rank=candidate.score*120+Math.sqrt(candidate.w*candidate.h)*.25-(anchor?dist*(missed<=5?.75:.4):0)-Math.log(sizeRatio)*8;
  if(rank>bestScore){bestScore=rank;best=candidate}
 }
 // After prolonged loss, relax association only if exactly one plausible person remains.
 if(!best&&missed>15){
  const expected=recentAreas.length?recentAreas.reduce((a,b)=>a+b,0)/recentAreas.length:0;
  const plausible=boxes.filter(b=>b.score>=.28&&(!expected||Math.max(b.w*b.h,expected)/Math.max(1,Math.min(b.w*b.h,expected))<6));
  if(plausible.length===1)best=plausible[0];
}
 if(best){
  if(lastBox){const [x,y]=boxCenter(lastBox),[nx,ny]=boxCenter(best);
   const factor=Math.max(1,missed+1);
   velocity=[Math.max(-35,Math.min(35,(nx-x)/factor)),Math.max(-35,Math.min(35,(ny-y)/factor))];
  }
  if(missed>0)reacquired++;
  lastBox=best;lastConfirmed=best;missed=0;detectedFrames++;searchPhase='tracked';
  recentAreas.push(best.w*best.h);if(recentAreas.length>5)recentAreas.shift();
  lastDetectionReason='DETECTED';return best;
 }
 missed++;failedFrames++;
 lastDetectionReason=!boxes.length?'DETECTION_LOST':rejectedSize?'TRACK_REJECTED_SIZE':rejectedDistance?'TRACK_REJECTED_DISTANCE':'TRACK_REJECTED';
 if(missed===1)occlusionEvents++;
 searchPhase=missed<=5?'occluded':missed<=15?'expanded_search':'full_reacquisition';
 // Keep last confirmed box and velocity for bounded recovery; never draw a predicted person.
 if(missed>30){lastBox=null;velocity=[0,0]}
 return null;
}
function segmentDetectedSkier(b,box,confidence){
 const source=document.createElement('canvas');source.width=W;source.height=H;source.getContext('2d').putImageData(b,0,0);
 const x=Math.max(0,Math.floor(box.x-box.w*.22)),y=Math.max(0,Math.floor(box.y-box.h*.18));
 const right=Math.min(W,Math.ceil(box.x+box.w*1.22)),bottom=Math.min(H,Math.ceil(box.y+box.h*1.45));
 const cw=right-x,ch=bottom-y;if(cw<8||ch<8)return new Uint8Array(W*H);
 const crop=document.createElement('canvas');crop.width=384;crop.height=384;crop.getContext('2d').drawImage(source,x,y,cw,ch,0,0,384,384);
 const result=segmenter.segment(crop);
 try{const m=result.confidenceMasks?.[0];if(!m)throw Error('No segmentation confidence mask');const vals=m.getAsFloat32Array(),mw=m.width,mh=m.height;
  const rgba=new Uint8ClampedArray(mw*mh*4);for(let i=0;i<vals.length;i++){const k=i*4;rgba[k]=rgba[k+1]=rgba[k+2]=255;rgba[k+3]=Math.round(255*Math.max(0,Math.min(1,(vals[i]-confidence)/.18)))}
  const small=document.createElement('canvas');small.width=mw;small.height=mh;small.getContext('2d').putImageData(new ImageData(rgba,mw,mh),0,0);
  const full=document.createElement('canvas');full.width=W;full.height=H;full.getContext('2d').drawImage(small,x,y,cw,ch);
  const data=full.getContext('2d').getImageData(0,0,W,H).data,mask=new Uint8Array(W*H);
  for(let i=0;i<mask.length;i++)mask[i]=data[i*4+3];return mask;
 }finally{result.close?.()}}

function stop(){playing=false;cancelAnimationFrame(raf)}
function upload(id,v,i){$(id).addEventListener('change',()=>{const f=$(id).files?.[0];if(!f)return;if(urls[i])URL.revokeObjectURL(urls[i]);urls[i]=URL.createObjectURL(f);v.src=urls[i];v.load();frames=[];config=null;stop();controls();v.onloadedmetadata=()=>{status('status',`${i?'B':'A'} 已加载 ${v.duration.toFixed(2)} 秒`);controls()};v.onerror=()=>status('status',`${i?'B':'A'} 解码失败：${v.error?.code||'未知'}`)})}upload('fileA',A,0);upload('fileB',B,1);
function params(){const x=Number($('startA').value),y=Number($('startB').value),fps=Math.max(2,Math.min(15,Math.round(Number($('fps').value)||5))),confidence=Math.max(.1,Math.min(.9,Number($('confidence').value)||.4)),requested=Number($('duration').value);if(!Number.isFinite(A.duration)||!Number.isFinite(B.duration)||![x,y].every(Number.isFinite)||x<0||y<0)return null;const available=Math.min(A.duration-x,B.duration-y)-.08;if(available<=0)return null;return {x,y,fps,confidence,duration:requested>0?Math.min(requested,available):available}}
function seek(v,t){return new Promise((resolve,reject)=>{if(Math.abs(v.currentTime-t)<.012&&v.readyState>=2)return resolve();let done=false;const finish=()=>{if(done)return;done=true;clearTimeout(timer);v.removeEventListener('seeked',finish);resolve()};v.addEventListener('seeked',finish);const timer=setTimeout(()=>{v.removeEventListener('seeked',finish);reject(Error('视频定位超时'))},5000);v.currentTime=t})}
function grab(v){sc.clearRect(0,0,W,H);sc.drawImage(v,0,0,W,H);return sc.getImageData(0,0,W,H)}
function personMask(image,confidence){const c=document.createElement('canvas');c.width=W;c.height=H;c.getContext('2d').putImageData(image,0,0);const r=segmenter.segment(c);try{const m=r.confidenceMasks?.[0];if(!m)throw Error('No mask');const vals=m.getAsFloat32Array(),mw=m.width,mh=m.height,p=new Uint8ClampedArray(mw*mh*4);for(let i=0;i<vals.length;i++){const k=i*4;p[k]=p[k+1]=p[k+2]=255;p[k+3]=Math.round(255*Math.max(0,Math.min(1,(vals[i]-confidence)/.18)))}const sm=document.createElement('canvas');sm.width=mw;sm.height=mh;sm.getContext('2d').putImageData(new ImageData(p,mw,mh),0,0);const big=document.createElement('canvas');big.width=W;big.height=H;big.getContext('2d').drawImage(sm,0,0,W,H);const data=big.getContext('2d').getImageData(0,0,W,H).data,out=new Uint8Array(W*H);for(let i=0;i<out.length;i++)out[i]=data[i*4+3];return out}finally{r.close?.()}}
function match(a,b){return new Promise((resolve,reject)=>{const id=++seq;pending={id,resolve,reject};const aa=new Uint8Array(a.data),bb=new Uint8Array(b.data);worker.postMessage({type:'match',id,w:W,h:H,a:aa.buffer,b:bb.buffer},[aa.buffer,bb.buffer]);setTimeout(()=>{if(pending?.id===id){pending=null;reject(Error('背景配准超时'))}},16000)})}
function project(h,x,y){const d=h[6]*x+h[7]*y+h[8];return Math.abs(d)<1e-8?null:[(h[0]*x+h[1]*y+h[2])/d,(h[3]*x+h[4]*y+h[5])/d]}
function triangle(g,src,dst,layer){const [a,b,c]=src,[u,v,z]=dst,den=a[0]*(b[1]-c[1])+b[0]*(c[1]-a[1])+c[0]*(a[1]-b[1]);if(Math.abs(den)<1e-6)return;const ax=(u[0]*(b[1]-c[1])+v[0]*(c[1]-a[1])+z[0]*(a[1]-b[1]))/den,ay=(u[1]*(b[1]-c[1])+v[1]*(c[1]-a[1])+z[1]*(a[1]-b[1]))/den,bx=(u[0]*(c[0]-b[0])+v[0]*(a[0]-c[0])+z[0]*(b[0]-a[0]))/den,by=(u[1]*(c[0]-b[0])+v[1]*(a[0]-c[0])+z[1]*(b[0]-a[0]))/den;g.save();g.beginPath();g.moveTo(...u);g.lineTo(...v);g.lineTo(...z);g.closePath();g.clip();g.setTransform(ax,ay,bx,by,u[0]-ax*a[0]-bx*a[1],u[1]-ay*a[0]-by*a[1]);g.drawImage(layer,0,0);g.restore()}
function mappedLayer(b,mask,h){const output=document.createElement('canvas');output.width=W;output.height=H;if(!h)return output;const layer=document.createElement('canvas');layer.width=W;layer.height=H;const l=layer.getContext('2d');l.putImageData(b,0,0);const raw=new Uint8ClampedArray(W*H*4);for(let i=0;i<mask.length;i++){raw[i*4]=raw[i*4+1]=raw[i*4+2]=255;raw[i*4+3]=mask[i]}const mc=document.createElement('canvas');mc.width=W;mc.height=H;mc.getContext('2d').putImageData(new ImageData(raw,W,H),0,0);l.globalCompositeOperation='destination-in';l.drawImage(mc,0,0);l.globalCompositeOperation='source-over';const g=output.getContext('2d'),n=8;for(let y=0;y<n;y++)for(let x=0;x<n;x++){const p=[[x*W/n,y*H/n],[(x+1)*W/n,y*H/n],[(x+1)*W/n,(y+1)*H/n],[x*W/n,(y+1)*H/n]],q=p.map(v=>project(h,...v));if(q.some(v=>!v))continue;triangle(g,[p[0],p[1],p[2]],[q[0],q[1],q[2]],layer);triangle(g,[p[0],p[2],p[3]],[q[0],q[2],q[3]],layer)}return output}
function showFrame(i){if(!frames.length)return;const f=frames[Math.max(0,Math.min(frames.length-1,i))];ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,OW,OH);ctx.drawImage(f.composite,0,0);$('frame').value=i;status('frameInfo',`帧 ${i+1}/${frames.length} | A ${f.timeA.toFixed(2)}s | B ${f.timeB.toFixed(2)}s | ${f.error||'配准完成'}`);$('rawB').getContext('2d').putImageData(f.b,0,0);const maskData=new Uint8ClampedArray(W*H*4);for(let j=0;j<f.mask.length;j++){maskData[j*4]=maskData[j*4+1]=maskData[j*4+2]=255;maskData[j*4+3]=f.mask[j]}const mg=$('rawMask').getContext('2d');mg.clearRect(0,0,W,H);mg.putImageData(new ImageData(maskData,W,H),0,0);const lg=$('bLayer').getContext('2d');lg.clearRect(0,0,W,H);lg.drawImage(f.layer,0,0)}
$('analyze').onclick=async()=>{const p=params();if(!p||analyzing){status('status','请检查视频和时间设置');return}stop();analyzing=true;cancel=false;frames=[];config=p;paused=0;lastBox=null;lastConfirmed=null;velocity=[0,0];missed=0;detectedFrames=0;failedFrames=0;reacquired=0;occlusionEvents=0;searchPhase='initial';recentAreas=[];lastDetectionReason='INITIAL';lastCandidateCount=0;maskFailures=0;registrationFailures=0;controls();const total=Math.max(1,Math.ceil(p.duration*p.fps));try{for(let i=0;i<total;i++){if(cancel)break;const t=i/p.fps;await Promise.all([seek(A,p.x+t),seek(B,p.y+t)]);const a=grab(A),b=grab(B),box=detectSkier(b),mask=box?segmentDetectedSkier(b,box,p.confidence):new Uint8Array(W*H),maskCount=mask.reduce((n,v)=>n+(v>100),0),m=await match(a,b),reason=!box?lastDetectionReason:maskCount<12?'SEGMENTATION_EMPTY':!m.ok?'REGISTRATION_FAILED':'OK',layer=m.ok&&maskCount>=12?mappedLayer(b,mask,m.H):document.createElement('canvas');if(box&&maskCount<12)maskFailures++;if(!m.ok)registrationFailures++;const composite=document.createElement('canvas');composite.width=OW;composite.height=OH;const g=composite.getContext('2d');g.drawImage(A,0,0,OW,OH);if(m.ok)g.drawImage(layer,0,0,OW,OH);frames.push({composite,b,mask,layer,timeA:A.currentTime,timeB:B.currentTime,error:reason==='REGISTRATION_FAILED'?`${reason}: ${m.error}`:reason});$('progress').value=Math.round((i+1)/total*100);status('status',`已分析 ${i+1}/${total} 帧`);await new Promise(r=>setTimeout(r,0))}}catch(e){status('status','分析中断：'+e.message)}finally{analyzing=false;controls();if(frames.length)showFrame(0);status('exportStatus',`已缓存 ${frames.length} 帧；检测成功 ${detectedFrames}，漏检 ${failedFrames}，重新捕获 ${reacquired}，掩码空 ${maskFailures}，配准失败 ${registrationFailures}。可预览或生成 WebM`)}};
$('cancel').onclick=()=>{cancel=true};$('frame').oninput=()=>{stop();showFrame(Number($('frame').value))};function tick(now){if(!playing)return;const t=(now-clock)/1000+paused;showFrame(Math.min(frames.length-1,Math.floor(t*config.fps)));if(t>=(frames.length-1)/config.fps){stop();paused=0;return}raf=requestAnimationFrame(tick)}$('preview').onclick=()=>{if(!frames.length||playing)return;playing=true;clock=performance.now();raf=requestAnimationFrame(tick)};$('pause').onclick=()=>{if(playing){paused=(performance.now()-clock)/1000+paused;stop()}};
$('stopExport').onclick=()=>{exportCancelled=true};$('generate').onclick=async()=>{if(!frames.length||recording)return;const mime=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'].find(m=>typeof MediaRecorder!=='undefined'&&MediaRecorder.isTypeSupported(m));if(!mime||!canvas.captureStream){status('exportStatus','WebM 编码不可用');return}stop();exportCancelled=false;$('generate').disabled=true;const stream=canvas.captureStream(0),track=stream.getVideoTracks()[0];if(typeof track?.requestFrame!=='function'){status('exportStatus','不支持手动采帧');stream.getTracks().forEach(t=>t.stop());$('generate').disabled=false;return}const parts=[];recording=new MediaRecorder(stream,{mimeType:mime});const done=new Promise((resolve,reject)=>{recording.ondataavailable=e=>{if(e.data.size)parts.push(e.data)};recording.onerror=e=>reject(e.error||Error('Recorder error'));recording.onstop=()=>resolve(new Blob(parts,{type:mime}))});try{recording.start(500);const start=performance.now();for(let i=0;i<frames.length;i++){if(exportCancelled)break;showFrame(i);track.requestFrame();$('exportProgress').value=Math.round((i+1)/frames.length*100);const wait=start+(i+1)*1000/config.fps-performance.now();if(wait>0)await new Promise(r=>setTimeout(r,wait))}if(recording.state!=='inactive')recording.stop();const blob=await done;if(!blob.size)throw Error('空视频');if(recordURL)URL.revokeObjectURL(recordURL);recordURL=URL.createObjectURL(blob);$('videoResult').src=recordURL;$('videoResult').hidden=false;$('videoResult').load();$('download').href=recordURL;$('download').hidden=false;status('exportStatus',exportCancelled?'已生成部分视频':'已生成 WebM，可播放并下载')}catch(e){status('exportStatus','导出失败：'+e.message);if(recording?.state!=='inactive')recording.stop()}finally{recording=null;stream.getTracks().forEach(t=>t.stop());$('generate').disabled=false}};
initWorker();initSegmenter();initDetector();
