// V6.6.17 experimental multi-view identity hypothesis, separate from V6.6.16 baseline.
// Selects a clear anchor near the largest plausible person and propagates both directions.
// No track is labeled verified without image-level review.
const center=b=>[b.x+b.w/2,b.y+b.h/2];
function appearance(frame,b){const d=frame?.image?.data,w=frame?.image?.width||640,h=frame?.image?.height||360;if(!d||!b)return null;
 let sum=[0,0,0],n=0,texture=0,gate=0;
 for(let y=Math.max(1,Math.floor(b.y+b.h*.18));y<Math.min(h-1,Math.ceil(b.y+b.h*.78));y+=3)
 for(let x=Math.max(1,Math.floor(b.x+b.w*.2));x<Math.min(w-1,Math.ceil(b.x+b.w*.8));x+=3){let k=(y*w+x)*4,r=d[k],g=d[k+1],bl=d[k+2],hi=Math.max(r,g,bl),lo=Math.min(r,g,bl);
  const flag=(r>110&&r>g*1.5&&r>bl*1.3)||(bl>85&&bl>r*1.35&&bl>g*1.2);gate+=flag?1:0;
  if(flag||r+g+bl>690)continue;sum[0]+=r;sum[1]+=g;sum[2]+=bl;texture+=hi-lo;n++}
 return n>=4?{rgb:sum.map(v=>v/n),texture:texture/n,gateRatio:gate/(n+gate||1),points:n}:null}
function similarity(a,b){if(!a||!b)return 0;const diff=Math.hypot(...a.rgb.map((v,i)=>v-b.rgb[i]));return Math.max(0,1-diff/190)}
export function multiViewTrack(frames,{minScore=.12}={}){
 const candidates=frames.map(f=>(f.candidates||[]).filter(c=>c.score>=minScore&&c.w>=7&&c.h>=10).map(c=>({...c,appearance:appearance(f,c)})));
 let anchor=null;
 for(let i=0;i<frames.length;i++)for(const c of candidates[i]){const a=c.appearance;if(!a||a.gateRatio>.24)continue;
  const area=c.w*c.h,centrality=1-Math.min(1,Math.abs(c.x+c.w/2-320)/320),rank=c.score*2+Math.log1p(area)*.48+centrality*.4+a.texture*.004;
  if(!anchor||rank>anchor.rank)anchor={index:i,box:c,rank}}
 const track=frames.map(f=>({time:f.time,status:'MISSING',box:null,source:'multiview-no-match'}));
 if(!anchor)return {track,anchor:null,summary:{observed:0,missing:frames.length}};
 track[anchor.index]={time:frames[anchor.index].time,status:'MV_ANCHOR',box:anchor.box,source:'largest-clear-person-hypothesis'};
 for(const dir of [1,-1]){let last=anchor.box,lastI=anchor.index,velocity=[0,0],misses=0;
  for(let i=anchor.index+dir;i>=0&&i<frames.length;i+=dir){let best=null,bestCost=Infinity;
   for(const c of candidates[i]){if(c.appearance?.gateRatio>.32)continue;const gap=Math.abs(i-lastI),[px,py]=center(last),[cx,cy]=center(c);
    const predicted=[px+velocity[0]*gap,py+velocity[1]*gap],dist=Math.hypot(cx-predicted[0],cy-predicted[1]);
    const maxDist=60+gap*23;if(dist>maxDist)continue;
    const ratio=Math.max(c.w*c.h,last.w*last.h)/Math.max(1,Math.min(c.w*c.h,last.w*last.h));if(ratio>Math.pow(2.5,gap))continue;
    const app=similarity(last.appearance,c.appearance),cost=dist*.055+Math.log(ratio)*2+(1-app)*7-c.score*3;
    if(cost<bestCost){bestCost=cost;best=c}}
   if(best&&bestCost<13){const [ax,ay]=center(last),[bx,by]=center(best);velocity=[(bx-ax)/Math.abs(i-lastI),(by-ay)/Math.abs(i-lastI)];last=best;lastI=i;misses=0;
    track[i]={time:frames[i].time,status:'MV_CANDIDATE',box:best,source:'bidirectional-appearance-motion',cost:bestCost}}
   else{misses++;if(misses>5)break;track[i]={time:frames[i].time,status:'MV_UNVERIFIED',box:null,source:'no-reliable-identity'}}
  }}
 return {track,anchor:{frame:anchor.index+1,score:anchor.box.score,x:anchor.box.x,y:anchor.box.y},summary:{observed:track.filter(t=>t.box).length,missing:track.filter(t=>!t.box).length}};
}
