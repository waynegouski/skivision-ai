# SkiVision AI V5.2.2 - Experimental automatic moving-object extraction

## What it does
- Keeps the frame-locked A/B video seeking and ORB/RANSAC registration architecture from V5.2.1c.
- Estimates camera movement between consecutive B frames and compensates for it before calculating a motion mask.
- Selects one plausible moving region with connected contours, using temporal proximity when available.
- Maps only that region of B into A's background, with alpha compositing. B's complete snow slope and gates are never overlaid.
- Supports browser WebM recording at processing speed, not original video speed.

## Limitations / not production-ready
- **Motion segmentation is not semantic skier instance segmentation.** It can select another skier, a shadow, snow spray or moving gate edges, and can omit skis/poles. The first frame has no previous-frame reference, so A-only is expected.
- If B camera moves rapidly, camera-compensated frame differencing can fail. Different camera positions create parallax.
- Manual constant start-time offset remains; no gate-event auto synchronization.
- OpenCV.js build must include ORB, BFMatcher, findHomography, findContours, warpPerspective and image morphology APIs.
- Browser runtime and output accuracy have not yet been validated. Test on short videos before replacing a known-good production version.
- The app is CPU-heavy and compute-paced, not 30 FPS real-time.

## Deployment
Upload extracted files to a GitHub test branch, preserving `scripts/build.mjs`. Cloudflare Pages build command `npm run build`, output directory `dist`. If deploying directly to `main`, back up the known-good V5.2.1c commit first, because automatic production deployment will replace the live site.
