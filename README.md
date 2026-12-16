# SkiVision AI V6.5.5 Gate Ghosting Diagnostic - full deployable beta

This is a COMPLETE standalone Cloudflare Pages website, not a patch. It contains the site UI, frame analysis, three diagnostic panels, a composite canvas, WebM recording/player/download, OpenCV worker, and build script.

## Purpose
Locate the source of double gates without altering masks after MediaPipe segmentation:
- B original frame
- RAW MediaPipe person mask (before any tracking, fading, or snow enhancement)
- B layer after homography and alpha mask

Only video A is used as the opaque 1280x720 background. The B layer uses original person mask and is transformed with OpenCV ORB/RANSAC homography.

## Important scope and limitations
- This is a deliberately isolated diagnostic baseline. It does NOT include the prior tracker, equipment or snow-spray enhancements, and B may be missing more often. That isolation is intentional to locate ghosting.
- The A/B start, duration, FPS and confidence controls are preserved (0, 0.5, 3, 5, 0.4 defaults). Duration 0 attempts full common time, but memory use is high.
- No automatic gate event synchronization. No claim of complete skis/poles or real snow spray.
- Video generation is implemented with MediaRecorder and a browser video player, but output frame pacing/duration and codec support are not verified in Firefox.
- Code passed JS syntax, HTML element-reference and ZIP integrity checks. Cloudflare build and browser end-to-end processing were NOT tested.

## Deploy
Extract all files to the GitHub repository, preserving `scripts/build.mjs`. Cloudflare Pages build command `npm run build`, output directory `dist`. Deploy to a preview branch first, because uploading to `main` replaces the current live site.

## Test
Upload the same A/B videos, set A=0, B=0.5, duration=3, FPS=5. Analyze, move the frame slider to the gate ghosting moment, and compare all three panels. Then test Generate WebM and playback. Do not merge until both analysis and export succeed.
