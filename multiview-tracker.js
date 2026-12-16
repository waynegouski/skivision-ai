// V6.6.18 experimental multi-view candidate tracker. Independent from V6.6.16 baseline.
// Anchor requires temporal support, not just the single largest detection.
const center=b=>[b.x+b.w/2,b.y+b.h/2];
const area=b=>Math.max(1,b.w*b.h);
function appearance(frame,b){const im=frame?.image;if(!im||!b)return null;const {width:w,height:h,data:d}=im;
 let rgb=[0,0,0],texture=0,n=0,flag=0;
 for(let y=Math.max(1,Math.floor(b.y+b.h*.18));y<Math.min(h-1,Math.ceil(b.y+b.h*.8));y+=3)
 for(let x=Math.max(1,Math.floor(b.x+b.w*.2));x<Math.min(w-1,Math.ceil(b.x+b.w*.8));x+=3){const k=(y*w+x)*4,r=d[k],g=d[k+1],bl=d[k+2];
  const isFlag=(r>110&&r>g*1.5&&r>bl*1.3)||(bl>85&&bl>r*1.35&&bl>g*1.2);
  if(isFlag){flag++;continue}if(r+g+bl>690)continue;rgb[0]+=r;rgb[1]+=g;rgb[2]+=bl;texture+=Math.max(r,g,bl)-Math.min(r,g,bl);n++}
 return n>=4?{rgb:rgb.map(v=>v/n),texture:texture/n,gateRatio:flag/(n+flag||1)}:null}
function appScore(a,b){if(!a||!b)return 0;return Math.max(0,1-Math.hypot(...a.rgb.map((v,i)=>v-b.rgb[i]))/180)}
function plausible(a,b,gap){const [ax,ay]=center(a),[bx,by]=center(b),d=Math.hypot(ax-bx,ay-by),scale=Math.max(area(a),area(b))/Math.min(area(a),area(b));return d<60+gap*23&&scale<Math.pow(2.6,gap)}
export function multiViewTrack(frames,{minScore=.12,anchorWindow=3}={}){
 const candidates=frames.map(f=>(f.candidates||[]).filter(c=>c.score>=minScore&&c.w>=7&&c.h>=10).map(c=>({...c,appearance:appearance(f,c)})).filter(c=>c.appearance&&c.appearance.gateRatio<.24));
 const track=frames.map(f=>({time:f.time,status:'MISSING',box:null,source:'multiview-no-reliable-candidate'}));
 let anchor=null;
 for(let i=0;i<frames.length;i++)for(const c of candidates[i]){
  let support=0,motion=0;
  for(const dir of [-1,1])for(let step=1;step<=anchorWindow;step++){
   const j=i+dir*step;if(j<0||j>=frames.length)break;
   const matches=candidates[j].filter(d=>plausible(c,d,step)&&appScore(c.appearance,d.appearance)>.72);
   if(matches.length){support++;const [x,y]=center(c),[xx,yy]=center(matches[0]);motion=Math.max(motion,Math.hypot(x-xx,y-yy)/step);break}
  }
  // Static gates can have strong detections but should not be preferred as anchor.
  if(support<2||motion<1.3)continue;
  const rank=support*3+c.score*2+Math.log1p(area(c))*.25+Math.min(motion,16)*.14-c.appearance.gateRatio*5;
  if(!anchor||rank>anchor.rank)anchor={index:i,box:c,rank,support,motion};
 }
 if(!anchor)return {track,anchor:null,summary:{observed:0,missing:frames.length,reason:'NO_TEMPORALLY_SUPPORTED_ANCHOR'}};
 track[anchor.index]={time:frames[anchor.index].time,status:'MV_ANCHOR',box:anchor.box,source:'temporally-supported-anchor'};
 for(const dir of [1,-1]){let last=anchor.box,lastI=anchor.index,velocity=[0,0],misses=0;
  for(let i=anchor.index+dir;i>=0&&i<frames.length;i+=dir){let best=null,bestCost=Infinity;
   for(const c of candidates[i]){const gap=Math.abs(i-lastI);if(!plausible(last,c,gap))continue;
    const [px,py]=center(last),[cx,cy]=center(c),pred=[px+velocity[0]*gap,py+velocity[1]*gap],dist=Math.hypot(cx-pred[0],cy-pred[1]);
    const similarity=appScore(last.appearance,c.appearance),scale=Math.max(area(c),area(last))/Math.min(area(c),area(last));
    if(similarity<.64||dist>55+gap*20)continue;
    const cost=dist*.065+(1-similarity)*8+Math.log(scale)*2-c.score*2;
    if(cost<bestCost){bestCost=cost;best=c}}
   if(best&&bestCost<13){const [ax,ay]=center(last),[bx,by]=center(best),gap=Math.abs(i-lastI);velocity=[(bx-ax)/gap,(by-ay)/gap];last=best;lastI=i;misses=0;
    track[i]={time:frames[i].time,status:'MV_CANDIDATE',box:best,source:'appearance+motion-candidate',cost:bestCost}}
   else{misses++;track[i]={time:frames[i].time,status:'MV_UNVERIFIED',box:null,source:'insufficient-identity-evidence'};if(misses>5)break}
  }}
 return {track,anchor:{frame:anchor.index+1,score:anchor.box.score,support:anchor.support,motion:anchor.motion,x:anchor.box.x,y:anchor.box.y},summary:{observed:track.filter(t=>t.box).length,missing:track.filter(t=>!t.box).length}};
}
