// V6.6.9: image-guided recovery between trusted detection anchors.
// Searches actual frame pixels. Keeps old box when image evidence is insufficient.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function patch(image,box){const {width:w,height:h,data}=image;const pts=[];
 const x0=Math.max(2,Math.floor(box.x+box.w*.12)),x1=Math.min(w-3,Math.ceil(box.x+box.w*.88));
 const y0=Math.max(2,Math.floor(box.y+box.h*.10)),y1=Math.min(h-3,Math.ceil(box.y+box.h*.80));
 for(let y=y0;y<y1;y+=2)for(let x=x0;x<x1;x+=2){const k=(y*w+x)*4,r=data[k],g=data[k+1],b=data[k+2];
  // Prefer non-white textured patches. Avoid saturated red/blue flag fabric.
  const chroma=Math.max(r,g,b)-Math.min(r,g,b);
  const flag=(r>110&&r>g*1.5&&r>b*1.3)||(b>85&&b>r*1.35&&b>g*1.2);
  if(chroma<20||r+g+b>685||flag)continue;
  pts.push([x-box.x,y-box.y,r,g,b]);}
 return pts;
}
function errorAt(img,pts,x,y){const {width:w,height:h,data}=img;let error=0,n=0;
 for(const [ox,oy,r,g,b] of pts){const xx=Math.round(x+ox),yy=Math.round(y+oy);if(xx<0||yy<0||xx>=w||yy>=h)continue;const k=(yy*w+xx)*4;
  error+=Math.abs(r-data[k])+Math.abs(g-data[k+1])+Math.abs(b-data[k+2]);n++;}
 return n>=6?error/(3*n):Infinity;
}
function search(ref,img,box,pred,{radius=45}={}){const pts=patch(ref,box);if(pts.length<6)return null;
 let best=null,runner=Infinity;const r=Math.min(radius,65);
 for(let y=Math.round(pred.y-r);y<=Math.round(pred.y+r);y+=2)for(let x=Math.round(pred.x-r);x<=Math.round(pred.x+r);x+=2){
  const e=errorAt(img,pts,x,y);if(!Number.isFinite(e))continue;
  const dist=Math.hypot(x-pred.x,y-pred.y);const cost=e+dist*.22;
  if(cost<(best?.cost??Infinity)){runner=best?.cost??Infinity;best={x,y,cost,error:e,points:pts.length}}
  else if(cost<runner&&Math.hypot(x-(best?.x??x),y-(best?.y??y))>8)runner=cost;
 }
 if(!best||best.error>44)return null;
 return {...best,margin:Number.isFinite(runner)?runner-best.cost:0};
}
function lerp(a,b,u){return a+(b-a)*u}
function nearestAnchor(track,i,step){for(let j=i+step;j>=0&&j<track.length;j+=step)if(['OBSERVED','RECOVERED','CLEAN_ANCHOR'].includes(track[j].status)&&track[j].box)return j;return -1}
export function refineImageTrack(frames,baseline,{startFrame=42,maxGap=8}={}){
 const track=baseline.track.map(t=>({...t,box:t.box?{...t.box}:null}));let verified=0,rejected=0;
 for(let i=startFrame;i<track.length;i++){
  if(['OBSERVED','RECOVERED','CLEAN_ANCHOR'].includes(track[i].status))continue;
  const left=nearestAnchor(track,i,-1),right=nearestAnchor(track,i,1);
  if(left<0||i-left>maxGap)continue;
  const l=track[left].box,hasRight=right>=0&&right-i<=maxGap;
  const target=hasRight?track[right].box:null,u=hasRight?(i-left)/(right-left):0;
  const pred={x:hasRight?lerp(l.x,target.x,u):l.x,y:hasRight?lerp(l.y,target.y,u):l.y};
  if(!frames[left]?.image||!frames[i]?.image)continue;
  // Forward image evidence from the trusted left anchor.
  const f=search(frames[left].image,frames[i].image,l,pred,{radius:55});
  if(!f){rejected++;continue;}
  // When a right anchor exists, demand agreement with a backward image search.
  let back=null;
  if(hasRight&&frames[right]?.image){back=search(frames[right].image,frames[i].image,target,pred,{radius:55});
   if(!back||Math.hypot(f.x-back.x,f.y-back.y)>18){rejected++;continue;}}
  const x=back?(f.x+back.x)/2:f.x,y=back?(f.y+back.y)/2:f.y;
  if(Math.hypot(x-pred.x,y-pred.y)>55){rejected++;continue;}
  const w=target?lerp(l.w,target.w,u):l.w,h=target?lerp(l.h,target.h,u):l.h;
  track[i]={time:frames[i].time,status:'IMAGE_MATCHED',box:{x,y,w,h,score:0},source:'bidirectional-image-template',imageError:f.error,backwardError:back?.error??null};verified++;
 }
 return {track,summary:{...baseline.summary,imageMatched:verified,imageRejected:rejected,interpolated:track.filter(t=>t.status==='INTERPOLATED').length,missing:track.filter(t=>t.status==='MISSING').length}};
}
