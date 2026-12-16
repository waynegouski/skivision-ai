# SkiVision AI V6.5.1 - Video Preview and WebM Export Patch

Based on the user's uploaded V6.4a `app.js` (not a generic previous version).

## What it adds
- A visible Generate Video section appended to the current page.
- A 1280x720 composite canvas and a **real HTML5 video player with playback controls** after encoding.
- Generate, Cancel, Download WebM buttons and progress display.
- Reuses the exact analyzed frames: A is opaque, mapped B layer is drawn over A. Keeps the six existing diagnostics.

## Deploy these files
1. Replace root `app.js` with this `app.js`.
2. Add root `video-export.js`.
3. In your existing `scripts/build.mjs`, add `video-export.js` to the list of files copied to `dist`. Do not replace other build settings.
4. Do not change `index.html`, `equipment.js`, `tracker.js`, `opencv-worker.js`, `style.css`, or MediaPipe assets.

## Test
Upload A and B, run `分析 B 捕捉流程`, scroll to the new V6.5.1 Generate Video section, click Generate Video. The encoded WebM should appear in a video player. Test playback, then Download WebM.

## Limitations
- Exports only the existing analyzed diagnostic duration (1-5 seconds). It does NOT process the full ski run.
- 10 FPS duplicates existing 5 FPS samples, not genuine new frames.
- MediaRecorder uses real-time timestamps; the encoded duration and browser support need testing.
- Existing segmentation gaps remain, so B may be missing in some frames. Snow spray is only what the existing layer extracted.
- JavaScript syntax and ZIP checks passed, but Firefox end-to-end export is not validated.
