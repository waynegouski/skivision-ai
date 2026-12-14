# SkiVision AI V5.4.1 corrected precompute beta

This is a NEW source package with an explicit V5.4.1 label in index.html and package.json.

## Fixes
- Every output frame at the selected FPS (10, 15 or 25) is independently decoded, segmented, registered, composited, and cached before playback.
- Playback uses only cached complete composite frames, not live A video mixed with stale B masks.
- No sparse-keyframe crossfade or ghosted double-exposure interpolation.
- Playback/pause uses the output frame index and a monotonic clock. Final frame stays visible.
- Analysis progress and separate A/B load states are visible.
- WebM recording runs at the selected output FPS, without running AI during playback.

## Honest limitations
- This is compute- and memory-intensive. Analysis is capped at five seconds and 480x270. At 25 FPS a 5-second run stores 126 canvases and may require substantial memory. Start with 3 seconds at 10 FPS.
- No promise of real-time 30 FPS; 10/15/25 FPS are explicit selectable targets. Actual display/recording rate depends on browser and hardware.
- MediaPipe Selfie Segmenter is not skier-specific; distant skiers, skis and poles may be missing. No automatic gate-event time alignment.
- Every output frame is processed independently, so a failed segmentation/registration may still cause a skier to disappear for that frame. This is preferable to reusing stale data, but visual continuity is not guaranteed.
- Cloudflare Pages build needs npm install and downloads OpenCV.js and the segmentation model at BUILD time. All assets are same-origin at runtime.
- Syntax and ZIP integrity checks completed; actual Firefox/Edge end-to-end execution has NOT been validated.

## Deployment
Upload all extracted files, preserving scripts/build.mjs. Cloudflare Pages build command: `npm run build`, output directory: `dist`. Use a preview branch first; the user's existing main branch deploys to production automatically.
