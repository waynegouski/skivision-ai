// V6.5.9: candidate association without prematurely committing unverified identity.
export class SkierAssociator {
 constructor(){this.reset()}
 reset(){this.box=null;this.velocity=[0,0];this.missed=0;this.history=[];this.stats={detected:0,rejected:0,reacquired:0,empty:0,registrationFailed:0}}
 center(b){return [b.x+b.w/2,b.y+b.h/2]}
 iou(a,b){const x0=Math.max(a.x,b.x),y0=Math.max(a.y,b.y),x1=Math.min(a.x+a.w,b.x+b.w),y1=Math.min(a.y+a.h,b.y+b.h);const intersection=Math.max(0,x1-x0)*Math.max(0,y1-y0);return intersection/(a.w*a.h+b.w*b.h-intersection||1)}
 predict(){if(!this.box)return null;const n=Math.min(this.missed+1,8);return {...this.box,x:this.box.x+this.velocity[0]*n,y:this.box.y+this.velocity[1]*n}}
 candidates(detections){return detections.filter(d=>d.categories?.some(c=>c.categoryName==='person')).map(d=>{const r=d.boundingBox;return {x:r.originX,y:r.originY,w:r.width,h:r.height,score:d.categories.find(c=>c.categoryName==='person').score}}).filter(b=>b.w>=5&&b.h>=9)}
 propose(detections){const list=this.candidates(detections);if(!list.length)return {box:null,reason:'DETECTION_LOST',count:0};const pred=this.predict(),last=this.box;let ranked=list.map(b=>{const distance=pred?Math.hypot(...this.center(b).map((v,i)=>v-this.center(pred)[i])):0;const iou=last?this.iou(last,b):0;const ratio=last?Math.max(b.w*b.h,last.w*last.h)/Math.max(1,Math.min(b.w*b.h,last.w*last.h)):1;const score=b.score*100+iou*55-distance*.45-Math.log(ratio)*12;return {box:b,score,distance,iou,ratio}}).sort((a,b)=>b.score-a.score);
 const gate=last?Math.min(210,Math.max(55,last.h*2)+this.missed*11):Infinity;let selected=ranked.find(c=>c.distance<=gate&&c.ratio<7);
 // Second pass: IoU / size can rescue a candidate when center distance jumps.
 if(!selected&&last)selected=ranked.find(c=>c.iou>.08&&c.ratio<6);
 // Long-loss fallback only if exactly one plausible person exists.
 if(!selected&&this.missed>=15&&ranked.length===1&&ranked[0].box.score>=.3&&ranked[0].ratio<7)selected=ranked[0];
 return selected?{box:selected.box,reason:'CANDIDATE',count:list.length,metrics:selected}:{box:null,reason:'TRACK_REJECTED_DISTANCE',count:list.length,metrics:ranked[0]};}
 commit(b){const wasLost=this.missed>0;if(this.box){const a=this.center(this.box),c=this.center(b),dt=Math.max(1,this.missed+1);this.velocity=[Math.max(-30,Math.min(30,(c[0]-a[0])/dt)),Math.max(-30,Math.min(30,(c[1]-a[1])/dt))]}this.box=b;this.missed=0;this.stats.detected++;if(wasLost)this.stats.reacquired++;this.history.push(b);if(this.history.length>5)this.history.shift()}
 fail(reason){this.missed++;if(reason==='SEGMENTATION_EMPTY')this.stats.empty++;else this.stats.rejected++;if(this.missed>30){this.box=null;this.velocity=[0,0]}}
}
