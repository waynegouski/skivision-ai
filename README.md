# SkiVision AI V6.6.18 - Temporal Multi-View Identity Experiment

Built **directly from the supplied V6.6.17 source files**. This is a complete Cloudflare Pages source package, not a patch or a replacement with the later V6.7.x diagnostic.

## Preserved
- Original V6.6.17 Lite0/Lite2 detection, fusion, global tracking and V6.6.16 baseline pipeline.
- Existing gate-aware, flow, anchor, bidirectional and final-frame modules are copied unchanged.
- Yellow dashed MULTIVIEW TEST remains a separate hypothesis and never replaces the baseline green box.

## Targeted changes
- `multiview-tracker.js`: the multi-view anchor must have visually similar candidates in both earlier and later sampled frames, with nonzero apparent motion. A single large high-confidence stationary flag should not win solely on area.
- Multi-view forward/backward linking now gates by appearance similarity, displacement and box scale.
- UI reports anchor frame, temporal support and apparent movement. Filename appears as soon as a video is selected; metadata handlers are registered before loading.
- Added complete `scripts/build.mjs`, using the supplied pinned MediaPipe package and official Lite0/Lite2 model paths. Corrected URL strings instead of copied HTML anchor tags.

## Important caveats
- Apparent motion in screen coordinates does **not** establish motion relative to the course; camera pans can move flags. This is a heuristic anchor filter, not full camera-motion compensation.
- The V6.6.16 baseline retains frame-42-specific recovery settings. They are deliberately unchanged, so this experiment does not claim those settings generalize to 385_4300.MP4.
- This does NOT provide skier segmentation, snow spray preservation, double-skier compositing or automatic gate time synchronization.
- The synthetic regression verifies that a moving candidate wins over a stationary flag, but does NOT verify the real video or correct identity.

## Deploy
Upload all extracted files to a GitHub preview branch (e.g. `v6.6.18-temporal-anchor`) with `scripts/build.mjs` preserved. Cloudflare Pages build command `npm run build`, output directory `dist`. Do not overwrite the current `main` branch until browser tests succeed.

## Test
Upload 385_4300.MP4, use 2 FPS and threshold 0.15 first, and inspect the yellow dashed MULTIVIEW TEST separately from the green baseline. Note the first incorrect frame, whether it follows a flag or a different object, and the chosen anchor frame. This is a diagnostic, not a validated accuracy improvement.

## Validation
JS syntax checked. Synthetic moving-object versus static-flag regression passed. ZIP integrity checked. Cloudflare build and Firefox end-to-end processing not verified.
