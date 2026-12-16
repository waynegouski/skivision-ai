# SkiVision AI V6.5.8 - Reacquisition Diagnostics Beta

Complete Cloudflare Pages source based on V6.5.7, which the user confirmed recovers B after frame 30 but loses B around frame 117.

## Changes
- Preserves the V6.5.7 occlusion recovery and A/B start, duration, FPS, 1280x720 A background, ORB/RANSAC and WebM controls.
- Uses a rolling history of five detected bounding-box areas to assess scale change.
- During extended loss (>15 analyzed frames), evaluates full-frame person candidates with size plausibility and conservative confidence instead of only the old target location.
- Each analyzed frame now records a reason visible in the frame slider: `OK`, `DETECTION_LOST`, `TRACK_REJECTED_DISTANCE`, `TRACK_REJECTED_SIZE`, `TRACK_REJECTED`, `SEGMENTATION_EMPTY`, or `REGISTRATION_FAILED`.
- Reports total detection misses, mask-empty frames, registration failures, and reacquisition count.

## Limitations
- This is NOT a Kalman filter, ByteTrack, optical-flow tracker or a stronger detector. It cannot recover B if EfficientDet-Lite0 consistently produces no detection after frame 117.
- Reacquisition may select the wrong person when the scene has multiple people. Do not fabricate a B layer during undetected frames.
- Person segmentation is still the cropped MediaPipe selfie model. Skis, poles and snow spray may remain incomplete.
- No automatic gate event synchronization. The default A=0, B=0.5, duration=3, FPS=5 and user-adjustable controls remain.
- Syntax and archive checks completed. Cloudflare build and Firefox end-to-end video validation are NOT completed.

## Test
Use the same clips and FPS as V6.5.7. Examine frames 110-125 with the diagnostic frame slider and read the reason code. Compare B visible frames, reacquisition count and gate ghosting with V6.5.7. Deploy to a preview branch before replacing main.

Cloudflare Pages: `npm run build`, output `dist`, preserve `scripts/build.mjs`.
