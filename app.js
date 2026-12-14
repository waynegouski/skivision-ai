'use strict';
const $=id=>document.getElementById(id),W=480,H=270;
const A=document.createElement('video'),B=document.createElement('video');
[A,B].forEach(v=>{v.muted=true;v.playsInline=true;v.preload='auto'});
const ca=$('canvasA'),cb=$('canvasB'),out=$('output');
const cA=ca.getContext('2d',{willReadFrequently:true}),cB=cb.getContext('2d',{willReadFrequently:true}),co=out.getContext('2d');
let worker=null,ready=false,busy=false,playing=false,requestId=0,latestId=0,lastRequest=0,lastWarp=null,urls=[null,null],success=0,failed=0,deadline=null,videoGeneration=0;
const status=s=>$('resultStatus').textContent=s,cvState=s=>$('cvState').textContent=s;
function updateButtons(){$('play').disabled=!(ready&&Number.isFinite(A.duration)&&Number.isFinite(B.duration));$('single').disabled=!ready}
function resetStats(){success=failed=0;lastWarp=null;$('success').textContent='0';$('failed').textContent='0';$('inliers').textContent='-';$('candidates').textContent='-';$('quality').textContent='未测试'}
function stopWorker(){if(worker){worker.terminate();worker=null}if(deadline){clearTimeout(deadline);deadline=null}ready=busy=false;lastWarp=null;updateButtons()}
function startWorker(){stopWorker();cvState('后台加载 OpenCV.js...');$('stage').textContent='';const w=new Worker('./opencv-worker.js');worker=w;
 w.onmessage=e=>{if(worker!==w)return;const m=e.data;
 if(m.type==='progress'){$('stage').textContent=m.stage+': '+(m.message||'')}
 else if(m.type==='ready'){ready=true;clearTimeout(deadline);deadline=null;cvState('✅ OpenCV Worker 已初始化，ORB/RANSAC 可用');updateButtons()}
 else if(m.type==='error'){clearTimeout(deadline);deadline=null;cvState('❌ Worker 错误');$('stage').textContent=m.message||'未知错误';busy=false;updateButtons()}
 else if(m.type==='result'){if(m.id!==latestId)return;busy=false;if(m.ok){success++;lastWarp=new ImageData(new Uint8ClampedArray(m.rgba),W,H);$('quality').textContent='已配准';$('inliers').textContent=m.inliers;$('candidates').textContent=m.candidates;status(`动态匹配成功：${m.inliers} 个内点 / ${m.candidates} 个候选点`)}else{failed++;lastWarp=null;$('quality').textContent='失败';status('匹配失败，回退到 A：'+m.reason)}$('success').textContent=success;$('failed').textContent=failed;render()}}
 w.onerror=e=>{cvState('❌ Worker 脚本错误');$('stage').textContent=e.message||'请检查控制台';busy=false};
 deadline=setTimeout(()=>{if(worker===w&&!ready){cvState('❌ Worker 初始化超时（60秒）');$('stage').textContent='检查本地 vendor/opencv.js 或 ORB API';stopWorker()}},60000)}
$('restart').onclick=startWorker;
function upload(input,v,i){input.addEventListener('change',()=>{const f=input.files?.[0];if(!f)return;if(urls[i])URL.revokeObjectURL(urls[i]);urls[i]=URL.createObjectURL(f);v.src=urls[i];v.load();playing=false;A.pause();B.pause();videoGeneration++;resetStats();v.onloadedmetadata=()=>{updateButtons();status('视频已加载，请点击连续自动配准。')};v.onerror=()=>status('视频解码失败，建议使用 H.264 MP4。')})}
upload($('fileA'),A,0);upload($('fileB'),B,1);
function settings(){if(!Number.isFinite(A.duration)||!Number.isFinite(B.duration)){status('请先上传视频');return null}let x=Number($('startA').value),y=Number($('startB').value);if(!Number.isFinite(x)||!Number.isFinite(y)||x<0||y<0||x>=A.duration||y>=B.duration){status('起点必须在视频时长范围内');return null}let interval=Math.max(300,Math.min(3000,Number($('interval').value)||700)),min=Math.max(15,Math.min(150,Number($('minInliers').value)||30));return {x,y,interval,min}}
function seek(v,t){return new Promise(resolve=>{if(Math.abs(v.currentTime-t)<.04)return resolve();const done=()=>{v.removeEventListener('seeked',done);resolve()};v.addEventListener('seeked',done,{once:true});v.currentTime=t;setTimeout(done,1600)})}
function drawFrames(){if(A.readyState>=2)cA.drawImage(A,0,0,W,H);if(B.readyState>=2)cB.drawImage(B,0,0,W,H)}
function render(){drawFrames();co.clearRect(0,0,W,H);if(A.readyState>=2)co.drawImage(A,0,0,W,H);if(lastWarp){let temp=document.createElement('canvas');temp.width=W;temp.height=H;temp.getContext('2d').putImageData(lastWarp,0,0);co.globalAlpha=.5;co.drawImage(temp,0,0);co.globalAlpha=1}}
function requestMatch(s){if(!ready||busy||A.readyState<2||B.readyState<2)return;drawFrames();const a=cA.getImageData(0,0,W,H),b=cB.getImageData(0,0,W,H);busy=true;latestId=++requestId;worker.postMessage({type:'match',id:latestId,a:a.data.buffer,b:b.data.buffer,width:W,height:H,minInliers:s.min},[a.data.buffer,b.data.buffer])}
$('single').onclick=()=>{const s=settings();if(s)requestMatch(s)};
$('reset').onclick=async()=>{const s=settings();if(!s)return;playing=false;A.pause();B.pause();videoGeneration++;busy=false;resetStats();await Promise.all([seek(A,s.x),seek(B,s.y)]);render();status('已回到起点')};
$('play').onclick=async()=>{const s=settings();if(!s||!ready)return;try{if(A.ended||B.ended)await $('reset').onclick();await Promise.all([A.play(),B.play()]);playing=true;lastRequest=0;status('连续动态配准运行中')}catch(e){status('视频播放失败：'+e.message)}};
$('pause').onclick=()=>{playing=false;A.pause();B.pause();status('已暂停')};
function tick(t){const s=settingsSilent();if(playing&&s){if(A.ended||B.ended){playing=false;A.pause();B.pause();status('播放结束')}else{const desired=s.y+A.currentTime-s.x;if(desired>=0&&desired<B.duration&&Math.abs(B.currentTime-desired)>.25){B.currentTime=desired}if(t-lastRequest>=s.interval&&!busy){requestMatch(s);lastRequest=t}}}render();requestAnimationFrame(tick)}
function settingsSilent(){if(!Number.isFinite(A.duration)||!Number.isFinite(B.duration))return null;const x=Number($('startA').value),y=Number($('startB').value);if(!Number.isFinite(x)||!Number.isFinite(y)||x<0||y<0||x>=A.duration||y>=B.duration)return null;return {x,y,interval:Math.max(300,Math.min(3000,Number($('interval').value)||700)),min:Math.max(15,Math.min(150,Number($('minInliers').value)||30))}}
requestAnimationFrame(tick);startWorker();
