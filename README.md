# SkiVision AI V6.7.1 Camera Motion Diagnostic

Complete Cloudflare Pages deployable source for **Phase 1 of V6.7**.

## Purpose
Analyze one continuous video shot by a photographer standing mid-slope and rotating the camera to follow a skier approaching, passing and moving away. Estimate adjacent-frame background homography to distinguish camera image motion from skier motion in a future tracker.

## Features
- Single local video upload, adjustable sampling interval (default 0.4 seconds).
- ORB + BFMatcher ratio test + RANSAC homography on adjacent frames.
- Median reprojection error, number of inliers, approximate background shift in analysis pixels and apparent scale change.
- Previous/current sample preview, progress and CSV export.
- OpenCV.js hosted locally on Cloudflare Pages after build-time download.

## Limitations
- This is **not** V6.7.2 integrated skier tracking. V6.6.16 tracking remains unchanged.
- Homography is image-to-image geometry, NOT a direct physical camera rotation measurement.
- Frame pairs with few features, significant parallax, occlusions or fast panning can be rejected or return misleading results. RANSAC inlier count alone is not proof of correct gate alignment.
- No automatic semantic classification into overhead/level/uphill views; no skier identity or video compositing.
- Code syntax and ZIP checks passed; Firefox/Cloudflare end-to-end execution has NOT been verified.

## Deploy
Extract all files, keeping `scripts/build.mjs` in its folder. Use a preview branch `v6.7.1-camera-motion` rather than replacing the user's validated production version. Cloudflare Pages build command `npm run build`, output directory `dist`, root repository root.

## Test
Upload a new mid-slope continuous camera-pan video. Begin with 0.4-second interval, minimum 25 RANSAC inliers and 4-pixel median error. Inspect rows around the skier passing the camera; export CSV and check for reliable transformations across viewpoint changes. Only after validation should these transforms be fed into the V6.6.16 identity tracker.
