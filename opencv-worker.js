'use strict';
// V5.2.1 continuous registration worker; callback-based Emscripten initialization.
let cvInstance=null;
const progress=(stage,message='')=>self.postMessage({type:'progress',stage,message});
const errorText=e=>String(e?.message||e);
function initialized(lib){if(cvInstance)return true;if(!lib||typeof lib.Mat!=='function')return false;
 const missing=['ORB','BFMatcher','findHomography','matFromArray','warpPerspective'].filter(k=>typeof lib[k]!=='function');
 if(missing.length){self.postMessage({type:'error',message:'OpenCV.js 缺少 API: '+missing.join(', ')});return true}
 cvInstance=lib;progress('ready','OpenCV Mat / ORB / RANSAC 可用');self.postMessage({type:'ready'});return true}
function start(){try{progress('script','加载本站 OpenCV.js');const module=self.Module||{},old=module.onRuntimeInitialized;
 module.onRuntimeInitialized=function(){if(typeof old==='function'){try{old.call(this)}catch(e){progress('warning',errorText(e))}}progress('runtime','onRuntimeInitialized');initialized(self.cv||self.Module||this)};
 self.Module=module;importScripts('./vendor/opencv.js');progress('script-loaded','importScripts 已返回');const lib=self.cv||self.Module;
 if(!cvInstance&&lib&&typeof lib.Mat==='function')initialized(lib);
 if(!cvInstance&&lib&&typeof lib.then==='function'){progress('thenable','注册回调，不使用 await');lib.then(()=>{progress('then-callback','Module.then 触发');initialized(lib)})}
 }catch(e){self.postMessage({type:'error',message:errorText(e)})}}
self.onmessage=e=>{if(e.data?.type!=='match')return;const {a,b,width:w,height:h,id,generation,minInliers=30}=e.data,cv=cvInstance,objects=[];
 if(!cv){self.postMessage({type:'result',id,generation,ok:false,reason:'OpenCV 尚未初始化'});return}
 try{
 const aa=cv.matFromArray(h,w,cv.CV_8UC4,Array.from(new Uint8Array(a))),bb=cv.matFromArray(h,w,cv.CV_8UC4,Array.from(new Uint8Array(b)));objects.push(aa,bb);
 const ga=new cv.Mat(),gb=new cv.Mat();objects.push(ga,gb);cv.cvtColor(aa,ga,cv.COLOR_RGBA2GRAY);cv.cvtColor(bb,gb,cv.COLOR_RGBA2GRAY);
 const orb=new cv.ORB(1100),ka=new cv.KeyPointVector(),kb=new cv.KeyPointVector(),da=new cv.Mat(),db=new cv.Mat(),empty=new cv.Mat();objects.push(orb,ka,kb,da,db,empty);
 orb.detectAndCompute(ga,empty,ka,da);orb.detectAndCompute(gb,empty,kb,db);if(da.empty()||db.empty())throw Error('图像特征不足');
 const bf=new cv.BFMatcher(cv.NORM_HAMMING,false),knn=new cv.DMatchVectorVector();objects.push(bf,knn);bf.knnMatch(db,da,knn,2);
 const src=[],dst=[];for(let i=0;i<knn.size();i++){const pair=knn.get(i);try{if(pair.size()>=2){const m=pair.get(0),n=pair.get(1);if(m.distance<.72*n.distance){const p=kb.get(m.queryIdx).pt,q=ka.get(m.trainIdx).pt;src.push(p.x,p.y);dst.push(q.x,q.y)}}}finally{pair.delete()}}
 if(src.length<40)throw Error('候选匹配点不足');
 const from=cv.matFromArray(src.length/2,1,cv.CV_32FC2,src),to=cv.matFromArray(dst.length/2,1,cv.CV_32FC2,dst),mask=new cv.Mat();objects.push(from,to,mask);
 const hom=cv.findHomography(from,to,cv.RANSAC,4,mask);objects.push(hom);if(hom.empty())throw Error('透视变换估计失败');
 const inliers=cv.countNonZero(mask);if(inliers<minInliers)throw Error(`内点不足: ${inliers}/${minInliers}`);
 // Reject a degenerate homography and spatially clustered matches.
 const vals=Array.from(hom.data64F);if(vals.length!==9||vals.some(v=>!Number.isFinite(v)))throw Error('无效透视矩阵');
 const xs=[],ys=[];for(let i=0;i<mask.rows;i++)if(mask.ucharAt(i,0)){xs.push(dst[i*2]);ys.push(dst[i*2+1])}
 if(Math.max(...xs)-Math.min(...xs)<w*.2||Math.max(...ys)-Math.min(...ys)<h*.2)throw Error('匹配点分布过于集中');
 const errors=[];const maskData=mask.data;let maxErr=0;
 for(let i=0;i<src.length/2;i++){
  if(!maskData[i])continue;
  const x=src[2*i],y=src[2*i+1],d=vals[6]*x+vals[7]*y+vals[8];
  if(Math.abs(d)<1e-9)continue;
  const px=(vals[0]*x+vals[1]*y+vals[2])/d,py=(vals[3]*x+vals[4]*y+vals[5])/d;
  const err=Math.hypot(px-dst[2*i],py-dst[2*i+1]);errors.push(err);maxErr=Math.max(maxErr,err);
 }
 if(!errors.length)throw Error('无法计算重投影误差');
 errors.sort((a,b)=>a-b);const median=errors[Math.floor(errors.length/2)];
 if(median>4)throw Error('中位重投影误差过高: '+median.toFixed(2)+'px');
 self.postMessage({type:'result',id,generation,ok:true,inliers,candidates:src.length/2,H:vals,medianError:median,maxError:maxErr});
 }catch(err){self.postMessage({type:'result',id,generation,ok:false,reason:errorText(err)})}
 finally{objects.reverse().forEach(x=>{try{x.delete()}catch(e){}})}
};start();
