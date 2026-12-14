# SkiVision AI V5.5.2 Auto Skier Tracking Beta

Built from the V5.5.1 auto-detection website. This is a full deployable source package for the **detection/tracking test page**, not the final two-video composite.

## Improvements
- Automatic ROI crop and scale-up around the previously detected skier, followed by EfficientDet-Lite0 person detection.
- Full-frame redetection when the ROI has no plausible candidate.
- Lightweight alpha-beta position/velocity prediction, maximum association distance and size-change rejection.
- A prediction is allowed for at most 3 sampled frames, then the track is reset. Prediction is explicitly labeled orange; true model observations are cyan.
- Separate metrics for real detections, predicted frames, ROI hits, full-frame hits, identity resets and longest observation gap.
- CSV includes `model_observed`, `predicted` and `source` fields, so predictions do not inflate detection accuracy.

## Important limitations
- This is NOT YOLO, a full Kalman filter, ByteTrack, person segmentation, or skier equipment/snow-spray extraction. It is a lightweight browser feasibility test.
- The initial selection may be wrong when multiple people are present. Predictions can drift during camera pans; they are not proof the skier was detected.
- ROI detection increases processing cost. Sampling 5 FPS is recommended; try 2 FPS if Firefox becomes slow.
- The detection model remains EfficientDet-Lite0, so distant skiers can still be missed.
- Full video A/B alignment, time synchronization and merged video export are not included in this isolated test page.
- Browser execution and model detection accuracy have NOT been validated for V5.5.2. Syntax and ZIP integrity were checked.

## Deploy
Extract all files, keeping `scripts/build.mjs` in its folder. GitHub `waynegouski/skivision-ai`; recommend a preview branch `v5.5.2-tracking`. Cloudflare Pages build command `npm run build`, output directory `dist`. The user's `main` branch deploys to production automatically, so preserve the known-good commit before replacing it.

## Test
Upload the same `视频2.mp4` (10.67 seconds, 960x544) used in the V5.5.1 screenshots. Use 5 FPS and threshold 0.30. Compare true model-observed rate against the prior 24/54 = 44.4% baseline. Check orange prediction boxes and whether they drift away from the skier. Only move to segmentation once identity continuity is credible.
