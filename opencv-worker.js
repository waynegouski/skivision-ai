'use strict';
// SkiVision 5.2.2 experimental: ORB background registration + camera-compensated motion mask.
let cvInstance=null,previousB=null,previousGray=null,previousKp=null,previousDes=null,previousTarget=null,previousVelocity=[0,0],lostFrames=0;
const progress=(stage,message='')=>self.postMessage({type:'progress',stage,message});
const text=e=>String(e?.message||e);
function initLib(lib){if(cvInstance||!lib||typeof lib.Mat!=='function')return;const required=['ORB','BFMatcher','findHomography','warpPerspective','absdiff','threshold','findContours'];const missing=required.filter(k=>typeof lib[k]!=='function');if(missing.length){self.postMessage({type:'error',message:'OpenCV.js 缺少 API: '+missing.join(', ')});return}cvInstance=lib;self.postMessage({type:'ready'})}
function initialize(){try{progress('script','加载本地 OpenCV.js');const mod=self.Module||{},prior=mod.onRuntimeInitialized;mod.onRuntimeInitialized=function(){if(typeof prior==='function')try{prior.call(this)}catch(e){}progress('runtime','初始化回调');initLib(self.cv||self.Module||this)};self.Module=mod;importScripts('./vendor/opencv.js');progress('script-loaded','脚本已执行');const lib=self.cv||self.Module;if(lib&&typeof lib.Mat==='function')initLib(lib);else if(lib&&typeof lib.then==='function')lib.then(()=>initLib(lib))}catch(e){self.postMessage({type:'error',message:text(e)})}}
function register(cv,src,srcK,srcD,dstK,dstD,keep){const bf=new cv.BFMatcher(cv.NORM_HAMMING,false),knn=new cv.DMatchVectorVector();keep.push(bf,knn);bf.knnMatch(srcD,dstD,knn,2);const p=[],q=[];for(let i=0;i<knn.size();i++){const pair=knn.get(i);try{if(pair.size()>=2){const a=pair.get(0),b=pair.get(1);if(a.distance<.72*b.distance){const x=srcK.get(a.queryIdx).pt,y=dstK.get(a.trainIdx).pt;p.push(x.x,x.y);q.push(y.x,y.y)}}}finally{pair.delete()}}if(p.length<40)return null;const pm=cv.matFromArray(p.length/2,1,cv.CV_32FC2,p),qm=cv.matFromArray(q.length/2,1,cv.CV_32FC2,q),mask=new cv.Mat();keep.push(pm,qm,mask);const h=cv.findHomography(pm,qm,cv.RANSAC,4,mask);keep.push(h);const n=h.empty()?0:cv.countNonZero(mask);return n>=25?{h,inliers:n}:null}
self.onmessage=e=>{if(e.data?.type!=='match')return;const cv=cvInstance,{id,a,b,width:w,height:h,threshold:thr=32}=e.data,keep=[];if(!cv){self.postMessage({type:'result',id,ok:false,reason:'OpenCV 尚未就绪'});return}
try{const aa=cv.matFromArray(h,w,cv.CV_8UC4,Array.from(new Uint8Array(a))),bb=cv.matFromArray(h,w,cv.CV_8UC4,Array.from(new Uint8Array(b))),ag=new cv.Mat(),bg=new cv.Mat();keep.push(aa,bb,ag,bg);cv.cvtColor(aa,ag,cv.COLOR_RGBA2GRAY);cv.cvtColor(bb,bg,cv.COLOR_RGBA2GRAY);
const orb=new cv.ORB(1500),empty=new cv.Mat(),ka=new cv.KeyPointVector(),kb=new cv.KeyPointVector(),da=new cv.Mat(),db=new cv.Mat();keep.push(orb,empty,ka,kb,da,db);orb.detectAndCompute(ag,empty,ka,da);orb.detectAndCompute(bg,empty,kb,db);if(da.empty()||db.empty())throw Error('当前帧特征不足');const reg=register(cv,bb,kb,db,ka,da,keep);if(!reg)throw Error('B 到 A 背景配准失败');
let motionPixels=0,reason='等待第二帧运动参考',overlay=null;
if(previousGray&&previousDes&&!previousDes.empty()){
 const prevReg=register(cv,previousB,previousKp,previousDes,kb,db,keep);
 if(prevReg){const stabilized=new cv.Mat(),diff=new cv.Mat(),binary=new cv.Mat(),contours=new cv.MatVector(),hierarchy=new cv.Mat();keep.push(stabilized,diff,binary,contours,hierarchy);
 cv.warpPerspective(previousGray,stabilized,prevReg.h,new cv.Size(w,h));cv.absdiff(bg,stabilized,diff);cv.threshold(diff,binary,thr,255,cv.THRESH_BINARY);
 const kernel=cv.Mat.ones(3,3,cv.CV_8U);keep.push(kernel);cv.morphologyEx(binary,binary,cv.MORPH_OPEN,kernel);cv.dilate(binary,binary,kernel);
 cv.findContours(binary,contours,hierarchy,cv.RETR_EXTERNAL,cv.CHAIN_APPROX_SIMPLE);
 let best=null,bestScore=-1;
 const predicted=previousTarget?[previousTarget[0]+previousVelocity[0],previousTarget[1]+previousVelocity[1]]:null;
 for(let i=0;i<contours.size();i++){
  const c=contours.get(i);
  try{
   const r=cv.boundingRect(c),area=cv.contourArea(c);
   if(area<8||area>8500||r.width>145||r.height>165||r.x<2||r.y<2||r.x+r.width>w-2||r.y+r.height>h-2)continue;
   const cx=r.x+r.width/2,cy=r.y+r.height/2;
   const dist=predicted?Math.hypot(cx-predicted[0],cy-predicted[1]):0;
   // Reject distant detections once the track is established; otherwise do not switch skiers.
   if(predicted&&dist>Math.min(95,45+lostFrames*12))continue;
   const score=area-(predicted?dist*7:0);
   if(score>bestScore){bestScore=score;best={index:i,cx,cy,rect:r,area}}
  }finally{c.delete()}
 }
 if(best){
  const selected=cv.Mat.zeros(h,w,cv.CV_8UC1);keep.push(selected);
  cv.drawContours(selected,contours,best.index,new cv.Scalar(255),-1);
  // Expand the detected region to recover low-contrast body/board pixels.
  const box=best.rect,padX=12,padY=16;
  const left=Math.max(0,box.x-padX),top=Math.max(0,box.y-padY),right=Math.min(w,box.x+box.width+padX),bottom=Math.min(h,box.y+box.height+padY);
  const expanded=cv.Mat.zeros(h,w,cv.CV_8UC1);keep.push(expanded);
  cv.rectangle(expanded,new cv.Point(left,top),new cv.Point(right,bottom),new cv.Scalar(255),-1);
  // Soft bounding region is intentionally conservative; it can still include snow.
  cv.GaussianBlur(expanded,expanded,new cv.Size(9,9),0);
  motionPixels=cv.countNonZero(expanded);
  if(previousTarget){previousVelocity=[Math.max(-35,Math.min(35,best.cx-previousTarget[0])),Math.max(-35,Math.min(35,best.cy-previousTarget[1]))]}
  previousTarget=[best.cx,best.cy];lostFrames=0;
  const warpedB=new cv.Mat(),warpedMask=new cv.Mat();keep.push(warpedB,warpedMask);
  cv.warpPerspective(bb,warpedB,reg.h,new cv.Size(w,h));cv.warpPerspective(expanded,warpedMask,reg.h,new cv.Size(w,h));
  const src=warpedB.data,alpha=warpedMask.data,arr=new Uint8Array(w*h*4);
  for(let i=0;i<w*h;i++){const k=i*4;arr[k]=src[k];arr[k+1]=src[k+1];arr[k+2]=src[k+2];arr[k+3]=alpha[i]}
  overlay=arr.buffer;reason='目标区域已关联（含边缘扩展）';
 }else{
  lostFrames++;
  reason='本帧目标丢失 '+lostFrames+' 次；未合成 B，防止误选其他人';
  if(lostFrames>4){previousTarget=null;previousVelocity=[0,0]}
 }

 }else reason='相邻 B 帧背景配准失败';}
 // Preserve independent copies for next iteration; delete old state safely.
 previousB?.delete();previousGray?.delete();previousKp?.delete();previousDes?.delete();previousB=bb.clone();previousGray=bg.clone();previousKp=kb;previousDes=db;keep.splice(keep.indexOf(kb),1);keep.splice(keep.indexOf(db),1);
 if(overlay)self.postMessage({type:'result',id,ok:true,inliers:reg.inliers,motionPixels,reason,overlay},[overlay]);else self.postMessage({type:'result',id,ok:true,inliers:reg.inliers,motionPixels:0,reason,overlay:null});
}catch(err){self.postMessage({type:'result',id,ok:false,reason:text(err)})}finally{keep.reverse().forEach(x=>{try{x.delete()}catch(e){}})}};
initialize();
