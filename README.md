# SkiVision AI V6.6.10 Clean Skier Anchor Beta

Complete deployable tracking diagnostic based on V6.6.9. This is not a two-skier composite.

## Targeted repair
- Preserve all V6.6.9 tracking results for frames 1–42.
- Build the reference appearance template from the tight OBSERVED frame-42 box, not the oversized frame-43 RECOVERED box containing a red gate.
- Exclude saturated red/blue flag-colored pixels, nearly white snow and low-texture pixels from the template.
- Predict frame-43 search center from the previous two boxes and match actual image pixels in a local ±38px search.
- Keep frame-42 reliable width/height for the new frame-43 box rather than inheriting a 50x55 contaminated candidate.
- Accept a CLEAN_ANCHOR only when image error is <=48 and the new box remains within 60px of the recovered candidate center. Otherwise retain RECOVERED and report a diagnostic reason.
- Pass CLEAN_ANCHOR into the existing bidirectional image matching for frames 44–47.
- Display original V6.6.9 vs V6.6.10 side by side.

## Tests completed
- JavaScript syntax and ZIP integrity.
- Synthetic image test with a textured moving target and a nearby static red gate: frame-43 clean anchor x=52, width=22, compared with original contaminated width=55; no synthetic regression in the anchor.

## Important limitations
- No actual 54-frame ski video was available in this execution environment for pixel-level validation. The screenshot supports the contaminated box diagnosis but does not prove this new algorithm will find the real skier.
- Red ski clothing may also be excluded by the flag-color heuristic. This may cause insufficient texture and a conservative fallback.
- This does not implement semantic gate sequence, full skier instance segmentation or final dual-video composition.
- Frames 44–47 can still be INTERPOLATED if forward/backward image matching fails. Do not report that as successful tracking.

## Deployment
Upload all extracted files to a GitHub preview branch, preserving `scripts/build.mjs`. Cloudflare Pages build command `npm run build`, output directory `dist`. Do not replace known-good main until real-video verification.

## Acceptance test
Use the same video, 5 FPS and threshold 0.15. Inspect frames 42–48 in both panels. Frame 42 must be identical. Frame 43 should show a smaller green CLEAN_ANCHOR box around the skier without the red gate. Frames 44–47 should only change to cyan IMAGE_MATCHED if actual image evidence supports the new position. Review frames 53–54 separately.
