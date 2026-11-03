// Changing a planned storyboard's scenes, by hand or from a rewrite: one set of rules for the page's preview, the
// saved edit and the revision log, so what the creator sees before saving is what is saved. Timed beats and type
// cues are the source of truth; the lists that repeat them (visuals, onScreen) and the scenes' times on the
// whole video are worked out from them here, never edited on their own. A cue anchored to a narration part lands
// with it: when the narration or the length changes, it moves with its part, and the part it lands with cannot be
// deleted from under it.
import { PART_ID, PAUSE_REASONS, anchoredTimes, beatsOf, durationOf, isPause, partText, partSeconds, type Cue, type CueAnchor, type DraftNode, type NarrationItem, type SceneChange, type SceneDraft, type StoryboardDoc, type StoryScene } from './types.ts';
import { estimateSeconds } from './generate.ts';
import { nodesFrom, parseScript, scriptOf } from './graph-plan.ts';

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
  /** What the scene does for the argument, what it assumes and establishes, and how it leads into the next. */
  purpose?: string;
  assumes?: string[];
  establishes?: string[];
  link?: string;
  /** The scene's length in seconds; the scenes after it move with it. */
  duration?: number;
  /**
   * On a scene planned as a graph (MG-20): its narration with its tags, as one text ([pause 2], [in a b], [a.open]),
   * and the things on screen. Either one alone is read against the other as the scene has it.
   */
  script?: string;
  nodes?: DraftNode[];
  /** "3d": the scene is a 3D world; "2d": flat. */
  dim?: '3d' | '2d';
}

export const EDIT_FIELDS = ['title', 'narration', 'beats', 'type', 'sfx', 'motion', 'composition', 'keep', 'purpose', 'assumes', 'establishes', 'link', 'duration', 'script', 'nodes', 'dim'] as const;

const MIN_SECONDS = 2, MAX_SECONDS = 120, MAX_CUES = 40, MAX_CUE_CHARS = 300;
const round = (n: number) => Math.round(n * 10) / 10;

/** A beat as the visuals list writes it: "3.0s The right half slides away". */
export const visualsOf = (beats: Cue[]) => beats.map(([t, what]) => `${t.toFixed(1)}s ${what}`);

/** What a cue lands with, in words: the opening words of its part, as the part starts or as it ends. */
export function landingWords(scene: StoryScene, anchor: Pick<CueAnchor, 'part' | 'at'> | undefined, t?: number): string {
  if (!anchor) return t === undefined ? 'at its own time' : `at ${t.toFixed(1)} s`;
  const part = scene.narration.find(n => n.id === anchor.part), words = part ? partText(part) : anchor.part;
  return `${anchor.at === 'end' ? 'as it ends' : 'with'} “${words.length > 48 ? `${words.slice(0, 47)}…` : words}”`;
}

/**
 * The scene's beats with beat `k` landing with another part, the part's start or end: where the eye goes kept, its
 * time worked out as the plan times anchored cues (the beats landing the same way spaced across the part with it).
 */
export function beatsWith(scene: StoryScene, k: number, anchor: Pick<CueAnchor, 'part' | 'at'>): Cue[] {
  const beats = beatsOf(scene), was = beats[k][2];
  const a: CueAnchor = { part: anchor.part, ...(anchor.at === 'end' && { at: 'end' as const }), ...(was?.attend && { attend: was.attend }) };
  const moved = beats.map((c, j): Cue => j === k ? [c[0], c[1], a] : c), timed = anchoredTimes(scene, moved);
  const same = (c: Cue) => !!c[2] && !c[2].inferred && c[2].part === a.part && (c[2].at ?? 'start') === (a.at ?? 'start');
  return moved.map((c, j) => same(c) ? timed[j] : c);
}

/** A place a beat can be moved to: a part's start or end, and the beat's time there (seconds into the scene). */
export interface BeatSpot { at: number; anchor: Pick<CueAnchor, 'part' | 'at'> }
/** Beat `k` of a scene, asked to land at `spot`. */
export interface BeatMove { scene: string; k: number; spot: BeatSpot }

/**
 * Where beat `k` can be moved: the start and end of each narration part, between the beats before and after it
 * (beats keep their order), and not where it lands now. Where one part ends as the next starts, the beat lands with
 * the next.
 */
export function beatSpots(scene: StoryScene, k: number): BeatSpot[] {
  const beats = beatsOf(scene);
  if (!beats[k]) return [];
  const lo = beats[k - 1]?.[0] ?? 0, hi = beats[k + 1]?.[0] ?? durationOf(scene), here = beats[k][2];
  const out: BeatSpot[] = [];
  for (const n of scene.narration) for (const at of ['start', 'end'] as const) {
    if (here && !here.inferred && here.part === n.id && (here.at ?? 'start') === at) continue;
    const anchor = { part: n.id, ...(at === 'end' && { at }) }, t = beatsWith(scene, k, anchor)[k][0];
    if (t < lo || t > hi) continue;
    const same = out.findIndex(s => Math.abs(s.at - t) < 0.05);
    if (same < 0) out.push({ at: t, anchor });
    else if (at === 'start') out[same] = { at: t, anchor };
  }
  return out;
}

/** The scenes laid end to end from their lengths, and the video's length. */
export function retime(scenes: StoryScene[]): { scenes: StoryScene[]; duration: number } {
  let start = 0;
  const laid = scenes.map(s => {
    const ms = (n: number) => Math.round(n * 1000) / 1000;
    const d = ms(durationOf(s)), next = { ...s, start: ms(start), end: ms(start + d) };
    start += d;
    return next;
  });
  return { scenes: laid, duration: Math.round(start * 1000) / 1000 };
}

/** How long a scene's narration takes to say, by the same estimate the plan was timed with. */
export const spokenSeconds = (narration: NarrationItem[]) => narration.reduce((n, item) => n + partSeconds(item), 0);

const anchorOf = (a: unknown): CueAnchor | undefined => {
  const x = a as Partial<CueAnchor> | undefined;
  if (!x || typeof x !== 'object' || typeof x.part !== 'string') return undefined;
  return { part: x.part, ...(x.at === 'end' && { at: 'end' as const }), ...(typeof x.attend === 'string' && x.attend && { attend: x.attend }), ...(x.inferred === true && { inferred: true as const }) };
};

function cleanCues(cues: Cue[], what: string, errors: string[]): Cue[] {
  if (!Array.isArray(cues) || cues.length > MAX_CUES) { errors.push(`${what}: at most ${MAX_CUES}, each [seconds, text, anchor?].`); return []; }
  const out: Cue[] = [];
  for (const c of cues) {
    if (!Array.isArray(c) || typeof c[0] !== 'number' || !Number.isFinite(c[0]) || c[0] < 0 || typeof c[1] !== 'string') { errors.push(`${what}: each is a time in seconds and its text.`); continue; }
    const text = c[1].trim();
    if (!text) continue;
    if (text.length > MAX_CUE_CHARS) { errors.push(`${what} at ${c[0]} s is longer than ${MAX_CUE_CHARS} characters.`); continue; }
    const anchor = anchorOf(c[2]);
    out.push(anchor ? [round(c[0]), text, anchor] : [round(c[0]), text]);
  }
  return out.sort((a, b) => a[0] - b[0]);
}

/** Narration from an edit: parts with ids, each id once, sentences with words and pauses with a sane length. */
function cleanNarration(narration: unknown, errors: string[]): NarrationItem[] {
  if (!Array.isArray(narration)) { errors.push('Narration is a list of parts.'); return []; }
  const out: NarrationItem[] = [], ids = new Set<string>();
  for (const n of narration as Partial<NarrationItem & { pause: string; say: string; reason: string; seconds: number; weight: number }>[]) {
    if (!n || typeof n !== 'object' || typeof n.id !== 'string' || !PART_ID.test(n.id) || ids.has(n.id)) { errors.push('Every narration part needs an id of its own.'); return []; }
    ids.add(n.id);
    if (typeof n.pause === 'string') {
      const seconds = n.seconds === undefined ? undefined : Number(n.seconds);
      if (seconds !== undefined && !(seconds >= 0.3 && seconds <= 20)) { errors.push('A pause holds 0.3 to 20 seconds.'); return []; }
      const reason = PAUSE_REASONS.find(r => r === n.reason);
      out.push({ id: n.id, pause: n.pause.trim() || 'Hold', ...(reason && { reason }), ...(seconds !== undefined ? { seconds: round(seconds) } : typeof n.weight === 'number' && n.weight > 0 && { weight: n.weight }) });
    } else if (typeof n.say === 'string' && n.say.trim()) out.push({ id: n.id, say: n.say.trim(), ...('speed' in n && typeof n.speed === 'number' && n.speed >= 0.5 && n.speed <= 2 && { speed: n.speed }) });
    else { errors.push('A sentence needs its words: remove an empty one.'); return []; }
  }
  return out;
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
  let narration = edit.narration ? cleanNarration(edit.narration, errors) : was.narration;
  // A scene planned as a graph: its words, tags and nodes read together, the parts keeping their ids where they can.
  let draft: SceneDraft | undefined = was.draft, scriptSfx: Cue[] | undefined;
  if (edit.script !== undefined || edit.nodes !== undefined || edit.dim !== undefined) {
    if (!was.draft && doc.plan !== 'graph') errors.push('This scene is not planned as a graph: edit its narration and beats.');
    const nodes = edit.nodes ? nodesFrom(edit.nodes, new Set((doc.entities ?? []).map(e => e.id)), `Scene "${id}"`, errors) : was.draft?.nodes ?? [];
    const parsed = parseScript(edit.script ?? scriptOf(was), nodes, was.narration);
    errors.push(...parsed.errors);
    const dim = edit.dim === undefined ? was.draft?.dim : edit.dim === '3d' ? '3d' as const : undefined;
    narration = parsed.narration;
    draft = { nodes, clips: parsed.clips, ...(dim && { dim }) };
    scriptSfx = parsed.sfx.map((x): Cue => [0, x.text, { part: x.part, ...(x.end && { at: 'end' as const }) }]);
  }
  if (!errors.length && !narration.some(n => !isPause(n))) errors.push('A scene needs at least one spoken sentence: put a hold inside a narrated scene.');
  const duration = edit.duration === undefined ? durationOf(was) : edit.duration;
  if (typeof duration !== 'number' || !Number.isFinite(duration) || duration < MIN_SECONDS || duration > MAX_SECONDS) errors.push(`A scene runs ${MIN_SECONDS} to ${MAX_SECONDS} seconds.`);
  let beats = edit.beats ? cleanCues(edit.beats, 'Beats', errors) : was.beats ?? [];
  let type = edit.type ? cleanCues(edit.type, 'Type cues', errors) : was.type ?? [];
  let sfx = scriptSfx ?? (edit.sfx ? cleanCues(edit.sfx, 'Sound cues', errors) : was.sfx ?? []);
  const motion = edit.motion ? edit.motion.map(m => m.trim()).filter(Boolean) : was.motion;
  const composition = edit.composition === undefined ? was.composition : edit.composition.trim();
  const keep = edit.keep ? edit.keep.map(k => k.trim()).filter(Boolean) : was.keep ?? [];
  if (keep.length > 8 || keep.some(k => k.length > 300)) errors.push('Keep at most 8 lines of at most 300 characters.');
  const purpose = edit.purpose === undefined ? was.purpose ?? '' : edit.purpose.trim();
  const link = edit.link === undefined ? was.link ?? '' : edit.link.trim();
  const assumes = edit.assumes ? edit.assumes.map(k => k.trim()).filter(Boolean) : was.assumes ?? [];
  const establishes = edit.establishes ? edit.establishes.map(k => k.trim()).filter(Boolean) : was.establishes ?? [];
  if ([purpose, link, ...assumes, ...establishes].some(x => x.length > 600) || assumes.length > 12 || establishes.length > 12) errors.push('Purpose and link are a line each; assumes and establishes at most 12 lines.');
  if (errors.length) return { errors, warnings };

  // Every confirmed anchor needs its part; an inferred one (a guess from before anchors) lets go when its part goes.
  const parts = new Set(narration.map(n => n.id));
  const lost = [...beats.map(c => ['Beat', c] as const), ...type.map(c => ['Type cue', c] as const), ...sfx.map(c => ['Sound cue', c] as const)].filter(([, c]) => c[2] && !c[2].inferred && !parts.has(c[2].part));
  if (lost.length) return { errors: [`These land with a narration part you removed: ${lost.map(([what, c]) => `${what.toLowerCase()} "${c[1]}"`).join('; ')}. Anchor each to another part, or remove it, first.`], warnings };

  // A graph scene's words changed before its voice is measured: it runs as long as they take, as it was planned.
  const byWords = edit.script !== undefined && !was.voiceTiming && edit.duration === undefined;
  const d = edit.duration !== undefined ? round(duration) : byWords ? round(Math.min(MAX_SECONDS, Math.max(4, estimateSeconds(narration)))) : durationOf(was);
  const timed: StoryScene = { ...was, narration, end: was.start + d };
  // When the words or the length change, an anchored cue moves with its part: the same estimate the plan was timed by.
  const retimed = (!was.voiceTiming && (!!edit.narration || edit.script !== undefined)) || Math.abs(d - durationOf(was)) > 0.001;
  const follow = (cues: Cue[]) => {
    const kept = cues.map((c): Cue => c[2] && !parts.has(c[2].part) ? [c[0], c[1]] : c);
    return (retimed ? anchoredTimes(timed, kept) : kept).sort((a, b) => a[0] - b[0]);
  };
  [beats, type, sfx] = [follow(beats), follow(type), follow(sfx)];
  const stranded = [...beats.map(c => ['beat', c] as const), ...type.map(c => ['type cue', c] as const), ...sfx.map(c => ['sound cue', c] as const)].filter(([, c]) => c[0] >= d);
  if (stranded.length) {
    return { errors: [`These fall after the scene's new end at ${d} s: ${stranded.map(([what, c]) => `${what} at ${c[0]} s ("${c[1]}")`).join('; ')}. Move or remove them first.`], warnings };
  }
  const scene: StoryScene = {
    ...was, title, narration, motion, composition, end: was.start + d,
    ...(keep.length ? { keep } : { keep: undefined }),
    ...(purpose ? { purpose } : { purpose: undefined }),
    ...(link ? { link } : { link: undefined }),
    ...(assumes.length ? { assumes } : { assumes: undefined }),
    ...(establishes.length ? { establishes } : { establishes: undefined }),
    // Visuals repeat the beats; a scene planned with visuals only keeps them until it has beats.
    visuals: beats.length ? visualsOf(beats) : edit.beats ? [] : was.visuals,
    onScreen: draft ? draft.nodes.filter(n => n.type === 'text').map(n => String(n.params?.text ?? '')).filter(Boolean) : type.map(([, what]) => what),
    ...(draft && { draft }),
    ...(beats.length ? { beats } : { beats: undefined }),
    ...(type.length ? { type } : { type: undefined }),
    ...(sfx.length ? { sfx } : { sfx: undefined }),
  };
  // Fields left undefined go: a JSON file has no undefined.
  for (const k of ['beats', 'type', 'sfx', 'keep', 'purpose', 'link', 'assumes', 'establishes'] as const) if (scene[k] === undefined) delete scene[k];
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
  for (const k of ['purpose', 'link'] as const) if (r[k] !== undefined) { if (typeof r[k] !== 'string') return null; edit[k] = r[k] as string; }
  for (const k of ['assumes', 'establishes'] as const) if (r[k] !== undefined) { if (!Array.isArray(r[k]) || !(r[k] as unknown[]).every(m => typeof m === 'string')) return null; edit[k] = r[k] as string[]; }
  if (r.duration !== undefined) { if (typeof r.duration !== 'number') return null; edit.duration = r.duration; }
  if (r.narration !== undefined) { if (!Array.isArray(r.narration)) return null; edit.narration = r.narration as NarrationItem[]; }
  if (r.motion !== undefined) { if (!Array.isArray(r.motion) || !r.motion.every(m => typeof m === 'string')) return null; edit.motion = r.motion as string[]; }
  if (r.keep !== undefined) { if (!Array.isArray(r.keep) || !r.keep.every(m => typeof m === 'string')) return null; edit.keep = r.keep as string[]; }
  for (const k of ['beats', 'type', 'sfx'] as const) if (r[k] !== undefined) { if (!Array.isArray(r[k])) return null; edit[k] = r[k] as Cue[]; }
  if (r.script !== undefined) { if (typeof r.script !== 'string' || r.script.length > 20_000) return null; edit.script = r.script; }
  if (r.nodes !== undefined) { if (!Array.isArray(r.nodes) || r.nodes.length > 80) return null; edit.nodes = r.nodes as DraftNode[]; }
  if (r.dim !== undefined) { if (r.dim !== '3d' && r.dim !== '2d') return null; edit.dim = r.dim; }
  return edit;
}

/** Why readSceneEdit refuses an edit, in words a writer can fix it by: the fields it does not know, or the wrong kind. */
export function sceneEditProblem(raw: unknown): string {
  const known = `An edit changes ${EDIT_FIELDS.join(', ')}`;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return `${known}: send them as an object.`;
  const unknown = Object.keys(raw).filter(k => !(EDIT_FIELDS as readonly string[]).includes(k));
  if (unknown.length) return `${known}; not ${unknown.join(', ')}${unknown.some(k => ['camera', 'visuals', 'onScreen'].includes(k)) ? ' (a camera move goes in beats or motion; visuals and onScreen are worked out from beats and type)' : ''}. Nothing was changed: send it again without ${unknown.length === 1 ? 'it' : 'them'}.`;
  return `${known}: title, composition, purpose and link are text; duration a number; motion, keep, assumes and establishes lists of text; narration a list of parts; beats, type and sfx lists of [seconds, text]; on a scene planned as a graph, script its narration with tags as one text, nodes a list of {id, type, about, params?} and dim "3d" or "2d". Nothing was changed.`;
}

/** A scene's fields as an edit compares them: what the creator changes, not what is worked out from it. */
const fieldsOf = (s: StoryScene): Record<string, unknown> => {
  const { shot: _, start: _start, end: _end, ...content } = s;
  return { ...content, beats: s.beats ?? [], type: s.type ?? [], sfx: s.sfx ?? [], keep: s.keep ?? [], duration: round(durationOf(s)) };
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
  for (const key of ['title', 'kicker', 'lede', 'legend', 'categories', 'chapters', 'production', 'entities', 'target', 'duration'] as const) add(key, before[key], after[key]);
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

/** What is still open in a planned storyboard, in words: empty means the plan is ready to produce. */
export function planProblems(doc: StoryboardDoc): string[] {
  const findings = doc.review?.findings ?? [], blockers: string[] = [];
  const open = findings.filter(f => f.kind === 'factual' && !f.resolved);
  if (open.length) blockers.push(`${open.length} factual problem${open.length === 1 ? ' is' : 's are'} still open: regenerate the plan to fix ${open.length === 1 ? 'it' : 'them'}, or settle ${open.length === 1 ? 'it' : 'them'} in the Plan tab.`);
  // The brief's length was the first plan's target: how long the video runs since is the creator's call, never a blocker.
  return blockers;
}

