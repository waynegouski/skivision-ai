// SkiVision V6.6.18 experimental multi-view hypothesis.
// Drop-in replacement for V6.6.17 multiview-tracker.js.
// Does not modify the V6.6.16 baseline or assert that any detection is the correct skier.
const cx=b=>b.x+b.w/2,cy=b=>b.y+b.h/2;
function signature(frame,b){const im=frame?.image;if(!im?.data||!b)return null;const W=im.width,H=im.height,d=im.data;let sums=[0,0,0],n=0,flag=0;
 const x0=Math.max(0,Math.floor(b.x+b.w*.2)),x1=Math.min(W,Math.ceil(b.x+b.w*.8));
 const y0=Math.max(0,Math.floor(b.y+b.h*.18)),y1=Math.min(H,Math.ceil(b.y+b.h*.82));
 for(let y=y0;y<y1;y+=2)for(let x=x0;x<x1;x+=2){const k=(y*W+x)*4,r=d[k],g=d[k+1],bl=d[k+2];const red=r>110&&r>g*1.5&&r>bl*1.3;const blue=bl>90&&bl>r*1.4&&bl>g*1.2;if(red||blue)flag++;if(r+g+bl>690)continue;sums[0]+=r;sums[1]+=g;sums[2]+=bl;n++}
 return n>=3?{rgb:sums.map(v=>v/n),flagRatio:flag/(flag+n),n}:null;
}
function appDistance(a,b){if(!a||!b)return .5;return Math.min(1,Math.hypot(...a.rgb.map((v,i)=>v-b.rgb[i]))/210)}
function overlap(a,b){const x=Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)),y=Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));return x*y/Math.max(1,a.w*a.h+b.w*b.h-x*y)}
function buildCandidates(frames,minScore){return frames.map((f,i)=>(f.candidates||[]).filter(b=>Number.isFinite(b.x)&&Number.isFinite(b.y)&&b.score>=minScore&&b.w>=7&&b.h>=9).map(b=>({...b,appearance:signature(f,b),frame:i})));}
function staticPenalty(candidates,i,b){let near=0,total=0;for(let j=Math.max(0,i-5);j<=Math.min(candidates.length-1,i+5);j++){if(j===i)continue;total++;if(candidates[j].some(c=>Math.hypot(cx(c)-cx(b),cy(c)-cy(b))<Math.max(4,Math.min(b.w,b.h)*.4)))near++}return total?near/total:0}
function selectAnchor(candidates){let best=null;for(let i=0;i<candidates.length;i++)for(const b of candidates[i]){if(!b.appearance||b.appearance.flagRatio>.45)continue;const persistence=staticPenalty(candidates,i,b);const area=Math.sqrt(b.w*b.h);const rank=b.score*2+Math.min(60,area)*.065-persistence*.9; if(!best||rank>best.rank)best={i,b,rank}}return best}
function follow(candidates,frames,anchor,dir,track){let last=anchor.b,prev=null,lastI=anchor.i,miss=0;
 for(let i=anchor.i+dir;i>=0&&i<frames.length;i+=dir){const dt=Math.abs(i-lastI);let best=null,bestCost=Infinity;
  for(const b of candidates[i]){if(b.appearance?.flagRatio>.45)continue;const vel=prev?[(cx(last)-cx(prev))/Math.max(1,Math.abs(lastI-prev.frame)),(cy(last)-cy(prev))/Math.max(1,Math.abs(lastI-prev.frame))]:[0,0];
   const px=cx(last)+vel[0]*dt*dir,py=cy(last)+vel[1]*dt*dir,dist=Math.hypot(cx(b)-px,cy(b)-py);const maxMove=35+dt*18+Math.max(b.w,b.h)*.7;
   if(dist>maxMove)continue;const scale=Math.abs(Math.log(Math.max(1,b.w*b.h)/Math.max(1,last.w*last.h)));if(scale>Math.log(2.5)*dt)continue;
   const cost=dist/Math.max(20,maxMove)*5+scale*2.2+appDistance(last.appearance,b.appearance)*3+staticPenalty(candidates,i,b)*2-b.score*2-overlap(last,b);
   if(cost<bestCost){bestCost=cost;best=b}}
  if(best&&bestCost<7.5){track[i]={time:frames[i].time,status:'MV_CANDIDATE',box:best,source:'appearance-motion-candidate',cost:bestCost};prev=last;last=best;lastI=i;miss=0}
  else{track[i]={time:frames[i].time,status:'MV_UNVERIFIED',box:null,source:'no-reliable-match'};miss++;if(miss>8){prev=null;}}
 }}
export function multiViewTrack(frames,{minScore=.12}={}){const track=frames.map(f=>({time:f.time,status:'MV_UNVERIFIED',box:null,source:'no-reliable-match'}));const candidates=buildCandidates(frames,minScore),anchor=selectAnchor(candidates);
 if(!anchor)return {track,anchor:null,summary:{observed:0,missing:frames.length}};
 track[anchor.i]={time:frames[anchor.i].time,status:'MV_ANCHOR',box:anchor.b,source:'automatic-anchor-hypothesis'};
 follow(candidates,frames,anchor,1,track);follow(candidates,frames,anchor,-1,track);
 return {track,anchor:{frame:anchor.i+1,score:anchor.b.score,x:anchor.b.x,y:anchor.b.y},summary:{observed:track.filter(t=>t.box).length,missing:track.filter(t=>!t.box).length}};
}
