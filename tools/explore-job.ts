// Exploring a thing's depiction or a scene's staging (src/storyboard/explore.ts): one call proposes the ideas, then
// one call draws each, checked in the sandbox as it will run once picked. Explorations are kept beside the storyboard
// (renders/explore/<board>/explorations.json); picking one changes the look on the storyboard, keeping what it replaces.
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { ChatClient, ChatMessage } from '../src/agents/ollama.ts';
import { OllamaClient } from '../src/agents/ollama.ts';
import type { ClaudeEffort } from '../src/agents/claude.ts';
import type { CodexEffort } from '../src/agents/codex.ts';
import type { ShotEngine } from '../src/storyboard/api.ts';
import { ANIMATIC_SYSTEM, extractCode, repairCodePrompt, scenePrompt, transitionOf } from '../src/storyboard/animatic.ts';
import { EXPLORE_COUNT, MAX_EXPLORE_ASK, drawIdeaDirection, helperSignature, readIdeas, sceneIdeasPrompt, splitThingCode, thingIdeasPrompt,
  type Exploration, type ExploreJob, type ExploreOption, type ExploreRequest, type ExploreStatus } from '../src/storyboard/explore.ts';
import { extractJson } from '../src/storyboard/generate.ts';
import { depictionOf, depictsLine, helperOf, helperUse, shownThings, spliceHelper } from '../src/storyboard/look-helpers.ts';
import { contentHash, contentParts } from '../src/storyboard/mock-plan.ts';
import { beatsOf, durationOf, earlierDrawings, type Look2D, type StoryboardDoc } from '../src/storyboard/types.ts';
import { checkAnimaticCode, probeTimes } from './animatic-check.ts';
import { during } from './activity.ts';
import { hold } from './busy.ts';
import { NodeClaudeClient } from './claude-cli.ts';
import { NodeCodexClient } from './codex-cli.ts';
import { NodeGeminiClient } from './gemini-cli.ts';
import { look2DJobStatus } from './look2d-job.ts';
import { RENDERS_DIR } from './scene-store.ts';
import { readRef } from './image-store.ts';
import { readStoryboard, storyboardPath, updateStoryboard } from './storyboard-store.ts';

const ENGINES: ShotEngine[] = ['claude', 'codex', 'gemini', 'ollama'];
/** Sends back a drawing that does not run, at most this many times. */
const REPAIRS = 2;
/** Ideas drawn at once. */
const AT_ONCE = 3;
/** Look pictures sent with each drawing, as a scene's run sends them. */
const REFS = 2;
/** Explorations kept per storyboard, newest first. */
const KEPT = 30;

const jobs = new Map<string, { job: ExploreJob; abort: AbortController }>();
const lasts = new Map<string, ExploreStatus['last']>();
const fail = (status: number, message: string) => Object.assign(new Error(message), { status });

function clientFor(engine: ShotEngine, effort?: string): ChatClient {
  if (engine === 'claude') return new NodeClaudeClient((effort ?? 'medium') as ClaudeEffort, false);
  if (engine === 'codex') return new NodeCodexClient((effort ?? 'medium') as CodexEffort, false);
  if (engine === 'gemini') return new NodeGeminiClient(false);
  return new OllamaClient(process.env.OLLAMA_URL ?? 'http://127.0.0.1:11434');
}

function file(board: string) { storyboardPath(board); return path.join(RENDERS_DIR, 'explore', board, 'explorations.json'); }
export async function readExplorations(board: string): Promise<Exploration[]> {
  try { return JSON.parse(await readFile(file(board), 'utf8')); }
  catch (e) { if ((e as NodeJS.ErrnoException).code === 'ENOENT') return []; throw e; }
}
async function writeExplorations(board: string, all: Exploration[]) {
  const target = file(board), tmp = `${target}.${process.pid}.tmp`;
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(tmp, `${JSON.stringify(all.slice(0, KEPT), null, 2)}\n`);
  await rename(tmp, target);
}
/** Changes to a storyboard's explorations, one after another: ideas drawn side by side save as each finishes. */
const queues = new Map<string, Promise<unknown>>();
function inTurn<T>(board: string, work: () => Promise<T>): Promise<T> {
  const next = (queues.get(board) ?? Promise.resolve()).catch(() => undefined).then(work);
  queues.set(board, next);
  return next;
}
/** Add an exploration, newest first. */
const addExploration = (board: string, e: Exploration) => inTurn(board, async () => writeExplorations(board, [e, ...await readExplorations(board)]));
/** Change one exploration as it is on disk now. */
const changeExploration = (board: string, id: string, change: (e: Exploration) => Exploration) =>
  inTurn(board, async () => writeExplorations(board, (await readExplorations(board)).map(e => (e.id === id ? change(e) : e))));

export async function exploreStatus(board: string): Promise<ExploreStatus> {
  return { job: jobs.get(board)?.job ?? null, last: lasts.get(board) ?? null, explorations: await readExplorations(board) };
}
export function cancelExplore(board: string) { jobs.get(board)?.abort.abort(); return { ok: true }; }

const inLook = (doc: StoryboardDoc, l: Look2D): StoryboardDoc => ({ ...doc, look: { notes: l.notes, refs: l.refs, ...(l.spec && { spec: l.spec }) } });

/** The look an exploration works in: a canvas look of the board with a style. */
function lookOf(doc: StoryboardDoc, id: string): Look2D {
  const look = doc.looks2d?.find(l => l.id === id);
  if (!look) throw fail(404, 'That look is gone from this storyboard. Reload the page.');
  if (look.graph || !look.style.trim()) throw fail(400, 'Only a look drawn as canvas code, with a style, can be explored.');
  return look;
}

/** The thing explored: its entity and the style's helper that draws it. */
function thingOf(doc: StoryboardDoc, look: Look2D, id: string) {
  const entity = doc.entities?.find(e => e.id === id);
  if (!entity) throw fail(400, 'That thing is not one of this video\'s.');
  const helper = helperOf(look.style, entity);
  if (!helper) throw fail(400, `The look has no helper that draws ${entity.name}: draw a scene that shows it first.`);
  return { entity, helper };
}

export async function startExplore(board: string, raw: unknown, client?: ChatClient) {
  if (jobs.has(board)) throw fail(409, 'An exploration is already running for this storyboard.');
  const r = (raw ?? {}) as Partial<ExploreRequest>;
  if ((r.kind !== 'thing' && r.kind !== 'scene') || typeof r.look !== 'string' || typeof r.scene !== 'string' || !ENGINES.includes(r.engine as ShotEngine)
    || typeof r.model !== 'string' || !r.model || (r.effort !== undefined && typeof r.effort !== 'string') || (r.ask !== undefined && (typeof r.ask !== 'string' || r.ask.length > MAX_EXPLORE_ASK))
    || (r.kind === 'thing' && typeof r.thing !== 'string')) throw fail(400, 'An exploration is {kind: thing | scene, look, scene, thing?, ask?, engine, model, effort?}.');
  const doc = await readStoryboard(board), look = lookOf(doc, r.look), index = doc.scenes.findIndex(s => s.id === r.scene);
  if (index < 0) throw fail(404, 'That scene is gone from this storyboard. Reload the page.');
  const kind = r.kind, count = EXPLORE_COUNT[kind], scene = doc.scenes[index];
  const thing = kind === 'thing' ? thingOf(doc, look, r.thing!) : undefined;

  // What the ideas are told to differ from, and where the thing is shown.
  const ideas = kind === 'thing'
    ? (() => {
      const { entity, helper } = thing!, line = depictsLine(look.style, entity.name);
      const current = look.direction?.vocabulary.find(v => v.entity === entity.id)?.depiction ?? (line ? depictionOf(line) : undefined);
      const tried = (look.earlierStyles ?? []).filter(s => s.thing === entity.id).map(s => s.change).slice(0, 6);
      const use = helperUse(doc, look, entity.id, helper);
      const scenes = doc.scenes.filter(s => use.calls.includes(s.id) || shownThings(doc, look, s.id).includes(entity.id)).map(s => s.id).slice(0, 12);
      return thingIdeasPrompt({ doc, look, thing: entity, ...(current && { current }), tried, scenes: scenes.length ? scenes : [scene.id], ask: r.ask, count });
    })()
    : (() => {
      const x = look.direction?.scenes[scene.id];
      return sceneIdeasPrompt({ doc, look, scene: scene.id, ...(x && { current: `${x.view}. ${x.composition} ${x.camera}` }), ask: r.ask, count });
    })();

  const abort = new AbortController();
  const job: ExploreJob = { id: randomUUID(), kind, look: look.id, scene: scene.id, ...(thing && { thing: thing.entity.id }), started: Date.now(), phase: 'ideas', total: count, done: 0, failed: 0 };
  jobs.set(board, { job, abort });
  const chat = client ?? clientFor(r.engine as ShotEngine, r.effort);
  let cost = 0;
  const ask = async (messages: ChatMessage[]) => {
    const reply = await chat.chat({ model: r.model!, signal: abort.signal, messages });
    cost += reply.cost ?? 0;
    return reply.content;
  };
  const exploration: Exploration = { id: job.id, kind, look: look.id, scene: scene.id, ...(thing && { thing: thing.entity.id, helper: thing.helper }), ...(r.ask?.trim() && { ask: r.ask.trim() }), options: [], at: Date.now(), engine: r.engine!, model: r.model };

  const run = async () => {
    // The ideas, in one call: sent back once with why, if they cannot be used.
    const first: ChatMessage = { role: 'user', content: ideas };
    let reply = await ask([first]), read: ReturnType<typeof readIdeas>;
    try { read = readIdeas(extractJson(reply), kind, count); } catch (e) {
      reply = await ask([first, { role: 'assistant', content: reply }, { role: 'user', content: `That reply could not be used: ${(e as Error).message} Reply again with the whole JSON object, nothing else.` }]);
      read = readIdeas(extractJson(reply), kind, count);
    }
    exploration.options = read.map(o => ({ ...o, id: randomUUID().slice(0, 8) }));
    job.total = exploration.options.length; job.phase = 'drawing';
    await addExploration(board, exploration);

    // Each idea drawn on the look's style, in one call, and checked as it will run once picked.
    const refs = (await Promise.all(look.refs.slice(0, REFS).map(readRef))).filter(x => x !== null).map(x => x!.bytes.toString('base64'));
    const d = durationOf(scene), times = probeTimes(d, beatsOf(scene).map(([t]) => t)), transition = transitionOf(scene, look.staging === 'free' ? look.direction?.scenes[scene.id] : undefined);
    const thingCall = thing && { name: thing.entity.name, helper: thing.helper, signature: helperSignature(look.style, thing.helper) };
    const check = (code: string): string[] => {
      if (kind === 'scene') return checkAnimaticCode(look.style, code, transition, d, times).errors;
      const split = splitThingCode(code);
      if (!split) return ['Write the scene\'s function draw(c, s, d) after the helper, in the same block.'];
      const spliced = spliceHelper(look.style, thing!.helper, thing!.entity.name, split.helper);
      if (!spliced.style) return spliced.errors;
      return checkAnimaticCode(spliced.style, split.draw, transition, d, times).errors;
    };
    const draw = async (o: ExploreOption): Promise<Partial<ExploreOption>> => {
      const prompt = scenePrompt({ doc: inLook(doc, look), index, style: look.style, direction: drawIdeaDirection(kind, o, thingCall), styled: true, refs: refs.length });
      let messages: ChatMessage[] = [{ role: 'system', content: ANIMATIC_SYSTEM }, { role: 'user', content: prompt, ...(refs.length && { images: refs }) }];
      for (let attempt = 0; ; attempt++) {
        const reply = await ask(messages), code = extractCode(reply), errors = check(code);
        if (!errors.length) return { code };
        if (attempt >= REPAIRS) return { error: errors[0].slice(0, 400) };
        messages = [...messages, { role: 'assistant', content: reply }, { role: 'user', content: repairCodePrompt(errors) }];
      }
    };
    const queue = [...exploration.options];
    await Promise.all(Array.from({ length: Math.min(AT_ONCE, queue.length) }, async () => {
      for (let o = queue.shift(); o && !abort.signal.aborted; o = queue.shift()) {
        const option = o;
        const made = await draw(option).catch(e => ({ error: abort.signal.aborted ? 'Stopped.' : (e as Error).message.slice(0, 400) }));
        if (made.error) job.failed++; else job.done++;
        await changeExploration(board, exploration.id, e => ({ ...e, options: e.options.map(x => (x.id === option.id ? { ...x, ...made } : x)) }));
      }
    }));
    await changeExploration(board, exploration.id, e => ({ ...e, ...(cost && { cost }) }));
  };

  const what = kind === 'thing' ? `Exploring how to picture ${thing!.entity.name}` : `Exploring stagings of scene ${index + 1}`;
  hold(during(board, what, run))
    .then(() => lasts.set(board, { ok: job.done > 0, ...(job.done === 0 && { error: 'No idea could be drawn.' }), finished: Date.now(), exploration: exploration.id }))
    .catch(e => lasts.set(board, { ok: false, error: abort.signal.aborted ? 'Stopped.' : (e as Error).message, finished: Date.now(), exploration: exploration.id }))
    .finally(() => jobs.delete(board));
  return job;
}

/**
 * Use an option: for a thing, its helper becomes how the look draws it (the style it replaces is kept to put back) and
 * the sample scene its drawing; for a scene, its drawing becomes the scene's, and the scene keeps depicting things
 * its own way. Returns the storyboard, and the other scenes that draw the thing, to draw again around its new picture.
 */
export async function pickExploreOption(board: string, explorationId: string, optionId: string): Promise<{ doc: StoryboardDoc; redraw: string[] }> {
  if (jobs.get(board)?.job.id === explorationId) throw fail(409, 'That exploration is still being drawn. Wait for it.');
  const e = (await readExplorations(board)).find(x => x.id === explorationId), o = e?.options.find(x => x.id === optionId);
  if (!e || !o) throw fail(404, 'That exploration is gone. Reload the page.');
  if (!o.code) throw fail(400, 'That idea was not drawn.');
  if (look2DJobStatus(board).jobs.some(j => j.look === e.look)) throw fail(409, 'That look is being drawn. Wait for it or stop it.');
  let redraw: string[] = [];
  const { doc } = await updateStoryboard(board, d => {
    if (!d) throw fail(404, `No storyboard "${board}".`);
    const look = lookOf(d, e.look), scene = d.scenes.find(s => s.id === e.scene);
    if (!scene) throw fail(404, 'The scene it was drawn on is gone.');
    const was = look.scenes[scene.id] ?? look.cleared?.[scene.id];
    const drawing = (code: string) => ({
      code, hash: contentHash(scene), drawnFor: contentParts(scene), at: Date.now(),
      ...(was && { earlier: [{ code: was.code, at: was.at, hash: was.hash, ...(was.run && { run: was.run }), ...(was.shot && { shot: was.shot }) }, ...earlierDrawings(was)] }),
    });
    let next: Look2D;
    if (e.kind === 'thing') {
      const { entity, helper } = thingOf(d, look, e.thing!), split = splitThingCode(o.code!);
      if (!split) throw fail(400, 'That idea\'s drawing has no scene in it.');
      const spliced = spliceHelper(look.style, helper, entity.name, split.helper);
      if (!spliced.style) throw fail(409, `The look changed since this was explored: ${spliced.errors[0]}`);
      const depiction = o.depiction ?? (spliced.depicts ? depictionOf(spliced.depicts) : o.idea);
      const vocabulary = look.direction ? (look.direction.vocabulary.some(v => v.entity === entity.id)
        ? look.direction.vocabulary.map(v => (v.entity === entity.id ? { ...v, depiction } : v))
        : [...look.direction.vocabulary, { entity: entity.id, depiction }]) : undefined;
      next = {
        ...look, style: spliced.style, scenes: { ...look.scenes, [scene.id]: drawing(split.draw) },
        ...(vocabulary && look.direction && { direction: { ...look.direction, vocabulary } }),
        earlierStyles: [{ style: look.style, at: Date.now(), thing: entity.id, change: `Explored: pictured as “${o.title}”.` }, ...(look.earlierStyles ?? [])].slice(0, 8),
      };
      redraw = d.scenes.filter(s => s.id !== scene.id && helperUse(d, next, entity.id, helper).calls.includes(s.id)).map(s => s.id);
    } else {
      next = { ...look, scenes: { ...look.scenes, [scene.id]: drawing(o.code!) }, freeScenes: [...new Set([...(look.freeScenes ?? []), scene.id])] };
    }
    return { ...d, looks2d: (d.looks2d ?? []).map(l => (l.id === look.id ? next : l)) };
  });
  await changeExploration(board, explorationId, x => ({ ...x, picked: { option: optionId, at: Date.now() } }));
  return { doc, redraw };
}
