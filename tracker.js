// SkiVision V5.4.2b: conservative person-mask component tracking.
// Does not invent pixels during missed detections.
export class SkierTracker {
  constructor(w,h){this.w=w;this.h=h;this.last=null;this.velocity=[0,0];this.misses=0;this.detected=0;this.total=0;this.longestMiss=0;this.maxMiss=3;}
  reset(){this.last=null;this.velocity=[0,0];this.misses=0;this.detected=0;this.total=0;this.longestMiss=0;}
  update(alpha){this.total++;const {w,h}=this;const seen=new Uint8Array(w*h);const comps=[];const queue=new Int32Array(w*h);
    for(let y=0;y<h;y+=1)for(let x=0;x<w;x+=1){const seed=y*w+x;if(seen[seed]||alpha[seed]<110)continue;seen[seed]=1;let head=0,tail=1;queue[0]=seed;let minX=x,maxX=x,minY=y,maxY=y,sumX=0,sumY=0,count=0;
      while(head<tail){const i=queue[head++],cx=i%w,cy=(i/w)|0;sumX+=cx;sumY+=cy;count++;minX=Math.min(minX,cx);maxX=Math.max(maxX,cx);minY=Math.min(minY,cy);maxY=Math.max(maxY,cy);
        for(const n of [i-1,i+1,i-w,i+w]){if(n<0||n>=w||seen[n])continue;const nx=n%w,ny=(n/w)|0;if(Math.abs(nx-cx)+Math.abs(ny-cy)!==1)continue;if(alpha[n]<110)continue;seen[n]=1;queue[tail++]=n;}}
      if(count>=8&&count<12000)comps.push({cx:sumX/count,cy:sumY/count,count,box:[minX,minY,maxX,maxY]});}
    const pred=this.last?[this.last.cx+this.velocity[0],this.last.cy+this.velocity[1]]:null;let best=null,bestScore=-Infinity;
    for(const c of comps){const dist=pred?Math.hypot(c.cx-pred[0],c.cy-pred[1]):0;const gate=pred?Math.min(70,30+this.misses*10):Infinity;if(dist>gate)continue;const score=Math.sqrt(c.count)*3-dist*.8;if(score>bestScore){bestScore=score;best=c;}}
    if(!best){this.misses++;this.longestMiss=Math.max(this.longestMiss,this.misses);if(this.misses>this.maxMiss){this.last=null;this.velocity=[0,0];}return {mask:new Uint8Array(w*h),found:false,misses:this.misses,confidence:0};}
    if(this.last){this.velocity=[Math.max(-20,Math.min(20,best.cx-this.last.cx)),Math.max(-20,Math.min(20,best.cy-this.last.cy))];}this.last=best;this.misses=0;this.detected++;
    const [x0,y0,x1,y1]=best.box;const expanded=[Math.max(0,x0-5),Math.max(0,y0-7),Math.min(w-1,x1+5),Math.min(h-1,y1+7)];const mask=new Uint8Array(w*h);
    // Restrict mask to the tracked component neighborhood, preserving original confidence.
    for(let y=expanded[1];y<=expanded[3];y++)for(let x=expanded[0];x<=expanded[2];x++){const i=y*w+x;if(alpha[i]>25)mask[i]=alpha[i];}
    return {mask,found:true,misses:0,confidence:best.count,box:expanded};
  }
  stats(){return {frames:this.total,detected:this.detected,rate:this.total?this.detected/this.total:0,longestMiss:this.longestMiss};}
}
