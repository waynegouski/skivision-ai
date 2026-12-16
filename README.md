# SkiVision AI V6.7.11 - Dual Detector + Camera Motion Diagnostic

Complete standalone Cloudflare Pages diagnostic source (not an incremental patch to the existing V6.7.10 application).

## Included
- Run Lite0 and Lite2 on the same video frames, show cyan and orange boxes simultaneously.
- OpenCV.js ORB/RANSAC Worker estimates background motion between consecutive sampled frames.
- For each Lite2 candidate, compare its center with projected previous-frame Lite2 candidate centers. Residual over **18 analysis pixels** is labeled `INDEPENDENT` (green outline); smaller residual is `BACKGROUND_LIKE` (white outline).
- Export candidate scores, positions, motion residual and diagnostic label to CSV.

## Critical interpretation
- This is **not a validated flag detector or skier tracker**. A nearest-neighbor candidate mismatch, parallax, camera cut, fast movement, or ORB failure can produce misleading residuals.
- A green outline is a motion hypothesis, not proof of skier identity. White does not prove a flag.
- A true flag exclusion algorithm would require stable background landmarks, consistent multi-frame object association and scene-specific validation.
- No double-skier compositing or video export in this diagnostic.
- Code syntax and archive integrity checked, but Cloudflare build and Firefox end-to-end execution are unverified.

## Deploy
Upload the full contents to a preview branch, preserving `scripts/build.mjs`. Cloudflare Pages build command `npm run build`, output `dist`. Do not replace your production `main` branch until tested.

## Test
Upload the current B video, choose 5 FPS and threshold 0.15, run analysis. Compare cyan Lite0, orange Lite2 and green/white motion annotations around the known flag-confusion intervals. Export the CSV and verify whether the correct skier appears in either model's raw detections.
