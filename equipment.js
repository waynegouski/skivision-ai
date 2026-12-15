// SkiVision AI V6.4a
// Snow spray detection with camera-motion compensation.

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

  // Estimate camera translation using background pixels.
  // This is translation-only, not full Homography.

  let bestDx = 0;
  let bestDy = 0;
  let bestError = Infinity;

  for (let dy = -12; dy <= 12; dy += 2) {
    for (let dx = -12; dx <= 12; dx += 2) {

      let error = 0;
      let samples = 0;

      for (let y = 20; y < height - 20; y += 12) {
        for (let x = 20; x < width - 20; x += 12) {

          // Exclude skier surroundings.
          if (
            x >= x0 - pad &&
            x <= x1 + pad &&
            y >= y0 - pad &&
            y <= y1 + pad
          ) {
            continue;
          }

          const px = x - dx;
          const py = y - dy;

          if (
            px < 0 || px >= width ||
            py < 0 || py >= height
          ) {
            continue;
          }

          const currentIndex = y * width + x;
          const previousIndex = py * width + px;

          error += Math.abs(
            luminance(current, currentIndex) -
            luminance(previous, previousIndex)
          );

          samples++;
        }
      }

      if (!samples) continue;

      const averageError = error / samples;

      if (averageError < bestError) {
        bestError = averageError;
        bestDx = dx;
        bestDy = dy;
      }
    }
  }

  if (!Number.isFinite(bestError)) {
    return {
      mask: alpha,
      spray,
      extraPixels: 0,
      reason: 'CAMERA_ESTIMATION_FAILED'
    };
  }

  let extraPixels = 0;

  const left = Math.max(1, Math.floor(x0 - pad));
  const right = Math.min(
    width - 2,
    Math.ceil(x1 + pad)
  );

  const top = Math.max(
    1,
    Math.floor((y0 + y1) / 2)
  );

  const bottom = Math.min(
    height - 2,
    Math.ceil(y1 + pad)
  );

  for (let y = top; y <= bottom; y++) {
    for (let x = left; x <= right; x++) {

      const px = x - bestDx;
      const py = y - bestDy;

      if (
        px < 0 || px >= width ||
        py < 0 || py >= height
      ) {
        continue;
      }

      const i = y * width + x;

      if (alpha[i] > 50) continue;

      const previousIndex = py * width + px;

      const brightness = luminance(current, i);

      const difference = Math.abs(
        brightness -
        luminance(previous, previousIndex)
      );

      if (
        brightness < 155 ||
        difference < threshold
      ) {
        continue;
      }

      // Require proximity to tracked skier.
      let nearSkier = false;

      for (
        let oy = -5;
        oy <= 5 && !nearSkier;
        oy += 2
      ) {
        for (let ox = -5; ox <= 5; ox += 2) {

          const nx = x + ox;
          const ny = y + oy;

          if (
            nx >= 0 && nx < width &&
            ny >= 0 && ny < height &&
            personMask[ny * width + nx] > 65
          ) {
            nearSkier = true;
            break;
          }
        }
      }

      if (!nearSkier) continue;

      const opacity = Math.min(
        115,
        Math.round(
          (difference - threshold) * 1.3
        ) + 28
      );

      alpha[i] = Math.max(alpha[i], opacity);
      spray[i] = opacity;

      extraPixels++;
    }
  }

  return {
    mask: alpha,
    spray,
    extraPixels,
    reason: 'MOTION_COMPENSATED',
    cameraDx: bestDx,
    cameraDy: bestDy,
    backgroundError: bestError
  };
}
