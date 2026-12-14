# SkiVision AI V5.2.1b Stable Registration (preview diagnostic)

## Changes from V5.2.1a
1. Large registration preview at the top, with freeze, 0.5-second forward/backward stepping.
2. Pause and playback end preserve a snapshot of the last composited frame rather than hiding B due to `!playing`.
3. Faster default ORB refresh interval (300 ms), with transform age limit 1 second, RANSAC median reprojection error check, jump rejection, and per-video-generation stale result rejection.
4. Current B video frame is transformed using the last valid homography, instead of reusing an old warped frame.

## Honest limitations
- The matching algorithm remains ORB + RANSAC; **optical flow tracking is not implemented** in this build. Faster ORB refresh may increase CPU usage.
- The static time offset is not automatic gate-event synchronization. Two cameras following skiers differently can still show different gates in the middle, despite good registration.
- The canvas uses a triangular affine mesh approximation of the homography, which can show seams.
- The output is a full-frame diagnostic overlay, not the final single-background two-skier composite. No person segmentation or export.
- Syntax and ZIP integrity were checked; Firefox end-to-end validation remains to be done.

## Deployment
Upload all extracted files to a new GitHub test branch `v5.2.1b-stable` preserving `scripts/build.mjs`. Cloudflare Pages build command `npm run build`, output directory `dist`. Do not merge to main until verified.

## Test
Upload the same two ski videos, set A=0, B=0.5 seconds. Use pause and 0.5-second step buttons to compare gates at beginning, middle and end. Check whether B disappears at playback end and whether the new 300 ms interval reduces double images. If it still drifts, the next step is gate-event time alignment or per-frame optical flow tracking, not merely lowering the interval further.
