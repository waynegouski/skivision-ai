# SkiVision AI V4 - Multi-Skier Video Overlay

A static, client-side prototype for comparing two ski videos from the same slope.

## Features
- Two local video uploads, manual start-time alignment, synchronized playback.
- Adjustable opacity overlay or side-by-side comparison.
- Browser-based WebM recording and export (no audio).
- No backend, dependencies, CDN, or build step.

## Cloudflare Pages
Use GitHub repository `waynegouski/skivision-ai`, branch `main`, framework `None`, blank build command, build output directory `.` (repository root). Replace the existing four files with these four files via GitHub's upload interface. Cloudflare Pages should deploy automatically after commit.

## Limits
- Manual alignment only; automatic start-point matching and camera-switch handling are not implemented.
- Videos must have similar camera framing for meaningful visual overlay.
- Canvas stretches input video to 1280x720. Export requires MediaRecorder and WebM support.
- Recording is silent. Long videos may consume substantial browser memory.
- Test on desktop Edge/Chrome with short MP4 H.264 clips first.
