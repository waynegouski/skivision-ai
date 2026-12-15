import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

// Create output directories
fs.mkdirSync('dist/vendor', { recursive: true });

// Copy website files
for (const name of [
  'index.html',
  'style.css',
  'app.js',
  'opencv-worker.js'
]) {
  fs.copyFileSync(name, path.join('dist', name));
}

const source = 'vendor/opencv.js';
const dest = 'dist/vendor/opencv.js';

// Prefer local OpenCV.js when available
if (fs.existsSync(source)) {
  console.log('Using local OpenCV.js');
  fs.copyFileSync(source, dest);
} else {
  console.log('Downloading OpenCV.js...');

  const url = 'https://docs.opencv.org/4.12.0/opencv.js';

  let downloaded = false;

  for (let attempt = 1; attempt <= 3; attempt++) {
    const controller = new AbortController();

    const timeout = setTimeout(
      () => controller.abort(),
      180000
    );

    try {
      console.log(`Download attempt ${attempt}/3`);

      const response = await fetch(url, {
        signal: controller.signal
      });

      if (!response.ok || !response.body) {
        throw new Error(
          `OpenCV download HTTP ${response.status}`
        );
      }

      await pipeline(
        Readable.fromWeb(response.body),
        fs.createWriteStream(dest)
      );

      downloaded = true;
      break;

    } catch (error) {
      console.error(
        `Attempt ${attempt} failed:`,
        error.message
      );

      if (fs.existsSync(dest)) {
        fs.unlinkSync(dest);
      }

    } finally {
      clearTimeout(timeout);
    }
  }

  if (!downloaded) {
    throw new Error(
      'OpenCV.js download failed after 3 attempts.'
    );
  }
}

// Verify downloaded file
const size = fs.statSync(dest).size;

if (size < 100000) {
  throw new Error('OpenCV.js file too small');
}

console.log('OpenCV.js ready');
console.log('File size:', size, 'bytes');
console.log('SkiVision AI build completed successfully');
