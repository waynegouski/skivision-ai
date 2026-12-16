// SkiVision AI V6.5.10: conservative tracking/reacquisition drop-in.
// API compatible with V6.5.9 SkierAssociator: propose, commit, fail, reset, stats.
export class SkierAssociator {
  constructor() { this.reset(); }
  reset() {
    this.box = null;
    this.velocity = [0, 0];
    this.missed = 0;
    this.history = [];
    this.stats = { detected: 0, rejected: 0, reacquired: 0, empty: 0, registrationFailed: 0 };
  }
  center(b) { return [b.x + b.w / 2, b.y + b.h / 2]; }
  iou(a,b) {
    const x0=Math.max(a.x,b.x), y0=Math.max(a.y,b.y);
    const x1=Math.min(a.x+a.w,b.x+b.w), y1=Math.min(a.y+a.h,b.y+b.h);
    const inter=Math.max(0,x1-x0)*Math.max(0,y1-y0);
    return inter/Math.max(1,a.w*a.h+b.w*b.h-inter);
  }
  predict() {
    if (!this.box) return null;
    const n=Math.min(this.missed+1,6);
    return {...this.box,x:this.box.x+this.velocity[0]*n,y:this.box.y+this.velocity[1]*n};
  }
  candidates(detections) {
    return (detections||[]).filter(d=>d.categories?.some(c=>c.categoryName==='person'))
      .map(d=>{
        const r=d.boundingBox, cat=d.categories.find(c=>c.categoryName==='person');
        return {x:r.originX,y:r.originY,w:r.width,h:r.height,score:cat.score};
      }).filter(b=>b.w>=4&&b.h>=7&&b.score>=0.10);
  }
  propose(detections) {
    const list=this.candidates(detections);
    if(!list.length)return {box:null,reason:'DETECTION_LOST',count:0};
    const predicted=this.predict(),last=this.box;
    const areas=this.history.map(b=>b.w*b.h).sort((a,b)=>a-b);
    const typical=areas.length?areas[Math.floor(areas.length/2)]:last?.w*last?.h;
    const ranked=list.map(box=>{
      const dist=predicted?Math.hypot(...this.center(box).map((v,i)=>v-this.center(predicted)[i])):0;
      const overlap=last?this.iou(last,box):0;
      const area=box.w*box.h;
      const ratio=typical?Math.max(area,typical)/Math.max(1,Math.min(area,typical)):1;
      const score=box.score*110+overlap*65-dist*(this.missed>3?.25:.50)-Math.log(ratio)*12;
      return {box,score,distance:dist,iou:overlap,ratio};
    }).sort((a,b)=>b.score-a.score);
    const gate=last?Math.min(240,Math.max(55,last.h*2)+this.missed*13):Infinity;
    let chosen=ranked.find(r=>r.distance<=gate&&r.ratio<7);
    if(!chosen&&last)chosen=ranked.find(r=>r.iou>.06&&r.ratio<6);
    // After a longer loss, allow one plausible candidate only. Avoid arbitrary switching.
    if(!chosen&&this.missed>=5){
      const plausible=ranked.filter(r=>r.box.score>=.18&&r.ratio<6);
      if(plausible.length===1)chosen=plausible[0];
    }
    if(!chosen)return {box:null,reason:'TRACK_REJECTED_DISTANCE',count:list.length,metrics:ranked[0]};
    return {box:chosen.box,reason:'CANDIDATE',count:list.length,metrics:chosen};
  }
  commit(b) {
    const wasLost=this.missed>0;
    if(this.box){
      const old=this.center(this.box),next=this.center(b),dt=Math.max(1,this.missed+1);
      const dx=(next[0]-old[0])/dt,dy=(next[1]-old[1])/dt;
      this.velocity=[Math.max(-25,Math.min(25,.6*this.velocity[0]+.4*dx)),
                     Math.max(-25,Math.min(25,.6*this.velocity[1]+.4*dy))];
    }
    this.box=b;this.missed=0;this.stats.detected++;
    if(wasLost)this.stats.reacquired++;
    this.history.push(b);if(this.history.length>5)this.history.shift();
  }
  fail(reason) {
    this.missed++;
    if(reason==='SEGMENTATION_EMPTY')this.stats.empty++;
    else this.stats.rejected++;
    // Keep identity for 30 missed frames; never synthesize a skier from prediction.
    if(this.missed>30){this.box=null;this.velocity=[0,0];this.history=[];}
  }
}
