# SkiVision AI V6.5.3 B continuity beta

Complete source based on V6.5.2, retaining the same controls and values for A start, B start, duration and FPS.

## Change
- Added short temporal alpha smoothing for B's segmentation mask.
- If B is briefly lost, the current B video pixels are displayed through a fading previous mask for up to two analyzed frames. This may cause ghosting, so the fallback is deliberately brief.
- Reset mask state at the start of every new analysis.
- Keeps the 1280x720 A background, OpenCV registration, MediaPipe segmentation, snow candidate extraction, Generate WebM, preview and download.

## Limitations
- This is NOT reliable skier re-identification, leg reconstruction, or true optical-flow tracking. A stale mask may include snow background or misalign after rapid camera motion. The original segmentation model may still omit legs, skis and poles.
- No changes to the existing manual A/B start, duration or FPS settings. Default duration 3 seconds, FPS 5, A start 0, B start 0.5. Duration 0 selects full common duration, but memory usage can be excessive.
- Code syntax and ZIP integrity verified. Firefox runtime and WebM export not verified.

## Deploy
Upload the full source preserving scripts/build.mjs. Cloudflare Pages build command npm run build, output directory dist. Use a preview branch first to protect the working main deployment.
