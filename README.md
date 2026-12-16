# SkiVision AI V6.6.6 Skier-Focused Motion Tracking (experimental)

Complete Cloudflare Pages tracking diagnostic, based on V6.6.5. This is NOT the final two-video composite.

## Targeted fix
- Preserve Lite0/Lite2 detections and V6.6.4 candidate recovery.
- Keep the first 42 tracking frames untouched by the new postprocessor.
- For missing/interpolated frames, use the previous box's colored texture (rather than all snow/gate features) and a velocity-predicted local search.
- Cross-check appearance displacement with pyramidal LK optical flow, reject large disagreements and abrupt jumps.
- Show accepted results as `FOCUSED_TRACKED`; otherwise keep the prior INTERPOLATED or MISSING status rather than claim a successful observation.
- Retain existing CSV output and debugging interface.

## Tests completed
- JavaScript syntax and ZIP integrity checks.
- Synthetic 180x110 sequence with a moving red textured object and a stationary red gate: focused tracker followed +8 pixels per frame (x=45,53,61), with 2 FOCUSED_TRACKED results. This tests motion discrimination in a simplified scene, not real ski footage.

## Limitations
- The original 54-frame ski video has not been run through this V6.6.6 implementation. Actual frame 44-47 and 53-54 accuracy remains unverified.
- The recovered frame-43 box includes part of a gate, so color-template matching can still lock to it. Background/camera motion and occlusion remain failure modes.
- This is not a trained semantic skier mask. A box marked FOCUSED_TRACKED is a motion estimate, not a verified detection.
- No third detector, no two-skier composition, no ski/pole/snow-spray extraction.

## Deployment
Upload all extracted files to a preview branch of `waynegouski/skivision-ai`, preserving `scripts/build.mjs`. Cloudflare Pages build command `npm run build`, output `dist`. Do not replace the working main branch until frames 43-54 are visually checked.

## Acceptance test
Use the same video, 5 FPS and threshold 0.15. Confirm frames 1-42 remain correct. Check whether the new purple FOCUSED_TRACKED boxes actually cover the skier at frames 44-47; inspect frame 53-54 separately. If they remain MISSING, do not count that as a successful recovery.
