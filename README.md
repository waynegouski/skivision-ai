# SkiVision AI V5.6.6 Player UI Beta

Based on the V5.6.5 reconstructed overlay source, preserving the OpenCV Worker and full-frame A/B compositing.

## UI changes
- OpenCV initialization indicator is a **green/red dot only** (with accessible hidden status text).
- FPS uses a 5-30 FPS slider (step 5).
- Both video A and B show staged **local loading** indicators. There is no network upload because videos remain local.
- The selectable duration slider defaults to the maximum common usable duration after the selected A/B start times; automatic B start adjustment may shorten it.
- A and B retain independent opacity sliders.
- Removed A Only/B Only modes, opacity preset buttons, separate Play/Pause/Reset controls, and Stop Recording button.
- Click or press Enter/Space on the composite canvas to play/pause. Drag the timeline slider to seek within analyzed composite frames.
- One **Download WebM** button triggers browser canvas recording and automatically stops at the end of analyzed playback.

## Critical limitations
- **Full-length high-FPS processing is not guaranteed.** This version no longer imposes a fixed 90-frame cap, but it still caches every 1280x720 A/B canvas pair in browser memory. At 30 FPS, long runs can exhaust memory or crash. Start with short clips and test device capacity.
- The frame slider seeks within *analyzed* frames, not raw video frames. The video canvas is not a native HTML video element; it behaves like a custom player.
- WebM recording uses `canvas.captureStream()` and `MediaRecorder`, so duration and frame pacing are browser-dependent; verify the downloaded file.
- First-frame auto alignment is a 0-2-second forward background search on B, not a verified automatic skiing-event start match.
- ORB/RANSAC and full B background overlay are preserved; flags may still double due to camera parallax.
- The two progress bars indicate local file selection/metadata/first-frame decoding stages, not network transfer percentages.
- JavaScript syntax, HTML element IDs and ZIP integrity were checked. Cloudflare build and Firefox real-video tests have not been performed.

## Deploy
Extract all files, preserving `scripts/build.mjs`. Cloudflare Pages build command `npm run build`, output directory `dist`. Prefer a preview branch `v5.6.6-player-ui`; do not overwrite your working `main` until verified.
