# SkiVision AI V6.5.5 Gate Ghosting Diagnostic

**This is a diagnostic add-on, not a complete replacement website.** It deliberately does not change your working model initialization, tracker, A/B start, duration, FPS, background alignment, or WebM export.

## Install
1. Upload `diagnostics.js` to the repository root.
2. Ensure `scripts/build.mjs` copies `diagnostics.js` to `dist` alongside `app.js`.
3. Add `import {createGateDiagnostics} from './diagnostics.js';` to the top of the existing module `app.js`.
4. Create the UI once: `const gateDiagnostics = createGateDiagnostics({mount: document.querySelector('main') || document.body, width:640, height:360});`
5. In the existing frame-analysis loop, immediately after obtaining the original B `ImageData`, raw MediaPipe mask, and final mapped B layer, call:

```js
gateDiagnostics.update({
  source: b,                 // original B ImageData (640x360)
  rawMask: raw,             // RAW MediaPipe mask, before tracker/fading/snow
  mappedLayer: layer,       // mapped B layer canvas (rescaled to 640x360 for diagnosis)
  timeA: A.currentTime,
  timeB: B.currentTime
});
```

6. Keep the existing final composite unchanged. Pause at a frame with ghosting and compare the three panels.

## Interpret
- Gate appears white in raw mask: MediaPipe is including gate/background pixels.
- Raw mask clean but mapped layer shows gate: tracker/mask augmentation or layer mapping is introducing it.
- Mapped B layer clean but final composite ghosts: inspect final render/canvas reuse, or gate mismatch already present in A.

This does not auto-fix gate ghosting. It isolates the stage without reducing B capture rate. The current repository app.js was not available as a file in this runtime, so the exact integration points must be adjusted to its actual variable names. JavaScript syntax is checked; Firefox integration is not tested.
