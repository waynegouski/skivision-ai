# SkiVision AI V6.6.14 Backward-Priority Tracking Beta

Complete deployable tracking diagnostic based on V6.6.13. The user visually verified that the purple BACKWARD boxes in frames 44–46 follow the skier, while the blue FORWARD boxes are distracted by the nearby gate.

## Targeted change
- Preserve all existing Lite0/Lite2 detection, global tracking, clean frame-43 anchor, and frame-48 reliable detection.
- When forward and backward image estimates disagree at frames 44–46, prefer BACKWARD only if its appearance error is <=55, its distance to the frame-48 anchor is plausible (<=58 pixels per remaining frame), and the anchor size ratio is <=3.
- Mark the chosen box `BACKWARD_PRIORITY` in purple and record both directional errors and the conflict gap.
- Keep the original bidirectional fusion when estimates agree within 18 pixels.
- Leave frames outside 44–46 unchanged by this new conflict rule. Reject unreliable backward estimates as UNVERIFIED rather than blindly accept them.
- Keep the side-by-side comparison and both diagnostic FORWARD/BACKWARD dashed boxes.

## Limitations
- The backward preference is informed by this specific clip's visual test. It is not a general guarantee for arbitrary videos.
- No actual source video was run end-to-end in the code environment. Browser validation is still required.
- The implementation is a tracking diagnostic, not a complete two-skier composite, skier segmentation or gate synchronization product.

## Deploy
Upload all extracted files to a GitHub preview branch, preserving `scripts/build.mjs`. Cloudflare Pages build command `npm run build`, output `dist`. Keep the working main branch until frames 43–48 are verified.

## Test
Use the same ski video at 5 FPS and threshold 0.15. Frames 44–46 should show a purple BACKWARD_PRIORITY final box when the checks pass. Confirm it follows the skier, not the near red gate. Frame 47 should retain its previously accepted bidirectional match; frames 1–43 and 48 onward should not regress.
