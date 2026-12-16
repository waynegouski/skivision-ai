# SkiVision AI V6.6.12 Bidirectional Framewise Tracking Beta

Complete Cloudflare Pages tracking diagnostic based on V6.6.11. This is not a two-skier composite.

## Fixes
- Preserve V6.6.10's clean frame-43 anchor and the reliable frame-48 detection.
- Run two **independent adjacent-frame image matching chains**: 43→44→45→46→47 and 48→47→46→45→44. One chain failing does not prevent the other from reaching the intermediate frames.
- Compare both estimates. Accept `BIDIRECTIONAL_MATCHED` (teal) only if their positions agree within 18 pixels and each appearance match is within its configured error limit.
- If only one direction succeeds, require a stricter error <=42 and drift <=35 pixels from the anchor-to-anchor motion prior; label it `ONE_WAY_TENTATIVE` (yellow), not a confirmed detection.
- If both fail or conflict, mark `UNVERIFIED` with no box and display the reason. Do not reuse the stale V6.6.8 cubic interpolation.
- Keep the left/right comparison and original candidate CSV export.

## Validation
- JS syntax and ZIP integrity checks passed.
- Synthetic 6-frame textured moving target with a stationary red flag: 4/4 intermediate frames were `BIDIRECTIONAL_MATCHED` at x=48,56,64,72; both anchors preserved.

## Limitations
- The actual ski video for this 54-frame test is not present in this execution session. Browser/real-video correctness of frames 44–47 is NOT verified.
- This is color/texture template matching, not an instance segmentation model. Red gate occlusion, large skier pose changes and camera movement can still defeat matching.
- Frame 53–54 logic is unchanged. No third detector or automatic confirmed gate order.
- No final two-skier composition, skis/poles or snow-spray extraction.

## Deployment
Upload all extracted files to a GitHub preview branch, preserving `scripts/build.mjs`. Cloudflare Pages build command `npm run build`, output `dist`. Keep known-good `main` intact until frame-by-frame validation.

## Test
Use the same video, 5 FPS and threshold 0.15. Check frame 43 CLEAN_ANCHOR, frames 44–47 (teal BIDIRECTIONAL_MATCHED or yellow ONE_WAY_TENTATIVE), and frame 48 RECOVERED. The UI should show directional error/rejection details. Verify frames 1–42 remain unchanged.
