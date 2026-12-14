"""SkiVision 5.1 proof of concept: align background and insert only skier B.
Manual skier bounding boxes are interpolated from JSON keyframes; no automatic identity tracking.
"""
import argparse,json,csv
import cv2,numpy as np

def get_frame(cap,t,size):
 cap.set(cv2.CAP_PROP_POS_MSEC,max(0,t)*1000);ok,frame=cap.read()
 return cv2.resize(frame,size) if ok else None

def box_at(keys,t):
 keys=sorted(keys,key=lambda k:k[0]);
 if t<=keys[0][0]:return np.array(keys[0][1:],dtype=float)
 if t>=keys[-1][0]:return np.array(keys[-1][1:],dtype=float)
 for a,b in zip(keys,keys[1:]):
  if a[0]<=t<=b[0]:return np.array(a[1:])+(np.array(b[1:])-np.array(a[1:]))*((t-a[0])/(b[0]-a[0]))

def align(a,b,orb,bf):
 ka,da=orb.detectAndCompute(cv2.cvtColor(a,cv2.COLOR_BGR2GRAY),None)
 kb,db=orb.detectAndCompute(cv2.cvtColor(b,cv2.COLOR_BGR2GRAY),None)
 if da is None or db is None:return None,0
 matches=bf.knnMatch(db,da,k=2);good=[m for m,n in matches if m.distance<.72*n.distance]
 if len(good)<18:return None,0
 src=np.float32([kb[m.queryIdx].pt for m in good]);dst=np.float32([ka[m.trainIdx].pt for m in good]);H,inl=cv2.findHomography(src,dst,cv2.RANSAC,4)
 if H is None:return None,0
 count=int(inl.sum());spread=np.ptp(dst[inl.ravel()>0],axis=0)
 if count<25 or min(spread)<45:return None,count
 return H,count

def segment(b,box):
 h,w=b.shape[:2];x,y,bw,bh=map(int,np.round(box));x=max(0,min(x,w-2));y=max(0,min(y,h-2));bw=max(2,min(bw,w-x));bh=max(2,min(bh,h-y))
 if bw<4 or bh<4:return np.zeros((h,w),np.uint8)
 # GrabCut rectangle around target, intentionally conservative and limited to ROI.
 mask=np.zeros((h,w),np.uint8);bg=np.zeros((1,65),np.float64);fg=np.zeros((1,65),np.float64)
 try:cv2.grabCut(b,mask,(x,y,bw,bh),bg,fg,3,cv2.GC_INIT_WITH_RECT)
 except cv2.error:return np.zeros((h,w),np.uint8)
 mask=np.where((mask==cv2.GC_FGD)|(mask==cv2.GC_PR_FGD),255,0).astype(np.uint8)
 # restrict output to rectangle, no other skiers outside selected box
 roi=np.zeros_like(mask);roi[y:y+bh,x:x+bw]=255;mask=cv2.bitwise_and(mask,roi)
 mask=cv2.morphologyEx(mask,cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
 return cv2.GaussianBlur(mask,(5,5),0)

def run(args):
 cfg=json.load(open(args.config,encoding='utf-8'));ca=cv2.VideoCapture(args.a);cb=cv2.VideoCapture(args.b)
 if not ca.isOpened() or not cb.isOpened():raise SystemExit('Could not open input videos')
 size=(int(cfg.get('width',640)),int(cfg.get('height',360)));fps=float(cfg.get('fps',5));duration=min(float(cfg.get('duration',10)),ca.get(cv2.CAP_PROP_FRAME_COUNT)/ca.get(cv2.CAP_PROP_FPS))
 out=cv2.VideoWriter(args.output,cv2.VideoWriter_fourcc(*'mp4v'),fps,size)
 if not out.isOpened():raise SystemExit('Cannot create output video')
 orb=cv2.ORB_create(nfeatures=2000);bf=cv2.BFMatcher(cv2.NORM_HAMMING);log=[]
 for i in range(int(duration*fps)):
  ta=i/fps;tb=ta+float(cfg.get('offset_seconds',0.5));a=get_frame(ca,ta,size);b=get_frame(cb,tb,size)
  if a is None or b is None:break
  H,n=align(a,b,orb,bf);status='aligned' if H is not None else 'fallback_A_only';composite=a.copy()
  if H is not None:
   box=box_at(cfg['skier_B_boxes'],tb);alpha=segment(b,box)
   warped=cv2.warpPerspective(b,H,size);wa=cv2.warpPerspective(alpha,H,size).astype(np.float32)/255
   composite=np.uint8(np.clip(composite*(1-wa[...,None])+warped*wa[...,None],0,255))
  cv2.putText(composite,'SkiVision V5.1 experimental composite',(10,25),cv2.FONT_HERSHEY_SIMPLEX,.55,(255,255,255),2)
  out.write(composite);log.append((round(ta,2),round(tb,2),n,status))
 out.release();ca.release();cb.release()
 with open(args.output+'.csv','w',newline='') as f:
  writer=csv.writer(f);writer.writerow(['A_time','B_time','inliers','status']);writer.writerows(log)
 print('Rendered',len(log),'frames;',sum(x[-1]=='aligned' for x in log),'registered. Output:',args.output)

if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--a',required=True);p.add_argument('--b',required=True);p.add_argument('--config',default='config.example.json');p.add_argument('--output',default='SkiVision_V5_1_composite.mp4');run(p.parse_args())
