# SkiVision AI V6.6.7 Gate-Occlusion Diagnostic Beta

Based on V6.6.6. Preserves Lite0/Lite2 detection, global trajectory, candidate recovery, and focused optical flow.

## New
- `gate-aware.js` marks red/blue gate-colored pixels and a small neighboring exclusion zone.
- Computes overlap of an estimated skier box with gate-colored regions.
- When >22% of a predicted box overlaps likely gate color, labels `GATE_OCCLUDED` (orange) instead of claiming reliable optical-flow tracking.
- Frames OBSERVED/RECOVERED and first 42 frames remain untouched by this postprocessor.

## Critical scope
This is a **gate occlusion diagnostic**, NOT yet automatic PASSED/ACTIVE/NEXT gate sequencing. A single frame cannot distinguish which of two overlapping gates was previously passed. That requires stable gate IDs, course coordinates, and gate-crossing events across time. This code intentionally does not invent gate identity or use an unverified gate sequence to move the skier box.

The mask uses simple red/blue color rules, which may include clothing or miss shadowed flags. `GATE_OCCLUDED` is a warning, not proof of an incorrect tracker box. The actual 54-frame ski video has not been end-to-end tested with this version.

## Deployment
Upload all files, preserving `scripts/build.mjs`, to a preview branch. Cloudflare Pages build command `npm run build`, output directory `dist`. Keep known-good main intact until browser testing.

## Test
Review frames 43-48 and check whether orange warnings coincide with overlapping flags. Confirm frames 1-42 remain unchanged and frames 53-54 remain honestly missing if no reliable detection is available. Do not treat this beta as finished gate-order tracking or a two-skier composite.
