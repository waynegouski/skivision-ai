'use strict';
// V5.6.3 gate-registration improvement derived from V5.6.4 compatible overlay code.
let cvlib=null;
const signal=(type,message)=>self.postMessage({type,message});
function ready(lib){if(cvlib||!lib||typeof lib.Mat!=='function')return;const required=['ORB','BFMatcher','findHomography','matFromArray'];const missing=required.filter(k=>typeof lib[k]!=='function');if(missing.length){signal('error','Missing OpenCV APIs: '+missing.join(', '));return}cvlib=lib;signal('ready','ORB/RANSAC available')}
try{const mod=self.Module||{},old=mod.onRuntimeInitialized;mod.onRuntimeInitialized=function(){if(typeof old==='function')try{old.call(this)}catch(e){}ready(self.cv||self.Module||this)};self.Module=mod;importScripts('./vendor/opencv.js');const lib=self.cv||self.Module;if(lib&&typeof lib.Mat==='function')ready(lib);else if(lib&&typeof lib.then==='function')lib.then(()=>ready(lib))}catch(e){signal('error',String(e.message||e))}
self.onmessage=e=>{const m=e.data;if(m.type!=='match')return;const cv=cvlib,objs=[];if(!cv){self.postMessage({type:'result',id:m.id,ok:false,error:'OpenCV not ready'});return}
try{const {width:w,height:h}=m;const a=cv.matFromArray(h,w,cv.CV_8UC4,Array.from(new Uint8Array(m.a))),b=cv.matFromArray(h,w,cv.CV_8UC4,Array.from(new Uint8Array(m.b))),ag=new cv.Mat(),bg=new cv.Mat();objs.push(a,b,ag,bg);cv.cvtColor(a,ag,cv.COLOR_RGBA2GRAY);cv.cvtColor(b,bg,cv.COLOR_RGBA2GRAY);
const orb=new cv.ORB(1500),ka=new cv.KeyPointVector(),kb=new cv.KeyPointVector(),da=new cv.Mat(),db=new cv.Mat(),empty=new cv.Mat();objs.push(orb,ka,kb,da,db,empty);orb.detectAndCompute(ag,empty,ka,da);orb.detectAndCompute(bg,empty,kb,db);if(da.empty()||db.empty())throw Error('Insufficient image features');const bf=new cv.BFMatcher(cv.NORM_HAMMING,false),knn=new cv.DMatchVectorVector();objs.push(bf,knn);bf.knnMatch(db,da,knn,2);
// Symmetric ORB ratio matching: B -> A and A -> B, keeping mutual matches only.
const reverse=new cv.DMatchVectorVector();objs.push(reverse);bf.knnMatch(da,db,reverse,2);
const back=new Map();for(let i=0;i<reverse.size();i++){const pair=reverse.get(i);try{if(pair.size()>1){const x=pair.get(0),y=pair.get(1);if(x.distance<.76*y.distance)back.set(x.queryIdx,x.trainIdx)}}finally{pair.delete()}}
const candidates=[];
for(let i=0;i<knn.size();i++){const pair=knn.get(i);try{if(pair.size()>1){const x=pair.get(0),y=pair.get(1);if(x.distance<.76*y.distance&&back.get(x.trainIdx)===x.queryIdx){const p=kb.get(x.queryIdx).pt,q=ka.get(x.trainIdx).pt;candidates.push({bx:p.x,by:p.y,ax:q.x,ay:q.y,d:x.distance})}}}finally{pair.delete()}}
// Spatially balanced feature selection reduces overfitting to a single tree line or skier.
const cells=new Map();for(const p of candidates){const gx=Math.min(3,Math.floor(p.ax/w*4)),gy=Math.min(2,Math.floor(p.ay/h*3)),key=gx+4*gy;let group=cells.get(key);if(!group){group=[];cells.set(key,group)}group.push(p)}
const chosen=[];for(const group of cells.values()){group.sort((a,b)=>a.d-b.d);chosen.push(...group.slice(0,35))}
const src=[],dst=[];for(const p of chosen){src.push(p.bx,p.by);dst.push(p.ax,p.ay)}
if(src.length<60)throw Error('Too few spatially balanced matches: '+(src.length/2));
const from=cv.matFromArray(src.length/2,1,cv.CV_32FC2,src),to=cv.matFromArray(dst.length/2,1,cv.CV_32FC2,dst),mask=new cv.Mat();objs.push(from,to,mask);const hom=cv.findHomography(from,to,cv.RANSAC,4,mask);objs.push(hom);if(hom.empty())throw Error('Homography unavailable');const H=Array.from(hom.data64F);if(H.length!==9||H.some(x=>!Number.isFinite(x)))throw Error('Invalid homography');
const inlier=mask.data,errs=[],xx=[],yy=[];for(let i=0;i<src.length/2;i++){if(!inlier[i])continue;const x=src[i*2],y=src[i*2+1],d=H[6]*x+H[7]*y+H[8];if(Math.abs(d)<1e-8)continue;const px=(H[0]*x+H[1]*y+H[2])/d,py=(H[3]*x+H[4]*y+H[5])/d;errs.push(Math.hypot(px-dst[i*2],py-dst[i*2+1]));xx.push(dst[i*2]);yy.push(dst[i*2+1])}
if(errs.length<30)throw Error('Insufficient RANSAC inliers: '+errs.length);errs.sort((a,b)=>a-b);const median=errs[Math.floor(errs.length/2)],coverageX=(Math.max(...xx)-Math.min(...xx))/w,coverageY=(Math.max(...yy)-Math.min(...yy))/h;
if(median>3.5)throw Error('Median reprojection error '+median.toFixed(2)+' px');if(coverageX<.35||coverageY<.28)throw Error('Inlier coverage too narrow');
// Reject implausible projective distortions and fold-over on the image corners.
const corners=[[0,0],[w,0],[w,h],[0,h]].map(([x,y])=>{const d=H[6]*x+H[7]*y+H[8];return Math.abs(d)<1e-8?null:[(H[0]*x+H[1]*y+H[2])/d,(H[3]*x+H[4]*y+H[5])/d]});
if(corners.some(p=>!p||p.some(v=>!Number.isFinite(v))))throw Error('Unstable perspective corners');
let area=0;for(let i=0;i<4;i++){const a=corners[i],b=corners[(i+1)%4];area+=a[0]*b[1]-a[1]*b[0]}area=Math.abs(area)/2;
if(area<w*h*.3||area>w*h*3.5)throw Error('Perspective scale out of range');
self.postMessage({type:'result',id:m.id,ok:true,h:H,inliers:errs.length,medianError:median,coverageX,coverageY,candidateCount:chosen.length});
}catch(err){self.postMessage({type:'result',id:m.id,ok:false,error:String(err.message||err)})}finally{objs.reverse().forEach(x=>{try{x.delete()}catch(e){}})}};
