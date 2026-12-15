'use strict';
import {FilesetResolver,ObjectDetector} from './vendor/vision_bundle.mjs';
const $=id=>document.getElementById(id),W=640,H=360,video=document.createElement('video'),canvas=$('canvas'),ctx=canvas.getContext('2d');
video.muted=true;video.playsInline=true;video.preload='auto';
let detector=null,objectURL=null,frames=[],index=0,analyzing=false,cancel=false,last=null,velocity=[0,0],misses=0,observed=0,predicted=0,roiHits=0,globalHits=0,identityResets=0;
const show=(id,s)=>$(id).textContent=s;
async function init(){try{const files=await FilesetResolver.forVisionTasks('./vendor/wasm');detector=await ObjectDetector.createFromOptions(files,{baseOptions:{modelAssetPath:'./vendor/efficientdet_lite0.tflite',delegate:'CPU'},runningMode:'IMAGE',scoreThreshold:0.1,maxResults:15,categoryAllowlist:['person']});show('model','✅ 自动人物检测模型已就绪');$('analyze').disabled=!Number.isFinite(video.duration)}catch(e){show('model','❌ 模型加载失败：'+e.message)}}
$('file').addEventListener('change',()=>{const f=$('file').files?.[0];if(!f)return;if(objectURL)URL.revokeObjectURL(objectURL);objectURL=URL.createObjectURL(f);video.src=objectURL;video.load();frames=[];last=null;velocity=[0,0];misses=0;observed=predicted=roiHits=globalHits=identityResets=0;video.onloadedmetadata=()=>{show('load',`${f.name} · ${video.duration.toFixed(2)} 秒 · ${video.videoWidth}×${video.videoHeight}`);$('analyze').disabled=!detector};video.onerror=()=>show('load','视频解码失败：'+(video.error?.code||'未知'))});
function seek(t){return new Promise((resolve,reject)=>{if(Math.abs(video.currentTime-t)<.015&&video.readyState>=2)return resolve();let finished=false;const done=()=>{if(finished)return;finished=true;clearTimeout(timer);video.removeEventListener('seeked',done);resolve()};video.addEventListener('seeked',done);const timer=setTimeout(()=>{video.removeEventListener('seeked',done);reject(Error('视频定位超时'))},4000);video.currentTime=t})}
// Lightweight alpha-beta state estimation (position + velocity), with ROI redetection.
// Predicted frames are explicitly distinct from model observations.
const cropCanvas=document.createElement('canvas');cropCanvas.width=W;cropCanvas.height=H;
function candidates(result,roi,threshold){return (result.detections||[]).filter(d=>d.categories?.some(c=>c.categoryName==='person'&&c.score>=threshold)).map(d=>{
 const r=d.boundingBox,scaleX=roi?roi.w/W:1,scaleY=roi?roi.h/H:1;
 const x=(roi?.x||0)+r.originX*scaleX,y=(roi?.y||0)+r.originY*scaleY,w=r.width*scaleX,h=r.height*scaleY;
 return {x,y,w,h,cx:x+w/2,cy:y+h/2,score:d.categories.find(c=>c.categoryName==='person').score};
 }).filter(c=>c.w>=3&&c.h>=5)}
function detectROI(roi,threshold){const c=cropCanvas.getContext('2d');c.clearRect(0,0,W,H);c.drawImage(canvas,roi.x,roi.y,roi.w,roi.h,0,0,W,H);return candidates(detector.detect(cropCanvas),roi,threshold)}
function choose(items,threshold){if(!items.length)return null;const px=last?last.cx+velocity[0]:null,py=last?last.cy+velocity[1]:null;
 let best=null,bestScore=-Infinity;for(const c of items){const distance=last?Math.hypot(c.cx-px,c.cy-py):0;
 const limit=last?Math.max(35,Math.min(105,Math.max(last.w,last.h)*2.2+misses*12)):Infinity;
 if(distance>limit)continue;
 const sizeRatio=last?Math.max(c.w*c.h,last.w*last.h)/Math.max(1,Math.min(c.w*c.h,last.w*last.h)):1;
 if(last&&sizeRatio>8)continue;
 const score=c.score*100+Math.min(25,Math.sqrt(c.w*c.h))-(last?distance*.85:0);
 if(score>bestScore){bestScore=score;best=c}}
 return best}
function updateTrack(observation,source){if(observation){if(last){const predX=last.cx+velocity[0],predY=last.cy+velocity[1];const dx=observation.cx-predX,dy=observation.cy-predY;
 velocity=[Math.max(-35,Math.min(35,velocity[0]+.25*dx)),Math.max(-35,Math.min(35,velocity[1]+.25*dy))];
 observation.cx=predX+.85*dx;observation.cy=predY+.85*dy;observation.x=observation.cx-observation.w/2;observation.y=observation.cy-observation.h/2;}
 last=observation;misses=0;observed++;if(source==='ROI')roiHits++;else globalHits++;return {...observation,kind:'observed',source};}
 misses++;if(last&&misses<=3){predicted++;last={...last,cx:last.cx+velocity[0],cy:last.cy+velocity[1]};last.x=last.cx-last.w/2;last.y=last.cy-last.h/2;return {...last,kind:'predicted',source:'motion prediction'};}
 if(last){identityResets++;last=null;velocity=[0,0]}return null}
function trackFrame(threshold,i){let roi=null,selected=null,source='GLOBAL';
 if(last){const margin=Math.min(115,Math.max(45,Math.max(last.w,last.h)*1.7+misses*18));
 const x=Math.max(0,last.cx-margin),y=Math.max(0,last.cy-margin);roi={x,y,w:Math.min(W-x,2*margin),h:Math.min(H-y,2*margin)};
 selected=choose(detectROI(roi,threshold),threshold);if(selected)source='ROI';}
 // Periodic global reacquisition, or whenever ROI has no valid detection.
 if(!selected){selected=choose(candidates(detector.detect(canvas),null,threshold),threshold);source='GLOBAL'}
 return updateTrack(selected,source)}
function render(){if(!frames.length)return;const f=frames[index];ctx.clearRect(0,0,W,H);ctx.putImageData(f.image,0,0);if(f.box){ctx.lineWidth=3;ctx.strokeStyle=f.box.kind==='predicted'?'#ffb84d':'#32e5ff';ctx.strokeRect(f.box.x,f.box.y,f.box.w,f.box.h);ctx.fillStyle='#071a2a';ctx.fillRect(f.box.x,Math.max(0,f.box.y-24),115,23);ctx.fillStyle='#fff';ctx.font='bold 14px sans-serif';ctx.fillText(f.box.kind==='predicted'?'Skier 1 PRED':`Skier 1 ${(f.box.score*100).toFixed(0)}%`,f.box.x+5,Math.max(17,f.box.y-7))}show('frameInfo',`帧 ${index+1}/${frames.length} · ${f.t.toFixed(2)}s · ${f.box?(f.box.kind==='predicted'?'预测位置（非检测）':'模型检测成功'):'未检测到目标'}`)}
function buttons(){const ok=frames.length>0;$('prev').disabled=!ok;$('next').disabled=!ok;$('download').disabled=!ok}
$('analyze').onclick=async()=>{if(!detector||analyzing||!Number.isFinite(video.duration))return;analyzing=true;cancel=false;frames=[];last=null;velocity=[0,0];misses=0;observed=predicted=roiHits=globalHits=identityResets=0;buttons();const fps=Number($('fps').value),threshold=Math.max(.1,Math.min(.9,Number($('threshold').value)||.3)),count=Math.floor(Math.max(0,video.duration-.04)*fps)+1;let found=0,loss=0,longest=0;
 try{for(let i=0;i<count;i++){if(cancel)break;const t=Math.min(video.duration-.04,i/fps);await seek(t);ctx.drawImage(video,0,0,W,H);const image=ctx.getImageData(0,0,W,H),box=trackFrame(threshold,i);if(box?.kind==='observed'){found++;loss=0}else{loss++;longest=Math.max(longest,loss)}frames.push({t,image,box});$('progress').value=Math.round(100*(i+1)/count);show('status',`分析 ${i+1}/${count}，检测到目标 ${found} 帧`);await new Promise(r=>setTimeout(r,0))}}catch(e){show('status','分析中断：'+e.message)}finally{analyzing=false;index=0;buttons();render();show('metrics',`已分析 ${frames.length} 帧 · 真实检测 ${found} 帧 · 检测率 ${frames.length?(found/frames.length*100).toFixed(1):0}% · 预测补偿 ${predicted} 帧 · ROI 命中 ${roiHits} · 全图命中 ${globalHits} · 身份重置 ${identityResets} · 最长连续漏检 ${longest} 帧`)}};
$('cancel').onclick=()=>{cancel=true};$('prev').onclick=()=>{index=Math.max(0,index-1);render()};$('next').onclick=()=>{index=Math.min(frames.length-1,index+1);render()};
$('download').onclick=()=>{if(!frames.length)return;const rows=['time_seconds,track_id,model_observed,predicted,source,x,y,width,height,confidence'];for(const f of frames){const b=f.box;rows.push([f.t.toFixed(3),b?1:'',b?.kind==='observed'?1:0,b?.kind==='predicted'?1:0,b?.source||'',b?b.x.toFixed(1):'',b?b.y.toFixed(1):'',b?b.w.toFixed(1):'',b?b.h.toFixed(1):'',b?b.score.toFixed(4):''].join(','))}const url=URL.createObjectURL(new Blob([rows.join('\n')],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='SkiVision_V5_5_2_skier_tracking.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),10000)};
init();
