# SkiVision AI V6.6.15 Final-Frame Local Recovery Beta

Complete deployable tracking diagnostic based on V6.6.14. The user verified frames 44–47 BACKWARD_PRIORITY cover the intended moving skier, and frames 1–53 should remain unchanged.

## Change
- Adds `tail-recovery.js`, a conservative image-based recovery pass on the **last sampled frame only** (frame 54 for the current 54-frame clip).
- Uses the prior two reliable boxes (frames 52 and 53) to estimate image-space velocity, then searches a 32-pixel radius around the predicted final position.
- Compares non-white, non-gate-like textured pixels from the previous frame; rejects mean appearance error above 47 or motion deviation above 25 pixels.
- Distinguishes stationary gate-color pixels from moving red clothing using temporal pixel change. Rejects boxes with more than 27% stationary flag-like pixels.
- On success labels the last frame `TAIL_IMAGE_RECOVERED` in green. On failure retains the original result and reports a diagnostic reason.
- All earlier track entries are copied without modifications. Existing Lite0/Lite2, BACKWARD_PRIORITY, gate warnings, and side-by-side comparison remain intact.

## Tests
- Synthetic moving textured object x=30,38,46 near a static red gate: final frame recovered at x=46, appearance error 0, gate ratio 0.
- The two earlier track entries remained value-identical.
- JavaScript syntax and ZIP integrity checks passed.

## Limitations
- The original ski video frame pixels were not available in this execution session, so frame 54 recovery is NOT validated on real footage.
- A moving flag or camera pan can defeat the stationary-color filter. A red skier with little non-flag-colored texture may be rejected.
- This is not a final two-skier composite or skier segmentation model. No skis, poles, or snow spray extraction.

## Deployment
Upload all extracted files to a preview branch of `waynegouski/skivision-ai`, preserving `scripts/build.mjs`. Cloudflare Pages build command `npm run build`, output `dist`. Keep known-good V6.6.14 on main until frame 54 is visually verified.

## Acceptance
Frames 1–53 should be unchanged. Frame 54 should show `TAIL_IMAGE_RECOVERED` only when local image evidence supports the predicted position. If it stays `GATE_OCCLUDED`, that is an honest failed recovery, not a successful detection.
