// The sketch as still pictures: one per beat, drawn in the board's look by a local image model (mflux on MLX,
// tools/stills/worker.py), so the flow of the video reads at a glance without an animated mock. One run per board;
// the worker is shared and draws one frame at a time, since the GPU is. Each scene is saved as soon as its frames land.
import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createInterface } from 'node:readline';
import type { StillsDone, StillsJob, StillsRequest } from '../src/storyboard/api.ts';
import { contentHash } from '../src/storyboard/mock-plan.ts';
import { IMAGE_MODELS, stillMoments, type ImageModelId } from '../src/storyboard/image-models.ts';
import type { LookSpec, SceneStills, StillFrame, StoryboardDoc, StoryScene } from '../src/storyboard/types.ts';
import { extractJson } from '../src/storyboard/generate.ts';
import { BRIEF_SYSTEM, briefPrompt, readBriefs } from '../src/storyboard/stills-brief.ts';
import type { ChatClient, ChatMessage } from '../src/agents/ollama.ts';
import { clientFor } from './mock-job.ts';
import { hold } from './busy.ts';
import { agyAvailable, agyDraw } from './agy-image.ts';
import { geminiDraw, geminiKey } from './gemini-image.ts';
import { readLibraryLook } from './look-library-store.ts';
import { DATA_ROOT, SCENES_DIR } from './scene-store.ts';
import { readStoryboard, updateStoryboard } from './storyboard-store.ts';

export const STILLS_DIR = path.join(DATA_ROOT, 'renders', 'stills');
const WORKER = path.join(import.meta.dirname, 'stills', 'worker.py');
const python = () => process.env.STILLS_PYTHON ?? path.join(os.homedir(), '.local', 'imagegen', '.venv', 'bin', 'python');
const WIDTH = 1344, HEIGHT = 768;

/** A download refused for a gated model, said as what to do. */
const readable = (e: string) => {
  const repo = /GatedRepoError[\s\S]*?huggingface\.co\/([\w.-]+\/[\w.-]+)\/resolve/.exec(e)?.[1];
  return repo ? `${repo} needs its licence accepted: open https://huggingface.co/${repo} with the Hugging Face account this Mac is logged in with, accept it, and draw again.` : e;
};
const fail = (status: number, message: string) => Object.assign(new Error(message), { status });

/** Whether the image models can run here, and why not. */
export const stillsAvailable = () => existsSync(python()) ? { ok: true as const } : { ok: false as const, why: `No image model Python at ${python()}: uv venv ~/.local/imagegen/.venv && uv pip install --python ~/.local/imagegen/.venv/bin/python "mflux @ git+https://github.com/mflux-community/mflux.git@main"` };

// The worker: started on the first frame, kept for the next ones, so a model loads once per run.
let worker: { child: ChildProcessWithoutNullStreams; waiting: ((line: string) => void)[] } | null = null;
let queue: Promise<unknown> = Promise.resolve();
function ensureWorker() {
  if (worker) return worker;
  const child = spawn(python(), ['-I', WORKER], { env: { ...process.env, PYTHONUNBUFFERED: '1', TOKENIZERS_PARALLELISM: 'false', HF_HUB_DISABLE_XET: process.env.HF_HUB_DISABLE_XET ?? '1' }, stdio: ['pipe', 'pipe', 'pipe'] });
  const w = { child, waiting: [] as ((line: string) => void)[] };
  // Only its replies: anything else on stdout (a library's progress) is passed over.
  createInterface({ input: child.stdout }).on('line', line => { if (line.startsWith('@@stills ')) w.waiting.shift()?.(line.slice(9)); });
  let tail = '';
  child.stderr.on('data', (b: Buffer) => { tail = (tail + b.toString()).slice(-2000); });
  child.on('exit', code => {
    if (worker === w) worker = null;
    for (const resolve of w.waiting.splice(0)) resolve(JSON.stringify({ ok: false, error: `The image worker stopped (${code}). ${tail.split('\n').filter(Boolean).slice(-3).join(' ')}` }));
  });
  worker = w;
  return w;
}

/** `image`: a picture to start from (image to image), at `strength` (0 keeps it, 1 ignores it), for a model that takes no references. */
/**
 * End the worker now, mid-frame: a frame (or a model download) takes from seconds to many minutes, too long for a
 * Stop to wait out. Frames waiting on it are answered as failed; the next run starts a worker again.
 */
function stopWorker() {
  worker?.child.kill('SIGTERM');
}

interface DrawRequest { model: ImageModelId; prompt: string; out: string; refs: string[]; seed: number; image?: string; strength?: number; signal?: AbortSignal }
/** One frame, after every frame asked for before it. */
function drawFrame(req: DrawRequest): Promise<{ ok: boolean; error?: string; seconds?: number }> {
  const { signal: _, ...sent } = req;
  const run = queue.then(() => new Promise<string>(resolve => {
    const w = ensureWorker();
    w.waiting.push(resolve);
    w.child.stdin.write(`${JSON.stringify({ ...sent, width: WIDTH, height: HEIGHT })}\n`);
  })).then(line => JSON.parse(line) as { ok: boolean; error?: string; seconds?: number });
  queue = run.catch(() => undefined);
  return run;
}

/** The look in words: the board's own spec and notes, or else the library version it was taken from. */
async function lookOf(doc: StoryboardDoc): Promise<{ words: string; refs: string[] }> {
  let spec: LookSpec | undefined = doc.look?.spec, notes = doc.look?.notes ?? '', refs = doc.look?.refs ?? [];
  const lib = doc.look?.library;
  if (lib && (!spec || !refs.length || !notes)) {
    const version = await readLibraryLook(lib.look).then(l => l.versions.find(v => v.id === lib.version) ?? l.versions.at(-1)).catch(() => undefined);
    if (version) { spec ??= version.spec; notes ||= version.notes; if (!refs.length) refs = version.refs; }
  }
  // Short: a long art direction drowns out what the frame shows, and the model draws the look's own examples instead.
  const role = (r: string) => r.split(/[:,;(]/)[0].trim();
  const parts = [
    spec?.medium ? `Style: ${spec.medium}` : notes && `Style: ${notes.slice(0, 400)}`,
    spec?.palette && `Colours: ${spec.palette.paper} background; ${spec.palette.inks.slice(0, 5).map(i => `${i.color} ${role(i.role)}`).join(', ')}.`,
    spec?.line && `Line: ${spec.line.split('.')[0]}.`,
    spec?.avoid?.length && `Avoid: ${spec.avoid.slice(0, 4).join('; ')}.`,
  ].filter(Boolean);
  const files = refs.map(r => path.join(SCENES_DIR, r)).filter(f => existsSync(f) && /\.(png|jpe?g|webp)$/i.test(f));
  return { words: parts.join('\n'), refs: files };
}

/** A beat's brief from the plan's own words, for a run with no brief writer. */
function planBrief(scene: StoryScene, moment: { t: number; what: string }, before: string[]) {
  const typeNow = (scene.type ?? []).filter(([t]) => t <= moment.t + 0.5).map(([, text]) => text).slice(-2);
  return [
    `It shows: ${moment.what}.`,
    before.length ? `Still on screen from before: ${before.join('; ')}.` : '',
    scene.keep?.length ? `(What it must convey, as pictures, not written out: ${scene.keep.join('; ')}.)` : '',
    typeNow.length ? `Lettered on screen: ${typeNow.map(t => `"${t}"`).join(', ')}.` : 'Few words; short labels only.',
    `(The idea: ${scene.title}.)`,
  ].filter(Boolean).join('\n');
}

/** What the image model is given: the brief first and in full, then the look. */
function imagePrompt(brief: string, look: string, styled: number) {
  return [
    'Explainer video storyboard frame, 16:9.',
    brief,
    styled ? 'Draw it in the visual style of the reference images only: their line, colour and texture, not their objects or layout.' : '',
    look,
    'Plain background, generous margins. No subtitles, no title, no watermark.',
  ].filter(Boolean).join('\n');
}

interface Live extends StillsJob { stop: boolean; controller: AbortController }
const jobs = new Map<string, Live>();
const lasts = new Map<string, StillsDone>();
const publicJob = ({ stop: _, controller: __, ...j }: Live): StillsJob => ({ ...j, drawing: [...j.drawing], done: [...j.done], failed: [...j.failed] });

export interface StillsJobInput extends StillsRequest {
  doc: StoryboardDoc;
  /** The brief writer's client, replaceable by a scripted one. */
  client?: ChatClient;
  onSaved?(board: string): void;
}

/** Briefs written at once, ahead of the frames being drawn. */
const BRIEFS_AHEAD = 2;

export function startStillsJob(input: StillsJobInput): StillsJob {
  const { doc } = input, model = input.model;
  if (!IMAGE_MODELS.some(m => m.id === model)) throw fail(400, `Unknown image model "${model}".`);
  const via = IMAGE_MODELS.find(m => m.id === model)!.via, available = stillsAvailable();
  if (via === 'local' && !available.ok) throw fail(503, available.why);
  if (via === 'gemini' && !geminiKey()) throw fail(400, 'No Gemini API key: add one under Settings → API keys (or set GEMINI_API_KEY).');
  if (via === 'agy' && !agyAvailable()) throw fail(400, 'The Antigravity CLI (agy) is not installed: install it from Antigravity, or set AGY_PATH.');
  if (jobs.has(doc.id)) throw fail(409, 'Its stills are already being drawn. Wait for them or stop them.');
  const variants = Math.max(1, Math.min(4, Math.round(input.variants ?? 1)));
  const stale = (s: StoryScene) => { const kept = doc.stills?.scenes[s.id]; return !kept || kept.hash !== contentHash(s); };
  const ids = (input.stale ? doc.scenes.filter(stale) : input.scenes?.length ? doc.scenes.filter(s => input.scenes!.includes(s.id)) : doc.scenes).map(s => s.id);
  const one = input.frame;
  if (one && (ids.length !== 1 || !doc.stills?.scenes[ids[0]]?.frames[one.k] || !one.brief.trim())) throw fail(400, 'Draw one beat again: one scene, a beat it has stills of, and a brief.');
  const total = one ? variants : ids.reduce((n, id) => n + stillMoments(doc.scenes.find(s => s.id === id)!).length * variants, 0);
  const current: Live = {
    id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, board: doc.id, model, started: Date.now(), phase: 'starting', cost: 0,
    scenes: ids, drawing: [], done: [], failed: [], frames: total, drawn: 0, stop: false, controller: new AbortController(),
  };
  jobs.set(doc.id, current);
  lasts.delete(doc.id);
  const finish = (done: Pick<StillsDone, 'ok' | 'error'>) => {
    lasts.set(doc.id, { id: current.id, board: doc.id, model, scenes: [...ids], finished: Date.now(), seconds: (Date.now() - current.started) / 1000, drawn: current.done.length, failed: [...current.failed], ...(current.cost && { cost: current.cost }), ...done });
    jobs.delete(doc.id);
  };
  const spec = IMAGE_MODELS.find(m => m.id === model)!, dir = path.join(STILLS_DIR, doc.id);
  const matching = input.match !== false && spec.refs, direction = input.direction?.trim() ?? '';
  const writer = input.writer, client = writer && (input.client ?? clientFor(writer.engine, writer.effort));

  /** A scene's briefs: written by the writer from the plan, or the plan's own words when there is none. */
  const writeBriefs = async (scene: StoryScene): Promise<{ briefs: string[]; by: string }> => {
    const moments = stillMoments(scene);
    const plain = () => moments.map((m, k) => planBrief(scene, m, moments.slice(0, k).map(x => x.what)));
    if (!writer || !client) return { briefs: plain(), by: 'plan' };
    let messages: ChatMessage[] = [{ role: 'system', content: BRIEF_SYSTEM }, { role: 'user', content: briefPrompt(doc, scene, direction) }];
    for (let attempt = 0; ; attempt++) {
      const reply = await client.chat({ model: writer.model, messages, signal: current.controller.signal, temperature: 0.7, numCtx: 16_384, numPredict: 4_000 });
      current.cost += reply.cost ?? 0;
      try { return { briefs: readBriefs(extractJson(reply.content), moments.length), by: `${writer.engine} ${writer.model}` }; } catch (e) {
        if (attempt >= 1) throw e;
        messages = [...messages, { role: 'assistant', content: reply.content }, { role: 'user', content: `${(e as Error).message} Reply with JSON only: {"frames": [${moments.length} briefs]}.` }];
      }
    }
  };
  const briefs = new Map<string, Promise<{ briefs: string[]; by: string }>>();
  const briefOf = (id: string) => {
    if (!briefs.has(id)) { const p = writeBriefs(doc.scenes.find(s => s.id === id)!); p.catch(() => undefined); briefs.set(id, p); }
    return briefs.get(id)!;
  };

  hold((async () => {
    await mkdir(dir, { recursive: true });
    const look = await lookOf(doc);
    // The look's own pictures, else frames of scenes already drawn in it, rendered by the page: for its style only.
    const rendered = (await readdir(path.join(dir, 'guides')).catch(() => [] as string[])).filter(f => /^style-\d+\.jpg$/.test(f)).sort().map(f => path.join(dir, 'guides', f));
    const style = matching ? (look.refs.length ? look.refs : rendered).slice(0, 2) : [];
    for (const [n, id] of ids.entries()) {
      if (current.stop) break;
      const scene = doc.scenes.find(s => s.id === id)!, moments = stillMoments(scene), at = Date.now(), made: Record<number, StillFrame> = {};
      current.drawing = [id];
      let error = '', by = 'creator';
      try {
        let written: string[];
        if (one) written = moments.map((_, k) => k === one.k ? one.brief.trim() : '');
        else {
          // The next scenes' briefs are written while this one is drawn.
          for (const next of ids.slice(n + 1, n + 1 + BRIEFS_AHEAD)) void briefOf(next);
          current.phase = writer ? `writing briefs with ${writer.model}` : 'drawing';
          ({ briefs: written, by } = await briefOf(id));
        }
        current.phase = 'drawing';
        for (const [k, moment] of moments.entries()) {
          if (current.stop || (one && k !== one.k)) continue;
          const options: string[] = [];
          for (let v = 0; v < variants && !current.stop; v++) {
            const file = `${id}-${k}-${at.toString(36)}-${v}.png`;
            const r = await (via === 'gemini' ? geminiDraw : via === 'agy' ? agyDraw : drawFrame)({ model, prompt: imagePrompt(written[k], look.words, style.length), out: path.join(dir, file), refs: style, seed: 7 + k * 101 + v * 7919 + (one ? at % 1000 : 0), signal: current.controller.signal });
            if (!r.ok) throw new Error(readable(r.error ?? 'The frame could not be drawn.'));
            options.push(file);
            current.drawn++;
          }
          if (options.length) made[k] = { t: moment.t, file: options[0], prompt: written[k], ...(options.length > 1 && { options }) };
        }
      } catch (e) { error = current.controller.signal.aborted ? '' : readable((e as Error).message); }
      const files = Object.values(made).flatMap(f => f.options ?? [f.file]);
      if (error || current.stop || (!one && Object.keys(made).length < moments.length)) {
        await Promise.all(files.map(f => rm(path.join(dir, f), { force: true })));
        if (error) current.failed.push({ scene: id, error });
        if (error && current.done.length === 0 && current.failed.length >= 2) break;
        continue;
      }
      const hash = contentHash(scene);
      let replaced: StillFrame[] = [];
      await updateStoryboard(doc.id, board => {
        if (!board) throw new Error(`The storyboard "${doc.id}" is gone.`);
        const before = board.stills?.scenes[id], now = Date.now();
        // One beat drawn again joins the scene's other beats as they are; a whole scene replaces them all.
        const frames = one && before ? before.frames.map((f, k) => made[k] ?? f) : moments.map((_, k) => made[k]);
        replaced = one && before ? before.frames.filter((_, k) => made[k]) : before?.frames ?? [];
        const entry: SceneStills = { frames, hash: one && before ? before.hash : hash, at: now, model, ...(direction && { direction }), ...(!direction && one && before?.direction && { direction: before.direction }), writer: one ? before?.writer ?? by : by };
        return { ...board, stills: { model, at: now, scenes: { ...board.stills?.scenes, [id]: entry } } };
      });
      await Promise.all(replaced.flatMap(f => f.options ?? [f.file]).map(f => rm(path.join(dir, f), { force: true })));
      current.done.push(id);
      input.onSaved?.(doc.id);
    }
    current.drawing = [];
    finish(current.stop ? { ok: false, error: 'Stopped.' } : current.done.length || !ids.length ? { ok: true } : { ok: false, error: current.failed[0]?.error ?? 'No scene could be drawn.' });
  })().catch(e => finish({ ok: false, error: (e as Error).message })));
  return publicJob(current);
}

/** Show another of a beat's variations. */
export async function pickStill(board: string, scene: string, k: number, file: string) {
  const saved = await updateStoryboard(board, doc => {
    if (!doc) throw fail(404, `No storyboard "${board}".`);
    const kept = doc.stills?.scenes[scene], frame = kept?.frames[k];
    if (!kept || !frame || !(frame.options ?? [frame.file]).includes(file)) throw fail(400, 'Not a variation of that beat.');
    if (frame.file === file) return doc;
    return { ...doc, stills: { ...doc.stills!, scenes: { ...doc.stills!.scenes, [scene]: { ...kept, frames: kept.frames.map((f, j) => j === k ? { ...f, file } : f) } } } };
  });
  return saved.doc;
}

export function cancelStillsJob(board: string) {
  const job = jobs.get(board);
  if (!job) return false;
  job.stop = true;
  job.controller.abort();
  // Only when no other board's run is drawing too: the worker is shared.
  if ([...jobs.values()].every(j => j === job || !j.drawing.length)) stopWorker();
  return true;
}

export const stillsJobStatus = (board: string) => {
  const job = jobs.get(board);
  return { job: job ? publicJob(job) : null, last: lasts.get(board) ?? null, available: stillsAvailable(), gemini: !!geminiKey(), agy: agyAvailable() };
};

/** A picture of the look's style (`style-<n>.jpg`), rendered by the page from scenes drawn in it. */
export async function saveGuide(board: string, name: string, body: Buffer) {
  if (!/^style-\d+\.jpg$/.test(name)) throw fail(400, 'A style picture is style-<n>.jpg.');
  if (body.length < 4 || body[0] !== 0xff || body[1] !== 0xd8) throw fail(400, 'A guide is a JPEG.');
  if (jobs.has(board)) throw fail(409, 'Its stills are being drawn. Wait for them or stop them.');
  await readStoryboard(board);
  const dir = path.join(STILLS_DIR, board, 'guides');
  await mkdir(dir, { recursive: true });
  // A new set of style pictures replaces the old one.
  if (name === 'style-0.jpg') for (const f of await readdir(dir)) if (f.startsWith('style-')) await rm(path.join(dir, f), { force: true });
  await writeFile(path.join(dir, name), body);
}

/** A still's file, checked to be one of the board's. */
export async function stillFile(board: string, file: string) {
  if (!/^[\w.-]+\.png$/.test(file)) throw fail(400, 'Not a still.');
  await readStoryboard(board);
  return path.join(STILLS_DIR, board, file);
}
