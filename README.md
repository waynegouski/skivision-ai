# SkiVision AI V6.7.3 - Multi-Hypothesis Identity Re-selection Beta

Complete deployable tracking diagnostic built directly from V6.7.2 and retaining the V6.6.16 baseline branch.

## Changes
- In multi-view mode, remove the fixed 42nd-frame recovery/anchor assumptions used for the old overhead clip.
- Build multiple full-video candidate trajectories from Lite0/Lite2 detections instead of committing to the first large/high-confidence person.
- Link candidates with position, approximate background translation, scale change, confidence, and overlap; reward sustained approach/passing size variation.
- Re-evaluate the entire identity path; previously OBSERVED boxes are not automatically protected in multi-view mode.
- Only interpolate gaps of 1-2 missing samples between observed endpoints; otherwise show MISSING. No hallucinated skier box beyond last confirmed detection.
- Multi-view checkbox OFF follows the old V6.6.16 pipeline for regression comparison.

## Limitations
- The camera-motion estimate is a coarse 2D patch translation, not full homography or physical camera rotation.
- The heuristic global scorer can still select the wrong person, especially when another candidate has a stronger approach/passing pattern.
- No appearance re-identification model is included. It is NOT guaranteed to keep B through all frames.
- This remains a tracking diagnostic, not a skier/gear/snow-spray extractor or dual-video compositor.
- Code syntax and a synthetic two-track regression were checked. Browser runtime and real mid-slope footage have NOT been validated.

## Deploy
Upload all extracted files to a GitHub preview branch `v6.7.3-identity-reselect` preserving `scripts/build.mjs`. Cloudflare Pages build command `npm run build`, output `dist`. Do not replace the V6.6.16 known-good main version before validating.

## Test
1. On the original overhead clip, uncheck multi-view mode and compare V6.6.16 frames.
2. On the mid-slope clip, check multi-view mode and analyze all frames at 5 FPS.
3. Check which candidate is selected at the first reliable frame, near camera passage, and during retreat. Inspect identity switches rather than just detection count.
4. Export CSV. If the wrong person is still selected, the next step is explicit appearance re-identification or a one-time reference box, not further blind threshold lowering.
