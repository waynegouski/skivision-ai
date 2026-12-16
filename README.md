# SkiVision AI V6.7.9 Occlusion-Aware Recovery Beta

Complete source based on V6.7.8. Preserves Lite0/Lite2 detection, multi-view motion compensation, gate analysis, OpenCV initialization fix, identity lock and appearance recovery.

## New
- `occlusion-propagation.js` checks short gaps between reliable detections for overlapping candidate boxes and labels uncertain predicted positions `OCCLUDED`, not `OBSERVED`.
- After a confirmed detection/reacquisition, it propagates the identity anchor forward to search subsequent candidate boxes using appearance, size, position and motion.
- Requires supporting candidate evidence in the next frame before marking a propagated recovery as `OBSERVED`.
- Exposes counts of occlusion predictions and confirmed propagation recoveries.

## User-reported scenarios
- Frames 17-18: first overlap between B and another visible person. The new occlusion state is intended to preserve the target hypothesis without treating a predicted box as a true observation.
- Frames 65-67 and 86-89: previous target switches and missing detections. The recovery stage tries nearby appearance-consistent candidates and rejects unrelated objects.
- Frame 128 onward: a successful appearance reacquisition can now seed forward propagation, instead of being an isolated recovered frame.

## Limits
- This is a lightweight image histogram and geometric tracker, not a trained ReID model or true optical-flow occlusion tracker.
- Overlap alone does not prove an occlusion. False `OCCLUDED` labels are possible.
- Predicted boxes are NOT confirmed detections. Recovery requires next-frame evidence.
- No guarantee that the same target is correctly tracked across every camera movement or that frames 17/18, 65/67, 86/89, 128+ are fixed.
- No double-skier video compositing in this diagnostic build.

## Verification
- JavaScript syntax checks passed.
- Synthetic test: recovers appearance-consistent moving target through short missing gaps and rejects a flag-only candidate.
- ZIP integrity check passed.
- Actual 267-frame video pixels were not available to this test, so real-world tracking accuracy remains unverified. The old CSV contains coordinates, not image data.

## Deploy
Upload all extracted files to a GitHub preview branch, preserving `scripts/build.mjs`. Cloudflare Pages build command `npm run build`, output directory `dist`. Do not replace production `main` until visual regression tests pass.
