import argparse,csv
from pathlib import Path
import cv2,numpy as np

def read(cap,t,size):
 cap.set(cv2.CAP_PROP_POS_MSEC,1000*t);ok,frame=cap.read()
 return cv2.resize(frame,size) if ok else None

def main():
 p=argparse.ArgumentParser();p.add_argument('--input',required=True);p.add_argument('--output',required=True);p.add_argument('--report',required=True);p.add_argument('--reference',type=float,default=3.5);p.add_argument('--step',type=float,default=.35);p.add_argument('--size',default='960x540');a=p.parse_args()
 w,h=map(int,a.size.split('x'));cap=cv2.VideoCapture(a.input)
 if not cap.isOpened():raise SystemExit('Video cannot be opened')
 fps=cap.get(cv2.CAP_PROP_FPS);duration=cap.get(cv2.CAP_PROP_FRAME_COUNT)/fps
 ref=read(cap,a.reference,(w,h));assert ref is not None
 gray=cv2.cvtColor(ref,cv2.COLOR_BGR2GRAY);orb=cv2.ORB_create(nfeatures=2500,fastThreshold=10);kr,dr=orb.detectAndCompute(gray,None)
 bf=cv2.BFMatcher(cv2.NORM_HAMMING)
 samples=[];coverage=[];records=[]
 # Anchor frame included. This is a real frame, not AI generated.
 for t in np.arange(0,max(0,duration-.1),a.step):
  frame=read(cap,float(t),(w,h))
  if frame is None:continue
  kp,d=orb.detectAndCompute(cv2.cvtColor(frame,cv2.COLOR_BGR2GRAY),None)
  if d is None or dr is None:continue
  matches=bf.knnMatch(d,dr,k=2);good=[m for m,n in matches if m.distance<.7*n.distance]
  if len(good)<35:continue
  src=np.float32([kp[m.queryIdx].pt for m in good]);dst=np.float32([kr[m.trainIdx].pt for m in good]);H,inl=cv2.findHomography(src,dst,cv2.RANSAC,4)
  if H is None or int(inl.sum())<28:continue
  pts=dst[inl.ravel()>0]
  if np.ptp(pts[:,0])<w*.3 or np.ptp(pts[:,1])<h*.25:continue
  warped=cv2.warpPerspective(frame,H,(w,h),flags=cv2.INTER_LINEAR)
  valid=cv2.warpPerspective(np.full((h,w),255,np.uint8),H,(w,h))>245
  samples.append(warped);coverage.append(valid);records.append((round(float(t),2),int(inl.sum()),round(float(valid.mean()),3)))
 cap.release()
 if len(samples)<5:raise SystemExit(f'Only {len(samples)} usable aligned frames; cannot reconstruct reliably')
 # Pixelwise median of real aligned frames. Never fill unsupported regions with invented imagery.
 stack=np.stack(samples).astype(np.float32);valid=np.stack(coverage)
 stack[~valid]=np.nan
 with np.errstate(all='ignore'):median=np.nanmedian(stack,axis=0)
 counts=valid.sum(axis=0);good=counts>=max(3,int(len(samples)*.25))
 out=ref.copy();out[good]=np.nan_to_num(median[good],nan=0).astype(np.uint8)
 cv2.imwrite(a.output,out)
 # Black = insufficient temporal support; white = reconstructed.
 maskpath=str(Path(a.output).with_name(Path(a.output).stem+'_coverage.png'))
 cv2.imwrite(maskpath,(good.astype(np.uint8)*255))
 with open(a.report,'w',newline='') as f:
  writer=csv.writer(f);writer.writerow(['time_s','ransac_inliers','valid_fraction']);writer.writerows(records)
 print('accepted_frames',len(samples),'coverage_fraction',round(float(good.mean()),3),'image',a.output,'coverage',maskpath)
if __name__=='__main__':main()
