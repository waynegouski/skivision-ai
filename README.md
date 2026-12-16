# SkiVision AI V6.5.7 - Occlusion Recovery Beta

Complete deployable Cloudflare Pages source based on V6.5.6.

## Change
- Keeps the last confirmed skier detection box and estimated velocity during temporary occlusion.
- Search windows expand after 5 and 15 missed frames; after prolonged loss, permits conservative reacquisition when one plausible person candidate is detected.
- Displays reacquisition and occlusion event counts.
- Does NOT fabricate skier pixels during missing detections. If the person detector returns no candidate, B remains absent until a real detection is recovered.
- Preserves A/B start, duration, FPS, 1280x720 A background, ORB/RANSAC, WebM generation and the three diagnostic panels.

## Important limitations
- This is a lightweight heuristic, not a full Kalman filter, ByteTrack, optical-flow tracker or re-identification model. Reacquisition may still fail if EfficientDet-Lite0 cannot detect the skier after gate occlusion.
- The one-person fallback can choose the wrong target if the scene changes. Validate identity continuity visually.
- Generic cropped selfie segmentation can omit legs, skis, poles, or snow spray.
- Cloudflare build and Firefox end-to-end processing have not been validated. JS syntax and ZIP integrity were checked.

## Deployment
Upload all extracted files to a GitHub preview branch, preserving scripts/build.mjs. Cloudflare Pages build command `npm run build`, output directory `dist`. Keep your last working main commit for rollback.

## Test
Use the same A/B videos, starts and FPS as V6.5.6. Specifically inspect frames 1-12, 12-30, gate occlusion around frame 30, and frames after 30. Record detected, missed and reacquired counts. Compare B capture rate and whether gate ghosting stays controlled.
