# SkiVision AI V6.5.4 Tracking / Local Segmentation Beta

This is a complete source package based on V6.5.3, preserving the A/B start, duration, FPS, 1280x720 background and WebM preview/export controls.

## Changed
- Connected-component association in tracker.js, with short velocity-based search, jump rejection, and missed-frame statistics.
- app.js runs a full-frame MediaPipe person mask initially and every fourth analyzed frame. On intervening frames, if a target is tracked, it crops a region around the predicted B position, enlarges it to 384x384 for segmentation, and maps the resulting mask back into 640x360 coordinates.
- A missed target forces full-frame segmentation on the next frame, to aid reacquisition.
- Existing snow-spray augmentation and short mask fading remain. The OpenCV worker and HD rendering path are unchanged.

## Not yet solved
- No independent YOLO person detector, Kalman filter or Lucas-Kanade optical flow. The first target still comes from MediaPipe's mask; if that model cannot detect B at all, local cropping cannot help.
- This does not invent missing legs, skis or snow spray. Cropping can reduce context and make some frames worse. The fading fallback can ghost.
- No automatic gate-event time sync. A/B start values remain manual.
- Source passed JavaScript syntax and ZIP checks only. No live Firefox/Cloudflare build or skier-footage end-to-end verification.

## Deployment
Upload all extracted files, preserving scripts/build.mjs. Cloudflare Pages build command `npm run build`, output directory `dist`. Prefer a preview branch to protect the last working main deployment.

## Test
Start with A=0, B=0.5, duration=3s, FPS=5. Compare B visible frames and missing streak with V6.5.3; inspect legs, skis, poles, gates and snow spray. If local segmentation worsens B, return to the V6.5.3 baseline.
