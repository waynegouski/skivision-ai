// SkiVision AI V6.4a
// Snow spray detection with global camera-motion compensation.
// Keep the existing public function interface unchanged.

export function enhanceSkierMask(
  personMask,
  frame,
  box,
  previousFrame,
  width,
  height,
  opts = {}
) {
  const alpha = new Uint8Array(personMask);
  const spray = new Uint8Array(width * height);

  if (!box) {
    return {
      mask: alpha,
      spray,
      extraPixels: 0,
      reason: 'NO_TRACKED_PERSON'
    };
  }

  if (
    !previousFrame ||
    previousFrame.data.length !== frame.data.length
  ) {
    return {
      mask: alpha,
      spray,
      extraPixels: 0,
      reason: 'NO_PREVIOUS_FRAME'
    };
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

  const current = frame.data;
  const previous = previousFrame.data;

  const luminance = (data, index) => {
    const k = index * 4;

    return (
      data[k] * 0.299 +
      data[k + 1] * 0.587 +
      data[k + 2] * 0.114
    );
  };

  // Estimate camera translation using sampled background pixels.
  // This is a translation-only approximation, not a full Homography.

  let bestDx = 0;
  let bestDy = 0;
  let bestError = Infinity;

  for (let dy = -12; dy <= 12; dy += 2) {
    for (let dx = -12; dx <= 12; dx += 2) {

      let error = 0;
      let samples = 0;

      for (let y = 20; y < height - 20; y += 12) {
        for
