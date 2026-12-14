# SkiVision AI V5.2.1a: current-frame registration preview

This is an experimental browser diagnostic build based on V5.2.1.

## Fixes
- Worker returns a 3x3 homography and median RANSAC reprojection error, not an already-warped old video frame.
- The browser applies the last valid homography to the CURRENT video B frame using a piecewise-affine mesh approximation.
- A result expires after 1 second. A failed match or a large transform jump falls back to video A only.
- A median reprojection error over 4 pixels rejects the match. A 95-pixel maximum corner/center jump is an initial safeguard.
- Keeps callback-based OpenCV.js Worker initialization and local Cloudflare Pages hosting.

## Important limitations
- This is NOT yet gate-event-based temporal synchronization. A constant time offset can still cause different camera viewpoints in the middle of a run.
- A 3x3 homography is not exact for different camera positions and snow slope parallax. Even correct ORB/RANSAC matches may not align every gate.
- The browser mesh approximates a projective warp. It may have seams and edge artifacts.
- This is a full-frame diagnostic overlay, NOT a two-skier single-background final composite.
- No person segmentation, auto tracking or final video export.
- This package passed syntax and archive checks, not end-to-end Firefox validation.

## Deployment
Upload all extracted files to a new GitHub test branch `v5.2.1a-registration`, keeping `scripts/build.mjs` in its folder. Cloudflare Pages build command: `npm run build`; output: `dist`; root: repository root. Do not merge to main until verified.

## Suggested test
Upload `410_1923.mov` and `412_9330.mov`, use A=0, B=0.5 seconds, interval 700 ms, minimum 30 inliers. Compare beginning, middle and end; note whether gate double images remain and how often the fallback is triggered.
