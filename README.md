# SkiVision AI V5.5.1 Spatial Alignment Fix

## Fixed
- OpenCV Worker returns the B-to-A 3x3 RANSAC homography and median inlier reprojection error.
- Earliest-common-background search requires at least 35 inliers, >55% inlier ratio and <=4 px median reprojection error (initial thresholds).
- Diagnostic preview now warps video B into video A coordinates with a triangular mesh approximation, instead of overlaying the two unaligned full frames.
- When A/B timestamps are manually changed, the homography is recalculated for that pair.

## Limitations
- This is an **aligned full-frame debug overlay**. It is not the final A-background plus segmented B-skier composite. Double gates can still occur from parallax, different camera viewpoints, or incorrect common-frame selection.
- Matching the earliest common background view is not proof of the earliest common gate-passing event.
- No dynamic registration across the whole video, automatic gate event detection, skier extraction or export in this build.
- Code passed syntax and ZIP checks but has not been end-to-end verified in Firefox.

## Deploy
Extract all files and upload to a GitHub preview branch, preserving `scripts/build.mjs`. Cloudflare Pages build command: `npm run build`, output directory: `dist`. Do not replace your known-good `main` until the preview is verified.

## Test
Upload your two ski videos, click Find earliest common view, then inspect whether static gate edges overlap better than V5.5. Toggle the aligned debug overlay. If the camera changes from uphill to downhill view, expect to need per-frame registration in the next phase.
