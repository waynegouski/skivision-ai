# SkiVision AI V5.6.3 Gate Alignment Improvement Beta

## Baseline provenance
This package is based on the locally available **V5.6.4 Adaptive Overlay** source, which preserves the V5.6.3 full-frame ORB/RANSAC + triangle-mesh overlay architecture. It is **not a byte-for-byte modification of the historical V5.6.3 commit**. The exact original V5.6.3 source was not available locally. The goal is to restore and improve the matching behavior the user liked in V5.6.3.

## What changed
- **Mutual ORB matching**: only B->A and A->B correspondences that agree are retained.
- **Spatially balanced feature selection**: 4x3 grid, up to 35 correspondences per cell, to reduce reliance on a small region of trees, a skier or a single gate.
- **Stronger RANSAC checks**: at least 30 inliers, median reprojection error <=3.5 analysis pixels, x coverage >=35%, y coverage >=28%.
- **Perspective plausibility check**: rejects invalid corner transforms and extreme area scaling.
- Keeps full-frame A/B overlay, HD A canvas, triangle-mesh warp, opacity controls, frame-by-frame precompute, WebM experiment, and thenable-safe OpenCV Worker loading.

## Honest limitations
- This is **background feature alignment, not semantic gate recognition**. A high inlier count does not prove every gate aligns.
- Mutual matching is stricter and may reject frames that the earlier version accepted. If it rejects too many frames, compare with the baseline instead of blindly relaxing all thresholds.
- Different camera positions, panning, parallax and unmatched gate times can still cause double gates. Full B is overlaid, so its gates remain visible.
- No automatic gate-crossing time sync, person segmentation or guaranteed full-length export.
- JavaScript syntax and ZIP checks passed; Firefox/Cloudflare end-to-end validation has NOT been performed.

## Deploy
Extract all files to a GitHub preview branch, preserving `scripts/build.mjs`. Cloudflare Pages build command `npm run build`, output `dist`. The user's `main` branch deploys to production, so do not overwrite it before comparison.

## Test
Use the same A/B clips, camera direction and time offsets as V5.6.3. Compare 3 checkpoints (start/middle/end) separately for top-down and bottom-up views. Record successful frame count, rejected frame count, inlier count, median error and whether the same red/blue gate edges overlap. Do not compare different viewpoints in the first test.
