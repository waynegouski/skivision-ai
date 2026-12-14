# SkiVision AI V5.5.2 Dynamic Alignment Beta

## Implemented
- Builds on the user-validated V5.5.1 single-frame B-to-A ORB/RANSAC homography.
- Adds **frame-locked, compute-paced dynamic alignment**: seeks each A/B pair at a common relative offset, recomputes homography for that pair, then renders A and an aligned B diagnostic overlay.
- 0.5-second sampling steps, pause, step-forward, per-frame inlier/error statistics.
- Rejects frames with fewer than 35 RANSAC inliers or more than 4 px median reprojection error; on rejection displays only A rather than a misaligned B.
- Retains the clean upload UI and earliest common background search.

## Limitations
- Not real-time 25/30 FPS. Each displayed frame waits for video seeking and ORB registration.
- A fixed A/B temporal offset is still used after the initial match. The earliest common **background** view is not verified as a skier gate-crossing event.
- During strong uphill-to-downhill camera changes, there may be no overlapping features; the fallback shows A only. No global 3D course map or optical-flow propagation is implemented.
- The diagnostic overlay is intentionally full-frame and semi-transparent; it is NOT the final single-background two-skier composite, and double gates may remain due to parallax.
- JavaScript syntax and ZIP checks passed. Actual Firefox video behavior is not yet validated.

## Deployment
Upload extracted files to a GitHub preview branch (recommended), preserving `scripts/build.mjs`. Cloudflare Pages build command `npm run build`, output directory `dist`. Your main branch deploys to production, so do not overwrite it before testing.

## Test
Upload your two videos, click Find earliest common view, then Dynamic alignment. Watch the gate alignment through uphill, level and downhill camera orientations. Check the number of rejected frames and use Pause or +0.5s to inspect failures.
