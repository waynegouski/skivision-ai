# SkiVision V6.7.5 - Trajectory visualization and center-persistence patch

This is a **standalone integration patch**, not a complete website. Do NOT replace the current V6.7.4 source with this ZIP.

## Contents
- `trajectory-overlay.js`: 1px low-opacity gray-blue observed track, muted yellow dashed predicted track, small red identity-switch markers. Default 30-frame history.
- `scoreTrajectory`: weighted center persistence × reliable detection coverage × passing bonus × continuity penalty. Prediction/interpolation frames do not increase coverage.

## Integration with existing V6.7.4
1. Place `trajectory-overlay.js` alongside `app.js`.
2. In `app.js` import: `import {drawTrajectory,scoreTrajectory} from './trajectory-overlay.js';`
3. In the function that renders the currently selected frame, AFTER drawing the source video image but BEFORE drawing the current green detection box, call:
   `drawTrajectory(ctx, globalResult.track, currentFrameIndex, {windowSize:30});`
   Use the actual canvas context, global result variable, and zero-based frame index in your source.
4. To compare alternative identity tracks, call `scoreTrajectory(candidatePath, frames.length, {width:W,height:H})`. Do not score a path until candidates have passed identity-link checks. Preserve the original V6.6.16 branch.
5. In `scripts/build.mjs`, add `'trajectory-overlay.js'` to the copied files list.
6. Update the visible version in `index.html` only after full integration and browser verification.

## Limitations
- Camera-stabilized trajectory is not implemented in this patch; drawing pixel positions alone does not correct camera pans.
- This does not automatically choose B or enforce the user-confirmed frame-99 and frame-267 C2 anchors. Those are regression checkpoints.
- No actual V6.7.4 full-source integration or Firefox runtime validation was possible in this execution environment.
