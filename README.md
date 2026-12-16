# SkiVision AI V6.6.1 Full-Video Global Tracking Beta

This is a COMPLETE, independent Cloudflare Pages detection-and-tracking benchmark, based on V6.6. It does not replace the working A+B compositor.

## Implementation
1. Analyze the **entire selected B video** with both EfficientDet-Lite0 and EfficientDet-Lite2 at the selected 2/5/10 FPS.
2. Save all person candidates from both models, not just the highest-scoring box. Fuse overlapping candidates (IoU > 0.45).
3. After all frames are processed, run a whole-video dynamic-programming track association using detection confidence, spatial continuity, size change and overlap.
4. Select a long, smooth track globally rather than committing to the highest-confidence detection in frame one.
5. Interpolate gaps of up to five missing sampled frames **only between two observed boxes**. The interpolated position is marked and is NOT a reconstructed skier image.
6. Review each frame and export every candidate plus the selected global trajectory as CSV.

## Important limitations
- The global scoring is a heuristic. It can select a different visible person or switch identity when trajectories cross. It does NOT yet incorporate gate positions, person appearance embeddings, ByteTrack, or a trained skier-specific model.
- The 640x360 sampling and 2/5/10 FPS may miss small or fast-moving skiers. Full video processing may take time and memory.
- There is NO person segmentation, skis/poles/snow spray extraction, course alignment, A/B synchronization or WebM composite export in this standalone V6.6.1 benchmark.
- No actual Firefox/Cloudflare end-to-end validation has been completed. JS syntax, synthetic trajectory unit test, DOM reference checks and ZIP integrity were checked.

## Deploy
Use a new Cloudflare Pages preview project or GitHub branch `v6.6.1-global-tracking`; do NOT overwrite the existing main production compositor.
- Build command: `npm run build`
- Output directory: `dist`
- Root directory: repository root
- The build copies `global-tracker.js` and downloads Lite0/Lite2 models at build time.

## Test
Upload `412_9330.mov`, use the same 5 FPS and 0.15 threshold as V6.6, and analyze the full video. Inspect the selected box near 8.4-9.4 seconds and after the final gate. Download the CSV and distinguish OBSERVED vs INTERPOLATED vs MISSING. Only integrate the track into the compositor after the target identity is visually confirmed across the entire run.
