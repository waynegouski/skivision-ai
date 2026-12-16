# SkiVision AI V6.6.19a - Image Embedding ReID Feasibility

Standalone diagnostic source for Cloudflare Pages, **not** a replacement for the V6.6.17 tracking/compositing baseline.

## What it does
- Lite0 and Lite2 independently detect `person` candidates in sampled video frames.
- Extract a 128x128 crop from each detected candidate, preserving aspect ratio.
- Use the official MediaPipe MobileNet-V3 Small Image Embedder to generate learned image feature vectors.
- Automatically choose a provisional reference from early frames and compute cosine similarity of all candidate crops to that reference.
- Draw blue Lite0, orange Lite2, and green highest-similarity candidate boxes. Click a box to correct the identity reference and recompute similarities without rerunning the models.
- Export a per-frame CSV of candidate coordinates, detection confidence and cosine similarity.

## Important limitations
- MobileNet-V3 Small is a general image embedder, NOT an OSNet or person-ReID model trained to preserve identity across camera views.
- Highest cosine similarity is NOT a probability of matching the correct skier. The green box is a diagnostic candidate, not a verified track.
- The initial automatically selected reference may be wrong. Correct it by clicking the intended candidate when clearly visible.
- Small distant skiers, occlusion, similar clothing, gates and large camera viewpoint changes may still cause mismatches.
- It does not provide background motion compensation, gate matching, person segmentation, skis/poles/snow-spray extraction or final two-skier video merging.
- The full video is sampled at 2 or 5 FPS and candidate crops are embedded on the browser main thread. Analysis may take time.

## Deploy
Extract all files to a GitHub preview branch, preserving `scripts/build.mjs`. Cloudflare Pages build command `npm run build`, output `dist`. Avoid overwriting production `main` until tested.

## Validation
JS syntax and ZIP integrity checked. Model URL and ImageEmbedder API verified against official Google AI Edge documentation. No Firefox/Cloudflare end-to-end execution or actual skier-identity accuracy validation completed.
