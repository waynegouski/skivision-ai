// Four controlled detector-weight experiments from identical cached Lite0/Lite2 observations.
const iou=(a,b)=>{const x=Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)),y=Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));const a1=a.w*a.h,b1=b.w*b.h;return x*y/Math.max(1,a1+b1-x*y)};
export function weightedFuse(a,b,lite2Weight=.75){
 const w2=Math.max(0,Math.min(1,lite2Weight)),w0=1-w2,used=new Set(),result=[];
 for(const p of b){let best=-1,overlap=.45;for(let i=0;i<a.length;i++){if(used.has(i))continue;const v=iou(a[i],p);if(v>overlap){overlap=v;best=i}}
  if(best>=0){used.add(best);const q=a[best],score=w2*p.score+w0*q.score;
   // Use the dominant detector's geometry, not an average of mismatched boxes.
   result.push({...p,score,rawLite0:q.score,rawLite2:p.score,models:['lite0','lite2'],agreement:overlap});}
  else result.push({...p,score:p.score*w2,rawLite0:null,rawLite2:p.score,models:['lite2'],agreement:0});
 }
 for(let i=0;i<a.length;i++)if(!used.has(i))result.push({...a[i],score:a[i].score*w0,rawLite0:a[i].score,rawLite2:null,models:['lite0'],agreement:0});
 return result.sort((x,y)=>y.score-x.score).slice(0,20).map((x,id)=>({...x,id}));
}
