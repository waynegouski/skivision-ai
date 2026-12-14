# SkiVision AI V5.6.1 Web Beta - Clean Course Reconstruction

This is a complete static Cloudflare Pages browser prototype, not the earlier Python-only package.

## Included
- Same-origin OpenCV.js Worker initialization using the previously successful Emscripten callback pattern.
- Upload A video and optionally B. Only A is used in this stage; B is reserved for later work.
- ORB + BFMatcher + RANSAC homography registration to a user-selected reference frame.
- Temporal median of aligned real video pixels, with minimum coverage threshold; insufficiently observed areas retain reference frame pixels.
- Side-by-side reference/reconstruction, progress, PNG download, coverage visualization.

## Important limitations
- Produces a STATIC image at 640x360, not a dynamic clean-course video.
- It does NOT reliably remove all people. Stationary people and residual artifacts can remain. Coverage is not removal accuracy.
- No skier A/B layers, opacity controls, or final comparison video yet.
- Analysis may be slow or memory-intensive on phones. Start on desktop Firefox/Edge.
- The OpenCV.js binary is fetched at Cloudflare BUILD time, not bundled in this ZIP.
- JavaScript syntax and ZIP checks were completed, but browser end-to-end processing has not been validated.

## Deployment
Upload extracted files preserving `scripts/build.mjs` to GitHub repo `waynegouski/skivision-ai`. Cloudflare Pages: build command `npm run build`, output `dist`. Prefer a preview branch because the user's `main` branch deploys to production.

## Test
Upload `410_1923.mov` as A. Reference 3.5 s, interval 0.5 s, max 24 samples. Review whether the person near the right safety net is removed, whether gate geometry remains correct, and whether there are ghost artifacts. Compare with the earlier offline reconstruction image. Do not merge to main until verified.
