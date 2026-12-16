'use strict';
import {FilesetResolver,ObjectDetector,ImageEmbedder} from './vendor/vision_bundle.mjs';
const $=id=>document.getElementById(id),W=640,H=360,video=document.createElement('video'),canvas=$('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});
video.muted=true;video.playsInline=true;video.preload='auto';
let lite0=null,lite2=null,embedder=null,url=null,frames=[],frameIndex=0,anchor=null,selected=null,analyzing=false,cancel=false;
const say=(id,msg)=>$(id).textContent=msg;
function controls(){const ok=lite0&&lite2&&embedder&&Number.isFinite(video.duration);$('analyze').disabled=!ok;for(const id of ['prev','next','anchor','download'])$(id).disabled=!frames.length}
async function models(){try{const wasm=await FilesetResolver.forVisionTasks('./vendor/wasm');const opts=name=>({baseOptions:{modelAssetPath:'./vendor/'+name+'.tflite',delegate:'CPU'},runningMode:'IMAGE',scoreThreshold:.1,maxResults:20,categoryAllowlist:['person']});
 lite0=await ObjectDetector.createFromOptions(wasm,opts('efficientdet_lite0'));say('modelStatus','Lite0 已就绪，加载 Lite2...');
 lite2=await ObjectDetector.createFromOptions(wasm,opts('efficientdet_lite2'));say('modelStatus','Lite0/Lite2 已就绪，加载 MobileNet-V3...');
 embedder=await ImageEmbedder.createFromOptions(wasm,{baseOptions:{modelAssetPath:'./vendor/mobilenet_v3_small.tflite',delegate:'CPU'},runningMode:'IMAGE',l2Normalize:true});say('modelStatus','✅ Lite0、Lite2 和 MobileNet-V3 全部就绪');controls()}
 catch(e){say('modelStatus','❌ 模型加载失败：'+e.message)}}
$('file').addEventListener('change',()=>{const f=$('file').files?.[0];if(!f)return;if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(f);frames=[];anchor=null;selected=null;say('videoStatus',f.name+' 正在读取...');video.onloadedmetadata=()=>{say('videoStatus',`${f.name} · ${video.duration.toFixed(2)}s · ${video.videoWidth}×${video.videoHeight}`);controls()};video.onerror=()=>say('videoStatus','视频解码失败：'+(video.error?.code||'未知'));video.src=url;video.load();controls()});
function seek(t){return new Promise((resolve,reject)=>{if(Math.abs(video.currentTime-t)<.015&&video.readyState>=2)return resolve();let done=false;const finish=()=>{if(done)return;done=true;clearTimeout(timer);video.removeEventListener('seeked',finish);resolve()};video.addEventListener('seeked',finish);const timer=setTimeout(()=>{video.removeEventListener('seeked',finish);reject(Error('视频定位超时'))},5000);video.currentTime=t})}
function boxes(detector,threshold,source){return detector.detect(canvas).detections.filter(d=>d.categories?.some(c=>c.categoryName==='person'&&c.score>=threshold)).map(d=>{const b=d.boundingBox,c=d.categories.find(c=>c.categoryName==='person');return {x:b.originX,y:b.originY,w:b.width,h:b.height,score:c.score,source}})}
function overlap(a,b){const x=Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)),y=Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));return x*y/Math.max(1,a.w*a.h+b.w*b.h-x*y)}
function cropEmbedding(img,b){const x=Math.max(0,Math.floor(b.x)),y=Math.max(0,Math.floor(b.y)),w=Math.min(img.width-x,Math.ceil(b.w)),h=Math.min(img.height-y,Math.ceil(b.h));if(w<6||h<10)return null;
 const src=document.createElement('canvas');src.width=img.width;src.height=img.height;src.getContext('2d').putImageData(img,0,0);
 const crop=document.createElement('canvas');crop.width=128;crop.height=128;const c=crop.getContext('2d');c.fillStyle='#aaa';c.fillRect(0,0,128,128);const scale=Math.min(128/w,128/h);c.drawImage(src,x,y,w,h,(128-w*scale)/2,(128-h*scale)/2,w*scale,h*scale);
 const e=embedder.embed(crop);const v=e.embeddings?.[0]?.floatEmbedding;if(!v)return null;return Array.from(v)}
function similarity(a,b){if(!a||!b||a.length!==b.length)return null;let dot=0,aa=0,bb=0;for(let i=0;i<a.length;i++){dot+=a[i]*b[i];aa+=a[i]*a[i];bb+=b[i]*b[i]}return aa>0&&bb>0?dot/Math.sqrt(aa*bb):null}
function rescore(){for(const f of frames){let best=null,bestScore=-Infinity;for(const c of f.candidates){c.similarity=similarity(anchor?.embedding,c.embedding);if(c.similarity!==null&&c.similarity>bestScore){bestScore=c.similarity;best=c}}f.best=best}}
function draw(){if(!frames.length)return;const f=frames[frameIndex];ctx.putImageData(f.image,0,0);ctx.font='bold 12px system-ui';for(const [i,b] of f.candidates.entries()){
 ctx.save();ctx.strokeStyle=b.source==='Lite0'?'#18c8ff':'#ffad37';ctx.setLineDash(b.source==='Lite2'?[5,3]:[]);ctx.lineWidth=2;ctx.strokeRect(b.x,b.y,b.w,b.h);ctx.fillStyle=ctx.strokeStyle;ctx.fillText(`${i+1} ${b.source} ${(b.score*100).toFixed(0)}%`,b.x+2,Math.max(13,b.y-5));ctx.restore()}
 if(f.best&&anchor){ctx.strokeStyle='#54ef83';ctx.lineWidth=3;ctx.strokeRect(f.best.x-2,f.best.y-2,f.best.w+4,f.best.h+4)}
 say('frameInfo',`帧 ${frameIndex+1}/${frames.length} · ${f.t.toFixed(2)}s · 候选 ${f.candidates.length} · 最高外观相似度 ${f.best?.similarity?.toFixed(3)??'-'}`);
 say('anchorInfo',anchor?`身份参考：第 ${anchor.frame+1} 帧 / 候选 ${anchor.index+1}。点击其他候选框可更换参考。`:'未找到可靠参考，请点击正确候选框。')}
$('analyze').onclick=async()=>{if(analyzing||!lite0||!lite2||!embedder)return;analyzing=true;cancel=false;frames=[];anchor=null;selected=null;controls();const fps=Number($('fps').value),threshold=Math.max(.1,Math.min(.9,Number($('threshold').value)||.15)),count=Math.floor(Math.max(0,video.duration-.04)*fps)+1;
 try{for(let i=0;i<count;i++){if(cancel)break;const t=Math.min(video.duration-.04,i/fps);await seek(t);ctx.drawImage(video,0,0,W,H);const a=boxes(lite0,threshold,'Lite0'),b=boxes(lite2,threshold,'Lite2');const image=ctx.getImageData(0,0,W,H),candidates=[];
  for(const c of [...a,...b]){if(candidates.some(x=>overlap(x,c)>.75))continue;c.embedding=cropEmbedding(image,c);if(c.embedding)candidates.push(c)}
  frames.push({t,image,candidates,best:null});$('progress').value=Math.round(100*(i+1)/count);say('status',`已分析 ${i+1}/${count} 帧，提取外观特征 ${candidates.length} 个`);await new Promise(r=>setTimeout(r,0))}
  // Automatically select a first reference from temporally supported candidates, not simply highest confidence.
  let winner=null,rank=-Infinity;for(let i=0;i<Math.min(frames.length,25);i++)for(let j=0;j<frames[i].candidates.length;j++){
   const c=frames[i].candidates[j];let support=0;for(let k=i+1;k<Math.min(frames.length,i+4);k++)if(frames[k].candidates.some(x=>similarity(x.embedding,c.embedding)>.80)){support++;break}
   const score=support*3+c.score;if(score>rank){rank=score;winner={frame:i,index:j,embedding:c.embedding}}}
  anchor=winner;rescore();frameIndex=0;draw();say('summary',`分析完成 ${frames.length} 帧。已生成候选外观嵌入。请检查绿色框是否持续对应同一目标，尤其是人物重叠和旗门附近。`)
 }catch(e){say('status','分析中断：'+e.message)}finally{analyzing=false;controls();if(frames.length)draw()}};
$('cancel').onclick=()=>{cancel=true};$('prev').onclick=()=>{frameIndex=Math.max(0,frameIndex-1);draw()};$('next').onclick=()=>{frameIndex=Math.min(frames.length-1,frameIndex+1);draw()};
canvas.addEventListener('click',e=>{if(!frames.length)return;const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*W/r.width,y=(e.clientY-r.top)*H/r.height;const f=frames[frameIndex];const j=f.candidates.findIndex(c=>x>=c.x&&x<=c.x+c.w&&y>=c.y&&y<=c.y+c.h);if(j<0)return;anchor={frame:frameIndex,index:j,embedding:f.candidates[j].embedding};rescore();draw()});
$('anchor').onclick=()=>{if(!frames.length)return;const f=frames[frameIndex],j=f.candidates.indexOf(f.best);if(j>=0){anchor={frame:frameIndex,index:j,embedding:f.candidates[j].embedding};rescore();draw()}};
$('download').onclick=()=>{if(!frames.length)return;const rows=['frame,time,model,candidate,x,y,w,h,confidence,cosine_similarity,highest_similarity'];frames.forEach((f,i)=>f.candidates.forEach((c,j)=>rows.push([i+1,f.t.toFixed(3),c.source,j+1,c.x.toFixed(1),c.y.toFixed(1),c.w.toFixed(1),c.h.toFixed(1),c.score.toFixed(3),c.similarity?.toFixed(4)||'',f.best===c?1:0].join(','))));const u=URL.createObjectURL(new Blob([rows.join('\n')],{type:'text/csv'})),a=document.createElement('a');a.href=u;a.download='SkiVision_V6_6_19a_ReID_Feasibility.csv';a.click();setTimeout(()=>URL.revokeObjectURL(u),10000)};
models();
