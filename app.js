'use strict';
const $=id=>document.getElementById(id),W=640,H=360,A=document.createElement('video'),B=document.createElement('video');
[A,B].forEach(v=>{v.muted=true;v.playsInline=true;v.preload='auto'});
const canvas=$('preview'),ctx=canvas.getContext('2d',{willReadFrequently:true}),off=document.createElement('canvas');off.width=W;off.height=H;const oc=off.getContext('2d',{willReadFrequently:true});
let worker=null,ready=false,pending=null,seq=0,urls=[null,null],best=null,busy=false,debug=true,running=false,currentOffset=0,goodFrames=0,badFrames=0,lastGoodH=null,lastGoodBTime=null;
const status=s=>$('status').textContent=s;
function update(){const ok=ready&&Number.isFinite(A.duration)&&Number.isFinite(B.duration);$('sync').disabled=!ok;$('compare').disabled=!best;$('dynamic').disabled=!best}
function load(id,v,i){$(id).addEventListener('change',()=>{const f=$(id).files?.[0];if(!f)return;if(urls[i])URL.revokeObjectURL(urls[i]);urls[i]=URL.createObjectURL(f);v.src=urls[i];v.load();best=null;v.onloadedmetadata=()=>{$(i?'bInfo':'aInfo').textContent=`${f.name} · ${v.duration.toFixed(1)}s`;update()};v.onerror=()=>status('视频解码失败：'+(v.error?.code||'unknown'))})}
load('a',A,0);load('b',B,1);
function init(){const w=new Worker('./opencv-worker.js');worker=w;const timer=setTimeout(()=>{if(!ready)$('model').textContent='OpenCV 初始化超时'},60000);w.onmessage=e=>{const m=e.data;if(m.type==='ready'){clearTimeout(timer);ready=true;$('model').textContent='✅ OpenCV 自动背景匹配已就绪';update()}else if(m.type==='error'){$('model').textContent='OpenCV 错误：'+m.message;pending?.reject(Error(m.message));pending=null}else if(m.type==='result'&&pending?.id===m.id){const p=pending;pending=null;p.resolve(m)}};w.onerror=e=>$('model').textContent='Worker 错误：'+e.message}
function seek(v,t){return new Promise((resolve,reject)=>{if(Math.abs(v.currentTime-t)<.04&&v.readyState>=2)return resolve();let done=false;const finish=()=>{if(done)return;done=true;clearTimeout(timer);v.removeEventListener('seeked',finish);resolve()};v.addEventListener('seeked',finish);const timer=setTimeout(()=>{v.removeEventListener('seeked',finish);reject(Error('视频定位超时'))},3500);v.currentTime=t})}
function capture(v){oc.clearRect(0,0,W,H);oc.drawImage(v,0,0,W,H);return oc.getImageData(0,0,W,H)}
function match(a,b){return new Promise((resolve,reject)=>{const id=++seq;pending={id,resolve,reject};const aa=new Uint8Array(a.data),bb=new Uint8Array(b.data);worker.postMessage({type:'match',id,a:aa.buffer,b:bb.buffer,width:W,height:H},[aa.buffer,bb.buffer]);setTimeout(()=>{if(pending?.id===id){pending=null;reject(Error('匹配超时'))}},12000)})}
function settings(){const windowSec=Math.max(2,Math.min(20,Number($('window').value)||8)),step=Math.max(.5,Math.min(2,Number($('step').value)||1));return {windowSec,step}}
$('sync').onclick=async()=>{if(busy||!ready)return;running=false;currentOffset=0;lastGoodH=null;busy=true;best=null;update();const s=settings();const na=Math.floor(Math.min(s.windowSec,A.duration-.1)/s.step)+1,nb=Math.floor(Math.min(s.windowSec,B.duration-.1)/s.step)+1;const total=na*nb;let checked=0,high=-1;try{const framesA=[],framesB=[];for(let i=0;i<na;i++){const t=Math.min(A.duration-.1,i*s.step);await seek(A,t);framesA.push({t,image:capture(A)})}for(let j=0;j<nb;j++){const t=Math.min(B.duration-.1,j*s.step);await seek(B,t);framesB.push({t,image:capture(B)})}
 for(const a of framesA){for(const b of framesB){const m=await match(a.image,b.image);checked++;$('progress').value=Math.round(checked/total*100);if(m.ok){const score=m.inliers/Math.max(1,m.candidates);if(m.inliers>=35&&score>.55&&m.medianError<=4){const candidate={a:a.t,b:b.t,inliers:m.inliers,ratio:score,h:m.h,medianError:m.medianError};if(!best||Math.max(candidate.a,candidate.b)<Math.max(best.a,best.b)||Math.max(candidate.a,candidate.b)===Math.max(best.a,best.b)&&candidate.inliers>best.inliers)best=candidate;high=Math.max(high,m.inliers)}}status(`正在寻找共同雪道：${checked}/${total}`);await new Promise(r=>setTimeout(r,0))}}if(best){$('aStart').value=best.a.toFixed(1);$('bStart').value=best.b.toFixed(1);status(`找到最早可靠的共同背景：A ${best.a.toFixed(1)}s / B ${best.b.toFixed(1)}s · ${best.inliers} 内点。注意：尚未验证滑雪者经过旗门的事件。`);await preview()}else status('未找到可靠共同背景。可扩大搜索时间或检查是否拍摄同一雪道。')}catch(e){status('自动匹配失败：'+e.message)}finally{busy=false;update()}};
function project(h,x,y){const d=h[6]*x+h[7]*y+h[8];return Math.abs(d)>1e-9?[(h[0]*x+h[1]*y+h[2])/d,(h[3]*x+h[4]*y+h[5])/d]:null}
function triangle(c,img,src,dst){const [a,b,d]=src,[u,v,w]=dst;const den=a[0]*(b[1]-d[1])+b[0]*(d[1]-a[1])+d[0]*(a[1]-b[1]);if(Math.abs(den)<1e-5)return;const ax=(u[0]*(b[1]-d[1])+v[0]*(d[1]-a[1])+w[0]*(a[1]-b[1]))/den,ay=(u[1]*(b[1]-d[1])+v[1]*(d[1]-a[1])+w[1]*(a[1]-b[1]))/den,bx=(u[0]*(d[0]-b[0])+v[0]*(a[0]-d[0])+w[0]*(b[0]-a[0]))/den,by=(u[1]*(d[0]-b[0])+v[1]*(a[0]-d[0])+w[1]*(b[0]-a[0]))/den;c.save();c.beginPath();c.moveTo(...u);c.lineTo(...v);c.lineTo(...w);c.closePath();c.clip();c.setTransform(ax,ay,bx,by,u[0]-ax*a[0]-bx*a[1],u[1]-ay*a[0]-by*a[1]);c.drawImage(img,0,0,W,H);c.restore()}
function drawAligned(h){const n=10;for(let y=0;y<n;y++)for(let x=0;x<n;x++){const p=[[x*W/n,y*H/n],[(x+1)*W/n,y*H/n],[(x+1)*W/n,(y+1)*H/n],[x*W/n,(y+1)*H/n]],q=p.map(v=>project(h,...v));if(q.some(v=>!v))continue;triangle(ctx,B,[p[0],p[1],p[2]],[q[0],q[1],q[2]]);triangle(ctx,B,[p[0],p[2],p[3]],[q[0],q[2],q[3]])}}
async function preview(){if(!best)return;const ta=Number($('aStart').value),tb=Number($('bStart').value);if(!Number.isFinite(ta)||!Number.isFinite(tb)||ta<0||tb<0||ta>=A.duration||tb>=B.duration){status('起点超出视频范围');return}await Promise.all([seek(A,ta),seek(B,tb)]);let h=best.h;
// If the user manually changes the timestamps, recompute the homography for that exact pair.
if(Math.abs(ta-best.a)>.04||Math.abs(tb-best.b)>.04){const m=await match(capture(A),capture(B));if(!m.ok){status('调整后的画面配准失败：'+(m.error||'几何质量不足'));return}h=m.h;status(`当前画面：${m.inliers} 内点，中位误差 ${m.medianError.toFixed(2)}px`)}
ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,W,H);ctx.globalAlpha=1;ctx.drawImage(A,0,0,W,H);if(debug){ctx.globalAlpha=.5;drawAligned(h);ctx.globalAlpha=1}}
function mapPoint(h,x,y){const d=h[6]*x+h[7]*y+h[8];return Math.abs(d)>1e-8?[(h[0]*x+h[1]*y+h[2])/d,(h[3]*x+h[4]*y+h[5])/d]:null}
function transformJump(h1,h2){if(!h1||!h2)return 0;let worst=0;for(const [x,y] of [[W*.15,H*.15],[W*.85,H*.15],[W*.5,H*.5],[W*.15,H*.85],[W*.85,H*.85]]){const a=mapPoint(h1,x,y),b=mapPoint(h2,x,y);if(!a||!b)return Infinity;worst=Math.max(worst,Math.hypot(a[0]-b[0],a[1]-b[1]))}return worst}
async function dynamicFrame(offset){
 if(!best)return false;
 const ta=Number($('aStart').value)+offset,baseB=Number($('bStart').value)+offset;
 if(!Number.isFinite(ta)||!Number.isFinite(baseB)||ta<0||ta>=A.duration-.06||baseB<0||baseB>=B.duration-.06)return false;
 await seek(A,ta);const a=capture(A);
 // Search a narrow temporal neighborhood to compensate for different camera panning speeds.
 // This is geometric time refinement, NOT verified skier gate-crossing synchronization.
 const shifts=[0,-.25,.25,-.5,.5],candidates=[];
 for(const shift of shifts){const tb=baseB+shift;if(tb<0||tb>=B.duration-.06)continue;await seek(B,tb);const b=capture(B),m=await match(a,b);if(!m.ok||!m.h||m.inliers<35||m.medianError>4)continue;
 const jump=transformJump(lastGoodH,m.h);
 if(lastGoodH&&jump>90)continue;
 const ratio=m.inliers/Math.max(1,m.candidates);
 const score=m.inliers*.25+ratio*25-m.medianError*5-(lastGoodH?jump*.18:0)-Math.abs(shift)*4;
 candidates.push({tb,m,score,jump});}
 ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.clearRect(0,0,W,H);ctx.putImageData(a,0,0);
 candidates.sort((x,y)=>y.score-x.score);const chosen=candidates[0];
 if(!chosen){badFrames++;$('dynamicStatus').textContent=`A ${ta.toFixed(2)}s · no reliable shared landmarks; A only · accepted ${goodFrames} / rejected ${badFrames}`;return true}
 lastGoodH=chosen.m.h;lastGoodBTime=chosen.tb;goodFrames++;
 await seek(B,chosen.tb);
 if(debug){ctx.globalAlpha=.5;drawAligned(chosen.m.h);ctx.globalAlpha=1}
 $('dynamicStatus').textContent=`A ${ta.toFixed(2)}s / B ${chosen.tb.toFixed(2)}s · ${chosen.m.inliers} inliers · error ${chosen.m.medianError.toFixed(2)}px · transform shift ${chosen.jump.toFixed(1)}px · accepted ${goodFrames} / rejected ${badFrames}`;
 return true;
}
$('dynamic').onclick=async()=>{
 if(running||!best)return;running=true;currentOffset=0;goodFrames=badFrames=0;lastGoodH=best?.h||null;
 $('dynamicStatus').textContent='Frame-locked dynamic alignment started';
 while(running){try{if(!await dynamicFrame(currentOffset)){running=false;break}}catch(e){running=false;$('dynamicStatus').textContent='Alignment error: '+e.message;break}
 currentOffset+=.5;await new Promise(r=>setTimeout(r,0));}
 if(!running)$('dynamicStatus').textContent+=' · stopped';
};
$('pause').onclick=()=>{running=false;$('dynamicStatus').textContent+=' · paused, last frame retained'};
$('stepFrame').onclick=async()=>{running=false;try{await dynamicFrame(currentOffset);currentOffset+=.5}catch(e){$('dynamicStatus').textContent=e.message}};
$('compare').onclick=()=>preview().catch(e=>status(e.message));$('mode').onclick=()=>{debug=!debug;$('mode').textContent='Debug overlay: '+(debug?'ON':'OFF');preview().catch(e=>status(e.message))};init();
