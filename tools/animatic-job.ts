// Drawing a storyboard's 2D animatic in the dev server, so it carries on when the page closes. The chosen engine
// writes the style (palette, look, background, helpers) on the motion kit, then each scene, a few at a time. Each
// piece is run in a sandbox (animatic-check.ts) and sent back with what failed until it runs, and every scene is
// saved into the storyboard as soon as it does, so the page fills in while the rest are drawn. One run per storyboard.
//
// A drawing is the mock: plain and schematic, whatever the art direction says, since the look is chosen later.
// A restyle produces it in the art direction and keeps the blocking: the style is written again from the art
// direction, its parts and the look references, and must still run every scene as it is; then the scenes are
// revised in it from their own code (or not at all, for the style alone).
import type { AnimaticDone, AnimaticJob, AnimaticRequest, AnimaticStatus, ShotEngine } from '../src/storyboard/api.ts';
import { ANIMATIC_SYSTEM, extractCode, lookStamp, repairCodePrompt, scenePrompt, stylePrompt, transitionOf } from '../src/storyboard/animatic.ts';
import { animaticMuted, beatsOf, durationOf, type Animatic, type StoryboardDoc } from '../src/storyboard/types.ts';
import type { ChatClient, ChatMessage } from '../src/agents/ollama.ts';
import { OllamaClient } from '../src/agents/ollama.ts';
import type { ClaudeEffort } from '../src/agents/claude.ts';
import type { CodexEffort } from '../src/agents/codex.ts';
import { checkAnimaticCode, probeTimes, type CodeCheck } from './animatic-check.ts';
import { NodeClaudeClient } from './claude-cli.ts';
import { NodeCodexClient } from './codex-cli.ts';
import { NodeGeminiClient } from './gemini-cli.ts';
import { readRef } from './shot-agent.ts';
import { updateStoryboard } from './storyboard-store.ts';
import { hold } from './busy.ts';

/** Replies sent back with what failed before a piece is given up on. */
const REPAIRS = 2;
/** Look references a scene being restyled sees; the style sees them all. */
const SCENE_REFS = 2;
/** Scenes drawn at once: a local model has one GPU. */
const AT_ONCE: Record<ShotEngine, number> = { claude: 3, 'claude-docker': 3, codex: 3, gemini: 3, ollama: 1 };

interface Live extends AnimaticJob { controller: AbortController; cost: number }

const jobs = new Map<string, Live>();
const lasts = new Map<string, AnimaticDone>();

const publicJob = ({ controller: _, cost: __, ...j }: Live): AnimaticJob => ({ ...j, drawing: [...j.drawing], done: [...j.done], failed: [...j.failed] });
const strip = ({ previous: _, ...a }: Animatic): Omit<Animatic, 'previous'> => a;

function clientFor(engine: ShotEngine, effort?: string): ChatClient {
  if (engine === 'claude') return new NodeClaudeClient((effort ?? 'medium') as ClaudeEffort);
  if (engine === 'claude-docker') return new NodeClaudeClient((effort ?? 'medium') as ClaudeEffort, true);
  // Code comes back in a fenced block, not as JSON.
  if (engine === 'codex') return new NodeCodexClient((effort ?? 'medium') as CodexEffort, false);
  if (engine === 'gemini') return new NodeGeminiClient(false);
  return new OllamaClient(process.env.OLLAMA_URL ?? 'http://127.0.0.1:11434');
}

export interface AnimaticJobInput extends Omit<AnimaticRequest, 'board'> {
  doc: StoryboardDoc;
  /** The engine's client, replaceable by a scripted one in tests. */
  client?: ChatClient;
  /** Told whenever the storyboard is saved with more of the animatic. */
  onSaved?(board: string): void;
}

export function startAnimaticJob(input: AnimaticJobInput): AnimaticJob {
  const { doc } = input, before = doc.animatic, direction = input.direction?.trim() ?? '';
  if (jobs.has(doc.id)) throw Object.assign(new Error('Its 2D animatic is already being drawn. Wait for it or stop it.'), { status: 409 });
  // There is a look to redo once there is an animatic: the model's, or a hand-made one seen in its frames. Only
  // the model's runs on a style, so a hand-made one is restyled scene by scene. Before either, it is a first drawing.
  const drawn = input.blocking ?? {};
  const relook = before?.style ? input.restyle : Object.keys(drawn).length && input.restyle ? 'scenes' : undefined;
  const whole = relook === 'style' || !input.scenes?.length;
  const ids = relook === 'style' ? [] : whole ? doc.scenes.map(s => s.id) : doc.scenes.filter(s => input.scenes!.includes(s.id)).map(s => s.id);
  // Scenes are drawn in a style: one that has none gets one first.
  const restyle = whole || !before?.style;
  const current: Live = {
    id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, board: doc.id, engine: input.engine, model: input.model,
    started: Date.now(), phase: restyle ? 'style' : 'scenes', restyle, ...(relook && { relook }), scenes: ids, drawing: [], done: [], failed: [], repairs: 0,
    controller: new AbortController(), cost: 0,
  };
  jobs.set(doc.id, current);
  lasts.delete(doc.id);
  const client = input.client ?? clientFor(input.engine, input.effort);
  const meta = { at: Date.now(), engine: input.engine, model: input.model, ...(direction && { direction }) };
  const finish = (done: Omit<AnimaticDone, 'id' | 'board' | 'finished' | 'seconds' | 'drawn' | 'failed'>) => {
    lasts.set(doc.id, { id: current.id, board: doc.id, finished: Date.now(), seconds: (Date.now() - current.started) / 1000, drawn: current.done.length, failed: [...current.failed], ...(current.cost && { cost: current.cost }), ...(relook && { relook }), ...done });
    jobs.delete(doc.id);
  };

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

  // The run's first save keeps the animatic as it was, to go back to. Saves run one after another, so the flag
  // is read and set inside the update.
  let kept = false;
  const save = (change: (a: Animatic) => Animatic) => updateStoryboard(doc.id, board => {
    if (!board) throw new Error(`The storyboard "${doc.id}" is gone.`);
    // What a model writes here is code: the animatic is no longer a sketch compiled from mock plans.
    const now = board.animatic, { compiled: _compiled, ...next } = change(now ?? { style: '', scenes: {}, ...meta });
    if (kept) return { ...board, animatic: next };
    kept = true;
    const { previous: _, ...fresh } = next;
    return { ...board, animatic: now?.style ? { ...fresh, previous: strip(now) } : fresh };
  }).then(() => input.onSaved?.(doc.id));

  /** Scene `index` drawn at the moments worth checking, with `style`. */
  const checkScene = (style: string, code: string, index: number) => {
    const scene = doc.scenes[index], d = durationOf(scene);
    return checkAnimaticCode(style, code, transitionOf(scene), d, probeTimes(d, beatsOf(scene).map(([t]) => t)));
  };
  /**
   * A style on its own, and, when the look is redone, with every scene as it is: they run on it until each is
   * revised, or for good when only the style is redone.
   */
  const checkStyle = (code: string): CodeCheck => {
    const own = checkAnimaticCode(code, null, 'cut', 6, [0, 1.7, 5]);
    if (!relook || own.errors.length) return own;
    const broken = doc.scenes.flatMap((s, i) => {
      const scene = before?.scenes[s.id];
      const { errors } = scene ? checkScene(code, scene, i) : { errors: [] };
      return errors.length ? [`Scene ${s.id}, which runs on this style as it is, fails with it: ${errors[0]}`] : [];
    });
    return { errors: broken.slice(0, 6), warnings: own.warnings };
  };

  hold((async () => {
    const system: ChatMessage = { role: 'system', content: ANIMATIC_SYSTEM };
    // The look references go along as pictures when the look is produced: all of them where the style sets it, a
    // few where a scene is restyled. The mock has no look.
    const refs = relook ? (await Promise.all((doc.look?.refs ?? []).map(readRef))).filter(r => r !== null) : [];
    const pictures = (n: number) => refs.length ? { images: refs.slice(0, n).map(r => r.bytes.toString('base64')) } : {};
    let style = before?.style ?? '';
    if (restyle) {
      const prompt = stylePrompt({ doc, direction, current: before?.style && (direction || relook) ? before.style : undefined, pictures: refs.length, ...(relook && { restyle: relook }) });
      style = await write([system, { role: 'user', content: prompt, ...pictures(refs.length) }], checkStyle, 12_000);
      // A new style starts the scenes over: they were drawn with the old one's helpers. A new look keeps them:
      // the style was checked to run them.
      await save(a => ({ ...a, ...meta, style, scenes: whole && !relook ? {} : a.scenes, kind: relook ? 'look' : 'mock', look: relook ? lookStamp(doc) : '' }));
    }
    current.phase = 'scenes';
    const queue = [...ids];
    const one = async (id: string) => {
      const index = doc.scenes.findIndex(s => s.id === id);
      current.drawing.push(id);
      try {
        // A new look keeps the scene's blocking, and so does a change asked for: both revise it from what it was.
        // Otherwise it is drawn afresh.
        const was = relook || direction ? before?.scenes[id] : undefined;
        // A scene with no code to revise keeps the blocking of its frames as drawn now (the hand-made animatic).
        const seen = relook && !was ? drawn[id] : undefined;
        const looks = relook ? refs.slice(0, SCENE_REFS) : [];
        const prompt = scenePrompt({ doc, index, style, direction, current: was, keepBlocking: !!relook && !!was, ...(seen && { frames: seen.at }), refs: looks.length, muted: animaticMuted(doc), styled: !!relook });
        const images = [...(seen?.frames ?? []).map(f => f.replace(/^data:image\/\w+;base64,/, '')), ...looks.map(r => r.bytes.toString('base64'))];
        const code = await write([system, { role: 'user', content: prompt, ...(images.length && { images }) }], c => checkScene(style, c, index), 10_000);
        await save(a => ({ ...a, ...(!restyle && meta), scenes: { ...a.scenes, [id]: code } }));
        current.done.push(id);
      } catch (e) {
        if (current.controller.signal.aborted) throw e;
        current.failed.push({ scene: id, error: (e as Error).message });
      } finally {
        current.drawing = current.drawing.filter(x => x !== id);
      }
    };
    await Promise.all(Array.from({ length: Math.min(AT_ONCE[input.engine], queue.length) }, async () => {
      for (let id = queue.shift(); id; id = queue.shift()) await one(id);
    }));
    finish(current.done.length || !ids.length ? { ok: true } : { ok: false, error: 'No scene could be drawn.' });
  })().catch(e => finish({ ok: false, error: current.controller.signal.aborted ? 'Stopped.' : (e as Error).message })));
  return publicJob(current);
}

export function cancelAnimaticJob(board: string) {
  const job = jobs.get(board);
  if (!job) return false;
  job.controller.abort();
  return true;
}

export function animaticJobStatus(board: string): AnimaticStatus {
  const job = jobs.get(board);
  return { job: job ? publicJob(job) : null, last: lasts.get(board) ?? null };
}

/** Swap the animatic for the one before the last run; this one becomes the one to go back to. */
export function restoreAnimatic(board: string) {
  if (jobs.has(board)) throw Object.assign(new Error('Its 2D animatic is being drawn. Stop it first.'), { status: 409 });
  return updateStoryboard(board, doc => {
    if (!doc) throw Object.assign(new Error(`No storyboard "${board}".`), { status: 404 });
    const a = doc.animatic;
    if (!a?.previous) throw Object.assign(new Error('There is no earlier animatic to go back to.'), { status: 404 });
    return { ...doc, animatic: { ...a.previous, previous: strip(a) } };
  });
}

