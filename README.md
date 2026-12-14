# SkiVision AI V5.4.2b tracking patch

This is a targeted patch, **not a complete deployable website**. It adds `tracker.js` for conservative connected-component person-mask tracking to V5.4.2a. It does not alter the verified 1280x720 background rendering or OpenCV worker.

## Integration
1. Keep the working V5.4.2a files in your repository.
2. Add `tracker.js` at the same level as `app.js`.
3. At the top of `app.js` add: `import {SkierTracker} from './tracker.js';`
4. After your existing `AW=640,AH=360` constants, create `const skierTracker=new SkierTracker(AW,AH);` (if using different variable names, adapt accordingly).
5. During each analysis run call `skierTracker.reset()` before the loop.
6. After MediaPipe produces `mask=segment(bLow,p.confidence)`, use `const tracked=skierTracker.update(mask);` and pass `tracked.mask` into the high-resolution composition mask pipeline instead of the raw `mask`.
7. Display `skierTracker.stats()` after analysis. The tracker does NOT extrapolate missing skier pixels; it outputs an empty mask when detection is uncertain.
8. Ensure `scripts/build.mjs` copies `tracker.js` into `dist` (e.g. add `'tracker.js'` to the copied files list).

## Why this is intentionally limited
The prior selfie segmentation model often misses distant skiers. A tracker cannot reconstruct absent pixels or ski equipment reliably. This patch improves identity continuity when masks are present, but does not guarantee a visible B on every frame. It is not a trained skier instance segmenter. Full integration and Firefox end-to-end validation are still required.
