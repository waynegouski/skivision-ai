# SkiVision AI V6.6.4 Turn-Aware Candidate Recovery Beta

This is a complete Cloudflare Pages deployable **tracking diagnostic**, based on V6.6.3. It is not the two-skier composite.

## Targeted changes
- Preserve the original V6.6.3 global track for the first 42 frames (zero changes in CSV regression).
- Add a separate `recovery.js` post-processing pass starting at frame 43, without modifying Lite0/Lite2 detectors or original global-tracker.js.
- Search real candidates in gaps using score, size and position continuity, not just a 0.30 global threshold.
- Show RECOVERED candidates in blue, OBSERVED in green and cubic INTERPOLATED boxes in yellow. Interpolation is not a true detection.
- Use cubic Hermite interpolation between recovered anchors for turning trajectories, rather than a straight line.
- Attempt cautious one-frame tail recovery after last reliable observation; leave uncertain remaining frames MISSING.

## Regression on `SkiVision_V6_6_3_Confidence_Tracking.csv`
- Frames 1-42: byte-equivalent track objects compared with V6.6.3 result (unchanged).
- Frame 43: candidate x=311, y=171, score=0.5586 marked RECOVERED.
- Frames 44-47: cubic interpolation only, not a verified detection.
- Frame 48: candidate x=318, y=158, score=0.2082 marked RECOVERED.
- Frames 49-51: original OBSERVED track unchanged.
- Frame 52: candidate x=163, y=157, score=0.1735 marked RECOVERED, tentative.
- Frames 53-54: remain MISSING.

## Critical caveats
The recovered candidates and cubic curve are supported by CSV geometry but **have not been validated against the actual video frames in a browser**. A box marked RECOVERED can still be wrong. Frame 43's candidate box is larger than the original body detection, and frame 52's candidate is low-confidence. The code does not implement Lucas-Kanade optical flow; that would require image pixels and an additional validated processing step.

## Deploy
Extract all files, preserving `scripts/build.mjs`. Cloudflare Pages build command `npm run build`, output `dist`. Deploy on a preview branch first; the user's `main` branch publishes directly to production. Inspect frames 42-54 in the actual video before merging.
