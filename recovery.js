// V6.6.4: evidence-gated local recovery after global tracking.
// OBSERVED frames remain untouched; recovered low-confidence candidates are explicitly labeled.
const ctr=b=>[b.x+b.w/2,b.y+b.h/2];
const distance=(a,b)=>Math.hypot(ctr(a)[0]-ctr(b)[0],ctr(a)[1]-ctr(b)[1]);
const sizeRatio=(a,b)=>Math.max(a.w*a.h,b.w*b.h)/Math.max(1,Math.min(a.w*a.h,b.w*b.h));
function nearestObserved(track,i,dir){for(let j=i+dir;j>=0&&j<track.length;j+=dir)if(['OBSERVED','RECOVERED'].includes(track[j].status))return j;return -1}
function candidate(frames,track,i,{low=.15,maxDist=75}={}){
 const left=nearestObserved(track,i,-1),right=nearestObserved(track,i,1);
 if(left<0)return null;
 const a=track[left].box,b=right>=0?track[right].box:null;
 const u=b?(i-left)/(right-left):1;
 const expected=b?{x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,w:a.w+(b.w-a.w)*u,h:a.h+(b.h-a.h)*u}:a;
 const options=(frames[i].candidates||[]).filter(c=>c.score>=low&&c.w>=12&&c.h>=12&&sizeRatio(c,a)<4.5&&(!b||sizeRatio(c,b)<4.5));
 let best=null,bestValue=-Infinity;
 for(const c of options){const d=distance(c,expected),dl=distance(c,a);if(d>maxDist||dl>maxDist*Math.sqrt(i-left))continue;
  // Local continuity and box size are more important than confidence alone.
  const v=c.score*5-d*.065-Math.abs(Math.log((c.w*c.h)/(expected.w*expected.h)))*.8;
  if(v>bestValue){best=c;bestValue=v;}}
 return best;
}
function interpolate(track,frames,left,right){if(right-left<=1)return;const a=track[left].box,b=track[right].box;
 const prev=nearestObserved(track,left,-1),next=nearestObserved(track,right,1);
 const tangent=(key,first)=>{if(first&&prev>=0)return (a[key]-track[prev].box[key])/(left-prev);if(!first&&next>=0)return (track[next].box[key]-b[key])/(next-right);return (b[key]-a[key])/(right-left)};
 for(let i=left+1;i<right;i++){if(track[i].status!=='INTERPOLATED'&&track[i].status!=='MISSING')continue;
  const u=(i-left)/(right-left),h00=2*u**3-3*u*u+1,h10=u**3-2*u*u+u,h01=-2*u**3+3*u*u,h11=u**3-u*u;
  const box={score:0};for(const k of ['x','y','w','h']){const m0=tangent(k,true),m1=tangent(k,false),g=right-left;
   const value=h00*a[k]+h10*g*m0+h01*b[k]+h11*g*m1;
   box[k]=k==='w'||k==='h'?Math.max(2,value):value;}
  track[i]={time:frames[i].time,status:'INTERPOLATED',box,source:'turn-aware-cubic (not detection)'};
 }
}
export function recoverTrack(frames,base,{startFrame=42}={}){
 const track=base.track.map(t=>({...t,box:t.box?{...t.box}:null}));
 // First attempt recovery only within gaps bracketed by reliable observations.
 for(let i=Math.max(0,startFrame);i<track.length;i++){
  if(track[i].status==='OBSERVED')continue;
  const right=nearestObserved(track,i,1),left=nearestObserved(track,i,-1);
  if(left<0||right<0||right-left>9)continue;
  const c=candidate(frames,track,i,{low:.15,maxDist:75});
  if(c&&c.score>=.20){track[i]={time:frames[i].time,status:'RECOVERED',box:{...c},source:'candidate-validated'};}
 }
 // Then attempt cautious tail recovery: only one step from a reliable observed/recovered box.
 for(let i=Math.max(0,startFrame);i<track.length;i++){
  if(track[i].status!=='MISSING')continue;
  const left=nearestObserved(track,i,-1);if(left<0||i-left!==1)continue;
  const c=candidate(frames,track,i,{low:.15,maxDist:65});
  if(c&&sizeRatio(c,track[left].box)<4.0){track[i]={time:frames[i].time,status:'RECOVERED',box:{...c},source:'tail-local-candidate'};}
 }
 const anchors=track.map((t,i)=>['OBSERVED','RECOVERED'].includes(t.status)?i:-1).filter(i=>i>=0);
 for(let k=1;k<anchors.length;k++)if(anchors[k]-anchors[k-1]<=9 && anchors[k]>startFrame)interpolate(track,frames,anchors[k-1],anchors[k]);
 const summary={...base.summary,observed:track.filter(t=>t.status==='OBSERVED').length,recovered:track.filter(t=>t.status==='RECOVERED').length,interpolated:track.filter(t=>t.status==='INTERPOLATED').length,missing:track.filter(t=>t.status==='MISSING').length};
 return {track,summary};
}
