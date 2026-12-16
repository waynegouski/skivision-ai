# SkiVision V6.6.18 Experimental Identity Patch

This is a targeted replacement module for the deployed V6.6.17 diagnostic, NOT a complete deployable website.

## Replace
- In the GitHub repository root, replace `multiview-tracker.js` with this file.
- Keep `app.js`, V6.6.16 baseline modules, `package.json` and `scripts/build.mjs` unchanged.
- Confirm `scripts/build.mjs` copies `multiview-tracker.js` into `dist`.

## Changes
- Removes the old early preference for a large stationary/near-stationary target by adding a temporal static-position penalty.
- Uses appearance color, center displacement, velocity and bounding-box scale in both forward and backward candidate association.
- Rejects uncertain matches instead of drawing a stationary yellow box indefinitely.
- Maintains the same exported `multiViewTrack(frames, options)` interface and return fields.

## What it does NOT prove
- It does not know which skier is intended, nor can it identify a gate perfectly under camera motion.
- This is not a trained re-identification model or optical flow. Fast camera pans, similar clothing, gates and bystanders can still cause errors.
- The 267-frame V6.6.17 candidate CSV has not been provided; the older V6.6.3 CSV is not a replacement for the new yellow trajectory.
- Syntax and synthetic sanity checks only; browser and real-video accuracy are unverified.

## Regression checks to run
At 5 FPS inspect frames 19-36, 110-111, 143-146 and after 146. Yellow `MV_UNVERIFIED` is preferable to a wrong skier or gate. Compare with unchanged V6.6.16 baseline. Do not overwrite the production version without a rollback commit.
