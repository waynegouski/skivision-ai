# SkiVision AI V5.6.4 Adaptive Overlay (Reconstructed Beta)

## Important provenance
This is a **complete deployable reconstruction** of the agreed V5.6.3 Dynamic Overlay behavior, not a byte-for-byte patch of the six earlier attached V5.6.3 files. Those original attachments were not available to the current file environment. Do not assume unrelated V5.6.3 implementation details were preserved. Compare with the existing GitHub version and deploy to a preview branch first.

## Features
- Full-video A/B overlay without person segmentation; preserves both skiers, skis, poles, and snow spray as pixels from their original video frames.
- Video A is always the 1280x720 opaque reference. Video B is warped with ORB/RANSAC and a 12x12 piecewise-affine approximation of Homography.
- A Only / Overlay / B Only controls, 0-100% B opacity, quick 70/85/100% presets. Changes redraw cached frames without reanalysis.
- Worker checks minimum 30 inliers, median reprojection error <=4 pixels, spatial inlier coverage >=30% horizontally and >=25% vertically, and a 100-pixel frame-to-frame transform jump limit.
- Manual A/B start times both default to 0. This is NOT automatic event-based time synchronization.
- Pre-analysis and frame-cache playback at selectable 5/10/15 FPS, maximum 10 seconds. Experimental WebM recording.

## Known limitations
- No reliable person extraction. B background and flags are included in the overlay and can double, especially with camera parallax.
- Processing 1280x720 A/B canvases per frame can consume substantial memory. Begin with 3 seconds at 5 FPS.
- Not true 30 FPS video processing; source sampling is 5/10/15 FPS. Playback is limited by analysis FPS.
- The mesh warp can show triangle seams. RANSAC can fail on moving or low-texture scenes. On failed matches, B is hidden for that frame.
- OpenCV.js is fetched at Cloudflare build time unless a verified local `vendor/opencv.js` is supplied. The official build must expose ORB/BFMatcher/findHomography.
- Browser runtime and Cloudflare build have not been end-to-end tested in this environment. JS syntax, ZIP integrity and internal file references have been checked.

## Deploy
1. Extract ZIP, preserve `scripts/build.mjs` path.
2. Upload to a new GitHub branch `v5.6.4-adaptive-overlay` in `waynegouski/skivision-ai`. Do NOT overwrite main before browser validation.
3. Cloudflare Pages build command `npm run build`, output directory `dist`, root repository root, Node >=18.
4. Check build logs for `V5.6.4 build complete`, then check Preview URL.
5. Test OpenCV Worker status, upload two videos, analyze 3 seconds at 5 FPS, switch A/Overlay/B and adjust opacity. Check WebM playback and alignment before merging.

## Next steps
For reliable 30 FPS, replace sampled-frame cache with time-accurate video decode and per-frame/optical-flow transforms. For reliable single-gate composition, an independent skier foreground mask would be required; that is deliberately excluded from this transparency-first beta.
