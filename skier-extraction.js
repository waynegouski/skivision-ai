// V6.7a: conservative image-based skier/equipment/snow candidate extraction.
// This is a diagnostic alpha mask, NOT a trained segmentation model.
export function extractSkier(frame, box, previousFrame=null, {padding=1.8,spray=true}={}) {
 const W=frame.width,H=frame.height,src=frame.data,prev=previousFrame?.data;
 const rgba=new Uint8ClampedArray(W*H*4),alpha=new Uint8Array(W*H);
 if(!box)return {image:new ImageData(rgba,W,H),bodyPixels:0,sprayPixels:0,status:'NO_TRACK'};
 const x=box.x??box.box?.x,y=box.y??box.box?.y,w=box.w??box.box?.w,h=box.h??box.box?.h;
 if(![x,y,w,h].every(Number.isFinite)||w<=0||h<=0)return {image:new ImageData(rgba,W,H),bodyPixels:0,sprayPixels:0,status:'INVALID_BOX'};
 const cx=x+w/2,cy=y+h/2,rx=Math.max(9,w*padding*.65),ry=Math.max(13,h*padding*.65);
 const x0=Math.max(0,Math.floor(cx-rx)),x1=Math.min(W-1,Math.ceil(cx+rx)),y0=Math.max(0,Math.floor(cy-ry)),y1=Math.min(H-1,Math.ceil(cy+ry));
 let bodyPixels=0,sprayPixels=0;
 for(let yy=y0;yy<=y1;yy++)for(let xx=x0;xx<=x1;xx++){
  const i=yy*W+xx,k=i*4,r=src[k],g=src[k+1],b=src[k+2],max=Math.max(r,g,b),min=Math.min(r,g,b);
  const dx=(xx-cx)/rx,dy=(yy-cy)/ry,dist=dx*dx+dy*dy;if(dist>1)continue;
  const inside=xx>=x&&xx<=x+w&&yy>=y&&yy<=y+h;
  const colorful=max-min>36 && (r>g*1.16||b>r*1.14);
  const dark=max<115;
  const person=inside&&(colorful||dark||max-min>25);
  let snow=false;
  if(spray&&prev&&dist<.92&&yy>=cy-h*.15){
   const change=Math.abs(r-prev[k])+Math.abs(g-prev[k+1])+Math.abs(b-prev[k+2]);
   snow=(r+g+b>525&&change>105&&!inside);
  }
  const feather=Math.max(0,Math.min(1,(1-dist)*6));
  if(person){alpha[i]=Math.round(245*feather);bodyPixels++}
  else if(snow){alpha[i]=Math.round(100*feather);sprayPixels++}
 }
 // Light dilation inside ROI to connect thin equipment pixels, without taking entire B background.
 const out=new Uint8Array(alpha);
 for(let yy=y0+1;yy<y1;yy++)for(let xx=x0+1;xx<x1;xx++){
  const i=yy*W+xx;if(alpha[i])continue;let nearby=0;
  for(const d of [-W-1,-W,-W+1,-1,1,W-1,W,W+1])nearby=Math.max(nearby,alpha[i+d]);
  if(nearby>160)out[i]=Math.min(95,nearby*.42);
 }
 for(let i=0;i<W*H;i++){const k=i*4;rgba[k]=src[k];rgba[k+1]=src[k+1];rgba[k+2]=src[k+2];rgba[k+3]=out[i]}
 return {image:new ImageData(rgba,W,H),bodyPixels,sprayPixels,status:bodyPixels?'EXPERIMENTAL_MASK':'NO_PIXELS'};
}
