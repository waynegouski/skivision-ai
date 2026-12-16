# SkiVision AI V6.5 equipment.js patch

This is a **single-file replacement patch**, not a complete website deployment package.

- Replace only `equipment.js` in your existing V6.4a/V6.5 GitHub repository.
- Preserve existing `app.js`, `tracker.js`, `opencv-worker.js`, `index.html`, and Cloudflare build settings.
- The exported `enhanceSkierMask(personMask, frame, box, previousFrame, width, height, opts)` API is unchanged.
- The module has no imports or model initialization.
- The enhancement detects nearby bright, changing pixels from the real B frame and blends them with partial opacity. It does not synthesize snow.
- It is a heuristic without camera-motion compensation, so gates, moving background, or camera pans can still cause false positives. Skis and poles may remain missing.
- JavaScript syntax and ZIP integrity were checked, but Firefox end-to-end behavior was not verified.
