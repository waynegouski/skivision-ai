'use strict';
const $=id=>document.getElementById(id),W=480,H=270;
const A=document.createElement('video'),B=document.createElement('video');
[A,B].forEach(v=>{v.muted=true;v.playsInline=true;v.preload='auto'});
const ca=$('canvasA'),cb=$('canvasB'),out=$('output'),topOut=$('topOutput'),topCtx=topOut.getContext('2d');
const cA=ca.getContext('2d',{willReadFrequently:true}),cB=cb.getContext('2d',{willReadFrequently:true}),co=out.getContext('2d');
let worker=null,ready=false,busy=false,playing=false,requestId=0,latestId=0,lastRequest=0,lastH=null,lastHTime=0,hasFrozen=false,frozenFrame=null,urls=[null,null],success=0,failed=0,deadline=null,videoGeneration=0;
const status=s=>$('resultStatus').textContent=s,cvState=s=>$('cvState').textContent=s;
function updateButtons(){$('play').disabled=!(ready&&Number.isFinite(A.duration)&&Number.isFinite(B.duration));$('single').disabled=!ready}
function resetStats(){success=failed=0;lastH=null;hasFrozen=false;frozenFrame=null;$('success').textContent='0';$('failed').textContent='0';$('inliers').textContent='-';$('candidates').textContent='-';$('quality').textContent='未测试'}
function stopWorker(){if(worker){worker.terminate();worker=null}if(deadline){clearTimeout(deadline);deadline=null}ready=busy=false;lastH=null;updateButtons()}
function startWorker(){stopWorker();cvState('后台加载 OpenCV.js...');$('stage').textContent='';const w=new Worker('./opencv-worker.js');worker=w;
 w.onmessage=e=>{if(worker!==w)return;const m=e.data;
 if(m.type==='progress'){$('stage').textContent=m.stage+': '+(m.message||'')}
 else if(m.type==='ready'){ready=true;clearTimeout(deadline);deadline=null;cvState('✅ OpenCV Worker 已初始化，ORB/RANSAC 可用');updateButtons()}
 else if(m.type==='error'){clearTimeout(deadline);deadline=null;cvState('❌ Worker 错误');$('stage').textContent=m.message||'未知错误';busy=false;updateButtons()}
 else if(m.type==='result'){if(m.id!==latestId)return;busy=false;if(m.generation!==videoGeneration)return;
 if(m.ok){
  const h=m.H;
  // Compare the new transform to the previous one at five anchor points.
  let jump=0;if(lastH){for(const [x,y] of [[0,0],[W,0],[W,H],[0,H],[W/2,H/2]]){
   const p=project(lastH,x,y),q=project(h,x,y);if(p&&q)jump=Math.max(jump,Math.hypot(p[0]-q[0],p[1]-q[1]));
  }}
  if(lastH&&jump>95){failed++;lastH=null;$('quality').textContent='异常跳变';status('变换跳变 '+jump.toFixed(1)+'px，暂不叠加 B');}
  else{success++;lastH=h;lastHTime=performance.now();$('quality').textContent='已配准';status(`匹配成功：${m.inliers}/${m.candidates}，中位误差 ${m.medianError.toFixed(2)}px`)}
  $('inliers').textContent=m.inliers;$('candidates').textContent=m.candidates;
 }else{failed++;lastH=null;$('quality').textContent='失败';status('匹配失败，回退 A：'+m.reason)}
 $('success').textContent=success;$('failed').textContent=failed;render();}
}
 w.onerror=e=>{cvState('❌ Worker 脚本错误');$('stage').textContent=e.message||'请检查控制台';busy=false};
 deadline=setTimeout(()=>{if(worker===w&&!ready){cvState('❌ Worker 初始化超时（60秒）');$('stage').textContent='检查本地 vendor/opencv.js 或 ORB API';stopWorker()}},60000)}
$('restart').onclick=startWorker;
function upload(input,v,i){input.addEventListener('change',()=>{const f=input.files?.[0];if(!f)return;if(urls[i])URL.revokeObjectURL(urls[i]);urls[i]=URL.createObjectURL(f);v.src=urls[i];v.load();playing=false;A.pause();B.pause();videoGeneration++;resetStats();v.onloadedmetadata=()=>{updateButtons();status('视频已加载，请点击连续自动配准。')};v.onerror=()=>status('视频解码失败，建议使用 H.264 MP4。')})}
upload($('fileA'),A,0);upload($('fileB'),B,1);
function settings(){if(!Number.isFinite(A.duration)||!Number.isFinite(B.duration)){status('请先上传视频');return null}let x=Number($('startA').value),y=Number($('startB').value);if(!Number.isFinite(x)||!Number.isFinite(y)||x<0||y<0||x>=A.duration||y>=B.duration){status('起点必须在视频时长范围内');return null}let interval=Math.max(300,Math.min(3000,Number($('interval').value)||700)),min=Math.max(15,Math.min(150,Number($('minInliers').value)||30));return {x,y,interval,min}}
function seek(v,t){return new Promise(resolve=>{if(Math.abs(v.currentTime-t)<.04)return resolve();const done=()=>{v.removeEventListener('seeked',done);resolve()};v.addEventListener('seeked',done,{once:true});v.currentTime=t;setTimeout(done,1600)})}
function drawFrames(){if(A.readyState>=2)cA.drawImage(A,0,0,W,H);if(B.readyState>=2)cB.drawImage(B,0,0,W,H)}
function project(h,x,y){const d=h[6]*x+h[7]*y+h[8];return Math.abs(d)>1e-8?[(h[0]*x+h[1]*y+h[2])/d,(h[3]*x+h[4]*y+h[5])/d]:null}
function drawTriangle(c,src,dst){const [a,b,d]=src,[u,v,w]=dst;
 const den=a[0]*(b[1]-d[1])+b[0]*(d[1]-a[1])+d[0]*(a[1]-b[1]);if(Math.abs(den)<.001)return;
 const ax=(u[0]*(b[1]-d[1])+v[0]*(d[1]-a[1])+w[0]*(a[1]-b[1]))/den;
 const ay=(u[1]*(b[1]-d[1])+v[1]*(d[1]-a[1])+w[1]*(a[1]-b[1]))/den;
 const bx=(u[0]*(d[0]-b[0])+v[0]*(a[0]-d[0])+w[0]*(b[0]-a[0]))/den;
 const by=(u[1]*(d[0]-b[0])+v[1]*(a[0]-d[0])+w[1]*(b[0]-a[0]))/den;
 const tx=u[0]-ax*a[0]-bx*a[1],ty=u[1]-ay*a[0]-by*a[1];
 c.save();c.beginPath();c.moveTo(...u);c.lineTo(...v);c.lineTo(...w);c.closePath();c.clip();c.setTransform(ax,ay,bx,by,tx,ty);c.drawImage(B,0,0,W,H);c.restore();}
function render(){if(hasFrozen&&frozenFrame){co.putImageData(frozenFrame,0,0);topCtx.putImageData(frozenFrame,0,0);return}drawFrames();co.setTransform(1,0,0,1,0,0);co.clearRect(0,0,W,H);
 if(A.readyState>=2)co.drawImage(A,0,0,W,H);
 if(!lastH||performance.now()-lastHTime>1000||B.readyState<2){topCtx.drawImage(out,0,0);return;}
 const grid=8;co.globalAlpha=.5;
 for(let y=0;y<grid;y++)for(let x=0;x<grid;x++){
  const src=[[x*W/grid,y*H/grid],[(x+1)*W/grid,y*H/grid],[(x+1)*W/grid,(y+1)*H/grid],[x*W/grid,(y+1)*H/grid]];
  const dst=src.map(p=>project(lastH,...p));if(dst.some(p=>!p))continue;
  drawTriangle(co,[src[0],src[1],src[2]],[dst[0],dst[1],dst[2]]);
  drawTriangle(co,[src[0],src[2],src[3]],[dst[0],dst[2],dst[3]]);
 }co.globalAlpha=1;topCtx.drawImage(out,0,0);}

function requestMatch(s){if(!ready||busy||A.readyState<2||B.readyState<2)return;drawFrames();const a=cA.getImageData(0,0,W,H),b=cB.getImageData(0,0,W,H);busy=true;latestId=++requestId;worker.postMessage({type:'match',id:latestId,generation:videoGeneration,a:a.data.buffer,b:b.data.buffer,width:W,height:H,minInliers:s.min},[a.data.buffer,b.data.buffer])}
$('single').onclick=()=>{const s=settings();if(s)requestMatch(s)};
$('reset').onclick=async()=>{const s=settings();if(!s)return;playing=false;A.pause();B.pause();videoGeneration++;busy=false;resetStats();await Promise.all([seek(A,s.x),seek(B,s.y)]);render();status('已回到起点')};
$('play').onclick=async()=>{const s=settings();if(!s||!ready)return;try{if(A.ended||B.ended)await $('reset').onclick();await Promise.all([A.play(),B.play()]);playing=true;hasFrozen=false;frozenFrame=null;lastRequest=0;status('连续动态配准运行中')}catch(e){status('视频播放失败：'+e.message)}};
function freezeCurrent(){render();frozenFrame=co.getImageData(0,0,W,H);hasFrozen=true;$('freezeInfo').textContent='当前画面已冻结，可查看旗门对齐情况。'}
$('pause').onclick=()=>{freezeCurrent();playing=false;A.pause();B.pause();status('已暂停，保留最后合成帧')};
$('freeze').onclick=()=>{if(hasFrozen){hasFrozen=false;frozenFrame=null;$('freezeInfo').textContent='已解除冻结';render()}else freezeCurrent()};
async function step(delta){const s=settings();if(!s)return;playing=false;A.pause();B.pause();hasFrozen=false;frozenFrame=null;videoGeneration++;lastH=null;
const target=Math.max(s.x,Math.min(A.duration-.1,A.currentTime+delta)),other=s.y+(target-s.x);
if(other<0||other>=B.duration){status('B 视频超出可用时间');return}
await Promise.all([seek(A,target),seek(B,other)]);render();busy=false;requestMatch(s);status('已移动到 A '+target.toFixed(2)+' 秒，正在重新匹配')}
$('backStep').onclick=()=>step(-.5);$('forwardStep').onclick=()=>step(.5);

function tick(t){const s=settingsSilent();if(playing&&s){if(A.ended||B.ended){freezeCurrent();playing=false;A.pause();B.pause();status('播放结束，已保留最后合成帧')}else{const desired=s.y+A.currentTime-s.x;if(desired>=0&&desired<B.duration&&Math.abs(B.currentTime-desired)>.25){B.currentTime=desired}if(t-lastRequest>=s.interval&&!busy){requestMatch(s);lastRequest=t}}}render();requestAnimationFrame(tick)}
function settingsSilent(){if(!Number.isFinite(A.duration)||!Number.isFinite(B.duration))return null;const x=Number($('startA').value),y=Number($('startB').value);if(!Number.isFinite(x)||!Number.isFinite(y)||x<0||y<0||x>=A.duration||y>=B.duration)return null;return {x,y,interval:Math.max(300,Math.min(3000,Number($('interval').value)||700)),min:Math.max(15,Math.min(150,Number($('minInliers').value)||30))}}
requestAnimationFrame(tick);startWorker();
