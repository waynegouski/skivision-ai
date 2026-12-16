# SkiVision AI V6.6.2 - Identity-Anchored Global Tracking Beta

This is a COMPLETE standalone Cloudflare Pages tracking test site based on V6.6.1. It does not overwrite or integrate with the working A+B video compositor.

## What changed
- Preserves the full-video Lite0 + Lite2 candidate collection, global dynamic-programming association, bidirectional gap interpolation, frame slider and CSV export.
- Anchors the global track to a plausible, sizeable first-frame detection instead of letting a long-lived small distant candidate dominate the total score.
- Rejects sudden candidate-area collapses below 15% of the initial skier box and abrupt per-link scale changes (>3x for one sampled frame).
- Uses stronger position and size penalties while still allowing turns and short gaps.
- Explicitly labels OBSERVED, INTERPOLATED and MISSING. Interpolation is position-only, not an extracted skier image.

## Actual regression test with the user's V6.6.1 CSV
- Input: 54 sampled frames and 618 recorded person candidates.
- V6.6.1 incorrectly selected a distant 9x15 box at frame 17.
- This V6.6.2 tracker selects the 26x32 candidate at (198,188) in frame 17 and continues on the foreground skier candidate through frame 52 in the recorded data.
- Frames 53-54 remain MISSING under the conservative identity rule. This is safer than claiming an unrelated distant candidate is the skier.
- This is an offline test against recorded candidate coordinates, not a live video/model test. The CSV does not prove every candidate's identity.

## Limitations
- The initial identity anchor can still be wrong when the first frame contains multiple similarly sized people. The 15% area floor may reject a skier who becomes very small late in a different video.
- This version does NOT yet recognize gates, appearance embeddings, person segmentation, skis, poles, snow spray, A/B course alignment or composite WebM output.
- JavaScript syntax, ZIP integrity, DOM references and recorded-candidate regression checks passed. Firefox and Cloudflare deployment remain unverified.

## Deploy and test
Deploy to a separate preview branch or Pages project. Cloudflare Pages build command `npm run build`, output `dist`.
Upload the same B clip, start 0, duration 0, FPS 5, threshold 0.15. Inspect frames 13-20 and 40-54. Do not replace the production compositor until the entire track is visually validated.
