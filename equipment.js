// Pure JavaScript snow-spray candidate enhancement. No model initialization.
export function enhanceSkierMask(personMask,frame,box,previousFrame,width,height,opts={}){
 const size=width*height,mask=new Uint8Array(size),spray=new Uint8Array(size);
 if(!personMask||personMask.length!==size)return {mask,spray,extraPixels:0,reason:'INVALID_MASK'};
 mask.set(personMask);
 if(!box||box.length!==4||!frame?.data||!previousFrame?.data)return {mask,spray,extraPixels:0,reason:'NO_REFERENCE'};
 const [x0,y0,x1,y1]=box;if(![x0,y0,x1,y1].every(Number.isFinite))return {mask,spray,extraPixels:0,reason:'INVALID_BOX'};
 const pad=Math.max(0,Math.min(30,Number(opts.pad)||10)),threshold=Math.max(15,Math.min(100,Number(opts.motionThreshold)||36));
 const cur=frame.data,prev=previousFrame.data;if(cur.length!==size*4||prev.length!==cur.length)return {mask,spray,extraPixels:0,reason:'INVALID_FRAME'};
 let extraPixels=0;
 for(let y=Math.max(1,Math.floor(y0+(y1-y0)*.45));y<Math.min(height-1,Math.ceil(y1+pad));y++)for(let x=Math.max(1,Math.floor(x0-pad));x<Math.min(width-1,Math.ceil(x1+pad));x++){
  const i=y*width+x,k=i*4;if(mask[i]>65)continue;
  const lum=.299*cur[k]+.587*cur[k+1]+.114*cur[k+2],old=.299*prev[k]+.587*prev[k+1]+.114*prev[k+2];
  if(lum<155||Math.abs(lum-old)<threshold)continue;
  let near=false;for(let dy=-7;dy<=7&&!near;dy+=2)for(let dx=-7;dx<=7;dx+=2){const xx=x+dx,yy=y+dy;if(xx>=0&&xx<width&&yy>=0&&yy<height&&personMask[yy*width+xx]>65){near=true;break}}
  if(!near)continue;const a=Math.min(140,Math.max(20,Math.round((Math.abs(lum-old)-threshold)*1.4)+28));mask[i]=Math.max(mask[i],a);spray[i]=a;extraPixels++;
 }
 return {mask,spray,extraPixels,reason:extraPixels?'SNOW_CANDIDATES':'NO_SNOW_CANDIDATES'};
}
