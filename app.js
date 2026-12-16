'use strict';
import {FilesetResolver,ImageSegmenter} from './vendor/vision_bundle.mjs';import {Tracker} from './tracker.js';import {enhanceSkierMask} from './equipment.js';import {SkiVisionVideoExporter} from './video-export.js';
const $=id=>document.getElementById(id),W=640,H=360,OW=1280,OH=720,A=document.createElement('video'),B=document.createElement('video');
[A,B].forEach(v=>{v.muted=true;v.playsInline=true;v.preload='auto'});
const low=document.createElement('canvas');low.width=W;low.height=H;const lc=low.getContext('2d',{willReadFrequently:true});const tracker=new Tracker(W,H);
let previousBFrame=null,worker=null,seg=null,cvReady=false,segReady=false,pending=null,seq=0,urls=[null,null],frames=[],idx=0,busy=false,cancel=false;
const say=(id,s)=>$(id).textContent=s;
function controls(){const ok=cvReady&&segReady&&Number.isFinite(A.duration)&&Number.isFinite(B.duration);$('analyze').disabled=!ok;for(const id of ['prev','next','csv','jump8','jump16'])$(id).disabled=!frames.length}
function workerInit(){worker=new Worker('./opencv-worker.js');worker.onmessage=e=>{const m=e.data;if(m.type==='ready'){cvReady=true;models();controls()}else if(m.type==='error')say('models','OpenCV: '+m.message);else if(m.type==='result'&&pending?.id===m.id){const p=pending;pending=null;p.resolve(m)}};worker.onerror=e=>say('models','Worker: '+e.message)}
async function segInit(){try{const f=await FilesetResolver.forVisionTasks('./vendor/wasm');seg=await ImageSegmenter.createFromOptions(f,{baseOptions:{modelAssetPath:'./vendor/selfie_segmenter.tflite',delegate:'CPU'},runningMode:'IMAGE',outputConfidenceMasks:true,outputCategoryMask:false});segReady=true;models();controls()}catch(e){say('models','MediaPipe: '+e.message)}}function models(){say('models',cvReady&&segReady?'✅ 两个模型已就绪':cvReady?'OpenCV 已就绪':'MediaPipe 已就绪')}
function upload(id,v,i){$(id).onchange=()=>{const file=$(id).files?.[0];if(!file)return;if(urls[i])URL.revokeObjectURL(urls[i]);urls[i]=URL.createObjectURL(file);v.src=urls[i];v.load();frames=[];controls();v.onloadedmetadata=()=>{say('load',`${i?'B':'A'} 已加载 ${v.duration.toFixed(2)} 秒`);controls()};v.onerror=()=>say('load',`${i?'B':'A'} 视频解码失败 ${v.error?.code||'未知'}`)}}upload('fa',A,0);upload('fb',B,1);
function seek(v,t){return new Promise((resolve,reject)=>{if(Math.abs(v.currentTime-t)<.015&&v.readyState>=2)return resolve();let done=false;const finish=()=>{if(done)return;done=true;clearTimeout(timer);v.removeEventListener('seeked',finish);resolve()};v.addEventListener('seeked',finish);const timer=setTimeout(()=>{v.removeEventListener('seeked',finish);reject(Error('seek timeout'))},4000);v.currentTime=t})}
function grab(v){lc.drawImage(v,0,0,W,H);return lc.getImageData(0,0,W,H)}
function maskFrom(image,confidence){const tmp=document.createElement('canvas');tmp.width=W;tmp.height=H;tmp.getContext('2d').putImageData(image,0,0);const r=seg.segment(tmp);try{const masks=r.confidenceMasks;if(!masks?.length)throw Error('Missing confidence masks');const m=masks.length>1?masks[1]:masks[0],vals=m.getAsFloat32Array(),mw=m.width,mh=m.height,raw=new Uint8ClampedArray(mw*mh*4);for(let i=0;i<vals.length;i++){const k=i*4;raw[k]=raw[k+1]=raw[k+2]=255;raw[k+3]=Math.round(255*Math.max(0,Math.min(1,(vals[i]-confidence)/.2)))}const sm=document.createElement('canvas');sm.width=mw;sm.height=mh;sm.getContext('2d').putImageData(new ImageData(raw,mw,mh),0,0);const full=document.createElement('canvas');full.width=W;full.height=H;full.getContext('2d').drawImage(sm,0,0,W,H);const d=full.getContext('2d').getImageData(0,0,W,H).data,out=new Uint8Array(W*H);for(let i=0;i<out.length;i++)out[i]=d[i*4+3];return out}finally{r.close?.()}}
function match(a,b){return new Promise((resolve,reject)=>{const id=++seq;pending={id,resolve,reject};const aa=new Uint8Array(a.data),bb=new Uint8Array(b.data);worker.postMessage({type:'match',id,w:W,h:H,a:aa.buffer,b:bb.buffer},[aa.buffer,bb.buffer]);setTimeout(()=>{if(pending?.id===id){pending=null;reject(Error('match timeout'))}},14000)})}
function project(h,x,y){const d=h[6]*x+h[7]*y+h[8];return Math.abs(d)<1e-8?null:[(h[0]*x+h[1]*y+h[2])/d,(h[3]*x+h[4]*y+h[5])/d]}
function triangle(g,src,dst,layer){const [a,b,c]=src,[u,v,z]=dst,den=a[0]*(b[1]-c[1])+b[0]*(c[1]-a[1])+c[0]*(a[1]-b[1]);if(Math.abs(den)<1e-6)return;const ax=(u[0]*(b[1]-c[1])+v[0]*(c[1]-a[1])+z[0]*(a[1]-b[1]))/den,ay=(u[1]*(b[1]-c[1])+v[1]*(c[1]-a[1])+z[1]*(a[1]-b[1]))/den,bx=(u[0]*(c[0]-b[0])+v[0]*(a[0]-c[0])+z[0]*(b[0]-a[0]))/den,by=(u[1]*(c[0]-b[0])+v[1]*(a[0]-c[0])+z[1]*(b[0]-a[0]))/den;g.save();g.beginPath();g.moveTo(...u);g.lineTo(...v);g.lineTo(...z);g.closePath();g.clip();g.setTransform(ax,ay,bx,by,u[0]-ax*a[0]-bx*a[1],u[1]-ay*a[0]-by*a[1]);g.drawImage(layer,0,0);g.restore()}
function maskCanvas(mask){const c=document.createElement('canvas');c.width=W;c.height=H;const raw=new Uint8ClampedArray(W*H*4);for(let i=0;i<mask.length;i++){raw[i*4]=raw[i*4+1]=raw[i*4+2]=255;raw[i*4+3]=mask[i]}c.getContext('2d').putImageData(new ImageData(raw,W,H),0,0);return c}
function mappedLayer(bImage,mask,h){const result=document.createElement('canvas');result.width=W;result.height=H;if(!h)return result;const layer=document.createElement('canvas');layer.width=W;layer.height=H;const l=layer.getContext('2d');l.putImageData(bImage,0,0);l.globalCompositeOperation='destination-in';l.drawImage(maskCanvas(mask),0,0);l.globalCompositeOperation='source-over';const g=result.getContext('2d'),n=8;for(let y=0;y<n;y++)for(let x=0;x<n;x++){const p=[[x*W/n,y*H/n],[(x+1)*W/n,y*H/n],[(x+1)*W/n,(y+1)*H/n],[x*W/n,(y+1)*H/n]],q=p.map(v=>project(h,...v));if(q.some(v=>!v))continue;triangle(g,[p[0],p[1],p[2]],[q[0],q[1],q[2]],layer);triangle(g,[p[0],p[2],p[3]],[q[0],q[2],q[3]],layer)}return result}
function paint(frame){for(const id of ['original','mask','tracked','sprayView','warped']){const c=$(id),g=c.getContext('2d');g.clearRect(0,0,W,H)}$('original').getContext('2d').putImageData(frame.b,0,0);$('mask').getContext('2d').drawImage(maskCanvas(frame.raw),0,0);const tg=$('tracked').getContext('2d');tg.drawImage(maskCanvas(frame.selected),0,0);if(frame.box){const [x0,y0,x1,y1]=frame.box;tg.strokeStyle='#25e8ff';tg.lineWidth=3;tg.strokeRect(x0,y0,x1-x0,y1-y0)}$('sprayView').getContext('2d').drawImage(maskCanvas(frame.sprayMask),0,0);$('warped').getContext('2d').drawImage(frame.layer,0,0);const c=$('result').getContext('2d');c.clearRect(0,0,OW,OH);c.drawImage(frame.aHD,0,0);c.drawImage(frame.layer,0,0,OW,OH);say('frameInfo',`帧 ${idx+1}/${frames.length} · A ${frame.ta.toFixed(2)}s / B ${frame.tb.toFixed(2)}s · 原掩码 ${frame.rawCount} px · 追踪 ${frame.state} · 配准 ${frame.aligned?'成功':'失败'} · Tracker ${frame.selectedCount} px · 映射有效 ${frame.warpCount} px · 飞雪候选 ${frame.extraPixels} px · ${frame.reason}`)}
$('analyze').onclick=async()=>{if(busy)return;const x=Number($('ta').value),y=Number($('tb').value),duration=Math.max(1,Math.min(5,Number($('dur').value)||3)),fps=Math.max(2,Math.min(10,Number($('fps').value)||5)),conf=Math.max(.1,Math.min(.9,Number($('conf').value)||.4));if(![x,y].every(Number.isFinite)||x<0||y<0||x+duration>=A.duration||y+duration>=B.duration){say('status','起点或时长超出视频范围');return}busy=true;cancel=false;frames=[];tracker.reset();previousBFrame=null;controls();const total=Math.floor(duration*fps)+1;try{for(let i=0;i<total;i++){if(cancel)break;const t=i/fps;await Promise.all([seek(A,x+t),seek(B,y+t)]);const a=grab(A),b=grab(B),raw=maskFrom(b,conf),tracked=tracker.update(raw);const enhanced=enhanceSkierMask(tracked.mask,b,tracked.box,previousBFrame,W,H,{pad:Number($('sprayPad').value),motionThreshold:Number($('motionThreshold').value)});previousBFrame=b;const m=await match(a,b),layer=m.ok?mappedLayer(b,enhanced.mask,m.H):mappedLayer(b,enhanced.mask,null);const hd=document.createElement('canvas');hd.width=OW;hd.height=OH;hd.getContext('2d').drawImage(A,0,0,OW,OH);const pixels=layer.getContext('2d').getImageData(0,0,W,H).data;let count=0;for(let j=3;j<pixels.length;j+=4)if(pixels[j]>100)count++;const rawCount=raw.filter(v=>v>100).length,selectedCount=enhanced.mask.filter(v=>v>100).length;const reason=rawCount<12?'RAW_MASK_EMPTY':tracked.state==='lost'?'TRACKER_TARGET_LOST':!m.ok?'INVALID_HOMOGRAPHY':count<12?'WARPED_MASK_EMPTY':'OK';frames.push({ta:x+t,tb:y+t,aHD:hd,b,raw,selected:enhanced.mask,sprayMask:enhanced.spray,extraPixels:enhanced.extraPixels,box:tracked.box,state:tracked.state,aligned:m.ok,layer,rawCount,selectedCount,warpCount:count,reason,error:m.error||''});$('progress').value=Math.round(100*(i+1)/total);say('status',`已分析 ${i+1}/${total}`);await new Promise(r=>setTimeout(r,0))}}catch(e){say('status','分析中断：'+e.message)}finally{busy=false;idx=0;controls();if(frames.length)paint(frames[0]);const empty=frames.filter(f=>f.rawCount<12).length,lost=frames.filter(f=>f.state==='lost').length,failed=frames.filter(f=>!f.aligned).length,off=frames.filter(f=>f.aligned&&f.warpCount<12).length;say('metrics',`原始掩码缺失 ${empty} 帧；Tracker 丢失 ${lost} 帧；配准失败 ${failed} 帧；映射后不可见 ${off} 帧；重新关联 ${tracker.reacquired} 次。` );const positive=frames.filter(f=>f.extraPixels>0),totalSpray=frames.reduce((n,f)=>n+f.extraPixels,0),maxSpray=Math.max(0,...frames.map(f=>f.extraPixels));say('spraySummary',`飞雪候选：${positive.length}/${frames.length} 帧非零，累计 ${totalSpray} px，单帧最大 ${maxSpray} px；第8帧 ${frames[7]?.extraPixels??'无'} px；第16帧 ${frames[15]?.extraPixels??'无'} px。候选不等于真实飞雪。`)}};
$('jump8').onclick=()=>{if(frames.length){idx=Math.min(7,frames.length-1);paint(frames[idx])}};$('jump16').onclick=()=>{if(frames.length){idx=Math.min(15,frames.length-1);paint(frames[idx])}};$('cancel').onclick=()=>cancel=true;$('prev').onclick=()=>{idx=Math.max(0,idx-1);paint(frames[idx])};$('next').onclick=()=>{idx=Math.min(frames.length-1,idx+1);paint(frames[idx])};$('csv').onclick=()=>{const rows=['A_time,B_time,raw_mask_pixels,tracker_pixels,tracker_state,aligned,warped_pixels,reason,error'];for(const f of frames)rows.push([f.ta.toFixed(3),f.tb.toFixed(3),f.rawCount,f.selectedCount,f.extraPixels,f.state,f.aligned,f.warpCount,f.reason,JSON.stringify(f.error)].join(','));const u=URL.createObjectURL(new Blob([rows.join('\n')],{type:'text/csv'})),a=document.createElement('a');a.href=u;a.download='SkiVision_V6_2_B_Diagnostics.csv';a.click();setTimeout(()=>URL.revokeObjectURL(u),15000)};

// V6.5.1: export the ACTUAL analyzed A+B frames from V6.4a.
// The existing six diagnostic canvases and processing pipeline remain unchanged.
const exportPanel=document.createElement('section');
exportPanel.style.cssText='background:#183a50;color:white;padding:16px;border-radius:12px;margin:16px 0';
exportPanel.innerHTML=`<h2>V6.5.1 · Generate Video</h2>
<p>First run “分析 B 捕捉流程”. This exports those analyzed frames, not unprocessed portions of the video.</p>
<label>Output FPS <select id="exportFps"><option value="5">5</option><option value="10">10</option></select></label>
<button type="button" id="generateVideo">Generate Video</button>
<button type="button" id="cancelVideo">Cancel</button>
<button type="button" id="downloadVideo" disabled>Download WebM</button>
<progress id="exportProgress" value="0" max="100" style="display:block;width:100%;margin:10px 0"></progress>
<p id="exportStatus" role="status">Waiting for analyzed frames.</p>
<canvas id="exportCanvas" width="1280" height="720" style="width:100%;max-width:800px;aspect-ratio:16/9"></canvas>
<video id="generatedPreview" controls playsinline style="display:none;width:100%;max-width:800px;margin-top:12px" aria-label="Generated comparison video"></video>`;
(document.querySelector('main')||document.body).appendChild(exportPanel);
const exportCanvas=document.getElementById('exportCanvas');
const exportCtx=exportCanvas.getContext('2d');
const exportStatus=t=>document.getElementById('exportStatus').textContent=t;
let generatedVideo=null,exporter=null,generatedURL=null;
function renderAnalyzedFrame(t,canvas){
  const sourceFps=Math.max(2,Math.min(10,Number(document.getElementById('fps').value)||5));
  const i=Math.min(frames.length-1,Math.floor(t*sourceFps));
  const f=frames[i];if(!f)throw Error('No frame at time '+t);
  exportCtx.setTransform(1,0,0,1,0,0);
  exportCtx.clearRect(0,0,1280,720);
  exportCtx.drawImage(f.aHD,0,0,1280,720);
  exportCtx.drawImage(f.layer,0,0,1280,720);
}
document.getElementById('generateVideo').addEventListener('click',async()=>{
  if(busy){exportStatus('Analysis is still running.');return}
  if(!frames.length){exportStatus('Analyze A+B first.');return}
  const fps=Number(document.getElementById('exportFps').value);
  const sourceFps=Math.max(2,Math.min(10,Number(document.getElementById('fps').value)||5));
  generatedVideo=null;document.getElementById('downloadVideo').disabled=true;const preview=document.getElementById('generatedPreview');preview.pause();preview.style.display='none';if(generatedURL){URL.revokeObjectURL(generatedURL);generatedURL=null;}
  exporter=new SkiVisionVideoExporter({canvas:exportCanvas,renderFrame:renderAnalyzedFrame,
    onProgress:p=>{document.getElementById('exportProgress').value=p.percent;exportStatus(`Encoding ${p.frame}/${p.total}`)}});
  try{generatedVideo=await exporter.generate({duration:frames.length/sourceFps,fps,fileName:'SkiVision_V6_5_1.webm'});
    document.getElementById('downloadVideo').disabled=false;
    generatedURL=URL.createObjectURL(generatedVideo.blob);preview.src=generatedURL;preview.style.display='block';preview.load();
    exportStatus('Video generated. Play it below or Download WebM.');
  }catch(e){exportStatus('Export failed: '+e.message)}
});
document.getElementById('cancelVideo').addEventListener('click',()=>exporter?.cancel());
document.getElementById('downloadVideo').addEventListener('click',()=>{if(generatedVideo)SkiVisionVideoExporter.download(generatedVideo)});

workerInit();segInit();
