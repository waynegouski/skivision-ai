# SkiVision AI V5.2.1 - Continuous Dynamic Background Registration

## Features
- Uses the proven callback-style OpenCV.js Worker initialization, without `await` on the Emscripten Module thenable.
- Upload two local videos, set manual start-time offset, play both videos and continuously recompute ORB + RANSAC homography in a Web Worker.
- Adjustable registration interval (300–3000 ms, default 700 ms), minimum RANSAC inliers (default 30), successful/failed frame counters.
- Shows diagnostic overlay of video A and warped video B. If matching fails, only A is displayed.
- Local video processing; no video files are uploaded.

## Important limitations
- **Diagnostic background registration only**, NOT a single-background two-skier composite. The overlay deliberately shows both full frames, so gates can appear twice if misaligned.
- Does not implement skier extraction, automatic gate-crossing time synchronization, or final video export.
- A high RANSAC inlier count does not guarantee correct geometric alignment. Review gate edges visually.
- Uses a manual fixed temporal offset; the two skiers may not be synchronized by their gate crossings.
- The OpenCV.js file is fetched during Cloudflare Pages build, not bundled in this ZIP. Browser loads it from your Pages domain.
- Browser runtime has not been validated for this new version; test on a preview branch first.

## Deploy
1. Extract ZIP, preserve `scripts/build.mjs` path.
2. Upload the files to a GitHub **preview branch** (e.g. `v5.2.1-continuous`) in `waynegouski/skivision-ai`. Do not merge into main.
3. Cloudflare Pages settings: build command `npm run build`, output directory `dist`, root directory repository root.
4. Check the Preview deployment succeeds and the page reports OpenCV Worker initialized.
5. Upload the two test videos and start continuous matching. Observe match counts and visible gate alignment during camera pans.
