# SkiVision AI V5.2.3 Tracking and Region Completion Beta

Built on V5.2.2's browser-based ORB/RANSAC registration and camera-compensated motion detection.

## Improvements
- Links motion detections to a previous target using position, velocity, and maximum jump distance.
- Enlarges the selected region by 12 horizontal and 16 vertical pixels to reduce missing body/board pixels.
- Uses a feathered alpha mask, and does not switch to a distant motion candidate when tracking is established.
- Reports consecutive missed detections and avoids inserting an unverified B object. After five misses, tracking is reset.
- Keeps A as the only full-frame snow course background. Supports WebM recording at processing speed.

## Important limitations
- **This is NOT semantic skier recognition or accurate person segmentation.** It is a motion-region tracker with a soft rectangular crop. It may include snow or gates, omit poles/skis, and select the wrong object on first acquisition or after reset.
- It does not hallucinate a skier during missing detections. B may still disappear when confidence is insufficient.
- Constant manual B time offset remains; no gate-event time alignment.
- Browser execution is not validated yet. The included code passed JavaScript syntax and ZIP checks only.
- Full fidelity and robust multi-camera skiing comparison will require a stronger skier segmentation/tracking model and explicit validation.

## Deploy
Extract all files, preserving `scripts/build.mjs`. Cloudflare Pages settings: build command `npm run build`, output directory `dist`. Prefer a preview branch. If updating `main`, back up the last working commit first. Test with `410_1923.mov` and `412_9330.mov` before treating the build as usable.
