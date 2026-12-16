# SkiVision AI V6.6.5 Motion-Aware Tracking Beta

Complete static Cloudflare Pages tracking diagnostic, based directly on V6.6.4.

## Implemented
- Preserve the V6.6.4 global track, candidate recovery, and original Lite0 + Lite2 detection.
- Add a **sparse pyramidal Lucas-Kanade optical-flow implementation** in pure JavaScript (`flow-tracker.js`) on the stored 640x360 video frames. No third detector or new WASM dependency.
- Use forward-backward consistency (2.5 px), median translation, and a minimum of 4 consistent tracked image points to accept optical flow.
- Apply flow only to non-observed/non-recovered frames starting at frame 43; original first 42 frames are never modified.
- Compare flow result to nearby future observed anchors; reject gross disagreements (>105 px).
- Mark accepted flow results as `FLOW_TRACKED` in purple. Retain `INTERPOLATED` (yellow) and `MISSING` if flow is unreliable.
- Keep CSV export and original detection status distinctions.

## Validation performed
- JavaScript syntax checks and ZIP integrity.
- Synthetic textured image translated +4 pixels: optical flow estimated +4.001 px with 16/16 consistent points.
- The synthetic second frame was marked FLOW_TRACKED.

## Not yet verified
- The original 54-frame video was NOT available in this code execution session, so the actual frames 43-54 could not be run through the new optical-flow algorithm. Existing candidate CSV has no image pixels and cannot validate flow.
- Browser execution, Firefox performance, Cloudflare deployment and correctness of boxes on the real skier are NOT verified.
- Optical flow can fail when the skier has few textures, is occluded by gates, or moves quickly; wrong background features inside a box can shift the result.
- This is NOT the final two-skier composite, person segmentation, skis/poles or snow-spray extractor.

## Deployment
Upload all extracted files, preserving `scripts/build.mjs`, to a GitHub preview branch (recommended `v6.6.5-flow`). Cloudflare Pages build command `npm run build`, output `dist`. Do not overwrite the known-good `main` version until real-video validation.

## Real-video acceptance test
Use the same video as V6.6.4, 5 FPS, threshold 0.15, start 0, full duration. Compare frames 43-47 and 53-54. Purple FLOW_TRACKED boxes must overlap the actual skier; yellow interpolation must not be reported as detection. Verify frames 1-42 remain identical to V6.6.4. Do not interpret additional purple boxes as proof of tracking accuracy.
