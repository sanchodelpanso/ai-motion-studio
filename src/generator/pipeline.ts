import * as THREE from 'three';
import { compile, validateScene, type Issue, type SceneDoc } from '../engine/index.ts';
import { MOTION_HEADROOM, frameScene, sceneExtent, type PartBox } from './frame.ts';
import { withoutLighting } from './lights.ts';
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
  /** Geometric penalty for this attempt's draft; lower is better. */
  grade?: number;
  /** On a review attempt: whether its revision was kept over the draft it was given. */
  accepted?: boolean;
}

export type Progress =
  | { type: 'attempt'; n: number; repair: boolean; mode: Attempt['mode'] }
  | { type: 'token'; text: string; count: number }
  | { type: 'reasoning'; count: number }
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
  /** What a review turn should check, when it differs from a full model-and-motion review. */
  checklist?: string;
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

/** A valid draft and what the staging checks made of it. */
interface Draft { doc: SceneDoc; grade: number }

export interface GenerateResult {
  doc: SceneDoc | null;
  attempts: Attempt[];
  /** Pieces removed to make a scene usable after the repairs ran out. */
  salvaged: string[];
}

/**
 * Parts that sit alone. A diagram's pieces (array cells, a row of lockers, list nodes) are deliberately
 * apart, but they come in a set of similar size; a detached antenna, or a hand left floating beside a body,
 * is a small outlier. Isolated means nothing within its own size, not merely not touching, so a hand a hair
 * off the wrist is left alone while a hand floating a hand's width away is reported.
 */
function looseParts(parts: PartBox[]): PartBox[] {
  if (parts.length < 3) return [];
  const sizes = parts.map(p => { const s = p.box.getSize(new THREE.Vector3()); return Math.max(s.x, s.y, s.z); });
  const largest = Math.max(...sizes);
  return parts.filter((p, i) => {
    if (sizes[i] > largest * 0.3) return false;
    const reach = p.box.clone().expandByScalar(sizes[i]);
    return !parts.some((q, j) => j !== i && reach.intersectsBox(q.box));
  });
}

/**
 * What a valid scene still gets wrong: a model in loose pieces, and how far it wanders. The ground is not
 * checked - frameScene puts the floor under whatever the lowest part is, so a model can never visibly hover.
 */
function staging(doc: SceneDoc): { loose: PartBox[]; spread: number } | null {
  const { parts, bounds, spread } = sceneExtent(doc);
  if (!parts.length || bounds.isEmpty()) return null;
  return { loose: looseParts(parts), spread };
}

/**
 * Staging failures worth another attempt, phrased so the model can act on them. Wandering is deliberately
 * not one: the camera already refuses to zoom out past its headroom, so a model that travels a long way is
 * answering the prompt rather than making a mistake.
 */
export function stagingProblems(doc: SceneDoc): string[] {
  const s = staging(doc);
  if (!s) return [];
  const out: string[] = [];
  if (s.loose.length) {
    out.push(`${s.loose.length} part(s) float free of the model (${s.loose.slice(0, 4).map(p => p.id).join(', ')}). Move each one until it meets the part it belongs to.`);
  }
  return out;
}

/**
 * A finer measure than the problem list, for choosing between two drafts that both pass it. Lower is
 * better; the scale is arbitrary, and the caller counts a whole problem as 10. Wandering past the frame's
 * headroom costs a little - enough to break a tie, not enough to suppress motion the prompt asked for.
 */
export function gradeScene(doc: SceneDoc): number {
  const s = staging(doc);
  if (!s) return 100;
  return s.loose.length * 3 + Math.max(0, s.spread - MOTION_HEADROOM) * 2;
}

/** What is wrong with the model itself, whatever it does over time. */
export function modelProblems(doc: SceneDoc): string[] {
  const shapes = doc.objects.filter(o => o.type !== 'group' && o.type !== 'bone' && o.type !== 'light');
  const out: string[] = [];
  if (!shapes.length) out.push('The scene has no shapes. Build the model from several shapes.');
  // A model file (from Blender or TRELLIS) is a whole object in one part.
  else if (shapes.length < 3 && !shapes.some(o => o.type === 'model')) out.push(`The model has only ${shapes.length} shape(s). Break it into more parts so it is recognizable.`);
  const colors = new Set(shapes.map(o => o.color).filter(c => typeof c === 'string'));
  if (shapes.length >= 6 && colors.size < 2 && !shapes.some(o => o.type === 'model')) out.push('The model is visually flat. Use at least two purposeful colors for body, accents, and details.');
  return out;
}

/** What is wrong with the animation: missing, or too short to read. Lights switching on and off are not motion. */
export function motionProblems(doc: SceneDoc): string[] {
  const motion = withoutLighting(doc);
  if (!motion.timeline.some(s => s.do !== 'wait' && s.do !== 'orbit')) return ['Nothing is animated. Add steps that move, turn or reveal parts of the model.'];
  if (!validateScene(doc).ok) return [];
  const length = compile(motion).contentEnd;
  return length < 4 ? [`The animation lasts only ${length.toFixed(1)} seconds. Make the main motion last 8-15 seconds: longer durations, and "repeat" for continuous motion.`] : [];
}

/** Problems that pass validation but make a useless result, worth one more try. */
export function qualityProblems(doc: SceneDoc): string[] {
  return [...modelProblems(doc), ...motionProblems(doc), ...(validateScene(doc).ok ? stagingProblems(doc) : [])];
}

/** The same checks for a still scene, which is not expected to move. */
export function stillProblems(doc: SceneDoc): string[] {
  return [...modelProblems(doc), ...(validateScene(doc).ok ? stagingProblems(doc) : [])];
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
  let best: { doc: SceneDoc; salvaged: string[]; quality: string[]; grade: number } | null = null;
  // The valid draft the current review turn was asked to revise, so its revision has something to beat.
  let pending: Draft | null = null;
  const repairs = Math.max(0, o.repairs ?? 2);
  // Modeling is iterative: a first draft reliably has three or four placement errors that are obvious in a
  // render and invisible in the JSON. One pass was never going to be enough; the regression stop below keeps
  // the extra passes from costing anything when they stop paying.
  const reviews = Math.max(0, o.reviews ?? (o.review ? 2 : 0));
  let repairsUsed = 0, reviewsUsed = 0, n = 0;
  let mode: Attempt['mode'] = 'initial';

  while (n < 1 + repairs + reviews) {
    n++;
    o.onProgress?.({ type: 'attempt', n, repair: mode === 'repair', mode });
    let count = 0, reasoned = 0, lastPartial = 0;
    // Show the scene as it is written, at most a few times a second.
    const preview = (text: string) => {
      const now = Date.now();
      if (now - lastPartial < 150) return;
      lastPartial = now;
      const raw = parsePartial(text);
      if (!raw) return;
      const { doc } = normalizeScene(prepare(raw).raw, { together: task.together });
      if (doc.objects.length) o.onProgress?.({ type: 'partial', doc: frameScene(doc) });
    };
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
        preview(text);
      },
      // A model that reasons can be quiet for minutes. Report the reasoning so the caller can show
      // progress, and preview from it while nothing has reached `content` yet: a model that keeps
      // its thinking block open through a constrained reply writes the scene itself in there.
      onThinking: (_, text) => {
        reasoned++;
        o.onProgress?.({ type: 'reasoning', count: reasoned });
        if (!count) preview(text);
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
    const found = v.ok
      ? { doc, salvaged: [], quality: attempt.problems }
      : (() => { const r = salvage(doc); return r.doc?.objects.length ? { doc: r.doc, salvaged: r.removed, quality: task.quality(r.doc) } : null; })();
    const candidate = found && { ...found, grade: gradeScene(found.doc) };
    if (candidate) attempt.grade = candidate.grade;
    // Staging separates two drafts that both pass, so a tie no longer just hands it to whichever came last.
    const score = (x: NonNullable<typeof best>) => x.salvaged.length * 100 + x.quality.length * 10 + x.grade;
    if (candidate && (!best || score(candidate) <= score(best))) best = candidate;
    if (attempt.ok) {
      const draft: Draft = { doc, grade: candidate?.grade ?? gradeScene(doc) };
      // A review turn produces a revision, not by definition an improvement. Take it only when it does not
      // grade worse than the draft it was handed; until now an unlucky revision shipped over a good draft.
      const keep: Draft = pending && draft.grade > pending.grade ? pending : draft;
      const regressed = attempt.mode === 'review' && keep !== draft;
      if (attempt.mode === 'review') attempt.accepted = !regressed;
      // Once a pass hands back something worse than it was given, more passes are a coin flip on a draft that
      // is already good. Stop there rather than spending turns for another chance to damage it.
      if (reviewsUsed < reviews && !regressed) {
        reviewsUsed++;
        pending = keep;
        const framed = frameScene(keep.doc);
        let feedback: DraftReview = { text: 'Perform a careful self-review of the draft from the front, side, and key animation moments.' };
        if (o.review) {
          try { feedback = await o.review(framed, reviewsUsed); }
          catch (e) { feedback = { text: `The automatic storyboard could not be rendered (${(e as Error).message}). Perform the same careful visual and timing review yourself.` }; }
        }
        messages = reviewMessages(first, task.output?.(keep.doc) ?? modelView(keep.doc), feedback.text, feedback.images, task.checklist);
        mode = 'review';
        continue;
      }
      return { doc: frameScene(keep.doc), attempts, salvaged: [] };
    }
    if (repairsUsed >= repairs) break;
    repairsUsed++;
    mode = 'repair';
    messages = repairMessages(first, stats.content, [...v.errors.map(e => `${e.path}: ${e.message}`), ...attempt.problems]);
  }
  return best ? { doc: frameScene(best.doc), attempts, salvaged: best.salvaged } : { doc: null, attempts, salvaged: [] };
}
