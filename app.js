'use strict';
const $=id=>document.getElementById(id),W=640,H=360,A=document.createElement('video'),B=document.createElement('video');
[A,B].forEach(v=>{v.muted=true;v.playsInline=true;v.preload='auto'});
const ca=$('canvasA'),cb=$('canvasB'),result=$('result'),ra=ca.getContext('2d'),rb=cb.getContext('2d'),ctx=result.getContext('2d');
let cvReady=false,playing=false,working=false,Hmat=null,goodCount=0,person=null,urls=[null,null],lastMatch=0,recorder=null,chunks=[];
const say=s=>$('status').textContent=s;
const report=s=>$('matchInfo').textContent=s;
function cvAvailable(){return typeof cv!=='undefined'&&typeof cv.Mat==='function'&&typeof cv.ORB==='function'}
const wait=setInterval(()=>{if(cvAvailable()){cvReady=true;clearInterval(wait);report('OpenCV.js 已就绪，可自动匹配。')}},300);
setTimeout(()=>{if(!cvReady)report('OpenCV.js 尚未就绪。请确认网络可访问 docs.opencv.org；也可能需要等待模型加载。')},15000);
function timeInputs(){if(!Number.isFinite(A.duration)||!Number.isFinite(B.duration)){say('请先加载两段视频。');return null}let x=Number($('aStart').value),y=Number($('bStart').value);if(![x,y].every(Number.isFinite)||x<0||y<0||x>=A.duration||y>=B.duration){say('开始时间不在视频时长范围内。');return null}return [x,y]}
function seek(v,t){return new Promise(resolve=>{if(Math.abs(v.currentTime-t)<.04)return resolve();const done=()=>{v.removeEventListener('seeked',done);resolve()};v.addEventListener('seeked',done,{once:true});v.currentTime=t;setTimeout(done,1500)})}
function refresh(){ra.clearRect(0,0,W,H);rb.clearRect(0,0,W,H);if(A.readyState>=2)ra.drawImage(A,0,0,W,H);if(B.readyState>=2)rb.drawImage(B,0,0,W,H);if(person){rb.strokeStyle='#ffb34e';rb.lineWidth=3;rb.strokeRect(person.x,person.y,person.w,person.h)}}
function upload(input,v,i){input.addEventListener('change',()=>{let f=input.files[0];if(!f)return;if(urls[i])URL.revokeObjectURL(urls[i]);urls[i]=URL.createObjectURL(f);v.src=urls[i];v.load();playing=false;Hmat=null;v.onloadeddata=()=>{refresh();say('视频已加载。点击“自动匹配当前画面”。')};v.onerror=()=>say('视频无法解码，请尝试 MP4 H.264。')})}
upload($('aFile'),A,0);upload($('bFile'),B,1);
cb.addEventListener('click',e=>{let r=cb.getBoundingClientRect(),x=(e.clientX-r.left)*W/r.width,y=(e.clientY-r.top)*H/r.height,w=Math.min(300,Math.max(10,Number($('boxW').value)||55)),h=Math.min(300,Math.max(10,Number($('boxH').value)||85));person={x:Math.max(0,x-w/2),y:Math.max(0,y-h/2),w,h};$('personInfo').textContent=`人物区域：中心 (${Math.round(x)}, ${Math.round(y)})，${w}×${h}。移动后需重新选择。`;refresh()});
function match(){if(!cvReady||!cvAvailable()){report('OpenCV.js 未加载，无法自动匹配。');return false}if(A.readyState<2||B.readyState<2)return false;
 let mats=[];try{
  refresh();let aa=cv.imread(ca),bb=cv.imread(cb);mats.push(aa,bb);let ga=new cv.Mat(),gb=new cv.Mat();mats.push(ga,gb);cv.cvtColor(aa,ga,cv.COLOR_RGBA2GRAY);cv.cvtColor(bb,gb,cv.COLOR_RGBA2GRAY);
  let orb=new cv.ORB(1800),ka=new cv.KeyPointVector(),kb=new cv.KeyPointVector(),da=new cv.Mat(),db=new cv.Mat(),empty=new cv.Mat();mats.push(orb,ka,kb,da,db,empty);orb.detectAndCompute(ga,empty,ka,da);orb.detectAndCompute(gb,empty,kb,db);
  if(da.empty()||db.empty())throw Error('画面特征不足');
  let bf=new cv.BFMatcher(cv.NORM_HAMMING,false),knn=new cv.DMatchVectorVector();mats.push(bf,knn);bf.knnMatch(db,da,knn,2);
  let src=[],dst=[];for(let i=0;i<knn.size();i++){let pair=knn.get(i);if(pair.size()>=2){let m=pair.get(0),n=pair.get(1);if(m.distance<.72*n.distance){let p=kb.get(m.queryIdx).pt,q=ka.get(m.trainIdx).pt;src.push(p.x,p.y);dst.push(q.x,q.y)}}pair.delete()}
  if(src.length<40)throw Error('匹配点不足');let from=cv.matFromArray(src.length/2,1,cv.CV_32FC2,src),to=cv.matFromArray(dst.length/2,1,cv.CV_32FC2,dst),mask=new cv.Mat();mats.push(from,to,mask);let hom=cv.findHomography(from,to,cv.RANSAC,4,mask);mats.push(hom);if(hom.empty())throw Error('RANSAC 未找到有效变换');
  let inliers=cv.countNonZero(mask);if(inliers<25)throw Error('有效内点少于25');let vals=Array.from(hom.data64F);if(vals.length!==9||vals.some(x=>!Number.isFinite(x)))throw Error('透视矩阵异常');
  let det=vals[0]*vals[4]-vals[1]*vals[3];if(Math.abs(det)<.05||Math.abs(det)>15)throw Error('透视变换超出安全范围');
  Hmat=vals;goodCount=inliers;report(`自动匹配成功：${inliers} 个 RANSAC 内点（${src.length/2} 个候选点）。`);return true;
 }catch(e){Hmat=null;goodCount=0;report('匹配失败，暂时只显示 A 背景：'+e.message);return false}finally{mats.reverse().forEach(m=>{try{m.delete()}catch(e){}})}
}
function project(x,y){let h=Hmat,d=h[6]*x+h[7]*y+h[8];if(Math.abs(d)<.001)return null;return [(h[0]*x+h[1]*y+h[2])/d,(h[3]*x+h[4]*y+h[5])/d]}
function composite(){ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,W,H);if(A.readyState>=2)ctx.drawImage(A,0,0,W,H);if(!Hmat||!person||B.readyState<2)return;
 // Approximate local perspective by affine transform over the small person ROI.
 let p=person,x=p.x,y=p.y,w=p.w,h=p.h;let s=[project(x,y),project(x+w,y),project(x,y+h)];if(s.some(v=>!v))return;
 let [u,v,z]=s;ctx.save();ctx.beginPath();let corners=[[x,y],[x+w,y],[x+w,y+h],[x,y+h]].map(q=>project(...q));if(corners.some(q=>!q)){ctx.restore();return}corners.forEach((q,i)=>i?ctx.lineTo(...q):ctx.moveTo(...q));ctx.closePath();ctx.clip();ctx.setTransform((v[0]-u[0])/w,(v[1]-u[1])/w,(z[0]-u[0])/h,(z[1]-u[1])/h,u[0],u[1]);ctx.drawImage(B,0,0,W,H);ctx.restore()}
async function reset(){let t=timeInputs();if(!t)return;playing=false;A.pause();B.pause();await Promise.all([seek(A,t[0]),seek(B,t[1])]);refresh();match();composite()}
$('reset').onclick=reset;$('match').onclick=match;
$('preview').onclick=async()=>{if(!timeInputs())return;if(!Hmat)match();try{await Promise.all([A.play(),B.play()]);playing=true;say('正在同步预览；自动更新背景配准。')}catch(e){say('播放失败：'+e.message)}};
$('pause').onclick=()=>{playing=false;A.pause();B.pause();say('已暂停。')};
async function tick(t){if(playing&&t-lastMatch>600&&!working){working=true;try{let times=timeInputs();if(times){let desired=times[1]+A.currentTime-times[0];if(desired>=0&&desired<B.duration&&Math.abs(B.currentTime-desired)>.3)B.currentTime=desired}match()}finally{working=false;lastMatch=t}if(A.ended||B.ended){playing=false;A.pause();B.pause()}}composite();requestAnimationFrame(tick)}requestAnimationFrame(tick);
$('record').onclick=async()=>{if(recorder)return;if(!Hmat||!person){say('请先完成自动匹配并点击 B 中目标滑雪者。');return}if(!result.captureStream||typeof MediaRecorder==='undefined'){say('浏览器不支持 WebM 录制。');return}let mime=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'].find(x=>MediaRecorder.isTypeSupported(x));if(!mime){say('浏览器不支持 WebM 编码。');return}await reset();let stream=result.captureStream(25);chunks=[];recorder=new MediaRecorder(stream,{mimeType:mime});recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};recorder.onstop=()=>{let url=URL.createObjectURL(new Blob(chunks,{type:mime})),link=document.createElement('a');link.href=url;link.download='SkiVision_V5_2_AutoMatch_Beta.webm';document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);stream.getTracks().forEach(t=>t.stop());recorder=null;say('录制结束，已尝试下载 WebM。')};recorder.start(500);$('preview').click();say('正在录制。')};
$('stop').onclick=()=>{if(recorder&&recorder.state!=='inactive')recorder.stop();playing=false;A.pause();B.pause()};
