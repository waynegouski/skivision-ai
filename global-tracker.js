// V6.6.2: anchor-aware full-video trajectory selection.
// Selects a coherent skier track, not the longest static-background detection.
const center=b=>[b.x+b.w/2,b.y+b.h/2];
const area=b=>Math.max(1,b.w*b.h);
export function iou(a,b){const x0=Math.max(a.x,b.x),y0=Math.max(a.y,b.y),x1=Math.min(a.x+a.w,b.x+b.w),y1=Math.min(a.y+a.h,b.y+b.h),v=Math.max(0,x1-x0)*Math.max(0,y1-y0);return v/(area(a)+area(b)-v||1)}
export function fuseCandidates(a,b){const all=[...a.map(x=>({...x,model:'lite0'})),...b.map(x=>({...x,model:'lite2'}))].sort((x,y)=>y.score-x.score),result=[];for(const box of all){const existing=result.find(r=>iou(r,box)>.45);if(existing){existing.models.add(box.model);if(box.score>existing.score)Object.assign(existing,{x:box.x,y:box.y,w:box.w,h:box.h,score:box.score})}else result.push({...box,models:new Set([box.model])})}return result.slice(0,20).map((x,i)=>({...x,id:i,models:[...x.models]}))}
function linkCost(a,b,gap){const [ax,ay]=center(a),[bx,by]=center(b),dist=Math.hypot(ax-bx,ay-by),scale=Math.max(area(a),area(b))/Math.min(area(a),area(b));
 // A one-frame collapse from a full skier to a tiny distant object is not a plausible continuation.
 if(scale>Math.pow(3.0,Math.max(1,gap*.65)))return -Infinity;
 if(dist>Math.max(68,Math.max(a.h,b.h)*2.3)*Math.sqrt(gap))return -Infinity;
 return -dist*.075/Math.sqrt(gap)-Math.abs(Math.log(scale))*2.6+iou(a,b)*1.3-(gap-1)*.15;
}
export function globalTrack(frames,{maxGap=8,seedFrames=5,minReliableScore=0.30}={}){
 const empty=()=>({track:frames.map(f=>({time:f.time,status:'MISSING',box:null,source:''})),summary:{observed:0,interpolated:0,missing:frames.length,candidateCount:0}});
 if(!frames.length)return empty();
 const nodes=[];for(let t=0;t<frames.length;t++)for(const c of frames[t].candidates||[])if(c.score>=minReliableScore)nodes.push({...c,t,time:frames[t].time});if(!nodes.length)return empty();
 // Anchor to a sizeable, repeatedly supported early candidate. This prevents long-lived tiny objects from winning.
 const seedPool=nodes.filter(n=>n.t===nodes[0].t);
 const seed=seedPool.sort((a,b)=>((b.score*2+Math.log1p(area(b))*.7+(b.models?.length||1)*.3)-b.t*.3)-((a.score*2+Math.log1p(area(a))*.7+(a.models?.length||1)*.3)-a.t*.3))[0];
 if(!seed)return empty();
 const dp=new Float64Array(nodes.length).fill(-Infinity),prev=new Int32Array(nodes.length).fill(-1),length=new Int32Array(nodes.length);
 const seedIndex=nodes.indexOf(seed),seedArea=area(seed);dp[seedIndex]=5;length[seedIndex]=1;
 for(let i=seedIndex+1;i<nodes.length;i++){
  const n=nodes[i];if(n.t<=seed.t)continue;
  // Identity anchor: reject tiny distant candidates when a full skier-sized track was established.
  if(area(n)<seedArea*.15)continue;
  for(let j=i-1;j>=seedIndex;j--){const p=nodes[j],gap=n.t-p.t;if(gap>maxGap)break;if(gap<=0||!Number.isFinite(dp[j]))continue;
   const link=linkCost(p,n,gap);if(!Number.isFinite(link))continue;
   // Reject implausible changes in motion direction. Allows turns, but penalizes a
   // sudden switch to a different distant person or static background candidate.
   let accelerationPenalty=0;const before=prev[j];
   if(before>=0){const q=nodes[before],dt=p.t-q.t;const [qx,qy]=center(q),[px,py]=center(p),[nx,ny]=center(n);
     const vx=(px-qx)/dt,vy=(py-qy)/dt,ux=(nx-px)/gap,uy=(ny-py)/gap;
     accelerationPenalty=Math.min(6,Math.hypot(ux-vx,uy-vy)*.09);
   }
   const score=dp[j]+3.0+n.score*8.0+link-accelerationPenalty;
   if(score>dp[i]){dp[i]=score;prev[i]=j;length[i]=length[j]+1;}}
 }
 // Prefer long tracks reaching the end; avoid rewarding static tiny-object detours.
 let bestIndex=seedIndex,best=-Infinity;
 for(let i=seedIndex;i<nodes.length;i++){if(!Number.isFinite(dp[i]))continue;const n=nodes[i],rank=dp[i]+length[i]*.25+(n.t-seed.t)*.2;if(rank>best){best=rank;bestIndex=i}}
 const selected=new Map();for(let i=bestIndex;i>=0;i=prev[i]){const n=nodes[i];selected.set(n.t,n);if(prev[i]<0)break}
 const track=frames.map((f,t)=>({time:f.time,status:selected.has(t)?'OBSERVED':'MISSING',box:selected.get(t)||null,source:selected.get(t)?.models?.join('+')||''}));
 const keys=[...selected.keys()].sort((a,b)=>a-b);
 for(let k=1;k<keys.length;k++){const left=keys[k-1],right=keys[k],gap=right-left;if(gap<=1||gap>maxGap)continue;const a=track[left].box,b=track[right].box;
  for(let t=left+1;t<right;t++){const u=(t-left)/gap,box={};for(const key of ['x','y','w','h'])box[key]=a[key]+(b[key]-a[key])*u;box.score=0;track[t]={time:frames[t].time,status:'INTERPOLATED',box,source:'bidirectional'};}}
 const summary={observed:track.filter(x=>x.status==='OBSERVED').length,interpolated:track.filter(x=>x.status==='INTERPOLATED').length,missing:track.filter(x=>x.status==='MISSING').length,candidateCount:nodes.length,firstObserved:keys[0]??null,lastObserved:keys.at(-1)??null};return {track,summary};
}
