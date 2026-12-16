# SkiVision AI V6.6.9 Image-Guided Tracking Beta

Complete deployable tracking diagnostic based on V6.6.8. Includes a true side-by-side comparison: left is V6.6.8 baseline and right is V6.6.9, using the same sampled video frame.

## New
- `image-refine.js` matches colored, non-snow, non-flag image patches between trusted candidate anchors and missing/interpolated frames.
- Bidirectional matching from both frame 43 and frame 48 anchors when available, with 18 px forward/backward agreement threshold and 44 mean color-error threshold.
- Refines only frames 43 onward; OBSERVED and RECOVERED detections are preserved.
- Displays `IMAGE_MATCHED` in cyan only when the image evidence passes validation. Otherwise retains the original status and box.
- Displays V6.6.8 vs V6.6.9 canvases side by side and status differences.

## Validation
- Synthetic textured object moving +8 px between two stationary colored obstacles: the middle image-matched box was at x=37 vs actual x=38 (1 px difference).
- JavaScript syntax and ZIP integrity passed.

## Limitations
- The original 54-frame ski video is not available as a complete video file in this execution environment; the uploaded candidate CSV has no image pixels. Real frames 44-47 and 53-54 have NOT been validated.
- This is color-template matching, not a learned skier appearance model. Gate fabric may still contaminate the anchor crop, especially frame 43. Matching failure is expected when the patch has insufficient non-flag texture.
- This does not implement confirmed PASSED/ACTIVE/NEXT gate sequence or final two-skier compositing.

## Deploy
Upload all files preserving scripts/build.mjs to a Cloudflare Pages preview branch. Build command `npm run build`, output directory `dist`. Do not replace known-good main until comparing frames 43-54.
