// V6.7.9: preserve target identity through short overlaps, and propagate confirmed reacquisitions.
// All predicted locations remain non-observations; never label a prediction OBSERVED.
const center=b=>[b.x+b.w/2,b.y+b.h/2];
const boxArea=b=>Math.max(1,b.w*b.h);
function overlap(a,b){const x=Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x));const y=Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));return x*y/Math.max(1,Math.min(boxArea(a),boxArea(b)))}
function appearance(frame,b){const im=frame?.image;if(!im||!b)return null;const {width:w,height:h,data}=im;let hist=new Float32Array(24),n=0;
 const x0=Math.max(0,Math.floor(b.x+b.w*.2)),x1=Math.min(w,Math.ceil(b.x+b.w*.8));
 const y0=Math.max(0,Math.floor(b.y+b.h*.18)),y1=Math.min(h,Math.ceil(b.y+b.h*.82));
 for(let y=y0;y<y1;y+=2)for(let x=x0;x<x1;x+=2){let i=(y*w+x)*4;if(data[i+3]<64)continue;for(let c=0;c<3;c++)hist[c*8+(data[i+c]>>5)]++;n++}
 if(n<5)return null;for(let i=0;i<24;i++)hist[i]/=n;return hist}
function appDist(a,b){if(!a||!b)return Infinity;let d=0;for(let i=0;i<24;i++)d+=Math.abs(a[i]-b[i]);return d/6}
function nearestReliable(result,i,dir){for(let j=i+dir,k=0;j>=0&&j<result.length&&k<12;j+=dir,k++){
  if(result[j].box&&result[j].status==='OBSERVED'&&!String(result[j].source||'').includes('REJECTED'))return {i:j,box:result[j].box};}return null}
export function occlusionAwarePropagation(frames,track,{occlusionLimit=5,appearanceThreshold=.22,maxStep=45,minScore=.14}={}){
 const result=track.map(t=>({...t,box:t.box?{...t.box}:null}));const diagnostics=[];let occluded=0,propagated=0,confirmed=0;
 // First, classify gaps where the predicted skier position intersects another detection.
 for(let i=0;i<result.length;i++){
  if(result[i].box&&result[i].status==='OBSERVED')continue;
  const left=nearestReliable(result,i,-1),right=nearestReliable(result,i,1);
  if(!left||i-left.i>occlusionLimit||!right||right.i-i>occlusionLimit)continue;
  const [lx,ly]=center(left.box),[rx,ry]=center(right.box),f=(i-left.i)/(right.i-left.i);
  const expected={x:lx+(rx-lx)*f-left.box.w/2,y:ly+(ry-ly)*f-left.box.h/2,w:left.box.w,h:left.box.h};
  const overlapping=(frames[i]?.candidates||[]).some(c=>overlap(expected,c)>.35);
  if(overlapping){result[i]={...result[i],status:'OCCLUDED',box:expected,source:'OCCLUSION_PREDICTED'};occluded++;diagnostics.push({frame:i+1,decision:'OCCLUDED_PREDICTION'});}
 }
 // A recovered detection becomes a new trusted anchor for forward propagation.
 for(let i=1;i<result.length;i++){
  const previous=nearestReliable(result,i,-1);if(!previous||i-previous.i>occlusionLimit)continue;
  const current=result[i];if(current.box&&current.status==='OBSERVED')continue;
  const anchorDesc=appearance(frames[previous.i],previous.box);if(!anchorDesc)continue;
  const [ax,ay]=center(previous.box),gap=i-previous.i;
  let velocity=[0,0];const prior=nearestReliable(result,previous.i,-1);
  if(prior){const [px,py]=center(prior.box),dt=previous.i-prior.i;velocity=[(ax-px)/dt,(ay-py)/dt]}
  const predicted=[ax+velocity[0]*gap,ay+velocity[1]*gap];let best=null,bestCost=Infinity;
  for(const c of frames[i]?.candidates||[]){if((c.score||0)<minScore)continue;const desc=appearance(frames[i],c),ad=appDist(anchorDesc,desc);if(ad>appearanceThreshold)continue;
   const [x,y]=center(c),d=Math.hypot(x-predicted[0],y-predicted[1]),ratio=boxArea(c)/boxArea(previous.box);
   if(d>maxStep*Math.sqrt(gap)||ratio<.35||ratio>2.8)continue;
   const cost=ad*140+d*.6-(c.score||0)*8;if(cost<bestCost){bestCost=cost;best={...c}}}
  if(!best)continue;
  // An appearance-compatible detection after an occlusion is not automatically verified.
  // Require a future supporting candidate unless it is already a trusted appearance recovery.
  const future=frames[i+1]?.candidates||[];const desc=appearance(frames[i],best);
  const supported=future.some(c=>c.score>=minScore&&Math.hypot(...center(c).map((v,k)=>v-center(best)[k]))<maxStep&&appDist(desc,appearance(frames[i+1],c))<appearanceThreshold);
  if(!supported)continue;
  result[i]={...current,status:'OBSERVED',box:best,source:'OCCLUSION_REACQUIRED'};propagated++;confirmed++;
  diagnostics.push({frame:i+1,decision:'REACQUIRED_WITH_NEXT_FRAME_SUPPORT'});
 }
 return {track:result,summary:{occluded,propagated,confirmed,missing:result.filter(t=>t.status==='MISSING').length},diagnostics};
}
