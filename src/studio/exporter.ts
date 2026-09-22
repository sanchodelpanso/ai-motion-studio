import { sample, sampleBase, type Compiled, type SceneDoc } from '../engine';
import { SceneRenderer, aspectSize } from '../render/SceneRenderer';

async function offscreen(compiled: Compiled, width: number, preserve: boolean) {
  const [vw, vh] = aspectSize(compiled.stage);
  const canvas = document.createElement('canvas');
  const renderer = new SceneRenderer(canvas, { preserveDrawingBuffer: preserve });
  renderer.load(compiled);
  renderer.setSize(width, Math.round(width * vh / vw), 1);
  // Model files load asynchronously; wait so the export never shows placeholder boxes.
  renderer.apply(sampleBase(compiled));
  await renderer.whenLoaded();
  return { canvas, renderer };
}

export function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function snapshot(compiled: Compiled, time: number, setup: boolean, width = 1920): Promise<Blob> {
  const { canvas, renderer } = await offscreen(compiled, width, true);
  renderer.apply(setup ? sampleBase(compiled) : sample(compiled, time));
  renderer.render(undefined, { captions: !setup });
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(new Error('Could not encode PNG')), 'image/png'));
  renderer.dispose();
  return blob;
}

/** Real-time capture of the full scene to WebM, rendered at the export size (independent of the viewport). */
export interface VideoExportOptions {
  width?: number;
  fps?: number;
  from?: number;
  to?: number;
  audio?: Blob | null;
  audioOffset?: number;
  audioVolume?: number;
  signal?: AbortSignal;
  onProgress?(f: number): void;
}

export async function recordWebm(compiled: Compiled, { width = 1920, fps = 60, from = 0, to = compiled.duration, audio = null, audioOffset = 0, audioVolume = 1, signal, onProgress }: VideoExportOptions = {}): Promise<Blob> {
  const { canvas, renderer } = await offscreen(compiled, width, false);
  const mimeType = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t));
  if (!mimeType) throw new Error('This browser cannot record WebM video.');
  const stream = canvas.captureStream(fps);
  let audioContext: AudioContext | null = null, source: AudioBufferSourceNode | null = null;
  if (audio) {
    audioContext = new AudioContext();
    await audioContext.resume();
    const buffer = await audioContext.decodeAudioData(await audio.arrayBuffer());
    const destination = audioContext.createMediaStreamDestination();
    source = audioContext.createBufferSource(); source.buffer = buffer;
    const gain = audioContext.createGain(); gain.gain.value = audioVolume;
    source.connect(gain).connect(destination);
    destination.stream.getAudioTracks().forEach(track => stream.addTrack(track));
    const timelineStart = Math.max(from, audioOffset), sourceOffset = Math.max(0, from - audioOffset), delay = Math.max(0, audioOffset - from);
    if (sourceOffset < buffer.duration && timelineStart < to) source.start(audioContext.currentTime + delay, sourceOffset, Math.min(buffer.duration - sourceOffset, to - timelineStart));
  }
  const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: width >= 1900 ? 14_000_000 : 8_000_000 });
  const chunks: Blob[] = [];
  recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
  const stopped = new Promise<void>(resolve => { recorder.onstop = () => resolve(); });
  const draw = (t: number) => { renderer.apply(sample(compiled, t)); renderer.render(); };
  from = Math.max(0, Math.min(compiled.duration, from));
  to = Math.max(from, Math.min(compiled.duration, to));
  const span = Math.max(0.01, to - from);
  draw(from);
  recorder.start(250);
  const t0 = performance.now();
  await new Promise<void>(resolve => {
    const frame = () => {
      const elapsed = (performance.now() - t0) / 1000;
      draw(Math.min(from + elapsed, to));
      onProgress?.(Math.min(1, elapsed / span));
      if (!signal?.aborted && elapsed < span + 0.15) requestAnimationFrame(frame); else resolve();
    };
    requestAnimationFrame(frame);
  });
  recorder.stop();
  await stopped;
  try { source?.stop(); } catch { /* it may already have ended */ }
  await audioContext?.close();
  renderer.dispose();
  if (signal?.aborted) throw new DOMException('Export canceled.', 'AbortError');
  return new Blob(chunks, { type: 'video/webm' });
}

const vttTime = (time: number) => {
  const ms = Math.max(0, Math.round(time * 1000)), h = Math.floor(ms / 3_600_000), m = Math.floor(ms / 60_000) % 60, s = Math.floor(ms / 1000) % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(ms % 1000).padStart(3, '0')}`;
};

export function captionsVtt(compiled: Compiled) {
  return `WEBVTT\n\n${compiled.captions.map((caption, index) => `${index + 1}\n${vttTime(caption.start)} --> ${vttTime(caption.end)}\n${caption.text}\n`).join('\n')}`;
}

export function narrationNotes(doc: SceneDoc, compiled: Compiled) {
  const notes = compiled.steps.filter(step => doc.timeline[step.index]?.note).map(step => `- **${vttTime(step.start)}** ${doc.timeline[step.index].note}`);
  return `# ${doc.title}\n\n${doc.description ? `${doc.description}\n\n` : ''}## Narration cues\n\n${notes.length ? notes.join('\n') : '_No narration cues yet._'}\n`;
}
