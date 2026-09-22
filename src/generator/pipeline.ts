import { compile, validateScene, type Issue, type SceneDoc } from '../engine/index.ts';
import { frameScene } from './frame.ts';
import { normalizeScene } from './normalize.ts';
import type { ChatClient, ChatMessage, ChatResult } from './ollama.ts';
import { parsePartial, parseReply } from './partial.ts';
import { GENERATION_SCHEMA, buildMessages, modelView, repairMessages, reviewMessages } from './prompt.ts';

export interface Attempt {
  n: number;
  mode: 'initial' | 'repair' | 'review';
  output: string;
  stats?: ChatResult;
  fixes: string[];
  errors: Issue[];
  problems: string[];
  ok: boolean;
}

export type Progress =
  | { type: 'attempt'; n: number; repair: boolean; mode: Attempt['mode'] }
  | { type: 'token'; text: string; count: number }
  | { type: 'status'; status: 'thinking' | 'writing' }
  | { type: 'partial'; doc: SceneDoc }
  | { type: 'attempt-done'; attempt: Attempt };

/**
 * What to ask for and how to judge the reply. The default builds a model out of shapes; the mesh task
 * (mesh.ts) stages and animates a finished GLB.
 */
export interface GenerationTask {
  messages: ChatMessage[];
  /** JSON Schema for constrained decoding (Ollama). */
  schema: object;
  /** Applied to every parsed reply, including partial ones, before it is normalized. */
  prepare?(raw: unknown): { raw: unknown; fixes: string[] };
  /** Let the normalizer start queued continuous motions together (default). Off when the timing is deliberate. */
  together?: boolean;
  /** Serialize a valid draft back into this task's response schema for a review turn. */
  output?(doc: SceneDoc): unknown;
  quality(doc: SceneDoc): string[];
}

export interface DraftReview {
  /** Textual timing/geometry feedback, also useful to non-vision models. */
  text: string;
  /** Optional base64 storyboard images for a vision-capable provider. */
  images?: string[];
}

export interface GenerateOptions {
  client: ChatClient;
  model: string;
  prompt: string;
  current?: SceneDoc | null;
  image?: string | null;
  temperature?: number;
  /** Extra attempts that send the problems back to the model. */
  repairs?: number;
  /** Valid-draft inspect-and-revise turns. Web and CLI generation use one by default. */
  reviews?: number;
  /** Render or otherwise inspect a valid draft before the review turn. */
  review?(doc: SceneDoc, pass: number): Promise<DraftReview>;
  /** Ollama context window. CLI providers ignore it. */
  numCtx?: number;
  think?: boolean;
  signal?: AbortSignal;
  /** Replaces the default shapes task; prompt, current and image are then ignored. */
  task?: GenerationTask;
  onProgress?(p: Progress): void;
}

export interface GenerateResult {
  doc: SceneDoc | null;
  attempts: Attempt[];
  /** Pieces removed to make a scene usable after the repairs ran out. */
  salvaged: string[];
}

/** Problems that pass validation but make a useless result, worth one more try. */
export function qualityProblems(doc: SceneDoc): string[] {
  const shapes = doc.objects.filter(o => o.type !== 'group' && o.type !== 'bone');
  const out: string[] = [];
  if (!shapes.length) out.push('The scene has no shapes. Build the model from several shapes.');
  else if (shapes.length < 3) out.push(`The model has only ${shapes.length} shape(s). Break it into more parts so it is recognizable.`);
  const colors = new Set(shapes.map(o => o.color).filter(c => typeof c === 'string'));
  if (shapes.length >= 6 && colors.size < 2 && !shapes.some(o => o.type === 'model')) out.push('The model is visually flat. Use at least two purposeful colors for body, accents, and details.');
  if (!doc.timeline.some(s => s.do !== 'wait' && s.do !== 'orbit')) out.push('Nothing is animated. Add steps that move, turn or reveal parts of the model.');
  else if (validateScene(doc).ok) {
    const length = compile(doc).contentEnd;
    if (length < 4) out.push(`The animation lasts only ${length.toFixed(1)} seconds. Make the main motion last 8-15 seconds: longer durations, and "repeat" for continuous motion.`);
  }
  return out;
}

/** Drop the steps and objects that still have errors, so there is always something to look at. */
export function salvage(doc: SceneDoc): { doc: SceneDoc | null; removed: string[] } {
  let current = structuredClone(doc);
  const removed: string[] = [];
  for (let round = 0; round < 6; round++) {
    const v = validateScene(current);
    if (v.ok) return { doc: current, removed };
    const badSteps = new Set<number>(), badObjects = new Set<string>();
    for (const e of v.errors) {
      const step = /^timeline\[(\d+)\]/.exec(e.path);
      const obj = /^objects\[(\d+)\]/.exec(e.path);
      if (step) badSteps.add(Number(step[1]));
      else if (obj && current.objects[Number(obj[1])]) badObjects.add(current.objects[Number(obj[1])].id);
    }
    if (!badSteps.size && !badObjects.size) break;
    for (const i of badSteps) removed.push(`step ${i} (${current.timeline[i]?.do})`);
    for (const id of badObjects) removed.push(`object ${id}`);
    const targets = (s: SceneDoc['timeline'][number]) => Array.isArray(s.target) ? s.target : s.target ? [s.target] : [];
    current = {
      ...current,
      objects: current.objects.filter(o => !badObjects.has(o.id)).map(o => o.parent && badObjects.has(o.parent) ? { ...o, parent: undefined } : o),
      timeline: current.timeline.filter((s, i) => !badSteps.has(i) && !targets(s).some(t => badObjects.has(t))),
    };
  }
  return validateScene(current).ok ? { doc: current, removed } : { doc: null, removed };
}

export async function generateScene(o: GenerateOptions): Promise<GenerateResult> {
  const task: GenerationTask = o.task ?? { messages: buildMessages({ prompt: o.prompt, current: o.current, image: o.image }), schema: GENERATION_SCHEMA, quality: qualityProblems };
  const prepare = (raw: unknown) => task.prepare?.(raw) ?? { raw, fixes: [] };
  const first = task.messages;
  let messages: ChatMessage[] = first;
  const attempts: Attempt[] = [];
  // Fallback if no attempt fully succeeds: the candidate needing the fewest removals, preferring later attempts.
  let best: { doc: SceneDoc; salvaged: string[]; quality: string[] } | null = null;
  const repairs = Math.max(0, o.repairs ?? 2);
  const reviews = Math.max(0, o.reviews ?? (o.review ? 1 : 0));
  let repairsUsed = 0, reviewsUsed = 0, n = 0;
  let mode: Attempt['mode'] = 'initial';

  while (n < 1 + repairs + reviews) {
    n++;
    o.onProgress?.({ type: 'attempt', n, repair: mode === 'repair', mode });
    let count = 0, lastPartial = 0;
    const stats = await o.client.chat({
      model: o.model,
      messages,
      format: task.schema,
      temperature: o.temperature ?? 0.4,
      numCtx: o.numCtx,
      think: o.think,
      signal: o.signal,
      onStatus: status => o.onProgress?.({ type: 'status', status }),
      onToken: (_, text) => {
        count++;
        o.onProgress?.({ type: 'token', text, count });
        const now = Date.now();
        if (now - lastPartial < 150) return;
        lastPartial = now;
        const raw = parsePartial(text);
        if (!raw) return;
        const { doc } = normalizeScene(prepare(raw).raw, { together: task.together });
        if (doc.objects.length) o.onProgress?.({ type: 'partial', doc: frameScene(doc) });
      },
    });

    const raw = parseReply(stats.content);
    const attempt: Attempt = { n, mode, output: stats.content, stats, fixes: [], errors: [], problems: [], ok: false };
    attempts.push(attempt);
    if (raw === undefined) {
      attempt.problems.push('The reply was not valid JSON.');
      o.onProgress?.({ type: 'attempt-done', attempt });
      if (repairsUsed >= repairs) break;
      repairsUsed++;
      mode = 'repair';
      messages = repairMessages(first, stats.content.slice(0, 4000), ['The reply was not valid JSON. Reply with only the JSON object.']);
      continue;
    }
    const prepared = prepare(raw);
    const { doc, fixes } = normalizeScene(prepared.raw, { together: task.together });
    const v = validateScene(doc);
    attempt.fixes = [...prepared.fixes, ...fixes];
    attempt.errors = v.errors;
    attempt.problems = task.quality(doc);
    attempt.ok = v.ok && !attempt.problems.length;
    o.onProgress?.({ type: 'attempt-done', attempt });
    const candidate = v.ok
      ? { doc, salvaged: [], quality: attempt.problems }
      : (() => { const r = salvage(doc); return r.doc?.objects.length ? { doc: r.doc, salvaged: r.removed, quality: task.quality(r.doc) } : null; })();
    const score = (x: NonNullable<typeof best>) => x.salvaged.length * 100 + x.quality.length;
    if (candidate && (!best || score(candidate) <= score(best))) best = candidate;
    if (attempt.ok) {
      if (reviewsUsed < reviews) {
        reviewsUsed++;
        const framed = frameScene(doc);
        let feedback: DraftReview = { text: 'Perform a careful self-review of the draft from the front, side, and key animation moments.' };
        if (o.review) {
          try { feedback = await o.review(framed, reviewsUsed); }
          catch (e) { feedback = { text: `The automatic storyboard could not be rendered (${(e as Error).message}). Perform the same careful visual and timing review yourself.` }; }
        }
        messages = reviewMessages(first, task.output?.(doc) ?? modelView(doc), feedback.text, feedback.images);
        mode = 'review';
        continue;
      }
      return { doc: frameScene(doc), attempts, salvaged: [] };
    }
    if (repairsUsed >= repairs) break;
    repairsUsed++;
    mode = 'repair';
    messages = repairMessages(first, stats.content, [...v.errors.map(e => `${e.path}: ${e.message}`), ...attempt.problems]);
  }
  return best ? { doc: frameScene(best.doc), attempts, salvaged: best.salvaged } : { doc: null, attempts, salvaged: [] };
}
