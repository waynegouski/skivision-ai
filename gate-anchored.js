// SkiVision V6.7.6: background-anchored trajectory via ORB/RANSAC.
// Pairwise homographies map earlier sampled frames into later frames.
// Unreliable links BREAK the trail; no fabricated global snow-course coordinates.
const pt=(H,x,y)=>{const d=H[6]*x+H[7]*y+H[8];return Math.abs(d)<1e-8?null:[(H[0]*x+H[1]*y+H[2])/d,(H[3]*x+H[4]*y+H[5])/d]};
export function projectThroughLinks(links,from,to,x,y){let p=[x,y];for(let k=from+1;k<=to;k++){const link=links[k];if(!link?.ok)return null;p=pt(link.H,...p);if(!p||!p.every(Number.isFinite))return null}return p}
export function drawGateAnchored(ctx,track,links,index,{windowSize=30}={}){
 if(!ctx||!track?.length||!links?.length)return;
 const begin=Math.max(0,index-windowSize+1);ctx.save();ctx.lineWidth=1;ctx.lineCap='round';ctx.lineJoin='round';
 let prev=null;for(let k=begin;k<=index;k++){
  const t=track[k],b=t?.box;if(!b){prev=null;continue}
  const p=projectThroughLinks(links,k,index,b.x+b.w/2,b.y+b.h/2);if(!p){prev=null;continue}
  const confirmed=['OBSERVED','RECOVERED','CAMERA_RECOVERED'].includes(t.status);
  ctx.strokeStyle=confirmed?'rgba(85,143,149,0.34)':'rgba(152,135,88,0.28)';ctx.setLineDash(confirmed?[]:[3,4]);
  if(prev){ctx.beginPath();ctx.moveTo(...prev);ctx.lineTo(...p);ctx.stroke()}prev=p;
 }ctx.restore();
}
function features(cv,img,exclude){const all=[];try{
 const m=cv.matFromArray(img.height,img.width,cv.CV_8UC4,Array.from(img.data)),g=new cv.Mat(),mask=cv.Mat.ones(img.height,img.width,cv.CV_8UC1),orb=new cv.ORB(1500),kp=new cv.KeyPointVector(),des=new cv.Mat();all.push(m,g,mask,orb,kp,des);
 cv.cvtColor(m,g,cv.COLOR_RGBA2GRAY);
 if(exclude){const x=Math.max(0,Math.floor(exclude.x-15)),y=Math.max(0,Math.floor(exclude.y-15)),r=Math.min(img.width-1,Math.ceil(exclude.x+exclude.w+15)),b=Math.min(img.height-1,Math.ceil(exclude.y+exclude.h+15));cv.rectangle(mask,new cv.Point(x,y),new cv.Point(r,b),new cv.Scalar(0),-1)}
 orb.detectAndCompute(g,mask,kp,des);const pts=[];for(let i=0;i<kp.size();i++){const p=kp.get(i).pt;pts.push([p.x,p.y])}return {pts,desc:des.clone()};
 }finally{all.reverse().forEach(v=>{try{v.delete()}catch(e){}})}}
export function estimatePair(cv,a,b,boxA,boxB,{minInliers=24,maxMedian=4}={}){
 const keep=[];let fa,fb;try{
 fa=features(cv,a,boxA);fb=features(cv,b,boxB);
 if(fa.desc.empty()||fb.desc.empty())return {ok:false,reason:'NO_FEATURES'};
 const bf=new cv.BFMatcher(cv.NORM_HAMMING,false),knn=new cv.DMatchVectorVector();keep.push(bf,knn);bf.knnMatch(fa.desc,fb.desc,knn,2);
 const src=[],dst=[];for(let i=0;i<knn.size();i++){const pair=knn.get(i);try{if(pair.size()>1){const x=pair.get(0),y=pair.get(1);if(x.distance<.72*y.distance){src.push(...fa.pts[x.queryIdx]);dst.push(...fb.pts[x.trainIdx])}}}finally{pair.delete()}}
 if(src.length<48)return {ok:false,reason:'FEW_MATCHES',matches:src.length/2};
 const p=cv.matFromArray(src.length/2,1,cv.CV_32FC2,src),q=cv.matFromArray(dst.length/2,1,cv.CV_32FC2,dst),inlier=new cv.Mat();keep.push(p,q,inlier);const H=cv.findHomography(p,q,cv.RANSAC,4,inlier);keep.push(H);
 if(H.empty())return {ok:false,reason:'NO_HOMOGRAPHY'};
 const mat=Array.from(H.data64F),errors=[];for(let i=0;i<src.length/2;i++){
  if(!inlier.data[i])continue;const out=pt(mat,src[i*2],src[i*2+1]);if(out)errors.push(Math.hypot(out[0]-dst[i*2],out[1]-dst[i*2+1]));
 }errors.sort((x,y)=>x-y);const median=errors[Math.floor(errors.length/2)]??Infinity;
 const corners=[[0,0],[a.width,0],[0,a.height],[a.width,a.height]].map(p=>pt(mat,...p));
 const plausible=corners.every(p=>p&&p[0]>-a.width*1.5&&p[0]<a.width*2.5&&p[1]>-a.height*1.5&&p[1]<a.height*2.5);
 return {ok:errors.length>=minInliers&&median<=maxMedian&&plausible,H:mat,inliers:errors.length,median,matches:src.length/2,reason:!plausible?'EXTREME_WARP':errors.length<minInliers?'FEW_INLIERS':median>maxMedian?'HIGH_ERROR':'OK'};
 }catch(e){return {ok:false,reason:'OPENCV_ERROR: '+(e.message||e)}}finally{fa?.desc.delete();fb?.desc.delete();keep.reverse().forEach(v=>{try{v.delete()}catch(e){}})}}
export async function buildGateLinks(cv,frames,track,{onProgress=()=>{},cancelled=()=>false}={}){
 const links=[{ok:false,reason:'FIRST_FRAME'}];let valid=0;
 for(let i=1;i<frames.length;i++){
  if(cancelled())break;
  const r=estimatePair(cv,frames[i-1].image,frames[i].image,track?.[i-1]?.box,track?.[i]?.box);
  links.push(r);if(r.ok)valid++;
  if(i%4===0){onProgress(i,frames.length-1,valid);await new Promise(resolve=>setTimeout(resolve,0))}
 }
 return {links,valid,total:links.length-1};
}
