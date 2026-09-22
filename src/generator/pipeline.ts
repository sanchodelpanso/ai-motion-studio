import { compile, validateScene, type Issue, type SceneDoc } from '../engine/index.ts';
import { frameScene } from './frame.ts';
import { normalizeScene } from './normalize.ts';
import type { ChatClient, ChatMessage, ChatResult } from './ollama.ts';
import { parsePartial, parseReply } from './partial.ts';
import { GENERATION_SCHEMA, buildMessages, repairMessages } from './prompt.ts';

export interface Attempt {
  n: number;
  output: string;
  stats?: ChatResult;
  fixes: string[];
  errors: Issue[];
  problems: string[];
  ok: boolean;
}

export type Progress =
  | { type: 'attempt'; n: number; repair: boolean }
  | { type: 'token'; text: string; count: number }
  | { type: 'status'; status: 'thinking' | 'writing' }
  | { type: 'partial'; doc: SceneDoc }
  | { type: 'attempt-done'; attempt: Attempt };

export interface GenerateOptions {
  client: ChatClient;
  model: string;
  prompt: string;
  current?: SceneDoc | null;
  image?: string | null;
  temperature?: number;
  /** Extra attempts that send the problems back to the model. */
  repairs?: number;
  think?: boolean;
  signal?: AbortSignal;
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
  const shapes = doc.objects.filter(o => o.type !== 'group');
  const out: string[] = [];
  if (!shapes.length) out.push('The scene has no shapes. Build the model from several shapes.');
  else if (shapes.length < 3) out.push(`The model has only ${shapes.length} shape(s). Break it into more parts so it is recognizable.`);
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
  const first = buildMessages({ prompt: o.prompt, current: o.current, image: o.image });
  let messages: ChatMessage[] = first;
  const attempts: Attempt[] = [];
  // Fallback if no attempt fully succeeds: the candidate needing the fewest removals, preferring later attempts.
  let best: { doc: SceneDoc; salvaged: string[] } | null = null;
  const repairs = Math.max(0, o.repairs ?? 2);

  for (let n = 1; n <= repairs + 1; n++) {
    o.onProgress?.({ type: 'attempt', n, repair: n > 1 });
    let count = 0, lastPartial = 0;
    const stats = await o.client.chat({
      model: o.model,
      messages,
      format: GENERATION_SCHEMA,
      temperature: o.temperature ?? 0.4,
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
        const { doc } = normalizeScene(raw);
        if (doc.objects.length) o.onProgress?.({ type: 'partial', doc: frameScene(doc) });
      },
    });

    const raw = parseReply(stats.content);
    const attempt: Attempt = { n, output: stats.content, stats, fixes: [], errors: [], problems: [], ok: false };
    attempts.push(attempt);
    if (raw === undefined) {
      attempt.problems.push('The reply was not valid JSON.');
      o.onProgress?.({ type: 'attempt-done', attempt });
      messages = repairMessages(first, stats.content.slice(0, 4000), ['The reply was not valid JSON. Reply with only the JSON object.']);
      continue;
    }
    const { doc, fixes } = normalizeScene(raw);
    const v = validateScene(doc);
    attempt.fixes = fixes;
    attempt.errors = v.errors;
    attempt.problems = qualityProblems(doc);
    attempt.ok = v.ok && !attempt.problems.length;
    o.onProgress?.({ type: 'attempt-done', attempt });
    if (attempt.ok) return { doc: frameScene(doc), attempts, salvaged: [] };
    const candidate = v.ok ? { doc, salvaged: [] } : (() => { const r = salvage(doc); return r.doc?.objects.length ? { doc: r.doc, salvaged: r.removed } : null; })();
    if (candidate && (!best || candidate.salvaged.length <= best.salvaged.length)) best = candidate;
    messages = repairMessages(first, stats.content, [...v.errors.map(e => `${e.path}: ${e.message}`), ...attempt.problems]);
  }
  return best ? { doc: frameScene(best.doc), attempts, salvaged: best.salvaged } : { doc: null, attempts, salvaged: [] };
}
