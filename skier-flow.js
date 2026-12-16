// V6.6.6: object-focused flow validation. Existing V6.6.5 LK supplies candidate motion;
// appearance matching and motion priors decide whether it is trustworthy.
import {flowBox} from './flow-tracker.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const center=b=>[b.x+b.w/2,b.y+b.h/2];
function patchError(a,b,box,dx,dy){const w=a.width,h=a.height,da=a.data,db=b.data;
 let sum=0,n=0;const x0=Math.max(4,Math.floor(box.x+box.w*.12)),x1=Math.min(w-5,Math.ceil(box.x+box.w*.88));
 const y0=Math.max(4,Math.floor(box.y+box.h*.08)),y1=Math.min(h-5,Math.ceil(box.y+box.h*.76));
 for(let y=y0;y<y1;y+=3)for(let x=x0;x<x1;x+=3){let xx=Math.round(x+dx),yy=Math.round(y+dy);if(xx<0||yy<0||xx>=w||yy>=h)continue;
  const i=(y*w+x)*4,j=(yy*w+xx)*4;
  // Ignore near-white snow and low-chroma pixels. These are not stable skier features.
  const chroma=Math.max(da[i],da[i+1],da[i+2])-Math.min(da[i],da[i+1],da[i+2]);
  if(chroma<28||da[i]+da[i+1]+da[i+2]>690)continue;
  sum+=Math.abs(da[i]-db[j])+Math.abs(da[i+1]-db[j+1])+Math.abs(da[i+2]-db[j+2]);n++;
 }
 return n>=4?{error:sum/(3*n),points:n}:null;
}
function appearanceMotion(a,b,box,pred){const [cx,cy]=center(box);let best=null;
 // Search near motion prediction rather than around the static gate. ±20 px accommodates turns.
 for(let dy=Math.round(pred[1])-20;dy<=Math.round(pred[1])+20;dy+=2)for(let dx=Math.round(pred[0])-20;dx<=Math.round(pred[0])+20;dx+=2){
  if(Math.hypot(dx,dy)>85)continue;const p=patchError(a,b,box,dx,dy);if(!p)continue;
  const cost=p.error+.18*Math.hypot(dx-pred[0],dy-pred[1]);if(!best||cost<best.cost)best={dx,dy,cost,error:p.error,points:p.points};
 }
 return best;
}
export function focusedTrack(frames,result,{startFrame=42}={}){
 const track=result.track.map(t=>({...t,box:t.box?{...t.box}:null}));let focused=0,rejected=0;
 for(let i=startFrame;i<track.length;i++){
  if(['OBSERVED','RECOVERED'].includes(track[i].status))continue;
  const prev=track[i-1];if(!prev?.box||!frames[i-1]?.image||!frames[i]?.image)continue;
  let prior=[0,0];const priorIndex=track.slice(0,i-1).map((t,j)=>t.box?j:-1).filter(j=>j>=0).pop();
  if(priorIndex!==undefined){const earlier=track[priorIndex].box;const c=center(prev.box),p=center(earlier),gap=i-1-priorIndex;prior=[clamp((c[0]-p[0])/Math.max(1,gap),-55,55),clamp((c[1]-p[1])/Math.max(1,gap),-35,35)];}
  const a=frames[i-1].image,b=frames[i].image;
  const lk=flowBox(a,b,prev.box,{minPoints:4,maxStep:85});
  const match=appearanceMotion(a,b,prev.box,prior);
  if(!match){rejected++;continue;}
  const delta=Math.hypot(match.dx-prior[0],match.dy-prior[1]);
  const flowAgrees=lk&&Math.hypot(match.dx-lk.dx,match.dy-lk.dy)<12;
  // Require actual colored-texture agreement and coherent motion. A static gate typically
  // yields zero flow despite a large predicted skier movement.
  if(match.error>48||delta>27||(lk&&!flowAgrees&&Math.hypot(...prior)<7)){rejected++;continue;}
  const box={...prev.box,x:prev.box.x+match.dx,y:prev.box.y+match.dy};
  const future=track.slice(i+1,Math.min(track.length,i+5)).find(t=>['OBSERVED','RECOVERED'].includes(t.status));
  if(future){const c=center(box),f=center(future.box);if(Math.hypot(c[0]-f[0],c[1]-f[1])>110){rejected++;continue;}}
  track[i]={time:frames[i].time,status:'FOCUSED_TRACKED',box,source:'color-template+velocity'+(flowAgrees?'+LK':''),templateError:match.error,flowPoints:lk?.points||0};focused++;
 }
 return {track,summary:{...result.summary,focusedTracked:focused,focusedRejected:rejected,flowTracked:track.filter(t=>t.status==='FLOW_TRACKED').length,interpolated:track.filter(t=>t.status==='INTERPOLATED').length,missing:track.filter(t=>t.status==='MISSING').length}};
}
