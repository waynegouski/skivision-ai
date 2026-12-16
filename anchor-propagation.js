// V6.6.11: propagate CLEAN_ANCHOR through actual pixels, never reuse stale cubic boxes.
// Only updates frames bracketed by CLEAN_ANCHOR and a later OBSERVED/RECOVERED anchor.
function features(image,box){const {width:w,height:h,data}=image,pts=[];
 for(let y=Math.max(2,Math.ceil(box.y+box.h*.12));y<Math.min(h-2,box.y+box.h*.88);y+=2)
 for(let x=Math.max(2,Math.ceil(box.x+box.w*.12));x<Math.min(w-2,box.x+box.w*.88);x+=2){let k=(y*w+x)*4,r=data[k],g=data[k+1],b=data[k+2],ch=Math.max(r,g,b)-Math.min(r,g,b);
  const flag=(r>110&&r>g*1.5&&r>b*1.3)||(b>85&&b>r*1.35&&b>g*1.2);
  if(ch<18||r+g+b>690||flag)continue;pts.push([x-box.x,y-box.y,r,g,b]);}
 return pts;
}
function errorAt(img,pts,x,y){const {width:w,height:h,data}=img;let sum=0,n=0;
 for(const [ox,oy,r,g,b] of pts){const xx=Math.round(x+ox),yy=Math.round(y+oy);if(xx<0||yy<0||xx>=w||yy>=h)continue;let k=(yy*w+xx)*4;sum+=Math.abs(r-data[k])+Math.abs(g-data[k+1])+Math.abs(b-data[k+2]);n++}
 return n>=6?sum/(3*n):Infinity;
}
function match(src,dst,box,pred,{radius=40,maxError=49}={}){const pts=features(src,box);if(pts.length<6)return {ok:false,reason:'NO_CLEAN_TEXTURE',points:pts.length};
 let best=null;for(let y=Math.round(pred.y-radius);y<=Math.round(pred.y+radius);y+=2)
 for(let x=Math.round(pred.x-radius);x<=Math.round(pred.x+radius);x+=2){let err=errorAt(dst,pts,x,y);if(!Number.isFinite(err))continue;let dist=Math.hypot(x-pred.x,y-pred.y),cost=err+.20*dist;
  if(!best||cost<best.cost)best={x,y,error:err,cost,points:pts.length};}
 if(!best||best.error>maxError)return {ok:false,reason:'APPEARANCE_ERROR',error:best?.error??null,points:pts.length};
 return {ok:true,...best};
}
export function propagateCleanAnchor(frames,result,{startFrame=42,endFrame=47}={}){
 const track=result.track.map(t=>({...t,box:t.box?{...t.box}:null}));const diagnostics=[];
 const seed=track[startFrame];if(seed?.status!=='CLEAN_ANCHOR'||!frames[startFrame]?.image)return {...result,track,propagation:{status:'NO_CLEAN_ANCHOR',diagnostics}};
 let next=-1;for(let i=startFrame+1;i<track.length;i++)if(['OBSERVED','RECOVERED'].includes(track[i].status)){next=i;break}
 if(next<0)return {...result,track,propagation:{status:'NO_RIGHT_ANCHOR',diagnostics}};
 let last=seed.box,lastFrame=startFrame,velocity=[0,0],accepted=0;
 for(let i=startFrame+1;i<Math.min(next,endFrame+1);i++){
  const t=(i-startFrame)/(next-startFrame),future=track[next].box;
  // Blend short-term velocity and the clean-anchor-to-next-observation displacement.
  const globalV=[(future.x-seed.box.x)/(next-startFrame),(future.y-seed.box.y)/(next-startFrame)];
  const vx=accepted?velocity[0]*.65+globalV[0]*.35:globalV[0],vy=accepted?velocity[1]*.65+globalV[1]*.35:globalV[1];
  const pred={x:last.x+vx,y:last.y+vy};
  const forward=match(frames[lastFrame].image,frames[i].image,last,pred,{radius:34});
  // Independently match backward from the next reliable observation.
  const backward=frames[next]?.image?match(frames[next].image,frames[i].image,future,pred,{radius:45}):{ok:false,reason:'NO_RIGHT_IMAGE'};
  if(!forward.ok||!backward.ok){diagnostics.push({frame:i+1,status:'REJECTED',reason:!forward.ok?'FORWARD_'+forward.reason:'BACKWARD_'+backward.reason,forwardError:forward.error??null,backwardError:backward.error??null});
   track[i]={...track[i],status:'UNVERIFIED',box:null,source:'clean-anchor-propagation-failed'};continue}
  const gap=Math.hypot(forward.x-backward.x,forward.y-backward.y);
  if(gap>18){diagnostics.push({frame:i+1,status:'REJECTED',reason:'BIDIRECTIONAL_DISAGREEMENT',gap});track[i]={...track[i],status:'UNVERIFIED',box:null,source:'bidirectional-mismatch'};continue}
  const x=(forward.x+backward.x)/2,y=(forward.y+backward.y)/2;
  const box={x,y,w:seed.box.w*(1-t)+future.w*t,h:seed.box.h*(1-t)+future.h*t,score:0};
  velocity=[box.x-last.x,box.y-last.y];last=box;lastFrame=i;accepted++;
  track[i]={time:frames[i].time,status:'ANCHOR_PROPAGATED',box,source:'clean-anchor-forward-backward',forwardError:forward.error,backwardError:backward.error};
  diagnostics.push({frame:i+1,status:'ACCEPTED',x,y,forwardError:forward.error,backwardError:backward.error});
 }
 return {...result,track,propagation:{status:'COMPLETE',accepted,attempted:Math.min(next,endFrame+1)-startFrame-1,diagnostics},summary:{...result.summary,anchorPropagated:accepted,unverified:track.filter(t=>t.status==='UNVERIFIED').length,interpolated:track.filter(t=>t.status==='INTERPOLATED').length}};
}
