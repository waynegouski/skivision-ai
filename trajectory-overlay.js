// SkiVision V6.7.5: unobtrusive tracking diagnostics.
// Draw AFTER the video frame and BEFORE the current detection box.
export function drawTrajectory(ctx, track, frameIndex, {windowSize=30, stabilized=false, showCandidates=false}={}) {
  if (!ctx || !Array.isArray(track) || !track.length) return;
  const start=Math.max(0,frameIndex-windowSize+1);
  const center=b=>b&&Number.isFinite(b.x)&&Number.isFinite(b.y)&&Number.isFinite(b.w)&&Number.isFinite(b.h)?[b.x+b.w/2,b.y+b.h/2]:null;
  ctx.save();ctx.lineWidth=1;ctx.lineJoin='round';ctx.lineCap='round';
  let last=null;
  for(let i=start;i<=Math.min(frameIndex,track.length-1);i++){
    const item=track[i],p=center(item?.box);
    if(!p){last=null;continue}
    const confirmed=['OBSERVED','RECOVERED','CAMERA_RECOVERED'].includes(item.status);
    ctx.strokeStyle=confirmed?'rgba(98,143,161,0.30)':'rgba(161,147,92,0.28)';
    ctx.setLineDash(confirmed?[]:[3,4]);
    if(last){ctx.beginPath();ctx.moveTo(...last);ctx.lineTo(...p);ctx.stroke()}
    if(item.identityWarning){ctx.fillStyle='rgba(168,76,76,0.50)';ctx.beginPath();ctx.arc(p[0],p[1],2,0,Math.PI*2);ctx.fill()}
    last=p;
  }
  ctx.restore();
}

// Score separate candidate trajectories, never a stitched path with unchecked identity switches.
export function scoreTrajectory(path, totalFrames, {width=640,height=360,passingWeight=2.5}={}) {
  const observations=(path||[]).filter(p=>p?.box&&['OBSERVED','RECOVERED'].includes(p.status));
  if(!observations.length||totalFrames<=0)return {score:0,center:0,coverage:0,passing:0,continuity:0};
  const center=b=>Math.exp(-.5*((b.x+b.w/2-width/2)/(.35*width))**2-.5*((b.y+b.h/2-height/2)/(.35*height))**2);
  const sizes=observations.map(p=>p.box.w*p.box.h),peak=Math.max(...sizes),peakIdx=sizes.indexOf(peak);
  let sum=0,weight=0;
  for(let i=0;i<observations.length;i++){
    const near=Math.exp(-.5*((i-peakIdx)/Math.max(2,observations.length*.12))**2);
    const w=1+(passingWeight-1)*near;
    sum+=w*center(observations[i].box);weight+=w;
  }
  const c=sum/weight,coverage=observations.length/totalFrames;
  const first=sizes[0],last=sizes.at(-1);
  const passing=Math.min(1,Math.max(0,Math.log(peak/Math.max(1,first)))/Math.log(6))*.5+
                Math.min(1,Math.max(0,Math.log(peak/Math.max(1,last)))/Math.log(6))*.5;
  let breaks=0;
  for(let i=1;i<observations.length;i++){
    const a=observations[i-1],b=observations[i],dt=Math.max(1,b.frame-a.frame);
    const dist=Math.hypot(b.box.x+b.box.w/2-a.box.x-a.box.w/2,b.box.y+b.box.h/2-a.box.y-a.box.h/2)/dt;
    if(dist>Math.max(35,a.box.w*1.5))breaks++;
  }
  const continuity=Math.exp(-2*breaks/Math.max(1,observations.length-1));
  return {score:c*coverage*(1+.5*passing)*continuity,center:c,coverage,passing,continuity,breaks};
}
