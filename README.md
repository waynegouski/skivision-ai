# SkiVision AI V5.5.1 Auto Skier Detection Beta

This is the **first implementation stage** of the V5.5 full-auto plan, not the final two-skier compositor.

## Included
- Local browser video upload, automatic COCO `person` detection with MediaPipe EfficientDet-Lite0.
- Simple nearest-motion target association; shows one selected detection as `Skier 1`.
- Frame stepping, detection rate and longest missed streak, downloadable per-frame CSV.
- No manual person selection; detection is automated.
- Cloudflare Pages static build with npm package `@mediapipe/tasks-vision@0.10.35` and same-origin model assets.

## Limitations
- This is **not YOLO**, not ByteTrack, not skier instance segmentation, and not final automatic video merging. It is a lightweight, free browser feasibility prototype for Phase 1.
- The initial target can be wrong if several people are visible. Tracking can switch after missed frames.
- Distant skiers may be too small for EfficientDet-Lite0. Bounding boxes do not capture skis, poles, or snow spray.
- Sampling is 2/5/10 FPS, and processing can be slow. The preview stores sampled frames in browser memory.
- No full A/B synchronization, gate registration or WebM composite export in this build.
- JavaScript syntax and ZIP checks passed; actual browser/Cloudflare end-to-end validation has NOT been performed.

## Deployment
Upload extracted files to a GitHub preview branch (recommended `v5.5.1-detection`) with `scripts/build.mjs` preserved. Cloudflare Pages: build command `npm run build`, output directory `dist`. Your existing `main` branch deploys to production, so do not overwrite it until validated.

## Test
Upload `412_9330.mov`, select 5 FPS and threshold 0.3, run detection. Inspect whether the blue box stays on the intended skier and review the CSV and missed-frame rate. Only after reliable detection should we add robust tracking and instance segmentation.

Official docs: https://developers.google.com/edge/mediapipe/solutions/vision/object_detector
