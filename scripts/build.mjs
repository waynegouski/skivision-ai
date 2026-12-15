import fs from 'node:fs';
import path from 'node:path';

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

// Copy locally hosted OpenCV.js
const source = 'vendor/opencv.js';
const dest = 'dist/vendor/opencv.js';

if (!fs.existsSync(source)) {
  throw new Error(
    'Missing vendor/opencv.js. Upload OpenCV.js to GitHub first.'
  );
}

fs.copyFileSync(source, dest);

// Verify OpenCV.js file size
const size = fs.statSync(dest).size;

if (size < 100000) {
  throw new Error('OpenCV.js file too small');
}

console.log('OpenCV.js copied successfully');
console.log('File size:', size, 'bytes');
console.log('SkiVision AI build completed successfully');
