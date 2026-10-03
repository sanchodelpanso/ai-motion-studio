// Rendering a Blender shot to frames, one render at a time, in the dev server so it survives the page closing.
// Blender renders the saved .blend from the command line (`blender -b shot.blend --python-expr … -a`), which
// says "Saved: '…/0042.jpg'" after each frame; ffmpeg then makes the preview.mp4 the storyboard plays. The
// numbered frames stay, for the video export to take exact frames from.
//
// A take renders into a folder of its own and replaces the previous take of that quality only when it has
// finished, so a cancelled or failed render never leaves the storyboard with half a shot.
//
// The whole-video sequence renders shot by shot: each scene's frame range of it becomes a take of that scene,
// recorded as soon as it is done, so the storyboard plays every finished shot even if the render is stopped.
import { spawn, type ChildProcess } from 'node:child_process';
import { realpathSync } from 'node:fs';
import { mkdir, readdir, rename, rm, stat } from 'node:fs/promises';
import path from 'node:path';
import { TAKE_PRESETS, type TakeDone, type TakeJob, type TakeStatus } from '../src/storyboard/api.ts';
import { BLENDER_FPS, blenderFrames, familyEngine, familyOf, pad2, sequenceShots, shotName, takeKey, type BlenderTake, type LookFamily, type StoryboardDoc, type TakeQuality } from '../src/storyboard/types.ts';
import { ensureVersion, sequenceFile, shotFile, takeFolder } from './blender-shot-store.ts';
import { blenderBin, liveOpenFile, liveSave } from './blender.ts';
import { updateStoryboard } from './storyboard-store.ts';
import { hold } from './busy.ts';

const FFMPEG = () => process.env.FFMPEG_PATH || 'ffmpeg';
/** What the render setup prints, and exits on, when the shot has nothing to render. */
const EMPTY = 'CSMOTION shot is empty';

interface Live extends TakeJob {
  child: ChildProcess | null;
  cancelled: boolean;
  /** Frames of a sequence's shots rendered before this one. */
  before: number;
}

let job: Live | null = null;
let last: TakeDone | null = null;

const publicJob = ({ child: _, cancelled: __, before, ...j }: Live): TakeJob =>
  j.sequence ? { ...j, sequence: { ...j.sequence, frame: before + j.frame } } : j;
const fail = (status: number, message: string) => Object.assign(new Error(message), { status });

/**
 * The Python Blender runs before rendering: the storyboard's frame range and rate, the quality's engine and
 * size, and where frames go. A shot of the sequence renders `frames` frames from `first` on its timeline.
 */
export function renderSetup(quality: TakeQuality | RenderPreset, frames: number, out: string, first = 1) {
  const p = typeof quality === 'string' ? TAKE_PRESETS[quality] : quality;
  const settings = { engine: p.engine, samples: p.samples, width: p.width, height: p.height, ext: p.ext, frames, fps: BLENDER_FPS, out: `${out}${path.sep}`, ...(first !== 1 && { first }) };
  return `import bpy, json
s = json.loads(${JSON.stringify(JSON.stringify(settings))})
scene = bpy.context.scene
# A shot with nothing in it would render as minutes of grey: refuse it (Blender exits on this error).
if not any(o.type in {"MESH", "CURVE", "SURFACE", "META", "FONT", "VOLUME", "CURVES", "POINTCLOUD", "GREASEPENCIL"} and not o.hide_render for o in scene.objects):
    print("${EMPTY}", flush=True)
    raise RuntimeError("${EMPTY}")
r = scene.render
first = s.get("first", 1)
scene.frame_start, scene.frame_end = first, first + s["frames"] - 1
r.fps, r.fps_base = s["fps"], 1.0
r.resolution_x, r.resolution_y, r.resolution_percentage = s["width"], s["height"], 100
r.film_transparent = False
r.use_overwrite, r.use_placeholder = True, False
r.image_settings.file_format = "JPEG" if s["ext"] == "jpg" else "PNG"
r.image_settings.color_mode = "RGB"
if s["ext"] == "jpg":
    r.image_settings.quality = 92
r.filepath = s["out"]
r.engine = s["engine"]
if s["engine"] == "CYCLES":
    scene.cycles.samples = min(scene.cycles.samples, s["samples"]) if scene.cycles.samples > 0 else s["samples"]
    scene.cycles.use_adaptive_sampling = True
    # Denoising is the file's own choice (on in a new file): a look built on grain turns it off.
    prefs = bpy.context.preferences.addons["cycles"].preferences
    scene.cycles.device = "CPU"
    for kind in ("METAL", "OPTIX", "CUDA", "HIP", "ONEAPI"):
        try:
            prefs.compute_device_type = kind
        except TypeError:
            continue
        prefs.get_devices()
        if any(d.type == kind for d in prefs.devices):
            for d in prefs.devices:
                d.use = d.type == kind
            scene.cycles.device = "GPU"
            break
else:
    scene.eevee.taa_render_samples = s["samples"]
print("CSMOTION render", r.engine, r.resolution_x, r.resolution_y, scene.frame_start, scene.frame_end, flush=True)
`;
}

/** How Blender renders: the engine and its samples, the frame size, and the picture format. */
export interface RenderPreset { engine: string; samples: number; width: number; height: number; ext: 'jpg' | 'png' }

/** Every take is kept, the newest first; the user picks which one plays and deletes the ones not wanted. */
const withTake = (takes: BlenderTake[] | undefined, take: BlenderTake) => [take, ...(takes ?? [])].sort((a, b) => b.at - a.at);

export interface TakeInput {
  doc: StoryboardDoc;
  index: number;
  quality: TakeQuality;
  /** Told when the storyboard has recorded the take. */
  onRecorded?(board: string): void;
}

export async function startTakeRender({ doc, index, quality, onRecorded }: TakeInput): Promise<TakeJob> {
  if (job) throw fail(409, 'A shot is already rendering. Wait for it or cancel it.');
  const scene = doc.scenes[index], name = shotName(doc, index), file = shotFile(name);
  const info = await stat(file).catch(() => null);
  if (!info) throw fail(404, 'This shot has no Blender file yet. Build it in Blender first.');
  const frames = blenderFrames(scene);
  const current: Live = {
    id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    board: doc.id, scene: scene.id, name, quality, started: Date.now(), frame: 0, frames, phase: 'rendering', child: null, cancelled: false, before: 0,
  };
  job = current;
  last = null;
  const finish = finisher(current);

  hold((async () => {
    // What is rendered is a version, so the take can always be traced back to the shot that made it.
    const { version, source } = await renderable(file, name);
    try {
      const take = await renderTake(current, { file, name, quality, first: 1, frames, version, source, family: familyOf(doc) });
      await recordTake(doc.id, scene.id, take);
      onRecorded?.(doc.id);
      finish({ ok: true, take });
    } catch (e) {
      finish({ ok: false, error: current.cancelled ? 'Cancelled.' : (e as Error).message });
    }
  })().catch(e => finish({ ok: false, error: (e as Error).message })));
  return publicJob(current);
}

export interface SequenceRenderInput {
  doc: StoryboardDoc;
  quality: TakeQuality;
  /** The scenes to render, by id; left out or empty, every one. */
  scenes?: string[];
  onRecorded?(board: string): void;
}

/**
 * Render the whole-video sequence, shot by shot. Each scene's range of the timeline becomes a take of that
 * scene, recorded as soon as it is done and played from then on, so a stopped render keeps every finished shot.
 */
export async function startSequenceRender({ doc, quality, scenes, onRecorded }: SequenceRenderInput): Promise<TakeJob> {
  if (job) throw fail(409, 'A shot is already rendering. Wait for it or cancel it.');
  const file = sequenceFile(doc.id);
  if (!await stat(file).catch(() => null)) throw fail(404, 'The whole video has no Blender file yet. Build it in Blender first.');
  const all = sequenceShots(doc), wanted = scenes?.length ? all.filter(s => scenes.includes(s.id)) : all;
  if (!wanted.length) throw fail(400, 'None of those scenes is in this storyboard.');
  const first = wanted[0];
  const current: Live = {
    id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    board: doc.id, scene: first.id, name: shotName(doc, first.n - 1), quality, started: Date.now(), frame: 0, frames: first.frames, phase: 'rendering', child: null, cancelled: false,
    before: 0, sequence: { shots: wanted.map(s => s.id), done: 0, frame: 0, frames: wanted.reduce((n, s) => n + s.frames, 0) },
  };
  job = current;
  last = null;
  const finish = finisher(current);

  hold((async () => {
    const { version, source } = await renderable(file, { sequence: doc.id });
    let take: BlenderTake | undefined;
    for (const shot of wanted) {
      if (current.cancelled) break;
      const name = shotName(doc, shot.n - 1);
      Object.assign(current, { scene: shot.id, name, frame: 0, frames: shot.frames, phase: 'rendering' });
      try {
        take = await renderTake(current, { file, name, quality, first: shot.start, frames: shot.frames, version, source, from: 'sequence', family: familyOf(doc) });
      } catch (e) {
        const done = current.sequence!.done;
        const error = current.cancelled ? 'Cancelled.' : `Shot ${pad2(shot.n)} did not render: ${(e as Error).message}`;
        return finish({ ok: false, error: done ? `${error} The ${done} shot${done === 1 ? '' : 's'} before it ${done === 1 ? 'is' : 'are'} rendered and kept.` : error, ...(take && { take }) });
      }
      // A render of the whole video is what the storyboard plays for its shots from then on.
      await recordTake(doc.id, shot.id, take, true);
      onRecorded?.(doc.id);
      current.before += shot.frames;
      current.sequence!.done++;
    }
    finish(current.cancelled ? { ok: false, error: 'Cancelled.', ...(take && { take }) } : { ok: true, ...(take && { take }) });
  })().catch(e => finish({ ok: false, error: (e as Error).message })));
  return publicJob(current);
}

/** How a render ends: its result is kept as the last one, and the next render may start. */
function finisher(current: Live) {
  return (done: Omit<TakeDone, 'id' | 'board' | 'scene' | 'name' | 'quality' | 'finished' | 'seconds'>) => {
    last = {
      id: current.id, board: current.board, scene: current.scene, name: current.name, quality: current.quality, finished: Date.now(), seconds: (Date.now() - current.started) / 1000,
      ...(current.sequence && { sequence: true, takes: current.sequence.done }), ...done,
    };
    job = null;
  };
}

/** The file as a render reads it: saved first if an open Blender holds changes, and kept as a version. */
async function renderable(file: string, project: Parameters<typeof ensureVersion>[0]) {
  const live = await liveOpenFile();
  if (live?.dirty && live.file && realpath(live.file) === realpath(file)) await liveSave();
  return { version: await ensureVersion(project), source: (await stat(file)).mtimeMs };
}

interface TakeSource {
  file: string;
  /** The shot the take belongs to (its folder under renders/blender/). */
  name: string;
  quality: TakeQuality;
  /** The first frame on the file's timeline, and how many. */
  first: number;
  frames: number;
  version: string | null;
  source: number;
  from?: BlenderTake['from'];
  /** The look's family: a stylised look renders with EEVEE at every quality. */
  family: LookFamily;
}

/** Render frames of a .blend into a take of its own, numbered from 1, with its preview. Nothing is left if it fails. */
async function renderTake(current: Live, o: TakeSource): Promise<BlenderTake> {
  const preset = { ...TAKE_PRESETS[o.quality], engine: familyEngine(o.family, TAKE_PRESETS[o.quality].engine) }, started = Date.now();
  const id = `${o.quality}-${started.toString(36)}`;
  const final = takeFolder(o.name, { id, quality: o.quality }), out = `${final}.rendering`;
  await rm(out, { recursive: true, force: true });
  await mkdir(out, { recursive: true });
  try {
    const tail = await renderFrames(current, o.file, renderSetup(preset, o.frames, out, o.first));
    if (current.cancelled) throw fail(499, 'Cancelled.');
    const written = await renumber(out, preset.ext, o.first);
    if (written < o.frames) throw new Error(`Blender rendered ${written} of ${o.frames} frames. ${tail}`.trim());
    current.phase = 'encoding';
    await encodePreview(out, preset.ext);
    await rename(out, final);
    return {
      id, ...(o.version && { version: o.version }), ...(o.from && { from: o.from }), quality: o.quality, at: Date.now(), fps: BLENDER_FPS, frames: o.frames,
      width: preset.width, height: preset.height, ext: preset.ext, engine: preset.engine, seconds: Math.round((Date.now() - started) / 1000), source: o.source,
    };
  } catch (e) {
    await rm(out, { recursive: true, force: true }).catch(() => undefined);
    throw e;
  }
}

/**
 * Blender names a frame by its number on the timeline; a take's frames are numbered from 1. Going up in order,
 * every name a frame moves to is either one that never existed or one already moved away.
 */
export async function renumber(dir: string, ext: string, first: number): Promise<number> {
  const frames = (await readdir(dir)).flatMap(f => {
    const m = /^(\d+)\.(\w+)$/.exec(f);
    return m && m[2] === ext ? [{ f, n: Number(m[1]) }] : [];
  }).sort((a, b) => a.n - b.n);
  if (first !== 1) for (const { f, n } of frames) await rename(path.join(dir, f), path.join(dir, `${String(n - first + 1).padStart(4, '0')}.${ext}`));
  return frames.length;
}

/** Every take is kept in its scene's shot; a pick makes this one the take the storyboard plays. */
const recordTake = (board: string, scene: string, take: BlenderTake, pick = false) => updateStoryboard(board, doc => {
  if (!doc) throw new Error(`The storyboard "${board}" is gone.`);
  return {
    ...doc, scenes: doc.scenes.map(s => s.id !== scene ? s : {
      ...s, shot: { ...s.shot, blender: { ...s.shot?.blender, takes: withTake(s.shot?.blender?.takes, take), ...(pick && { take: takeKey(take) }) } },
    }),
  };
});

const realpath = (p: string) => { try { return realpathSync(p); } catch { return p; } };

/** Run Blender's renderer, counting frames as it saves them. Resolves with its last words, for an error message. */
function renderFrames(current: Live, file: string, setup: string): Promise<string> {
  return renderBlend(file, setup, { frame: () => { current.frame++; }, child: c => { current.child = c; } });
}

/**
 * Run Blender's command-line renderer over a .blend with a setup script, telling `frame` as each frame is saved.
 * Resolves with its last words, for an error message; an abort stops Blender.
 */
export function renderBlend(file: string, setup: string, hooks: { frame?(): void; child?(c: ChildProcess | null): void; signal?: AbortSignal } = {}): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = spawn(blenderBin(), ['-b', '--factory-startup', file, '--python-exit-code', '3', '--python-expr', setup, '-a'], { cwd: path.dirname(file), stdio: ['ignore', 'pipe', 'pipe'] });
    hooks.child?.(child);
    const stop = () => child.kill('SIGTERM');
    hooks.signal?.addEventListener('abort', stop, { once: true });
    let buffer = '', empty = false;
    const tail: string[] = [];
    const read = (chunk: string) => {
      buffer += chunk;
      let nl: number;
      while ((nl = buffer.indexOf('\n')) >= 0) {
        const line = buffer.slice(0, nl).trim();
        buffer = buffer.slice(nl + 1);
        if (/\bSaved: '/.test(line)) hooks.frame?.();
        else if (line.includes(EMPTY)) empty = true;
        else if (/error|exception|traceback|cannot/i.test(line)) tail.push(line.replace(/^\S+\s+\S+\s+\|\s*/, ''));
      }
    };
    child.stdout!.setEncoding('utf8').on('data', read);
    child.stderr!.setEncoding('utf8').on('data', read);
    child.on('error', e => reject((e as NodeJS.ErrnoException).code === 'ENOENT' ? new Error(`"${blenderBin()}" was not found. Install Blender, or set BLENDER_BIN.`) : e));
    child.on('close', () => {
      hooks.child?.(null);
      hooks.signal?.removeEventListener('abort', stop);
      if (empty) reject(new Error('The shot is empty: there is nothing in it to render. Build it in Blender first, or model it by hand and save.'));
      else resolve(tail.slice(-3).join(' '));
    });
  });
}

/** The take as an H.264 MP4 the page can play and seek: libx264 where ffmpeg has it, the Mac's encoder otherwise. */
export async function encodePreview(dir: string, ext: string) {
  const input = ['-y', '-hide_banner', '-loglevel', 'error', '-framerate', String(BLENDER_FPS), '-i', path.join(dir, `%04d.${ext}`)];
  const output = ['-pix_fmt', 'yuv420p', '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-movflags', '+faststart', path.join(dir, 'preview.mp4')];
  try {
    await ffmpeg([...input, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', ...output]);
  } catch (e) {
    try { await ffmpeg([...input, '-c:v', 'h264_videotoolbox', '-b:v', '12M', ...output]); } catch { throw e; }
  }
}

function ffmpeg(args: string[]) {
  return new Promise<void>((resolve, reject) => {
    const child = spawn(FFMPEG(), args, { stdio: ['ignore', 'ignore', 'pipe'] });
    let err = '';
    child.stderr.setEncoding('utf8').on('data', (d: string) => { err = (err + d).slice(-2000); });
    child.on('error', e => reject((e as NodeJS.ErrnoException).code === 'ENOENT' ? new Error('ffmpeg is not installed. Install it with: brew install ffmpeg (or set FFMPEG_PATH).') : e));
    child.on('close', code => code === 0 ? resolve() : reject(new Error(`ffmpeg failed (exit ${code}): ${err.trim().split('\n').slice(-2).join(' · ')}`)));
  });
}

export function cancelTakeRender() {
  if (!job) return false;
  job.cancelled = true;
  job.child?.kill('SIGTERM');
  return true;
}

export function takeRenderStatus(): TakeStatus {
  return { job: job && publicJob(job), last };
}
