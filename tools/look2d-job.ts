// Drawing a storyboard in a look, in 2D, in the API process so it carries on when the page closes. It is how the
// look library draws its showcase (a style written in the look, then each scene revised in it keeping its
// blocking), but on this video's own scenes, from its mock. A try draws a few scenes in a look, to compare looks
// by; the look the video is produced in is drawn scene by scene or whole, and its scenes connected so the cuts
// read as one video. Every piece is run in the sandbox and sent back with what failed until it runs, and every
// scene is saved as soon as it is drawn. The mock is left as it is: it stays the blocking for 2D and 3D alike.
import type { Look2DDone, Look2DJob, Look2DRequest, ShotEngine } from '../src/storyboard/api.ts';
import { ANIMATIC_SYSTEM, connectPrompt, extractCode, repairCodePrompt, scenePrompt, stylePrompt, transitionOf } from '../src/storyboard/animatic.ts';
import { contentHash } from '../src/storyboard/mock-plan.ts';
import { beatsOf, durationOf, type Look2D, type Look2DScene, type StoryboardDoc } from '../src/storyboard/types.ts';
import type { MockObject } from '../src/storyboard/mock-plan.ts';
import type { ChatClient, ChatMessage } from '../src/agents/ollama.ts';
import { OllamaClient } from '../src/agents/ollama.ts';
import type { ClaudeEffort } from '../src/agents/claude.ts';
import type { CodexEffort } from '../src/agents/codex.ts';
import { checkAnimaticCode, probeTimes, type CodeCheck } from './animatic-check.ts';
import { hold } from './busy.ts';
import { NodeClaudeClient } from './claude-cli.ts';
import { NodeCodexClient } from './codex-cli.ts';
import { explainFailure } from './limits.ts';
import { readLibraryLook, versionOf } from './look-library-store.ts';
import { readRef } from './shot-agent.ts';
import { updateStoryboard } from './storyboard-store.ts';

/** Replies sent back with what failed before a piece is given up on. */
const REPAIRS = 2;
/** Look references a scene sees; the style sees them all. */
const SCENE_REFS = 2;
const AT_ONCE: Record<ShotEngine, number> = { claude: 3, codex: 3, ollama: 1 };
/** Tries a storyboard keeps, besides the one it is produced in. */
const KEEP = 8;

interface Live extends Look2DJob { controller: AbortController; cost: number }

const jobs = new Map<string, Live>();
const lasts = new Map<string, Look2DDone>();

const publicJob = ({ controller: _, cost: __, ...j }: Live): Look2DJob => ({ ...j, drawing: [...j.drawing], done: [...j.done], failed: [...j.failed] });
const fail = (status: number, message: string) => Object.assign(new Error(message), { status });
const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const picture = (dataUrl: string) => dataUrl.replace(/^data:image\/\w+;base64,/, '');

function clientFor(engine: ShotEngine, effort?: string): ChatClient {
  if (engine === 'claude') return new NodeClaudeClient((effort ?? 'medium') as ClaudeEffort);
  // Code comes back in a fenced block, not as JSON.
  if (engine === 'codex') return new NodeCodexClient((effort ?? 'medium') as CodexEffort, false);
  return new OllamaClient(process.env.OLLAMA_URL ?? 'http://127.0.0.1:11434');
}

/**
 * The video's recurring things, by what each stands for in its mock plans (or, in a plan from before things said
 * what they stand for, by what they are), for a look to decide once how it depicts them.
 */
function thingsOf(doc: StoryboardDoc): string[] {
  const seen = new Map<string, string>();
  const name = (o: MockObject) => o.means?.trim() || (o.kind === 'arrow' ? '' : `${o.kind}${o.text ? ` "${o.text}"` : o.items ? ` of ${o.items.length}` : o.icon ? ` (${o.icon})` : ''}`);
  for (const s of doc.scenes) for (const o of doc.mockPlan?.scenes[s.id]?.plan.objects ?? []) {
    const n = name(o);
    if (n && !seen.has(n.toLowerCase())) seen.set(n.toLowerCase(), n);
  }
  return [...seen.values()].slice(0, 16);
}

/** The storyboard as the prompts read it in the look: its words, pictures and parts in place of its own. */
const inLook = (doc: StoryboardDoc, l: Pick<Look2D, 'notes' | 'refs' | 'spec'>): StoryboardDoc => ({ ...doc, look: { notes: l.notes, refs: l.refs, ...(l.spec && { spec: l.spec }) } });

export interface Look2DJobInput extends Look2DRequest {
  doc: StoryboardDoc;
  client?: ChatClient;
}

export async function startLook2DJob(input: Look2DJobInput): Promise<Look2DJob> {
  const { doc } = input;
  if (jobs.has(doc.id)) throw fail(409, 'A look is already being drawn for this storyboard. Wait for it or stop it.');
  const ids = doc.scenes.filter(s => input.scenes.includes(s.id)).map(s => s.id);
  if (!ids.length) throw fail(400, 'Pick the scenes to draw.');
  const kind: Look2DJob['kind'] = input.connect ? 'connect' : input.look ? 'draw' : 'try';

  // The look it draws in: one drawn already, or a new try in a library look or the storyboard's art direction.
  let look: Look2D, reference: string | undefined;
  if (input.look) {
    const found = doc.looks2d?.find(l => l.id === input.look);
    if (!found) throw fail(404, 'That look is gone from this storyboard. Reload the page.');
    look = found;
  } else if (input.source?.library) {
    const lib = await readLibraryLook(input.source.library.look), v = versionOf(lib, input.source.library.version);
    look = { id: newId(), name: lib.name, library: { look: lib.id, version: v.id }, notes: v.notes, refs: [...v.refs], ...(v.spec && { spec: v.spec }), staging: input.staging ?? 'free', style: '', scenes: {}, at: Date.now(), engine: input.engine, model: input.model };
    reference = v.sketch?.style;
  } else {
    const own = doc.look;
    if (!own?.notes.trim() && !own?.refs.length && !own?.spec) throw fail(400, 'Write an art direction or add look references first, or pick a look from the library.');
    look = { id: newId(), name: 'Art direction', notes: own.notes, refs: [...own.refs], ...(own.spec && { spec: own.spec }), staging: input.staging ?? 'free', style: '', scenes: {}, at: Date.now(), engine: input.engine, model: input.model };
  }
  if (kind !== 'try' && !look.style) throw fail(409, 'This look has no style yet: try it first.');
  if (kind === 'connect') {
    const missing = ids.filter(id => { const i = doc.scenes.findIndex(s => s.id === id); return i < 1 || !look.scenes[id] || !look.scenes[doc.scenes[i - 1].id]; });
    if (missing.length) throw fail(400, `To connect a scene, it and the scene before it must be drawn in this look first (${missing.join(', ')}).`);
  }

  const current: Live = {
    id: newId(), board: doc.id, look: look.id, name: look.name, kind, engine: input.engine, model: input.model, started: Date.now(),
    phase: kind === 'try' ? 'style' : 'scenes', scenes: ids, drawing: [], done: [], failed: [], repairs: 0, controller: new AbortController(), cost: 0,
  };
  jobs.set(doc.id, current);
  lasts.delete(doc.id);
  const client = input.client ?? clientFor(input.engine, input.effort);
  const direction = input.direction?.trim() ?? '';
  const lookDoc = inLook(doc, look), staging = look.staging ?? 'keep';

  const finish = (done: Pick<Look2DDone, 'ok' | 'error'>) => {
    lasts.set(doc.id, { id: current.id, board: doc.id, look: look.id, kind, finished: Date.now(), seconds: (Date.now() - current.started) / 1000, drawn: current.done.length, failed: [...current.failed], ...(current.cost && { cost: current.cost }), ...done });
    jobs.delete(doc.id);
  };
  /** Change this look on the storyboard as it is now; a try is added the first time, and old tries let go. */
  const save = (change: (l: Look2D) => Look2D) => updateStoryboard(doc.id, board => {
    if (!board) throw new Error(`The storyboard "${doc.id}" is gone.`);
    const all = board.looks2d ?? [], was = all.find(l => l.id === look.id);
    if (!was && kind !== 'try') throw new Error('This look was deleted while it was being drawn.');
    const next = change(was ?? look), rest = all.filter(l => l.id !== look.id);
    const kept = [next, ...rest].filter((l, k) => k < KEEP || l.id === board.look2d);
    return { ...board, looks2d: kept };
  });

  /** Ask for code until it runs: errors are always sent back, warnings while there are repairs left. */
  const write = async (messages: ChatMessage[], check: (code: string) => CodeCheck, numPredict: number) => {
    for (let attempt = 0; ; attempt++) {
      const reply = await client.chat({ model: input.model, messages, signal: current.controller.signal, temperature: 0.6, numCtx: 32_768, numPredict });
      current.cost += reply.cost ?? 0;
      const code = extractCode(reply.content);
      const { errors, warnings } = code ? check(code) : { errors: ['The reply has no code in it.'], warnings: [] };
      if (!errors.length && (!warnings.length || attempt >= REPAIRS)) return code;
      if (attempt >= REPAIRS) throw new Error(errors.slice(0, 2).join(' '));
      current.repairs++;
      messages = [...messages, { role: 'assistant', content: reply.content }, { role: 'user', content: repairCodePrompt([...errors, ...warnings]) }];
    }
  };
  const checkScene = (style: string, code: string, index: number) => {
    const scene = doc.scenes[index], d = durationOf(scene);
    return checkAnimaticCode(style, code, transitionOf(scene), d, probeTimes(d, beatsOf(scene).map(([t]) => t)));
  };
  /** A style on its own, and with the mock's scenes, which the scenes not drawn in the look yet run on. */
  const checkStyle = (code: string): CodeCheck => {
    const own = checkAnimaticCode(code, null, 'cut', 6, [0, 1.7, 5]);
    if (own.errors.length) return own;
    const broken = doc.scenes.flatMap((s, i) => {
      const mock = doc.animatic?.scenes[s.id];
      const { errors } = mock ? checkScene(code, mock, i) : { errors: [] };
      return errors.length ? [`Scene ${s.id}'s mock, which runs on this style until it is drawn in the look, fails with it: ${errors[0]}`] : [];
    });
    return { errors: broken.slice(0, 6), warnings: own.warnings };
  };

  hold((async () => {
    const system: ChatMessage = { role: 'system', content: ANIMATIC_SYSTEM };
    const refs = (await Promise.all(look.refs.map(readRef))).filter(r => r !== null).map(r => r.bytes.toString('base64'));
    let style = look.style;
    if (kind === 'try') {
      const depict = staging === 'free' ? thingsOf(doc) : [];
      const prompt = stylePrompt({ doc: lookDoc, direction: direction || undefined, current: doc.animatic?.style || undefined, pictures: refs.length, restyle: 'scenes', ...(reference && { reference }), ...(depict.length && { depict }) });
      style = await write([system, { role: 'user', content: prompt, ...(refs.length && { images: refs }) }], checkStyle, 12_000);
      const made = style;
      await save(l => ({ ...l, style: made, at: Date.now(), engine: input.engine, model: input.model, failed: [] }));
    } else await save(l => ({ ...l, failed: [] }));
    current.phase = 'scenes';

    const keep = async (id: string, code: string, connected: boolean) => {
      const scene = doc.scenes.find(s => s.id === id)!;
      await save(l => {
        const was = l.scenes[id];
        const next: Look2DScene = { code, hash: contentHash(scene), at: Date.now(), ...(was && { previous: was.code }), ...((connected || (was?.connected && was.hash === contentHash(scene))) && { connected: true }) };
        return { ...l, scenes: { ...l.scenes, [id]: next } };
      });
      current.done.push(id);
    };
    const failed = async (id: string, e: unknown) => {
      if (current.controller.signal.aborted) throw e;
      const error = explainFailure((e as Error).message);
      current.failed.push({ scene: id, error });
      await save(l => ({ ...l, failed: [...(l.failed ?? []).filter(f => f.scene !== id), { scene: id, error }] }));
    };

    if (kind === 'connect') {
      // In order: each scene carries on from the one before it, which may itself have just been connected.
      let codes = { ...look.scenes };
      for (const id of ids) {
        const index = doc.scenes.findIndex(s => s.id === id), prev = doc.scenes[index - 1].id;
        current.drawing = [id];
        try {
          const prompt = connectPrompt({ doc: lookDoc, index, style, code: codes[id].code, before: codes[prev].code });
          const images = (input.frames?.[id]?.frames ?? []).slice(0, 2).map(picture);
          const code = await write([system, { role: 'user', content: prompt, ...(images.length && { images }) }], c => checkScene(style, c, index), 10_000);
          await keep(id, code, true);
          codes = { ...codes, [id]: { ...codes[id], code } };
        } catch (e) { await failed(id, e); }
        current.drawing = [];
      }
    } else {
      const queue = [...ids];
      const one = async (id: string) => {
        const index = doc.scenes.findIndex(s => s.id === id);
        current.drawing.push(id);
        try {
          // A sketched scene keeps the blocking of its mock plan; a mock drawn in code, the blocking of its code.
          const plan = doc.animatic?.compiled ? doc.mockPlan?.scenes[id]?.plan : undefined;
          const mock = !plan ? doc.animatic?.scenes[id] : undefined;
          const shown = input.frames?.[id];
          const prompt = scenePrompt({
            doc: lookDoc, index, style, direction: direction || undefined, styled: true, refs: Math.min(SCENE_REFS, refs.length),
            ...(plan && { plan: JSON.stringify(plan), stage: staging }), ...(mock && { current: mock, keepBlocking: true }),
            ...(shown?.frames.length && { frames: shown.at.slice(0, shown.frames.length) }),
          });
          const images = [...(shown?.frames ?? []).map(picture), ...refs.slice(0, SCENE_REFS)];
          const code = await write([system, { role: 'user', content: prompt, ...(images.length && { images }) }], c => checkScene(style, c, index), 10_000);
          // A scene drawn again is drawn on its own: it is no longer connected, unless it is connected again.
          await keep(id, code, false);
        } catch (e) { await failed(id, e); }
        finally { current.drawing = current.drawing.filter(x => x !== id); }
      };
      await Promise.all(Array.from({ length: Math.min(AT_ONCE[input.engine], queue.length) }, async () => {
        for (let id = queue.shift(); id; id = queue.shift()) await one(id);
      }));
    }
    await save(l => ({ ...l, cost: (l.cost ?? 0) + current.cost }));
    finish(current.done.length ? { ok: true } : { ok: false, error: kind === 'connect' ? 'No scene could be connected.' : 'No scene could be drawn in the look.' });
  })().catch(e => finish({ ok: false, error: current.controller.signal.aborted ? 'Stopped.' : explainFailure((e as Error).message) })));
  return publicJob(current);
}

export function cancelLook2DJob(board: string) {
  const job = jobs.get(board);
  if (!job) return false;
  job.controller.abort();
  return true;
}

export const look2DJobStatus = (board: string) => {
  const job = jobs.get(board);
  return { job: job ? publicJob(job) : null, last: lasts.get(board) ?? null };
};

/** Produce the video in this look from now on, or (null) in none. */
export async function useLook2D(board: string, id: string | null): Promise<StoryboardDoc> {
  return (await updateStoryboard(board, doc => {
    if (!doc) throw fail(404, `No storyboard "${board}".`);
    if (id && !doc.looks2d?.some(l => l.id === id)) throw fail(404, 'That look is gone from this storyboard. Reload the page.');
    const { look2d: _, ...rest } = doc;
    return id ? { ...rest, look2d: id } : rest;
  })).doc;
}

export async function deleteLook2D(board: string, id: string): Promise<StoryboardDoc> {
  if (jobs.get(board)?.look === id) throw fail(409, 'That look is being drawn. Stop it first.');
  return (await updateStoryboard(board, doc => {
    if (!doc) throw fail(404, `No storyboard "${board}".`);
    const { look2d, looks2d: _, ...rest } = doc, left = (doc.looks2d ?? []).filter(l => l.id !== id);
    return { ...rest, ...(left.length && { looks2d: left }), ...(look2d && look2d !== id && { look2d }) };
  })).doc;
}

/** Swap a scene's drawing in a look with the one before its last run. */
export async function restoreLook2DScene(board: string, id: string, scene: string): Promise<StoryboardDoc> {
  if (jobs.get(board)?.look === id) throw fail(409, 'That look is being drawn. Stop it first.');
  return (await updateStoryboard(board, doc => {
    if (!doc) throw fail(404, `No storyboard "${board}".`);
    const looks2d = (doc.looks2d ?? []).map(l => {
      const s = l.scenes[scene];
      if (l.id !== id) return l;
      if (!s?.previous) throw fail(404, 'There is no earlier drawing of that scene to put back.');
      const { connected: _, ...was } = s;
      return { ...l, scenes: { ...l.scenes, [scene]: { ...was, code: s.previous, previous: s.code } } };
    });
    return { ...doc, looks2d };
  })).doc;
}

