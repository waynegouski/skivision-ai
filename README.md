# SkiVision AI V6.6 - Detector Benchmark (complete test website)

This is a standalone Cloudflare Pages **detection comparison** page, NOT a replacement for the existing V6.5.9 A+B video compositor.

## Purpose
V6.5.9 improved tracking but B still disappears after the final gate. Compare the same B frames with the existing EfficientDet-Lite0 detector and a higher-capacity EfficientDet-Lite2 detector before changing the compositor.

## Features
- Upload B video, choose start time, duration (0 = whole video), FPS 2/5/10/15 and confidence threshold.
- Run both models on the **same 640x360 decoded video frames**.
- Inspect both candidate boxes side-by-side, including the time around the last gate.
- Report per-model frames with at least one person candidate and export per-frame CSV.
- No changes to the existing V6.5.9 production code or A/B video parameters.

## Important limitations
- Candidate detection rate is NOT correct skier identification rate. Another person may produce a candidate even if the target skier is missed. Inspect the actual box position.
- EfficientDet-Lite2 is not YOLO and is not an instance segmentation model. It may be slower and still miss small skiers.
- No tracker, segmentation, A+B composite, snow spray, or WebM export in this standalone benchmark. Do not overwrite the production main branch.
- JavaScript syntax, DOM references and ZIP integrity were checked. Cloudflare build, model downloads and Firefox end-to-end detection have not been verified.

## Deploy
Use a preview branch or separate Cloudflare Pages project. Build command: `npm run build`, output directory: `dist`. The build downloads the two MediaPipe detector models from Google's model bucket and hosts them with the app. Keep the existing V6.5.9 production deployment untouched.

## Test
Upload the same B ski clip, choose FPS matching the previous run, confidence 0.15. Review the time after the final gate. If Lite2 consistently finds the correct skier when Lite0 does not, integrate Lite2 into a separate V6.6 compositor test; otherwise investigate a skier-specific detector or higher-resolution model.

Sources: Google MediaPipe Object Detector docs https://developers.google.com/edge/mediapipe/solutions/vision/object_detector
