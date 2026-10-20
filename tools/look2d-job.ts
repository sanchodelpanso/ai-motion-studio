// Drawing a storyboard in a look, in 2D, in the API process so it carries on when the page closes. It is how the
// look library draws its showcase (a style written in the look, then each scene revised in it keeping its
// blocking), but on this video's own scenes, from its mock. A try draws a few scenes in a look, to compare looks
// by; the look the video is produced in is drawn scene by scene or whole, and its scenes connected so the cuts
// read as one video. Every piece is run in the sandbox and sent back with what failed until it runs, and every
// scene is saved as soon as it is drawn. Producing does all of it in one run: the direction, the style, every scene
// not drawn yet, then the cuts that carry something over. Staged anew (the default), a look is drawn from its
// direction (src/storyboard/direction.ts), written from the explanation: the sketch mock is for review only and
// none of it is sent. Only the mock's layout staging ('keep') sends its plan and frames, or, for a look drawn from the
// board's stills (fromStills), each scene's stills.
import { readFileSync } from 'node:fs';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { EngineSpec, Look2DDone, Look2DJob, Look2DPart, Look2DPaused, Look2DRequest, ShotEngine } from '../src/storyboard/api.ts';
import { ANIMATIC_SYSTEM, chosenTransition, connectPrompt, convergeChange, extractCode, repairCodePrompt, restylePrompt, scenePrompt, styleAdditionPrompt, stylePrompt, transitionOf, type SceneExample } from '../src/storyboard/animatic.ts';
import { callLines, callsHelper, depictionOf, depictsLine, helperOf, owedHelpers, spliceHelper, styleForScene, topFunctions } from '../src/storyboard/look-helpers.ts';
import { setupPrompt, splitSetupReply } from '../src/storyboard/setup.ts';
import { DIRECTOR_SYSTEM, directionRepairPrompt, directorPrompt, readDirection, thingsIn, vocabularyLines, type Direction } from '../src/storyboard/direction.ts';
import { addSpend, mergeSpend, type Spend } from '../src/agents/spend.ts';
import { extractJson } from '../src/storyboard/generate.ts';
import { keepObjects } from '../src/storyboard/canvas-objects.ts';
import { contentHash, contentParts } from '../src/storyboard/mock-plan.ts';
import { compositionErrors, composeLook, type Composition } from '../src/storyboard/look-compose.ts';
import { changedSinceDrawn } from '../src/storyboard/staleness.ts';
import { beatsOf, durationOf, earlierDrawings, noteWork, openNotes, pad2, sceneLookOf, scenesPointedTo, type Entity, type Look2D, type Look2DScene, type StoryboardDoc } from '../src/storyboard/types.ts';
import { clashText, clashingRun, withCutsBefore, type Look2DClaim } from '../src/storyboard/look-claims.ts';
import type { LookApplication } from '../src/looks/library.ts';
import type { ChatClient, ChatMessage } from '../src/agents/ollama.ts';
import { OllamaClient } from '../src/agents/ollama.ts';
import type { ClaudeEffort } from '../src/agents/claude.ts';
import type { CodexEffort } from '../src/agents/codex.ts';
import { checkAnimaticCode, probeTimes, type CodeCheck } from './animatic-check.ts';
import { hold } from './busy.ts';
import { NodeClaudeClient } from './claude-cli.ts';
import { NodeCodexClient } from './codex-cli.ts';
import { NodeGeminiClient } from './gemini-cli.ts';
import { explainFailure, isLimit, limitResets } from './limits.ts';
import { readLibraryLook, versionOf } from './look-library-store.ts';
import { readRef } from './image-store.ts';
import { DATA_ROOT } from './scene-store.ts';
import { readStoryboard, updateStoryboard } from './storyboard-store.ts';
import { webglBusy } from './webgl-job.ts';
import { renamed } from './sg/format.ts';
import { copyGraphLook, drawGraphObjects, drawGraphScene, graphSystem } from './sg/produce.ts';
import type { SceneDoc } from '../src/sg/types.ts';
import { slidePictureKey, slidePictures } from './slide-pictures.ts';
import { lookThings } from '../src/storyboard/look-things.ts';

/** Subject pictures sent with a direction, a style or a video's objects, beside the look's own; fewer for a try. */
const MAX_SUBJECT_PICTURES = 12, TRY_SUBJECT_PICTURES = 3;
/** A try is for judging a look: an effort above this is brought down to it. */
const TRY_EFFORT = 'medium', ABOVE_TRY_EFFORT = ['high', 'xhigh', 'max'];
/** A call that failed on the connection or a busy provider is sent again after each of these waits, then given up on. */
const RETRY_WAITS = [15_000, 45_000, 90_000];
const TRANSIENT = /ENOTFOUND|EAI_AGAIN|ECONNRESET|ECONNREFUSED|ETIMEDOUT|EPIPE|socket hang up|fetch failed|Can't reach the API|network|overloaded|\b(500|502|503|504|529)\b/i;
/** An error worth sending the call again for: the connection or the provider, never a usage limit. */
export const transient = (message: string) => !isLimit(message) && TRANSIENT.test(message);
const waitFor = (ms: number, signal: AbortSignal) => new Promise<void>((resolve, reject) => {
  const t = setTimeout(resolve, ms);
  signal.addEventListener('abort', () => { clearTimeout(t); reject(Object.assign(new Error('Stopped.'), { name: 'AbortError' })); }, { once: true });
});
import { deleteRenders } from './webgl-store.ts';

/** Replies sent back with what failed before a piece is given up on. */
const REPAIRS = 2;
/** Look references a scene sees; the style sees them all. */
const SCENE_REFS = 2;
/** A scene's stills sent when a look draws from them (Look2D.fromStills): at most this many. */
const SCENE_STILLS = 3;
const STILLS_DIR = path.join(DATA_ROOT, 'renders', 'stills');
const AT_ONCE: Record<ShotEngine, number> = { claude: 3, codex: 3, gemini: 3, ollama: 1 };

/** Lines of a run's log kept. */
const LOG_LINES = 60;
/** Thrown at a checkpoint (between phases, between scenes) once a pause was asked for: the run ends there, kept to carry on. */
const PAUSE = Symbol('paused');

/** `cost` is this run's own; `before` what the runs it carries on from spent. */
/** `spent` likewise: this run's tokens; `usage` (what the page sees) has the earlier runs' with them. */
interface Live extends Look2DJob { controller: AbortController; cost: number; before: number; limit?: string; spent?: Spend; spentBefore?: Spend }

/**
 * The runs going, by their id. Tries, and drawing more scenes in a look, run side by side on a storyboard (another
 * started while one goes, on the engine chosen then), each on a look of its own; producing, fixing and connecting have
 * the storyboard to themselves. Only a run started alone keeps a record to carry it on:
 * the record is the storyboard's, one at a time.
 */
const jobs = new Map<string, Live>();
const onBoard = (board: string) => [...jobs.values()].filter(j => j.board === board).sort((a, b) => a.started - b.started);
const lasts = new Map<string, Look2DDone>();

const publicJob = ({ controller: _, before, limit: __, spent, spentBefore, ...j }: Live): Look2DJob => ({
  ...j, drawing: [...j.drawing], done: [...j.done], failed: [...j.failed], plan: [...j.plan], log: [...j.log],
  live: Object.fromEntries(Object.entries(j.live).map(([k, v]) => [k, { ...v }])), ...(before + j.cost > 0 ? { cost: before + j.cost } : { cost: undefined }), usage: mergeSpend(spentBefore, spent),
});

// A run's record, on disk while it goes and after it ends with work left: what it was asked (its request, in a file
// of its own: the mock's frames can be megabytes) and how far it got. A paused or stopped run is carried on from it,
// and so is one cut off when the API process was killed: its record still says it is running, and nothing runs it.
const RUNS_DIR = path.join(DATA_ROOT, 'renders', 'look2d-runs');
type RunRequest = Omit<Look2DJobInput, 'doc' | 'client' | 'resume'>;
interface RunRecord extends Look2DPaused { status: 'running' | 'ended'; pid: number }
const records = new Map<string, RunRecord | null>(), writes = new Map<string, Promise<unknown>>();
const runFile = (board: string, part: 'state' | 'request') => path.join(RUNS_DIR, `${encodeURIComponent(board)}.${part}.json`);
const readJson = <T,>(file: string): T | null => { try { return JSON.parse(readFileSync(file, 'utf8')) as T; } catch { return null; } };
const recordOf = (board: string) => {
  if (!records.has(board)) records.set(board, readJson<RunRecord>(runFile(board, 'state')));
  return records.get(board) ?? null;
};
/** One write at a time for a board, in order, and none of them fails the run. */
const queued = (board: string, work: () => Promise<unknown>) => {
  const next = (writes.get(board) ?? Promise.resolve()).then(work).catch(e => console.warn(`The 2D look run on "${board}" could not be saved: ${(e as Error).message}`));
  writes.set(board, next);
  return next;
};
const writeWhole = async (file: string, value: unknown) => {
  await mkdir(RUNS_DIR, { recursive: true });
  await writeFile(`${file}.${process.pid}.tmp`, JSON.stringify(value));
  await rename(`${file}.${process.pid}.tmp`, file);
};
const keepRecord = (r: RunRecord) => { records.set(r.board, r); return queued(r.board, () => writeWhole(runFile(r.board, 'state'), r)); };
const dropRecord = (board: string) => {
  records.set(board, null);
  return queued(board, () => Promise.all((['state', 'request'] as const).map(part => rm(runFile(board, part), { force: true }))));
};
/** The run on `board` that ended with work left, as the page shows it; none while one is going. */
function pausedOf(board: string): Look2DPaused | null {
  const r = recordOf(board);
  if (!r || onBoard(board).length) return null;
  const { status, pid: _, ...rest } = r;
  return status === 'running' ? { ...rest, why: 'interrupted', reason: 'The API process stopped while it ran (it was killed or crashed). What it had saved is kept.' } : rest;
}
const fail = (status: number, message: string) => Object.assign(new Error(message), { status });
/** A quick try's examples from the look's showcase: at most this many, each at most this long (as the look library's). */
const QUICK_EXAMPLES = 2;
const QUICK_EXAMPLE_MAX = 9000;
const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const picture = (dataUrl: string) => dataUrl.replace(/^data:image\/\w+;base64,/, '');

function clientFor(engine: ShotEngine, effort?: string): ChatClient {
  if (engine === 'claude') return new NodeClaudeClient((effort ?? 'medium') as ClaudeEffort, false);
  // Code comes back in a fenced block, not as JSON.
  if (engine === 'codex') return new NodeCodexClient((effort ?? 'medium') as CodexEffort, false);
  if (engine === 'gemini') return new NodeGeminiClient(false);
  return new OllamaClient(process.env.OLLAMA_URL ?? 'http://127.0.0.1:11434');
}

/** The storyboard as the prompts read it in the look: its words, pictures and parts in place of its own. */
const inLook = (doc: StoryboardDoc, l: Pick<Look2D, 'notes' | 'refs' | 'spec'>): StoryboardDoc => ({ ...doc, look: { notes: l.notes, refs: l.refs, ...(l.spec && { spec: l.spec }) } });

export interface Look2DJobInput extends Look2DRequest {
  doc: StoryboardDoc;
  client?: ChatClient;
  /** Carrying on a run that ended with work left: what it was, and how far it got. */
  resume?: Pick<Look2DPaused, 'kind' | 'done' | 'log' | 'cost' | 'usage'>;
}

/** A scene's brief from its canvas prompt: what it shows and how it is directed, without the canvas parts. */
function graphBrief(prompt: string): string {
  const canvasOnly = /^## (The video's style|The style's helpers|Write it|Look references|The mock\b)/;
  return prompt.split(/\n\n(?=## )/).filter(part => !canvasOnly.test(part)).join('\n\n');
}

export async function startLook2DJob(input: Look2DJobInput): Promise<Look2DJob> {
  const { doc } = input;
  // A try carried on is still a try, though its look is on the storyboard by now.
  const kind: Look2DJob['kind'] = input.resume?.kind ?? (input.restyle ? 'restyle' : input.produce ? 'produce' : input.notes?.length ? 'fix' : input.connect ? 'connect' : input.look ? 'draw' : 'try');
  // Runs go side by side on other scenes or other looks: what this one holds is checked once its work is known.
  // One carried on reads the storyboard's one record of a run, so it goes alone.
  const others = onBoard(doc.id);
  if (input.resume && others.length) throw fail(409, 'A look is already being drawn for this storyboard. Wait for it or stop it.');
  // The scenes asked for, at least, in a look being drawn: told before the look is looked up (a try's is not saved yet).
  const wanted: Look2DClaim | undefined = input.look ? { look: input.look, whole: !!(input.produce || input.restyle), scenes: input.scenes } : undefined;
  const early = wanted && clashingRun(others, wanted);
  if (early) throw fail(409, clashText(doc, early, wanted!));
  // The same try twice at once is one too many: the same library version, on the same engine and model.
  const lib = input.source?.library, same = lib && others.find(j => j.kind === 'try' && j.library?.look === lib.look && j.library.version === lib.version && j.engine === input.engine && j.model === input.model);
  if (same) throw fail(409, `“${same.name}” is being tried with ${input.engine} ${input.model} already.`);
  let ids = doc.scenes.filter(s => input.scenes.includes(s.id)).map(s => s.id);
  if (!ids.length && kind !== 'produce' && kind !== 'fix' && kind !== 'restyle' && !input.resume) throw fail(400, 'Pick the scenes to draw.');

  // The look it draws in: one drawn already, or a new try in a library look or the storyboard's art direction.
  let look: Look2D, reference: string | undefined, toStills = false;
  /** A quick try's finished examples from the look's showcase, for a local model (as the look library gives them). */
  let quickExamples: SceneExample[] = [];
  if (input.look) {
    const found = doc.looks2d?.find(l => l.id === input.look);
    if (!found) throw fail(404, 'That look is gone from this storyboard. Reload the page.');
    look = found;
    // Switched to drawing from the stills: its style and helpers are kept, its director's staging is no longer read.
    if (input.fromStills && !look.fromStills) {
      if (look.graph) throw fail(400, 'Drawing from the stills is canvas code only.');
      if (!Object.keys(doc.stills?.scenes ?? {}).length) throw fail(400, 'This storyboard has no stills to draw from yet.');
      look = { ...look, staging: 'keep', fromStills: true };
      toStills = true;
    }
    // A library look with no style yet (its setup did not finish) gets one written on the library's own style.
    if (look.library && !look.style && !look.graph) reference = await readLibraryLook(look.library.look).then(lib => versionOf(lib, look.library!.version).sketch?.style, () => undefined);
  } else if (input.source?.library) {
    const lib = await readLibraryLook(input.source.library.look), v = versionOf(lib, input.source.library.version);
    // Drawn as scene graphs: the board takes its own copy of the look's graph version, kept as it is now.
    const graph = input.graph ? await copyGraphLook(lib.id, v.id) : undefined;
    look = { id: newId(), name: lib.name, library: { look: lib.id, version: v.id }, notes: v.notes, refs: [...v.refs], ...(v.spec && { spec: v.spec }), ...(graph && { graph }), staging: input.staging ?? 'free', style: '', scenes: {}, at: Date.now(), engine: input.engine, model: input.model };
    reference = v.sketch?.style;
    // From the stills: the look's own style as it is, its scenes in the stills' layout, with no visual direction.
    if (input.fromStills) {
      if (graph) throw fail(400, 'Drawing from the stills is canvas code only: switch to Canvas.');
      if (!reference) throw fail(400, `“${lib.name}” ${v.id} is not drawn in 2D yet: drawing from the stills draws on its showcase style. Draw its showcase first.`);
      if (!Object.keys(doc.stills?.scenes ?? {}).length) throw fail(400, 'This storyboard has no stills to draw from yet.');
      look = { ...look, staging: 'keep', fromStills: true, style: reference };
    }
    // Quick: the look's showcase style as it is, and its scenes drawn on it as the library draws an example.
    if (input.quick && !graph) {
      if (!reference) throw fail(400, `“${lib.name}” ${v.id} is not drawn in 2D yet: a quick try draws on its showcase style. Draw its showcase first, or try it in full.`);
      look = { ...look, style: reference };
      quickExamples = Object.entries(v.sketch!.scenes).filter(([, code]) => code.length <= QUICK_EXAMPLE_MAX).sort(([, a], [, b]) => b.length - a.length).slice(0, QUICK_EXAMPLES)
        .map(([id, code]) => { const a = v.applications.find(x => x.id === id); return { title: a?.title ?? id, ...(a && { note: `${a.perspective} · ${a.domain}` }), code }; });
    }
  } else {
    const own = doc.look;
    if (!own?.notes.trim() && !own?.refs.length && !own?.spec) throw fail(400, 'Write an art direction or add look references first, or pick a look from the library.');
    look = { id: newId(), name: 'Art direction', notes: own.notes, refs: [...own.refs], ...(own.spec && { spec: own.spec }), staging: input.staging ?? 'free', style: '', scenes: {}, at: Date.now(), engine: input.engine, model: input.model };
  }
  // Drawing in a look whose style was never written (its setup was cut off) writes it first, as producing does.
  if ((kind === 'connect' || kind === 'fix' || kind === 'restyle') && !look.style && !look.graph) throw fail(409, 'This look has no style yet: draw a scene in it first.');
  if (kind === 'connect' && look.graph) throw fail(400, 'Connecting cuts is not there yet for a scene graph look: each scene opens on its own transition.');
  // A look of the video (the one it is produced in, or one a scene has of its own) draws only its own scenes, and a
  // cut from a scene in another look reads that scene as that look draws it.
  const inVideo = look.id === doc.look2d || Object.values(doc.sceneLooks ?? {}).includes(look.id);
  const owns = (id: string) => !inVideo || sceneLookOf(doc, id)?.id === look.id;
  /** The look the scene before scene `i` plays in, when that is another look than this one. */
  const otherBefore = (i: number) => { const p = i > 0 ? (inVideo ? sceneLookOf(doc, doc.scenes[i - 1].id) : look) : undefined; return p && p.id !== look.id ? p : undefined; };
  // Staged anew: its scenes are directed again before they are drawn. Carried on, the staging is written already.
  if (input.restage && kind !== 'draw') throw fail(400, 'Scenes are staged anew in a look drawn already, on their own.');
  if (input.restage && (look.staging === 'keep' || !look.direction)) throw fail(400, 'This look keeps the mock\'s layout: it has no staging to write again.');
  const restaging = !!input.restage && !input.resume;
  // Fixing notes touches only what they are about: per scene, the notes to revise it for, and the notes on its cut in.
  const fixing = kind === 'fix' ? openNotes(doc).filter(n => input.notes!.includes(n.id)).map(n => ({ note: n, ...noteWork(doc, n) })) : [];
  const reviseFor: Record<string, string[]> = {}, cutFor: Record<string, string[]> = {};
  const noteImages: Record<string, string[]> = {};
  /** Per scene revised, the other scenes its notes point to ("as in SC 03", "the scene before"): their code goes with it. */
  const pointedFor: Record<string, string[]> = {};
  for (const { note, revise, cuts } of fixing) {
    for (const r of revise) {
      const at = doc.scenes.findIndex(s => s.id === r.scene);
      for (const i of scenesPointedTo(doc, at, note.text)) if (!(pointedFor[r.scene] ??= []).includes(doc.scenes[i].id)) pointedFor[r.scene].push(doc.scenes[i].id);
      (reviseFor[r.scene] ??= []).push(`- Note ${note.n}, ${r.from.toFixed(1)}–${r.to.toFixed(1)} s into this scene: ${note.text}${note.image ? ' (attached reference image provided)' : ''}`);
      if (note.image) (noteImages[r.scene] ??= []).push(note.image);
    }
    for (const c of cuts) {
      (cutFor[c] ??= []).push(`- Note ${note.n}: ${note.text}${note.image ? ' (attached reference image provided)' : ''}`);
      if (note.image) (noteImages[c] ??= []).push(note.image);
    }
  }
  if (kind === 'fix') {
    if (!fixing.length) throw fail(400, 'Those notes are addressed already, or gone.');
    ids = doc.scenes.filter(s => reviseFor[s.id] || cutFor[s.id]).map(s => s.id);
    const undrawn = doc.scenes.flatMap((s, i) => (reviseFor[s.id] && !look.scenes[s.id]) || (cutFor[s.id] && (!look.scenes[s.id] || !look.scenes[doc.scenes[i - 1]?.id])) ? [`SC ${pad2(i + 1)}`] : []);
    if (undrawn.length) throw fail(400, `Draw ${undrawn.join(', ')} in this look first (or the scene before a cut): a note fixes a drawing.`);
  }
  // Changing a thing in the look rewrites its helper in the style; the scenes asked for are brought onto it after.
  let restyle: { entity: Entity; helper: string } | undefined;
  if (kind === 'restyle') {
    const r = input.restyle!, entity = doc.entities?.find(e => e.id === r.thing);
    if (!entity) throw fail(400, 'That thing is not one of this video\'s.');
    if (look.graph) throw fail(400, 'Changing a thing in the look is not there yet for a scene graph look.');
    const helper = helperOf(look.style, entity);
    if (!helper) throw fail(400, `The look's style has no helper that draws ${entity.name}, so there is no one place to change it.`);
    if (r.from && !look.scenes[r.from]) throw fail(400, 'The scene to take it from is not drawn in this look.');
    ids = ids.filter(id => look.scenes[id]);
    restyle = { entity, helper };
  }
  // Producing draws every scene not drawn in the look yet, or changed since; then it connects the cuts.
  // Switched to the stills, every scene is drawn again from them.
  if (kind === 'produce') ids = doc.scenes.filter(s => owns(s.id) && (toStills || !look.scenes[s.id] || changedSinceDrawn(s, look.scenes[s.id].hash, look.scenes[s.id].code))).map(s => s.id);
  if (kind === 'connect') {
    // The first scene has no cut into it: asked with the others, it is left out.
    ids = ids.filter(id => doc.scenes.findIndex(s => s.id === id) > 0);
    if (!ids.length) throw fail(400, 'The first scene has no cut into it: name the scenes after a cut.');
    const missing = ids.filter(id => { const i = doc.scenes.findIndex(s => s.id === id); return i < 1 || !look.scenes[id] || !(otherBefore(i) ?? look).scenes[doc.scenes[i - 1].id]; });
    if (missing.length) throw fail(400, `To connect a scene, it and the scene before it must be drawn in this look first (${missing.join(', ')}).`);
  }

  const staging = look.staging ?? 'keep';
  // Quick: a new try of a library look, or a redraw in a look, drawn straight on its style from the plan, with no
  // visual direction and no helpers written first.
  const quick = (kind === 'try' || kind === 'draw') && !!input.quick && !look.graph && !!look.style;
  // What this run has to do, in order: the page shows it as steps. A try carried on keeps the style it wrote.
  // A new try of a library look in canvas code sets up in one call: its scenes' direction, with the helpers for their
  // things written on top of the look's own style.
  const setup = kind === 'try' && staging === 'free' && !look.graph && !look.direction && !look.style && !!reference;
  // Directed only where it draws: a try directs its scenes (and their things), a later run the scenes it adds.
  const undirected = restaging ? ids : staging === 'free' && kind !== 'connect' && kind !== 'restyle' && !setup && !quick ? ids.filter(id => !look.direction?.scenes[id]) : [];
  const needsDirection = undirected.length > 0;
  // Staged anew, only the scenes asked for are drawn now; the others wait with their new staging.
  if (restaging && input.restage!.draw) ids = ids.filter(id => input.restage!.draw!.includes(id));
  // A style written for some things only gets helpers for the rest when scenes that show them are drawn.
  // A thing the style has no helper for: one it did not make, and with no "// Depicts:" line (a style made elsewhere says so for its own).
  const unmade = (style: string, t: string) => !look.made?.includes(t) && !depictsLine(style, doc.entities?.find(e => e.id === t)?.name ?? t);
  const extendStyle = !quick && !look.graph && !!look.style && (kind === 'draw' || kind === 'produce') && thingsIn(doc, ids, look.direction).some(t => unmade(look.style, t));
  const needsStyle = !setup && !quick && !look.graph && !(look.fromStills && look.style) && ((kind === 'try' && !(input.resume && look.style)) || ((kind === 'produce' || kind === 'draw') && !look.style) || extendStyle);
  const needsObjects = !!look.graph && (kind === 'try' || kind === 'produce') && !Object.keys(look.graph.objects).length && (needsDirection || !!look.direction);
  const plan: Look2DJob['phase'][] = [
    ...(setup ? ['setup' as const] : []), ...(needsDirection ? ['direction' as const] : []), ...(needsStyle || kind === 'restyle' ? ['style' as const] : []), ...(needsObjects ? ['objects' as const] : []),
    ...(kind !== 'connect' && !(kind === 'restyle' && !ids.length) ? ['scenes' as const] : []),
    ...(kind === 'connect' || (kind === 'draw' && input.thenConnect && !look.graph) || (kind === 'fix' && !look.graph && Object.keys(cutFor).length) || ((kind === 'produce' || restaging) && !look.graph && staging === 'free') ? ['connect' as const] : []),
  ];
  // What it holds (src/storyboard/look-claims.ts): the scenes it draws, and the scene before each cut it connects; the
  // whole look when it writes the look's direction, style or objects, or produces the video. Checked against the runs
  // going now, with no wait between this and joining them.
  const claim: Look2DClaim = {
    look: look.id, whole: kind === 'produce' || kind === 'restyle' || plan.some(p => p !== 'scenes' && p !== 'connect'),
    scenes: plan.includes('connect') ? withCutsBefore(doc, ids, kind === 'fix' ? ids.filter(id => cutFor[id]) : ids) : [...ids],
  };
  const clashing = clashingRun(onBoard(doc.id), claim);
  if (clashing) throw fail(409, clashText(doc, clashing, claim));
  // Carried on, it shows the scenes drawn before it stopped as done, and draws the rest.
  const before = input.resume ? doc.scenes.filter(s => input.resume!.done.includes(s.id) && !ids.includes(s.id) && look.scenes[s.id]).map(s => s.id) : [];
  const current: Live = {
    id: newId(), board: doc.id, look: look.id, name: look.name, ...(look.library && { library: look.library }), kind, engine: input.engine, model: input.model, started: Date.now(),
    phase: plan[0], scenes: doc.scenes.filter(s => before.includes(s.id) || ids.includes(s.id)).map(s => s.id), drawing: [], done: before, failed: [], repairs: 0,
    plan, live: {}, log: [...(input.resume?.log ?? [])], resumable: !others.length && (kind === 'try' || kind === 'produce' || kind === 'draw'), claim,
    controller: new AbortController(), cost: 0, before: input.resume?.cost ?? 0, ...(input.resume?.usage && { spentBefore: input.resume.usage }),
    ...(kind === 'try' && input.next?.length && { queued: input.next.length }),
  };
  jobs.set(current.id, current);
  if (!others.length) lasts.delete(doc.id);
  // A try runs at most at medium effort: it is for judging the look, and high effort thinks for far longer.
  const capped = kind === 'try' && (input.engine === 'claude' || input.engine === 'codex') && ABOVE_TRY_EFFORT.includes(input.effort ?? '');
  const client = input.client ?? clientFor(input.engine, capped ? TRY_EFFORT : input.effort);
  // Each part of the run on its own model, where the request gives one: the direction on the most careful, say, and
  // the many scenes on a faster one. A part given none runs on the run's engine and model.
  const specOf = (part: Look2DPart): EngineSpec => input.models?.[part] ?? { engine: input.engine, model: input.model, ...(input.effort && { effort: capped ? TRY_EFFORT : input.effort }) };
  const partClients = new Map<string, ChatClient>();
  const clientOf = (part: Look2DPart): ChatClient => {
    if (input.client || !input.models?.[part]) return client;
    const s = specOf(part), key = `${s.engine}/${s.effort ?? ''}`;
    if (!partClients.has(key)) partClients.set(key, clientFor(s.engine, s.effort));
    return partClients.get(key)!;
  };
  /** The part a call belongs to, by its key: the direction, the style or objects, or a scene (the cuts while connecting). */
  const partOf = (key: string): Look2DPart => key === 'direction' ? 'direction' : key === 'style' || key === 'setup' || key === 'objects' ? 'style' : current.phase === 'connect' ? 'connect' : 'scenes';
  const direction = input.direction?.trim() ?? '';
  const lookDoc = inLook(doc, look);
  const scn = (id: string) => `SC ${pad2(doc.scenes.findIndex(s => s.id === id) + 1)}`;

  /** The run's record as it is now; while it goes it says so, which is how a run cut off is told from one that ended. */
  const record = (status: RunRecord['status'], why: Look2DPaused['why'] = 'interrupted', reason?: string): RunRecord => ({
    id: current.id, board: doc.id, look: look.id, name: look.name, kind, engine: input.engine, model: input.model, started: current.started, at: Date.now(), why,
    ...(reason && { reason }), phase: current.phase, plan, scenes: [...current.scenes], done: [...current.done], failed: [...current.failed], log: [...current.log],
    ...(current.before + current.cost > 0 && { cost: current.before + current.cost }), ...(mergeSpend(current.spentBefore, current.spent) && { usage: mergeSpend(current.spentBefore, current.spent) }), status, pid: process.pid,
  });
  const persist = () => { if (current.resumable && jobs.get(current.id) === current) void keepRecord(record('running')); };
  /** A line in the run's log: what the page shows under its progress. */
  const say = (text: string, tone?: 'ok' | 'warn' | 'error') => {
    current.log.push({ at: Date.now(), text, ...(tone && { tone }) });
    if (current.log.length > LOG_LINES) current.log.splice(0, current.log.length - LOG_LINES);
    persist();
  };
  const enter = (phase: Look2DJob['phase']) => { current.phase = phase; persist(); };
  /** Between two pieces of work: a pause asked for takes effect here, with everything before it saved. */
  const checkpoint = () => { if (current.pausing) throw PAUSE; };
  /** The client for one piece (a scene, or a phase's one call), so the page sees what its call is doing. */
  // A call cut off by the connection (or a busy provider) is sent again after a wait, a few times, before it fails.
  const watched = (key: string): ChatClient => ({
    chat: async req => {
      for (let again = 0; ; again++) {
        const attempt = (current.live[key]?.attempt ?? 0) + 1;
        const set = (state: 'thinking' | 'writing', chars: number) => {
          const was = current.live[key];
          current.live[key] = was?.state === state ? { ...was, chars: was.chars + chars } : { state, chars, attempt, since: Date.now() };
        };
        current.live[key] = { state: 'waiting', chars: 0, attempt, since: Date.now() };
        try {
          const part = partOf(key), reply = await clientOf(part).chat({ ...req, model: specOf(part).model,
            onStatus: status => { set(status, 0); req.onStatus?.(status); },
            onThinking: (delta, text) => { set('thinking', delta.length); req.onThinking?.(delta, text); },
            onToken: (delta, text) => { set('writing', delta.length); req.onToken?.(delta, text); },
          });
          current.spent = addSpend(current.spent, reply);
          return reply;
        } catch (e) {
          const message = (e as Error).message;
          if (current.controller.signal.aborted || !transient(message) || again >= RETRY_WAITS.length) throw e;
          const what = doc.scenes.some(s => s.id === key) ? scn(key) : `The ${key}`;
          say(`${what}: ${explainFailure(message).slice(0, 120)} · sent again in ${RETRY_WAITS[again] / 1000} s (${again + 1} of ${RETRY_WAITS.length}).`, 'warn');
          await waitFor(RETRY_WAITS[again], current.controller.signal);
        }
      }
    },
  });
  if (current.resumable) {
    const { doc: _, client: __, resume: ___, ...request } = input;
    void queued(doc.id, () => writeWhole(runFile(doc.id, 'request'), request satisfies RunRequest));
  } else if (!others.length) void dropRecord(doc.id);
  say(input.resume ? `Carried on with ${input.engine === 'claude' ? 'Claude' : input.engine} ${input.model}: ${ids.length || 'no'} scene${ids.length === 1 ? '' : 's'} left to draw.`
    : `Started with ${input.engine === 'claude' ? 'Claude' : input.engine} ${input.model}: ${plan.map(p => PHASE_NAME[p]).join(', then ')}.`);
  if (capped) say(`Effort ${input.effort} is brought down to ${TRY_EFFORT} for a try: it is for judging the look. Producing uses the effort chosen.`);
  if (input.models && Object.keys(input.models).length) say(`Models: ${(Object.entries(input.models) as [Look2DPart, EngineSpec][]).map(([part, m]) => `${PHASE_NAME[part === 'scenes' ? 'scenes' : part]} on ${m.engine} ${m.model}${m.effort ? ` (${m.effort})` : ''}`).join(', ')}.`);

  /**
   * The run's end. With work left (`kept`: why it stopped) its record stays, to carry it on; a pause is not an
   * ending to report, so it leaves no last run.
   */
  const finish = (done: Pick<Look2DDone, 'ok' | 'error'>, kept?: { why: Look2DPaused['why']; reason?: string }) => {
    const held = kept && current.resumable ? kept : undefined;
    if (held?.why === 'paused' || held?.why === 'limit' || held?.why === 'stopped') lasts.delete(doc.id);
    else lasts.set(doc.id, { id: current.id, board: doc.id, look: look.id, kind, finished: Date.now(), seconds: (Date.now() - current.started) / 1000, drawn: current.done.length, failed: [...current.failed], ...(current.cost && { cost: current.cost }), ...(current.spent && { usage: current.spent }), ...done });
    current.live = {};
    // The record is the run's that started alone: a try beside it never touches it.
    if (held) void keepRecord(record('ended', held.why, held.reason)); else if (current.resumable || onBoard(doc.id).length === 1) void dropRecord(doc.id);
    jobs.delete(current.id);
    // The next look queued is tried on the storyboard as it is now, unless this one was stopped or paused.
    const [then, ...rest] = kind === 'try' && !current.controller.signal.aborted && !held ? input.next ?? [] : [];
    if (then) readStoryboard(doc.id).then(fresh => { const { resume: _, look: __, ...first } = input; return startLook2DJob({ ...first, doc: fresh, source: { library: then }, next: rest }); })
      .catch(e => console.warn(`Trying the next look on "${doc.id}" did not start: ${(e as Error).message}`));
  };
  /** Change this look on the storyboard as it is now; a try is added the first time, and every try is kept until the creator deletes it. */
  const save = (change: (l: Look2D) => Look2D) => updateStoryboard(doc.id, board => {
    if (!board) throw new Error(`The storyboard "${doc.id}" is gone.`);
    const all = board.looks2d ?? [], was = all.find(l => l.id === look.id);
    if (!was && kind !== 'try' && !(kind === 'produce' && !input.look)) throw new Error('This look was deleted while it was being drawn.');
    const next = change(was ?? look), rest = all.filter(l => l.id !== look.id);
    // A try made for a scene (or its chapter) becomes the look of the scenes it draws from its first save, whether or
    // not the video has a look yet.
    const forScenes = !was && kind === 'try' && input.forScene && board.look2d !== look.id ? input.scenes.filter(id => board.scenes.some(s => s.id === id)) : [];
    // Producing makes it the look the video is produced in from its first save.
    return { ...board, looks2d: [next, ...rest], ...(kind === 'produce' && { look2d: look.id }), ...(forScenes.length && { sceneLooks: { ...board.sceneLooks, ...Object.fromEntries(forScenes.map(id => [id, look.id])) } }) };
  });

  // A try is for judging the look: code that runs is kept with its warnings (logged), and only errors are sent back.
  // The warnings are worth a repair once the video is produced in it, not on a few scenes to compare looks by; the
  // same for scenes drawn again in a try.
  const rough = kind === 'try' || (kind === 'draw' && doc.look2d !== look.id);
  /** Ask for code until it runs: errors are always sent back, warnings while there are repairs left (none in a try). */
  const write = async (messages: ChatMessage[], check: (code: string) => CodeCheck, numPredict: number, key: string, label: string) => {
    for (let attempt = 0; ; attempt++) {
      const reply = await watched(key).chat({ model: input.model, messages, signal: current.controller.signal, temperature: 0.6, numCtx: 32_768, numPredict });
      current.cost += reply.cost ?? 0;
      const code = extractCode(reply.content);
      const { errors, warnings } = code ? check(code) : { errors: ['The reply has no code in it.'], warnings: [] };
      if (!errors.length && (!warnings.length || attempt >= REPAIRS || rough)) {
        if (warnings.length) say(`${label}: kept with ${warnings.length} warning${warnings.length === 1 ? '' : 's'}${rough && attempt < REPAIRS ? ' (a try repairs errors only)' : ''} · ${warnings[0].slice(0, 140)}`, 'warn');
        return code;
      }
      if (attempt >= REPAIRS) throw new Error(errors.slice(0, 2).join(' '));
      current.repairs++;
      say(`${label}: sent back to fix (${attempt + 1} of ${REPAIRS}) · ${[...errors, ...warnings][0].slice(0, 160)}`, 'warn');
      messages = [...messages, { role: 'assistant', content: reply.content }, { role: 'user', content: repairCodePrompt([...errors, ...warnings]) }];
    }
  };
  const checkScene = (style: string, code: string, index: number): CodeCheck => {
    const scene = doc.scenes[index], d = durationOf(scene);
    const checked = checkAnimaticCode(style, code, transitionOf(scene, staging === 'free' ? look.direction?.scenes[scene.id] : undefined), d, probeTimes(d, beatsOf(scene).map(([t]) => t)));
    // A thing the scene shows for sure is drawn by the style's helper for it, never by a drawing of the scene's own:
    // that is what lets the look change how it draws a thing in one place.
    // Drawn from the stills, a thing is drawn as its still shows it: a helper the director wrote may show it otherwise.
    const owed = look.graph || look.fromStills || look.freeScenes?.includes(scene.id) ? [] : owedHelpers(doc, look, style, scene.id).filter(o => !callsHelper(code, o.helper));
    return owed.length ? { ...checked, warnings: [...checked.warnings, ...owed.map(o => `This scene shows ${o.name} (carried over or in focus) but never calls ${o.helper}(). Wherever ${o.name} is on screen, draw it with the style's ${o.helper}(), never with a drawing of the scene's own (if it has left the frame by this scene's start, nothing is wrong).`)] } : checked;
  };
  /** A style on its own, and with the mock's scenes, which the scenes not drawn in the look yet run on. */
  const checkStyle = (code: string): CodeCheck => {
    const own = checkAnimaticCode(code, null, 'cut', 6, [0, 1.7, 5]);
    if (own.errors.length) return own;
    const broken = doc.scenes.flatMap((s, i) => {
      // A try is judged on its scenes: the other mocks are not its concern.
      if (kind === 'try' && !ids.includes(s.id)) return [];
      const mock = doc.animatic?.scenes[s.id];
      const { errors } = mock ? checkScene(code, mock, i) : { errors: [] };
      return errors.length ? [`Scene ${s.id}'s mock, which runs on this style until it is drawn in the look, fails with it: ${errors[0]}`] : [];
    });
    return { errors: broken.slice(0, 6), warnings: own.warnings };
  };

  /** The library look's showcase, as examples of how it depicts things: their titles, perspectives and briefs. */
  const examplesOf = async (): Promise<LookApplication[]> => {
    if (!look.library) return [];
    try { return versionOf(await readLibraryLook(look.library.look), look.library.version).applications; } catch { return []; }
  };
  /** The visual director's one call for the whole video, from the explanation and the look; sent back once if incomplete. */
  /**
   * The subject as its source shows it: the slides of the presentation the board was planned from, attached after
   * the look's pictures wherever a thing's depiction is decided or drawn. A local model is not sent them.
   */
  let subjectRead: Awaited<ReturnType<typeof slidePictures>> | undefined;
  const subjectPictures = async (after: number) => {
    subjectRead ??= input.engine === 'ollama' ? { images: [], slides: [] } : await slidePictures(doc.brief?.presentation, kind === 'try' ? TRY_SUBJECT_PICTURES : MAX_SUBJECT_PICTURES);
    return { images: subjectRead.images, about: subjectRead.images.length ? { count: subjectRead.images.length, key: slidePictureKey(subjectRead.slides, after + 1) } : undefined };
  };
  const directVideo = async (refs: string[]): Promise<Direction> => {
    const spent = current.cost;
    // Every scene still to direct, in one call: a try's, or (producing) all the rest at once.
    // Staged anew, its scenes leave the direction kept, so the director writes them again from the plan and the note.
    const fixed = look.direction && (restaging ? { ...look.direction, scenes: Object.fromEntries(Object.entries(look.direction.scenes).filter(([id]) => !undirected.includes(id))) } : look.direction);
    const before = restaging && input.restage!.revise && look.direction ? Object.fromEntries(undirected.flatMap(id => look.direction!.scenes[id] ? [[id, look.direction!.scenes[id]]] : [])) : undefined;
    const scope = { only: undirected, ...(fixed && { fixed }), things: thingsIn(doc, undirected, fixed), ...(input.restage?.note?.trim() && { note: input.restage.note }), ...(before && { before }) };
    const subject = await subjectPictures(refs.length);
    const prompt = directorPrompt(doc, { name: look.name, notes: look.notes, ...(look.spec && { spec: look.spec }), pictures: refs.length, examples: await examplesOf(), ...(subject.about && { subjects: subject.about }) }, scope);
    const images = [...refs, ...subject.images];
    let messages: ChatMessage[] = [{ role: 'system', content: DIRECTOR_SYSTEM }, { role: 'user', content: prompt, ...(images.length && { images }) }];
    for (let attempt = 0; ; attempt++) {
      const reply = await watched('direction').chat({ model: input.model, messages, signal: current.controller.signal, temperature: 0.6, numCtx: 32_768, numPredict: 16_000 });
      current.cost += reply.cost ?? 0;
      let raw: unknown = null;
      try { raw = extractJson(reply.content); } catch { /* sent back below */ }
      const read = raw ? readDirection(raw, doc, { engine: input.engine, model: input.model, at: Date.now() }, scope) : { errors: ['The reply is not one JSON object.'] };
      const total = (look.direction?.cost ?? 0) + current.cost - spent;
      if ('direction' in read && read.direction) return { ...read.direction, ...(total > 0 && { cost: total }) };
      if (attempt >= REPAIRS) throw new Error(`The direction could not be written: ${read.errors.slice(0, 2).join(' ')}`);
      current.repairs++;
      say(`The direction: sent back to fix (${attempt + 1} of ${REPAIRS}) · ${read.errors[0].slice(0, 160)}`, 'warn');
      messages = [...messages, { role: 'assistant', content: reply.content }, { role: 'user', content: directionRepairPrompt(read.errors) }];
    }
  };

  /** The thing a restyle drew anew in the style, once it is saved. */
  let restyled = '';
  const run = async () => {
    const system: ChatMessage = { role: 'system', content: ANIMATIC_SYSTEM };
    const refs = (await Promise.all(look.refs.map(readRef))).filter(r => r !== null).map(r => r.bytes.toString('base64'));
    if (toStills) {
      await save(l => ({ ...l, staging: 'keep', fromStills: true }));
      say(`${look.name} is drawn from the stills from now on: its style and helpers are kept, every scene is drawn again from its stills.`, 'ok');
    }
    if (setup && reference) {
      enter('setup');
      const things = thingsIn(doc, ids), scope = { only: ids, things };
      const subject = await subjectPictures(refs.length), images = [...refs, ...subject.images];
      const prompt = setupPrompt({ doc: lookDoc, look: { name: look.name, notes: look.notes, ...(look.spec && { spec: look.spec }), pictures: refs.length, examples: await examplesOf(), ...(subject.about && { subjects: subject.about }) }, scope, base: reference });
      let messages: ChatMessage[] = [{ role: 'system', content: ANIMATIC_SYSTEM }, { role: 'user', content: prompt, ...(images.length && { images }) }];
      let made: Direction | undefined, added: string | undefined;
      // What fails is sent back alone: a direction that does not read, or code that does not run, never both again.
      for (let attempt = 0; ; attempt++) {
        const reply = await watched('setup').chat({ model: input.model, messages, signal: current.controller.signal, temperature: 0.6, numCtx: 32_768, numPredict: 24_000 });
        current.cost += reply.cost ?? 0;
        const got = splitSetupReply(reply.content), asks: string[] = [];
        if (!made) {
          const read = got.json !== undefined ? readDirection(got.json, doc, { engine: input.engine, model: input.model, at: Date.now() }, scope) : { errors: ['The reply has no ```json block with the direction.'] };
          if ('direction' in read && read.direction) made = read.direction; else asks.push(directionRepairPrompt(read.errors).replace('as one JSON object, nothing else', 'in one ```json block'));
        }
        if (!added) {
          const check = got.code ? checkStyle(`${reference}\n\n${got.code}`) : { errors: ['The reply has no ```js block with what is added to the style.'], warnings: [] };
          if (!check.errors.length) added = got.code; else asks.push(repairCodePrompt(check.errors));
        }
        if (made && added) break;
        if (attempt >= REPAIRS) throw new Error(`The setup could not be written: ${asks.join(' ').slice(0, 300)}`);
        current.repairs++;
        say(`The setup: sent back to fix (${attempt + 1} of ${REPAIRS}) · ${made ? 'the code' : added ? 'the direction' : 'both'}`, 'warn');
        messages = [...messages, { role: 'assistant', content: reply.content }, { role: 'user', content: `${asks.join('\n\n')}\n\nReply with only ${asks.length > 1 ? 'the two blocks' : 'that block'} again.` }];
      }
      const names = things.map(t => doc.entities?.find(e => e.id === t)?.name ?? t);
      const style = `${reference}\n\n// ── Added for this video${names.length ? `: ${names.join(', ')}` : ''} ──\n${added}`;
      look = { ...look, direction: made, style, made: things };
      await save(l => ({ ...l, direction: made, style, made: things, at: Date.now(), engine: input.engine, model: input.model, failed: [] }));
      delete current.live.setup;
      say(`Set up in one call: how the look shows ${things.length} thing${things.length === 1 ? '' : 's'} and frames ${ids.map(scn).join(', ')}, with helpers for them on the look's own style.`, 'ok');
      checkpoint();
    }
    // Staged anew, a look is drawn from its direction, written first when it has none.
    if (needsDirection) {
      enter('direction');
      const extending = !!look.direction, made = await directVideo(refs);
      look = { ...look, direction: made };
      // A drawing staged anew keeps the staging it was drawn from until it is drawn again, to put back together.
      await save(l => ({ ...l, direction: made, ...(restaging && { scenes: Object.fromEntries(Object.entries(l.scenes).map(([id, sc]) =>
        [id, undirected.includes(id) && l.direction?.scenes[id] && !sc.shot ? { ...sc, shot: l.direction.scenes[id] } : sc])) }) }));
      delete current.live.direction;
      const left = doc.scenes.length - Object.keys(made.scenes).length, named = undirected.map(scn).join(', ');
      say(restaging ? `${named} ${undirected.length === 1 ? 'is' : 'are'} staged anew, keeping how the look shows each thing decided already.` : extending ? `The direction is extended to ${named}, keeping how the look shows each thing.`
        : `The direction is written: how the look shows ${made.vocabulary.length} thing${made.vocabulary.length === 1 ? '' : 's'}, and ${named}${left ? `; the other ${left} scene${left === 1 ? ' is' : 's are'} directed when drawn` : ''}.`, 'ok');
      checkpoint();
    }
    const shots = staging === 'free' ? look.direction?.scenes : undefined;
    let style = look.style;
    // A scene graph look has no style to write: its theme is the board's copy of the look's.
    const graphSystemPrompt = look.graph ? await graphSystem(look.graph) : '';
    let graphNow = look.graph;
    // A thing drawn anew in the look: its helper rewritten, kept only once the style runs and so does every drawn
    // scene that calls it. The style it replaces is kept, to put back.
    if (restyle) {
      enter('style');
      const r = input.restyle!, { entity, helper } = restyle, said = look.direction?.vocabulary.find(v => v.entity === entity.id);
      const users = doc.scenes.flatMap((s, i) => look.scenes[s.id] && callsHelper(look.scenes[s.id].code, helper) ? [i] : []);
      const calls = [...new Set(users.flatMap(i => callLines(look.scenes[doc.scenes[i].id].code, helper, 2)))].slice(0, 12);
      const source = r.from ? doc.scenes.findIndex(s => s.id === r.from) : -1;
      const image = r.image ? await readRef(r.image) : null, images = image ? [image.bytes.toString('base64')] : [];
      const line = depictsLine(style, entity.name);
      const prompt = restylePrompt({ doc: lookDoc, style, thing: entity.name, helper, depiction: said?.depiction ?? (line && depictionOf(line)), states: said?.states, change: r.change,
        ...(source >= 0 && { from: { label: `${scn(r.from!)} ${doc.scenes[source].title}`, code: look.scenes[r.from!].code } }), calls, pictures: images.length });
      const base = style;
      const check = (reply: string): CodeCheck => {
        const next = spliceHelper(base, helper, entity.name, reply);
        if (!next.style) return { errors: next.errors, warnings: [] };
        const own = checkAnimaticCode(next.style, null, 'cut', 6, [0, 1.7, 5]);
        if (own.errors.length) return own;
        const broken = users.flatMap(i => {
          const { errors } = checkScene(next.style!, look.scenes[doc.scenes[i].id].code, i);
          return errors.length ? [`${scn(doc.scenes[i].id)} calls ${helper}() and fails with the new one: ${errors[0]}`] : [];
        });
        return { errors: broken.slice(0, 6), warnings: own.warnings };
      };
      const reply = await write([system, { role: 'user', content: prompt, ...(images.length && { images }) }], check, 12_000, 'style', `${entity.name} in the style`);
      const next = spliceHelper(base, helper, entity.name, reply);
      style = next.style!;
      const depiction = next.depicts ? depictionOf(next.depicts) : undefined;
      const redirect = (d: Look2D['direction']) => d && depiction ? { ...d, vocabulary: d.vocabulary.map(v => v.entity === entity.id ? { ...v, depiction } : v) } : d;
      look = { ...look, style, direction: redirect(look.direction) };
      await save(l => ({ ...l, style, direction: redirect(l.direction), earlierStyles: [{ style: base, at: Date.now(), thing: entity.id, change: r.change.slice(0, 2000) }, ...(l.earlierStyles ?? [])].slice(0, 8), failed: [] }));
      delete current.live.style;
      restyled = entity.name;
      say(`${entity.name} is drawn anew in the style: the ${users.length} scene${users.length === 1 ? '' : 's'} calling ${helper}() draw it so now${ids.length ? `; ${ids.length} that draw it their own way are brought onto it next` : ''}.`, 'ok');
      checkpoint();
    }
    if (needsStyle) {
      enter('style');
      const d = look.direction, had = look.style;
      // Helpers for the things the scenes drawn here show, and only those not made already.
      const things = d && shots ? thingsIn(doc, ids, d) : [], missing = look.style ? things.filter(t => unmade(look.style, t)) : things;
      const depicted = d ? vocabularyLines(doc, { ...d, vocabulary: d.vocabulary.filter(v => missing.includes(v.entity)) }) : [];
      // Staged anew, the style draws the video's things: it sees the subject's own pictures, as the director did.
      const subject = d && shots ? await subjectPictures(refs.length) : { images: [], about: undefined };
      const images = [...refs, ...subject.images];
      // A style there already (this look's, or the library look's own showcase style) is kept: only what it lacks is written on top.
      const base = look.style || (shots && d ? reference ?? '' : '');
      if (base) {
        const views = Object.fromEntries(ids.flatMap(id => d?.scenes[id] ? [[id, d.scenes[id].view] as const] : []));
        const prompt = styleAdditionPrompt({ doc: lookDoc, base, things: depicted, scenes: ids, views, pictures: refs.length, ...(subject.about && { subjects: subject.about }) });
        const added = await write([system, { role: 'user', content: prompt, ...(images.length && { images }) }], code => checkStyle(`${base}\n\n${code}`), 8_000, 'style', look.style ? 'The added helpers' : 'The style');
        const names = missing.map(t => doc.entities?.find(e => e.id === t)?.name ?? t);
        // Every thing added says how the look depicts it, as the style's own things do: scenes draw a "// Depicts:" thing with its helper.
        const depicts = missing.flatMap((t, k) => depictsLine(added, names[k]) ? [] : [`// Depicts: ${names[k]} as ${(d?.vocabulary.find(v => v.entity === t)?.depiction ?? names[k]).replace(/\s+/g, ' ')}`]);
        style = `${base}\n\n// ── Added for this video${names.length ? `: ${names.join(', ')}` : ''} ──\n${[...depicts, added].join('\n')}`;
      } else {
        // The sketch's own style is sent only to keep the mock's layout: staged anew, nothing of the mock is.
        const directed = shots && d ? { vocabulary: depicted, views: Object.fromEntries(Object.entries(d.scenes).map(([id, x]) => [id, x.view])) } : undefined;
        const prompt = stylePrompt({ doc: lookDoc, direction: direction || undefined, ...(staging === 'keep' && doc.animatic?.style && { current: doc.animatic.style }), pictures: refs.length, restyle: 'scenes', ...(directed && { directed }), ...(directed && subject.about && { subjects: subject.about }) });
        style = await write([system, { role: 'user', content: prompt, ...(images.length && { images }) }], checkStyle, 12_000, 'style', 'The style');
      }
      const made = style, covered = shots && d ? [...new Set([...(look.made ?? []), ...missing])] : undefined;
      look = { ...look, style: made, ...(covered && { made: covered }) };
      // A style written anew keeps the library objects the board copied into the old one.
      await save(l => ({ ...l, style: keepObjects(l, made), ...(covered && { made: covered }), at: Date.now(), engine: input.engine, model: input.model, failed: [] }));
      delete current.live.style;
      say(base ? `${had ? 'The style is kept' : 'The look\'s own style is kept'}, with helpers added for ${missing.length} thing${missing.length === 1 ? '' : 's'}.` : 'The style is written.', 'ok');
      checkpoint();
    } else await save(l => ({ ...l, failed: [] }));
    // A scene graph look makes the video's objects first, from the direction, so every scene places the same ones.
    if (look.graph && graphNow && look.direction && (kind === 'try' || kind === 'produce') && !Object.keys(graphNow.objects).length) {
      enter('objects');
      const subject = await subjectPictures(0);
      const made = await drawGraphObjects({ client: watched('objects'), model: input.model, signal: current.controller.signal, system: graphSystemPrompt, g: graphNow, vocabulary: vocabularyLines(doc, kind === 'try' ? { ...look.direction, vocabulary: look.direction.vocabulary.filter(v => thingsIn(doc, ids, look.direction).includes(v.entity)) } : look.direction), ...(subject.about && { subject: { images: subject.images, ...subject.about } }) });
      current.cost += made.cost;
      await save(l => { graphNow = { ...l.graph!, objects: { ...made.prefabs, ...l.graph!.objects }, materials: { ...made.materials, ...l.graph!.materials } }; return { ...l, graph: graphNow }; });
      delete current.live.objects;
      const names = Object.keys(made.prefabs);
      say(names.length ? `Made ${names.length} object${names.length === 1 ? '' : 's'} for the video: ${names.slice(0, 8).join(', ')}${names.length > 8 ? '…' : ''}.` : 'The look draws everything already: no object was made.', 'ok');
      checkpoint();
    }
    enter(kind === 'connect' ? 'connect' : plan.includes('scenes') ? 'scenes' : current.phase);

    // Each scene's code as it is now, for connecting: what the look had, and what this run draws.
    const codes: Record<string, { code: string; connected?: boolean }> = Object.fromEntries(Object.entries(look.scenes).map(([id, x]) => [id, { code: x.code, ...(x.connected && { connected: true }) }]));
    // A scene the video plays in another look is that look's drawing: what a cut from it starts from.
    for (const s of doc.scenes) { const o = inVideo && !owns(s.id) ? sceneLookOf(doc, s.id)?.scenes[s.id] : undefined; if (o) codes[s.id] = { code: o.code }; }
    const keep = async (id: string, code: string, connected: boolean) => {
      const scene = doc.scenes.find(s => s.id === id)!;
      await save(l => {
        // A scene cleared to be drawn from scratch: its drawing joins the earlier ones, and it is cleared no more.
        const was = l.scenes[id] ?? l.cleared?.[id];
        if (l.cleared?.[id]) { const { [id]: _, ...rest } = l.cleared; l = { ...l, cleared: Object.keys(rest).length ? rest : undefined }; }
        // The drawing it replaces is kept, with every one before it.
        const next: Look2DScene = {
          code, hash: contentHash(scene), drawnFor: contentParts(scene), at: Date.now(), run: current.id,
          ...(was && { earlier: [{ code: was.code, at: was.at, hash: was.hash, ...(was.run && { run: was.run }), ...(was.shot && { shot: was.shot }) }, ...earlierDrawings(was)] }),
          ...((connected || (was?.connected && !changedSinceDrawn(scene, was.hash, was.code))) && { connected: true }),
        };
        return { ...l, scenes: { ...l.scenes, [id]: next } };
      });
      codes[id] = { code, ...(connected && { connected: true }) };
      if (current.scenes.includes(id) && !current.done.includes(id)) current.done.push(id);
      const live = current.live[id];
      say(`${scn(id)} ${connected ? 'connected to the scene before' : 'drawn'}${live && live.attempt > 1 ? ` on try ${live.attempt}` : ''} · ${current.done.length} of ${current.scenes.length}.`, 'ok');
    };
    const failed = async (id: string, e: unknown) => {
      if (current.controller.signal.aborted) throw e;
      // The engine's allowance running out is not this scene failing: the run pauses, to be carried on when it resets.
      if (current.resumable && isLimit((e as Error).message)) {
        if (!current.limit) {
          current.limit = (e as Error).message; current.pausing = true;
          say(`The engine's usage limit was reached${limitResets(current.limit) ? ` (it resets ${limitResets(current.limit)})` : ''}: pausing here. Nothing drawn is lost.`, 'warn');
        }
        return;
      }
      const error = explainFailure((e as Error).message);
      say(`${scn(id)} could not be drawn: ${error.slice(0, 200)}`, 'error');
      current.failed.push({ scene: id, error });
      await save(l => ({ ...l, failed: [...(l.failed ?? []).filter(f => f.scene !== id), { scene: id, error }] }));
    };
    /** Connect each of these scenes to the one before, in order: one may carry on from a scene just connected. */
    const revised = new Set<string>();
    /** Notes a revision declined, by number: why. They stay open, with the reason shown. */
    const declined = new Map<number, string>();
    /** A note declined for one more reason: every reason is kept, not only the last. */
    const decline = (n: number, why: string) => declined.set(n, declined.has(n) ? `${declined.get(n)} ${why}` : why);
    /** New states of a helper a revision asked for, a note needing a thing drawn another way only where it asks. */
    const asked: { n: number; helper: string; name: string; means: string }[] = [];
    /** Notes made by adding a state: what was added. */
    const stated = new Map<number, string>();
    /**
     * The states revisions asked for, added to their helpers (the library object or the style) on the look as it is
     * now, the note's picture showing what is meant. A state that cannot be added declines its note as a look change.
     */
    const addStates = async () => {
      const { writeState } = await import('./objects-job.ts');
      for (const a of asked) {
        if (current.controller.signal.aborted) return;
        const note = fixing.find(w => w.note.n === a.n)?.note;
        const fresh = await readStoryboard(doc.id), now = fresh.looks2d?.find(l => l.id === look.id);
        const thing = now?.library ? lookThings(fresh, now).find(t => t.helper === a.helper) : undefined;
        if (!now?.library || !thing) { decline(a.n, `This changes how the look draws what ${a.helper}() draws: apply it to the look.`); continue; }
        if (thing.states[a.name]) { stated.set(a.n, `${thing.name} drawn in its state "${a.name}"`); continue; }
        try {
          const image = note?.image ? (await readRef(note.image))?.bytes.toString('base64') : undefined;
          await writeState({ board: doc.id, doc: fresh, look: now, libraryLook: now.library.look, thing, name: a.name, means: a.means, ...(image && { image }), say,
            chat: async (messages, numPredict) => {
              const reply = await watched('state').chat({ model: input.model, messages, signal: current.controller.signal, temperature: 0.2, numCtx: 131_072, numPredict });
              current.cost += reply.cost ?? 0;
              return reply.content;
            } });
          stated.set(a.n, `added the state "${a.name}" to ${thing.name}`);
          say(`${thing.name} has the state "${a.name}" now, for note ${a.n}.`, 'ok');
        } catch (e) {
          if (current.controller.signal.aborted) return;
          const why = explainFailure((e as Error).message);
          say(`The state "${a.name}" of ${thing.name} could not be added: ${why.slice(0, 200)}`, 'error');
          decline(a.n, `This changes how the look draws ${thing.name}: apply it to the look. (A state "${a.name}" for it could not be added: ${why.slice(0, 160)})`);
        }
      }
    };
    const connectAll = async (which: string[], pictures: boolean) => {
      for (const id of which) {
        checkpoint();
        const index = doc.scenes.findIndex(s => s.id === id), prev = doc.scenes[index - 1].id;
        current.drawing = [id];
        try {
          const frames = pictures ? (input.frames?.[id]?.frames ?? []).slice(0, 2).map(picture) : [];
          // The pictures attached to the notes on this cut, after the frames.
          const notePictures = cutFor[id] ? (await Promise.all((noteImages[id] ?? []).slice(0, 2).map(readRef))).filter((r): r is NonNullable<typeof r> => r !== null).map(r => r.bytes.toString('base64')) : [];
          const images = [...frames, ...notePictures];
          const from = otherBefore(index);
          const prompt = connectPrompt({ doc: lookDoc, index, style, code: codes[id].code, before: codes[prev].code, pictures: frames.length > 0, ...(shots && { shots }),
            ...(cutFor[id] && { note: cutFor[id].join('\n'), notePictures: notePictures.length }), ...(revised.has(prev) && { revisedBefore: true }),
            ...(from && { across: { name: from.name, notes: from.notes, ...(from.spec && { spec: from.spec }), ...(from.direction?.scenes[prev] && { closes: from.direction.scenes[prev].closes }) } }) });
          const code = await write([system, { role: 'user', content: prompt, ...(images.length && { images }) }], c => checkScene(style, c, index), 10_000, id, `${scn(id)}'s cut`);
          await keep(id, code, true);
          // Between two looks, the cut's transition is the connect's to choose: kept as this scene's own.
          const chosen = from ? chosenTransition(code) : undefined;
          if (chosen) {
            await save(l => l.direction?.scenes[id] ? { ...l, direction: { ...l.direction, scenes: { ...l.direction.scenes, [id]: { ...l.direction.scenes[id], transition: chosen } } } } : l);
            say(`${scn(id)} opens from ${from!.name} on a ${chosen}.`, 'ok');
          }
        } catch (e) { await failed(id, e); }
        delete current.live[id];
        current.drawing = [];
      }
    };

    if (kind === 'connect') await connectAll(ids, true);
    else {
      // Fixing notes revises the scenes they lie in, from their code as drawn, then connects the cuts they span.
      const queue = kind === 'fix' ? ids.filter(id => reviseFor[id]) : [...ids];
      /** A scene's stills (Look2D.fromStills), as frames at their seconds, with each one's brief; none where a file is gone. */
      const stillsOf = async (id: string) => {
        const read = await Promise.all((doc.stills?.scenes[id]?.frames ?? []).slice(0, SCENE_STILLS).map(f =>
          readFile(path.join(STILLS_DIR, doc.id, path.basename(f.file))).then(b => ({ f, b64: b.toString('base64') }), () => null)));
        const got = read.filter(r => r !== null);
        return { at: got.map(r => r.f.t), frames: got.map(r => r.b64), briefs: got.map(r => r.f.prompt.trim()) };
      };
      /** For a revision: the other scenes its notes point to, as drawn now. */
      const pointed = (id: string) => {
        const shown = (pointedFor[id] ?? []).filter(p => codes[p]).slice(0, 2);
        return shown.length ? `\n\n## Scenes the notes point to, as drawn now\nWhere a note asks for something as another scene shows it, take it from that scene's code: the same drawing, brought into this scene. A thing the style has a helper for is still drawn with the helper.\n\n${shown.map(p => `### ${scn(p)} ${doc.scenes.find(s => s.id === p)!.title}\n\`\`\`js\n${codes[p].code}\n\`\`\``).join('\n\n')}` : '';
      };
      /** A scene drawn as a scene graph, with the objects it made added to the board's look. */
      const oneGraph = async (id: string, index: number) => {
        const scene = doc.scenes[index], d = durationOf(scene), was = look.scenes[id];
        const brief = graphBrief(scenePrompt({ doc: lookDoc, index, style: '', direction: direction || undefined, styled: true, ...(shots?.[id] && { shots }) }));
        const drawn = await drawGraphScene({
          client: watched(id), model: input.model, signal: current.controller.signal, system: graphSystemPrompt, brief, g: graphNow!,
          id, title: scene.title, duration: d, transition: transitionOf(scene, shots?.[id]), times: probeTimes(d, beatsOf(scene).map(([t]) => t)), ...(rough && { rough }),
          ...(kind === 'fix' && was && { current: JSON.parse(was.code) as SceneDoc, change: `What the creator said about this scene, watching the video:\n${reviseFor[id]!.join('\n')}` }),
        });
        current.cost += drawn.cost; current.repairs += drawn.repairs;
        if (drawn.problems.length) say(`${scn(id)}: kept with ${drawn.problems.length} problem${drawn.problems.length === 1 ? '' : 's'} left after ${drawn.repairs} repair${drawn.repairs === 1 ? '' : 's'} · ${drawn.problems[0].slice(0, 140)}`, 'warn');
        // New objects join the board's look; a name another scene took meanwhile is given a new one.
        let names: Record<string, string> = {};
        await save(l => {
          const g = l.graph!, objects = { ...g.objects }, materials = { ...g.materials };
          names = {};
          for (const [k, p] of Object.entries(drawn.prefabs)) {
            let n = k;
            if (objects[n] && JSON.stringify(objects[n]) === JSON.stringify(p)) continue;
            for (let i = 2; objects[n] || g.theme.prefabs[n] || g.kit.prefabs[n]; i++) n = `${k}-${i}`;
            if (n !== k) names[k] = n;
            objects[n] = p;
          }
          for (const [k, m] of Object.entries(drawn.materials)) if (!materials[k] && !g.theme.materials[k]) materials[k] = m;
          graphNow = { ...g, objects, materials };
          return { ...l, graph: graphNow };
        });
        await keep(id, JSON.stringify(renamed(drawn.doc, names)), false);
        revised.add(id);
      };
      const one = async (id: string) => {
        const index = doc.scenes.findIndex(s => s.id === id);
        current.drawing.push(id);
        if (look.graph) {
          try { await oneGraph(id, index); } catch (e) { await failed(id, e); }
          finally { current.drawing = current.drawing.filter(x => x !== id); delete current.live[id]; }
          return;
        }
        try {
          // Staged anew: the scene's direction and its neighbours' boundaries. The mock's layout: its plan and frames.
          const directed = !!shots?.[id];
          const plan = !directed && staging === 'keep' && doc.animatic?.compiled ? doc.mockPlan?.scenes[id]?.plan : undefined;
          const mock = !directed && staging === 'keep' && !plan ? doc.animatic?.scenes[id] : undefined;
          const shown: { at: number[]; frames: string[]; briefs?: string[] } | undefined = staging === 'keep' ? (look.fromStills ? await stillsOf(id) : input.frames?.[id]) : undefined;
          // A look from the library can take a new state of a thing: the scene asks for it, and it is added after.
          const lookChangeRule = look.library && !look.graph
            ? 'If a note asks to change how such a thing itself looks, beyond what its helper\'s options do, do not draw it yourself: its helper gets a new state for it, written after you reply, which only the scenes asking for it show. Ask for it on a first line `// New state for note <n>: <helper>, "<state name>": <how the thing looks in it, from the note and any picture attached, in one to three sentences>` with a short state name the helper has not got, and call the helper with state: \'<state name>\' wherever the note wants the thing shown that way. Make the note\'s other changes as usual.'
            : 'If a note asks to change how such a thing itself looks, beyond what its helper\'s options do, that is a change to the look, not to this scene: decline it with `// Declined note <n>: This changes how the look draws <thing>: apply it to the look.`';
          const fix = kind === 'fix' ? `What the creator said about this scene, watching the video. It wins over the defaults above, the colour language and this scene's Must keep: where a note contradicts a Must keep line, follow the note and change only what it asks. It never changes the beats, their times or the words on screen. A thing the style has a helper for (its "// Depicts:" lines) is drawn with that helper here as in every scene, never with a drawing of this scene's own, even where a note or another scene draws it otherwise: change it through the helper's options (state, label, size). ${lookChangeRule} If you still cannot make a note's change, keep the code otherwise as it is and put a first line \`// Declined note <n>: <one plain sentence why>\`, one such line per note you declined:\n${reviseFor[id].join('\n')}${direction ? `\n\n${direction}` : ''}${pointed(id)}`
            : restyle ? `${convergeChange({ thing: restyle.entity.name, helper: restyle.helper, functions: topFunctions(codes[id].code).map(f => f.name).filter(n => n !== 'draw') })}${direction ? `\n\n${direction}` : ''}` : '';
          // Staged anew to change only what the note asks: a drawn scene is revised from its code to its new staging.
          const revise = restaging && input.restage!.revise && codes[id] ? `The creator asked for this change, and the scene's staging above was revised for it:\n${input.restage!.note?.trim() || 'Follow the staging above.'}\nChange only what this asks; keep everything else as it is drawn: what is where, every beat at its time, the camera and the type.` : '';
          const prompt = revise ? scenePrompt({ doc: lookDoc, index, style, direction: revise, styled: true, refs: Math.min(SCENE_REFS, refs.length), current: codes[id].code, ...(directed && { shots }) })
            : fix ? scenePrompt({ doc: lookDoc, index, direction: fix, styled: true, current: codes[id].code, ...(directed && { shots }),
              // A note's revision is shown only the helpers it calls, and no look references: the scene is drawn in the look already.
              ...(kind === 'fix' ? { style: styleForScene(style, codes[id].code, fix) } : { style, refs: Math.min(SCENE_REFS, refs.length) }) }) : scenePrompt({
            doc: lookDoc, index, style, direction: direction || undefined, styled: true, refs: Math.min(SCENE_REFS, refs.length),
            ...(directed && { shots }), ...(plan && { plan: JSON.stringify(plan), stage: staging }), ...(mock && { current: mock, keepBlocking: true }),
            ...(shown?.frames.length && { frames: shown.at.slice(0, shown.frames.length), ...(shown.briefs && { stills: shown.briefs }) }),
            // A quick try on a local model sees finished scenes of the look, as the look library shows them.
            ...(quick && input.engine === 'ollama' && quickExamples.length && { examples: quickExamples }),
          });
          const noteRefs = (noteImages[id] ?? []).slice(0, 2);
          const notePictures = (await Promise.all(noteRefs.map(readRef))).filter((r): r is NonNullable<typeof r> => r !== null).map(r => r.bytes.toString('base64'));
          const images = [...(shown?.frames ?? []).map(picture), ...(kind === 'fix' ? [] : refs.slice(0, SCENE_REFS)), ...notePictures];
          const code = await write([system, { role: 'user', content: prompt, ...(images.length && { images }) }], c => checkScene(style, c, index), 10_000, id, scn(id));
          // A scene drawn again is drawn on its own: it is no longer connected, unless it is connected again.
          await keep(id, code, false);
          revised.add(id);
          for (const m of code.matchAll(/^\s*\/\/\s*Declined note (\d+):\s*(.+)$/gm)) declined.set(Number(m[1]), m[2].trim());
          if (kind === 'fix') for (const m of code.matchAll(/^\s*\/\/\s*New state for note (\d+):\s*([A-Za-z_$][\w$]*)\(?\)?,\s*"([^"]{1,60})":\s*(.+)$/gm)) {
            if (!asked.some(a => a.n === Number(m[1]) && a.helper === m[2] && a.name === m[3])) asked.push({ n: Number(m[1]), helper: m[2], name: m[3].trim(), means: m[4].trim() });
          }
        } catch (e) { await failed(id, e); }
        finally { current.drawing = current.drawing.filter(x => x !== id); delete current.live[id]; }
      };
      // A pause asked for lets the scenes in hand finish, and starts no other.
      await Promise.all(Array.from({ length: Math.min(AT_ONCE[input.engine], queue.length) }, async () => {
        while (!current.pausing) { const id = queue.shift(); if (!id) break; await one(id); }
      }));
      checkpoint();
      // Producing ends on the cuts the direction carries something across, where either side was just drawn or
      // they were never connected: from the code and the boundaries, as no frames are drawn in this process.
      // Staged anew, the cuts into and out of the scenes staged carry over what their new direction says.
      if ((kind === 'produce' || restaging) && shots && !look.graph) {
        const cuts = doc.scenes.flatMap((s, i) => i > 0 && owns(s.id) && shots[s.id]?.carries?.length && codes[s.id] && codes[doc.scenes[i - 1].id]
          && (ids.includes(s.id) || (ids.includes(doc.scenes[i - 1].id) && !(restaging && undirected.includes(s.id))) || (kind === 'produce' && !codes[s.id].connected)) ? [s.id] : []);
        if (cuts.length) { enter('connect'); await connectAll(cuts, false); }
      }
      // Drawn, then connected as asked: the cut into each scene drawn now whose scene before is drawn too.
      if (kind === 'draw' && input.thenConnect && !look.graph) {
        const failedNow = new Set(current.failed.map(f => f.scene));
        const cuts = doc.scenes.flatMap((s, i) => i > 0 && ids.includes(s.id) && !failedNow.has(s.id) && codes[s.id] && codes[doc.scenes[i - 1].id] ? [s.id] : []);
        if (cuts.length) { enter('connect'); await connectAll(cuts, false); }
      }
      if (kind === 'fix') {
        const cuts = look.graph ? [] : ids.filter(id => cutFor[id]);
        if (cuts.length) { enter('connect'); await connectAll(cuts, true); }
        if (asked.length) await addStates();
        // A note is addressed once everything it touched was redrawn; it says what was done, and can be reopened.
        const failed = new Set(current.failed.map(f => f.scene)), sc = (id: string) => `SC ${pad2(doc.scenes.findIndex(s => s.id === id) + 1)}`;
        const fixed = new Map(fixing.filter(w => !declined.has(w.note.n) && [...w.revise.map(r => r.scene), ...w.cuts].every(id => !failed.has(id))).map(w => [w.note.id,
          `In 2D, ${look.name}: ${[...(stated.has(w.note.n) ? [stated.get(w.note.n)!] : []), ...w.revise.map(r => `revised ${sc(r.scene)} at ${r.from.toFixed(1)}–${r.to.toFixed(1)} s`), ...w.cuts.map(c => `connected ${sc(c)} to the scene before`)].join('; ')}.`]));
        if (fixed.size || declined.size) await updateStoryboard(doc.id, b => {
          if (!b?.sequence?.notes) return b!;
          const at = Date.now();
          return { ...b, sequence: { ...b.sequence, notes: b.sequence.notes.map(n => {
            if (n.done) return n;
            if (fixed.has(n.id)) { const { declined: _, ...rest } = n; return { ...rest, done: { at, reply: fixed.get(n.id)! } }; }
            return declined.has(n.n) && fixing.some(w => w.note.id === n.id) ? { ...n, declined: { at, reason: `In 2D, ${look.name}: ${declined.get(n.n)!}` } } : n;
          }) } };
        });
      }
    }
  };

  hold((async () => {
    let paused = false, thrown: Error | undefined;
    try { await run(); } catch (e) { if (e === PAUSE) paused = true; else thrown = e as Error; }
    const stopped = current.controller.signal.aborted;
    // What it spent is the look's, however it ended.
    if (current.cost || current.spent) await save(l => ({ ...l, ...(current.cost && { cost: (l.cost ?? 0) + current.cost }), ...(current.spent && { usage: mergeSpend(l.usage, current.spent) }) })).catch(() => undefined);
    const left = current.scenes.filter(id => !current.done.includes(id)).length, at = `${current.done.length} of ${current.scenes.length} scenes drawn`;
    if (thrown) {
      const message = thrown.message, limited = !stopped && isLimit(message);
      say(stopped ? `Stopped: ${at}.` : limited ? `The engine's usage limit was reached${limitResets(message) ? ` (it resets ${limitResets(message)})` : ''}: ${at}.` : `It stopped: ${explainFailure(message).slice(0, 240)}`, stopped ? 'warn' : limited ? 'warn' : 'error');
      return finish({ ok: false, error: stopped ? 'Stopped.' : explainFailure(message) }, { why: stopped ? 'stopped' : limited ? 'limit' : 'failed', ...(!stopped && { reason: message }) });
    }
    // Paused with nothing left to draw or connect, it has simply finished.
    if (paused && (left || kind === 'produce')) {
      say(current.limit ? `Paused at the usage limit: ${at}.` : `Paused: ${at}.`, 'warn');
      return finish({ ok: true }, { why: current.limit ? 'limit' : 'paused', ...(current.limit && { reason: current.limit }) });
    }
    const made = current.done.length || (kind === 'produce' && !ids.length) || !!restyled;
    say(!made ? 'Nothing could be drawn.' : restyled ? `Finished: ${restyled} is drawn anew in the style${current.scenes.length ? `, and ${current.done.length} of ${current.scenes.length} scenes are brought onto it` : ''}${current.failed.length ? `; ${current.failed.length} could not be` : ''}.`
      : `Finished: ${at}${current.failed.length ? `, ${current.failed.length} could not be drawn` : ''}.`, made && !current.failed.length ? 'ok' : 'warn');
    finish(made ? { ok: true } : { ok: false, error: kind === 'connect' || kind === 'fix' ? 'Nothing could be redrawn for it.' : 'No scene could be drawn in the look.' },
      current.failed.length ? { why: 'failed', reason: `${current.failed.length} scene${current.failed.length === 1 ? '' : 's'} could not be drawn.` } : undefined);
  })());
  return publicJob(current);
}

const PHASE_NAME: Record<Look2DJob['phase'], string> = { setup: 'the setup (direction and helpers, one call)', direction: 'the direction', style: 'the style', objects: 'the video\'s objects', scenes: 'the scenes', connect: 'the cuts' };

/** A change to these scenes of a look waits for a run drawing any of them; runs on its other scenes go on. */
async function sceneFree(board: string, look: string, scenes: string[]) {
  const claim = { look, whole: false, scenes }, clashing = clashingRun(onBoard(board), claim);
  if (clashing) throw fail(409, clashText(await readStoryboard(board), clashing, claim));
}

/** Stop one run on the storyboard by its id, or every run on it. */
export function cancelLook2DJob(board: string, id?: string) {
  const stopping = onBoard(board).filter(j => !id || j.id === id);
  for (const job of stopping) job.controller.abort();
  return stopping.length > 0;
}

/** Pause the run: the calls in hand finish and are saved, nothing new starts, and it can be carried on. */
export function pauseLook2DJob(board: string) {
  // Only the run started alone keeps a record to carry it on: the others beside it are stopped instead.
  const going = onBoard(board), job = going.find(j => j.resumable) ?? going[0];
  if (!job) return false;
  if (!job.resumable) throw fail(400, going.length > 1 ? 'Runs started beside another cannot be paused: stop one, or wait for it.' : 'This run is short and cannot be paused: stop it, and run it again.');
  if (!job.pausing) {
    job.pausing = true;
    job.log.push({ at: Date.now(), text: job.drawing.length ? `Pause asked for: finishing the ${job.drawing.length} scene${job.drawing.length === 1 ? '' : 's'} in hand, then stopping.` : 'Pause asked for: stopping when the call in hand ends.', tone: 'warn' });
  }
  return true;
}

/** Carry on the run on `board` that ended with work left, from what it saved; with another engine when one is given. */
export async function resumeLook2DJob(board: string, engine?: { engine: ShotEngine; model: string; effort?: string }, client?: ChatClient): Promise<Look2DJob> {
  if (onBoard(board).length) throw fail(409, 'A look is being drawn for this storyboard already.');
  const was = recordOf(board), asked = readJson<RunRequest>(runFile(board, 'request'));
  if (!was || !asked) throw fail(404, 'There is no paused run to carry on for this storyboard.');
  const doc = await readStoryboard(board);
  // Its look is on the storyboard once anything of it was saved; before that, it starts again as it was asked.
  const there = doc.looks2d?.some(l => l.id === was.look);
  const left = was.scenes.filter(id => !was.done.includes(id) && doc.scenes.some(s => s.id === id));
  return startLook2DJob({
    ...asked, ...(engine ? { ...engine, models: undefined } : {}), doc, ...(client && { client }),
    ...(there ? { look: was.look, source: undefined, scenes: was.kind === 'produce' ? asked.scenes : left } : {}),
    resume: { kind: was.kind, done: was.done, log: was.log, ...(was.cost && { cost: was.cost }), ...(was.usage && { usage: was.usage }) },
  });
}

/** Forget the run that ended with work left: what it drew stays on the storyboard. */
export async function discardLook2DRun(board: string) {
  if (onBoard(board).length) throw fail(409, 'That run is going: pause or stop it first.');
  await dropRecord(board);
  return true;
}

/** `job` is the run started first (the one that can be paused); `jobs` every run going, tries side by side. */
export const look2DJobStatus = (board: string) => {
  const going = onBoard(board).map(publicJob);
  return { job: going[0] ?? null, jobs: going, last: lasts.get(board) ?? null, paused: pausedOf(board) };
};

/** Produce the video in this look from now on, or (null) in none. */
export async function useLook2D(board: string, id: string | null): Promise<StoryboardDoc> {
  return (await updateStoryboard(board, doc => {
    if (!doc) throw fail(404, `No storyboard "${board}".`);
    if (id && !doc.looks2d?.some(l => l.id === id)) throw fail(404, 'That look is gone from this storyboard. Reload the page.');
    const { look2d: _, sceneLooks, ...rest } = doc;
    // A scene whose own look becomes the video's has no look of its own any more.
    const kept = Object.fromEntries(Object.entries(sceneLooks ?? {}).filter(([, l]) => l !== id));
    return id ? { ...rest, look2d: id, ...(Object.keys(kept).length && { sceneLooks: kept }) } : rest;
  })).doc;
}

/**
 * Combine the board's 2D looks by role into a new one (src/storyboard/look-compose.ts): no model call. Its style is
 * checked in the sandbox, and so is each scene carried over from the things look: one that does not run on the
 * composition is left to draw, with why.
 */
export async function composeLook2D(board: string, roles: Partial<Composition>): Promise<{ doc: StoryboardDoc; look: string; carried: number; failed: { scene: string; error: string }[] }> {
  const before = await readStoryboard(board), looks = before.looks2d ?? [];
  const errors = compositionErrors(looks, roles);
  if (errors.length) throw fail(400, errors.join(' '));
  const made = composeLook(looks, roles as Composition);
  const own = checkAnimaticCode(made.style, null, 'cut', 6, [0, 1.7, 5]);
  if (own.errors.length) throw fail(422, `These looks do not run together: ${own.errors[0]}`);
  const failed: { scene: string; error: string }[] = [];
  for (const [id, s] of Object.entries(made.scenes)) {
    const scene = before.scenes.find(x => x.id === id);
    if (!scene) { delete made.scenes[id]; continue; }
    const d = durationOf(scene), shot = made.staging === 'free' ? made.direction?.scenes[id] : undefined;
    const checked = checkAnimaticCode(made.style, s.code, transitionOf(scene, shot), d, probeTimes(d, beatsOf(scene).map(([t]) => t)));
    if (checked.errors.length) { delete made.scenes[id]; failed.push({ scene: id, error: checked.errors[0] }); }
  }
  const look: Look2D = { id: newId(), ...made, ...(failed.length && { failed }) };
  const { doc } = await updateStoryboard(board, d => {
    if (!d) throw fail(404, `No storyboard "${board}".`);
    // A look in the composition deleted or redrawn while it was checked: the creator combines again.
    if (compositionErrors(d.looks2d ?? [], roles).length) throw fail(409, 'A look in the combination changed meanwhile. Combine again.');
    return { ...d, looks2d: [look, ...(d.looks2d ?? [])] };
  });
  return { doc, look: look.id, carried: Object.keys(look.scenes).length, failed };
}

/** Draw, play and export a scene in another of the board's canvas looks; null (or the video's look) puts it back. */
export async function setSceneLook(board: string, scene: string, id: string | null): Promise<StoryboardDoc> {
  return (await updateStoryboard(board, doc => {
    if (!doc) throw fail(404, `No storyboard "${board}".`);
    if (!doc.scenes.some(s => s.id === scene)) throw fail(404, 'That scene is gone from this storyboard. Reload the page.');
    if (id && id !== doc.look2d) {
      const l = doc.looks2d?.find(x => x.id === id);
      if (!l) throw fail(404, 'That look is gone from this storyboard. Reload the page.');
      if (l.graph || !l.style.trim()) throw fail(400, 'A scene can have a look of its own only in a look drawn as canvas code, with a style.');
    }
    const { [scene]: _, ...rest } = doc.sceneLooks ?? {}, next = id && id !== doc.look2d ? { ...rest, [scene]: id } : rest;
    const { sceneLooks: __, ...without } = doc;
    return Object.keys(next).length ? { ...without, sceneLooks: next } : without;
  })).doc;
}

/** The creator deleting a 2D look: its drawings and its WebGL rerenders. */
export async function deleteLook2D(board: string, id: string): Promise<StoryboardDoc> {
  if (onBoard(board).some(j => j.look === id)) throw fail(409, 'That look is being drawn. Stop it first.');
  if (webglBusy({ kind: 'board', board, look: id })) throw fail(409, 'A WebGL rerender is running on that look. Stop it first.');
  if (recordOf(board)?.look === id) await dropRecord(board);
  const { doc } = await updateStoryboard(board, doc => {
    if (!doc) throw fail(404, `No storyboard "${board}".`);
    const { look2d, looks2d: _, sceneLooks, ...rest } = doc, left = (doc.looks2d ?? []).filter(l => l.id !== id);
    // Scenes that had it as their own look go back to the video's.
    const kept = Object.fromEntries(Object.entries(sceneLooks ?? {}).filter(([, l]) => l !== id));
    return { ...rest, ...(left.length && { looks2d: left }), ...(look2d && look2d !== id && { look2d }), ...(Object.keys(kept).length && { sceneLooks: kept }) };
  });
  await deleteRenders({ kind: 'board', board, look: id });
  return doc;
}

/** Put back one of a scene's earlier drawings in a look (0: the newest); the drawing it replaces joins the earlier ones. */
/** Put back one of a look's earlier styles; the style it replaces is kept with them, to put back in turn. */
export async function restoreLook2DStyle(board: string, id: string, index = 0): Promise<StoryboardDoc> {
  if (onBoard(board).some(j => j.look === id)) throw fail(409, 'That look is being drawn. Stop it first.');
  return (await updateStoryboard(board, doc => {
    if (!doc) throw fail(404, `No storyboard "${board}".`);
    const looks2d = (doc.looks2d ?? []).map(l => {
      if (l.id !== id) return l;
      const earlier = l.earlierStyles ?? [], back = earlier[index];
      if (!back) throw fail(404, 'There is no such earlier style to put back.');
      return { ...l, style: keepObjects(l, back.style), earlierStyles: [{ style: l.style, at: Date.now(), thing: back.thing, change: `Put back: the style from before “${back.change.slice(0, 120)}”.` }, ...earlier.filter((_, k) => k !== index)].slice(0, 8) };
    });
    return { ...doc, looks2d };
  })).doc;
}

/**
 * Clear scenes from a look, to draw them from scratch: each drawing (with every one before it) is set aside, and the
 * scene counts as left to draw. Nothing is lost: drawn again, it is kept with the earlier drawings; until then, put back.
 */
export async function clearLook2DScenes(board: string, id: string, scenes: string[]): Promise<StoryboardDoc> {
  await sceneFree(board, id, scenes);
  return (await updateStoryboard(board, doc => {
    if (!doc) throw fail(404, `No storyboard "${board}".`);
    const looks2d = (doc.looks2d ?? []).map(l => {
      if (l.id !== id) return l;
      if (l.graph) throw fail(409, 'A scene graph look is redrawn scene by scene, not cleared.');
      const gone = scenes.filter(s => l.scenes[s]);
      if (!gone.length) throw fail(400, 'None of those scenes is drawn in this look.');
      const cleared = { ...(l.cleared ?? {}) }, kept = { ...l.scenes };
      for (const s of gone) {
        const now = kept[s], before = cleared[s];
        // Cleared twice without a drawing between: the one cleared before joins this one's earlier drawings.
        cleared[s] = before ? { ...now, earlier: [...earlierDrawings(now), { code: before.code, at: before.at, hash: before.hash, ...(before.run && { run: before.run }) }, ...earlierDrawings(before)] } : now;
        delete kept[s];
      }
      return { ...l, scenes: kept, cleared };
    });
    return { ...doc, looks2d };
  })).doc;
}

/**
 * Draw a look's scenes from the board's stills from now on (Look2D.fromStills), or from its director's staging again.
 * Only what the next drawings are sent changes: the scenes drawn now stay until they are drawn again.
 */
export async function setLook2DFromStills(board: string, id: string, on: boolean): Promise<StoryboardDoc> {
  if (onBoard(board).some(j => j.look === id)) throw fail(409, 'That look is being drawn. Stop it first.');
  return (await updateStoryboard(board, doc => {
    if (!doc) throw fail(404, `No storyboard "${board}".`);
    if (on && !Object.keys(doc.stills?.scenes ?? {}).length) throw fail(400, 'This storyboard has no stills to draw from yet.');
    const looks2d = (doc.looks2d ?? []).map(l => {
      if (l.id !== id) return l;
      if (l.graph) throw fail(400, 'Drawing from the stills is canvas code only.');
      if (on) return { ...l, staging: 'keep' as const, fromStills: true };
      const { fromStills: _, ...rest } = l;
      // Back to the director's staging where it wrote one; a look that kept the mock's layout before keeps it.
      return { ...rest, staging: l.direction ? 'free' as const : 'keep' as const };
    });
    if (!looks2d.some(l => l.id === id)) throw fail(404, 'That look is gone from this storyboard. Reload the page.');
    return { ...doc, looks2d };
  })).doc;
}

/** Put a cleared scene's drawing back in its look, as it was. */
export async function putBackClearedScene(board: string, id: string, scene: string): Promise<StoryboardDoc> {
  await sceneFree(board, id, [scene]);
  return (await updateStoryboard(board, doc => {
    if (!doc) throw fail(404, `No storyboard "${board}".`);
    const looks2d = (doc.looks2d ?? []).map(l => {
      if (l.id !== id) return l;
      const was = l.cleared?.[scene];
      if (!was) throw fail(404, 'That scene has no cleared drawing to put back.');
      if (l.scenes[scene]) throw fail(409, 'That scene has been drawn again since: its cleared drawing is with its earlier ones, to put back from there.');
      const { [scene]: _, ...rest } = l.cleared!;
      return { ...l, scenes: { ...l.scenes, [scene]: was }, cleared: Object.keys(rest).length ? rest : undefined };
    });
    return { ...doc, looks2d };
  })).doc;
}

/**
 * A sketch the creator liked becomes a scene's drawing as it is: its code is already draw(c, s, d) on the look's
 * style, and drawing the scene again from the plan would only come close to it. Checked as a drawn scene is; the
 * drawing it replaces is kept to put back. The cut into it is not connected: a connect run does that.
 */
export async function useSketchForScene(board: string, id: string, scene: string, code: string): Promise<StoryboardDoc> {
  await sceneFree(board, id, [scene]);
  const before = await readStoryboard(board), l = before.looks2d?.find(x => x.id === id), s = before.scenes.find(x => x.id === scene);
  if (!l) throw fail(404, 'That look is gone from this storyboard. Reload the page.');
  if (!s) throw fail(404, 'That scene is gone from this storyboard. Reload the page.');
  if (l.graph || !l.style.trim()) throw fail(400, 'A sketch is canvas code: it can be the drawing of a look drawn as canvas code, with a style.');
  const d = durationOf(s), shot = l.staging === 'free' ? l.direction?.scenes[scene] : undefined;
  const checked = checkAnimaticCode(l.style, code, transitionOf(s, shot), d, probeTimes(d, beatsOf(s).map(([t]) => t)));
  if (checked.errors.length) throw fail(422, `The sketch does not run as the scene: ${checked.errors[0]}`);
  return (await updateStoryboard(board, doc => {
    if (!doc) throw fail(404, `No storyboard "${board}".`);
    const now = doc.scenes.find(x => x.id === scene);
    if (!now) throw fail(404, 'That scene is gone from this storyboard. Reload the page.');
    const looks2d = (doc.looks2d ?? []).map(look => {
      if (look.id !== id) return look;
      const was = look.scenes[scene] ?? look.cleared?.[scene];
      const { [scene]: _, ...cleared } = look.cleared ?? {};
      const next: Look2DScene = {
        code, hash: contentHash(now), drawnFor: contentParts(now), at: Date.now(),
        ...(was && { earlier: [{ code: was.code, at: was.at, hash: was.hash, ...(was.run && { run: was.run }), ...(was.shot && { shot: was.shot }) }, ...earlierDrawings(was)] }),
      };
      return { ...look, scenes: { ...look.scenes, [scene]: next }, cleared: Object.keys(cleared).length ? cleared : undefined };
    });
    return { ...doc, looks2d };
  })).doc;
}

export async function restoreLook2DScene(board: string, id: string, scene: string, index = 0): Promise<StoryboardDoc> {
  await sceneFree(board, id, [scene]);
  return (await updateStoryboard(board, doc => {
    if (!doc) throw fail(404, `No storyboard "${board}".`);
    const looks2d = (doc.looks2d ?? []).map(l => {
      const s = l.scenes[scene];
      if (l.id !== id) return l;
      const earlier = s ? earlierDrawings(s) : [], back = earlier[index];
      if (!s || !back) throw fail(404, 'There is no such earlier drawing of that scene to put back.');
      const { connected: _, previous: __, run: ___, shot: ____, ...was } = s;
      // A drawing from before the scene was staged anew brings its staging back, and the staging now goes with the drawing now.
      const staged = back.shot && l.direction ? l.direction.scenes[scene] : undefined, shot = s.shot ?? staged;
      const next: Look2DScene = {
        ...was, code: back.code, at: back.at || s.at, hash: back.hash ?? s.hash, ...(back.run && { run: back.run }),
        earlier: [{ code: s.code, at: s.at, hash: s.hash, ...(s.run && { run: s.run }), ...(shot && { shot }) }, ...earlier.filter((_, k) => k !== index)],
      };
      const direction = back.shot && l.direction ? { ...l.direction, scenes: { ...l.direction.scenes, [scene]: back.shot } } : l.direction;
      return { ...l, scenes: { ...l.scenes, [scene]: next }, ...(direction && { direction }) };
    });
    return { ...doc, looks2d };
  })).doc;
}

