# SkiVision AI V5.5 Auto Sync UI Beta

A complete, deployable **auto-background-synchronization prototype**, not the finished V5.5 full-auto skier composite.

## Included
- Polished responsive two-video upload UI and collapsed advanced settings.
- Browser-local OpenCV.js Worker with ORB + RANSAC, initialized using callback-based Emscripten handling (no await on Module thenable).
- Searches sampled early frames of A and B for the earliest reliable shared background view, with progress and quality threshold.
- Allows optional start-time adjustment and diagnostic full-video overlay.
- Cloudflare Pages build command `npm run build`, output directory `dist`. Build fetches OpenCV.js once and serves it from the same domain.

## Not yet implemented
- This earliest common **background** view is NOT automatically verified as the earliest gate-passing event. Repeated gates, panning, parallax and limited common features can cause false matches.
- No YOLO/ByteTrack instance segmentation, ski/pole/snow spray masks, full-duration HD two-skier composite or export in this beta.
- The diagnostic overlay is intentionally full-frame and may show double gates. It must NOT be used as final output.
- Browser runtime has not been end-to-end tested with the user's two videos. Syntax and ZIP integrity are checked.

## Deployment
1. Extract the ZIP.
2. Upload the root files and `scripts/build.mjs` preserving paths to a **test branch** in `waynegouski/skivision-ai`. The user's `main` branch deploys to production, so do not overwrite it before testing.
3. Cloudflare Pages: build command `npm run build`, output directory `dist`, root default.
4. Test model initialization and earliest-common-view search on short videos before considering integration with the existing HD compositor.

## Technical next step
Add automatic gate event detection and skier passage timing, then connect the verified alignment timeline to the known-good 1280x720 single-background compositor.
