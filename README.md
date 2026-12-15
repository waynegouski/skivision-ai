# SkiVision AI V6.4a Snow Spray Review Beta

This complete deployable source package is based on V6.4. It keeps the same ORB/RANSAC worker, Kalman-style tracker, experimental spray mask and A-only HD background.

## New review features
- Direct buttons to inspect sampled frames 8 and 16 without repeated clicking.
- Summary after analysis: frames with nonzero spray candidates, total candidate pixels, maximum per-frame candidates, and exact counts for frames 8 and 16.
- The existing six diagnostic panels, per-frame metrics and CSV remain available.

## Interpretation
- A positive spray count is a *candidate*, not proof of real snow spray. Check the spray mask against B original and the final composite.
- The first frame has no previous B frame, so zero spray candidates is expected.
- A 640x360 frame-difference heuristic without camera-motion compensation can mistake camera motion or snow texture for spray.

## Known limitations
- No automatic semantic snow-spray or ski-equipment segmentation; no guaranteed complete B.
- Up to 5 seconds of diagnostic analysis, not a complete video exporter.
- `vendor/opencv.js` and `vendor/selfie_segmenter.tflite` are not bundled. Cloudflare build downloads them if not present in GitHub and may time out.
- JS syntax and ZIP integrity checks passed. Actual Cloudflare/Firefox end-to-end execution has not been validated.

## Deployment
Upload extracted files to a GitHub preview branch, preserving scripts/build.mjs. Cloudflare Pages build command `npm run build`, output directory `dist`. Compare with V6.4 before merging to main.
