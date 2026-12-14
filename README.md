# SkiVision AI V5.2 Auto Match - OpenCV loading fix

## Fixes
- OpenCV.js asynchronous loader now supports Promise-valued `cv` and waits for WASM initialization.
- Two official OpenCV.js CDN URLs are attempted, each with a timeout and visible diagnostic output.
- Explicit checks for ORB, BFMatcher, findHomography, imread, matFromArray.
- The Auto Match button stays disabled until the required APIs are ready.
- Retry and diagnostic buttons are included.

## Important
This fixes the loader logic, but **cannot guarantee network access or that the official prebuilt OpenCV.js exposes ORB**. If the page reports missing ORB, a custom OpenCV.js build with ORB bindings is required. A locally hosted, verified OpenCV.js build is the long-term solution. Browser runtime validation is still required.

## Deploy
Extract and upload all four files to a TEST branch in GitHub repo `waynegouski/skivision-ai`, using Add file > Upload files. Cloudflare Pages preview deployments can then test the branch without overwriting production. No build command, output directory `.`. Videos are not uploaded to any server.

## Functional scope
Automatic background registration only; skier selection is still a manual rectangular crop. No automatic skier segmentation, tracking, or gate-crossing time sync.
