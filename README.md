# SkiVision AI V5.6.7 Gate Alignment Beta

## Baseline
This is a direct modification of the locally available **V5.6.6 Player UI Beta** source. The player, upload indicators, timeline, independent A/B opacity sliders, 1280x720 canvas, WebM recording and Cloudflare Pages build setup are retained.

## Gate/background alignment improvements
- Mutual ORB matching (B->A and A->B), Lowe ratio threshold 0.76.
- Spatially balanced feature selection using a 4x3 grid, at most 35 features per cell.
- RANSAC homography validation: >=30 inliers, median reprojection error <=3.5 pixels at analysis resolution, x/y inlier coverage >=35%/28%.
- Rejects extreme projective scale and invalid projected corners.
- Keeps per-frame registration and the existing triangular-mesh warp rather than introducing stale transforms.

## Important limitations
- This matches **background features**, not identified gate poles. It can still align trees while leaving a gate offset due to parallax or different camera views.
- Stricter matching can increase rejected frames. If quality degrades, compare with unmodified V5.6.6 on the exact same clips, timestamps, opacity and camera direction.
- Full B video is still overlaid: duplicate gates are possible. No skier-only segmentation, auto gate-crossing synchronization or guaranteed full-duration export.
- Syntax and ZIP integrity checks passed. Browser runtime and visual gate alignment have not been validated.

## Deploy and test
1. Keep a backup of V5.6.6 or use a GitHub preview branch (recommended). Upload all files, preserving `scripts/build.mjs`.
2. Cloudflare Pages build command `npm run build`, output directory `dist`.
3. Test single top-down view and single bottom-up view separately, using the same A/B clips and time offsets as V5.6.6.
4. Inspect beginning, middle and end; compare gate-edge double images and number of successful/rejected frames. Use the opacity controls for diagnostic comparison.
