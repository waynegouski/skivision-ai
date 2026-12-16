// V6.6.15: conservative final-frame recovery from two reliable prior anchors.
// Only the final frame is eligible; frames 1..53 are never changed.
function appearance(image,box){const {width:w,height:h,data}=image,pts=[];
 for(let y=Math.max(2,Math.ceil(box.y+box.h*.12));y<Math.min(h-2,box.y+box.h*.88);y+=2)
 for(let x=Math.max(2,Math.ceil(box.x+box.w*.12));x<Math.min(w-2,box.x+box.w*.88);x+=2){const k=(y*w+x)*4,r=data[k],g=data[k+1],b=data[k+2],ch=Math.max(r,g,b)-Math.min(r,g,b);
  const flag=(r>110&&r>g*1.5&&r>b*1.3)||(b>85&&b>r*1.35&&b>g*1.2);
  if(ch<16||r+g+b>690||flag)continue;pts.push([x-box.x,y-box.y,r,g,b]);}
 return pts;
}
function errorAt(image,pts,x,y){const {width:w,height:h,data}=image;let total=0,n=0;
 for(const [dx,dy,r,g,b] of pts){const xx=Math.round(x+dx),yy=Math.round(y+dy);if(xx<0||yy<0||xx>=w||yy>=h)continue;const k=(yy*w+xx)*4;total+=Math.abs(r-data[k])+Math.abs(g-data[k+1])+Math.abs(b-data[k+2]);n++}
 return n>=5?total/(3*n):Infinity;
}
function localSearch(reference,target,box,pred,radius=34){const pts=appearance(reference,box);if(pts.length<5)return {ok:false,reason:'INSUFFICIENT_TEXTURE',points:pts.length};let best=null;
 for(let y=Math.round(pred.y-radius);y<=Math.round(pred.y+radius);y+=2)for(let x=Math.round(pred.x-radius);x<=Math.round(pred.x+radius);x+=2){const error=errorAt(target,pts,x,y);if(!Number.isFinite(error))continue;const cost=error+.2*Math.hypot(x-pred.x,y-pred.y);if(!best||cost<best.cost)best={x,y,error,cost,points:pts.length}}
 if(!best||best.error>47)return {ok:false,reason:'APPEARANCE_ERROR',error:best?.error??null};return {ok:true,...best};
}
function nearGate(image,previous,box){const {width:w,height:h,data}=image,old=previous.data;let n=0,flag=0;
 for(let y=Math.max(0,Math.floor(box.y));y<Math.min(h,Math.ceil(box.y+box.h));y++)for(let x=Math.max(0,Math.floor(box.x));x<Math.min(w,Math.ceil(box.x+box.w));x++){const k=(y*w+x)*4,r=data[k],g=data[k+1],b=data[k+2];n++;if(((r>110&&r>g*1.5&&r>b*1.3)||(b>85&&b>r*1.35&&b>g*1.2))&&Math.abs(r-old[k])+Math.abs(g-old[k+1])+Math.abs(b-old[k+2])<42)flag++}
 return n?flag/n:1;
}
export function recoverFinalFrame(frames,baseline,{targetIndex=53}={}){
 const track=baseline.track.map(t=>({...t,box:t.box?{...t.box}:null}));const diag={status:'NOT_ATTEMPTED',frame:targetIndex+1};
 if(targetIndex!==track.length-1||targetIndex<2)return {...baseline,track,tailRecovery:{...diag,status:'NOT_LAST_FRAME'}};
 const prev=track[targetIndex-1],before=track[targetIndex-2];
 if(!prev?.box||!before?.box||!frames[targetIndex]?.image||!frames[targetIndex-1]?.image)return {...baseline,track,tailRecovery:{...diag,status:'MISSING_REFERENCE'}};
 const reliable=['OBSERVED','RECOVERED','BIDIRECTIONAL_MATCHED','BACKWARD_PRIORITY','IMAGE_MATCHED'];
 if(!reliable.includes(prev.status)||!reliable.includes(before.status))return {...baseline,track,tailRecovery:{...diag,status:'UNRELIABLE_REFERENCE'}};
 const velocity={x:prev.box.x-before.box.x,y:prev.box.y-before.box.y};
 if(Math.hypot(velocity.x,velocity.y)>70)return {...baseline,track,tailRecovery:{...diag,status:'IMPLAUSIBLE_VELOCITY'}};
 const pred={x:prev.box.x+velocity.x,y:prev.box.y+velocity.y};
 const m=localSearch(frames[targetIndex-1].image,frames[targetIndex].image,prev.box,pred,32);
 if(!m.ok)return {...baseline,track,tailRecovery:{...diag,status:m.reason,error:m.error??null}};
 const box={x:m.x,y:m.y,w:prev.box.w,h:prev.box.h,score:0};
 const drift=Math.hypot(box.x-pred.x,box.y-pred.y),gateRatio=nearGate(frames[targetIndex].image,frames[targetIndex-1].image,box);
 if(drift>25||gateRatio>.27)return {...baseline,track,tailRecovery:{...diag,status:drift>25?'MOTION_CONFLICT':'GATE_CONTAMINATION',drift,gateRatio,error:m.error}};
 track[targetIndex]={time:frames[targetIndex].time,status:'TAIL_IMAGE_RECOVERED',box,source:'previous-two-anchors+local-image',templateError:m.error,gateRatio};
 return {...baseline,track,tailRecovery:{...diag,status:'RECOVERED',error:m.error,drift,gateRatio}};
}
