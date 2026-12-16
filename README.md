# SkiVision AI V6.5.1 - integrated video export for the attached V6.4a app.js

This patch was built from the user's actual uploaded app.js, preserving the six diagnostic views, OpenCV Worker, MediaPipe, Tracker and equipment.js logic.

## Files to update
- Replace repository root `app.js` with the supplied `app.js`.
- Add repository root `video-export.js`.
- Update `scripts/build.mjs` so `video-export.js` is copied to `dist`, e.g. add `'video-export.js'` to the list of static files copied.
- Leave `equipment.js`, `tracker.js`, `opencv-worker.js`, `index.html` and model assets unchanged.

## Usage
1. Open the existing V6.4a/V6.5 page, upload A and B, and run the existing "分析 B 捕捉流程" analysis.
2. Scroll to the new V6.5.1 Generate Comparison Video section.
3. Choose output 5 FPS (original samples) or 10 FPS (repeated frames), click Generate Video, then Download WebM.

## Limitations
- This exports only the frames already produced by the existing diagnostic analysis (currently limited to 1-5 seconds). It does NOT automatically analyze the full video.
- 10 FPS repeats existing samples; it does not increase true motion detail.
- MediaRecorder output duration and browser support need Firefox testing. It is not a frame-accurate offline encoder.
- A remains the opaque 1280x720 background. The existing mapped B layer is overlaid. The B layer may be incomplete or missing on some frames.
- This is an integrated export patch, not a full independent website. The remaining existing repository files must be kept.
