// Gate-aware diagnostic postprocessor. Color regions are candidate gate masks,
// NOT confirmed gate IDs. Historical crossing state is conservative.
const center=b=>[b.x+b.w/2,b.y+b.h/2];
export function gateMask(image){const {width:w,height:h,data:d}=image,mask=new Uint8Array(w*h);let n=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){let i=y*w+x,k=i*4,r=d[k],g=d[k+1],b=d[k+2];
  const red=r>75&&r>g*1.42&&r>b*1.25&&(r-g)>25;
  const blue=b>58&&b>r*1.20&&b>g*1.10&&(b-r)>15;
  if(red||blue){mask[i]=1;n++}}
 // Expand mask to exclude pole edges and adjacent high-contrast flag boundaries.
 const expanded=new Uint8Array(mask);for(let y=3;y<h-3;y++)for(let x=3;x<w-3;x++)if(mask[y*w+x])for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++)expanded[(y+dy)*w+x+dx]=1;
 return {mask:expanded,pixels:n};}
export function gateAwareTrack(frames,base,{startFrame=42}={}){
 const track=base.track.map(t=>({...t,box:t.box?{...t.box}:null}));let adjusted=0,blocked=0;
 for(let i=startFrame;i<track.length;i++){
  const t=track[i];if(['OBSERVED','RECOVERED'].includes(t.status)||!t.box||!frames[i]?.image)continue;
  const {mask}=gateMask(frames[i].image),b=t.box,w=frames[i].image.width,h=frames[i].image.height;
  let count=0,covered=0;for(let y=Math.max(0,Math.floor(b.y));y<Math.min(h,Math.ceil(b.y+b.h));y++)for(let x=Math.max(0,Math.floor(b.x));x<Math.min(w,Math.ceil(b.x+b.w));x++){count++;covered+=mask[y*w+x]}
  const ratio=count?covered/count:0;
  if(ratio>.22){track[i]={...t,status:'GATE_OCCLUDED',source:'gate-color-overlap (not confirmed gate ID)',gateOverlap:ratio};blocked++}
  else{track[i]={...t,gateOverlap:ratio};adjusted++}
 }
 return {track,summary:{...base.summary,gateOccluded:blocked,gateChecked:adjusted}};
}
