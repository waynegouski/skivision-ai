# SkiVision AI V5.5.3 Temporal-Continuity Alignment Beta

## Changes from V5.5.2
- Retains the previously validated ORB + RANSAC B-to-A spatial alignment and simple upload interface.
- For each sampled A frame, searches five nearby B times (nominal, +/-0.25 s, +/-0.5 s), rather than assuming both cameras pan identically.
- Rejects weak registrations: fewer than 35 RANSAC inliers or median reprojection error over 4 pixels.
- Rejects sudden homography changes above 90 pixels at five anchor positions. Among surviving candidates, scores inliers, ratio, reprojection error, temporal deviation and transform continuity.
- Shows only A when no reliable registration is found, and reports accepted/rejected frame counts.

## Important limitations
- This is **temporal/geometric continuity filtering**, not semantic gate recognition. No gate IDs, gate-crossing event detector, Lucas-Kanade optical flow, or 3D course mapping are implemented.
- Searching nearby B times may produce a visually better background match but does not prove the skiers passed the same gate at those times.
- The overlay is a 50% full-frame diagnostic, not the final A-background + segmented B skier composite. Parallax and differing viewpoints can still show double gates.
- Frame-locked playback is slow: up to five ORB registrations per displayed 0.5-second step.
- Code syntax and ZIP integrity are checked; real Firefox videos have not been tested in this build.

## Deployment
Upload all extracted files to a preview branch in `waynegouski/skivision-ai`, preserving `scripts/build.mjs`. Cloudflare Pages build command `npm run build`, output `dist`. Keep your known-good production version until validation.

## Test
Upload your two ski videos, click Find earliest common view, then Dynamic alignment. Inspect the uphill, level and downhill sections, including the count of rejected frames. If too many frames are rejected, do not lower quality thresholds blindly: common background may be absent.
