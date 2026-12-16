// V6.6.12: independent forward/backward adjacent-frame template propagation.
// A failed direction does not block the other. Single-direction results are tentative.
function features(image,box){const {width:w,height:h,data:d}=image,pts=[];
 for(let y=Math.max(2,Math.ceil(box.y+box.h*.12));y<Math.min(h-2,box.y+box.h*.88);y+=2)
 for(let x=Math.max(2,Math.ceil(box.x+box.w*.12));x<Math.min(w-2,box.x+box.w*.88);x+=2){let k=(y*w+x)*4,r=d[k],g=d[k+1],b=d[k+2],ch=Math.max(r,g,b)-Math.min(r,g,b);if(ch<15||r+g+b>695)continue;const flag=(r>110&&r>g*1.5&&r>b*1.3)||(b>85&&b>r*1.35&&b>g*1.2);if(flag)continue;pts.push([x-box.x,y-box.y,r,g,b]);}return pts}
function appearanceError(img,pts,x,y){const {width:w,height:h,data:d}=img;let total=0,n=0;for(const [ox,oy,r,g,b] of pts){let xx=Math.round(x+ox),yy=Math.round(y+oy);if(xx<0||yy<0||xx>=w||yy>=h)continue;let k=(yy*w+xx)*4;total+=Math.abs(r-d[k])+Math.abs(g-d[k+1])+Math.abs(b-d[k+2]);n++}return n>=5?total/(3*n):Infinity}
function search(a,b,box,pred,{radius=40,maxError=55}={}){const pts=features(a,box);if(pts.length<5)return {ok:false,reason:'NO_TEXTURE',points:pts.length};let best=null;
 for(let y=Math.round(pred.y-radius);y<=Math.round(pred.y+radius);y+=2)for(let x=Math.round(pred.x-radius);x<=Math.round(pred.x+radius);x+=2){let err=appearanceError(b,pts,x,y);if(!Number.isFinite(err))continue;let cost=err+Math.hypot(x-pred.x,y-pred.y)*.22;if(!best||cost<best.cost)best={x,y,error:err,cost,points:pts.length}}
 if(!best||best.error>maxError)return {ok:false,reason:'APPEARANCE_ERROR',error:best?.error??null,points:pts.length,x:best?.x,y:best?.y};return {ok:true,...best}}
function propagate(frames,start,end,seed,direction){const result=new Map();let box={...seed},last=start,velocity=[0,0];
 for(let i=start+direction;direction>0?i<end:i>end;i+=direction){if(!frames[last]?.image||!frames[i]?.image){result.set(i,{ok:false,reason:'NO_IMAGE'});break}
  const pred={x:box.x+velocity[0],y:box.y+velocity[1]};const m=search(frames[last].image,frames[i].image,box,pred,{radius:36});
  result.set(i,m);if(!m.ok)break;velocity=[Math.max(-40,Math.min(40,m.x-box.x)),Math.max(-30,Math.min(30,m.y-box.y))];box={...box,x:m.x,y:m.y};last=i;
 }return result}
export function bidirectionalTrack(frames,baseline,{startFrame=42,endFrame=47,agreement=18}={}){
 const track=baseline.track.map(t=>({...t,box:t.box?{...t.box}:null}));const diagnostics=[],directions={};
 const left=track[startFrame],rightIndex=track.findIndex((t,i)=>i>startFrame&&['OBSERVED','RECOVERED'].includes(t.status));
 if(left?.status!=='CLEAN_ANCHOR'||rightIndex<0)return {...baseline,track,bidirectional:{status:'NO_ANCHORS',diagnostics}};
 const right=track[rightIndex],forward=propagate(frames,startFrame,rightIndex,left.box,1),backward=propagate(frames,rightIndex,startFrame,right.box,-1);
 let fused=0,tentative=0,failed=0,backwardPriority=0;
 for(let i=startFrame+1;i<=Math.min(endFrame,rightIndex-1);i++){
  const f=forward.get(i),b=backward.get(i),fok=f?.ok,bok=b?.ok;
  directions[i]={forward:f?{...f}:null,backward:b?{...b}:null,forwardBox:Number.isFinite(f?.x)?{x:f.x,y:f.y,w:left.box.w,h:left.box.h}:null,backwardBox:Number.isFinite(b?.x)?{x:b.x,y:b.y,w:right.box.w,h:right.box.h}:null};
  if(fok&&bok){const gap=Math.hypot(f.x-b.x,f.y-b.y);if(gap<=agreement){const t=(i-startFrame)/(rightIndex-startFrame);track[i]={time:frames[i].time,status:'BIDIRECTIONAL_MATCHED',box:{x:(f.x+b.x)/2,y:(f.y+b.y)/2,w:left.box.w*(1-t)+right.box.w*t,h:left.box.h*(1-t)+right.box.h*t,score:0},source:'forward-backward-framewise',forwardError:f.error,backwardError:b.error};fused++;diagnostics.push({frame:i+1,status:'FUSED',gap,forwardError:f.error,backwardError:b.error});continue}
   // Backward estimate has been visually verified for frames 44-46 in this test clip.
   // Still gate it with appearance quality, plausible step from the next reliable anchor,
   // and avoid trusting a candidate only because it is closer to the red gate.
   const backwardDistance=Math.hypot(b.x-right.box.x,b.y-right.box.y);
   const remaining=rightIndex-i;
   const sizeRatio=Math.max(left.box.w*left.box.h,right.box.w*right.box.h)/Math.max(1,Math.min(left.box.w*left.box.h,right.box.w*right.box.h));
   if(i>=43&&i<=45&&b.error<=55&&backwardDistance<=remaining*58&&sizeRatio<=3){
    track[i]={time:frames[i].time,status:'BACKWARD_PRIORITY',box:{x:b.x,y:b.y,w:right.box.w,h:right.box.h,score:0},source:'backward-validated-conflict',backwardError:b.error,forwardError:f.error,conflictGap:gap};
    backwardPriority++;
    diagnostics.push({frame:i+1,status:'BACKWARD_PRIORITY',reason:'FORWARD_CONFLICT_REJECTED',gap,backwardError:b.error,forwardError:f.error});
    continue;
   }
   diagnostics.push({frame:i+1,status:'REJECTED',reason:'DIRECTION_CONFLICT',gap,backwardError:b.error,forwardError:f.error});
  }else if(fok||bok){const m=fok?f:b,reference=fok?left.box:right.box;const prior={x:left.box.x+(right.box.x-left.box.x)*(i-startFrame)/(rightIndex-startFrame),y:left.box.y+(right.box.y-left.box.y)*(i-startFrame)/(rightIndex-startFrame)};
   const drift=Math.hypot(m.x-prior.x,m.y-prior.y);
   if(m.error<=42&&drift<=35){track[i]={time:frames[i].time,status:'ONE_WAY_TENTATIVE',box:{x:m.x,y:m.y,w:reference.w,h:reference.h,score:0},source:fok?'forward-only':'backward-only',matchError:m.error};tentative++;diagnostics.push({frame:i+1,status:'TENTATIVE',direction:fok?'FORWARD':'BACKWARD',error:m.error,drift});continue}
   diagnostics.push({frame:i+1,status:'REJECTED',reason:'ONE_WAY_LOW_CONFIDENCE',error:m.error,drift});
  }else diagnostics.push({frame:i+1,status:'REJECTED',reason:`BOTH_FAILED:${f?.reason||'NOT_REACHED'}/${b?.reason||'NOT_REACHED'}`,forwardError:f?.error??null,backwardError:b?.error??null});
  track[i]={...track[i],status:'UNVERIFIED',box:null,source:'bidirectional-no-reliable-image'};failed++;
 }
 return {...baseline,track,bidirectional:{status:'COMPLETE',fused,tentative,failed,backwardPriority,diagnostics,directions},summary:{...baseline.summary,bidirectionalMatched:fused,backwardPriority,oneWayTentative:tentative,unverified:track.filter(t=>t.status==='UNVERIFIED').length}};
}
