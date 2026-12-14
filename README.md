# SkiVision AI V5.6.1 - Clean Course Reconstruction Prototype

This is an **offline OpenCV diagnostic prototype**, not yet a Cloudflare Pages browser app or a finished clean-course video.

## Method
1. Choose a reference video frame (default A at 3.5 s).
2. Sample A every 0.35 seconds and match ORB features to the reference.
3. Reject low-inlier or spatially clustered homographies.
4. Warp accepted real video frames into the reference viewpoint.
5. Calculate a temporal pixel median where sufficient aligned observations exist. Unobserved regions retain the original reference image rather than AI-generated content.
6. Save a reconstructed still, coverage mask and CSV of accepted frames.

## Run
Install Python, numpy and opencv-python. Then:
`python reconstruct.py --input 410_1923.mov --output clean_course.png --report registration.csv`

## Actual test and limitations
- Tested on 410_1923.mov (324 frames at ~29.96 FPS).
- 28 aligned samples accepted. Pixel support threshold passed for 99.4% of reference-view pixels.
- **This does NOT mean 99.4% of people were removed.** The output still visibly contains at least one person near the right safety net and some minor temporal artifacts. Clean-background removal is not yet verified.
- Fixed reference viewpoint: not a camera-moving background video. Multiple camera angles and parallax remain difficult.
- Next steps: explicit foreground mask for each skier/person, masked temporal median, temporal stabilization, and independent validation of gate geometry.

## Deployment
Do NOT upload this ZIP to Cloudflare Pages expecting a functioning website. It is a local proof-of-concept source and example output. Preserve the current production version while evaluating the reconstructed frame.
