# SkiVision AI V6.5.6 Detection-First Segmentation Beta

Complete Cloudflare Pages source, based on V6.5.5 gate diagnostics. This changes the B extraction pipeline to **independent person detection first**, followed by a 384x384 crop segmentation restricted to the detected box. It does not use the old whole-scene mask as the final alpha mask.

## Included
- MediaPipe EfficientDet-Lite0 COCO person detector and MediaPipe selfie segmenter, locally hosted by Cloudflare Pages.
- The detector picks a person box and uses position continuity to avoid sudden target changes. It reports detected/missed counts.
- The segmenter processes only a box expanded around the selected person; all pixels outside the box are transparent, preventing distant fencing and snow from being copied across the whole image.
- Preserves the original V6.5.5 A/B start, duration, FPS, 1280x720 A background, ORB/RANSAC registration, diagnostic panels, WebM generation/player/download.
- No model-generated snow or invented skier pixels.

## Important limitations
- This is **not YOLO**, not true skier instance segmentation, and not full-frame optical flow. EfficientDet-Lite0 may fail on small distant skiers, so B may be missing more often. Cropped selfie segmentation can still include gates inside the box, or omit legs, skis, poles, snow spray.
- A fixed manual B offset is retained; no automatic earliest-gate synchronization.
- WebM recording and Cloudflare build have not been end-to-end tested. The source passed JS syntax and archive checks only.
- This is a separate beta, not a verified improvement. Compare on the same frames against V6.5.5 before replacing the production version.

## Deployment
Upload all extracted files to a GitHub preview branch, preserving `scripts/build.mjs`. Cloudflare Pages build command `npm run build`, output `dist`. Build downloads `efficientdet_lite0.tflite` and the existing MediaPipe/OpenCV assets.

## Test
Upload `410_1923.mov` and `412_9330.mov`, A=0, B=0.5, duration=3, FPS=5. Analyze. Check whether the middle diagnostic panel no longer contains the far snowfield and red fence, then verify B capture rate and the WebM player. If no person box is detected, the B mask is deliberately empty.
