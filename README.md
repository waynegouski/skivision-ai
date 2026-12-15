# SkiVision AI V6.3 Tracker Recovery Beta

Based directly on the V6.2 B Capture Diagnostics source, preserving the five-panel diagnostic UI, 1280x720 A-only background, ORB/RANSAC Worker, video upload, per-frame stepping, and CSV export.

## V6.3 changes
- Replaces the simple fixed-distance component tracker with a **constant-velocity Kalman-style filter**, dynamically expanded association radius, bounding-box IoU score, and candidate area-change penalty.
- After three consecutive misses, attempts a bounded global reacquisition. It rejects implausibly distant candidates.
- Adds explicit `raw_mask_pixels`, `tracker_pixels`, `tracker_state`, `warped_pixels`, and `reason` to per-frame CSV.
- Shows `RAW_MASK_EMPTY`, `TRACKER_TARGET_LOST`, `INVALID_HOMOGRAPHY`, `WARPED_MASK_EMPTY`, or `OK` for each frame.
- Reports reacquisition attempts. It never invents skier pixels from a position prediction alone.

## Preserved / limitations
- The OpenCV Worker and existing background registration algorithm are unchanged from V6.2.
- This is **not** a trained skier instance segmenter. A nonempty MediaPipe mask may be background or the wrong person; B may still disappear. Skis, poles and snow spray remain experimental/unsupported.
- Five diagnostic panels remain, but the B warped layer is a 640x360 diagnostic upscaled to the 1280x720 preview, not a full-HD B cutout.
- Max 5 seconds at 2-10 FPS. No full-length export, automatic gate time alignment or guaranteed real-time playback.
- `vendor/opencv.js` and `vendor/selfie_segmenter.tflite` are not bundled. The build copies them if present, otherwise downloads at build time; the official OpenCV download may time out in Cloudflare.
- JavaScript syntax, archive integrity and deterministic tracker tests are performed. Actual Firefox/Cloudflare processing is **not yet verified**.

## Deploy
Upload all extracted files to a GitHub preview branch, preserving `scripts/build.mjs`. Cloudflare Pages build command `npm run build`, output `dist`. Do not overwrite a known-good main version until tested.

## Regression test
Use the same A/B videos, 3s, 5 FPS, confidence 0.40 as V6.2. Compare V6.2 baseline (16 frames; 10 Tracker lost; 11 warped B invisible; 0 background match failures). V6.3 aims for <=3 lost and <=3 invisible frames but those are acceptance targets, not guaranteed outcomes. Inspect whether the selected mask is actually the skier, not just whether a nonempty mask is returned.
