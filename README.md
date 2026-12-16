# SkiVision AI V6.7.8 - Appearance-Based Reacquisition Beta

Complete Cloudflare Pages source, built on V6.7.7. This is a full-video skier detection/tracking diagnostic, not the final two-video composite.

## New
- `appearance-recovery.js`: compares 24-bin RGB histograms, local texture and aspect ratio for candidate boxes against trusted neighboring track boxes.
- Bidirectional anchor check: candidates must be consistent with earlier and later accepted observations where available.
- Spatial gate and detection confidence threshold prevent arbitrary switches to a distant flag.
- Iterative recovery of missing frames; uncertain detections stay `MISSING` rather than being invented.
- The UI reports the number of appearance-recovered frames and remaining missing frames.
- Existing Lite0/Lite2, camera-motion modules, gate analysis and V6.7.6b OpenCV initialization remain in place.

## Important limitations
- This is a **lightweight color/texture re-identification heuristic**, not a learned ReID network or full camera-motion-compensated optical flow.
- Similar-colored flags, strong camera motion and small distant skier boxes can still fool the system.
- The current 267-frame CSV has candidate coordinates but no frame pixels, so it cannot validate appearance matching. Actual video re-analysis is required.
- Recovered boxes must be checked visually, particularly near frames 65, 86 and 128. Do not interpret a higher observed count alone as improved identity accuracy.
- No actual Firefox/Cloudflare end-to-end validation has been performed.

## Checks
- JavaScript syntax check for app.js, appearance-recovery.js and build.mjs.
- Synthetic image regression: reacquires a matching moving red region and rejects a blue flag-only candidate.
- ZIP integrity check.

## Deployment
Upload all extracted files, preserving `scripts/build.mjs`. Cloudflare Pages build command `npm run build`, output directory `dist`. Prefer a Preview branch before replacing main.
