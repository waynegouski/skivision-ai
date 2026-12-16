# SkiVision AI V6.7.6 - Gate-Anchored Trajectory Beta

Complete deployable source based on the V6.7.5 integrated tracking website. All Lite0/Lite2 detection, V6.6.16 overhead baseline mode, multi-view identity selection, boxes and CSV remain.

## New
- `gate-anchored.js`: background feature registration for each adjacent sampled frame using OpenCV.js ORB, BFMatcher ratio test, RANSAC homography.
- The person's earlier box centers are projected through verified background transformations into the current frame before drawing the trail. This aims to show movement **relative to the static snow course/gates**, not relative to camera panning.
- Ignore the selected person box (plus margin) during feature matching. Require >=24 RANSAC inliers and <=4px median reprojection error; reject extreme warps.
- Break the trail whenever a background match fails, instead of stitching unrelated views into a false continuous curve.
- 1px, low-opacity blue-gray line for observed detections, muted yellow dashed for predicted frames. Last 30 sampled frames.
- Checkbox `相对旗门/雪道背景的稳定轨迹` toggles between gate-anchored and original image-coordinate trajectory.
- Separate `计算背景锚定轨迹` button computes background transforms after the original full-video tracking analysis. It reports reliable pair count and may take time.
- OpenCV.js is downloaded during Cloudflare build, hosted from the same Pages origin.

## Limitations
- This is an experimental **background-anchored image trajectory**, not a 3D world-coordinate path and not direct detection of gate poles. It relies on static background features including gates, trees and terrain.
- Homography may fail under parallax, major camera rotation, feature-poor snow or occlusion. It intentionally disconnects the path when unreliable.
- The selected B identity is still the V6.7.5 output. This change **does not fix** identity switches to other skiers or gates. The user-confirmed frame 99 and last-frame C2 remain regression checkpoints.
- CPU and memory costs increase, especially at 5 FPS for a 53-second video. This is a tracking diagnostic, not a full double-skier compositor.
- JavaScript syntax, ZIP integrity, and synthetic projective-chain tests passed. Cloudflare build and Firefox actual video runtime have NOT been validated.

## Deploy
Upload all extracted files on a preview branch, preserving `scripts/build.mjs`. Cloudflare Pages build command `npm run build`, output `dist`. Preserve the validated V6.6.16 baseline on main until tested.

## Test
1. Upload `385_4300.MP4`, 5 FPS, enable multi-view, analyze full video.
2. Click `计算背景锚定轨迹` and wait for a reliable-pair summary.
3. At frames 18-19, 99, 105 and 267, inspect the dim trail. A failed registration should break the trail.
4. Uncheck gate-anchored mode to compare the old screen-space trail. The green detection box and selected identity must not change.
