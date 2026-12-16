// SkiVision AI V6.5.1 - reusable full-video export controller.
// This module does NOT perform background registration or segmentation.
// The host app must provide renderFrame(timeSeconds, canvas), returning a Promise.
export class SkiVisionVideoExporter {
  constructor({canvas, renderFrame, onProgress = () => {}}) {
    if (!(canvas instanceof HTMLCanvasElement)) throw new TypeError('canvas must be an HTMLCanvasElement');
    if (typeof renderFrame !== 'function') throw new TypeError('renderFrame callback required');
    this.canvas = canvas;
    this.renderFrame = renderFrame;
    this.onProgress = onProgress;
    this.cancelled = false;
    this.running = false;
  }
  cancel() { this.cancelled = true; }
  async generate({duration, fps = 15, fileName = 'SkiVision_Composite.webm'} = {}) {
    if (this.running) throw new Error('An export is already running');
    if (!Number.isFinite(duration) || duration <= 0 || duration > 3600) throw new RangeError('Invalid duration');
    if (!Number.isInteger(fps) || fps < 1 || fps > 30) throw new RangeError('FPS must be 1-30');
    if (!this.canvas.captureStream || typeof MediaRecorder === 'undefined') throw new Error('MediaRecorder is unavailable');
    const mime = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find(x => MediaRecorder.isTypeSupported(x));
    if (!mime) throw new Error('No supported WebM encoder');
    this.running = true; this.cancelled = false;
    const stream = this.canvas.captureStream(0);
    const track = stream.getVideoTracks()[0];
    if (!track?.requestFrame) { stream.getTracks().forEach(t => t.stop()); this.running = false; throw new Error('Manual captureStream requestFrame is unavailable'); }
    const chunks = [];
    const recorder = new MediaRecorder(stream, {mimeType: mime});
    const done = new Promise((resolve, reject) => {
      recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
      recorder.onerror = e => reject(e.error || new Error('Recording failed'));
      recorder.onstop = () => resolve(new Blob(chunks, {type: mime}));
    });
    let rendered = 0;
    try {
      recorder.start(1000);
      const count = Math.ceil(duration * fps);
      // MediaRecorder timestamps are based on real elapsed time, not virtual timestamps.
      // Pace each frame in real time so the exported duration matches the source timeline.
      const started = performance.now();
      for (let i = 0; i < count; i++) {
        if (this.cancelled) break;
        const time = i / fps;
        await this.renderFrame(time, this.canvas);
        track.requestFrame(); rendered++;
        this.onProgress({frame: rendered, total: count, percent: Math.round(rendered / count * 100), seconds: time});
        const target = started + (i + 1) * 1000 / fps;
        const wait = target - performance.now();
        if (wait > 0) await new Promise(resolve => setTimeout(resolve, wait));
      }
      if (recorder.state !== 'inactive') recorder.stop();
      const blob = await done;
      if (!blob.size) throw new Error('Encoder returned an empty video');
      return {blob, fileName, frames: rendered, requestedDuration: duration, cancelled: this.cancelled, mime};
    } catch (error) {
      if (recorder.state !== 'inactive') recorder.stop();
      throw error;
    } finally {
      stream.getTracks().forEach(t => t.stop());
      this.running = false;
    }
  }
  static download({blob, fileName}) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url; link.download = fileName;
    document.body.appendChild(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
}
