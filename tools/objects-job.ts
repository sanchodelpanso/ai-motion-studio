// Lifting the objects out of a canvas 2D look's scenes into the look library (src/storyboard/canvas-objects.ts), in two
// steps with the creator between them, in the API process so it carries on when the page closes.
// Analyze: a model reads the scenes picked and names the things they draw, and the code that draws each (a function, or
// lines). Nothing is written to the library. The candidates are kept in renders/objects-review/ for the page, which runs
// the scenes to measure where each draws, and for the creator, who approves, discards or moves each.
// Extract: only the approved candidates. A model writes each as a library function from the code that draws it, checked
// in the sandbox on its own; they are saved to the library and copied into the board look's style. Then each scene is
// rewritten to call them, checked, and saved, its previous code kept to put back. A scene that cannot be rewritten keeps
// its code, which still runs.
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { ChatClient, ChatMessage } from '../src/agents/ollama.ts';
import { OllamaClient } from '../src/agents/ollama.ts';
import type { ClaudeEffort } from '../src/agents/claude.ts';
import type { CodexEffort } from '../src/agents/codex.ts';
import { ANIMATIC_KIT, extractCode, transitionOf } from '../src/storyboard/animatic.ts';
import {
  MAX_OBJECT_CODE, OBJECTS_SYSTEM, analyzePrompt, objectCodeProblem, functionSource, stylePrompt, topLevel, videoHelpers, applyEdits, rewriteRepairPrompt, definedIn, paramsOf, pieceOf, placementProblem, readCandidates, readFound, revisePrompt, rewritePrompt, specimenCode, withObjects, withoutObjects, writePrompt,
  type Bounds, type Candidate, type CandidatePatch, type HelpersRequest, type Placement, type CanvasObject, type ExtractRequest, type Found, type ObjectLibrary, type ObjectProposal, type ObjectReview, type ObjectsDone, type ObjectsJob, type ObjectsRequest, type ReviseRequest, type WriteItem,
} from '../src/storyboard/canvas-objects.ts';
import { extractJson } from '../src/storyboard/generate.ts';
import { beatsOf, durationOf, earlierDrawings, type Look2DScene, type StoryboardDoc } from '../src/storyboard/types.ts';
import { checkAnimaticCode, probeTimes } from './animatic-check.ts';
import { during } from './activity.ts';
import { hold } from './busy.ts';
import { NodeClaudeClient } from './claude-cli.ts';
import { NodeCodexClient } from './codex-cli.ts';
import { NodeGeminiClient } from './gemini-cli.ts';
import { explainFailure } from './limits.ts';
import { look2DJobStatus } from './look2d-job.ts';
import { DATA_ROOT, RENDERS_DIR } from './scene-store.ts';
import { readStoryboard, storyboardPath, updateStoryboard } from './storyboard-store.ts';
import { readLibraryLook, versionOf } from './look-library-store.ts';
import { callsHelper } from '../src/storyboard/look-helpers.ts';
import { helperNameFor, helperPrompt, lookThings, placeHelper, removeHelpers, stateSpecimen, statePrompt, thingSpecimen, type LookThing } from '../src/storyboard/look-things.ts';
import { callLines } from '../src/storyboard/look-helpers.ts';

export const OBJECTS_DIR = path.join(DATA_ROOT, 'library', 'objects');
/** Replies sent back with what failed before a piece is given up on. */
const REPAIRS = 2;
/** Scene code read in one call, in characters: about 40k tokens. */
const FIND_BATCH = 150_000;
const AT_ONCE = 3;
const LOG_LINES = 60;

const fail = (status: number, message: string) => Object.assign(new Error(message), { status });
const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const LOOK_NAME = /^[a-z0-9][a-z0-9-]{0,80}$/;

function clientFor(engine: ObjectsRequest['engine'], effort?: string): ChatClient {
  if (engine === 'claude') return new NodeClaudeClient((effort ?? 'medium') as ClaudeEffort, false);
  if (engine === 'codex') return new NodeCodexClient((effort ?? 'medium') as CodexEffort, false);
  if (engine === 'gemini') return new NodeGeminiClient(false);
  return new OllamaClient(process.env.OLLAMA_URL ?? 'http://127.0.0.1:11434');
}

// The library: one file per library look, written whole, one write at a time.
const libraryFile = (look: string) => {
  if (!LOOK_NAME.test(look)) throw fail(400, `Invalid library look "${look}".`);
  return path.join(OBJECTS_DIR, `${look}.json`);
};
export async function readObjects(look: string): Promise<ObjectLibrary> {
  try { return JSON.parse(await readFile(libraryFile(look), 'utf8')) as ObjectLibrary; }
  catch (e) { if ((e as NodeJS.ErrnoException).code === 'ENOENT') return { look, objects: [] }; throw e; }
}
let writing: Promise<unknown> = Promise.resolve();
function addObjects(look: string, objects: CanvasObject[]): Promise<ObjectLibrary> {
  const run = writing.then(async () => {
    const lib = await readObjects(look), file = libraryFile(look), tmp = `${file}.${process.pid}.tmp`;
    const next = { look, objects: [...lib.objects.filter(o => !objects.some(n => n.name === o.name)), ...objects] };
    await mkdir(OBJECTS_DIR, { recursive: true });
    await writeFile(tmp, `${JSON.stringify(next, null, 2)}\n`);
    await rename(tmp, file);
    return next;
  });
  writing = run.catch(() => undefined);
  return run;
}

/**
 * Copy the library's objects into a board look's style: the ones named (with what it has already), or all of them.
 * The block is written from the library each time, so an object changed there arrives here too.
 */
export async function syncObjects(board: string, lookId: string, names?: string[]): Promise<StoryboardDoc> {
  const doc = await readStoryboard(board), look = doc.looks2d?.find(l => l.id === lookId);
  if (!look) throw fail(404, 'That look is gone from this storyboard. Reload the page.');
  if (!look.library) throw fail(409, 'Only a look from the look library has library objects.');
  const lib = await readObjects(look.library.look), want = new Set([...(look.objects ?? []), ...(names ?? lib.objects.map(o => o.name))]);
  const objects = lib.objects.filter(o => want.has(o.name));
  return (await updateStoryboard(board, d => {
    if (!d) throw fail(404, `No storyboard "${board}".`);
    return { ...d, looks2d: d.looks2d!.map(l => l.id !== lookId ? l : { ...l, style: withObjects(l.style, objects), ...(objects.length ? { objects: objects.map(o => o.name) } : { objects: undefined }) }) };
  })).doc;
}

// The review: the candidates of the last analysis of a look, until they are extracted. One file per board and look,
// written whole, one write at a time.
const REVIEWS_DIR = path.join(RENDERS_DIR, 'objects-review');
const reviewFile = (board: string, look: string) => {
  storyboardPath(board);
  if (!/^[\w-]{1,80}$/.test(look)) throw fail(400, `Invalid look "${look}".`);
  return path.join(REVIEWS_DIR, board, `${look}.json`);
};
export async function readReview(board: string, look: string): Promise<ObjectReview | null> {
  try { return JSON.parse(await readFile(reviewFile(board, look), 'utf8')) as ObjectReview; }
  catch (e) { if ((e as NodeJS.ErrnoException).code === 'ENOENT') return null; throw e; }
}
let reviewing: Promise<unknown> = Promise.resolve();
function changeReview(board: string, look: string, change: (was: ObjectReview | null) => ObjectReview | null): Promise<ObjectReview | null> {
  const run = reviewing.then(async () => {
    const file = reviewFile(board, look), next = change(await readReview(board, look));
    await mkdir(path.dirname(file), { recursive: true });
    if (next) { const tmp = `${file}.${process.pid}.tmp`; await writeFile(tmp, `${JSON.stringify(next, null, 2)}\n`); await rename(tmp, file); }
    else await rm(file, { force: true });
    return next;
  });
  reviewing = run.catch(() => undefined);
  return run;
}
export const clearReview = (board: string, look: string) => changeReview(board, look, () => null).then(() => undefined);

const STATUSES = ['proposed', 'approved', 'discarded'];
const isBounds = (v: unknown): v is Bounds => Array.isArray(v) && v.length === 4 && v.every(n => typeof n === 'number' && Number.isFinite(n) && n >= -1.01 && n <= 2.01);

/** What the page changed of the candidates: their status, where their code is, and where it draws. Checked against the scenes as they are. */
export async function patchReview(board: string, lookId: string, patches: CandidatePatch[]): Promise<ObjectReview> {
  const doc = await readStoryboard(board), look = doc.looks2d?.find(l => l.id === lookId);
  if (!look) throw fail(404, 'That look is gone from this storyboard. Reload the page.');
  const next = await changeReview(board, lookId, was => {
    if (!was) throw fail(404, 'There is nothing to review: analyze the scenes first.');
    return { ...was, candidates: was.candidates.map(c => {
      const p = patches.find(x => x?.id === c.id);
      if (!p) return c;
      const out: Candidate = { ...c };
      if (p.status !== undefined) { if (!STATUSES.includes(p.status)) throw fail(400, `Unknown status "${p.status}".`); out.status = p.status; }
      if (p.at !== undefined) {
        const bad = placementProblem(p.at, look.scenes[c.scene]?.code ?? '', look.style);
        if (bad) throw fail(400, `${c.name}: ${bad}`);
        out.at = p.at.fn !== undefined ? { fn: p.at.fn } : { lines: [p.at.lines![0], p.at.lines![1]] };
        // Moved onto one drawing call, it is that call alone.
        delete out.also;
      }
      if (p.bounds !== undefined) {
        const entries = Object.entries(p.bounds ?? {});
        if (entries.length > 12 || !entries.every(([t, b]) => Number.isFinite(Number(t)) && isBounds(b))) throw fail(400, `${c.name}: bounds are x, y, width, height as fractions of the frame (a frame beyond each edge at most), by time.`);
        if (entries.length) out.bounds = Object.fromEntries(entries.map(([t, b]) => [t, b.map(n => Math.round(n * 1e5) / 1e5) as Bounds])); else delete out.bounds;
      }
      if (p.problem !== undefined) { if (p.problem) out.problem = String(p.problem).slice(0, 200); else delete out.problem; }
      return out;
    }) };
  });
  return next!;
}

/**
 * Merge candidates into one. In the same scene, its code takes theirs as pieces of the same thing and its boxes cover
 * theirs; in another scene, theirs takes its name and meaning, so they are written as one object.
 */
export async function mergeCandidates(board: string, lookId: string, into: string, from: string[]): Promise<ObjectReview> {
  const next = await changeReview(board, lookId, was => {
    if (!was) throw fail(404, 'There is nothing to review: analyze the scenes first.');
    const target = was.candidates.find(c => c.id === into), others = was.candidates.filter(c => from.includes(c.id) && c.id !== into);
    if (!target || !others.length) throw fail(400, 'Pick the candidates to merge: two at least.');
    const same = (a: Placement, b: Placement) => JSON.stringify(a) === JSON.stringify(b);
    const merged: Candidate = { ...target };
    for (const o of others.filter(o => o.scene === target.scene)) {
      const parts = [...(merged.also ?? [])];
      for (const p of [o.at, ...(o.also ?? [])]) if (!same(p, merged.at) && !parts.some(q => same(p, q))) parts.push(p);
      if (parts.length) merged.also = parts;
      const times = new Set([...Object.keys(merged.bounds ?? {}), ...Object.keys(o.bounds ?? {})]);
      const bounds = Object.fromEntries([...times].map(t => {
        const a = merged.bounds?.[t], b = o.bounds?.[t];
        if (!a || !b) return [t, (a ?? b)!];
        const x = Math.min(a[0], b[0]), y = Math.min(a[1], b[1]);
        return [t, [x, y, Math.max(a[0] + a[2], b[0] + b[2]) - x, Math.max(a[1] + a[3], b[1] + b[3]) - y] as Bounds];
      }));
      if (times.size) { merged.bounds = bounds; delete merged.problem; }
      if (o.status === 'approved') merged.status = 'approved';
    }
    return { ...was, candidates: was.candidates.flatMap(c => c.id === into ? [merged]
      : !others.includes(c) ? [c]
      : c.scene === target.scene ? []
      : [(({ reuse: _, ...rest }) => ({ ...rest, name: target.name, means: target.means, ...(target.reuse && { reuse: target.reuse }) }))(c)]) };
  });
  return next!;
}

/** The effort a scene rewrite runs at: a step below the one chosen for writing the objects. */
export const rewriteEffort = (effort = 'medium') => effort === 'high' || effort === 'xhigh' ? 'medium' : 'low';

/**
 * What every board drawn in a library look has in its style: the top-level names of that look version's style. The
 * rest of a board's style was written for its video. Empty when the version has no style to read.
 */
async function baseNames(library: { look: string; version: string }): Promise<Set<string>> {
  try {
    const v = versionOf(await readLibraryLook(library.look), library.version) as { sketch?: { style?: string } };
    return new Set(topLevel(v.sketch?.style ?? '').map(t => t.name));
  } catch { return new Set(); }
}

interface Live extends ObjectsJob { controller: AbortController }
const jobs = new Map<string, Live>();
const lasts = new Map<string, ObjectsDone>();
const publicJob = ({ controller: _, ...j }: Live): ObjectsJob => ({ ...j, scenes: [...j.scenes], found: [...j.found], done: [...j.done], failed: [...j.failed], log: [...j.log] });

export const objectsJobStatus = (board: string) => {
  const job = jobs.get(board);
  return { job: job ? publicJob(job) : null, last: lasts.get(board) ?? null };
};
export function cancelObjectsJob(board: string) {
  const job = jobs.get(board);
  if (!job) return false;
  job.controller.abort();
  return true;
}
/** Whether objects are being lifted out of this look: a 2D run waits for it. */
export const objectsBusy = (board: string, look: string) => jobs.get(board)?.look === look;

type LookOf = NonNullable<StoryboardDoc['looks2d']>[number];
/** What a run is given: the board as it was read, its look, and the means to log, ask the model and stop. */
interface Run { doc: StoryboardDoc; look: LookOf; libraryLook: string; current: Live; signal: AbortSignal; say(text: string, tone?: 'ok' | 'warn' | 'error'): void; chat(messages: ChatMessage[], numPredict: number, step?: 'think' | 'edit'): Promise<string> }

/** The look a run is for, checked: a canvas look drawn from a library look, not being drawn right now. */
async function lookFor(board: string, lookId: string) {
  if (jobs.has(board)) throw fail(409, 'Objects are already being lifted out of this storyboard. Wait for it or stop it.');
  const doc = await readStoryboard(board), look = doc.looks2d?.find(l => l.id === lookId);
  if (!look) throw fail(404, 'That look is gone from this storyboard. Reload the page.');
  if (look.graph) throw fail(409, 'A scene graph look keeps its objects already: see them in Objects.');
  if (!look.library) throw fail(409, 'Objects go to the look library under the library look this one came from; this look did not come from one.');
  if (look2DJobStatus(board).jobs.some(j => j.look === look.id)) throw fail(409, 'That look is being drawn. Wait for it, or stop it, first.');
  return { doc, look, libraryLook: look.library.look };
}

/** Start a run: it is the board's one until it ends, and its outcome is kept as the last. */
function launch(kind: 'analyze' | 'extract' | 'helpers', board: string, { doc, look, libraryLook }: Awaited<ReturnType<typeof lookFor>>, scenes: string[], input: ObjectsRequest | ExtractRequest, client: ChatClient, what: string, work: (r: Run) => Promise<void>, rewriter: ChatClient = client): ObjectsJob {
  const current: Live = { id: newId(), board, look: look.id, started: Date.now(), kind, phase: kind === 'analyze' ? 'analyze' : 'write', scenes, found: [], done: [], failed: [], log: [], controller: new AbortController() };
  jobs.set(board, current);
  lasts.delete(board);
  const signal = current.controller.signal;
  const say = (text: string, tone?: 'ok' | 'warn' | 'error') => { current.log = [...current.log, { at: Date.now(), text, ...(tone && { tone }) }].slice(-LOG_LINES); };
  const chat = async (messages: ChatMessage[], numPredict: number, step: 'think' | 'edit' = 'think') => {
    const reply = await (step === 'edit' ? rewriter : client).chat({ model: input.model, messages, signal, temperature: 0.2, numCtx: 131_072, numPredict });
    current.cost = (current.cost ?? 0) + (reply.cost ?? 0);
    return reply.content;
  };
  const finish = (done: Pick<ObjectsDone, 'ok' | 'error'>) => {
    lasts.set(board, { id: current.id, board, kind, found: current.found, done: current.done, failed: current.failed, finished: Date.now(), seconds: (Date.now() - current.started) / 1000, ...(current.cost && { cost: current.cost }), ...done });
    jobs.delete(board);
  };
  hold(during(board, what, () => work({ doc, look, libraryLook, current, signal, say, chat }))
    .then(() => finish({ ok: true }))
    .catch(e => finish({ ok: false, error: signal.aborted ? 'Stopped.' : explainFailure((e as Error).message) })));
  return publicJob(current);
}

/** Scenes in groups whose code is read in one call. */
function batched(ids: string[], size: (id: string) => number): string[][] {
  const batches: string[][] = [];
  for (const id of ids) {
    const last = batches.at(-1);
    if (last && last.reduce((n, s) => n + size(s), 0) + size(id) <= FIND_BATCH) last.push(id); else batches.push([id]);
  }
  return batches;
}

/**
 * Step one: a model names the things these scenes draw and the code that draws each. Written nowhere but the review,
 * for the page to measure and the creator to go through. `client` stands in for the engine in tests.
 */
export async function startAnalyzeJob(board: string, input: ObjectsRequest, client: ChatClient = clientFor(input.engine, input.effort)): Promise<ObjectsJob> {
  const ready = await lookFor(board, input.look), { doc, look, libraryLook } = ready;
  if (input.from === 'style') return analyzeStyle(board, ready, input, client);
  const scenes = doc.scenes.filter(s => input.scenes.includes(s.id) && look.scenes[s.id]?.code.trim()).map(s => s.id);
  if (!scenes.length) throw fail(400, 'Pick scenes drawn in this look.');
  return launch('analyze', board, ready, scenes, input, client, `Reading ${scenes.length} scene${scenes.length === 1 ? '' : 's'} for objects`, async ({ current, say, chat, signal }) => {
    const lib = await readObjects(libraryLook), base = look.style, styleNames = [...new Set([...definedIn(ANIMATIC_KIT), ...definedIn(base)])];
    const taken = new Set([...styleNames, ...lib.objects.map(o => o.name)]), inLibrary = new Set(lib.objects.map(o => o.name));
    const sources = Object.fromEntries(scenes.map(id => [id, { code: look.scenes[id].code, style: base }]));
    const own = await baseNames(look.library!);
    const batches = batched(scenes, id => look.scenes[id].code.length), named: Candidate[] = [];
    for (const [k, batch] of batches.entries()) {
      say(`Reading ${batch.length} scene${batch.length === 1 ? '' : 's'} for objects${batches.length > 1 ? ` (part ${k + 1} of ${batches.length})` : ''}…`);
      let messages: ChatMessage[] = [{ role: 'system', content: OBJECTS_SYSTEM }, { role: 'user', content: analyzePrompt({
        lookName: look.name, notes: look.notes, styleNames, library: lib.objects,
        entities: (doc.entities ?? []).map(e => ({ id: e.id, name: e.name, means: e.means })),
        scenes: batch.map(id => ({ id, title: doc.scenes.find(s => s.id === id)!.title, code: look.scenes[id].code, style: base, helpers: videoHelpers(look.scenes[id].code, base, own) })),
      }) }];
      for (let attempt = 0; ; attempt++) {
        const content = await chat(messages, 16_000);
        let read: ReturnType<typeof readCandidates>, broken = '';
        try { read = readCandidates(extractJson(content), { scenes: Object.fromEntries(batch.map(id => [id, sources[id]])), taken, library: inLibrary }); if (/no "candidates" list/.test(read.dropped[0] ?? '')) broken = read.dropped[0]; }
        catch (e) { read = { candidates: [], dropped: [] }; broken = `The reply is not JSON: ${(e as Error).message}`; }
        if (!broken || attempt >= REPAIRS) {
          named.push(...read.candidates);
          if (read.candidates.length) say(`Named ${[...new Set(read.candidates.map(c => c.name))].join(', ')}.`, 'ok');
          if (broken) say(`Left out: ${broken}`, 'warn');
          else if (read.dropped.length) say(`Left out: ${read.dropped.slice(0, 3).join(' ')}`, 'warn');
          break;
        }
        messages = [...messages, { role: 'assistant', content }, { role: 'user', content: `That could not be used: ${broken}\n\nReply with the whole JSON object again.` }];
      }
      if (signal.aborted) throw new Error('Stopped.');
    }
    const candidates = named.map((c, i) => ({ ...c, id: `c${i + 1}` }));
    await changeReview(board, look.id, () => ({ board, look: look.id, run: current.id, at: Date.now(), scenes, sceneAt: Object.fromEntries(scenes.map(id => [id, look.scenes[id].at])), candidates }));
    current.found = [...new Set(candidates.map(c => c.name))];
    say(candidates.length ? `${candidates.length} candidate${candidates.length === 1 ? '' : 's'} to review: nothing is written to the library until you approve them.` : 'No object worth lifting out was found.', candidates.length ? 'ok' : 'warn');
  });
}

/**
 * Step one, from the style: the helpers written into the board's style for this video (not the look's base style,
 * not library objects) that scenes call, read for the things they draw. Each candidate is shown in the first scene
 * that calls its helper; extracted, the helper hands its calls to the object, and no scene is rewritten.
 */
async function analyzeStyle(board: string, ready: Awaited<ReturnType<typeof lookFor>>, input: ObjectsRequest, client: ChatClient): Promise<ObjectsJob> {
  const { doc, look, libraryLook } = ready;
  const own = await baseNames(look.library!), drawn = doc.scenes.filter(s => look.scenes[s.id]?.code.trim()).map(s => s.id);
  const callers = (name: string) => drawn.filter(id => new RegExp(`(^|[^\\w.$])${name}\\s*\\(`).test(look.scenes[id].code));
  const helpers = videoHelpers(drawn.map(id => look.scenes[id].code).join('\n'), look.style, own, 4000).map(h => ({ ...h, callers: callers(h.name) })).filter(h => h.callers.length);
  if (!helpers.length) throw fail(400, 'The style has no helpers of its own that the scenes call: nothing to read.');
  const scenes = drawn.filter(id => helpers.some(h => h.callers.includes(id)));
  return launch('analyze', board, ready, scenes, input, client, `Reading the style's ${helpers.length} own helpers for objects`, async ({ current, say, chat }) => {
    const lib = await readObjects(libraryLook), styleNames = [...new Set([...definedIn(ANIMATIC_KIT), ...definedIn(look.style)])];
    const taken = new Set([...styleNames, ...lib.objects.map(o => o.name)]), inLibrary = new Set(lib.objects.map(o => o.name));
    say(`Reading the ${helpers.length} helpers written into the style for this video…`);
    let messages: ChatMessage[] = [{ role: 'system', content: OBJECTS_SYSTEM }, { role: 'user', content: stylePrompt({
      lookName: look.name, notes: look.notes, styleNames, library: lib.objects,
      entities: (doc.entities ?? []).map(e => ({ id: e.id, name: e.name, means: e.means })),
      helpers: helpers.map(h => ({ name: h.name, code: h.code, scenes: h.callers.length })),
    }) }];
    let named: Candidate[] = [];
    for (let attempt = 0; ; attempt++) {
      const content = await chat(messages, 16_000);
      let broken = '', list: Record<string, unknown>[] = [];
      try { const raw = (extractJson(content) as { candidates?: unknown })?.candidates; if (Array.isArray(raw)) list = raw as Record<string, unknown>[]; else broken = 'The reply has no "candidates" list.'; }
      catch (e) { broken = `The reply is not JSON: ${(e as Error).message}`; }
      if (!broken || attempt >= REPAIRS) {
        // Each in the first scene that calls its helper, pointing at it.
        const read = readCandidates({ candidates: list.map(x => ({ ...x, scene: helpers.find(h => h.name === x.helper)?.callers[0] ?? '', at: { fn: String(x.helper ?? '') } })) },
          { scenes: Object.fromEntries(scenes.map(id => [id, { code: look.scenes[id].code, style: look.style }])), taken, library: inLibrary });
        named = read.candidates;
        if (named.length) say(`Named ${named.map(c => `${c.name} (${c.at.fn})`).join(', ')}.`, 'ok');
        if (broken || read.dropped.length) say(`Left out: ${broken || read.dropped.slice(0, 3).join(' ')}`, 'warn');
        break;
      }
      messages = [...messages, { role: 'assistant', content }, { role: 'user', content: `That could not be used: ${broken}\n\nReply with the whole JSON object again.` }];
    }
    const candidates = named.map((c, i) => ({ ...c, id: `c${i + 1}` }));
    await changeReview(board, look.id, () => ({ board, look: look.id, run: current.id, at: Date.now(), scenes, sceneAt: Object.fromEntries(scenes.map(id => [id, look.scenes[id].at])), candidates }));
    current.found = [...new Set(candidates.map(c => c.name))];
    say(candidates.length ? `${candidates.length} object${candidates.length === 1 ? '' : 's'} in the style to review: nothing is written to the library until you approve them.` : 'No helper of the style draws an object.', candidates.length ? 'ok' : 'warn');
  });
}

/**
 * Step two: the approved candidates become library objects, and the scenes that draw them call them. A candidate that
 * is an object the library has already costs no object, only the rewrite of its scene.
 */
export async function startExtractJob(board: string, input: ExtractRequest, client?: ChatClient): Promise<ObjectsJob> {
  const ready = await lookFor(board, input.look), { doc, look, libraryLook } = ready;
  const review = await readReview(board, look.id);
  if (!review) throw fail(409, 'Analyze the scenes first, and approve what to lift out.');
  const approved = review.candidates.filter(c => c.status === 'approved');
  if (!approved.length) throw fail(400, 'Approve at least one object.');
  // What was read of a scene that has been drawn again since no longer says where its code is.
  const stale = new Set(approved.filter(c => !look.scenes[c.scene] || look.scenes[c.scene].at !== review.sceneAt[c.scene]).map(c => c.scene));
  const use = approved.filter(c => !stale.has(c.scene) && [c.at, ...(c.also ?? [])].every(p => !placementProblem(p, look.scenes[c.scene].code, look.style)));
  if (!use.length) throw fail(409, 'The scenes were drawn again since they were read: analyze them again.');
  const scenes = doc.scenes.filter(s => use.some(c => c.scene === s.id)).map(s => s.id);
  // Writing the objects takes the effort chosen; rewriting scenes to call them is mechanical, and runs a step lower.
  const writer = client ?? clientFor(input.engine, input.effort), rewriter = client ?? clientFor(input.engine, rewriteEffort(input.effort));
  return launch('extract', board, ready, scenes, input, writer, `Lifting ${[...new Set(use.map(c => c.name))].length} objects out of ${scenes.length} scene${scenes.length === 1 ? '' : 's'} into the library`, async ({ current, say, chat, signal }) => {
    const lib = await readObjects(libraryLook);
    const base = look.style, styleNames = [...new Set([...definedIn(ANIMATIC_KIT), ...definedIn(base)])];
    const taken = new Set([...styleNames, ...lib.objects.map(o => o.name)]), existing = new Set(lib.objects.map(o => o.name));
    const scn = (id: string) => `SC ${String(doc.scenes.findIndex(s => s.id === id) + 1).padStart(2, '0')}`;
    const own = await baseNames(look.library!);
    // A scene with its own function of that name draws it itself, whatever it calls.
    const calls = (code: string, name: string) => new RegExp(`(^|[^\\w.$])${name}\\s*\\(`).test(code) && !new RegExp(`function\\s+${name}\\s*\\(`).test(code);
    for (const id of stale) say(`${scn(id)} was drawn again since it was read: its candidates are left in the review.`, 'warn');

    // Library objects the scenes still draw by hand, and objects still to write.
    const reused = new Map<string, Set<string>>(), items = new Map<string, WriteItem>(), uses = new Map<string, Set<string>>();
    // A candidate that is a helper of the style: the helper will hand its calls to the object, no scene is rewritten.
    const plain = withoutObjects(base), hands = new Map<string, string>(), handScenes = new Map<string, string[]>();
    const drawnCalling = (name: string) => doc.scenes.filter(s => look.scenes[s.id]?.code.trim() && calls(look.scenes[s.id].code, name)).map(s => s.id);
    for (const c of use) {
      const code = look.scenes[c.scene].code;
      if (existing.has(c.name)) { if (!calls(code, c.name)) reused.set(c.name, new Set([...(reused.get(c.name) ?? []), c.scene])); continue; }
      const item = items.get(c.name) ?? { name: c.name, means: c.means, pieces: [] };
      const helper = c.at.fn && !c.also?.length && !functionSource(code, c.at.fn) && functionSource(plain, c.at.fn) ? c.at.fn : undefined;
      for (const at of [c.at, ...(c.also ?? [])]) item.pieces.push({ ...pieceOf({ scene: c.scene, at }, doc.scenes.find(s => s.id === c.scene)!.title, code, base, own), ...(helper && { hands: paramsOf(plain, helper) }) });
      items.set(c.name, item);
      if (helper) { hands.set(c.name, helper); handScenes.set(c.name, drawnCalling(helper)); continue; }
      uses.set(c.name, new Set([...(uses.get(c.name) ?? []), c.scene]));
    }
    if (reused.size) say(`Still drawn by hand: ${[...reused].map(([n, ids]) => `${n} in ${[...ids].map(scn).join(', ')}`).join('; ')}.`);

    // Phase one: the approved objects, written as library functions, a batch of them a call.
    const kept: CanvasObject[] = [];
    const sizeOf = (it: WriteItem) => it.pieces.reduce((n, p) => n + p.code.length + (p.sceneCode?.length ?? 0), 0);
    const groups: WriteItem[][] = [];
    for (const it of items.values()) { const last = groups.at(-1); if (last && last.reduce((n, x) => n + sizeOf(x), 0) + sizeOf(it) <= FIND_BATCH) last.push(it); else groups.push([it]); }
    for (const [k, group] of groups.entries()) {
      say(`Writing ${group.map(g => g.name).join(', ')}${groups.length > 1 ? ` (part ${k + 1} of ${groups.length})` : ''}…`);
      const wanted = new Set(group.map(g => g.name));
      let messages: ChatMessage[] = [{ role: 'system', content: OBJECTS_SYSTEM }, { role: 'user', content: writePrompt({ lookName: look.name, notes: look.notes, styleNames, library: lib.objects, written: kept, items: group }) }];
      for (let attempt = 0; ; attempt++) {
        const content = await chat(messages, 32_000);
        let found: Found[] = [], problems: string[] = [];
        try { ({ found, dropped: problems } = readFound(extractJson(content), new Set([...taken, ...kept.map(o => o.name)]), new Set([...wanted].filter(n => !kept.some(o => o.name === n))))); }
        catch (e) { problems = [`The reply is not JSON: ${(e as Error).message}`]; }
        // Each one must compile on the style with the others and draw on its own with its defaults.
        const good: CanvasObject[] = [];
        for (const f of found) {
          const object: CanvasObject = { ...f.object, from: { board, look: look.id, scenes: [...(uses.get(f.object.name) ?? handScenes.get(f.object.name) ?? [])] }, at: Date.now() };
          const style = withObjects(base, [...lib.objects, ...kept, ...good, object]);
          const { errors } = checkAnimaticCode(style, specimenCode(f.object.name), 'cut', 1, [0, 1]);
          if (errors.length) problems.push(`${f.object.name} does not draw on its own: ${errors.slice(0, 2).join(' ')}`); else good.push(object);
        }
        kept.push(...good);
        if (good.length) say(`Wrote ${good.map(g => g.name).join(', ')}.`, 'ok');
        const missing = [...wanted].filter(n => !kept.some(o => o.name === n));
        const broken = problems.filter(p => / does not draw on its own|not JSON|no "objects"/.test(p));
        if (!missing.length || attempt >= REPAIRS) { if (missing.length) say(`Not written: ${missing.join(', ')}${broken.length ? `. ${broken.slice(0, 3).join(' ')}` : ''}`, 'warn'); break; }
        messages = [...messages, { role: 'assistant', content }, { role: 'user', content: `These could not be used:\n${(broken.length ? broken : missing.map(n => `${n} is missing from the reply.`)).map(p => `- ${p}`).join('\n')}\n\nReply with the JSON object again holding only the objects not written yet, fixed.` }];
      }
      if (signal.aborted) throw new Error('Stopped.');
    }
    if (!kept.length && !reused.size) { say('Nothing could be written, so nothing changed. The candidates stay in the review.', 'warn'); return; }

    // Saved to the library, and copied into this look's style beside what it has.
    if (kept.length) {
      await addObjects(libraryLook, kept);
      current.found = kept.map(o => o.name);
      say(`${kept.length} object${kept.length === 1 ? '' : 's'} saved to the library look ${libraryLook}.`, 'ok');
    }
    const synced = await syncObjects(board, look.id, [...kept.map(o => o.name), ...reused.keys()]);
    let style = synced.looks2d!.find(l => l.id === look.id)!.style;

    // Each helper of the style written as an object hands its calls to it: kept only if every scene calling it still runs.
    const handed: string[] = [], before = style;
    for (const o of kept) {
      const helper = hands.get(o.name), src = helper && functionSource(withoutObjects(style), helper);
      if (!helper || !src) continue;
      const next = style.replace(src, `function ${helper}(...a) { return ${o.name}(...a); } // handed to the library object ${o.name}`);
      const callers = handScenes.get(o.name) ?? [];
      const problems = callers.flatMap(id => {
        const sc = doc.scenes.find(s => s.id === id)!, d = durationOf(sc), transition = transitionOf(sc, look.staging === 'free' ? look.direction?.scenes[id] : undefined);
        return checkAnimaticCode(next, look.scenes[id].code, transition, d, probeTimes(d, beatsOf(sc).map(([t]) => t))).errors.slice(0, 1).map(e => `${scn(id)}: ${e}`);
      });
      if (problems.length) { say(`${helper}() keeps its own drawing: with ${o.name} in its place, ${problems[0].slice(0, 200)}`, 'warn'); continue; }
      style = next; handed.push(o.name);
      say(`${helper}() now draws with ${o.name}: the ${callers.length} scene${callers.length === 1 ? '' : 's'} calling it still run, unchanged.`, 'ok');
    }
    if (style !== before) {
      let moved = false;
      await updateStoryboard(board, b => {
        if (!b) throw new Error(`The storyboard "${board}" is gone.`);
        return { ...b, looks2d: b.looks2d!.map(l => {
          if (l.id !== look.id) return l;
          if (l.style !== before) { moved = true; return l; }
          return { ...l, style, earlierStyles: [{ style: before, at: Date.now(), thing: 'objects', change: `Handed ${handed.map(n => `${hands.get(n)}() to ${n}`).join(', ')} in the library` }, ...(l.earlierStyles ?? [])].slice(0, 8) };
        }) };
      });
      if (moved) { say('The style changed meanwhile: its helpers keep their own drawing.', 'warn'); handed.length = 0; style = before; }
    }

    // Phase two: each scene that draws one, rewritten to call it.
    current.phase = 'rewrite';
    const all = [...lib.objects, ...kept];
    const todo = scenes.filter(id => kept.some(o => uses.get(o.name)?.has(id)) || [...reused.values()].some(ids => ids.has(id)));
    for (const id of scenes.filter(s => !todo.includes(s) && !use.some(c => c.scene === s && hands.has(c.name)))) say(`${scn(id)} draws none of them: left as it is.`);
    const queue = [...todo];
    const one = async (id: string) => {
      const index = doc.scenes.findIndex(s => s.id === id), scene = doc.scenes[index], was = look.scenes[id], d = durationOf(scene);
      const objects = all.filter(o => uses.get(o.name)?.has(id) || reused.get(o.name)?.has(id) || (!kept.includes(o) && new RegExp(`\\b${o.name}\\b`).test(was.code)));
      const transition = transitionOf(scene, look.staging === 'free' ? look.direction?.scenes[id] : undefined);
      let messages: ChatMessage[] = [{ role: 'system', content: OBJECTS_SYSTEM }, { role: 'user', content: rewritePrompt({ title: scene.title, code: was.code, objects }) }];
      for (let attempt = 0; ; attempt++) {
        const content = await chat(messages, 16_000, 'edit');
        // The model found no object reproduces the scene's drawing: the scene keeps its code, and says why.
        const none = /^\s*(?:`{3}\w*\s*)?NO CHANGES\b[\s:.-]*([\s\S]*)/i.exec(content);
        if (none) throw new Error(`Left as it is: no object draws it as the scene does. ${none[1].trim().split('\n')[0].slice(0, 300)}`);
        // Edits to the scene as it was; a reply that is the whole scene is taken as it is.
        const edited = applyEdits(was.code, content);
        if (edited?.problems.length) {
          if (attempt >= REPAIRS) throw new Error(edited.problems.slice(0, 2).join(' '));
          messages = [...messages, { role: 'assistant', content }, { role: 'user', content: rewriteRepairPrompt(edited.problems) }];
          continue;
        }
        // No edits, and not a whole scene either: what came back was neither, so it is told the format again.
        if (!edited && !/\bfunction\s+draw\s*\(/.test(extractCode(content))) {
          if (attempt >= REPAIRS) throw new Error(`The reply had no edit blocks in it (it began: ${JSON.stringify(content.trim().slice(0, 120))}).`);
          messages = [...messages, { role: 'assistant', content }, { role: 'user', content: rewriteRepairPrompt(['The reply has no edit blocks in it. Write each change as <<<<<<< SEARCH, the lines, =======, the new lines, >>>>>>> REPLACE.']) }];
          continue;
        }
        const code = edited ? edited.code : extractCode(content);
        const { errors, warnings } = code && code !== was.code ? checkAnimaticCode(style, code, transition, d, probeTimes(d, beatsOf(scene).map(([t]) => t))) : { errors: [code ? 'The edits change nothing.' : 'The reply has no edits in it.'], warnings: [] };
        if (!errors.length && (!warnings.length || attempt >= REPAIRS)) {
          const called = objects.filter(o => new RegExp(`(^|[^\\w.$])${o.name}\\s*\\(`).test(code));
          if (!called.length) { say(`${scn(id)}: the rewrite calls no object, so the scene is left as it was.`, 'warn'); return; }
          let moved = false;
          await updateStoryboard(board, b => {
            if (!b) throw new Error(`The storyboard "${board}" is gone.`);
            return { ...b, looks2d: b.looks2d!.map(l => {
              const now = l.scenes[id];
              if (l.id !== look.id || !now) return l;
              // Drawn again meanwhile: that drawing wins, and this rewrite of the one before it is dropped.
              if (now.code !== was.code) { moved = true; return l; }
              // Only the code changes: the scene it was drawn for is the same. What it replaces can be put back.
              const next: Look2DScene = { ...now, code, at: Date.now(), run: current.id, earlier: [{ code: now.code, at: now.at, hash: now.hash, ...(now.run && { run: now.run }) }, ...earlierDrawings(now)] };
              return { ...l, scenes: { ...l.scenes, [id]: next } };
            }) };
          });
          if (moved) { say(`${scn(id)} was drawn again meanwhile: left as it is now.`, 'warn'); return; }
          current.done.push(id);
          say(`${scn(id)} calls ${called.map(o => o.name).join(', ')} · ${current.done.length} of ${todo.length}.`, 'ok');
          return;
        }
        if (attempt >= REPAIRS) throw new Error(errors.slice(0, 2).join(' '));
        messages = [...messages, { role: 'assistant', content }, { role: 'user', content: rewriteRepairPrompt([`With them applied, the scene failed when it was run: ${[...errors, ...warnings].slice(0, 6).join(' ')}`]) }];
      }
    };
    await Promise.all(Array.from({ length: AT_ONCE }, async () => {
      for (let id = queue.shift(); id; id = queue.shift()) {
        if (signal.aborted) return;
        try { await one(id); } catch (e) {
          if (signal.aborted) return;
          const error = explainFailure((e as Error).message);
          current.failed.push({ scene: id, error });
          say(`${scn(id)} kept its code: ${error.slice(0, 200)}`, 'error');
        }
      }
    }));

    // What was lifted is no longer a candidate; what was not (a scene that kept its code, an object not written) stays.
    const lifted = (c: Candidate) => handed.includes(c.name) || ((kept.some(o => o.name === c.name) || reused.get(c.name)?.has(c.scene)) && current.done.includes(c.scene));
    await changeReview(board, look.id, was => was && { ...was, candidates: was.candidates.filter(c => !(c.status === 'approved' && use.some(u => u.id === c.id) && lifted(c))) });
    if (signal.aborted) throw new Error('Stopped.');
  }, rewriter);
}

// A look's things, each drawn by a helper in the style: deleted when it is not good enough, and written (again) from
// how the look depicts the thing, with no scene to draw it in. Each change keeps the style before it to put back.

/** Delete things' helpers from the style, with what only they used; a thing a drawn scene calls is refused. */
export async function removeThings(board: string, lookId: string, entities: string[]): Promise<StoryboardDoc> {
  const { doc, look, libraryLook } = await lookFor(board, lookId);
  const things = lookThings(doc, look), gone = things.filter(t => entities.includes(t.entity) && t.helper);
  if (!gone.length) throw fail(400, 'None of those things has a helper to delete.');
  const drawn = doc.scenes.flatMap((s, i) => look.scenes[s.id] ? [{ i, code: look.scenes[s.id].code }] : []);
  const calling = gone.flatMap(t => drawn.filter(x => callsHelper(x.code, t.helper!)).map(x => `${t.name} in SC ${String(x.i + 1).padStart(2, '0')}`));
  if (calling.length) throw fail(409, `Drawn scenes still call it: ${calling.slice(0, 6).join(', ')}. Clear those scenes first, or keep it.`);
  const cut = removeHelpers(look.style, gone.map(t => t.helper!), { scenes: drawn.map(x => x.code), helpers: things.flatMap(t => t.helper ? [t.helper] : []), base: await baseNames(look.library!) });
  const objects = (look.objects ?? []).filter(n => !cut.objects.includes(n));
  const lib = (await readObjects(libraryLook)).objects.filter(o => objects.includes(o.name));
  const style = withObjects(cut.style, lib);
  return (await updateStoryboard(board, d => {
    if (!d) throw fail(404, `No storyboard "${board}".`);
    return { ...d, looks2d: d.looks2d!.map(l => {
      if (l.id !== look.id) return l;
      if (l.style !== look.style) throw fail(409, 'The style changed meanwhile. Reload the page and try again.');
      return { ...l, style, objects: objects.length ? objects : undefined,
        earlierStyles: [{ style: look.style, at: Date.now(), thing: gone.map(t => t.entity).join(','), change: `Deleted the helper${gone.length === 1 ? '' : 's'} of ${gone.map(t => t.name).join(', ')}` }, ...(l.earlierStyles ?? [])].slice(0, 8) };
    }) };
  })).doc;
}

/**
 * Write things' helpers from how the look depicts them: the missing ones, or with `again` those named anew. Each is
 * checked to draw on its own on the style (and every drawn scene calling it to still run) before it goes in.
 */
export async function startHelpersJob(board: string, input: HelpersRequest, client: ChatClient = clientFor(input.engine, input.effort)): Promise<ObjectsJob> {
  const ready = await lookFor(board, input.look), { doc, look } = ready;
  if (input.state) return addState(board, ready, input, client);
  const things = lookThings(doc, look), todo = things.filter(t => input.things.includes(t.entity) && (input.again || !t.helper));
  if (!todo.length) throw fail(400, input.again ? 'Pick things to write again.' : 'Those things have helpers already: delete one first, or write it again.');
  return launch('helpers', board, ready, todo.map(t => t.entity), input, client, `Writing ${todo.length} of the look's things`, async ({ current, say, chat, signal }) => {
    const drawn = doc.scenes.filter(s => look.scenes[s.id]);
    const queue = [...todo];
    const one = async (thing: (typeof todo)[number]) => {
      const now = (await readStoryboard(board)).looks2d!.find(l => l.id === look.id)!;
      const helper = thing.helper ?? helperNameFor(now.style, thing);
      say(`Writing ${thing.name} as ${helper}()…`);
      let messages: ChatMessage[] = [{ role: 'system', content: OBJECTS_SYSTEM }, { role: 'user', content: helperPrompt({
        title: doc.title, style: withoutObjects(now.style), thing, helper, again: !!thing.helper,
        others: things.filter(t => t.entity !== thing.entity && t.helper).map(t => `${t.name}: ${t.helper}()`),
      }) }];
      for (let attempt = 0; ; attempt++) {
        const content = await chat(messages, 24_000);
        const placed = placeHelper(now.style, helper, thing.name, extractCode(content));
        const problems = placed.style ? [
          ...checkAnimaticCode(placed.style, thingSpecimen(helper), 'cut', 2, [0, 1, 2]).errors.map(e => `On its own: ${e}`),
          ...drawn.filter(s => callsHelper(look.scenes[s.id].code, helper)).flatMap(s => {
            const d = durationOf(s), transition = transitionOf(s, look.staging === 'free' ? look.direction?.scenes[s.id] : undefined);
            return checkAnimaticCode(placed.style!, look.scenes[s.id].code, transition, d, probeTimes(d, beatsOf(s).map(([t]) => t))).errors.slice(0, 1).map(e => `${s.title} calls it and now fails: ${e}`);
          }),
        ] : placed.errors;
        if (!problems.length) {
          await updateStoryboard(board, d => {
            if (!d) throw new Error(`The storyboard "${board}" is gone.`);
            return { ...d, looks2d: d.looks2d!.map(l => {
              if (l.id !== look.id) return l;
              // Placed again on the style as it is now: another thing may have gone in meanwhile.
              const again = placeHelper(l.style, helper, thing.name, extractCode(content));
              if (!again.style) throw new Error(again.errors.join(' '));
              return { ...l, style: again.style, earlierStyles: [{ style: l.style, at: Date.now(), thing: thing.entity, change: `${thing.helper ? 'Wrote anew' : 'Wrote'} ${helper}(), drawing ${thing.name}` }, ...(l.earlierStyles ?? [])].slice(0, 8) };
            }) };
          });
          current.found.push(helper); current.done.push(thing.entity);
          say(`${thing.name}: ${helper}() written · ${current.done.length} of ${todo.length}.`, 'ok');
          return;
        }
        if (attempt >= REPAIRS) throw new Error(problems.slice(0, 2).join(' '));
        messages = [...messages, { role: 'assistant', content }, { role: 'user', content: `That could not be used:\n${problems.slice(0, 6).map(p => `- ${p}`).join('\n')}\n\nReply with the whole corrected block: the Depicts line and the helper.` }];
      }
    };
    // One at a time: each is written on the style with the ones before it in.
    for (let t = queue.shift(); t; t = queue.shift()) {
      if (signal.aborted) throw new Error('Stopped.');
      try { await one(t); } catch (e) {
        if (signal.aborted) throw new Error('Stopped.');
        const error = explainFailure((e as Error).message);
        current.failed.push({ scene: t.entity, error });
        say(`${t.name} could not be written: ${error.slice(0, 200)}`, 'error');
      }
    }
  });
}

/**
 * Add a state to one thing: its function (the library object its helper hands to, or the helper) gets the state as
 * edits, every state it has keeping its code, checked to draw in the new state and in every scene calling it. The
 * state joins the thing's in the look's vocabulary, so scenes are told of it; a scene shows it by asking for it.
 */
async function addState(board: string, ready: Awaited<ReturnType<typeof lookFor>>, input: HelpersRequest, client: ChatClient): Promise<ObjectsJob> {
  const { doc, look, libraryLook } = ready, state = input.state!;
  const name = state.name.trim().slice(0, 60), means = state.means.trim().slice(0, 2000);
  if (!name || !means) throw fail(400, 'Name the state and say how it looks.');
  const thing = lookThings(doc, look).find(t => t.entity === input.things[0]);
  if (!thing?.helper) throw fail(409, 'That thing has no helper in the style to add a state to: write it first.');
  if (thing.states[name]) throw fail(409, `${thing.name} has a state "${name}" already.`);
  return launch('helpers', board, ready, [thing.entity], input, client, `Adding the state "${name}" to ${thing.name}`, async ({ current, say, chat }) => {
    const fn = await writeState({ board, doc, look, libraryLook, thing, name, means, chat, say });
    current.found.push(fn); current.done.push(thing.entity);
    say(`${thing.name} has the state "${name}" now. A scene shows it by asking for it: apply its comment again.`, 'ok');
  });
}

/**
 * The state written into the thing's function (its library object, or its helper in the style) and kept: checked to
 * draw in the new state, and every drawn scene calling the thing to still run. `image` (base64) shows what is meant.
 * Its function's name is returned. Used by the job above, and by a 2D fix whose comment needs a new state.
 */
export async function writeState({ board, doc, look, libraryLook, thing, name, means, image, chat, say }: {
  board: string; doc: StoryboardDoc; look: NonNullable<StoryboardDoc['looks2d']>[number]; libraryLook: string; thing: LookThing; name: string; means: string; image?: string;
  chat(messages: ChatMessage[], numPredict: number, step?: 'think' | 'edit'): Promise<string>; say(text: string, tone?: 'ok' | 'warn' | 'error'): void;
}): Promise<string> {
  // Lifted to the library: the object is what draws it, and is what changes (for every video in the look).
  const lib = await readObjects(libraryLook), object = thing.handsTo ? lib.objects.find(o => o.name === thing.handsTo) : undefined;
  if (thing.handsTo && !object) throw new Error(`${thing.helper}() hands its calls to ${thing.handsTo}, which the library does not have.`);
  const fn = object?.name ?? thing.helper!, code = object?.code ?? functionSource(withoutObjects(look.style), fn);
  const drawn = doc.scenes.filter(s => look.scenes[s.id]);
  const calls = [...new Set(drawn.flatMap(s => callLines(look.scenes[s.id].code, thing.helper!, 2)))].slice(0, 8);
  say(`Adding "${name}" to ${thing.name}, in ${fn}()${object ? ' (the library object)' : ''}…`);
  let messages: ChatMessage[] = [{ role: 'system', content: OBJECTS_SYSTEM }, { role: 'user', content: statePrompt({ thing, fn, code, state: { name, means }, calls, picture: !!image }), ...(image && { images: [image] }) }];
  for (let attempt = 0; ; attempt++) {
    const content = await chat(messages, 16_000, 'think');
    const edited = applyEdits(code, content);
    const next = edited ? edited.code : extractCode(content);
    let problems = edited?.problems ?? [];
    if (!problems.length && !new RegExp(`^\\s*function\\s+${fn}\\s*\\(`).test(next)) problems = [`The reply has no edits to ${fn}(), nor the whole function.`];
    if (!problems.length && object) { const bad = objectCodeProblem(next, fn); if (bad) problems = [bad]; }
    // The style with it, so the new state draws on its own and every drawn scene calling the thing still runs.
    const style = problems.length ? '' : object
      ? withObjects(look.style, lib.objects.filter(o => look.objects?.includes(o.name)).map(o => o.name === fn ? { ...o, code: next } : o))
      : placeHelper(look.style, fn, thing.name, next).style ?? '';
    if (!problems.length && !style) problems = ['It could not be put in the style.'];
    if (!problems.length) problems = [
      ...checkAnimaticCode(style, stateSpecimen(thing.helper!, name), 'cut', 2, [0, 1, 2]).errors.map(e => `In "${name}": ${e}`),
      ...drawn.filter(s => callsHelper(look.scenes[s.id].code, thing.helper!)).flatMap(s => {
        const d = durationOf(s), transition = transitionOf(s, look.staging === 'free' ? look.direction?.scenes[s.id] : undefined);
        return checkAnimaticCode(style, look.scenes[s.id].code, transition, d, probeTimes(d, beatsOf(s).map(([t]) => t))).errors.slice(0, 1).map(e => `${s.title} calls it and now fails: ${e}`);
      }),
    ];
    // Kept in the library: what it checks again (on its own, in every scene calling it) is sent back like the rest.
    if (!problems.length && object) {
      try { await keepObject(board, look.id, { name: fn, code: next, note: `Added the state "${name}": ${means.slice(0, 200)}` }); }
      catch (e) { problems = [(e as Error).message]; }
    }
    if (!problems.length) {
      await updateStoryboard(board, d => {
        if (!d) throw new Error(`The storyboard "${board}" is gone.`);
        return { ...d, looks2d: d.looks2d!.map(l => {
          if (l.id !== look.id) return l;
          const direction = l.direction && { ...l.direction, vocabulary: l.direction.vocabulary.map(v => v.entity === thing.entity ? { ...v, states: { ...(v.states ?? {}), [name]: means } } : v) };
          if (object) return { ...l, ...(direction && { direction }) };
          const placed = placeHelper(l.style, fn, thing.name, next);
          if (!placed.style) throw new Error(placed.errors.join(' '));
          return { ...l, style: placed.style, ...(direction && { direction }), earlierStyles: [{ style: l.style, at: Date.now(), thing: thing.entity, change: `Added the state "${name}" to ${thing.name}` }, ...(l.earlierStyles ?? [])].slice(0, 8) };
        }) };
      });
      return fn;
    }
    if (attempt >= REPAIRS) throw new Error(problems.slice(0, 2).join(' '));
    messages = [...messages, { role: 'assistant', content }, { role: 'user', content: `That could not be used:\n${problems.slice(0, 6).map(p => `- ${p}`).join('\n')}\n\nReply with all the edits again, fixed, against the function as it was first shown.` }];
  }
}

// Revising one object from the creator's note: proposed first, kept or dropped by the creator. A version kept goes to
// the library (the one it replaces joins its earlier versions) and into this board's style; other boards in the look
// take it with Update from the library.

/** The board look's style with `object` in place of the library's version of it. */
async function styleWith(board: string, lookId: string, object?: Pick<CanvasObject, 'name' | 'code' | 'params'>) {
  const doc = await readStoryboard(board), look = doc.looks2d?.find(l => l.id === lookId);
  if (!look) throw fail(404, 'That look is gone from this storyboard. Reload the page.');
  if (!look.library) throw fail(409, 'Only a look from the look library has library objects.');
  const lib = await readObjects(look.library.look), had = lib.objects.find(o => o.name === object?.name);
  if (object && !had) throw fail(404, `There is no object "${object.name}" in the library look ${look.library.look}.`);
  const on = lib.objects.filter(o => look.objects?.includes(o.name) || o.name === object?.name).map(o => o.name === object?.name ? { ...o, ...object } : o);
  return { doc, look, lib, had: had!, style: withObjects(look.style, on) };
}

/** What stops a version of an object: it does not draw on its own, or a scene calling it no longer runs. */
function objectProblems(doc: StoryboardDoc, look: NonNullable<StoryboardDoc['looks2d']>[number], style: string, name: string): string[] {
  const own = checkAnimaticCode(style, specimenCode(name), 'cut', 1, [0, 1]).errors.map(e => `On its own: ${e}`);
  const callers = doc.scenes.flatMap((scene, i) => {
    const code = look.scenes[scene.id]?.code;
    if (!code || !new RegExp(`(^|[^\\w.$])${name}\\s*\\(`).test(code)) return [];
    const d = durationOf(scene), transition = transitionOf(scene, look.staging === 'free' ? look.direction?.scenes[scene.id] : undefined);
    return checkAnimaticCode(style, code, transition, d, probeTimes(d, beatsOf(scene).map(([t]) => t))).errors.slice(0, 1).map(e => `Scene ${i + 1} (${scene.title}) calls it and now fails: ${e}`);
  });
  return [...own, ...callers];
}

export async function reviseObject(board: string, input: ReviseRequest, client: ChatClient = clientFor(input.engine, input.effort)): Promise<ObjectProposal> {
  if (!input.note.trim()) throw fail(400, 'Say what to change.');
  const { doc, look, had } = await styleWith(board, input.look, { name: input.name, code: '', params: '' });
  const styleNames = [...new Set([...definedIn(ANIMATIC_KIT), ...definedIn(withoutObjects(look.style))])];
  // How scenes call it: one line each, a dozen at most.
  const calls = [...new Set(doc.scenes.flatMap(s => (look.scenes[s.id]?.code ?? '').split('\n').filter(l => new RegExp(`(^|[^\\w.$])${input.name}\\s*\\(`).test(l)).map(l => l.trim().slice(0, 200))))].slice(0, 12);
  const picture = input.picture && input.engine !== 'ollama' ? /^data:image\/(?:png|jpeg);base64,([A-Za-z0-9+/=]+)$/.exec(input.picture)?.[1] : undefined;
  let messages: ChatMessage[] = [{ role: 'system', content: OBJECTS_SYSTEM }, { role: 'user', content: revisePrompt({ lookName: look.name, notes: look.notes, styleNames, object: had, calls, note: input.note, picture: !!picture }), ...(picture && { images: [picture] }) }];
  let cost = 0;
  try {
    for (let attempt = 0; ; attempt++) {
      const reply = await client.chat({ model: input.model, messages, temperature: 0.3, numCtx: 65_536, numPredict: 16_000 });
      cost += reply.cost ?? 0;
      const code = extractCode(reply.content).trim();
      const named = new RegExp(`^\\s*function\\s+${input.name}\\s*\\(`).test(code) && code.length <= MAX_OBJECT_CODE;
      const params = paramsOf(code, input.name);
      const problems = named ? objectProblems(doc, look, (await styleWith(board, input.look, { name: input.name, code, params })).style, input.name) : [`Reply with one function declaration named ${input.name}.`];
      if (!problems.length) return { name: input.name, code, params, note: input.note.trim(), ...(cost && { cost }) };
      if (attempt >= REPAIRS) throw fail(422, `The revision could not be used: ${problems.slice(0, 3).join(' ')}`);
      messages = [...messages, { role: 'assistant', content: reply.content }, { role: 'user', content: `That could not be used:\n${problems.slice(0, 8).map(p => `- ${p}`).join('\n')}\n\nReply with the whole corrected function, nothing else.` }];
    }
  } catch (e) {
    const err = e as Error & { status?: number };
    throw Object.assign(new Error(explainFailure(err.message)), { status: err.status ?? 502 });
  }
}

/** Keep a version of an object, checked again: the library's version joins its earlier ones, and this board takes it. */
export async function keepObject(board: string, lookId: string, p: Pick<ObjectProposal, 'name' | 'code' | 'note'>): Promise<StoryboardDoc> {
  const code = p.code.trim(), params = paramsOf(code, p.name);
  const bad = objectCodeProblem(code, p.name);
  if (bad) throw fail(400, bad);
  const { doc, look, had, style } = await styleWith(board, lookId, { name: p.name, code, params });
  const problems = objectProblems(doc, look, style, p.name);
  if (problems.length) throw fail(422, problems.slice(0, 3).join(' '));
  await addObjects(look.library!.look, [{ ...had, code, params, at: Date.now(), ...(p.note && { note: p.note }),
    earlier: [{ code: had.code, params: had.params, at: had.at, ...(had.note && { note: had.note }) }, ...(had.earlier ?? [])].slice(0, 8) }]);
  return syncObjects(board, lookId, [p.name]);
}

/** Put the version before back; the one it replaces becomes the version to go back to. */
export async function putBackObject(board: string, lookId: string, name: string): Promise<StoryboardDoc> {
  const { look, had } = await styleWith(board, lookId, { name, code: '', params: '' });
  const [back, ...rest] = had.earlier ?? [];
  if (!back) throw fail(404, `"${name}" has no earlier version to put back.`);
  const { doc, style } = await styleWith(board, lookId, { name, code: back.code, params: back.params });
  const problems = objectProblems(doc, look, style, name);
  if (problems.length) throw fail(422, `The earlier version no longer fits the scenes that call it: ${problems.slice(0, 2).join(' ')}`);
  await addObjects(look.library!.look, [{ ...had, code: back.code, params: back.params, at: Date.now(), note: 'Put back the version before.',
    earlier: [{ code: had.code, params: had.params, at: had.at, ...(had.note && { note: had.note }) }, ...rest].slice(0, 8) }]);
  return syncObjects(board, lookId, [name]);
}
