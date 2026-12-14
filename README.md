# SkiVision AI V5.2.1c Frame-Locked Registration Diagnostic

## Fixes
- Each A/B frame pair is explicitly seeked to matching timestamps and captured together.
- The worker computes ORB + RANSAC homography for THAT frame pair. The exact captured B frame is warped into the exact captured A frame. No stale homography or prior warped frame is used on later video frames.
- Pause and end preserve the last composited frame indefinitely; B does not disappear after one second.
- Top-of-page preview, 0.5-second stepping and current A/B timestamps make middle-of-run issues easier to inspect.
- Keeps the already tested callback-style OpenCV.js Worker initialization and Cloudflare Pages local hosting.

## Important scope
- This is **frame-locked, compute-paced diagnostic playback**, NOT real-time 30 FPS video. Every displayed frame waits for ORB registration and browser video seeking. Playback can be much slower than normal.
- Lucas-Kanade optical flow is NOT implemented. This version removes stale-frame display artifacts first. A future version can add flow after confirming OpenCV.js has calcOpticalFlowPyrLK.
- The B start offset is still manual and fixed. Different camera panning and different gate crossing times may still produce double gates, even with per-frame homography.
- Homography cannot fully correct parallax from different camera positions.
- Full-frame overlay is for diagnosis only, NOT the final single-background two-skier composite. No skier segmentation or export.
- Source passed syntax and archive checks but has not been end-to-end tested in Firefox.

## Deploy
Extract all files to a new GitHub preview branch `v5.2.1c-frame-lock`, keeping `scripts/build.mjs` in its folder. Cloudflare Pages: build command `npm run build`, output `dist`, root default. Do not merge to main until verified.

## Test
Upload `410_1923.mov` as A and `412_9330.mov` as B. Set A=0, B=0.5 seconds. Click Frame-Locked Continuous Registration and compare the same gates at the start, middle, and end. Pause: B should remain visible if that pair matched. If B disappears on a failed match, the status explicitly reports failure and shows A only.
