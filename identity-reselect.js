// V6.7.3: multi-hypothesis identity selection for a mid-slope continuous camera pan.
// This replaces the fixed early/42nd-frame seed ONLY when multi-view mode is on.
// Candidate detections remain evidence; predictions are not counted as detections.
import {estimateCameraMotion} from './camera-motion.js';
const ctr=b=>[b.x+b.w/2,b.y+b.h/2];
const area=b=>Math.max(1,b.w*b.h);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function iou(a,b){const x=Math.max(a.x,b.x),y=Math.max(a.y,b.y),w=Math.max(0,Math.min(a.x+a.w,b.x+b.w)-x),h=Math.max(0,Math.min(a.y+a.h,b.y+b.h)-y);return w*h/(area(a)+area(b)-w*h+1e-6)}
export function reselectIdentity(frames,{maxGap=4,minScore=.13}={}){
 const n=frames.length,empty={track:frames.map(f=>({time:f.time,status:'MISSING',box:null,source:'no reliable identity'})),summary:{observed:0,missing:n,interpolated:0,identityHypotheses:0}};
 if(!n)return empty;
 const motions=[null];for(let i=1;i<n;i++)motions.push(estimateCameraMotion(frames[i-1].image,frames[i].image));
 const nodes=[];for(let t=0;t<n;t++)for(const c of frames[t].candidates||[])if(Number.isFinite(c.score)&&c.score>=minScore&&c.w>3&&c.h>5)nodes.push({...c,t});
 if(!nodes.length)return {...empty,cameraMotion:motions};
 const dp=new Float64Array(nodes.length),previous=new Int32Array(nodes.length).fill(-1),length=new Int32Array(nodes.length).fill(1),peak=new Float64Array(nodes.length),start=new Int32Array(nodes.length);
 for(let i=0;i<nodes.length;i++){
  const cur=nodes[i];start[i]=cur.t;peak[i]=area(cur);dp[i]=cur.score*2+.2;
  for(let j=i-1;j>=0;j--){const old=nodes[j],gap=cur.t-old.t;if(gap>maxGap)break;if(gap<1)continue;
   const [ox,oy]=ctr(old),[cx,cy]=ctr(cur);let mdx=0,mdy=0,valid=0;
   for(let k=old.t+1;k<=cur.t;k++)if(motions[k]?.ok){mdx+=motions[k].dx;mdy+=motions[k].dy;valid++}
   const dist=Math.hypot(cx-ox-mdx,cy-oy-mdy),scale=Math.abs(Math.log(area(cur)/area(old)));
   const radius=clamp(25+gap*20+Math.max(old.w,cur.w)*.55,45,170);
   if(dist>radius||scale>Math.log(6)*gap)continue;
   const reward=cur.score*3+1.4+iou(old,cur)*.5-dist/radius*2.2-scale*.85-(gap-1)*.8;
   const candidate=dp[j]+reward;
   if(candidate>dp[i]){dp[i]=candidate;previous[i]=j;length[i]=length[j]+1;peak[i]=Math.max(peak[j],area(cur));start[i]=start[j]}
  }
 }
 // Passing-anchor selection: prioritize the skier near the frame center at the
 // local area peak. Centrality is 40% of identity selection, NOT every-frame tracking.
 // Keep trajectories long enough to avoid choosing a transient central bystander.
 const width=frames[0]?.image?.width||640,height=frames[0]?.image?.height||360;
 const central=b=>{const [x,y]=ctr(b);return clamp(1-Math.hypot((x-width/2)/(width/2),(y-height/2)/(height/2))/Math.SQRT2,0,1)};
 function pathFor(i){const path=[];for(let j=i;j>=0;j=previous[j]){path.push(nodes[j]);if(previous[j]<0)break}return path.reverse()}
 function identityScore(path){
  const peakIndex=path.reduce((best,b,i)=>area(b)>area(path[best])?i:best,0),peakNode=path[peakIndex];
  const near=path.slice(Math.max(0,peakIndex-2),Math.min(path.length,peakIndex+3));
  const centerScore=near.reduce((sum,b)=>sum+central(b),0)/near.length;
  const before=path[0],after=path.at(-1),peakArea=area(peakNode);
  const approach=clamp(Math.log(peakArea/area(before))/Math.log(6),0,1);
  const retreat=clamp(Math.log(peakArea/area(after))/Math.log(6),0,1);
  const passage=(approach+retreat)/2;
  const span=after.t-before.t+1,continuity=clamp(path.length/span,0,1);
  const confidence=path.reduce((sum,b)=>sum+clamp(b.score,0,1),0)/path.length;
  // Approximate movement beyond background camera motion; center is only an anchor cue.
  let displacement=0;for(let j=1;j<path.length;j++){
   const [x,y]=ctr(path[j]),[px,py]=ctr(path[j-1]);displacement+=Math.hypot(x-px,y-py)
  }
  const motion=clamp(displacement/Math.max(1,path.length-1)/25,0,1);
  const weighted=.40*centerScore+.25*passage+.20*continuity+.10*confidence+.05*motion;
  return {weighted,centerScore,passage,continuity,confidence,motion,peakFrame:peakNode.t,peakCenter:ctr(peakNode)};
 }
 let best=-Infinity,end=-1,passingAnchor=null;
 for(let i=0;i<nodes.length;i++){
  if(length[i]<Math.max(4,Math.ceil(n*.12)))continue;
  const path=pathFor(i),span=path.at(-1).t-path[0].t+1;
  if(span<Math.max(4,Math.ceil(n*.15)))continue;
  const features=identityScore(path);
  // Small coverage tie-breaker; do not allow a long off-center track to dominate.
  const score=features.weighted+.03*clamp(path.length/Math.max(1,n),0,1);
  if(score>best){best=score;end=i;passingAnchor=features}
 }
 if(end<0)return {...empty,cameraMotion:motions,summary:{...empty.summary,identityHypotheses:nodes.length}};
 const chosen=new Map();for(let i=end;i>=0;i=previous[i]){const b=nodes[i];chosen.set(b.t,b);if(previous[i]<0)break}
 const track=frames.map((f,t)=>({time:f.time,status:chosen.has(t)?'OBSERVED':'MISSING',box:chosen.get(t)||null,source:chosen.has(t)?'multi-hypothesis':'no reliable candidate'}));
 // Only short gaps, never extrapolate beyond confirmed endpoints.
 const keys=[...chosen.keys()].sort((a,b)=>a-b);for(let k=1;k<keys.length;k++){
  const l=keys[k-1],r=keys[k],gap=r-l;if(gap<2||gap>3)continue;const a=track[l].box,b=track[r].box;
  for(let t=l+1;t<r;t++){const u=(t-l)/gap,box={};for(const key of ['x','y','w','h'])box[key]=a[key]*(1-u)+b[key]*u;box.score=0;track[t]={time:frames[t].time,status:'INTERPOLATED',box,source:'short-gap only (not confirmed)'}}
 }
 const summary={observed:track.filter(t=>t.status==='OBSERVED').length,interpolated:track.filter(t=>t.status==='INTERPOLATED').length,missing:track.filter(t=>t.status==='MISSING').length,identityHypotheses:nodes.length,firstObserved:keys[0],lastObserved:keys.at(-1),passingAnchorFrame:passingAnchor?.peakFrame,passingCenterScore:passingAnchor?.centerScore,passingScore:passingAnchor?.weighted};
 return {track,summary,cameraMotion:motions};
}
