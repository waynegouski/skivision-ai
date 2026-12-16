// Global full-video tracking by candidate fusion + offline dynamic programming.
// Does not hallucinate detections. Interpolated boxes are labeled separately.
const center=b=>[b.x+b.w/2,b.y+b.h/2];
const area=b=>Math.max(1,b.w*b.h);
export function iou(a,b){const x0=Math.max(a.x,b.x),y0=Math.max(a.y,b.y),x1=Math.min(a.x+a.w,b.x+b.w),y1=Math.min(a.y+a.h,b.y+b.h);const inter=Math.max(0,x1-x0)*Math.max(0,y1-y0);return inter/(area(a)+area(b)-inter||1)}
export function fuseCandidates(a,b){const all=[...a.map(x=>({...x,model:'lite0'})),...b.map(x=>({...x,model:'lite2'}))].sort((x,y)=>y.score-x.score),result=[];
 for(const box of all){const existing=result.find(r=>iou(r,box)>.45);if(existing){existing.models.add(box.model);if(box.score>existing.score){Object.assign(existing,{x:box.x,y:box.y,w:box.w,h:box.h,score:box.score})}}else result.push({...box,models:new Set([box.model])});}
 return result.slice(0,15).map((x,i)=>({...x,id:i,models:[...x.models]}));}
function transition(a,b,dt,width,height){const [ax,ay]=center(a),[bx,by]=center(b);const dist=Math.hypot(ax-bx,ay-by);const diagonal=Math.hypot(width,height);const ratio=Math.abs(Math.log(area(a)/area(b)));const overlap=iou(a,b);const normalized=dist/diagonal;
 // Penalty is scaled with temporal gap, allowing turns and camera panning.
 return -Math.min(8,normalized*13/Math.sqrt(Math.max(1,dt)))-Math.min(3,ratio*1.3)+overlap*.6;}
export function globalTrack(frames,{width=640,height=360,maxGap=6}={}){
 const nodes=[];for(let t=0;t<frames.length;t++)for(const c of frames[t].candidates)nodes.push({...c,t,time:frames[t].time});
 if(!nodes.length)return {track:frames.map(f=>({time:f.time,status:'MISSING',box:null})),summary:{observed:0,interpolated:0,missing:frames.length}};
 // Offline DP over all frames; favors long smooth tracks rather than highest first-frame confidence.
 const dp=new Float64Array(nodes.length),prev=new Int32Array(nodes.length).fill(-1),length=new Int32Array(nodes.length);
 let bestIndex=0,bestScore=-Infinity;
 for(let i=0;i<nodes.length;i++){
  const n=nodes[i];let best=(n.score*2.5)+.7,bestPrev=-1,bestLength=1;
  for(let j=i-1;j>=0;j--){const p=nodes[j],gap=n.t-p.t;if(gap>maxGap)break;if(gap<=0)continue;
   const [px,py]=center(p),[nx,ny]=center(n);const distance=Math.hypot(px-nx,py-ny);const scale=Math.max(area(p),area(n))/Math.min(area(p),area(n));
   if(distance>Math.max(55,Math.max(p.h,n.h)*2.3)*Math.sqrt(gap)||scale>8)continue;
   const link=transition(p,n,gap,width,height)-Math.max(0,gap-1)*.45;
   const score=dp[j]+2.2+n.score*1.8+link;
   if(score>best){best=score;bestPrev=j;bestLength=length[j]+1;}}
  dp[i]=best;prev[i]=bestPrev;length[i]=bestLength;
  // Whole-video selection rewards duration and number of observations.
  const rank=best+bestLength*.25;if(rank>bestScore){bestScore=rank;bestIndex=i;}
 }
 const selected=new Map();for(let i=bestIndex;i>=0;i=prev[i]){const n=nodes[i];selected.set(n.t,n);if(prev[i]<0)break;}
 const track=frames.map((f,t)=>({time:f.time,status:selected.has(t)?'OBSERVED':'MISSING',box:selected.get(t)||null,source:selected.get(t)?.models.join('+')||''}));
 // Bidirectional gap interpolation ONLY between confirmed observations, at most maxGap-1 missing frames.
 const keys=[...selected.keys()].sort((a,b)=>a-b);
 for(let k=1;k<keys.length;k++){const left=keys[k-1],right=keys[k],gap=right-left;if(gap<=1||gap>maxGap)continue;const a=track[left].box,b=track[right].box;
  for(let t=left+1;t<right;t++){const u=(t-left)/gap;const box={};for(const key of ['x','y','w','h'])box[key]=a[key]+(b[key]-a[key])*u;box.score=0;track[t]={time:frames[t].time,status:'INTERPOLATED',box,source:'bidirectional'};}}
 const summary={observed:track.filter(x=>x.status==='OBSERVED').length,interpolated:track.filter(x=>x.status==='INTERPOLATED').length,missing:track.filter(x=>x.status==='MISSING').length,firstObserved:keys[0]??null,lastObserved:keys[keys.length-1]??null,candidateCount:nodes.length};
 return {track,summary};
}
