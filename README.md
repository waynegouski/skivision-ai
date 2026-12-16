# SkiVision AI V6.7.10 Dual-Model Color Diagnostic

Complete source based on V6.7.9. Both existing Lite0 and Lite2 models run on every sampled frame. The raw model results are drawn **simultaneously** on the main video preview:

- **Cyan solid boxes:** Lite0 raw person detections.
- **Orange dashed boxes:** Lite2 raw person detections.
- **Green tracking box:** final tracking algorithm selection.
- Each raw box includes its model, index and confidence percent. A checkbox shows/hides raw detections; the frame information reports counts for each model.

This is deliberately a diagnostic visualization, **not a claimed tracking accuracy improvement**. The tracking/fusion algorithms remain unchanged. The goal is to determine whether the correct skier was detected by Lite0, Lite2, both or neither at the moments of track failure.

## Test
Upload the current B video, run full-video detection, inspect the user-observed failure intervals (17-18, 65-67, 86-89 and 128 onward). Compare the cyan/orange raw boxes with the green final selection. If either model detects the correct skier but green selects a flag, the fusion/tracking layer is the likely fault. If neither detects the skier, a different detector or crop strategy is needed.

## Deployment
Upload all extracted files to a GitHub preview branch, preserving `scripts/build.mjs`. Cloudflare Pages: build command `npm run build`, output `dist`. Do not replace the working production branch until verified.

## Validation
JavaScript syntax and ZIP integrity checked. Cloudflare build and browser visual behavior not yet tested.
