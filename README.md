# SkiVision AI V6.6.20 Lite2-Priority Fusion Comparison

Complete Cloudflare Pages source based on V6.6.18. The validated V6.6.17/18 baseline global tracking, gate modules and MultiView diagnostic remain unchanged.

## New
- `weighted-fusion.js`: matches Lite0/Lite2 detections with IoU > 0.45 before weighted confidence fusion.
- Four controlled experiments: Lite2 weights 50%, 65%, 75% (default), 90%; Lite0 gets the complement.
- A matched candidate receives `(1-w)*Lite0_score + w*Lite2_score`. An unmatched Lite2 candidate gets `w*Lite2_score`; unmatched Lite0 gets `(1-w)*Lite0_score` so unsupported single-model detections are discounted.
- Both models run **once** per frame; all four fusion experiments reuse identical stored detections and compute independent global-track hypotheses.
- Choose the weight from the dropdown after analysis; a light-green test box is overlaid on the original baseline. The baseline track is not overwritten.

## Important limitations
- The comparison uses `globalTrack` for all four weight tests, not the entire original gate-aware/refinement pipeline. This isolates the effect of fusion weights, but is not a full end-to-end tracking comparison.
- No real-video ground-truth identity labels are available, so higher score or more observed boxes does not establish improved accuracy.
- IoU can mismatch overlapping people. A flag incorrectly classified as person can still receive a high Lite2 score.
- No changes to video alignment, person segmentation, skis, poles, snow spray or export.

## Validation
- JS syntax checks passed.
- Synthetic regression checked 50/65/75/90% weights, matched detections, and single-model candidates.
- ZIP integrity checked. Cloudflare build and Firefox actual video tests not yet performed.

## Deployment
Upload extracted files to a GitHub preview branch, preserving `scripts/build.mjs`. Cloudflare Pages: build command `npm run build`, output `dist`. Keep your production `main` intact until real video comparisons pass.
