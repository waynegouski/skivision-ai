# SkiVision AI V6.5.9 Target Association + Segmentation Recovery Beta

## Provenance
This is a **complete reconstructed beta** using the previously established V6.5.8 functional architecture and requirements. The original V6.5.8 ZIP was not mounted in this execution session, so this package is **not a byte-for-byte patch of that archive**. Do not assume identical behavior outside the specifically listed functions.

## New behavior
- Person detector candidates scored using detection confidence, bounding-box IoU, center distance, and size ratio.
- Second-pass IoU association if the distance gate rejects every candidate.
- Conservative single-person reacquisition after 15 missed analyzed frames.
- Candidate is committed to the track only if its segmentation has at least 12 pixels with alpha > 100.
- Empty segmentation triggers one larger-crop retry (1.6x) without immediately committing the candidate.
- Per-frame reasons and scores in the diagnostic slider; aggregate detected/segmented/registration/reacquisition statistics.

## Preserved product controls
A start 0 seconds, B start 0.5 seconds, duration 3 seconds (0 means full common duration), FPS 5 (range 2-15), confidence 0.4, 1280x720 A-only opaque background, ORB/RANSAC mapping, three diagnostic panels, WebM generation and HTML5 playback/download.

## Limitations
- No independent skier re-identification model or optical flow. A wrong candidate can still be chosen after prolonged loss.
- Cropped generic selfie segmentation can miss skis, poles, lower body and real snow spray. Snow spray extraction is not implemented in this diagnostic beta.
- Frame caching can exhaust memory on long videos. WebM uses browser MediaRecorder with real-time pacing; exact output duration and frame rate are not guaranteed.
- No automatic earliest-common-gate synchronization.
- JavaScript syntax, DOM ID references and ZIP integrity were checked. Cloudflare build, model downloads, Firefox execution and actual frame 117-130 behavior have NOT been validated.

## Deployment
Upload extracted files to a GitHub **preview branch**, preserving `scripts/build.mjs`. Cloudflare Pages build command `npm run build`, output directory `dist`. Do not replace the known-working production branch before the preview passes.

## Test
Use the same A/B clips, start times, duration and FPS as V6.5.8. Inspect frames 117-130: whether distance rejection decreases, whether frame 124 segmentation retry succeeds, whether any wrong target is selected, and whether B remains visible without copying gates.
