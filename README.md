# SkiVision AI V5.6.7a Adaptive Alignment Fallback

Based on the complete V5.6.7 source, which itself preserved the V5.6.6 Player UI.

## Improvements
- First attempts strict mutual ORB matching with spatial balancing and RANSAC.
- If strict matching fails, retries the same frame pair with the earlier forward-only Lowe-ratio ORB matching strategy, with bounded but more permissive checks (>=18 inliers, <=4.5 px median error, >=18% horizontal and >=15% vertical coverage).
- Both modes reject non-finite or implausibly scaled homographies. A failed frame is not falsely labeled aligned.
- Automatic initial time search now checks B from -2 to +2 seconds around the user-specified B start, in 0.25-second steps, bounded by video duration.
- Diagnostics distinguish strict success, fallback success, and the reason both failed. The selected B start is shown.
- Retains V5.6.6 player, timeline, independent opacity sliders, 1280x720 preview and WebM experiment.

## Limitations
- This is NOT semantic gate recognition or automatic gate-crossing synchronization. It searches shared background features, not the earliest actual skier crossing.
- Forward-only fallback can introduce incorrect correspondences; thresholds are still checked and the visual gate edges must be reviewed.
- Search only varies B's start around a fixed A start. It cannot guarantee a match for different viewpoints or non-overlapping video sections.
- A high RANSAC inlier count does not prove gate alignment when cameras have parallax.
- Cloudflare build and Firefox video tests have NOT been performed. JavaScript syntax and ZIP integrity are checked.

## Deploy
Extract all files, preserving `scripts/build.mjs`. Cloudflare Pages build command `npm run build`, output `dist`. Prefer a preview branch; `main` updates production.

## Test
Use 418_8693.mov and 416_6293.mov. Start with the same camera direction and time settings used in V5.6.6. Look for strict/fallback mode, inlier count, median error and whether the same gates actually overlap. Compare start/middle/end; do not treat a fallback success as proof of correct gate alignment.
