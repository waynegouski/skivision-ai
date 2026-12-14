'use strict';
// Frame-locked diagnostic registration: each displayed A/B pair is matched before display.
const $=id=>document.getElementById(id),W=480,H=270;
const A=document.createElement('video'),B=document.createElement('video');
[A,B].forEach(v=>{v.muted=true;v.playsInline=true;v.preload='auto'});
const ca=$('canvasA'),cb=$('canvasB'),out=$('output'),topCanvas=$('topOutput');
const ac=ca.getContext('2d',{willReadFrequently:true}),bc=cb.getContext('2d',{willReadFrequently:true}),oc=out.getContext('2d'),tc=topCanvas.getContext('2d');
let worker=null,ready=false,pending=null,serial=0,playing=false,busy=false,urls=[null,null],lastFrame=null,success=0,failed=0,timeout=null,currentA=null,currentB=null;
const status=s=>$('resultStatus').textContent=s,cvstatus=s=>$('cvState').textContent=s;
function settings(){if(!Number.isFinite(A.duration)||!Number.isFinite(B.duration)){status('请先上传两段视频');return null}let x=Number($('startA').value),y=Number($('startB').value);if(!Number.isFinite(x)||!Number.isFinite(y)||x<0||y<0||x>=A.duration||y>=B.duration){status('起点超出视频范围');return null}return {x,y,min:Math.max(15,Math.min(150,Number($('minInliers').value)||30)),step:Math.max(.1,Math.min(1,(Number($('interval').value)||500)/1000))}}
function update(){const ok=ready&&Number.isFinite(A.duration)&&Number.isFinite(B.duration);$('play').disabled=!ok;$('single').disabled=!ok}
function terminate(){playing=false;serial++;if(worker)worker.terminate();worker=null;ready=false;pending=null;busy=false;if(timeout)clearTimeout(timeout);update()}
function startWorker(){terminate();cvstatus('正在后台初始化 OpenCV.js...');const w=new Worker('./opencv-worker.js');worker=w;
 w.onmessage=e=>{if(worker!==w)return;const m=e.data;if(m.type==='progress'){$('stage').textContent=m.stage+': '+(m.message||'')}
 else if(m.type==='ready'){ready=true;clearTimeout(timeout);cvstatus('✅ OpenCV Worker 已初始化');update()}
 else if(m.type==='error'){cvstatus('❌ Worker 错误');$('stage').textContent=m.message||'';if(pending){pending.reject(Error(m.message||'Worker error'));pending=null}}
 else if(m.type==='result'){if(pending&&m.id===pending.id){let p=pending;pending=null;p.resolve(m)}}};
 w.onerror=e=>{cvstatus('❌ Worker 脚本错误');$('stage').textContent=e.message||''};
 timeout=setTimeout(()=>{if(!ready&&worker===w){cvstatus('❌ 初始化超时');terminate()}},60000)}
$('restart').onclick=startWorker;
function upload(id,v,i){$(id).addEventListener('change',()=>{const f=$(id).files?.[0];if(!f)return;if(urls[i])URL.revokeObjectURL(urls[i]);urls[i]=URL.createObjectURL(f);v.src=urls[i];v.load();playing=false;serial++;v.onloadedmetadata=()=>{update();status('视频就绪，请点击连续自动配准')};v.onerror=()=>status('视频无法解码')})}
upload('fileA',A,0);upload('fileB',B,1);
function seek(v,t){return new Promise((resolve,reject)=>{if(Math.abs(v.currentTime-t)<.025)return resolve();let finished=false;const done=()=>{if(finished)return;finished=true;v.removeEventListener('seeked',done);clearTimeout(timer);resolve()};v.addEventListener('seeked',done);const timer=setTimeout(()=>{v.removeEventListener('seeked',done);reject(Error('视频定位超时'))},3000);v.currentTime=t})}
function project(h,x,y){const d=h[6]*x+h[7]*y+h[8];return Math.abs(d)>1e-8?[(h[0]*x+h[1]*y+h[2])/d,(h[3]*x+h[4]*y+h[5])/d]:null}
function triangle(c,src,dst,img){const [a,b,d]=src,[u,v,w]=dst,den=a[0]*(b[1]-d[1])+b[0]*(d[1]-a[1])+d[0]*(a[1]-b[1]);if(Math.abs(den)<.001)return;
 const ax=(u[0]*(b[1]-d[1])+v[0]*(d[1]-a[1])+w[0]*(a[1]-b[1]))/den,ay=(u[1]*(b[1]-d[1])+v[1]*(d[1]-a[1])+w[1]*(a[1]-b[1]))/den;
 const bx=(u[0]*(d[0]-b[0])+v[0]*(a[0]-d[0])+w[0]*(b[0]-a[0]))/den,by=(u[1]*(d[0]-b[0])+v[1]*(a[0]-d[0])+w[1]*(b[0]-a[0]))/den;
 const tx=u[0]-ax*a[0]-bx*a[1],ty=u[1]-ay*a[0]-by*a[1];c.save();c.beginPath();c.moveTo(...u);c.lineTo(...v);c.lineTo(...w);c.closePath();c.clip();c.setTransform(ax,ay,bx,by,tx,ty);c.drawImage(img,0,0,W,H);c.restore()}
function showFrame(aImg,bImg,Hmat){oc.setTransform(1,0,0,1,0,0);oc.clearRect(0,0,W,H);oc.putImageData(aImg,0,0);if(Hmat){const image=document.createElement('canvas');image.width=W;image.height=H;image.getContext('2d').putImageData(bImg,0,0);oc.globalAlpha=.5;const n=8;for(let y=0;y<n;y++)for(let x=0;x<n;x++){const p=[[x*W/n,y*H/n],[(x+1)*W/n,y*H/n],[(x+1)*W/n,(y+1)*H/n],[x*W/n,(y+1)*H/n]],q=p.map(v=>project(Hmat,...v));if(q.some(v=>!v))continue;triangle(oc,[p[0],p[1],p[2]],[q[0],q[1],q[2]],image);triangle(oc,[p[0],p[2],p[3]],[q[0],q[2],q[3]],image)}oc.globalAlpha=1}
 lastFrame=oc.getImageData(0,0,W,H);tc.putImageData(lastFrame,0,0)}
function sendMatch(aImg,bImg,min){return new Promise((resolve,reject)=>{if(!worker||!ready)return reject(Error('Worker 未就绪'));const id=++serial;pending={id,resolve,reject};const aa=new Uint8Array(aImg.data),bb=new Uint8Array(bImg.data);worker.postMessage({type:'match',id,a:aa.buffer,b:bb.buffer,width:W,height:H,minInliers:min},[aa.buffer,bb.buffer]);setTimeout(()=>{if(pending?.id===id){pending=null;reject(Error('匹配超时'))}},12000)})}
async function processPair(t,s){if(busy)return false;busy=true;try{const btime=s.y+(t-s.x);if(t<0||t>=A.duration||btime<0||btime>=B.duration)return false;
 await Promise.all([seek(A,t),seek(B,btime)]);ac.drawImage(A,0,0,W,H);bc.drawImage(B,0,0,W,H);const a=ac.getImageData(0,0,W,H),b=bc.getImageData(0,0,W,H);
 const m=await sendMatch(a,b,s.min);if(m.ok){success++;showFrame(a,b,m.H);$('quality').textContent='配准成功';$('inliers').textContent=m.inliers;$('candidates').textContent=m.candidates;status(`A ${t.toFixed(2)}s / B ${btime.toFixed(2)}s：${m.inliers} 内点，中位误差 ${m.medianError.toFixed(2)}px`)}else{failed++;showFrame(a,b,null);$('quality').textContent='失败（仅A）';status('配准失败：'+m.reason)}
 $('success').textContent=success;$('failed').textContent=failed;return true;
 }catch(e){status('处理失败：'+e.message);return false}finally{busy=false}}
async function reset(){playing=false;const s=settings();if(!s)return;success=failed=0;$('success').textContent='0';$('failed').textContent='0';await processPair(s.x,s)}
$('reset').onclick=reset;$('single').onclick=async()=>{const s=settings();if(s)await processPair(A.currentTime,s)};
$('pause').onclick=()=>{playing=false;status('已暂停，最后合成帧保持显示，不会因超时消失')};
$('freeze').onclick=()=>{playing=false;status('画面已冻结')};
async function step(d){playing=false;const s=settings();if(s)await processPair(Math.max(s.x,Math.min(A.duration-.05,A.currentTime+d)),s)}
$('backStep').onclick=()=>step(-.5);$('forwardStep').onclick=()=>step(.5);
$('play').onclick=async()=>{const s=settings();if(!s||playing)return;playing=true;status('帧锁定模式：每帧完成配准后才前进，速度取决于 CPU');let t=Math.max(s.x,A.currentTime);while(playing){const ok=await processPair(t,s);if(!ok){playing=false;break}t+=s.step;if(t>=A.duration||s.y+t-s.x>=B.duration){playing=false;status('播放结束，已保留最后一帧合成结果');break}await new Promise(r=>setTimeout(r,0))}};
startWorker();
