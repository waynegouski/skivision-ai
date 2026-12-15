# SkiVision AI V6.2 B Capture Diagnostics

This is a standalone diagnostic beta. It is not a new skier segmentation model or a full-video compositor.

## Five synchronized diagnostic views
1. Video B original frame, verifying decoding and skier presence.
2. Raw MediaPipe person confidence mask (white alpha).
3. Tracked mask and selected bounding box, to reveal identity tracking loss.
4. B layer after ORB/RANSAC B-to-A homography, to identify offscreen mapping.
5. A-only HD background plus warped B layer.

For each sampled frame, diagnostics record raw mask pixel count, tracker state, registration result and visible warped mask pixels. Export CSV for troubleshooting. A remains the only full-frame background.

## Important limitations
- MediaPipe Selfie Segmenter is generic, not trained for distant skiing equipment or snow spray.
- The tracker does not synthesize missing skier pixels. It intentionally outputs an empty mask when uncertain.
- The 640x360 warped diagnostic layer is upscaled for the 1280x720 composite; this is for debugging, not final HD B extraction.
- Manual A/B time offset, max five seconds and 2-10 FPS; no full-length export.
- Cloudflare build uses local vendor assets if present; otherwise downloads OpenCV.js and selfie_segmenter.tflite and may time out.
- JavaScript syntax and ZIP checks passed, but Cloudflare build and browser end-to-end processing have not been validated.

## Deployment
Upload extracted files to a preview branch, preserving scripts/build.mjs. Cloudflare Pages build command: npm run build; output directory: dist. Avoid overwriting working main until validated.

## Test
Upload your same A/B clips, set 3 seconds, 5 FPS, confidence 0.4. After analysis step through frames where B disappears. Compare raw mask, tracked mask, warped layer, and final composite. Download CSV. If raw mask is empty while B is visible in original, improve/replace segmentation; if tracked mask empty, fix tracking; if warped layer empty, fix homography; if layer visible but composite missing, fix compositing.
