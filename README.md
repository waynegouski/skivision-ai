# SkiVision AI V6.1 B Continuity Beta

Standalone browser source for experimental improvement of B skier capture.

- A remains the only opaque 1280x720 course background.
- B is segmented using MediaPipe Selfie Segmenter, then selected via connected-component tracking and velocity prediction.
- A missed segmentation can reuse a shifted, fading MASK for up to two sampled frames, but applies it to the CURRENT B frame, not a frozen previous image. This may include background or produce false shapes; status reports predicted frames separately.
- ORB/RANSAC registers each A/B sampled frame pair; failed matches show only A.
- Processing is capped at 5 seconds and 2-10 FPS. Not a complete-video exporter, not skier-specific instance segmentation, and not guaranteed to capture skis, poles or spray.
- Build copies local `vendor/opencv.js` and `vendor/selfie_segmenter.tflite` if present; otherwise downloads them during Cloudflare build, which may time out. These model assets are not bundled in this ZIP.
- Run `npm run build`, output `dist`. Prefer a preview branch, because main auto-deploys.
- JavaScript syntax and archive integrity checked, but browser end-to-end validation remains outstanding.
