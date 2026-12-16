# SkiVision AI V6.6.11 Clean Anchor Propagation Beta

Complete Cloudflare Pages tracking diagnostic based on V6.6.10. This is not a two-skier composite.

## What changed
- Preserve frames 1–42 and the V6.6.10 frame-43 CLEAN_ANCHOR.
- The previous V6.6.10 pipeline computed turn-aware cubic interpolation before the frame-43 anchor was repaired. When image matching failed, it displayed the stale interpolation. V6.6.11 explicitly replaces those stale boxes for frames 44–47.
- For each of frames 44–47, use a CLEAN_ANCHOR-seeded forward color/texture match and an independent backward match from frame 48's trusted detection.
- Accept `ANCHOR_PROPAGATED` only when both image matches pass a mean-color-error limit of 49 and agree within 18 analysis pixels.
- Use a velocity prediction for local search. Successful frames update the next frame's reference.
- If image evidence fails, mark `UNVERIFIED` with **no box** rather than display the known-bad old interpolation. The per-frame UI reports the rejection reason and forward/backward errors.
- Keep left/right comparison (V6.6.8 baseline vs V6.6.11) and the same Lite0/Lite2 detectors.

## Verification
- JavaScript syntax and ZIP integrity checked.
- Synthetic moving textured object near a stationary red flag, moving 8 pixels per frame: frames 2–5 were ANCHOR_PROPAGATED at x=48.5, 58.5, 65.5, 73.5, compared with expected x=48, 56, 64, 72. Both anchors were preserved.
- Actual Firefox video frames 44–47 were NOT run in this environment. The synthetic result is not proof that the real skier will be tracked.

## Limitations
- Color-template matching may still be contaminated by flag pixels, occlusion or camera motion. If the appearance match fails, `UNVERIFIED` is expected and intentionally shows no box.
- Frame 53–54 recovery is unchanged in this version. No third detector or automatic gate order.
- No skier segmentation, ski/pole/snow-spray extraction or final two-skier video composite.

## Deploy
Upload all extracted files to a GitHub preview branch, preserving `scripts/build.mjs`. Cloudflare Pages build command `npm run build`, output directory `dist`. Keep your working main branch until frames 43–48 are visually verified.
