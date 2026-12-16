# SkiVision AI V6.7.6b: OpenCV initialization and video status hotfix

This is a complete deployable source package based on the V6.7.6a source archive, not an old tracking experiment.

## Targeted fixes
1. Removes `await lib` on the Emscripten OpenCV Module thenable in `app.js`. Uses direct `onRuntimeInitialized` / `Module.then(callback)` and resolves only a boolean, never the Module object. This addresses the observed Firefox `cv/Module.then` script timeout pattern, but browser runtime success is not yet verified.
2. Registers `loadedmetadata`, `loadeddata` and `error` handlers BEFORE assigning the selected video URL and calling `load()`. Immediately displays the filename and loading state, then duration/resolution or decoder error.
3. Retains the existing Lite0/Lite2 detection, multi-view camera compensation, global tracking and gate-anchored trajectory logic. No old frame-number-specific tuning.
4. Adds a 45-second timeout message for OpenCV initialization.

## Known limitations
- OpenCV.js is still loaded on the main browser thread on demand for background registration. This fix removes the nonstandard Promise assimilation but does not eliminate CPU blocking during initial script execution. A Worker refactor may be needed if Firefox continues reporting script timeouts.
- The video must be decodable by Firefox. This code can report a decoder failure, not fix an unsupported codec.
- No actual Cloudflare deployment or Firefox video test was performed for this package.

## Deploy
Extract all files preserving `scripts/build.mjs`. Recommend a preview branch first; `main` automatically deploys production. Cloudflare Pages build command `npm run build`, output directory `dist`. The OpenCV asset is fetched at build time.

## Validate
1. Open the V6.7.6b preview and select `385_4300.MP4`. Filename should appear immediately, then metadata and decode status.
2. Run the existing detection workflow; verify Lite0/Lite2 tracking has not changed.
3. Only after detection, click the background gate registration button to trigger OpenCV loading. Check the status and Firefox Console.
