# SkiVision AI V5.6.3 Dynamic Full-Video Overlay Test

This is a standalone Cloudflare Pages beta to test the user's preferred **full-video overlay**, not person segmentation.

- Video A is drawn opaque at 1280x720.
- Every sampled A/B pair is registered with OpenCV.js ORB + RANSAC, and B is warped to A using a triangular projective mesh.
- B opacity slider 0-100%, with presets 70%, 85%, 100%. Default 70%.
- Precompute frames, then preview and optionally record WebM. Frame stepping allows inspection.
- No MediaPipe/YOLO model; no person segmentation. This retains all of B, including its gates, snow and skier. **Double gates and ghosting may occur** if registration or parallax is imperfect.
- Manual A/B start offset remains. Default 0.5 seconds is only a test assumption.
- Limited test duration (1-15 seconds) and 5/10/15 FPS to manage browser memory; not full-length guaranteed.
- OpenCV.js is fetched at Cloudflare BUILD time, then hosted from the same Pages domain.

## Deploy
Extract all files, preserving `scripts/build.mjs`. Cloudflare Pages build command `npm run build`, output directory `dist`. Use a preview branch first. If you deploy to `main`, it replaces the live site.

## Suggested test
Upload `410_1923.mov` and `412_9330.mov`, A=0, B=0.5, duration=5 seconds, 5 FPS. Compare B opacity at 70/85/100 and inspect double gates. Increase duration only after confirming browser memory and registration quality.

## Validation status
JavaScript syntax and ZIP integrity checked. No live Firefox/Cloudflare end-to-end verification yet.
