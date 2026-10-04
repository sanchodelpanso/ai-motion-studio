// Sketching a storyboard's mock in the API process, so it carries on when the page closes. A cheap model writes a
// few scenes' mock plans to a call (src/storyboard/mock-plan.ts); each plan is checked, sent back once with what
// was wrong, compiled, run in the sandbox and saved into the storyboard as soon as it lands, so the board fills in
// while the rest are planned. One run per storyboard; scenes edited while it runs are sketched again after it.
import type { MockDone, MockJob, MockRequest, ShotEngine } from '../src/storyboard/api.ts';
import { transitionOf } from '../src/storyboard/animatic.ts';
import { extractJson } from '../src/storyboard/generate.ts';
import { MOCK_STYLE, MOCK_SYSTEM, checkMockScene, compileMockScene, contentHash, mockPrompt, mockRepairPrompt, staleScenes, type MockScene } from '../src/storyboard/mock-plan.ts';
import { beatsOf, durationOf, type Animatic, type MockPlanEntry, type StoryboardDoc } from '../src/storyboard/types.ts';
import type { ChatClient, ChatMessage } from '../src/agents/ollama.ts';
import { OllamaClient } from '../src/agents/ollama.ts';
import type { ClaudeEffort } from '../src/agents/claude.ts';
import type { CodexEffort } from '../src/agents/codex.ts';
import { checkAnimaticCode, probeTimes } from './animatic-check.ts';
import { hold } from './busy.ts';
import { NodeClaudeClient } from './claude-cli.ts';
import { NodeCodexClient } from './codex-cli.ts';
import { explainFailure } from './limits.ts';
import { readStoryboard, updateStoryboard } from './storyboard-store.ts';

/** What sketches by default: fast and cheap, since a scene is sketched again whenever it changes. */
export const MOCK_ENGINE = { engine: 'claude' as ShotEngine, model: 'sonnet', effort: 'low' };
/** Replies sent back with what was wrong before a scene is given up on. */
const REPAIRS = 1;
/** Scenes planned in one call, and calls at once. */
const PER_CALL = 6, AT_ONCE = 2;

interface Live extends MockJob { controller: AbortController; cost: number }

/** A scene's sketch: its plan, the code compiled from it, and what in it still overlaps. */
interface Sketched { plan: MockScene; code: string; issues: string[] }

const jobs = new Map<string, Live>();
const lasts = new Map<string, MockDone>();
/** Boards with scenes edited while their run was going: their stale scenes are sketched when it ends. */
const pending = new Set<string>();

const publicJob = ({ controller: _, cost: __, ...j }: Live): MockJob => ({ ...j, drawing: [...j.drawing], done: [...j.done], failed: [...j.failed] });
const strip = ({ previous: _, ...a }: Animatic): Omit<Animatic, 'previous'> => a;
const fail = (status: number, message: string) => Object.assign(new Error(message), { status });

function clientFor(engine: ShotEngine, effort?: string): ChatClient {
  if (engine === 'claude') return new NodeClaudeClient((effort ?? 'low') as ClaudeEffort);
  if (engine === 'codex') return new NodeCodexClient((effort ?? 'low') as CodexEffort);
  return new OllamaClient(process.env.OLLAMA_URL ?? 'http://127.0.0.1:11434');
}

/** Whether a board's animatic can take sketched scenes: it has none, or it is a sketch itself. */
const sketchable = (doc: StoryboardDoc) => !doc.animatic?.style || !!doc.animatic.compiled;

export interface MockJobInput extends MockRequest {
  doc: StoryboardDoc;
  engine?: ShotEngine;
  model?: string;
  effort?: string;
  /** The engine's client, replaceable by a scripted one. */
  client?: ChatClient;
  /** Told whenever the storyboard is saved with more of the sketch. */
  onSaved?(board: string): void;
}

export function startMockJob(input: MockJobInput): MockJob {
  const { doc } = input, engine = input.engine ?? MOCK_ENGINE.engine, model = input.model ?? MOCK_ENGINE.model, effort = input.effort ?? MOCK_ENGINE.effort;
  if (jobs.has(doc.id)) throw fail(409, 'Its sketch is already being drawn. Wait for it or stop it.');
  const ids = input.stale ? staleScenes(doc).map(s => s.id) : input.scenes?.length ? doc.scenes.filter(s => input.scenes!.includes(s.id)).map(s => s.id) : doc.scenes.map(s => s.id);
  // Scenes sketched into an animatic drawn in code would draw in its style: the whole board is sketched instead.
  if (ids.length < doc.scenes.length && !sketchable(doc)) throw fail(409, 'This board\'s animatic was drawn in code or in its look: sketch the whole board to replace it.');
  const direction = input.direction?.trim() ?? '';
  const current: Live = {
    id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, board: doc.id, engine, model,
    started: Date.now(), scenes: ids, drawing: [], done: [], failed: [], repairs: 0, controller: new AbortController(), cost: 0,
  };
  jobs.set(doc.id, current);
  lasts.delete(doc.id);
  const client = input.client ?? clientFor(engine, effort);
  const finish = (done: Pick<MockDone, 'ok' | 'error'>) => {
    lasts.set(doc.id, { id: current.id, board: doc.id, finished: Date.now(), seconds: (Date.now() - current.started) / 1000, drawn: current.done.length, failed: [...current.failed], ...(current.cost && { cost: current.cost }), ...done });
    jobs.delete(doc.id);
    if (pending.delete(doc.id)) sketchStale(doc.id, input.onSaved);
  };

  // The run's first save keeps the animatic as it was, to go back to; saves run one after another.
  let kept = false;
  const save = (done: Record<string, Sketched>) => updateStoryboard(doc.id, board => {
    if (!board) throw new Error(`The storyboard "${doc.id}" is gone.`);
    const now = board.animatic, at = Date.now();
    const keep = !kept && !!now?.style;
    kept = true;
    // Scenes join a sketch; anything else (none yet, or one drawn in code) is replaced by one.
    const base = now?.compiled ? now : undefined;
    const animatic: Animatic = {
      style: MOCK_STYLE, kind: 'mock', compiled: true, look: '', at, engine, model,
      scenes: { ...base?.scenes, ...Object.fromEntries(Object.entries(done).map(([id, d]) => [id, d.code])) },
      ...(keep ? { previous: strip(now!) } : base?.previous && { previous: base.previous }),
    };
    const entries: Record<string, MockPlanEntry> = Object.fromEntries(Object.entries(done).map(([id, d]) => [id, { plan: d.plan, hash: contentHash(doc.scenes.find(s => s.id === id)!), at, ...(d.issues.length && { issues: d.issues }) }]));
    return { ...board, animatic, mockPlan: { ...board.mockPlan, engine, model, effort, at, scenes: { ...board.mockPlan?.scenes, ...entries } } };
  }).then(() => input.onSaved?.(doc.id));

  /**
   * One call's scenes: planned, checked, compiled and saved. The ones that fail are sent back once, and so are the
   * ones whose things overlap; a scene whose overlaps outlast that is kept as it was, with them as its issues.
   */
  const sketch = async (chunk: string[]) => {
    current.drawing.push(...chunk);
    try {
      let messages: ChatMessage[] = [{ role: 'system', content: MOCK_SYSTEM }, { role: 'user', content: mockPrompt(doc, chunk, direction) }];
      let todo = chunk;
      const crowded: Record<string, Sketched> = {};
      for (let attempt = 0; ; attempt++) {
        const reply = await client.chat({ model, messages, signal: current.controller.signal, temperature: 0.4, numCtx: 32_768, numPredict: 16_000 });
        current.cost += reply.cost ?? 0;
        const problems: Record<string, string[]> = {}, ok: Record<string, Sketched> = {};
        let planned: Record<string, unknown> = {};
        try {
          const raw = extractJson(reply.content) as { scenes?: unknown };
          planned = raw.scenes && typeof raw.scenes === 'object' && !Array.isArray(raw.scenes) ? raw.scenes as Record<string, unknown> : {};
        } catch (e) { for (const id of todo) problems[id] = [(e as Error).message]; }
        for (const id of todo) {
          if (problems[id]) continue;
          const scene = doc.scenes.find(s => s.id === id)!;
          if (!(id in planned)) { problems[id] = ['It is missing from the reply.']; continue; }
          const check = checkMockScene(planned[id], scene, doc.legend);
          if (!check.plan) { problems[id] = check.errors; continue; }
          const code = compileMockScene(check.plan, doc.legend), d = durationOf(scene);
          // The compiler's code always runs; this catches a plan it draws wrongly before anyone sees it.
          const run = checkAnimaticCode(MOCK_STYLE, code, transitionOf(scene), d, probeTimes(d, beatsOf(scene).map(([t]) => t)));
          if (run.errors.length) { problems[id] = run.errors.map(e => `Drawing it failed: ${e}`); continue; }
          const made = { plan: check.plan, code, issues: check.layout };
          // Overlaps go back while there is a repair left; the plan is kept in case the repair is worse.
          if (check.layout.length && attempt < REPAIRS) { problems[id] = check.layout; crowded[id] = made; continue; }
          ok[id] = made;
        }
        const left = Object.keys(problems);
        if (attempt >= REPAIRS) for (const id of left) if (crowded[id]) { ok[id] = crowded[id]; delete problems[id]; }
        if (Object.keys(ok).length) { await save(ok); current.done.push(...Object.keys(ok)); }
        if (!Object.keys(problems).length) return;
        if (attempt >= REPAIRS) { for (const id of Object.keys(problems)) current.failed.push({ scene: id, error: problems[id].slice(0, 2).join(' ') }); return; }
        current.repairs++;
        messages = [...messages, { role: 'assistant', content: reply.content }, { role: 'user', content: mockRepairPrompt(Object.fromEntries(left.map(id => [id, problems[id]]))) }];
        todo = left;
      }
    } finally {
      current.drawing = current.drawing.filter(x => !chunk.includes(x));
    }
  };

  hold((async () => {
    const chunks: string[][] = [];
    for (let i = 0; i < ids.length; i += PER_CALL) chunks.push(ids.slice(i, i + PER_CALL));
    await Promise.all(Array.from({ length: Math.min(AT_ONCE, chunks.length) }, async () => {
      for (let chunk = chunks.shift(); chunk; chunk = chunks.shift()) await sketch(chunk);
    }));
    finish(current.done.length || !ids.length ? { ok: true } : { ok: false, error: 'No scene could be sketched.' });
  })().catch(e => finish({ ok: false, error: current.controller.signal.aborted ? 'Stopped.' : explainFailure((e as Error).message) })));
  return publicJob(current);
}

/**
 * Sketch the scenes of `board` whose sketch is missing or out of date, after an edit: now, or when the run going
 * on it ends. A board whose animatic was drawn in code or produced in its look keeps it; its scenes say they changed.
 */
export function sketchStale(board: string, onSaved?: (board: string) => void) {
  if (jobs.has(board)) { pending.add(board); return; }
  readStoryboard(board).then(doc => {
    if (sketchable(doc) && staleScenes(doc).length) startMockJob({ doc, stale: true, ...(onSaved && { onSaved }) });
  }).catch(e => console.warn(`Sketching the changed scenes of "${board}" did not start: ${(e as Error).message}`));
}

/** A scene's mock plan fixed by hand: checked, compiled and saved, and kept until the scene itself changes. */
export async function saveMockScene(board: string, sceneId: string, raw: unknown, expected: { revision: number; at: number; hash: string }): Promise<StoryboardDoc> {
  if (jobs.has(board)) throw fail(409, 'Its sketch is being drawn. Wait for it or stop it first.');
  const doc = await readStoryboard(board), scene = doc.scenes.find(s => s.id === sceneId);
  if (!scene) throw fail(404, `No scene "${sceneId}" in "${board}".`);
  if (!sketchable(doc)) throw fail(409, 'This board\'s animatic was drawn in code or in its look: sketch the whole board first.');
  const check = checkMockScene(raw, scene, doc.legend);
  if (!check.plan) throw fail(422, check.errors.slice(0, 6).join(' '));
  const plan = check.plan, code = compileMockScene(plan, doc.legend), d = durationOf(scene), issues = check.layout;
  const run = checkAnimaticCode(MOCK_STYLE, code, transitionOf(scene), d, probeTimes(d, beatsOf(scene).map(([t]) => t)));
  if (run.errors.length) throw fail(422, `Drawing it failed: ${run.errors[0]}`);
  const saved = await updateStoryboard(board, now => {
    if (!now) throw fail(404, `No storyboard "${board}".`);
    const currentScene = now.scenes.find(s => s.id === sceneId), before = now.mockPlan?.scenes[sceneId];
    if (jobs.has(board) || !sketchable(now) || !currentScene || !before || (now.review?.revision ?? 0) !== expected.revision
      || before.at !== expected.at || before.hash !== expected.hash || contentHash(currentScene) !== expected.hash
      || JSON.stringify(doc.legend) !== JSON.stringify(now.legend)) throw fail(409, 'The scene or its sketch changed. Reload the mock plan before saving your fix.');
    if (JSON.stringify(before.plan) === JSON.stringify(plan)) return now;
    const at = Math.max(Date.now(), before.at + 1), a = now.animatic!;
    // A hand fix is kept even when things in it still overlap: they show as its issues.
    const entry: MockPlanEntry = { plan, hash: expected.hash, at, hand: true, ...(issues.length && { issues }) };
    const review = now.review ? { ...now.review } : undefined;
    if (review) delete review.accepted;
    return {
      ...now, animatic: { ...a, scenes: { ...a.scenes, [sceneId]: code } },
      ...(review && { review }),
      mockPlan: { ...now.mockPlan!, at, scenes: { ...now.mockPlan!.scenes, [sceneId]: entry },
        corrections: [...(now.mockPlan?.corrections ?? []), { scene: sceneId, revision: expected.revision, at, before: before.plan, after: plan }] },
    };
  });
  return saved.doc;
}

export function cancelMockJob(board: string) {
  const job = jobs.get(board);
  if (!job) return false;
  pending.delete(board);
  job.controller.abort();
  return true;
}

export const mockJobStatus = (board: string) => {
  const job = jobs.get(board);
  return { job: job ? publicJob(job) : null, last: lasts.get(board) ?? null };
};
