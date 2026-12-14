# SkiVision AI V5.4.2a HD Rendering Beta

This is the FIRST implementation stage of the V5.4.2 plan, focused on fixing blurry output.

## Implemented
- 1280x720 output canvas and full-resolution sampling of video A; do not upscale the old 480x270 composite.
- 640x360 ORB/RANSAC and MediaPipe analysis. Converts the low-res homography to HD coordinates with S H S^-1 (S=diag(2,2,1)).
- Uses the full-resolution B source when applying the AI mask, then transforms only B's masked pixels onto A.
- Precomputes output frames and plays without AI inference. WebM export is experimental.
- MediaPipe dependency pinned to the published npm version 0.10.35, avoiding the prior ETARGET 0.10.22 error.

## NOT implemented yet
- V5.4.2b: reliable skier-specific cross-frame tracking and missing-mask recovery.
- V5.4.2c: full-duration segment-by-segment encoding, with timestamps/tracking preserved across segments.
- Automatic gate-event synchronization.

## Important limitations
- Analysis is limited to 5 seconds, default 3 seconds at 10 FPS. 1280x720 frames can consume substantial browser memory.
- The generic selfie segmentation model may omit distant skiers, skis, poles, or include other people.
- Output from B has no more detail than its original 960x544 recording.
- The perspective warp uses a piecewise-affine mesh approximation and may show seams. Different camera positions cause parallax.
- Code passed syntax and archive checks; Cloudflare build and browser end-to-end processing remain unverified.

## Deployment
Upload all extracted files to GitHub, preserving `scripts/build.mjs`. Cloudflare Pages build command `npm run build`, output `dist`. Strongly prefer a preview branch because the user's `main` branch deploys to production.

## Test
Upload `410_1923.mov` and `412_9330.mov`. Use A=0, B=0.5, duration=3s, FPS=10, confidence=0.55. Check that the snow and gates from A are visibly sharper than V5.4.1. This does not yet guarantee stable B visibility or full-video output.
