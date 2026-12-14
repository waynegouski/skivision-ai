# SkiVision AI V5.3 - AI Person Segmentation Beta

## What changed
- Replaces V5.2.3 motion-only extraction with **MediaPipe Image Segmenter**, using a selfie person/background model.
- The image segmenter runs on sampled B frames; its person confidence mask is warped into A's coordinates using the existing ORB + RANSAC Worker.
- Only video A is used as the full-frame background; B contributes pixels where the AI person mask is confident.
- Keeps compute-paced frame locking, manual A/B time offset, pause/freeze, and WebM recording.

## Limitations
- This is **semantic person segmentation**, not skier-specific instance segmentation. Multiple people may be included, and the centroid continuity filter is only a weak heuristic.
- A selfie-oriented model may fail badly on distant skiers, skis, poles, helmets and snow spray. Mask confidence is adjustable (initial 0.55). No claim of complete equipment extraction.
- MediaPipe segmentation runs synchronously on the browser main thread per sampled frame. Firefox may become slow; test with short clips.
- Time alignment remains manual. No automatic gate-crossing synchronization.
- The output is WebM recorded at processing speed, not guaranteed real-time 30 FPS.
- This package has passed JavaScript syntax and ZIP checks but NOT browser end-to-end validation.

## Cloudflare Pages build
- GitHub repository: `waynegouski/skivision-ai`.
- **Recommended**: create a preview branch `v5.3-ai-segmentation`, preserving the last known-good V5.2.1c on main.
- Upload all files with `scripts/build.mjs` in the scripts folder.
- Build command: `npm run build`; output directory: `dist`; root directory default.
- Cloudflare build installs `@mediapipe/tasks-vision`, downloads pinned OpenCV.js and the official selfie segmenter model at build time, then hosts all assets from the same Pages domain.
- Verify browser initialization, test `410_1923.mov` and `412_9330.mov`, and only then consider merging.

Official docs: https://developers.google.com/edge/mediapipe/solutions/vision/image_segmenter/web_js
