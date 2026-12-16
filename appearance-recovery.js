// SkiVision V6.7.8 - image-based candidate re-identification.
// Uses image color/texture descriptors and forward/backward anchors, not only bounding-box proximity.
const center=b=>[b.x+b.w/2,b.y+b.h/2];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function descriptor(frame,box){const im=frame?.image;if(!im||!box)return null;const {width:w,height:h,data}=im;
 const x0=clamp(Math.floor(box.x+box.w*.18),0,w-1),x1=clamp(Math.ceil(box.x+box.w*.82),0,w-1);
 const y0=clamp(Math.floor(box.y+box.h*.12),0,h-1),y1=clamp(Math.ceil(box.y+box.h*.88),0,h-1);
 if(x1-x0<2||y1-y0<2)return null;
 const bins=new Float32Array(24);let count=0,edges=0,valid=0;
 for(let y=y0;y<y1;y+=2)for(let x=x0;x<x1;x+=2){const k=(y*w+x)*4;if(data[k+3]<64)continue;count++;
  for(let c=0;c<3;c++)bins[c*8+Math.min(7,data[k+c]>>5)]++;
  if(x+2<x1){const j=k+8;edges+=Math.abs(data[k]-data[j])+Math.abs(data[k+1]-data[j+1])+Math.abs(data[k+2]-data[j+2]);valid++}
 }
 if(count<5)return null;for(let i=0;i<bins.length;i++)bins[i]/=count;
 return {bins,texture:valid?edges/(valid*765):0,aspect:box.w/Math.max(1,box.h)};
}
function distance(a,b){if(!a||!b)return Infinity;let d=0;for(let i=0;i<a.bins.length;i++)d+=Math.abs(a.bins[i]-b.bins[i]);return d/6+Math.abs(a.texture-b.texture)*.4+Math.min(1,Math.abs(Math.log(a.aspect/b.aspect)))*.15}
function findAnchor(track,i,dir,frames,limit=12){for(let n=i+dir,k=0;n>=0&&n<track.length&&k<limit;n+=dir,k++){
 const t=track[n];if(t.box&&t.status==='OBSERVED'&&!String(t.source||'').includes('REJECTED')){
 const desc=descriptor(frames[n],t.box);if(desc)return {i:n,box:t.box,desc};}}
 return null}
export function recoverIdentity(frames,track,{maxGap=12,appearanceThreshold=.19,minScore=.13}={}){
 const result=track.map(t=>({...t,box:t.box?{...t.box}:null}));const diagnostics=[];let recovered=0,rejected=0;
 // Iteratively recover gaps; reliable neighboring anchors must agree in appearance.
 for(let pass=0;pass<2;pass++)for(let i=0;i<result.length;i++){
  if(result[i].status==='OBSERVED'&&result[i].box)continue;
  const left=findAnchor(result,i,-1,frames,maxGap),right=findAnchor(result,i,1,frames,maxGap);
  if(!left&&!right)continue;
  const anchors=[left,right].filter(Boolean);
  if(anchors.length===2&&distance(left.desc,right.desc)>appearanceThreshold*1.7)continue;
  let best=null,bestCost=Infinity,bestAppearance=Infinity;
  for(const c of frames[i]?.candidates||[]){if((c.score||0)<minScore)continue;const desc=descriptor(frames[i],c);if(!desc)continue;
   const appearance=Math.max(...anchors.map(a=>distance(a.desc,desc)));
   if(appearance>appearanceThreshold)continue;
   const [x,y]=center(c);let spatial=0,valid=true;
   if(left&&right){const f=(i-left.i)/(right.i-left.i),[lx,ly]=center(left.box),[rx,ry]=center(right.box);
    const predicted=[lx+(rx-lx)*f,ly+(ry-ly)*f];spatial=Math.hypot(x-predicted[0],y-predicted[1]);
    if(spatial>Math.max(42,Math.min(105,Math.hypot(rx-lx,ry-ly)*.8+25)))valid=false;
   }else{const a=anchors[0],[ax,ay]=center(a.box);spatial=Math.hypot(x-ax,y-ay);if(spatial>38+Math.abs(i-a.i)*7)valid=false;}
   if(!valid)continue;
   const cost=appearance*130+spatial*.4-(c.score||0)*8;
   if(cost<bestCost){bestCost=cost;best=c;bestAppearance=appearance}
  }
  if(best){result[i]={...result[i],status:'OBSERVED',box:{...best},source:'APPEARANCE_REACQUIRED',appearanceDistance:bestAppearance};recovered++;diagnostics.push({frame:i+1,decision:'RECOVERED',distance:bestAppearance});}
  else if(pass===1){rejected++;diagnostics.push({frame:i+1,decision:'NO_RELIABLE_MATCH'});}
 }
 return {track:result,summary:{recovered,rejected,missing:result.filter(t=>t.status==='MISSING').length},diagnostics};
}
