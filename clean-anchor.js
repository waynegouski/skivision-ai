// V6.6.10: repair a contaminated RECOVERED box using a trusted preceding OBSERVED image.
// This module never uses the oversized recovered box as an appearance template.
const center=b=>[b.x+b.w/2,b.y+b.h/2];
function appearance(image,box){const pts=[],{width:w,height:h,data}=image;
 for(let y=Math.max(2,Math.ceil(box.y+box.h*.12));y<Math.min(h-2,box.y+box.h*.88);y+=2)
 for(let x=Math.max(2,Math.ceil(box.x+box.w*.12));x<Math.min(w-2,box.x+box.w*.88);x+=2){
  const i=(y*w+x)*4,r=data[i],g=data[i+1],b=data[i+2],ch=Math.max(r,g,b)-Math.min(r,g,b);
  const gateRed=r>100&&r>g*1.55&&r>b*1.35;
  const gateBlue=b>80&&b>r*1.35&&b>g*1.2;
  if(ch<17||r+g+b>690||gateRed||gateBlue)continue;
  pts.push([x-box.x,y-box.y,r,g,b]);
 }return pts;
}
function error(img,pts,x,y){const {width:w,height:h,data}=img;let total=0,n=0;
 for(const [dx,dy,r,g,b] of pts){const px=Math.round(x+dx),py=Math.round(y+dy);if(px<0||py<0||px>=w||py>=h)continue;
  const k=(py*w+px)*4;total+=Math.abs(r-data[k])+Math.abs(g-data[k+1])+Math.abs(b-data[k+2]);n++;
 }return n>=5?{mean:total/(3*n),points:n}:null;
}
export function cleanAnchor(frames,baseline,{anchorFrame=41,targetFrame=42,maxSearch=38,maxError=48}={}){
 const track=baseline.track.map(t=>({...t,box:t.box?{...t.box}:null}));
 const original=track[targetFrame],previous=track[anchorFrame];
 const a=frames[anchorFrame]?.image,b=frames[targetFrame]?.image;
 if(!a||!b||!previous?.box||previous.status!=='OBSERVED'||!original?.box)return {...baseline,track,cleanAnchor:{status:'NO_REFERENCE'}};
 const ref=previous.box,pts=appearance(a,ref);
 if(pts.length<5)return {...baseline,track,cleanAnchor:{status:'INSUFFICIENT_SKIER_TEXTURE',points:pts.length}};
 const earlier=track[anchorFrame-1]?.box,velocity=earlier?{x:ref.x-earlier.x,y:ref.y-earlier.y}:{x:0,y:0};
 const predicted={x:ref.x+velocity.x,y:ref.y+velocity.y};
 let best=null;
 for(let y=Math.round(predicted.y-maxSearch);y<=Math.round(predicted.y+maxSearch);y+=2)
 for(let x=Math.round(predicted.x-maxSearch);x<=Math.round(predicted.x+maxSearch);x+=2){
  const e=error(b,pts,x,y);if(!e)continue;
  const distance=Math.hypot(x-predicted.x,y-predicted.y);
  const cost=e.mean+distance*.16;
  if(!best||cost<best.cost)best={x,y,cost,error:e.mean,points:e.points};
 }
 if(!best||best.error>maxError)return {...baseline,track,cleanAnchor:{status:'UNVERIFIED',error:best?.error??null,points:pts.length}};
 // Keep previous reliable size; allow only modest changes. Do not inherit 50x55 contaminated gate box.
 const box={x:best.x,y:best.y,w:ref.w,h:ref.h,score:0};
 const candidate=original.box,areaRatio=(candidate.w*candidate.h)/(ref.w*ref.h);
 // Image evidence must remain near the recovered candidate, but it need not share its size.
 if(Math.hypot(...center(box).map((v,i)=>v-center(candidate)[i]))>60)return {...baseline,track,cleanAnchor:{status:'POSITION_CONFLICT',error:best.error}};
 track[targetFrame]={...original,status:'CLEAN_ANCHOR',box,source:'frame42-person-texture',templateError:best.error,originalCandidate:{...candidate}};
 return {...baseline,track,cleanAnchor:{status:'CLEAN_ANCHOR',error:best.error,points:best.points,oldAreaRatio:areaRatio}};
}
