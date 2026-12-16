# SkiVision AI V6.7.4 Passing-Anchor Center-Weighted Tracking Beta

This is a full deployable source package based on V6.7.3 and retaining the V6.6.16 overhead tracking branch.

## New identity-selection behavior
- In mid-slope multi-view mode, score full candidate trajectories with **40% center proximity near the candidate's largest-area passing event**, 25% approach/pass/away scale trend, 20% continuity, 10% detector confidence and 5% movement.
- The 40% center score is used to choose the identity track, NOT to force every later detection toward the center. A tracked skier may legitimately move to the image edge.
- Enforce a minimum trajectory length (12% of sampled frames) and span (15%) to reduce preference for a brief central bystander.
- Display the selected passing-anchor frame and centrality score in analysis metrics.
- No hardcoded frame-107/C2 identity. The user-verified frame 107 C2 is an acceptance check, not a production constant.
- Checkbox OFF retains the V6.6.16 overhead processing branch.

## Known limitations
- The weights are experimental and may still select the wrong person; the trajectory DP may omit a correct candidate before final scoring.
- Passing-anchor size and center position are proxies, not a true depth or camera-distance measurement.
- Camera-motion module is still a coarse translation estimate. No appearance re-identification network.
- This is a B-skier detection/tracking diagnostic, NOT final segmentation or double-video compositing.
- Syntax, ZIP integrity, and a synthetic two-track regression are checked; Firefox and real mid-slope footage are NOT yet validated.

## Deploy
Extract all files, keeping scripts/build.mjs. Cloudflare Pages build command `npm run build`, output directory `dist`. Prefer preview branch `v6.7.4-passing-anchor` so the known-good V6.6.16 is not overwritten.

## Test
1. New mid-slope B video: check the multi-view box and analyze full video at 5 FPS.
2. Inspect the selected passing anchor around the skier's nearest approach, then track identity toward both ends.
3. At frame 107 verify that the selected candidate is C2 (as confirmed by the user), not C3. Do not interpret an OBSERVED status alone as identity correctness.
4. On the original overhead video, uncheck multi-view and compare with V6.6.16.
