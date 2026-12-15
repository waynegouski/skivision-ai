# SkiVision AI V6.4 Skier Equipment & Snow Spray Beta

This is a complete Cloudflare Pages source package based on the V6.3 Tracker Recovery diagnostic app. The V6.3 Kalman-style tracking, IoU association, recovery, per-frame diagnostics and ORB/RANSAC background registration are preserved.

## New V6.4 functionality
- Adds `equipment.js`, a **conservative experimental mask enhancer** for skier-adjacent snow spray / equipment.
- The enhancer starts from the V6.3 tracked person mask and looks only near its lower half for bright pixels whose luminance changed from the previous sampled B frame.
- New pixels use low alpha and are sourced from the current B frame. No artificial snow is generated.
- Adds adjustable spray search padding (default 10 analysis pixels) and motion threshold (default 36).
- Adds a separate spray candidate mask diagnostic panel, extra pixel counts, and CSV column.
- A remains the only full-frame 1280x720 background. The B layer is warped with the existing ORB/RANSAC homography.

## Limitations
- This is NOT a ski-specific segmentation model. The heuristic cannot reliably distinguish camera panning, flags, snow texture, skis or snow spray. It may introduce false positives or miss actual spray.
- The bright-motion check is **not camera-motion compensated**. It is intentionally restricted to a small region around the tracked person and should be treated as a candidate mask only.
- The previous V6.3 tracking improvements do not guarantee that the selected region is the correct skier.
- The final B layer is still rendered at 640x360 and upscaled to 1280x720 for diagnostic use. It is not a true HD B cutout.
- Diagnostic runs are limited to 5 seconds at 2-10 FPS. No full-video streaming encoder or automatic gate-event synchronization.
- The ZIP does not bundle OpenCV.js or the MediaPipe model binary. Cloudflare build downloads them if not already present in `vendor/`; previous OpenCV download timeouts remain a risk.
- Syntax, archive integrity and isolated mask-enhancer tests passed. Cloudflare build and Firefox end-to-end video processing are not verified.

## Deployment
Upload all extracted files to a GitHub preview branch, preserving `scripts/build.mjs`. Cloudflare Pages build command `npm run build`, output directory `dist`. Keep a known-good V6.3 deployment before changing production `main`.

## Recommended comparison
Use the same clips and V6.3 baseline parameters: A start 0, B start 0.5, duration 3 seconds, 5 FPS, person confidence 0.4. Start with spray padding 10 and motion threshold 36. Compare frame 1, frame 8 and frame 16. Check whether the new spray mask contains actual snow spray, or incorrectly includes static gates/background. Confirm that V6.3 tracking loss remains low.
