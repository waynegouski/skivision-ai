# SkiVision AI V6.5.10: end-of-run tracking patch

This is a targeted replacement for `tracking.js` from V6.5.9, NOT a complete website. The prior V6.5.9 ZIP is present in conversation history but its bytes were not mounted in this execution environment; therefore the rest of the working website has not been changed or reconstructed.

## Change
- More conservative velocity smoothing and a five-detection median area for target size changes.
- After 5 consecutive lost analyzed frames, try reacquiring a single plausible person candidate instead of waiting 15 frames.
- Keeps the existing SkierAssociator API (`reset`, `propose`, `commit`, `fail`, `stats`) to avoid modifying `app.js`.
- Does not synthesize skier pixels. Does not change the A/B timing, FPS, duration, background alignment, segmentation, snow extraction, or WebM export.

## How to test
1. Back up the working V6.5.9 GitHub commit.
2. Replace only the repository-root `tracking.js` with this file; the existing V6.5.9 build already copies `tracking.js`.
3. Deploy to a Cloudflare Pages preview branch.
4. Compare the same video and settings with V6.5.9, especially after the last gate and at the video end.
5. Inspect the frame status. If `SEGMENTATION_EMPTY` persists, this tracker-only change cannot fix it; segmentation retry/model quality must be addressed in `app.js`.

## Validation
JavaScript syntax and ZIP integrity checked. No Cloudflare build or Firefox real-video verification. This patch may improve recovery but may also select a wrong person when there is only one unrelated candidate.
