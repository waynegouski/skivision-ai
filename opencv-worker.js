'use strict';
// V5.6.7 gate registration for the original V5.6.6 player.
let cvlib=null;
const signal=(type,message)=>self.postMessage({type,message});
function ready(lib){if(cvlib||!lib||typeof lib.Mat!=='function')return;const required=['ORB','BFMatcher','findHomography','matFromArray'];const missing=required.filter(k=>typeof lib[k]!=='function');if(missing.length){signal('error','Missing OpenCV APIs: '+missing.join(', '));return}cvlib=lib;signal('ready','ORB/RANSAC available')}
try{const mod=self.Module||{},old=mod.onRuntimeInitialized;mod.onRuntimeInitialized=function(){if(typeof old==='function')try{old.call(this)}catch(e){}ready(self.cv||self.Module||this)};self.Module=mod;importScripts('./vendor/opencv.js');const lib=self.cv||self.Module;if(lib&&typeof lib.Mat==='function')ready(lib);else if(lib&&typeof lib.then==='function')lib.then(()=>ready(lib))}catch(e){signal('error',String(e.message||e))}
self.onmessage=e=>{
 const m=e.data;if(m.type!=='match')return;
 const cv=cvlib,objects=[];
 if(!cv){self.postMessage({type:'result',id:m.id,ok:false,error:'OpenCV not ready',stage:'init'});return}
 try{
  const w=m.width,h=m.height;
  const aa=cv.matFromArray(h,w,cv.CV_8UC4,Array.from(new Uint8Array(m.a)));
  const bb=cv.matFromArray(h,w,cv.CV_8UC4,Array.from(new Uint8Array(m.b)));
  const ga=new cv.Mat(),gb=new cv.Mat();objects.push(aa,bb,ga,gb);
  cv.cvtColor(aa,ga,cv.COLOR_RGBA2GRAY);cv.cvtColor(bb,gb,cv.COLOR_RGBA2GRAY);
  const orb=new cv.ORB(1800),ka=new cv.KeyPointVector(),kb=new cv.KeyPointVector(),da=new cv.Mat(),db=new cv.Mat(),empty=new cv.Mat();objects.push(orb,ka,kb,da,db,empty);
  orb.detectAndCompute(ga,empty,ka,da);orb.detectAndCompute(gb,empty,kb,db);
  if(da.empty()||db.empty())throw Error('No ORB descriptors in current frames');
  const bf=new cv.BFMatcher(cv.NORM_HAMMING,false),forward=new cv.DMatchVectorVector(),reverse=new cv.DMatchVectorVector();objects.push(bf,forward,reverse);
  bf.knnMatch(db,da,forward,2);bf.knnMatch(da,db,reverse,2);
  const back=new Map();for(let i=0;i<reverse.size();i++){const pair=reverse.get(i);try{if(pair.size()>=2){const x=pair.get(0),y=pair.get(1);if(x.distance<.76*y.distance)back.set(x.queryIdx,x.trainIdx)}}finally{pair.delete()}}
  const mutual=[],loose=[];
  for(let i=0;i<forward.size();i++){const pair=forward.get(i);try{if(pair.size()>=2){const x=pair.get(0),y=pair.get(1);if(x.distance<.76*y.distance){const p=kb.get(x.queryIdx).pt,q=ka.get(x.trainIdx).pt,item={bx:p.x,by:p.y,ax:q.x,ay:q.y,d:x.distance};loose.push(item);if(back.get(x.trainIdx)===x.queryIdx)mutual.push(item)}}}finally{pair.delete()}}
  function attempt(matches,strict){
   const local=[];try{
    let chosen=matches;
    if(strict){const cells=new Map();for(const p of matches){const gx=Math.min(3,Math.max(0,Math.floor(p.ax/w*4))),gy=Math.min(2,Math.max(0,Math.floor(p.ay/h*3))),key=gx+gy*4;if(!cells.has(key))cells.set(key,[]);cells.get(key).push(p)}chosen=[];for(const group of cells.values()){group.sort((a,b)=>a.d-b.d);chosen.push(...group.slice(0,35))}}
    if(chosen.length<(strict?30:18))return {ok:false,reason:`only ${chosen.length} candidate matches`};
    const src=[],dst=[];for(const p of chosen){src.push(p.bx,p.by);dst.push(p.ax,p.ay)}
    const from=cv.matFromArray(chosen.length,1,cv.CV_32FC2,src),to=cv.matFromArray(chosen.length,1,cv.CV_32FC2,dst),mask=new cv.Mat();local.push(from,to,mask);
    const hom=cv.findHomography(from,to,cv.RANSAC,strict?3.5:4);local.push(hom);
    if(hom.empty())return {ok:false,reason:'homography unavailable'};
    const H=Array.from(hom.data64F);if(H.length!==9||H.some(v=>!Number.isFinite(v)))return {ok:false,reason:'invalid matrix'};
    const errs=[],xs=[],ys=[],data=mask.data;
    for(let i=0;i<chosen.length;i++){if(!data[i])continue;const x=src[i*2],y=src[i*2+1],d=H[6]*x+H[7]*y+H[8];if(Math.abs(d)<1e-8)continue;const px=(H[0]*x+H[1]*y+H[2])/d,py=(H[3]*x+H[4]*y+H[5])/d;errs.push(Math.hypot(px-dst[i*2],py-dst[i*2+1]));xs.push(dst[i*2]);ys.push(dst[i*2+1])}
    const min=strict?30:18;if(errs.length<min)return {ok:false,reason:`inliers ${errs.length} < ${min}`};
    errs.sort((a,b)=>a-b);const median=errs[Math.floor(errs.length/2)],covX=(Math.max(...xs)-Math.min(...xs))/w,covY=(Math.max(...ys)-Math.min(...ys))/h;
    if(median>(strict?3.5:4.5))return {ok:false,reason:`median error ${median.toFixed(2)}px`};
    if(covX<(strict?.35:.18)||covY<(strict?.28:.15))return {ok:false,reason:`coverage ${(covX*100).toFixed(0)}% / ${(covY*100).toFixed(0)}%`};
    const corners=[[0,0],[w,0],[w,h],[0,h]].map(([x,y])=>{const d=H[6]*x+H[7]*y+H[8];return Math.abs(d)<1e-8?null:[(H[0]*x+H[1]*y+H[2])/d,(H[3]*x+H[4]*y+H[5])/d]});
    if(corners.some(v=>!v||v.some(x=>!Number.isFinite(x))))return {ok:false,reason:'invalid projected corners'};
    let area=0;for(let i=0;i<4;i++){const a=corners[i],b=corners[(i+1)%4];area+=a[0]*b[1]-a[1]*b[0]}area=Math.abs(area)/2;
    if(area<w*h*.25||area>w*h*4)return {ok:false,reason:'extreme perspective scaling'};
    return {ok:true,h:H,inliers:errs.length,medianError:median,coverageX:covX,coverageY:covY,candidateCount:chosen.length};
   }catch(e){return {ok:false,reason:String(e.message||e)}}finally{local.reverse().forEach(x=>{try{x.delete()}catch(e){}})}
  }
  const strict=attempt(mutual,true);
  if(strict.ok){self.postMessage({type:'result',id:m.id,...strict,mode:'strict',strictReason:''});return}
  const fallback=attempt(loose,false);
  if(fallback.ok){self.postMessage({type:'result',id:m.id,...fallback,mode:'fallback',strictReason:strict.reason});return}
  self.postMessage({type:'result',id:m.id,ok:false,error:`Strict: ${strict.reason}; fallback: ${fallback.reason}`,stage:'both_failed',mutual:mutual.length,loose:loose.length});
 }catch(err){self.postMessage({type:'result',id:m.id,ok:false,error:String(err.message||err),stage:'exception'})}
 finally{objects.reverse().forEach(x=>{try{x.delete()}catch(e){}})}
};
