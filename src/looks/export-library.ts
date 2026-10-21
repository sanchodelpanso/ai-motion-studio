// Exporting the look library's 2D showcases as a page to share: every look's current version, each drawn
// application rendered frame by frame (as a storyboard video is), encoded to H.264 here with WebCodecs and sent
// to the dev server, which turns it into a looping animated WebP and, at the end, writes the page beside them.
// Given one look's version, only its applications, on a page with no words: a grid of the clips.
import { encoderConfig, yieldTask } from '../storyboard/export-video.ts';
import { SKETCH_FONTS, drawSketch } from '../storyboard/sketches/index.ts';
import { currentVersion, libraryApi, showcaseDoc, type LibraryLook } from './library.ts';
import { serverError } from '../api-fetch.ts';

export interface LibraryExportSettings { width: number; fps: number; look?: string; version?: string }
export interface LibraryExportProgress { clip: number; clips: number; look: string; title: string }
export interface LibraryExportResult { dir: string; url: string; clips: number; bytes: number }

const json = async <T>(r: Response): Promise<T> => {
  const body = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((body as { error?: string }).error ?? serverError(r));
  return body as T;
};

export async function exportLibrary({ width, fps, look: only, version }: LibraryExportSettings, { signal, onProgress }: { signal?: AbortSignal; onProgress?(p: LibraryExportProgress): void } = {}): Promise<LibraryExportResult> {
  const height = Math.round(width * 9 / 16 / 2) * 2;
  // Encoded generously: the server compresses it again, and that pass should start from a clean picture.
  const config = await encoderConfig(width, height, fps, Math.round(width * height * fps * 0.4));
  await Promise.all(SKETCH_FONTS.map(f => document.fonts.load(f))).catch(() => undefined);

  // What there is to export: each look's current version (or the one look's version asked for), its applications
  // drawn in 2D.
  const looks: LibraryLook[] = only ? [await libraryApi.get(only)] : await Promise.all((await libraryApi.list()).map(l => libraryApi.get(l.id)));
  const todo = looks.flatMap(l => {
    const v = only && version ? l.versions.find(x => x.id === version) : currentVersion(l);
    if (!v?.sketch) return [];
    const doc = showcaseDoc(l, v);
    return v.applications.flatMap((a, index) => v.sketch!.scenes[a.id] ? [{ look: l, doc, index, app: a }] : []);
  });
  if (!todo.length) throw new Error(only ? 'This version has no 2D drawing yet.' : 'No look has a 2D drawing yet.');

  const { id } = await fetch('/api/library/export/start', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ width, height, fps, ...(only && { look: only, version }) }),
  }).then(r => json<{ id: string }>(r));
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  const c = canvas.getContext('2d')!;

  // One clip is compressed on the server while the next is drawn here.
  let upload: Promise<unknown> = Promise.resolve();
  for (const [k, { look, doc, index, app }] of todo.entries()) {
    if (signal?.aborted) throw new DOMException('Export cancelled.', 'AbortError');
    onProgress?.({ clip: k, clips: todo.length, look: look.name, title: app.title });
    const parts: Uint8Array[] = [];
    let failed: Error | null = null;
    const encoder = new VideoEncoder({
      output: chunk => { const b = new Uint8Array(chunk.byteLength); chunk.copyTo(b); parts.push(b); },
      error: e => { failed ??= e; },
    });
    encoder.configure(config);
    const frames = Math.max(1, Math.round(app.d * fps));
    for (let n = 0; n < frames; n++) {
      if (failed) throw failed;
      drawSketch(c, doc, index, n / frames);
      const frame = new VideoFrame(canvas, { timestamp: Math.round(n * 1e6 / fps), duration: Math.round(1e6 / fps) });
      encoder.encode(frame, { keyFrame: n === 0 });
      frame.close();
      while (encoder.encodeQueueSize > 6) await new Promise(resolve => encoder.addEventListener('dequeue', resolve, { once: true }));
      if (n % 8 === 0) await yieldTask();
    }
    await encoder.flush();
    encoder.close();
    if (failed) throw failed;
    const body = new Blob(parts as BlobPart[]);
    await upload;
    upload = fetch(`/api/library/export/${id}/clip?name=${encodeURIComponent(`${look.id}--${app.id}`)}`, { method: 'POST', body, signal }).then(r => json(r));
    upload.catch(() => undefined); // awaited before the next clip is sent: until then, not an unhandled rejection
  }
  await upload;
  onProgress?.({ clip: todo.length, clips: todo.length, look: '', title: '' });
  return fetch(`/api/library/export/${id}/finish`, { method: 'POST' }).then(r => json<LibraryExportResult>(r));
}
