// Changing a planned storyboard's scenes, by hand or from a rewrite: one set of rules for the page's preview, the
// saved edit and the revision log, so what the creator sees before saving is what is saved. Timed beats and type
// cues are the source of truth; the lists that repeat them (visuals, onScreen) and the scenes' times on the
// whole video are worked out from them here, never edited on their own.
import { WORDS_PER_SECOND } from './generate.ts';
import { durationOf, type Cue, type NarrationItem, type SceneChange, type StoryboardDoc, type StoryScene } from './types.ts';

/** What an edit may change in a scene. Left out, a field stays as it is. */
export interface SceneEdit {
  title?: string;
  narration?: NarrationItem[];
  beats?: Cue[];
  type?: Cue[];
  sfx?: Cue[];
  motion?: string[];
  composition?: string;
  /** What any picture of the scene must keep true; empty lines go. */
  keep?: string[];
  /** The scene's length in seconds; the scenes after it move with it. */
  duration?: number;
}

export const EDIT_FIELDS = ['title', 'narration', 'beats', 'type', 'sfx', 'motion', 'composition', 'keep', 'duration'] as const;

const MIN_SECONDS = 2, MAX_SECONDS = 120, MAX_CUES = 40, MAX_CUE_CHARS = 300;
const round = (n: number) => Math.round(n * 10) / 10;

/** A beat as the visuals list writes it: "3.0s The right half slides away". */
export const visualsOf = (beats: Cue[]) => beats.map(([t, what]) => `${t.toFixed(1)}s ${what}`);

/** The scenes laid end to end from their lengths, and the video's length. */
export function retime(scenes: StoryScene[]): { scenes: StoryScene[]; duration: number } {
  let start = 0;
  const laid = scenes.map(s => {
    const d = round(durationOf(s)), next = { ...s, start: round(start), end: round(start + d) };
    start += d;
    return next;
  });
  return { scenes: laid, duration: round(start) };
}

/** How long a scene's narration takes to say, by the same estimate the plan was timed with. */
export const spokenSeconds = (narration: NarrationItem[]) =>
  narration.reduce((n, item) => n + (typeof item === 'string' ? item.split(/\s+/).filter(Boolean).length : item.weight), 0) / WORDS_PER_SECOND;

function cleanCues(cues: Cue[], what: string, errors: string[]): Cue[] {
  if (!Array.isArray(cues) || cues.length > MAX_CUES) { errors.push(`${what}: at most ${MAX_CUES}, each [seconds, text].`); return []; }
  const out: Cue[] = [];
  for (const c of cues) {
    if (!Array.isArray(c) || typeof c[0] !== 'number' || !Number.isFinite(c[0]) || c[0] < 0 || typeof c[1] !== 'string') { errors.push(`${what}: each is a time in seconds and its text.`); continue; }
    const text = c[1].trim();
    if (!text) continue;
    if (text.length > MAX_CUE_CHARS) { errors.push(`${what} at ${c[0]} s is longer than ${MAX_CUE_CHARS} characters.`); continue; }
    out.push([round(c[0]), text]);
  }
  return out.sort((a, b) => a[0] - b[0]);
}

export interface EditResult { doc?: StoryboardDoc; errors: string[]; warnings: string[] }

/**
 * `doc` with scene `id` changed: cues cleaned and sorted, the lists that repeat them worked out again, and every
 * scene's place on the video moved to fit its new length. Cues past the end of a shortened scene are refused,
 * never clipped: the creator decides what goes.
 */
export function applySceneEdit(doc: StoryboardDoc, id: string, edit: SceneEdit): EditResult {
  const index = doc.scenes.findIndex(s => s.id === id), errors: string[] = [], warnings: string[] = [];
  if (index < 0) return { errors: [`No scene "${id}" in "${doc.id}".`], warnings };
  const was = doc.scenes[index];
  const title = edit.title === undefined ? was.title : edit.title.trim();
  if (!title || title.length > 200) errors.push('A scene needs a title of at most 200 characters.');
  const narration = edit.narration ?? was.narration;
  if (!Array.isArray(narration) || !narration.every(n => typeof n === 'string' ? n.trim().length > 0 : !!n && typeof n.pause === 'string' && typeof n.weight === 'number' && n.weight > 0)) errors.push('Narration is sentences and pauses.');
  else if (!narration.some(n => typeof n === 'string')) errors.push('A scene needs at least one spoken sentence: put a hold inside a narrated scene.');
  const duration = edit.duration === undefined ? durationOf(was) : edit.duration;
  if (typeof duration !== 'number' || !Number.isFinite(duration) || duration < MIN_SECONDS || duration > MAX_SECONDS) errors.push(`A scene runs ${MIN_SECONDS} to ${MAX_SECONDS} seconds.`);
  const beats = edit.beats ? cleanCues(edit.beats, 'Beats', errors) : was.beats ?? [];
  const type = edit.type ? cleanCues(edit.type, 'Type cues', errors) : was.type ?? [];
  const sfx = edit.sfx ? cleanCues(edit.sfx, 'Sound cues', errors) : was.sfx ?? [];
  const motion = edit.motion ? edit.motion.map(m => m.trim()).filter(Boolean) : was.motion;
  const composition = edit.composition === undefined ? was.composition : edit.composition.trim();
  const keep = edit.keep ? edit.keep.map(k => k.trim()).filter(Boolean) : was.keep ?? [];
  if (keep.length > 8 || keep.some(k => k.length > 300)) errors.push('Keep at most 8 lines of at most 300 characters.');
  if (errors.length) return { errors, warnings };

  const d = round(duration);
  const stranded = [...beats.map(c => ['beat', c] as const), ...type.map(c => ['type cue', c] as const), ...sfx.map(c => ['sound cue', c] as const)].filter(([, c]) => c[0] >= d);
  if (stranded.length) {
    return { errors: [`These fall after the scene's new end at ${d} s: ${stranded.map(([what, c]) => `${what} at ${c[0]} s ("${c[1]}")`).join('; ')}. Move or remove them first.`], warnings };
  }
  const scene: StoryScene = {
    ...was, title, narration, motion, composition, end: was.start + d,
    ...(keep.length ? { keep } : { keep: undefined }),
    // Visuals repeat the beats; a scene planned with visuals only keeps them until it has beats.
    visuals: beats.length ? visualsOf(beats) : edit.beats ? [] : was.visuals,
    onScreen: type.map(([, what]) => what),
    ...(beats.length ? { beats } : { beats: undefined }),
    ...(type.length ? { type } : { type: undefined }),
    ...(sfx.length ? { sfx } : { sfx: undefined }),
  };
  // Fields left undefined go: a JSON file has no undefined.
  for (const k of ['beats', 'type', 'sfx', 'keep'] as const) if (scene[k] === undefined) delete scene[k];
  const { scenes, duration: total } = retime(doc.scenes.map((s, i) => i === index ? scene : s));
  const speak = spokenSeconds(narration);
  if (speak > d + 0.5) warnings.push(`The narration takes about ${Math.round(speak)} s to say; the scene runs ${d} s.`);
  return { doc: { ...doc, scenes, duration: total }, errors, warnings };
}

/** What an edit may hold, from a request: only the known fields, each the right kind. */
export function readSceneEdit(raw: unknown): SceneEdit | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>, edit: SceneEdit = {};
  for (const k of Object.keys(r)) if (!(EDIT_FIELDS as readonly string[]).includes(k)) return null;
  if (r.title !== undefined) { if (typeof r.title !== 'string') return null; edit.title = r.title; }
  if (r.composition !== undefined) { if (typeof r.composition !== 'string') return null; edit.composition = r.composition; }
  if (r.duration !== undefined) { if (typeof r.duration !== 'number') return null; edit.duration = r.duration; }
  if (r.narration !== undefined) { if (!Array.isArray(r.narration)) return null; edit.narration = r.narration as NarrationItem[]; }
  if (r.motion !== undefined) { if (!Array.isArray(r.motion) || !r.motion.every(m => typeof m === 'string')) return null; edit.motion = r.motion as string[]; }
  if (r.keep !== undefined) { if (!Array.isArray(r.keep) || !r.keep.every(m => typeof m === 'string')) return null; edit.keep = r.keep as string[]; }
  for (const k of ['beats', 'type', 'sfx'] as const) if (r[k] !== undefined) { if (!Array.isArray(r[k])) return null; edit[k] = r[k] as Cue[]; }
  return edit;
}

/** A scene's fields as an edit compares them: what the creator changes, not what is worked out from it. */
const fieldsOf = (s: StoryScene): Record<string, unknown> => {
  const { shot: _, start: _start, end: _end, ...content } = s;
  return { ...content, beats: s.beats ?? [], type: s.type ?? [], sfx: s.sfx ?? [], keep: s.keep ?? [], duration: durationOf(s) };
};

/** What changed between two versions of the scenes, field by field, scenes added or removed included. */
export function sceneChanges(before: StoryScene[], after: StoryScene[]): SceneChange[] {
  const changes: SceneChange[] = [], was = new Map(before.map(s => [s.id, s]));
  for (const s of after) {
    const old = was.get(s.id);
    if (!old) { changes.push({ scene: s.id, field: 'scene', before: null, after: fieldsOf(s) }); continue; }
    const a = fieldsOf(old), b = fieldsOf(s);
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) changes.push({ scene: s.id, field: k, before: a[k] ?? null, after: b[k] ?? null });
  }
  for (const s of before) if (!after.some(x => x.id === s.id)) changes.push({ scene: s.id, field: 'scene', before: fieldsOf(s), after: null });
  return changes;
}

/** Imported cuts can change the argument's order and board-level content without changing a scene's words. */
export function planChanges(before: StoryboardDoc, after: StoryboardDoc): SceneChange[] {
  const changes = sceneChanges(before.scenes, after.scenes);
  const add = (field: string, a: unknown, b: unknown) => {
    if (JSON.stringify(a) !== JSON.stringify(b)) changes.push({ scene: '$board', field, before: a ?? null, after: b ?? null });
  };
  add('scene order', before.scenes.map(s => s.id), after.scenes.map(s => s.id));
  add('timeline', before.scenes.map(s => [s.id, s.start, s.end]), after.scenes.map(s => [s.id, s.start, s.end]));
  for (const key of ['title', 'kicker', 'lede', 'legend', 'categories', 'chapters', 'production', 'duration'] as const) add(key, before[key], after[key]);
  return changes;
}

/** A cue as one line of text, "3 What happens" or "2.5 What happens", and back. */
export const cueLine = ([t, what]: Cue) => `${+t.toFixed(2)} ${what}`;
export function parseCueLines(text: string): { cues: Cue[]; bad: string[] } {
  const cues: Cue[] = [], bad: string[] = [];
  for (const line of text.split('\n').map(l => l.trim()).filter(Boolean)) {
    const m = /^(\d+(?:\.\d+)?)\s*s?\s+(.+)$/.exec(line);
    if (m) cues.push([Number(m[1]), m[2].trim()]); else bad.push(line);
  }
  return { cues, bad };
}

/** Whether a plan can be accepted: what stands in the way, in words. */
export function acceptBlockers(doc: StoryboardDoc): string[] {
  const findings = doc.review?.findings ?? [], blockers: string[] = [];
  const open = findings.filter(f => f.kind === 'factual' && !f.resolved);
  if (open.length) blockers.push(`${open.length} factual finding${open.length === 1 ? ' is' : 's are'} still open.`);
  (doc.brief?.misconceptions ?? []).forEach((m, i) => {
    if (!findings.some(f => f.kind === 'misconception' && f.misconception === i)) blockers.push(`No finding yet on the misconception "${m}".`);
  });
  return blockers;
}

/** Old saved stamps cannot override a current blocker. */
export const isPlanAccepted = (doc: StoryboardDoc) => !!doc.review?.accepted
  && doc.review.accepted.revision === doc.review.revision && acceptBlockers(doc).length === 0;
