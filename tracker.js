// V6.5.4: connected-component target association, no model initialization.
export class Tracker {
 constructor(w,h){this.w=w;this.h=h;this.reset()}
 reset(){this.box=null;this.velocity=[0,0];this.misses=0;this.detected=0;this.total=0;this.longestMiss=0;this.switchRejects=0}
 predict(){if(!this.box)return null;const [x0,y0,x1,y1]=this.box,[dx,dy]=this.velocity;return [x0+dx,y0+dy,x1+dx,y1+dy]}
 update(alpha){this.total++;const {w,h}=this,seen=new Uint8Array(w*h),queue=new Int32Array(w*h),candidates=[];
  for(let i=0;i<alpha.length;i++){if(seen[i]||alpha[i]<100)continue;let head=0,tail=1,count=0,sx=0,sy=0,x0=w,y0=h,x1=0,y1=0;queue[0]=i;seen[i]=1;
   while(head<tail){const j=queue[head++],x=j%w,y=(j/w)|0;count++;sx+=x;sy+=y;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
    for(const n of [j-1,j+1,j-w,j+w]){if(n<0||n>=w*h||seen[n]||alpha[n]<100)continue;const nx=n%w,ny=(n/w)|0;if(Math.abs(nx-x)+Math.abs(ny-y)!==1)continue;seen[n]=1;queue[tail++]=n}}
   if(count>=10&&count<=w*h*.3)candidates.push({box:[x0,y0,x1,y1],cx:sx/count,cy:sy/count,count});
  }
  const predicted=this.predict(),pc=predicted?[(predicted[0]+predicted[2])/2,(predicted[1]+predicted[3])/2]:null;let best=null,bestScore=-Infinity;
  for(const c of candidates){const dist=pc?Math.hypot(c.cx-pc[0],c.cy-pc[1]):0;const gate=pc?Math.min(105,42+this.misses*14):Infinity;if(dist>gate)continue;const score=Math.sqrt(c.count)*3-(pc?dist*.8:0);if(score>bestScore){bestScore=score;best=c}}
  if(!best){this.misses++;this.longestMiss=Math.max(this.longestMiss,this.misses);if(candidates.length)this.switchRejects++;if(this.misses>4){this.box=null;this.velocity=[0,0]}return {mask:new Uint8Array(w*h),box:null,state:'lost',predicted}}
  if(this.box){const ox=(this.box[0]+this.box[2])/2,oy=(this.box[1]+this.box[3])/2;this.velocity=[Math.max(-35,Math.min(35,best.cx-ox)),Math.max(-35,Math.min(35,best.cy-oy))]}
  this.box=best.box;this.misses=0;this.detected++;
  const [x0,y0,x1,y1]=best.box,out=new Uint8Array(w*h);for(let y=Math.max(0,y0-5);y<=Math.min(h-1,y1+8);y++)for(let x=Math.max(0,x0-5);x<=Math.min(w-1,x1+5);x++){const j=y*w+x;out[j]=alpha[j]}
  return {mask:out,box:best.box,state:'tracked',predicted:best.box}
 }
 stats(){return {frames:this.total,detected:this.detected,rate:this.total?this.detected/this.total:0,longestMiss:this.longestMiss,switchRejects:this.switchRejects}}
}
