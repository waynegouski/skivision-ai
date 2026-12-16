# SkiVision AI V6.5.2 Video Studio (complete website source)

## What changed
- Replaced the six diagnostic views with ONE 1280x720 composite preview.
- Added real WebM video generation, an HTML5 video player with controls, and a download link.
- Complete Cloudflare Pages source package: index.html, style.css, app.js, tracker.js, equipment.js, opencv-worker.js, package.json, scripts/build.mjs.
- Video A is opaque and the sole full-frame background; the aligned, masked B layer is composited over it.
- Analysis runs before video generation. The exporter encodes cached composite frames using MediaRecorder and captureStream(0) requestFrame.

## Important limitations
- **Browser end-to-end recording has NOT been tested.** A JavaScript encoder implementation and visible video player are present, but successful WebM playback is not yet verified.
- Default analysis is 3 seconds at 5 FPS to avoid memory issues. Enter duration 0 for the full common duration, but this may exhaust memory.
- Export is based on actual analyzed samples, not 25/30 FPS full-frame interpolation. MediaRecorder uses real-time timestamps; final duration and timing must be tested.
- Person segmentation remains a generic MediaPipe selfie model. B may disappear, and skis, poles, or snow spray may be missing. Snow candidates are heuristic, not a trained snow model.
- Time alignment remains a manual fixed offset. No automatic earliest-gate synchronization.
- Homography and mesh registration may not align every gate, especially with parallax and camera panning.

## Deploy
Extract all files and upload to GitHub. Preserve scripts/build.mjs path. Cloudflare Pages: build command `npm run build`, output `dist`. Prefer a preview branch instead of replacing a known-good production version.

## Test
1. Load both videos, wait for both OpenCV and MediaPipe ready.
2. Click Analyze and Compose; verify the single canvas shows A+B.
3. Click Generate WebM; verify a video element appears and plays, then download it.
4. Compare generated duration to analysis duration, and inspect B visibility and gate alignment.
