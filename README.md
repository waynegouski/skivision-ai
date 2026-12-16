# SkiVision AI V6.6.8 Gate Sequence Diagnostics Beta

Complete deployable diagnostic site, based on V6.6.7. Preserves Lite0/Lite2, global tracking, candidate recovery, and focused optical flow.

## New functionality
- `gate-sequence.js` detects red/blue flag-colored connected regions in each decoded frame.
- Links plausible same-color flag regions across neighboring frames into temporary gate landmark IDs.
- Records `APPROACHING` and conservative `PASSED_TENTATIVE` events when a reliably detected skier approaches a landmark then moves away in later frames.
- Checks whether predicted/interpolated boxes overlap a previously passed landmark, and labels `GATE_SEQUENCE_WARNING` without changing the box.
- Keeps original OBSERVED/RECOVERED boxes untouched, including the first 42 frames.

## Important limitations
- **This is an experimental temporal gate-ID diagnostic, not a solved gate sequence tracker.** Red/blue connected components may correspond to clothing, gate cloth, or other red/blue objects; camera panning and overlapping gates can cause ID switches.
- A distance-based departure is not definitive proof of a gate crossing. `PASSED_TENTATIVE` must not be interpreted as confirmed gate order.
- No actual position correction is performed for frames 44-47. It intentionally avoids moving the box based on uncertain gate identity. The user previously reported that warnings alone did not improve tracking.
- No automatic skier-gate geometry reconstruction, no verified `ACTIVE/NEXT` progression, no final two-skier composite.
- Syntax and synthetic gate-ID checks passed; actual 54-frame Firefox run and real gate IDs are not verified.

## Tests performed
- Synthetic 5-frame scene with two moving red/blue colored flag regions: temporary IDs remained 1 and 2 across frames.
- JavaScript syntax and ZIP integrity checks passed.

## Deploy
Upload all extracted files to a GitHub preview branch, preserving `scripts/build.mjs`. Cloudflare Pages build command `npm run build`, output directory `dist`. Do not replace the working main branch until frames 43-48 are visually verified.

## Next engineering milestone
Annotate true gate centers and passing order in a short reference clip, then estimate stable course coordinates across camera pans and use them to reject wrong motion tracks. Do not assign semantic PASSED/ACTIVE/NEXT labels without that validation.
