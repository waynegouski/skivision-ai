# SkiVision AI V6.6.13 Forward / Backward Debug Beta

Complete deployable tracking diagnostic based on V6.6.12. This version deliberately does not alter the accepted tracking boxes. It makes the actual competing forward/backward estimates visible.

## New
- On frames 44–47, draw the forward image-template estimate as a blue dashed box and backward estimate as a purple dashed box over the right-side video frame.
- Show both estimates even when rejected by the appearance-error threshold, as long as a candidate coordinate exists. Such boxes are **diagnostic only**, not reliable tracked skiers.
- Keep original V6.6.8 on the left and V6.6.13 on the right.
- Keep `BIDIRECTIONAL_MATCHED`, `ONE_WAY_TENTATIVE`, and `UNVERIFIED` logic unchanged.
- Preserve V6.6.10's clean frame-43 anchor and the first 42 frame results.

## Purpose
The previous screenshot showed `DIRECTION_CONFLICT` at frames 44 and 46 but did not show where either direction actually searched. Compare the blue and purple boxes with the visible skier and overlapping red gate. This identifies which direction is contaminated before changing matching thresholds or model architecture.

## Limitations
- No automatic position correction in this version. It is a visualization and diagnostic release, not a tracking improvement.
- A blue or purple box may be wrong; do not treat a rejected estimate as a confirmed skier detection.
- Real-video Firefox validation and Cloudflare deployment remain to be done. JS syntax and ZIP integrity were checked.

## Deploy
Extract all files to a preview branch, preserving `scripts/build.mjs`. Cloudflare Pages build command `npm run build`, output directory `dist`. Keep your working main version unchanged until verified.
