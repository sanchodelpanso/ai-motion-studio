// Rerendering Canvas drawings with the experimental WebGL renderer, in the API process so it carries on when the
// page closes. A model writes the look recipe (or the rerender takes an earlier one's), then ports each drawing to a
// DSL scene, a few at a time; every reply is validated exactly as the renderer validates, and sent back with its
// findings until it passes or runs out of repairs. Each scene is saved as soon as it validates.
//
// A rerender is a new record every time: the Canvas drawings and earlier rerenders are never changed or removed.
// One run per source at a time.
import type { ChatClient, ChatMessage } from '../src/agents/ollama.ts';
import { OllamaClient } from '../src/agents/ollama.ts';
import type { ClaudeEffort } from '../src/agents/claude.ts';
import type { CodexEffort } from '../src/agents/codex.ts';
import { SCHEMA_VERSION } from '../src/look-renderer/registry.ts';
import { codeHash, sourceKey, withAdditions, type WebglJob, type WebglRecipeAdditions, type WebglRender, type WebglRequest, type WebglScene, type WebglSource, type WebglStatus } from '../src/look-renderer/renders.ts';
import { validateLook, validateScene } from '../src/look-renderer/validate.ts';
import { transitionOf } from '../src/storyboard/animatic.ts';
import { extractJson, slug } from '../src/storyboard/generate.ts';
import { beatsOf, durationOf } from '../src/storyboard/types.ts';
import { hold } from './busy.ts';
import { NodeClaudeClient } from './claude-cli.ts';
import { NodeCodexClient } from './codex-cli.ts';
import { NodeGeminiClient } from './gemini-cli.ts';
import { explainFailure } from './limits.ts';
import { readLibraryLook, versionOf } from './look-library-store.ts';
import { readStoryboard } from './storyboard-store.ts';
import { findingLines, recipePrompt, repairPrompt, scenePrompt, webglSystem, type WebglDrawing, type WebglMaterial } from './webgl-prompts.ts';
import { listRenders, newRenderId, readRender, writeRender } from './webgl-store.ts';

/** Replies sent back with their findings before a piece is given up on. */
const REPAIRS = 3;
const AT_ONCE: Record<string, number> = { claude: 3, codex: 3, ollama: 1 };
/** Canvas frames the recipe sees: the first of this many drawings. */
const RECIPE_PICTURES = 3;

interface Live { job: WebglJob; render: WebglRender; controller: AbortController; started: number }
const jobs = new Map<string, Live>();

const fail = (status: number, message: string) => Object.assign(new Error(message), { status });
const publicJob = ({ job }: Live): WebglJob => ({ ...job, todo: [...job.todo], drawing: [...job.drawing], done: [...job.done], failed: [...job.failed] });
const picture = (dataUrl: string) => dataUrl.replace(/^data:image\/\w+;base64,/, '');

function clientFor(engine: string, effort?: string): ChatClient {
  if (engine === 'claude') return new NodeClaudeClient((effort ?? 'medium') as ClaudeEffort);
  if (engine === 'claude-docker') return new NodeClaudeClient((effort ?? 'medium') as ClaudeEffort, true);
  if (engine === 'codex') return new NodeCodexClient((effort ?? 'medium') as CodexEffort, true);
  if (engine === 'gemini') return new NodeGeminiClient(true);
  return new OllamaClient(process.env.OLLAMA_URL ?? 'http://127.0.0.1:11434');
}

/** What a source's drawings are: a look version's showcase applications, or a 2D look's scenes on its board. */
async function materialOf(s: WebglSource): Promise<WebglMaterial> {
  if (s.kind === 'library') {
    const look = await readLibraryLook(s.look), v = versionOf(look, s.version);
    if (!v.sketch) throw fail(409, `${v.id} is not drawn in 2D yet: draw it first.`);
    const sketch = v.sketch;
    return {
      name: `${look.name} ${v.id}`, notes: v.notes, ...(v.spec && { spec: v.spec }), style: sketch.style, recipeId: slug(`${look.id}-${v.id}`, 60),
      drawings: v.applications.filter(a => sketch.scenes[a.id]).map(a => ({
        id: a.id, title: a.title, d: a.d, about: `${a.perspective}; ${a.domain}. ${a.brief}`, beats: a.beats, type: a.type ?? [], transition: 'cut', code: sketch.scenes[a.id],
      })),
    };
  }
  const doc = await readStoryboard(s.board), l = doc.looks2d?.find(x => x.id === s.look);
  if (!l) throw fail(404, 'That 2D look is gone from this storyboard.');
  return {
    name: `${l.name}${l.library ? ` ${l.library.version}` : ''} on "${doc.title}"`, notes: l.notes, ...(l.spec && { spec: l.spec }), style: l.style,
    recipeId: slug(`${doc.id}-${l.id}`, 60),
    drawings: doc.scenes.filter(sc => l.scenes[sc.id]).map(sc => ({
      id: sc.id, title: sc.title, d: durationOf(sc), about: [sc.composition, ...sc.visuals, ...sc.motion].filter(Boolean).join(' '),
      beats: beatsOf(sc), type: sc.type ?? [], transition: transitionOf(sc), code: l.scenes[sc.id].code,
    })),
  };
}

/** The source's rerenders, and the run on it. A record left "running" by a process that stopped shows as cut off. */
export async function webglStatus(s: WebglSource): Promise<WebglStatus> {
  const key = sourceKey(s), live = jobs.get(key);
  const renders = (await listRenders(s)).map(r => r.state === 'running' && live?.render.id !== r.id
    ? { ...r, state: 'stopped' as const, error: r.error ?? 'Cut off: the API process stopped during it. What it saved is kept.' } : r);
  return { job: live ? publicJob(live) : null, renders };
}

export const webglBusy = (s: WebglSource) => jobs.has(sourceKey(s));
/** A run on any version of a library look, or on any 2D look of a board. */
export const webglBusyUnder = (o: { look: string } | { board: string }) => {
  const prefix = 'look' in o ? `library/${o.look}/` : `board/${o.board}/`;
  return [...jobs.keys()].some(k => k.startsWith(prefix));
};

export function cancelWebgl(s: WebglSource) {
  const live = jobs.get(sourceKey(s));
  live?.controller.abort();
  return !!live;
}

/** The run's render, by id, if it is the one being written: it cannot be deleted under the run. */
export const runningRender = (s: WebglSource) => jobs.get(sourceKey(s))?.render.id;

export async function startWebgl(req: WebglRequest): Promise<WebglJob> {
  const s = req.source, key = sourceKey(s);
  if (jobs.has(key)) throw fail(409, 'A WebGL rerender is running on this already. Wait for it or stop it.');
  const m = await materialOf(s);
  const ids = (req.only?.length ? req.only : m.drawings.map(d => d.id)).filter(id => m.drawings.some(d => d.id === id));
  if (!ids.length) throw fail(400, 'Nothing drawn to rerender: draw it in 2D first.');
  const earlier = await listRenders(s);
  const from = req.recipeFrom ? await readRender(s, req.recipeFrom) : undefined;
  if (from && !from.look) throw fail(400, `Rerender ${from.n} has no recipe to take.`);
  if (jobs.has(key)) throw fail(409, 'A WebGL rerender is running on this already. Wait for it or stop it.');

  const render: WebglRender = {
    id: newRenderId(), n: earlier.reduce((n, r) => Math.max(n, r.n), 0) + 1, at: Date.now(), source: s,
    engine: req.engine, model: req.model, ...(req.effort && { effort: req.effort }), schemaVersion: SCHEMA_VERSION,
    ...(req.ask && { ask: req.ask }), ...(from && { look: { ...(from.look as object), id: m.recipeId }, recipeFrom: from.id }),
    asked: ids, scenes: {}, failed: [], state: 'running',
  };
  const live: Live = {
    render, controller: new AbortController(), started: Date.now(),
    job: { render: render.id, key, started: Date.now(), engine: req.engine, model: req.model, phase: from ? 'scenes' : 'recipe', todo: ids, drawing: [], done: [], failed: [] },
  };
  jobs.set(key, live);
  await writeRender(render).catch(e => { jobs.delete(key); throw e; });

  // One write at a time, each of the record as it is then.
  let writing: Promise<unknown> = Promise.resolve();
  const persist = () => { writing = writing.catch(() => undefined).then(() => writeRender(render)); return writing; };
  let cost = 0;
  const client = clientFor(req.engine, req.effort);
  const signal = live.controller.signal;

  /** Ask until `check` finds nothing: its findings go back with the reply, up to REPAIRS times. */
  async function ask<T>(messages: ChatMessage[], check: (raw: unknown) => { value?: T; problems: string[] }, numPredict: number): Promise<{ value: T; repairs: number }> {
    for (let attempt = 0; ; attempt++) {
      const reply = await client.chat({ model: req.model, messages, signal, temperature: 0.3, numCtx: 65_536, numPredict });
      cost += reply.cost ?? 0;
      render.cost = cost;
      let problems: string[], value: T | undefined;
      try { ({ value, problems } = check(extractJson(reply.content))); } catch (e) { problems = [(e as Error).message]; }
      if (value !== undefined && !problems.length) return { value, repairs: attempt };
      if (attempt >= REPAIRS) throw new Error(`Still invalid after ${REPAIRS} repairs: ${problems.slice(0, 3).join(' · ')}`);
      messages = [...messages, { role: 'assistant', content: reply.content }, { role: 'user', content: repairPrompt(problems) }];
    }
  }

  const run = async () => {
    const system = await webglSystem();
    const frames = (id: string) => req.frames[id] ?? { at: [], frames: [] };

    if (!render.look) {
      const shown = m.drawings.filter(d => ids.includes(d.id) && frames(d.id).frames.length).slice(0, RECIPE_PICTURES);
      const pictures = shown.map(d => ({ drawing: d.id, at: frames(d.id).at[0], image: picture(frames(d.id).frames[0]) }));
      const { value } = await ask<unknown>([
        { role: 'system', content: system },
        { role: 'user', content: recipePrompt(m, { ask: req.ask, pictures }), ...(pictures.length && { images: pictures.map(p => p.image) }) },
      ], raw => {
        const look = { ...(raw as object), id: m.recipeId, schemaVersion: SCHEMA_VERSION };
        const checked = validateLook(look);
        return checked.ok ? { value: look, problems: [] } : { problems: findingLines(checked.findings) };
      }, 12_000);
      render.look = value;
      await persist();
    }
    live.job.phase = 'scenes';
    const recipe = render.look;
    const recipeKeys = (part: string) => new Set(Object.keys(((recipe as Record<string, Record<string, unknown>>)[part]) ?? {}));

    const port = async (d: WebglDrawing) => {
      const f = frames(d.id);
      const { value, repairs } = await ask<Omit<WebglScene, 'hash' | 'at' | 'repairs'>>([
        { role: 'system', content: system },
        { role: 'user', content: scenePrompt(m, d, { look: recipe, ask: req.ask, at: f.at }), ...(f.frames.length && { images: f.frames.map(picture) }) },
      ], raw => {
        const r = raw as { scene?: unknown; add?: WebglRecipeAdditions; gaps?: unknown };
        if (!r?.scene || typeof r.scene !== 'object') return { problems: ['The reply has no "scene" object.'] };
        // What the job decides, not the model: which drawing, which recipe, the frame and the length.
        const scene = { ...(r.scene as object), schemaVersion: SCHEMA_VERSION, id: slug(d.id, 60) || 'scene', look: m.recipeId, frame: { width: 1600, height: 900 }, duration: d.d };
        const add = r.add && typeof r.add === 'object' && Object.values(r.add).some(x => x && Object.keys(x).length) ? r.add : undefined;
        const problems: string[] = [];
        for (const part of ['palette', 'materials', 'shadows', 'textStyles'] as const) {
          const own = recipeKeys(part);
          for (const name of Object.keys(add?.[part] ?? {})) if (own.has(name)) problems.push(`$.add.${part}.${name}: the look has "${name}" already; use it, or add yours under a new name.`);
        }
        const look = validateLook(withAdditions(recipe, add));
        if (!look.ok) problems.push(...findingLines(look.findings, add ? 'look with "add": ' : ''));
        else {
          const checked = validateScene(scene, look.value);
          if (!checked.ok) problems.push(...findingLines(checked.findings));
        }
        const gaps = Array.isArray(r.gaps) ? r.gaps.filter((g): g is string => typeof g === 'string' && !!g.trim()).map(g => g.trim().slice(0, 400)).slice(0, 40) : [];
        return { value: { scene, ...(add && { add }), gaps }, problems };
      }, 24_000);
      render.scenes[d.id] = { ...value, hash: codeHash(m.style, d.code), at: Date.now(), repairs };
      live.job.done.push(d.id);
      await persist();
    };

    const queue = m.drawings.filter(d => ids.includes(d.id));
    const worker = async () => {
      for (let d = queue.shift(); d; d = queue.shift()) {
        if (signal.aborted) return;
        live.job.drawing.push(d.id);
        try { await port(d); } catch (e) {
          if (signal.aborted) return;
          const failure = { scene: d.id, error: explainFailure((e as Error).message) };
          live.job.failed.push(failure);
          render.failed.push(failure);
          await persist();
        } finally { live.job.drawing = live.job.drawing.filter(x => x !== d!.id); }
      }
    };
    await Promise.all(Array.from({ length: Math.min(AT_ONCE[req.engine] ?? 1, queue.length) }, worker));
    if (signal.aborted) throw Object.assign(new Error('Stopped.'), { name: 'AbortError' });
  };

  hold(run().then(
    () => { render.state = Object.keys(render.scenes).length ? 'done' : 'failed'; if (render.state === 'failed') render.error = 'No drawing could be ported.'; },
    e => {
      render.state = signal.aborted ? 'stopped' : 'failed';
      render.error = signal.aborted ? 'Stopped. What it saved is kept.' : explainFailure((e as Error).message);
    },
  ).then(async () => {
    render.seconds = (Date.now() - live.started) / 1000;
    await persist().catch(e => console.error(`WebGL rerender ${render.id} could not be saved: ${(e as Error).message}`));
    jobs.delete(key);
  }));
  return publicJob(live);
}
