export class Tracker {
 constructor(w,h){this.w=w;this.h=h;this.center=null;this.reacquired=0;this.misses=0;}
 reset(){this.center=null;this.misses=0;this.reacquired=0}
 update(mask){let x0=this.w,y0=this.h,x1=-1,y1=-1,sx=0,sy=0,n=0;for(let y=0;y<this.h;y++)for(let x=0;x<this.w;x++){const i=y*this.w+x;if(mask[i]>110){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);sx+=x;sy+=y;n++}}
 if(n<15){this.misses++;if(this.misses>4)this.center=null;return {mask:new Uint8Array(mask.length),box:null,state:'lost'}}
 const center=[sx/n,sy/n];if(this.center&&Math.hypot(center[0]-this.center[0],center[1]-this.center[1])>110){this.misses++;return {mask:new Uint8Array(mask.length),box:null,state:'jump_rejected'}}
 if(this.misses>0)this.reacquired++;this.misses=0;this.center=center;return {mask,box:[x0,y0,x1,y1],state:'tracked'};
 }
}
