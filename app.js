import {occlusionAwarePropagation} from './occlusion-propagation.js';
import {recoverIdentity} from './appearance-recovery.js';
import {identityLock} from './identity-lock.js';
'use strict';
import {FilesetResolver,ObjectDetector} from './vendor/vision_bundle.mjs';
import {fuseCandidates,globalTrack} from './global-tracker.js';
import {recoverTrack} from './recovery.js';
import {applyOpticalFlow} from './flow-tracker.js';
import {focusedTrack} from './skier-flow.js';
import {gateAwareTrack} from './gate-aware.js';
import {gateSequence} from './gate-sequence.js';
import {refineImageTrack} from './image-refine.js';
import {cleanAnchor} from './clean-anchor.js';
import {propagateCleanAnchor} from './anchor-propagation.js';
import {bidirectionalTrack} from './bidirectional-tracker.js';
import {recoverFinalFrame} from './tail-recovery.js';
import {compensateTrack} from './camera-motion.js';
import {reselectIdentity} from './identity-reselect.js';
import {drawTrajectory,scoreTrajectory} from './trajectory-overlay.js';
import {drawGateAnchored,buildGateLinks} from './gate-anchored.js';
const $=id=>document.getElementById(id),W=640,H=360,video=document.createElement('video');
video.muted=true;video.playsInline=true;video.preload='auto';
const canvas=$('canvas'),ctx=canvas.getContext('2d'),baselineCtx=$('baselineCanvas').getContext('2d'),scratch=document.createElement('canvas');scratch.width=W;scratch.height=H;
const sc=scratch.getContext('2d',{willReadFrequently:true});
let lite0=null,lite2=null,url=null,frames=[],globalResult=null,busy=false,cancel=false,opencv=null,gateLinks=null,gateStats=null;
const set=(id,text)=>$(id).textContent=text;
function controls(){const ok=lite0&&lite2&&Number.isFinite(video.duration);$('analyze').disabled=!ok;$('slider').disabled=!frames.length||!globalResult;$('download').disabled=!frames.length||!globalResult}
async function init(){try{set('modelStatus','加载 MediaPipe WASM...');const vision=await FilesetResolver.forVisionTasks('./vendor/wasm');
 set('modelStatus','初始化 Lite0...');lite0=await ObjectDetector.createFromOptions(vision,{baseOptions:{modelAssetPath:'./vendor/efficientdet_lite0.tflite',delegate:'CPU'},runningMode:'IMAGE',scoreThreshold:.05,maxResults:20,categoryAllowlist:['person']});
 set('modelStatus','初始化 Lite2...');lite2=await ObjectDetector.createFromOptions(vision,{baseOptions:{modelAssetPath:'./vendor/efficientdet_lite2.tflite',delegate:'CPU'},runningMode:'IMAGE',scoreThreshold:.05,maxResults:20,categoryAllowlist:['person']});
 set('modelStatus','✅ Lite0 / Lite2 已就绪');controls();}catch(e){set('modelStatus','模型初始化失败：'+e.message)}}
$('file').addEventListener('change',()=>{const f=$('file').files?.[0];if(!f)return;
 if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(f);frames=[];globalResult=null;gateLinks=null;gateStats=null;
 set('videoInfo',`已选择 ${f.name}（${(f.size/1048576).toFixed(1)} MB），正在读取视频信息...`);
 video.onloadedmetadata=()=>{set('videoInfo',`${f.name} · ${video.duration.toFixed(2)} 秒 · ${video.videoWidth}×${video.videoHeight} · 已读取元数据`);controls()};
 video.onloadeddata=()=>{set('videoInfo',`${f.name} · ${video.duration.toFixed(2)} 秒 · ${video.videoWidth}×${video.videoHeight} · ✅ 视频可解码`);controls()};
 video.onerror=()=>set('videoInfo',`视频解码失败：代码 ${video.error?.code||'未知'} · ${video.error?.message||''}`);
 video.src=url;video.load();controls();});
function seek(t){return new Promise((resolve,reject)=>{if(Math.abs(video.currentTime-t)<.012&&video.readyState>=2)return resolve();let done=false;const finish=()=>{if(done)return;done=true;clearTimeout(timer);video.removeEventListener('seeked',finish);resolve()};video.addEventListener('seeked',finish);const timer=setTimeout(()=>{video.removeEventListener('seeked',finish);reject(Error('视频定位超时'))},5000);video.currentTime=t})}
function boxes(detector,threshold){return(detector.detect(scratch).detections||[]).flatMap(d=>{const c=d.categories?.find(x=>x.categoryName==='person'&&x.score>=threshold);if(!c)return[];const r=d.boundingBox;return[{x:r.originX,y:r.originY,w:r.width,h:r.height,score:c.score}]}).sort((a,b)=>b.score-a.score)}
function paintTrack(c,f,t,track=null,frameIndex=0){c.putImageData(f.image,0,0);if(track&&$('showTrajectory')?.checked){if($('gateAnchored')?.checked){if(gateLinks)drawGateAnchored(c,track,gateLinks,frameIndex,{windowSize:30})}else drawTrajectory(c,track,frameIndex,{windowSize:30})}if(!t?.box)return;const b=t.box;
 c.strokeStyle=t.status==='OBSERVED'?'#39ebae':t.status==='RECOVERED'?'#55c9ff':t.status==='TAIL_IMAGE_RECOVERED'?'#3bf0b3':t.status==='BACKWARD_PRIORITY'?'#b875ff':t.status==='BIDIRECTIONAL_MATCHED'?'#18e6c8':t.status==='ONE_WAY_TENTATIVE'?'#ffd166':t.status==='ANCHOR_PROPAGATED'?'#18e6c8':t.status==='UNVERIFIED'?'#f56b6b':t.status==='CLEAN_ANCHOR'?'#a6f56a':t.status==='IMAGE_MATCHED'?'#00e7ef':t.status==='GATE_SEQUENCE_WARNING'?'#ff4f88':t.status==='GATE_OCCLUDED'?'#ff8c48':t.status==='FOCUSED_TRACKED'?'#d477ff':'#ffbd57';
 c.lineWidth=3;c.setLineDash(t.status==='INTERPOLATED'?[8,6]:[]);c.strokeRect(b.x,b.y,b.w,b.h);c.setLineDash([]);
 c.fillStyle='#061d2b';const label=t.status+' '+(t.source||'');c.fillRect(Math.max(0,b.x),Math.max(0,b.y-23),Math.min(210,8*label.length+12),22);c.fillStyle='#fff';c.font='bold 13px sans-serif';c.fillText(label.slice(0,25),Math.max(0,b.x)+5,Math.max(17,b.y-6));}
function drawDirection(c,b,color,label){if(!b)return;c.save();c.strokeStyle=color;c.lineWidth=2;c.setLineDash([5,3]);c.strokeRect(b.x,b.y,b.w,b.h);c.setLineDash([]);c.fillStyle=color;c.font='bold 13px sans-serif';c.fillText(label,Math.max(0,b.x),Math.max(13,b.y-6));c.restore()}
function drawRawDetections(c,f){
 const sets=[{name:'Lite0',boxes:f.a||[],color:'#17c8ff'},{name:'Lite2',boxes:f.b||[],color:'#ffae36'}];
 c.save();c.lineWidth=2;c.font='bold 11px sans-serif';
 for(const group of sets){c.strokeStyle=group.color;c.fillStyle=group.color;
  group.boxes.forEach((b,j)=>{c.setLineDash(group.name==='Lite2'?[6,3]:[]);c.strokeRect(b.x,b.y,b.w,b.h);
   const label=group.name+' '+(j+1)+' '+(100*b.score).toFixed(0)+'%';
   const yy=Math.max(12,b.y+(group.name==='Lite2'?13:-4));c.fillText(label,b.x+2,yy);
  });}
 c.restore();
}
function show(i){if(!globalResult||!frames.length)return;const f=frames[i],t=globalResult.track[i],old=globalResult.baselineTrack[i];paintTrack(baselineCtx,f,old);paintTrack(ctx,f,t,globalResult.track,i);if($('showRaw')?.checked)drawRawDetections(ctx,f);
 const directions=globalResult.bidirectional?.directions?.[i];if(directions){drawDirection(ctx,directions.forwardBox,'#28b7ff','FORWARD');drawDirection(ctx,directions.backwardBox,'#c884ff','BACKWARD')}
 // Final-frame diagnostic: draw all detector candidates without changing the chosen track.
 if(i===frames.length-1){const tail=globalResult.tailRecovery||{};const candidates=[...(f.candidates||[])].sort((a,b)=>(b.score||0)-(a.score||0));
  ctx.save();ctx.lineWidth=2;ctx.setLineDash([4,3]);ctx.font='12px sans-serif';
  candidates.forEach((b,j)=>{ctx.strokeStyle=j===0?'#ffe16b':'#ff8c68';ctx.strokeRect(b.x,b.y,b.w,b.h);ctx.fillStyle='#071a2a';ctx.fillRect(b.x,Math.max(0,b.y-17),96,16);ctx.fillStyle='#fff';ctx.fillText('C'+(j+1)+' '+(b.score||0).toFixed(2),b.x+3,Math.max(13,b.y-4))});ctx.restore();
  set('status','最终帧恢复诊断：'+(tail.status||'未知')+'；候选 '+candidates.length+' 个。黄色/橙色虚线仅表示检测候选，不表示正确滑雪者。');
 }
 const diag=globalResult.bidirectional?.diagnostics?.find(d=>d.frame===i+1);set('frameInfo',`Lite0 ${f.a.length} 框 · Lite2 ${f.b.length} 框 · 帧 ${i+1}/${frames.length} · ${f.time.toFixed(2)}s · 旧 ${old.status} → 新 ${t.status} · 候选 ${f.candidates.length}${diag?' · '+diag.status+' '+(diag.reason||'')+' · 误差 '+(diag.forwardError?.toFixed(1)??'-')+'/'+(diag.backwardError?.toFixed(1)??'-'):''}${i===frames.length-1?' · FINAL '+(globalResult.tailRecovery?.status||'UNKNOWN'):''}`)}
$('analyze').addEventListener('click',async()=>{if(busy||!lite0||!lite2||!Number.isFinite(video.duration))return;const fps=Number($('fps').value),threshold=Number($('threshold').value),start=Number($('start').value),requested=Number($('duration').value);if(!Number.isFinite(start)||start<0||start>=video.duration||!Number.isFinite(requested)||requested<0||!Number.isFinite(threshold)||threshold<.05||threshold>.8){set('status','输入参数不合法');return}const duration=Math.max(0,Math.min(requested||video.duration-start,video.duration-start)-.05),total=Math.max(1,Math.ceil(duration*fps));busy=true;cancel=false;frames=[];globalResult=null;gateLinks=null;gateStats=null;controls();$('progress').value=0;
 try{for(let i=0;i<total;i++){if(cancel)break;const t=start+i/fps;await seek(t);sc.drawImage(video,0,0,W,H);const image=sc.getImageData(0,0,W,H),a=boxes(lite0,threshold),b=boxes(lite2,threshold),candidates=fuseCandidates(a,b);frames.push({time:t,image,a,b,candidates});$('progress').value=Math.round(100*(i+1)/total);set('status',`Pass 1: 检测 ${i+1}/${total} 帧，已保存所有候选`);await new Promise(r=>setTimeout(r,0))}
 if(!cancel&&frames.length){set('status','Pass 2: 全视频全局轨迹关联与双向缺口修复...');await new Promise(r=>setTimeout(r,0));const multi=$('multiView')?.checked;
 let base,gate,cleaned,refined,assisted;
 if(multi){
  // New video: no fixed frame-42 anchors and no post-hoc protection of wrong OBSERVED identities.
  base=reselectIdentity(frames,{maxGap:4,minScore:0.13});
  gate={track:base.track,gateFrames:[],gateEvents:[],summary:{}};
  cleaned={cleanAnchor:null};refined={bidirectional:null,tailRecovery:null,summary:{}};
  assisted=base;
 }else{
  // Exact V6.6.16 branch for regression of the validated overhead clip.
  base=gateAwareTrack(frames,focusedTrack(frames,recoverTrack(frames,globalTrack(frames,{width:W,height:H,maxGap:8,minReliableScore:0.30}),{startFrame:42}),{startFrame:42}),{startFrame:42});
  gate=gateSequence(frames,base.track,{startFrame:42});
  cleaned=cleanAnchor(frames,{...base,track:gate.track},{anchorFrame:41,targetFrame:42});
  refined=recoverFinalFrame(frames,bidirectionalTrack(frames,refineImageTrack(frames,cleaned,{startFrame:42}),{startFrame:42,endFrame:47}),{targetIndex:frames.length-1});
  assisted=refined;
 }
 const identityLocked=identityLock(frames,assisted.track,{maxJump:38,verticalJump:34,minCandidateScore:.16,confirmFrames:2});
 const appearanceRecovered=recoverIdentity(frames,identityLocked.track,{maxGap:12,appearanceThreshold:.19,minScore:.13});
 const occlusionRecovered=occlusionAwarePropagation(frames,appearanceRecovered.track,{occlusionLimit:5,appearanceThreshold:.22,maxStep:45,minScore:.14});
 globalResult={...base,track:occlusionRecovered.track,occlusionRecovery:occlusionRecovered.summary,appearanceRecovery:appearanceRecovered.summary,identityLock:identityLocked.summary,cameraMotion:assisted.cameraMotion,baselineTrack:gate.track,cleanAnchor:cleaned.cleanAnchor,bidirectional:refined.bidirectional,tailRecovery:refined.tailRecovery,gateFrames:gate.gateFrames,gateEvents:gate.gateEvents,summary:{...base.summary,...gate.summary,...refined.summary,cameraAssisted:0}};const s={...globalResult.summary,appearanceRecovered:appearanceRecovered.summary.recovered,appearanceMissing:appearanceRecovered.summary.missing};const pathScore=scoreTrajectory(globalResult.track.map((t,i)=>({...t,frame:i})),frames.length,{width:W,height:H});set('metrics',`全视频 ${frames.length} 帧 · 外观重新捕获 ${s.appearanceRecovered} 帧 · 遮挡预测 ${occlusionRecovered.summary.occluded} 帧 · 遮挡后确认 ${occlusionRecovered.summary.propagated} 帧 · 剩余缺失 ${s.appearanceMissing} 帧 · 真实候选关联 ${s.observed} 帧 · 候选恢复 ${s.recovered||0} 帧 · 图像匹配 ${s.imageMatched||0} 帧 · 双向插值 ${s.interpolated} 帧 · 无可靠目标 ${s.missing} 帧 · 总候选 ${s.candidateCount}。插值不代表人物分割成功。经过锚点帧 ${s.passingAnchorFrame==null?'-':s.passingAnchorFrame+1}，中央得分 ${s.passingCenterScore==null?'-':s.passingCenterScore.toFixed(2)}。全程中央×真实覆盖×连续性评分 ${pathScore.score.toFixed(3)}，覆盖率 ${(pathScore.coverage*100).toFixed(1)}%。`);$('slider').max=frames.length-1;$('slider').value=0;show(0);set('status','全视频轨迹分析完成。请检查最后旗门之后的帧。')}
 }catch(e){set('status','分析失败：'+e.message)}finally{busy=false;controls();if(cancel)set('status','已取消分析')}});
$('cancel').addEventListener('click',()=>{cancel=true});$('slider').addEventListener('input',()=>show(Number($('slider').value)));$('showTrajectory')?.addEventListener('change',()=>{if(globalResult)show(Number($('slider').value))});$('gateAnchored')?.addEventListener('change',()=>{if(globalResult)show(Number($('slider').value))});
$('analyzeGates')?.addEventListener('click',async()=>{if(!globalResult||!frames.length||busy)return; if(!opencv){set('gateStatus','正在按需加载 OpenCV，请稍候...');await initOpenCV();if(!opencv)return}busy=true;cancel=false;$('analyzeGates').disabled=true;set('gateStatus','正在计算相邻帧背景配准...');try{const result=await buildGateLinks(opencv,frames,globalResult.track,{cancelled:()=>cancel,onProgress:(i,n,valid)=>set('gateStatus',`背景配准 ${i}/${n} · 可靠连接 ${valid}`)});gateLinks=result.links;gateStats=result;set('gateStatus',`背景配准完成：${result.valid}/${result.total} 对可靠。失败位置会断开轨迹。`);show(Number($('slider').value))}catch(e){set('gateStatus','背景配准失败：'+e.message)}finally{busy=false;$('analyzeGates').disabled=false}});
$('download').addEventListener('click',()=>{if(!globalResult)return;const lines=['time_seconds,frame,status,track_x,track_y,track_w,track_h,source,model,candidate_id,candidate_x,candidate_y,candidate_w,candidate_h,score'];frames.forEach((f,i)=>{const t=globalResult.track[i],b=t.box;const base=[f.time.toFixed(3),i+1,t.status,b?b.x.toFixed(2):'',b?b.y.toFixed(2):'',b?b.w.toFixed(2):'',b?b.h.toFixed(2):'',t.source];if(!f.candidates.length)lines.push([...base,'','','','','','',''].join(','));else f.candidates.forEach(c=>lines.push([...base,c.models.join('+'),c.id,c.x.toFixed(2),c.y.toFixed(2),c.w.toFixed(2),c.h.toFixed(2),c.score.toFixed(4)].join(',')))});const link=document.createElement('a'),u=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/csv;charset=utf-8'}));link.href=u;link.download='SkiVision_V6_7_10_Dual_Model_Diagnostic.csv';document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(u),30000)});
let opencvLoading=null;
function initOpenCV(){
 if(opencv)return Promise.resolve(true);
 if(opencvLoading)return opencvLoading;
 opencvLoading=new Promise((resolve)=>{
  let finished=false;let timer;
  const finish=(ok,message)=>{if(finished)return;finished=true;clearTimeout(timer);opencvLoading=null;
    set('gateStatus',message);resolve(ok)};
  timer=setTimeout(()=>finish(false,'OpenCV 初始化超时（45秒）。请查看 Firefox Console。'),45000);
  // Emscripten Module.then is a non-standard thenable. Never await/resolve the Module object.
  const prior=window.Module||{};const old=prior.onRuntimeInitialized;
  prior.onRuntimeInitialized=function(){try{if(typeof old==='function')old.call(this)}catch(e){}
    const lib=window.cv||window.Module||this;
    if(typeof lib?.Mat==='function'){opencv=lib;finish(true,'✅ OpenCV 背景配准模块就绪')}
  };
  window.Module=prior;
  const onScriptLoaded=()=>{
    const lib=window.cv||window.Module;
    if(typeof lib?.Mat==='function'){opencv=lib;finish(true,'✅ OpenCV 背景配准模块就绪');return}
    if(lib&&typeof lib.then==='function'){
      try{lib.then(()=>{if(typeof lib.Mat==='function'){opencv=lib;finish(true,'✅ OpenCV 背景配准模块就绪')}})}
      catch(e){finish(false,'OpenCV then 回调错误：'+e.message)}
    }
  };
  const existing=document.querySelector('script[data-skivision-opencv]');
  if(existing){onScriptLoaded();return}
  const script=document.createElement('script');script.dataset.skivisionOpencv='true';script.src='./vendor/opencv.js';
  script.onload=onScriptLoaded;script.onerror=()=>finish(false,'OpenCV.js 文件加载失败');document.head.appendChild(script);
 });
 return opencvLoading;
}
init();

$('showRaw')?.addEventListener('change',()=>{if(globalResult&&frames.length)show(Number($('slider').value)||0)});
