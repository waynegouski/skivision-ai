# SkiVision AI V6.7.7 Identity Lock - diagnostic beta

Complete source based on V6.7.6b. Retains Lite0/Lite2, camera-motion and gate-analysis modules, OpenCV initialization and video-loading fixes.

## New
- Conservative post-filter for global tracking results: reject sudden jumps, especially large vertical changes and box-scale changes.
- Reacquisition is tentative: two nearby candidate observations plus score >= 0.30 are required before marking a recovered box OBSERVED.
- Uncertain interpolated boxes adjacent to rejected detections are suppressed.
- Rejected frames use `MISSING` rather than misleading `OBSERVED`.
- Existing CSV export now reflects the filtered track.

## Regression on the supplied 267-frame CSV
- Frame 65 (12.8s): the abrupt vertical jump is rejected and marked MISSING.
- Frame 86 (17.0s): the flag-area jump is rejected and marked MISSING.
- Frame 128 (25.4s): the abrupt vertical jump is rejected and marked MISSING.
- These are candidate-coordinate regression checks, not proof that every accepted box is the actual skier.
- **This does not guarantee recovery after frame 128.** Better visual identity and camera-motion-compensated object motion are needed to distinguish a skier from a flag in difficult frames.

## Deployment
Upload all files, keeping scripts/build.mjs. Build command `npm run build`, output directory `dist`. Use a Cloudflare Preview branch before replacing main.

## Validation
JavaScript syntax and ZIP integrity checked. CSV replay tested. Cloudflare build and Firefox end-to-end tracking have NOT been validated.
