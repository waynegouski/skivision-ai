# SkiVision AI V5.6.2 Dynamic Fusion Beta

## What this version ACTUALLY implements
- A deployable Cloudflare Pages browser prototype accepting TWO videos.
- Frame-paired ORB/RANSAC registration of B to A using OpenCV.js in a Worker.
- Dynamic per-frame background fusion where registered A/B pixels agree; fallback to A where registration fails.
- A translucent visualization of high-difference areas as *foreground candidates*. This is NOT yet a trustworthy A/B skier layer separation.
- Cached sampled frames for preview and experimental WebM recording.

## Not implemented yet
- Separate reliable skier A and B masks, skis/poles/snow spray extraction.
- True removal of both skiers to obtain a guaranteed clean course. Difference areas can contain shadows, flags, parallax and skiers; this beta does not pretend otherwise.
- Auto gate-event time synchronization, full-length streaming encoding or 25 FPS HD rendering.

## Deployment
Upload extracted files preserving `scripts/build.mjs` to GitHub `waynegouski/skivision-ai`. Cloudflare Pages build command `npm run build`, output directory `dist`. Use a preview branch first; `main` automatically deploys to production.

## Suggested test
Use `410_1923.mov` and `412_9330.mov`, A=0, B=0.5, duration=3s, FPS=5. Confirm that dynamic A/B frame pairs are being processed, count accepted alignments, inspect whether flags are ghosted. Do NOT evaluate skier extraction from this prototype as if it were finished.

## Verification
JavaScript syntax and ZIP integrity were checked. Cloudflare build and Firefox end-to-end execution are unverified.
