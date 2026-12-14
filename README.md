# SkiVision AI V5.4 Free Precompute Beta

## What changed
- **Two-phase architecture:** first analyze sampled A/B frame pairs with MediaPipe Image Segmenter and ORB/RANSAC Worker, then play without running either model.
- Keyframe results are cached in browser memory; browser uses requestAnimationFrame and HTMLVideoElement playback for a target 30 FPS display.
- The overlay between adjacent keyframes is crossfaded to reduce abrupt popping. This is NOT motion-compensated interpolation; moving skiers can ghost or appear doubled during crossfades.
- Progress bar, cancel button, manual time offset, preview/pause, and WebM recording.
- Video A is always the full background. Video B contributes only its segmentation mask.

## Important limitations
- **This is an experimental precompute/preview architecture, not a verified smooth 30 FPS exported composite.** Actual frame rate depends on browser, video decoding and device.
- AI analysis samples every 0.5 seconds by default. Crossfading sparse person masks does not reconstruct the missing 15 original frames. A future version needs denser masks, optical-flow propagation, or offline rendering of every frame.
- Person segmentation is MediaPipe Selfie Segmenter and may fail on distant skiers, skis or poles. Multiple people may be included.
- Video A and B use a fixed manual offset. No automatic gate-crossing synchronization; parallax may remain.
- Analysis limited to 10 seconds for initial browser performance testing. WebM recording is browser-dependent.
- No server-side video processing, no paid services. The build downloads models at build time; browser runs same-origin assets.
- Code passed syntax and archive checks; end-to-end Firefox validation remains necessary.

## Deploy
Extract all files, preserving `scripts/build.mjs`. GitHub repo `waynegouski/skivision-ai`; recommend preview branch `v5.4-precompute` instead of overwriting `main`. Cloudflare Pages build command `npm run build`, output directory `dist`. Wait for successful deployment before testing.

## Test
Upload `410_1923.mov` and `412_9330.mov`. Use A=0, B=0.5, duration 5s, keyframe interval 0.5s. Wait for analysis completion, then click preview. Compare smoothness with V5.3; check for double images, skier disappearance and gate misalignment. Do not interpret smoother canvas redraw as better segmentation accuracy.
