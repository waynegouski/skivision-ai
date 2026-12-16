// SkiVision AI V6.5: conservative equipment and real snow spray enhancement.
// Drop-in replacement for the existing enhanceSkierMask API.
// No model initialization or imports in this module.
export function enhanceSkierMask(personMask, frame, box, previousFrame, width, height, opts = {}) {
  const w = Number(width), h = Number(height);
  const validSize = Number.isInteger(w) && Number.isInteger(h) && w > 0 && h > 0 && w * h <= 16777216;
  const size = validSize ? w * h : 0;
  const alpha = new Uint8Array(size);
  const spray = new Uint8Array(size);
  const result = (reason, extraPixels = 0) => ({ mask: alpha, spray, extraPixels, reason });
  if (!validSize || !personMask || personMask.length !== size) return result('INVALID_INPUT');
  alpha.set(personMask);
  if (!Array.isArray(box) || box.length !== 4) return result('NO_TRACKED_PERSON');
  if (!frame?.data || frame.data.length !== size * 4) return result('INVALID_FRAME');
  if (!previousFrame?.data || previousFrame.data.length !== size * 4) return result('NO_PREVIOUS_FRAME');
  const coords = box.map(Number);
  if (!coords.every(Number.isFinite)) return result('INVALID_BOX');
  const [x0, y0, x1, y1] = coords;
  if (x1 <= x0 || y1 <= y0) return result('INVALID_BOX');
  const padValue = Number(opts.pad);
  const thresholdValue = Number(opts.motionThreshold);
  const pad = Number.isFinite(padValue) ? Math.max(0, Math.min(30, padValue)) : 12;
  const threshold = Number.isFinite(thresholdValue) ? Math.max(15, Math.min(100, thresholdValue)) : 32;
  const left = Math.max(1, Math.floor(x0 - pad));
  const right = Math.min(w - 2, Math.ceil(x1 + pad));
  const top = Math.max(1, Math.floor(y0 + (y1 - y0) * 0.45));
  const bottom = Math.min(h - 2, Math.ceil(y1 + pad));
  if (left > right || top > bottom) return result('EMPTY_SEARCH_AREA');
  const pixels = frame.data, previous = previousFrame.data;
  let extraPixels = 0;
  for (let y = top; y <= bottom; y++) {
    for (let x = left; x <= right; x++) {
      const i = y * w + x, k = i * 4;
      if (alpha[i] > 65) continue;
      const lum = pixels[k] * 0.299 + pixels[k + 1] * 0.587 + pixels[k + 2] * 0.114;
      const oldLum = previous[k] * 0.299 + previous[k + 1] * 0.587 + previous[k + 2] * 0.114;
      const motion = Math.abs(lum - oldLum);
      if (lum < 155 || motion < threshold) continue;
      let nearSkier = false;
      for (let dy = -7; dy <= 7 && !nearSkier; dy += 2) {
        for (let dx = -7; dx <= 7; dx += 2) {
          const xx = x + dx, yy = y + dy;
          if (xx < 0 || xx >= w || yy < 0 || yy >= h) continue;
          if (personMask[yy * w + xx] > 65) { nearSkier = true; break; }
        }
      }
      if (!nearSkier) continue;
      const opacity = Math.min(140, Math.max(20, Math.round((motion - threshold) * 1.4) + 28));
      alpha[i] = Math.max(alpha[i], opacity);
      spray[i] = opacity;
      extraPixels++;
    }
  }
  return result(extraPixels ? 'SNOW_SPRAY_DETECTED' : 'NO_SNOW_SPRAY', extraPixels);
}
