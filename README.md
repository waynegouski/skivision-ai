# SkiVision AI V5.6.5 Auto-Start & Dual Opacity Beta

Based on the deployable V5.6.4 reconstructed source, with the requested controls and experimental auto-first-frame search.

## Changes
- Automatic initial background alignment: compares A at its chosen start to B candidates in the following 0-2 seconds, sampled every 0.25 seconds, selecting the strongest valid ORB/RANSAC match. This is a **background similarity heuristic**, not guaranteed skier gate-event synchronization.
- Independent A and B opacity sliders (defaults 100% and 70%). Removed A Only/B Only buttons and preset opacity buttons.
- Defaults both starts to 0. You can still edit them if automatic search fails.
- Selectable analysis FPS 10/15/20/25/30. Higher FPS yields more analyzed frames, not guaranteed smoother playback if the browser cannot process or display them.
- Automatically calculates the common available duration, subject to an explicit **90 cached HD frame cap** for memory safety. For example, 30 FPS limits the processed preview to 3 seconds; this does NOT implement full-length processing or streaming encoding.
- Separate A/B local video loading status and staged progress (file selected, metadata, first frame decoded). This is NOT network upload progress: files stay on the device.
- Keeps ORB/RANSAC, quality checks, HD A reference, full B perspective overlay, and experimental WebM recording.

## Known limitations
- Camera parallax can cause gate double images. B's complete background is overlaid by design, not segmented.
- B first-frame auto-match searches only forward up to 2 seconds. It can select visually similar background frames that are not equivalent skiing events.
- The 90-frame cap is a deliberate compromise; true full-length high-FPS output requires streaming encoding instead of caching full canvases.
- High FPS and 1280x720 cached canvases can consume substantial memory.
- Cloudflare build and Firefox real-video execution have not been verified. JavaScript syntax, ZIP structure and HTML IDs were checked.

## Deploy
Extract all files, keeping `scripts/build.mjs` nested. Upload to a new preview branch `v5.6.5-auto-start`, build command `npm run build`, output `dist`. Keep `main` unchanged until browser validation. At build time OpenCV.js is downloaded if no `vendor/opencv.js` is supplied.

## Test
Upload `410_1923.mov` and `412_9330.mov`, wait for both local loading indicators to reach ready, then analyze. Confirm auto-alignment result, test both opacity sliders, and compare 10 vs 20 FPS. Check the displayed processed duration before expecting full-video output.
