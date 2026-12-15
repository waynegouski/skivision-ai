# SkiVision AI V5.2.1c Fixed - reconstructed deployment source

This is a newly reconstructed V5.2.1c-style frame-locked registration app, NOT a byte-for-byte copy of the original historical ZIP.

## Fixes
- Avoids global `top` identifier conflict that prevented all page JavaScript from running.
- Worker uses Emscripten callback / thenable-safe initialization (no `await cv`).
- Video A and B show explicit metadata/error status and preview frames.
- Each A/B pair is seeked, matched with ORB+RANSAC, and composited before moving to the next pair.
- Pause and end keep the last composite visible.
- Supports optional `vendor/opencv.js` in the repository; if absent, the build tries to download official OpenCV.js at build time.

## Limitations
- The ZIP does NOT bundle the 10+ MB OpenCV.js runtime. The build still depends on the network unless you provide `vendor/opencv.js` with working ORB bindings.
- This is a full-frame 50%-opacity diagnostic overlay, NOT skier-only extraction. Gates can double if alignment is imperfect.
- Frame-locked playback is compute-paced, not 30 FPS.
- No auto gate synchronization or full-video export.
- JavaScript syntax and ZIP integrity are checked; Cloudflare and Firefox runtime tests remain unverified.

## Deploy
Extract all files, preserve `scripts/build.mjs`. Cloudflare Pages build command `npm run build`, output `dist`. Prefer a preview branch before replacing main.
