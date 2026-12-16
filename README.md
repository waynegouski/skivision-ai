# SkiVision AI V6.6.17 Multi-View Identity Diagnostic

Based directly on the user-provided V6.6.16 source files. **The original V6.6.16 tracking modules are copied unchanged.**

## New
- Experimental multi-view identity hypothesis in `multiview-tracker.js`: choose a clear, relatively large person candidate anywhere in the video as an anchor, then associate detections forward and backward using color appearance, scale and motion.
- Display its candidate track as **yellow dashed MULTIVIEW TEST** boxes, alongside the original V6.6.16 baseline. Yellow boxes are not automatically considered correct.
- Firefox video seek: one retry after 350 ms, 6.5-second timeout per attempt and error timestamps.
- Original V6.6.16 final-frame diagnostic remains.

## Important limitations
- This is an **experimental identity diagnostic**, not a validated solution for the three-view `385_4300.MP4` clip. An automatic large-person anchor may be a bystander or another skier.
- Camera pan compensation and robust re-identification are not yet implemented. The clothing-color signature can be distorted by light, snow and distance.
- The V6.6.16 pipeline has hardcoded recovery anchors near frame 42. Those remain intact to avoid regressing the previously validated 54-frame clip; they are not automatically correct for a new clip.
- At 2 FPS the detector can miss rapid turns. Higher FPS might trigger Firefox decode/seek errors.
- No segmentation or two-skier composite in this diagnostic build.

## Deployment
Upload all files preserving `scripts/build.mjs`. Cloudflare Pages build command `npm run build`, output `dist`. Prefer a preview branch; do not replace the validated `main` without a rollback point.

## Test
Analyze `385_4300.MP4` at 2 FPS and threshold 0.15. Compare the original V6.6.16 boxes against the yellow MULTIVIEW TEST candidate in downhill, level and uphill views. Record the first wrong frame, whether the yellow box selected another skier/gate, and the chosen anchor frame. Do not call the new algorithm validated until those frames have been visually checked.
