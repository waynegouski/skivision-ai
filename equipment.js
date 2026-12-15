// SkiVision AI V6.4a
// Equipment & Snow Spray Enhancement
//
// Compatible with the original enhanceSkierMask API.
// No MediaPipe or OpenCV initialization in this module.

export function enhanceSkierMask(
  personMask,
  frame,
  box,
  previousFrame,
  width,
  height,
  opts = {}
) {
  const size = width * height;

  const alpha = new Uint8Array(size);
  const spray = new Uint8Array(size);

  // Preserve the original person mask.
  if (personMask && personMask.length === size) {
    alpha.set(personMask);
  }

  const emptyResult = (reason) => ({
    mask: alpha,
    spray,
    extraPixels: 0,
    reason
  });

  if (!box || box.length !== 4) {
    return emptyResult("NO_TRACKED_PERSON");
  }

  if (!frame || !frame.data) {
    return emptyResult("NO_FRAME");
  }

  const pixels = frame.data;

  if (pixels.length !== size * 4) {
    return emptyResult("INVALID_FRAME_SIZE");
  }

  const pad = Math.max(
    0,
    Math.min(24, Number(opts.pad) || 10)
  );

  const threshold = Math.max(
    15,
    Math.min(100, Number(opts.motionThreshold) || 36)
  );

  const [x0, y0, x1, y1] = box;

  if (![x0, y0, x1, y1].every(Number.isFinite)) {
    return emptyResult("INVALID_TRACKING_BOX");
  }

  const bx0 = Math.max(1, Math.floor(x0 - pad));
  const bx1 = Math.min(width - 2, Math.ceil(x1 + pad));

  const by0 = Math.max(1, Math.floor(y0 - pad));
  const by1 = Math.min(height - 2, Math.ceil(y1 + pad));

  if (
    !previousFrame ||
    !previousFrame.data ||
    previousFrame.data.length !== pixels.length
  ) {
    return emptyResult("NO_PREVIOUS_FRAME");
  }

  const prev = previousFrame.data;

  let extraPixels = 0;

  // Focus on the lower half of the skier,
  // where skis and snow spray are more likely.
  const startY = Math.max(
    by0,
    Math.floor((y0 + y1) / 2)
  );

  for (let y = startY; y <= by1; y++) {
    for (let x = bx0; x <= bx1; x++) {

      const i = y * width + x;
      const k = i * 4;

      // Never replace an already detected person pixel.
      if (alpha[i] > 50) {
        continue;
      }

      const luminance =
        pixels[k] * 0.299 +
        pixels[k + 1] * 0.587 +
        pixels[k + 2] * 0.114;

      const previousLuminance =
        prev[k] * 0.299 +
        prev[k + 1] * 0.587 +
        prev[k + 2] * 0.114;

      const motion = Math.abs(
        luminance - previousLuminance
      );

      // Candidate snow pixels should be bright
      // and exhibit visible frame-to-frame change.
      if (
        luminance < 155 ||
        motion < threshold
      ) {
        continue;
      }

      // Only accept motion close to the skier mask.
      let nearSkier = false;

      for (let dy = -5; dy <= 5 && !nearSkier; dy += 2) {
        for (let dx = -5; dx <= 5; dx += 2) {

          const xx = x + dx;
          const yy = y + dy;

          if (
            xx < 0 ||
            xx >= width ||
            yy < 0 ||
            yy >= height
          ) {
            continue;
          }

          const neighbor = yy * width + xx;

          if (personMask[neighbor] > 65) {
            nearSkier = true;
            break;
          }
        }
      }

      if (!nearSkier) {
        continue;
      }

      // Keep real snow pixels partially transparent.
      const value = Math.min(
        115,
        Math.round((motion - threshold) * 1.3) + 28
      );

      alpha[i] = Math.max(alpha[i], value);
      spray[i] = value;

      extraPixels++;
    }
  }

  return {
    mask: alpha,
    spray,
    extraPixels,
    reason: "MOTION_AUGMENTED"
  };
}
