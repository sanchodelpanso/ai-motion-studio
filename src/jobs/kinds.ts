// What each kind of page job carries, and how the jobs window (runner.ts) does it: the same code the panels ran in
// their own page before (export-video.ts, frame-sheets.ts), given the board as the panel had it.
import { apiFetch } from '../api-fetch.ts';
import { tr } from '../i18n/index.ts';
import { loadMotionPlayback } from '../mg/playback.ts';
import { blenderWindows, exportVideo, type BlenderWindow, type ExportProgress, type ExportSettings } from '../storyboard/export-video.ts';
import { exportFrameSheets, type SheetsProgress, type SheetsSettings } from '../storyboard/frame-sheets.ts';
import { prepareBoard } from '../storyboard/shorts-render.ts';
import type { StoryboardDoc } from '../storyboard/types.ts';

/** The 3D takes of a stretch rendered in Blender first (a Blender video): the render's settings. */
export interface BlenderRequest { fps: number; width: number; engine: 'cycles' | 'eevee'; samples: number; noise: number; denoise: boolean; motionBlur: boolean; resume?: boolean }
/** A video export (the Export panel's 2D, 3D and Blender videos, a Short's MP4). */
export interface VideoJob {
  /** The board as it plays (with a dub, retimed for it). */
  doc: StoryboardDoc;
  /** Drawn in the 2D look the video is produced in, where it has one. */
  look2d: boolean;
  settings: Omit<ExportSettings, 'blender'>;
  blender?: BlenderRequest;
}
/** Key-frame sheets for a review. */
export interface SheetsJob { doc: StoryboardDoc; look2d: boolean; settings: SheetsSettings }

type Say = (p: Record<string, unknown> & { frame: number; frames: number }, phase?: string) => void;

/** The stretch's 3D takes rendered in Blender (POST …/motion/blender-export), waited for: the windows the export draws from. */
async function renderInBlender(doc: StoryboardDoc, ranges: { from: number; to: number }[], req: BlenderRequest, signal: AbortSignal, say: (p: ExportProgress) => void) {
  const played = await loadMotionPlayback(doc.id);
  const windows = ranges.flatMap(r => blenderWindows(doc, played, r.from, r.to));
  if (!windows.length) throw new Error(tr('No 3D take plays in this range: nothing to render in Blender.'));
  const url = `/api/storyboards/${encodeURIComponent(doc.id)}/motion/blender-export`;
  type Job = { id: string; state: string; error?: string; fps: number; windows: BlenderWindow[]; progress: { frame: number; frames: number; recorded: number; window: number; windows: number; phase: 'recording' | 'building' | 'rendering' } };
  const ask = async (init?: RequestInit) => { const r = await apiFetch(url, init); const j = await r.json() as Job & { error?: string }; if (!r.ok) throw new Error(j.error ?? r.statusText); return j; };
  const post = (body: unknown) => ask({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  let job = await post({ windows, ...req });
  const stop = () => { void post({ cancel: true }).catch(() => undefined); };
  signal.addEventListener('abort', stop, { once: true });
  try {
    while (job.state === 'rendering') {
      say(job.progress.phase === 'recording' ? { frame: job.progress.recorded, frames: job.progress.frames, fps: 0, phase: 'recording' } : job.progress.phase === 'building' ? { frame: job.progress.window, frames: job.progress.windows, fps: 0, phase: 'building' } : { frame: Math.floor(job.progress.frame), frames: job.progress.frames, fps: 0, phase: 'blender' });
      await new Promise(r => setTimeout(r, 2000));
      if (signal.aborted) throw new DOMException('Export cancelled.', 'AbortError');
      job = await ask();
    }
  } finally { signal.removeEventListener('abort', stop); }
  if (job.state !== 'done') throw new Error(job.error ?? `${tr('The Blender render ended')}: ${job.state}`);
  return { id: job.id, fps: job.fps, windows: job.windows };
}

const PHASE: Record<ExportProgress['phase'], string> = { recording: 'Recording the take for Blender', building: 'Building the take in Blender', blender: 'Rendering in Blender', rendering: 'Drawing the video', muxing: 'Adding the sound and writing the MP4' };

export async function runVideo(req: VideoJob, signal: AbortSignal, say: Say) {
  const progress = (p: ExportProgress) => say({ ...p }, `${PHASE[p.phase]}: frame ${p.frame} of ${p.frames}`);
  const flat = req.look2d ? await prepareBoard(req.doc) : req.doc;
  const blender = req.blender ? await renderInBlender(req.doc, req.settings.clips?.length ? req.settings.clips : [{ from: req.settings.from, to: req.settings.to }], req.blender, signal, progress) : undefined;
  const file = await exportVideo(flat, { ...req.settings, ...(blender && { blender: { fps: blender.fps, windows: blender.windows } }) }, { signal, onProgress: progress });
  // the MP4 holds the picture now: Blender's frames go (the reuse of a finished render only matters until it is written)
  if (blender) await apiFetch(`/api/storyboards/${encodeURIComponent(req.doc.id)}/motion/blender-export?id=${blender.id}`, { method: 'DELETE' }).catch(() => undefined);
  return file;
}

export async function runSheets(req: SheetsJob, signal: AbortSignal, say: Say) {
  const flat = req.look2d ? await prepareBoard(req.doc) : req.doc;
  return exportFrameSheets(flat, req.settings, { signal, onProgress: (p: SheetsProgress) => say({ ...p, frame: p.scene, frames: p.scenes }, `Scene ${p.scene} of ${p.scenes}: ${p.phase === 'sampling' ? 'finding where it changes' : 'drawing its sheet'}`) });
}
