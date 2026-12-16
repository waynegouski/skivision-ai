# SkiVision AI V6.7a Skier Extraction Diagnostic

Based on the user-validated V6.6.16 tracking code. This is a complete Cloudflare Pages source package for an **independent extraction preview**, not a completed two-video composite.

## Preserved
- All V6.6.16 tracking, backward interpolation, gate-aware and final-frame image recovery modules unchanged.
- Lite0/Lite2 detection and existing CSV export unchanged.

## New
- A third preview canvas displays a transparent skier/equipment/snow candidate layer at each sampled frame using the accepted tracking box.
- Heuristic color/dark-equipment selection within the tracking ROI, with a small soft edge dilation.
- Optional bright changing pixels near the skier as a conservative *real-video snow-spray candidate*.
- Per-frame candidate pixel counts. Transparent pixels display black in the preview.

## Limitations
- This is **not** AI instance segmentation. White clothing, light-colored skis/poles and fine spray can be missed. Background, flags or snow may leak into the layer. Camera motion can create false snow candidates.
- The extracted mask is at 640x360 sampling resolution and is not a full-HD deliverable.
- The tracker has been visually validated by the user on the previous 54 sampled frames, but extraction has NOT been browser tested.
- No second video, gate synchronization, homography mapping or WebM output in this diagnostic stage.

## Deploy
Extract all files preserving scripts/build.mjs. Cloudflare Pages build command `npm run build`, output `dist`. Prefer a preview branch so that the validated tracking baseline remains available.

## Test
Upload the same B skier video, run the same 54-frame analysis, then inspect extraction at frames 1, 20, 42, 43, 48, 49, 52 and 54. Check that the person, skis, poles and snow spray appear, while gates and the rest of the slope remain transparent. Do not integrate into the composite before visual review.
