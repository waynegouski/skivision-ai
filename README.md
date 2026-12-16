# SkiVision AI V6.7.5 Integrated Trajectory & Center-Persistence Beta

Complete deployable source built from the user's V6.7.4 files, including the previously separate trajectory-overlay.js patch.

## Integrated
- `app.js` imports `drawTrajectory` and `scoreTrajectory` from `trajectory-overlay.js`.
- The right comparison canvas draws the previous 30 tracked positions as a 1px, 30%-opacity gray-blue line for observed detections, and a muted yellow dashed line for interpolated positions. The current green box is drawn above the line.
- A visible checkbox toggles trajectory display without re-running detection.
- The summary shows a global center-persistence score and real detection coverage, excluding interpolated and predicted boxes from the coverage numerator.
- The source and build output include `trajectory-overlay.js`; `scripts/build.mjs` copies all original V6.7.4 modules and both Lite0/Lite2 assets.
- V6.6.16 overhead baseline branch remains available when the multi-view checkbox is unchecked.

## Important limitations
- The global center-persistence score is **diagnostic only** in this build; it does not re-rank all alternative identity hypotheses or automatically force the correct B selection. V6.7.4 multi-view selection is unchanged.
- The displayed trajectory is in image coordinates, not a camera-stabilized snow-course coordinate system. A camera pan can bend the line even if identity is correct.
- A smooth trajectory does not prove correct identity. The user-confirmed frame 99 and last-frame C2 remain manual validation checkpoints.
- This is a skier tracking diagnostic, not full skier segmentation, ski equipment extraction, snow spray compositing or double-video rendering.
- JavaScript syntax, source import paths, ZIP integrity and synthetic score/overlay tests have been checked. Actual Cloudflare build and Firefox video runtime have not been validated.

## Deployment
Upload all extracted files to a GitHub preview branch, preserving `scripts/build.mjs`. Cloudflare Pages build command: `npm run build`; output directory: `dist`. Do not replace the validated production baseline before testing.

## First test
Upload the same 385_4300.MP4, use 5 FPS, enable multi-view and analyze. The new right canvas should display a thin, subdued trajectory behind the current box. Toggle it off and on. Check the known B reference at frame 99 and the final-frame C2 candidate. A score improvement alone does not mean the selected track is B.
