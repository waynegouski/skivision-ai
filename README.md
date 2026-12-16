# SkiVision AI V6.6.3 - Confidence-Aware Global Tracking Beta

A complete deployable **independent skier detection/tracking diagnostic** built from V6.6.2. This is NOT the final two-video compositor.

## Problem found in the actual V6.6.1 candidate CSV
The previous global track at 9.4-10.2 seconds followed small low-confidence boxes around x=432-470, even though high-confidence candidate detections at 9.6, 9.8 and 10.0 seconds were around x=282, 241 and 190. This is evidence of a likely identity switch, but video pixels are still needed to confirm which person is correct.

## Fix
- Keep the early, sizeable skier identity anchor.
- Exclude candidates with score below 0.30 from the reliable trajectory (the detector still logs all candidates).
- Weight detection confidence more strongly, reduce the per-observation reward that previously favored long low-confidence detours.
- Penalize sudden velocity changes and allow gaps up to eight sampled frames.
- Interpolate box **position only** between reliable observations. An interpolated box is not an extracted skier and does not prove visual identity.
- Do not invent a skier at the end when there are no reliable detections.

## Regression against `SkiVision_V6_6_1_Global_Tracking(2).csv`
- Input: 54 sampled frames at 5 FPS.
- At 9.6, 9.8, 10.0 seconds the revised tracker chooses high-confidence candidate positions x=282, x=241, x=190 instead of low-confidence x=447, x=454, x=461.
- The gap from 8.4 to 9.4 seconds may be interpolated, and 10.2-10.6 seconds remain MISSING.
- This is a **candidate-coordinate regression**, not an image-identity or end-to-end browser test. Lower-confidence real skier detections may be excluded.

## Deploy
Extract all files, preserving `scripts/build.mjs`. Cloudflare Pages build command `npm run build`, output `dist`. Use a preview branch first; the user's `main` branch deploys to production.

## Test
Upload the same B ski clip, choose FPS 5, detector threshold 0.15, start 0, duration 0. Inspect the selected green boxes at 7.8-10.6 seconds and compare with the actual skier in the video. Export the CSV and check OBSERVED/INTERPOLATED/MISSING. Do not integrate into the compositor until the visual identity is confirmed.
