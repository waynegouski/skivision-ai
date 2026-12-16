// Conservative image-space camera translation estimate for consecutive sampled frames.
// This is NOT a physical camera rotation estimate. Excludes skier and colored gates.
function gray(img,x,y){const i=(y*img.width+x)*4,d=img.data;return (d[i]*77+d[i+1]*150+d[i+2]*29)>>8}
function allowed(img,x,y,box){if(box&&x>=box.x-14&&x<=box.x+box.w+14&&y>=box.y-14&&y<=box.y+box.h+14)return false;const i=(y*img.width+x)*4,d=img.data,r=d[i],g=d[i+1],b=d[i+2];if((r>95&&r>g*1.4&&r>b*1.25)||(b>75&&b>r*1.3&&b>g*1.15))return false;return Math.max(r,g,b)-Math.min(r,g,b)>15&&r+g+b<715;}
export function estimateCameraMotion(a,b,exclude=null){if(!a||!b||a.width!==b.width||a.height!==b.height)return {ok:false,reason:'NO_PAIR'};const w=a.width,h=a.height,patches=[];
 for(let y=36;y<h-36;y+=55)for(let x=36;x<w-36;x+=75){if(!allowed(a,x,y,exclude))continue;let texture=0;for(const [dx,dy] of [[-3,0],[3,0],[0,-3],[0,3]])texture+=Math.abs(gray(a,x,y)-gray(a,x+dx,y+dy));if(texture<28)continue;
 let best={cost:Infinity,dx:0,dy:0},runner=Infinity;for(let dy=-30;dy<=30;dy+=3)for(let dx=-42;dx<=42;dx+=3){let sum=0,n=0;for(let py=-8;py<=8;py+=4)for(let px=-8;px<=8;px+=4){const xx=x+px+dx,yy=y+py+dy;if(xx<0||yy<0||xx>=w||yy>=h)continue;sum+=Math.abs(gray(a,x+px,y+py)-gray(b,xx,yy));n++}if(n<20)continue;const cost=sum/n;if(cost<best.cost){runner=best.cost;best={cost,dx,dy}}else if(cost<runner)runner=cost}
 if(best.cost<30&&runner-best.cost>0.5)patches.push(best)}
 if(patches.length<4)return {ok:false,reason:'INSUFFICIENT_BACKGROUND',points:patches.length};const median=arr=>[...arr].sort((x,y)=>x-y)[Math.floor(arr.length/2)],dx=median(patches.map(p=>p.dx)),dy=median(patches.map(p=>p.dy)),consistent=patches.filter(p=>Math.hypot(p.dx-dx,p.dy-dy)<=12);if(consistent.length<4)return {ok:false,reason:'INCONSISTENT_BACKGROUND',points:consistent.length};return {ok:true,dx,dy,points:consistent.length,medianError:median(consistent.map(p=>p.cost))};}
export function compensateTrack(frames,baseline,{maxMissing=3}={}){const track=baseline.track.map(t=>({...t,box:t.box?{...t.box}:null})),motion=[{ok:false,reason:'FIRST_FRAME'}];let corrected=0,previousReliable=-1;
 for(let i=1;i<frames.length;i++){const prev=track[i-1],cur=track[i];const m=estimateCameraMotion(frames[i-1].image,frames[i].image,prev?.box);motion.push(m);
 if(['OBSERVED','RECOVERED'].includes(cur.status)&&cur.box){previousReliable=i;continue}
 if(!m.ok||!prev?.box||!cur||!['MISSING','INTERPOLATED','UNVERIFIED'].includes(cur.status))continue;
 if(previousReliable<0){for(let j=i-1;j>=0;j--)if(['OBSERVED','RECOVERED'].includes(track[j].status)){previousReliable=j;break}}
 if(i-previousReliable>maxMissing)continue;
 const pred={...prev.box,x:prev.box.x+m.dx,y:prev.box.y+m.dy};let best=null,score=-Infinity;
 for(const c of frames[i].candidates||[]){const dist=Math.hypot(c.x+c.w/2-pred.x-pred.w/2,c.y+c.h/2-pred.y-pred.h/2),ratio=Math.max(c.w*c.h,pred.w*pred.h)/Math.max(1,Math.min(c.w*c.h,pred.w*pred.h));if(dist>Math.max(35,pred.w*1.4)||ratio>9||c.score<.15)continue;const v=c.score*5-dist*.08-Math.abs(Math.log(ratio));if(v>score){best=c;score=v}}
 if(best){track[i]={...cur,status:'CAMERA_RECOVERED',box:{...best},source:'camera-motion+candidate',cameraPoints:m.points};corrected++}
 else{track[i]={...cur,status:'CAMERA_PREDICTED',box:pred,source:'camera-motion-prediction (not detection)',cameraPoints:m.points};corrected++}
 }
 return {...baseline,track,cameraMotion:motion,summary:{...baseline.summary,cameraAssisted:corrected}};}
