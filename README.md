# SkiVision AI V5.2 Auto Match Beta

Static Cloudflare Pages web prototype. Two videos stay local in browser.

## New in this build
- **Automatic background registration**: OpenCV.js ORB keypoints + BFMatcher ratio filtering + RANSAC homography.
- Recomputes background registration approximately every 0.6 seconds while playing.
- Displays number of RANSAC inliers and falls back to video A if matching fails.
- Keeps video A as the only full-frame background; maps a manually chosen rectangle from video B into A.
- Manual initial start times and WebM export.

## Critical limitations
- **Not automatic skier segmentation or tracking.** B is a rectangular region manually selected once. As the skier moves, the region can lose the skier or include snow/gates. Do not mistake this for the V5.1 Python GrabCut result.
- **Not automatic time synchronization** based on gate crossing. B starts 0.5 seconds later by default, adjustable.
- Automatic matching relies on external OpenCV.js from `https://docs.opencv.org/4.x/opencv.js`. Internet is needed on first page load and subsequent loads unless browser cache serves it. Video content stays local.
- ORB API support can vary with OpenCV.js build. This package passed JavaScript syntax and ZIP checks, but **browser end-to-end processing has not been validated**.
- 640x360 matching may be slow on phones. Start with desktop Chrome or Edge, 5–10 second clips.
- Perspective parallax and camera pans may cause drift. A RANSAC match count alone is not proof of accurate gate geometry.

## Deploy without replacing production
1. Extract ZIP.
2. In `waynegouski/skivision-ai`, create branch `v5.2-auto-beta` from `main`.
3. Upload `index.html`, `style.css`, `app.js`, `README.md` into repository root on that branch.
4. Cloudflare Pages preview deployments (if enabled) will provide a branch-specific preview URL. Test before merging into main.
5. Cloudflare Pages settings: framework None, no build command, output directory `.`.

## Next engineering milestone
Add automatic skier instance segmentation and tracking, and gate-crossing event synchronization. Those are not claimed as completed in this build.
