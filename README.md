# SkiVision AI V5.4.2c Full Run & Snow Spray Beta

## Included
- Same-origin Cloudflare Pages app with OpenCV.js ORB/RANSAC and MediaPipe person segmentation.
- Full **common available duration** from user-selected A/B start times (no fixed 5-second analysis cutoff).
- 1280x720 A background, 640x360 matching and segmentation, mapped to HD coordinates.
- Five-second chunks for processing/progress; tracking-related gray-frame and centroid state retained across chunks.
- Conservative experimental snow-spray augmentation from actual B video pixels: bright, changing pixels near the detected person, with soft alpha. No generated snow.
- Basic centroid jump rejection to avoid abrupt person switches; rejected masks can still make B disappear.
- Precomputed canvas-frame playback and experimental WebM recording.

## Important technical limitations
- **This is a beta, not a verified complete full-length exporter.** It processes the full common timeline at user-selected 5-15 FPS but caches all output frames in memory; true streaming encoding and guaranteed full-duration export are NOT implemented. Longer runs may exhaust memory or crash.
- Snow spray extraction is heuristic and uses uncompensated adjacent B-frame brightness differences within a region around the person. Camera movement can create false positives; skis and poles may remain missing.
- Generic selfie segmentation is not a skier-specific instance segmentation model. Multiple people, far skiers and equipment can be mishandled.
- The A/B time offset is fixed and manual. No automatic gate-crossing alignment. Parallax remains possible.
- The package passed JS syntax and ZIP checks, NOT Firefox end-to-end processing or Cloudflare build verification.

## Deployment
Upload all extracted files to GitHub `waynegouski/skivision-ai`, preserving `scripts/build.mjs`. Strongly prefer a test branch; the user's main branch deploys to production automatically. Cloudflare Pages build command: `npm run build`, output directory: `dist`.

## Suggested test
Upload `410_1923.mov` (A) and `412_9330.mov` (B), A start 0, B start 0.5. Expected available duration approximately 10.78 seconds, subject to decoded frame availability. Start at 5 FPS to reduce memory, then 10 FPS. Check displayed processed frame count, B visibility, snow spray, gate duplication and exported WebM duration. Do not interpret an experimental WebM as validated until playback duration is checked.
