# SkiVision AI V5.2 Free Browser Beta

A fully static website that can be hosted on Cloudflare Pages for free (subject to Cloudflare's free-tier terms). It runs locally in the browser and does not upload videos.

## Included features
- Two local video uploads, manual start time synchronization.
- Four-point projective matching of common gate/background landmarks.
- Single background from video A, with only a manually outlined region of video B composited.
- Synchronized preview and browser-based WebM recording.
- No backend, third-party CDN, build command, or model download.

## Important limitations
- This is **not** the same as the Python V5.1 OpenCV ORB/RANSAC + GrabCut pipeline.
- Registration uses four manually chosen points, not automatic dynamic ORB tracking. The fixed transform can drift during camera pans.
- Segmentation is a static polygon selected manually, not AI segmentation or moving-object tracking. It can include gates/snow inside the polygon and can lose the skier when the skier moves.
- Perspective is approximated with a triangular mesh. Camera parallax can create errors.
- WebM recording requires a compatible browser; no MP4 export or audio. Test short clips in desktop Chrome/Edge first.

## Deployment
1. Extract ZIP.
2. In GitHub repo `waynegouski/skivision-ai`, use Add file > Upload files to upload `index.html`, `style.css`, `app.js`, and `README.md` to root of branch `main`.
3. Existing Cloudflare Pages Git integration will build automatically if configured. Framework: None; build command blank; output directory `.` (repository root).
4. Test `https://skivision-ai.pages.dev` after a successful production deployment.

To preserve V4 while testing, use a separate branch or Cloudflare Pages preview deployment rather than overwriting main.
