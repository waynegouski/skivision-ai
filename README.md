# SkiVision AI V6.6.16 - Final Frame Candidate Diagnostics

This is a **complete deployable diagnostic source package**, based on V6.6.15. The existing global tracking, backward priority, gate handling, image-guided recovery and final-frame local recovery remain unchanged.

## New in V6.6.16
- On the last sampled frame, draw every actual detector candidate in dashed yellow/orange rectangles, with confidence scores C1, C2, etc.
- Show the final-frame recovery decision (e.g. `RECOVERED`, `MISSING_REFERENCE`, `GATE_CONTAMINATION`, `MOTION_CONFLICT`) directly in the frame information.
- Distinguish the selected trajectory from detector candidates; a candidate is not proof of correct skier identity.
- No changes to frames 1-53 or to the recovery acceptance thresholds.

## Why this is useful
The user visually verified the skier in the late frames even when the tracker reports `MISSING`. We need to determine whether the correct skier is present among detector candidates, or whether the image-based recovery itself rejected the true location. Lowering thresholds blindly can switch to a gate or another skier.

## Test
1. Deploy on a preview branch; do not replace the validated production site.
2. Upload the same skier video and run full-video analysis.
3. Move the slider to the final frame (54/54 in the prior clip).
4. Inspect the selected box, dashed candidate boxes and `FINAL` reason.
5. If none of the candidates covers the skier, a stronger detector or local image search is required. If a candidate does cover the skier, investigate identity scoring.

## Verification status
JavaScript syntax and ZIP integrity checks passed. Actual Firefox behavior and correct last-frame identity have **not** been validated.
