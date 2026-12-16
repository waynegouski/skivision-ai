# SkiVision AI V6.6.17 Multi-View Course Diagnostic

Standalone **multi-view course-registration diagnostic**, not a replacement for the current V6.6.17 identity-tracking website.

## Scope
- Upload two DIFFERENT multi-camera test videos A and B. Do not reuse the completed 54-frame skier-tracking test.
- Sample at 0.5-3-second intervals, use OpenCV.js ORB/RANSAC for consecutive-frame cut suspicion and A/B same-time background matching.
- Reset segment labels after suspected cuts. Never reuse a homography across cuts.
- Report inliers, candidate count, reprojection median, suspected cut counts, and export CSV.

## Critical limitations
- Camera-cut detection is heuristic: a fast pan, motion blur, or textureless snow can also cause feature matching to fail.
- Does NOT classify overhead vs uphill/downhill view semantically, nor automatically search different temporal offsets, nor detect gate crossing.
- Same-time matching is only a diagnostic, not full automatic Multi-View synchronization.
- Does NOT include skier detection, two-skier compositing, skis/poles/snow-spray extraction or final export.
- OpenCV official build may lack ORB bindings; the UI reports missing APIs.
- Syntax and ZIP integrity checks passed; actual browser/Cloudflare end-to-end validation has NOT been performed.

## Deploy
Use a separate GitHub branch `multiview-course-diagnostic`, keeping `scripts/build.mjs` in the scripts directory. Cloudflare Pages build command `npm run build`, output `dist`. DO NOT overwrite `main` or the validated identity-tracking baseline.

## Next engineering stage
Run on the new Multi-View footage, inspect suspected cuts and compare matching within the same camera segment. Then implement temporal offset search and per-segment gate geometry checks before any integration into the main app.
