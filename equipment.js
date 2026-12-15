// Conservative experimental skier equipment / snow-spray mask enhancement.
// Only uses pixels from the current B frame. Never synthesizes snow or a skier.
export function enhanceSkierMask(personMask, frame, box, previousFrame, width, height, opts={}) {
  const alpha = new Uint8Array(personMask);
  const spray = new Uint8Array(width*height);
  if (!box) return {mask:alpha,spray,extraPixels:0,reason:'NO_TRACKED_PERSON'};
  const pad = Math.max(0,Math.min(24,Number(opts.pad) || 10));
  const threshold = Math.max(15,Math.min(100,Number(opts.motionThreshold) || 36));
  const [x0,y0,x1,y1] = box;
  const bx0=Math.max(1,Math.floor(x0-pad)), bx1=Math.min(width-2,Math.ceil(x1+pad));
  const by0=Math.max(1,Math.floor(y0-pad)), by1=Math.min(height-2,Math.ceil(y1+pad));
  let extraPixels=0;
  const pixels=frame.data;
  // Add low-opacity nearby moving bright pixels. Limit to the lower half of the
  // skier, where skis and snow spray usually occur. This is a heuristic only.
  if (previousFrame?.data?.length === pixels.length) {
    const prev=previousFrame.data;
    for(let y=Math.max(by0,Math.floor((y0+y1)/2));y<=by1;y++)for(let x=bx0;x<=bx1;x++){
      const i=y*width+x,k=i*4;
      if(alpha[i]>50)continue;
      const lum=(pixels[k]*.299+pixels[k+1]*.587+pixels[k+2]*.114);
      const old=(prev[k]*.299+prev[k+1]*.587+prev[k+2]*.114);
      const delta=Math.abs(lum-old);
      if(lum<155||delta<threshold)continue;
      // Require proximity to tracked person pixels, reducing background leakage.
      let near=false;
      for(let dy=-5;dy<=5&&!near;dy+=2)for(let dx=-5;dx<=5;dx+=2){const xx=x+dx,yy=y+dy;if(xx>=0&&xx<width&&yy>=0&&yy<height&&personMask[yy*width+xx]>65){near=true;break}}
      if(!near)continue;
      const value=Math.min(115,Math.round((delta-threshold)*1.3)+28);
      alpha[i]=Math.max(alpha[i],value);spray[i]=value;extraPixels++;
    }
  }
  return {mask:alpha,spray,extraPixels,reason:previousFrame?'MOTION_AUGMENTED':'NO_PREVIOUS_FRAME'};
}
