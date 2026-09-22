import { sample, sampleBase, type Compiled } from '../engine';
import { SceneRenderer, aspectSize } from '../render/SceneRenderer';

function offscreen(compiled: Compiled, width: number, preserve: boolean) {
  const [vw, vh] = aspectSize(compiled.stage);
  const canvas = document.createElement('canvas');
  const renderer = new SceneRenderer(canvas, { preserveDrawingBuffer: preserve });
  renderer.load(compiled);
  renderer.setSize(width, Math.round(width * vh / vw), 1);
  return { canvas, renderer };
}

export function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function snapshot(compiled: Compiled, time: number, setup: boolean, width = 1920): Promise<Blob> {
  const { canvas, renderer } = offscreen(compiled, width, true);
  renderer.apply(setup ? sampleBase(compiled) : sample(compiled, time));
  renderer.render(undefined, { captions: !setup });
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(new Error('Could not encode PNG')), 'image/png'));
  renderer.dispose();
  return blob;
}

/** Real-time capture of the full scene to WebM, rendered at the export size (independent of the viewport). */
export async function recordWebm(compiled: Compiled, { width = 1920, onProgress }: { width?: number; onProgress?(f: number): void } = {}): Promise<Blob> {
  const { canvas, renderer } = offscreen(compiled, width, false);
  const mimeType = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t));
  if (!mimeType) throw new Error('This browser cannot record WebM video.');
  const recorder = new MediaRecorder(canvas.captureStream(60), { mimeType, videoBitsPerSecond: 14_000_000 });
  const chunks: Blob[] = [];
  recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
  const stopped = new Promise<void>(resolve => { recorder.onstop = () => resolve(); });
  const draw = (t: number) => { renderer.apply(sample(compiled, t)); renderer.render(); };
  draw(0);
  recorder.start(250);
  const t0 = performance.now();
  await new Promise<void>(resolve => {
    const frame = () => {
      const t = (performance.now() - t0) / 1000;
      draw(Math.min(t, compiled.duration));
      onProgress?.(Math.min(1, t / compiled.duration));
      if (t < compiled.duration + 0.15) requestAnimationFrame(frame); else resolve();
    };
    requestAnimationFrame(frame);
  });
  recorder.stop();
  await stopped;
  renderer.dispose();
  return new Blob(chunks, { type: 'video/webm' });
}
