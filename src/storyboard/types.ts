// A storyboard: the plan for a whole video, scene by scene, imported from a storyboard artifact. Each of its
// scenes can be built as a 3D shot, which is an ordinary CS Motion scene file in scenes/. The storyboard file
// (storyboards/<id>.json) holds the plan and, per scene, the production state of its shot.

export interface StoryPause { pause: string; weight: number }
export type NarrationItem = string | StoryPause;

export interface StoryCamera { shot: string; angle: string; move: string; transition: string }

/** One agent run on a shot, newest first in `Shot.runs`. */
export interface ShotRun {
  at: number;
  engine: string;
  model: string;
  direction: string;
  fresh: boolean;
  ok: boolean;
  /** What the agent said it did, without its "Missing:" list. */
  summary: string;
  error?: string;
  seconds: number;
  cost?: number;
  /** What it did, one line per tool call, so a run that stopped can be continued. */
  steps?: string[];
  /** The `at` of the stopped run this one continued. */
  continues?: number;
}

/** A scene's 3D shot: which scene file it is, what it should look like, and what the renderer lacked. */
export interface Shot {
  /** The CS Motion scene, once one has been built. */
  scene?: string;
  /** Style references for this shot alone, as paths under scenes/ ("refs/<file>"). */
  refs?: string[];
  /** Renderer features the last run needed and could not express. */
  gaps?: string[];
  runs?: ShotRun[];
}

export interface StoryScene {
  id: string;
  title: string;
  short: string;
  /** Seconds from the start of the video. */
  start: number;
  end: number;
  category: string;
  chapter: string;
  hero?: boolean;
  new?: boolean;
  camera: StoryCamera;
  narration: NarrationItem[];
  visuals: string[];
  motion: string[];
  onScreen: string[];
  composition: string;
  /** Where the eye should land, as fractions of the frame. */
  focus: [number, number];
  /** The moment the scene's card shows, as a fraction of the scene. */
  thumb: number;
  shot?: Shot;
}

export interface StoryChapter { id: string; name: string; title: string }

export interface StoryboardDoc {
  version: 1;
  /** Also the prefix of its shots' scene files. */
  id: string;
  title: string;
  kicker?: string;
  lede?: string;
  /** Where the storyboard came from, such as the artifact it was imported from. */
  source?: string;
  /** The 2D animatic that draws its scenes (src/storyboard/sketches). Without one, scenes draw as text cards. */
  sketch?: string;
  duration: number;
  /** Where the playhead starts. */
  start?: number;
  legend: { color: string; label: string; ghost?: boolean }[];
  categories: Record<string, { label: string; color: string }>;
  chapters: StoryChapter[];
  scenes: StoryScene[];
  production?: { heroShots?: { title: string; text: string }[]; continuity?: string[]; openQuestions?: string[] };
  /** The look every shot shares: art direction in words, and style references. */
  look?: { notes: string; refs: string[] };
}

export const BOARD_NAME = /^[a-z0-9][a-z0-9_-]{0,47}$/;
const SCENE_NAME = /^[a-z0-9][a-z0-9_-]{0,63}$/;
const REF_PATH = /^refs\/[a-z0-9][a-z0-9_.-]{0,120}\.(png|jpe?g|webp|gif)$/;

export const pad2 = (n: number) => String(n).padStart(2, '0');
export const timecode = (s: number) => `${Math.floor(s / 60)}:${pad2(Math.floor(s % 60))}`;
export const durationOf = (s: StoryScene) => s.end - s.start;

export function sceneAt(doc: StoryboardDoc, t: number) {
  for (let i = doc.scenes.length - 1; i >= 0; i--) if (t >= doc.scenes[i].start) return i;
  return 0;
}

/** The scene file a shot is written to: the one it already has, or `<board>-<nn>-<scene>`. */
export function shotName(doc: StoryboardDoc, index: number) {
  const scene = doc.scenes[index];
  return scene.shot?.scene ?? `${doc.id}-${pad2(index + 1)}-${scene.id}`.slice(0, 64).replace(/-+$/, '');
}

export interface NarrationPart {
  text: string;
  pause: boolean;
  /** Which narration paragraph it belongs to. */
  para: number;
  /** Where it starts and ends, as fractions of the scene. */
  a: number;
  b: number;
}

/**
 * The narration split into sentences, each given a share of the scene by its word count; a pause is weighted
 * as the words it stands in for. Without a recorded voice-over this is the best timing there is.
 */
export function narrationParts(scene: StoryScene): NarrationPart[] {
  const parts: { text: string; pause: boolean; para: number; w: number }[] = [];
  scene.narration.forEach((item, para) => {
    if (typeof item !== 'string') { parts.push({ text: item.pause, pause: true, para, w: item.weight }); return; }
    for (const text of item.split(/(?<=[.?!]["”]?)\s+(?=["“A-Z0-9])/)) parts.push({ text, pause: false, para, w: text.split(/\s+/).length });
  });
  const total = parts.reduce((sum, p) => sum + p.w, 0) || 1;
  let acc = 0;
  return parts.map(({ w, ...p }) => { const a = acc / total; acc += w; return { ...p, a, b: acc / total }; });
}

export const wordCount = (doc: StoryboardDoc) =>
  doc.scenes.reduce((sum, s) => sum + s.narration.reduce((n, item) => n + (typeof item === 'string' ? item.split(/\s+/).length : 0), 0), 0);

/** Where a chapter starts: its first scene. */
export const chapterStart = (doc: StoryboardDoc, chapter: string) => doc.scenes.find(s => s.chapter === chapter)?.start ?? 0;
export const chapterEnd = (doc: StoryboardDoc, chapter: string) => doc.scenes.findLast(s => s.chapter === chapter)?.end ?? 0;

/**
 * The renderer features a run reported missing: the "- feature: why" lines after "Missing:" in its answer.
 * "Missing: none" is an empty list.
 */
export function parseGaps(text: string): { summary: string; gaps: string[] } {
  // The heading as models write it: "Missing:", "**Missing:**" or "**Missing**:".
  const heading = /^\s*\**missing\**\s*:\**/im;
  const at = text.search(heading);
  if (at < 0) return { summary: text.trim(), gaps: [] };
  const summary = text.slice(0, at).trim();
  const rest = text.slice(at).replace(heading, '');
  const gaps = rest.split('\n').map(line => line.replace(/^\s*[-*•]\s*/, '').replace(/\*\*/g, '').trim())
    .filter(line => line && !/^none\.?$/i.test(line));
  return { summary, gaps };
}

const strings = (v: unknown) => Array.isArray(v) && v.every(x => typeof x === 'string');
const text = (v: unknown) => typeof v === 'string' && v.trim().length > 0;

/** Structural check of a storyboard file, with the problems in words. */
export function checkStoryboard(raw: unknown): { doc?: StoryboardDoc; errors: string[] } {
  const errors: string[] = [];
  const d = raw as Partial<StoryboardDoc>;
  if (!d || typeof d !== 'object' || Array.isArray(d)) return { errors: ['A storyboard is a JSON object.'] };
  if (d.version !== 1) errors.push('version must be 1.');
  if (typeof d.id !== 'string' || !BOARD_NAME.test(d.id)) errors.push('id must be lowercase letters, digits, - and _ (e.g. "arrays").');
  if (!text(d.title)) errors.push('title is missing.');
  if (typeof d.duration !== 'number' || d.duration <= 0) errors.push('duration must be a positive number of seconds.');
  if (!Array.isArray(d.legend)) errors.push('legend must be a list.');
  if (!d.categories || typeof d.categories !== 'object') errors.push('categories must be an object.');
  if (!Array.isArray(d.chapters) || !d.chapters.every(c => c && text(c.id) && text(c.name) && text(c.title))) errors.push('chapters must be a list of {id, name, title}.');
  if (!Array.isArray(d.scenes) || !d.scenes.length) errors.push('scenes must be a non-empty list.');
  if (d.look && (typeof d.look.notes !== 'string' || !strings(d.look.refs) || !d.look.refs.every(r => REF_PATH.test(r)))) errors.push('look must be {notes, refs} with refs like "refs/<file>.png".');
  if (errors.length) return { errors };
  const ids = new Set<string>();
  d.scenes!.forEach((s, i) => {
    const at = `scenes[${i}]`;
    if (!s || typeof s !== 'object') { errors.push(`${at} is not an object.`); return; }
    if (typeof s.id !== 'string' || !SCENE_NAME.test(s.id)) errors.push(`${at}.id must be lowercase letters, digits and dashes.`);
    else if (ids.has(s.id)) errors.push(`${at}.id "${s.id}" is used twice.`);
    ids.add(s.id);
    if (!text(s.title) || !text(s.short)) errors.push(`${at} needs a title and a short title.`);
    if (typeof s.start !== 'number' || typeof s.end !== 'number' || s.end <= s.start) errors.push(`${at} needs start < end, in seconds.`);
    if (!d.categories![s.category]) errors.push(`${at}.category "${s.category}" is not one of the categories.`);
    if (!d.chapters!.some(c => c.id === s.chapter)) errors.push(`${at}.chapter "${s.chapter}" is not one of the chapters.`);
    if (!s.camera || ![s.camera.shot, s.camera.angle, s.camera.move, s.camera.transition].every(v => typeof v === 'string')) errors.push(`${at}.camera needs shot, angle, move and transition.`);
    if (!Array.isArray(s.narration) || !s.narration.every(n => typeof n === 'string' || (n && typeof n.pause === 'string' && typeof n.weight === 'number'))) errors.push(`${at}.narration must be sentences and {pause, weight} items.`);
    if (!strings(s.visuals) || !strings(s.motion) || !strings(s.onScreen)) errors.push(`${at} needs visuals, motion and onScreen lists.`);
    if (typeof s.composition !== 'string') errors.push(`${at}.composition must be text.`);
    if (!Array.isArray(s.focus) || s.focus.length !== 2 || !s.focus.every(v => typeof v === 'number')) errors.push(`${at}.focus must be [x, y] fractions.`);
    if (typeof s.thumb !== 'number') errors.push(`${at}.thumb must be a fraction of the scene.`);
    if (s.shot) {
      if (s.shot.scene !== undefined && (typeof s.shot.scene !== 'string' || !SCENE_NAME.test(s.shot.scene))) errors.push(`${at}.shot.scene is not a scene name.`);
      if (s.shot.refs !== undefined && (!strings(s.shot.refs) || !s.shot.refs.every(r => REF_PATH.test(r)))) errors.push(`${at}.shot.refs must be paths like "refs/<file>.png".`);
      if (s.shot.gaps !== undefined && !strings(s.shot.gaps)) errors.push(`${at}.shot.gaps must be a list of text.`);
    }
  });
  return errors.length ? { errors } : { doc: d as StoryboardDoc, errors };
}

/** A change the page makes to a storyboard: the look, and per scene its shot's fields. */
export interface StoryboardPatch {
  look?: Partial<NonNullable<StoryboardDoc['look']>>;
  shots?: Record<string, Partial<Shot>>;
}

export function mergeStoryboard(doc: StoryboardDoc, patch: StoryboardPatch): StoryboardDoc {
  const look = patch.look ? { notes: '', refs: [], ...doc.look, ...patch.look } : doc.look;
  const scenes = doc.scenes.map(s => {
    const change = patch.shots?.[s.id];
    return change ? { ...s, shot: { ...s.shot, ...change } } : s;
  });
  return { ...doc, ...(look && { look }), scenes };
}

/**
 * Bring production state across when a newer cut of a storyboard is imported: the look, and each shot whose
 * scene still exists (matched by id). Everything else comes from the new cut.
 */
export function carryProduction(next: StoryboardDoc, previous: StoryboardDoc | null): StoryboardDoc {
  if (!previous) return next;
  const shots = new Map(previous.scenes.map(s => [s.id, s.shot]));
  return {
    ...next,
    look: next.look?.notes || next.look?.refs.length ? next.look : previous.look,
    scenes: next.scenes.map(s => s.shot || !shots.get(s.id) ? s : { ...s, shot: shots.get(s.id) }),
  };
}
