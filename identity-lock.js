// V6.7.7 conservative identity-lock post-filter.
// Rejects implausible track switches. Does not fabricate detections or claim visual identity.
const ctr=b=>[b.x+b.w/2,b.y+b.h/2];
const area=b=>Math.max(1,b.w*b.h);
export function identityLock(frames,track,{maxJump=38,verticalJump=34,minCandidateScore=.16,confirmFrames=2}={}){
 const result=track.map(t=>({...t,box:t.box?{...t.box}:null}));
 let last=null,velocity=[0,0],pending=null,accepted=0,rejected=0,recovered=0;
 for(let i=0;i<result.length;i++){
  const t=result[i],b=t.box,dt=last?i-last.i:1;
  if(!b||t.status==='MISSING')continue;
  if(t.status==='INTERPOLATED')continue; // Prediction is not a confirmed identity.
  if(!last){last={i,box:b};accepted++;continue}
  const [px,py]=ctr(last.box),[x,y]=ctr(b),dx=x-px,dy=y-py;
  const maxDist=maxJump*Math.sqrt(Math.max(1,dt));
  const scale=area(b)/area(last.box);
  const unexpectedVertical=Math.abs(dy)>verticalJump*Math.sqrt(Math.max(1,dt))&&Math.abs(dy)>Math.abs(dx)*1.15;
  const discontinuity=Math.hypot(dx,dy)>maxDist||scale<.28||scale>3.6||unexpectedVertical;
  if(!discontinuity){
   velocity=[dx/dt,dy/dt];last={i,box:b};pending=null;accepted++;continue;
  }
  // An abrupt switch to a flag or static object must not become OBSERVED.
  result[i]={...t,status:'MISSING',box:null,source:'IDENTITY_LOCK_REJECTED'};rejected++;
  // A candidate may only reacquire the identity after a short consistent run.
  const predicted=[px+velocity[0]*dt,py+velocity[1]*dt];
  const candidates=(frames[i]?.candidates||[]).filter(c=>c.score>=minCandidateScore);
  let best=null,bestCost=Infinity;
  for(const c of candidates){const [cx,cy]=ctr(c),dist=Math.hypot(cx-predicted[0],cy-predicted[1]);
   const ratio=area(c)/area(last.box);if(ratio<.35||ratio>2.8||dist>maxDist)continue;
   const cost=dist+Math.abs(Math.log(ratio))*12-(c.score||0)*8;
   if(cost<bestCost){bestCost=cost;best=c}
  }
  if(!best){pending=null;continue}
  const [cx,cy]=ctr(best);
  if(pending&&i-pending.i<=2&&Math.hypot(cx-pending.cx,cy-pending.cy)<maxJump){
   const streak=pending.streak+1;
   if(streak>=confirmFrames&&best.score>=.30){result[i]={...t,status:'OBSERVED',box:{...best},source:'IDENTITY_LOCK_REACQUIRED'};
    velocity=[(cx-px)/dt,(cy-py)/dt];last={i,box:best};pending=null;recovered++;accepted++}
   else pending={i,cx,cy,streak};
  }else pending={i,cx,cy,streak:1};
 }
 // Interpolated frames bordering rejected observations are not trusted.
 for(let i=0;i<result.length;i++)if(result[i].status==='INTERPOLATED'){
  const prev=result.slice(Math.max(0,i-2),i).some(t=>t.source==='IDENTITY_LOCK_REJECTED');
  const next=result.slice(i+1,i+3).some(t=>t.source==='IDENTITY_LOCK_REJECTED');
  if(prev||next)result[i]={...result[i],status:'MISSING',box:null,source:'IDENTITY_LOCK_UNCERTAIN'};
 }
 return {track:result,summary:{accepted,rejected,recovered,missing:result.filter(t=>t.status==='MISSING').length}};
}
