// V6.6.8: temporally linked gate landmarks and conservative course-progress diagnostics.
// This module NEVER overwrites an OBSERVED or RECOVERED skier box.
const center=b=>[b.x+b.w/2,b.y+b.h/2];
function regions(image){const {width:w,height:h,data:d}=image,mask=new Uint8Array(w*h),seen=new Uint8Array(w*h),out=[];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,k=i*4,r=d[k],g=d[k+1],b=d[k+2];mask[i]=(r>90&&r>g*1.5&&r>b*1.25&&r-g>30)?1:(b>65&&b>r*1.25&&b>g*1.15&&b-r>20)?2:0}
 const queue=new Int32Array(w*h);
 for(let i=0;i<mask.length;i++){if(!mask[i]||seen[i])continue;let head=0,tail=1,area=0,x0=w,y0=h,x1=0,y1=0;queue[0]=i;seen[i]=1;const color=mask[i];
  while(head<tail){const j=queue[head++],x=j%w,y=(j/w)|0;area++;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);for(const n of [j-1,j+1,j-w,j+w]){if(n<0||n>=mask.length||seen[n]||mask[n]!==color)continue;const nx=n%w,ny=(n/w)|0;if(Math.abs(nx-x)+Math.abs(ny-y)!==1)continue;seen[n]=1;queue[tail++]=n}}
  const bw=x1-x0+1,bh=y1-y0+1;if(area>=18&&area<=5000&&bw>=5&&bh>=5&&bw<=120&&bh<=110)out.push({color:color===1?'RED':'BLUE',x:x0,y:y0,w:bw,h:bh,cx:(x0+x1)/2,cy:(y0+y1)/2,area});
 }
 return out;
}
function dist(a,b){return Math.hypot(a.cx-b.cx,a.cy-b.cy)}
export function gateSequence(frames,track,{startFrame=42}={}){
 const landmarks=[],perFrame=[],events=[],passed=new Set();let nextId=1,activeId=null;
 for(let i=0;i<frames.length;i++){
  const detections=frames[i].image?regions(frames[i].image):[],used=new Set(),visible=[];
  for(const g of detections){let best=null,bd=Infinity;for(const l of landmarks){if(l.color!==g.color||used.has(l.id)||i-l.last>5)continue;const dd=dist(l,g);if(dd<Math.min(55,12+6*(i-l.last))&&dd<bd){best=l;bd=dd}}
   if(!best){best={id:nextId++,color:g.color,last:i,history:[],passed:false};landmarks.push(best)}
   best.last=i;best.cx=g.cx;best.cy=g.cy;best.w=g.w;best.h=g.h;best.history.push({frame:i,x:g.cx,y:g.cy});used.add(best.id);visible.push({...g,id:best.id});
  }
  const t=track[i],box=t?.box;
  if(box&&['OBSERVED','RECOVERED'].includes(t.status)){
   const [sx,sy]=center(box);let nearest=null,dd=Infinity;
   for(const g of visible){if(passed.has(g.id))continue;const d=Math.hypot(sx-g.cx,sy-g.cy);if(d<dd){dd=d;nearest=g}}
   if(nearest&&dd<85){activeId=nearest.id;
    // A crossing is tentative until skier moves away from the same landmark in
    // two subsequent reliable frames. Do not mark as passed from overlap alone.
    const last=events.at(-1);if(!last||last.gateId!==nearest.id)events.push({gateId:nearest.id,frame:i,time:frames[i].time,status:'APPROACHING',distance:dd});
   }
   for(const ev of events){if(ev.status!=='APPROACHING'||i-ev.frame<2||i-ev.frame>12)continue;const g=visible.find(x=>x.id===ev.gateId);if(!g)continue;const d=Math.hypot(sx-g.cx,sy-g.cy);if(d>90){ev.status='PASSED_TENTATIVE';ev.exitFrame=i;passed.add(ev.gateId);if(activeId===ev.gateId)activeId=null}}
  }
  perFrame.push({visible,activeId,passed:[...passed]});
 }
 const revised=track.map((t,i)=>({...t,box:t.box?{...t.box}:null}));let gateWarnings=0;
 for(let i=startFrame;i<revised.length;i++){
  const t=revised[i];if(!t?.box||['OBSERVED','RECOVERED'].includes(t.status))continue;
  const f=perFrame[i],[sx,sy]=center(t.box);const close=f.visible.filter(g=>Math.hypot(sx-g.cx,sy-g.cy)<Math.max(35,t.box.w*.9));
  const already=close.filter(g=>f.passed.includes(g.id));
  if(already.length){revised[i]={...t,status:'GATE_SEQUENCE_WARNING',source:'passed-gate-overlap (position unchanged)',gateIds:already.map(g=>g.id)};gateWarnings++}
 }
 return {track:revised,gateFrames:perFrame,gateEvents:events,summary:{gateLandmarks:landmarks.length,gateEvents:events.length,gateWarnings,passedTentative:events.filter(e=>e.status==='PASSED_TENTATIVE').length}};
}
