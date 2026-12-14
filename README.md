# SkiVision AI V5.1: experimental single-course compositing

## What it does
- Reads two local ski videos.
- Estimates a per-frame background homography using ORB and RANSAC.
- Keeps video A as the ONLY background, including gates.
- Extracts skier B with OpenCV GrabCut from manually supplied, time-interpolated bounding boxes.
- Warps skier B onto video A and writes an MP4 plus per-frame CSV.
- If registration fails, displays A only rather than duplicating gates.

## Limitations (important)
- **Prototype, not robust AI person segmentation.** GrabCut may remove skis/poles or include snow, gates, or other skiers. The bounding boxes in the example are illustrative and MUST be calibrated for the chosen skier. The example does not implement automatic tracking.
- A constant 0.5 s offset is only a test assumption; not verified gate-crossing synchronization.
- Different camera positions create parallax, so even a high-inlier homography may misplace the skier relative to gates.
- Video A has a shorter duration. Output is silent, 5 fps by default, and requires local Python; Cloudflare Pages cannot run this Python pipeline server-side.

## Run locally
Install Python 3.10+ and `pip install opencv-python numpy`.
From this folder:

`python process.py --a 410_1923.mov --b 412_9330.mov --config config.example.json --output comparison.mp4`

Place the original MOV files in this folder or supply full paths. The ZIP does NOT include the private input videos.

## Calibrate skier B
`skier_B_boxes` entries are `[B_video_time_seconds, x, y, width, height]` in the resized B frame specified by `width` and `height`. Add keyframes frequently, especially after camera pans. Select only the desired skier, avoiding gates and bystanders. The program interpolates boxes between keyframes. Validate the CSV and video visually before treating results as accurate.

## Cloudflare Pages
The included `index.html` is a static informational landing page only. Upload `index.html` to the GitHub Pages repository to display V5.1 project status. The actual video-processing pipeline requires local execution or a future backend (e.g. Cloudflare R2 + an external processing worker); it does not execute inside Pages.
