// Key frames of a stretch of the video for a visual review by another model. Per scene: frames sampled through it
// as the players draw them, the few that show everything it does picked (key-frames.ts) and laid out as one JPEG,
// a still scene as one frame; and narration.txt, timed as the voice-over says it, naming the frames under each line.
// The server keeps them in renders/frame-sheets/<label>-<date>/ (tools/frame-sheets.ts).
import { apiFetch } from '../api-fetch.ts';
import { loadMotionPlayback } from '../mg/playback.ts';
import { modelsLoading, modelsReady } from '../mg/render3d.ts';
import { subtitleCues, type Cue } from '../voice/subtitles.ts';
import { loadAssetImages } from './asset-images.ts';
import { yieldTask } from './export-video.ts';
import { narrationText, pickKeyFrames, sheetFile, sheetLayout, stamp, thumbOf, thumbSize, type SheetScene, type Thumb } from './key-frames.ts';
import { SKETCH_FONTS, drawSketch } from './sketches/index.ts';
import { durationOf, frameOf, frameSize, isPause, pad2, timecode, type StoryboardDoc } from './types.ts';

export interface SheetsFile { name: string; url: string; bytes: number }
export interface SheetsExport { name: string; board: string; created: number; files: SheetsFile[] }
export interface SheetsSettings {
  /** The first and last scene, by index, both included. */
  first: number;
  last: number;
  /** The folder's name before its date: the board, and the stretch. */
  label: string;
  /** The dub whose voice-over times the narration (the doc is then the dub's retimed board). */
  dub?: string;
  /** Overview: this many frames spaced evenly over the whole range, instead of key frames per scene. */
  spread?: number;
}
export interface SheetsProgress { scene: number; scenes: number; id: string; phase: 'sampling' | 'drawing' }

async function json<T>(res: Response): Promise<T> {
  if (!res.ok) throw new Error((await res.json().catch(() => ({})) as { error?: string }).error ?? `The server said ${res.status}.`);
  return res.json() as Promise<T>;
}
/**
 * A file written whole, so sending it again is safe: tried again over a few seconds when the server is away (the API
 * stops for a moment to take changed code, and the next request starts it again).
 */
async function put(folder: string, file: string, body: Blob): Promise<SheetsFile> {
  const url = `/api/video/sheets/${encodeURIComponent(folder)}/${encodeURIComponent(file)}`;
  for (let attempt = 0; ; attempt++) {
    const res = await apiFetch(url, { method: 'PUT', body }).catch((e: Error) => e);
    const away = res instanceof Error || res.status === 502 || res.status === 503 || res.status === 504;
    if (!away || attempt === 4) {
      if (res instanceof Error) throw res;
      return json<SheetsFile>(res);
    }
    await new Promise(resolve => setTimeout(resolve, 1000 * (attempt + 1)));
  }
}

export const sheetsApi = {
  list: (board: string) => apiFetch(`/api/video/sheets?board=${encodeURIComponent(board)}`).then(r => json<SheetsExport[]>(r)),
  reveal: (folder: string) => apiFetch(`/api/video/sheets/${encodeURIComponent(folder)}/reveal`, { method: 'POST' }).then(r => json<{ ok: boolean }>(r)),
  remove: (folder: string) => apiFetch(`/api/video/sheets/${encodeURIComponent(folder)}`, { method: 'DELETE' }).then(r => json<{ ok: boolean }>(r)),
};

/** A scene is sampled this often, and at most this many times (a longer one further apart). */
const STEP = 0.25, MOST = 240;
/** The longer side of a sampled frame (only compared), and of a frame drawn for a sheet. */
const SAMPLED = 640, DRAWN = 1280;
/** Frames on one overview sheet. */
const PER_SHEET = 16;

const canvas = (w: number, h: number) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const jpeg = (c: HTMLCanvasElement) => new Promise<Blob>((resolve, reject) => c.toBlob(b => b ? resolve(b) : reject(new Error('The sheet could not be encoded.')), 'image/jpeg', 0.88));

/** The narration timed by the script alone, each scene's words over its time: what the voice-over will be timed to. */
const scriptCues = (doc: StoryboardDoc): Cue[] => subtitleCues(doc.scenes.map(s => ({ start: s.start, seconds: durationOf(s), text: s.narration.flatMap(n => isPause(n) ? [] : [n.say]).join(' ') })));

export async function exportFrameSheets(doc: StoryboardDoc, settings: SheetsSettings, { signal, onProgress }: { signal?: AbortSignal; onProgress?(p: SheetsProgress): void } = {}): Promise<SheetsExport> {
  const { first, last } = settings, frame = frameOf(doc);
  await Promise.all(SKETCH_FONTS.map(f => document.fonts.load(f))).catch(() => undefined);
  await loadAssetImages(doc).catch(() => undefined);
  await loadMotionPlayback(doc.id, { fresh: true }).catch(() => undefined);
  const { folder, cues } = await apiFetch('/api/video/sheets/start', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ board: doc.id, label: settings.label, ...(settings.dub && { dub: settings.dub }) }) })
    .then(r => json<{ folder: string; cues: Cue[] | null }>(r));

  const sampled = canvas(...frameSize(frame, SAMPLED)), sampler = sampled.getContext('2d')!;
  const drawn = canvas(...frameSize(frame, DRAWN)), drawer = drawn.getContext('2d')!;
  const { w: tw, h: th } = thumbSize(frame), small = canvas(tw, th), shrinker = small.getContext('2d', { willReadFrequently: true })!;
  const sheet = canvas(1, 1), painter = sheet.getContext('2d')!;
  const stop = () => { if (signal?.aborted) throw new DOMException('Export cancelled.', 'AbortError'); };
  /** Scene `i` at `local` seconds, as the players draw it (opening on the scene before, where it transitions). */
  const draw = async (c: CanvasRenderingContext2D, i: number, local: number) => {
    const d = durationOf(doc.scenes[i]);
    drawSketch(c, doc, i, local / d, false, undefined, true);
    // a 3D world's models load on first use: drawn again once they are in
    if (modelsLoading()) { await modelsReady(); drawSketch(c, doc, i, local / d, false, undefined, true); }
  };

  if (settings.spread) {
    try { await overview(); } catch (e) { await sheetsApi.remove(folder).catch(() => undefined); throw e; }
    return (await sheetsApi.list(doc.id)).find(x => x.name === folder) ?? { name: folder, board: doc.id, created: Date.now(), files: [] };
  }
  /** N frames evenly over the range (each in the middle of its slice), PER_SHEET to a sheet, and a list of them. */
  async function overview() {
    const n = Math.max(1, Math.min(400, Math.round(settings.spread!)));
    const from = doc.scenes[first].start, to = doc.scenes[last].end, len = to - from;
    const picks = Array.from({ length: n }, (_, k) => from + (k + 0.5) * len / n);
    const sceneAt = (t: number) => { let i = first; while (i < last && doc.scenes[i + 1].start <= t) i++; return i; };
    const pages = Math.ceil(n / PER_SHEET), lines: string[] = [];
    lines.push(`${doc.title} — ${n} frames spread evenly over ${timecode(from)}–${timecode(to)} (one every ${(len / n).toFixed(1)} s)`, `Board ${doc.id} · scenes ${first + 1}–${last + 1} of ${doc.scenes.length}`, '');
    for (let p = 0; p < pages; p++) {
      const page = picks.slice(p * PER_SHEET, (p + 1) * PER_SHEET);
      onProgress?.({ scene: p + 1, scenes: pages, id: `sheet ${p + 1}`, phase: 'drawing' });
      const l = sheetLayout(page.length, frame);
      sheet.width = l.width; sheet.height = l.height;
      painter.fillStyle = '#16171a'; painter.fillRect(0, 0, l.width, l.height);
      painter.textBaseline = 'middle'; painter.textAlign = 'left';
      painter.fillStyle = '#fff'; painter.font = '600 26px Inter, system-ui, sans-serif';
      painter.fillText(`Overview ${p + 1}/${pages} · ${doc.title}`, l.gap, l.head / 2);
      painter.textAlign = 'right'; painter.fillStyle = '#b8bcc2';
      painter.fillText(`${stamp(page[0])}–${stamp(page.at(-1)!)}`, l.width - l.gap, l.head / 2);
      painter.imageSmoothingQuality = 'high';
      const image = `overview-${pad2(p + 1)}.jpg`;
      lines.push(`Image: ${image}`);
      for (const [k, t] of page.entries()) {
        stop();
        const i = sceneAt(t), x = l.gap + (k % l.cols) * (l.cell.w + l.gap), y = l.head + Math.floor(k / l.cols) * (l.label + l.cell.h + l.gap);
        await draw(drawer, i, Math.min(t - doc.scenes[i].start, durationOf(doc.scenes[i]) - 0.02));
        painter.drawImage(drawn, x, y + l.label, l.cell.w, l.cell.h);
        const num = `#${p * PER_SHEET + k + 1}`, label = `${stamp(t)} · SC ${pad2(i + 1)}`;
        painter.textAlign = 'left'; painter.fillStyle = '#fff'; painter.font = '600 19px "DM Mono", ui-monospace, monospace';
        painter.fillText(num, x, y + l.label / 2);
        painter.fillStyle = '#9aa0a6'; painter.font = '500 19px "DM Mono", ui-monospace, monospace';
        painter.fillText(label, x + painter.measureText(`${num}  `).width + 4, y + l.label / 2);
        lines.push(`  ${num} ${stamp(t)}  SC ${pad2(i + 1)} · ${doc.scenes[i].title}`);
        if (k % 4 === 3) await yieldTask();
      }
      await put(folder, image, await jpeg(sheet));
    }
    await put(folder, 'frames.txt', new Blob([`${lines.join('\n')}\n`], { type: 'text/plain' }));
  }

  const scenes: SheetScene[] = [], count = last - first + 1;
  try {
    for (let i = first; i <= last; i++) {
      const scene = doc.scenes[i], d = durationOf(scene), n = i - first + 1;
      onProgress?.({ scene: n, scenes: count, id: scene.id, phase: 'sampling' });
      const step = Math.max(STEP, d / MOST), times: number[] = [];
      for (let t = 0; t < d - 0.02; t += step) times.push(t);
      times.push(Math.max(0, d - 0.02));
      const thumbs: Thumb[] = [];
      for (const [k, t] of times.entries()) {
        stop();
        await draw(sampler, i, t);
        shrinker.drawImage(sampled, 0, 0, tw, th);
        thumbs.push(thumbOf(shrinker.getImageData(0, 0, tw, th).data, tw, th));
        if (k % 8 === 7) await yieldTask();
      }
      const picks = pickKeyFrames(thumbs, step).map(k => times[k]);

      onProgress?.({ scene: n, scenes: count, id: scene.id, phase: 'drawing' });
      const l = sheetLayout(picks.length, frame);
      sheet.width = l.width; sheet.height = l.height;
      painter.fillStyle = '#16171a'; painter.fillRect(0, 0, l.width, l.height);
      painter.textBaseline = 'middle';
      painter.fillStyle = '#fff'; painter.font = '600 26px Inter, system-ui, sans-serif';
      painter.textAlign = 'left';
      const right = `${stamp(scene.start)}–${stamp(scene.end)} · ${picks.length === 1 ? '1 frame' : `${picks.length} frames`}`;
      const room = l.width - l.gap * 4 - painter.measureText(right).width;
      let title = `SC ${pad2(i + 1)} · ${scene.title}`;
      while (title.length > 8 && painter.measureText(title).width > room) title = `${title.slice(0, -2)}…`;
      painter.fillText(title, l.gap, l.head / 2);
      painter.textAlign = 'right'; painter.fillStyle = '#b8bcc2'; painter.fillText(right, l.width - l.gap, l.head / 2);
      painter.imageSmoothingQuality = 'high';
      for (const [k, t] of picks.entries()) {
        stop();
        const x = l.gap + (k % l.cols) * (l.cell.w + l.gap), y = l.head + Math.floor(k / l.cols) * (l.label + l.cell.h + l.gap);
        await draw(drawer, i, t);
        painter.drawImage(drawn, x, y + l.label, l.cell.w, l.cell.h);
        painter.textAlign = 'left';
        painter.fillStyle = '#fff'; painter.font = '600 19px "DM Mono", ui-monospace, monospace';
        const num = `#${k + 1}`;
        painter.fillText(num, x, y + l.label / 2);
        painter.fillStyle = '#9aa0a6'; painter.font = '500 19px "DM Mono", ui-monospace, monospace';
        painter.fillText(stamp(scene.start + t), x + painter.measureText(`${num}  `).width + 4, y + l.label / 2);
      }
      const image = sheetFile(i + 1, scene.id);
      await put(folder, image, await jpeg(sheet));
      const chapter = doc.chapters.find(c => c.id === scene.chapter);
      scenes.push({ n: i + 1, id: scene.id, title: scene.title, ...(chapter && { chapter: chapter.title }), start: scene.start, end: scene.end, image, frames: picks.map(t => scene.start + t) });
      await yieldTask();
    }

    const text = narrationText({ title: doc.title, board: doc.id, scenes, total: doc.scenes.length, cues: cues ?? scriptCues(doc), voiced: !!cues, made: new Date() });
    await put(folder, 'narration.txt', new Blob([text], { type: 'text/plain' }));
  } catch (e) {
    // half an export is no use to a reviewer: its folder goes
    await sheetsApi.remove(folder).catch(() => undefined);
    throw e;
  }
  return (await sheetsApi.list(doc.id)).find(x => x.name === folder) ?? { name: folder, board: doc.id, created: Date.now(), files: [] };
}
