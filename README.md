# SkiVision AI V6.7.2 - B Skier Multi-View Tracking Beta

This is a full source package based on the actual V6.6.16 JS modules, not the standalone camera diagnostic. All V6.6.16 Lite0/Lite2, global tracking, optical-flow, bidirectional recovery, gate filtering, visual tracking boxes and CSV remain included.

## New
- Optional checkbox: **半山腰多视角补偿**. Uncheck to run the unchanged V6.6.16 tracking pipeline for overhead-video regression.
- `camera-motion.js` estimates conservative adjacent-frame background translation using textured patches, excluding the tracked box and obvious red/blue gates.
- When a frame is MISSING/INTERPOLATED/UNVERIFIED, the new postprocessor checks background-compensated person candidates with adaptive box-size allowance (up to 9x area) and local position gating.
- If no credible candidate exists, it may draw a `CAMERA_PREDICTED` box for at most three samples; this is explicitly **not** a confirmed detection.
- Existing OBSERVED/RECOVERED boxes are not overwritten by the new postprocessor.

## Limitations
- Camera motion here is a coarse 2D translation estimate, NOT a full ORB/RANSAC homography or physical camera rotation. Fast pans, zoom and perspective changes may still fail.
- The new assistance is a conservative experimental layer; it cannot ensure every frame tracks B. Predicted boxes may be wrong and must not be counted as successful detection.
- This package is a tracking diagnostic, not skier extraction, ski equipment, snow spray or double-video compositing.
- Syntax and synthetic motion tests were run. No end-to-end browser test on the new mid-slope footage has been completed.

## Deploy
Use a new GitHub branch `v6.7.2-b-tracking` to preserve the validated V6.6.16 version. Cloudflare Pages build command `npm run build`, output directory `dist`. The build downloads Lite0/Lite2 during build time. Upload all source files, including `camera-motion.js` and `scripts/build.mjs`.

## Validation
1. On the known overhead B video, uncheck multi-view and compare all boxes with V6.6.16. They should be unchanged.
2. On the mid-slope continuous B video, check multi-view and run full analysis.
3. Inspect approaching, passing and moving-away frames. Distinguish OBSERVED, CAMERA_RECOVERED, CAMERA_PREDICTED and MISSING.
4. Do not integrate into skier extraction until green boxes are visually confirmed across the camera pan.
