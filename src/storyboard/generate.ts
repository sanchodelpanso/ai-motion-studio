// Writing a new storyboard from a prompt: the instructions a model writes it from, and turning what it wrote
// into a storyboard the page can play. Models get timing arithmetic wrong (gaps, overlaps, a scene too short
// for its narration), so timing is rebuilt here from each scene's length rather than trusted.
import { BOARD_NAME, checkStoryboard, type Cue, type StoryboardDoc, type StoryScene } from './types.ts';

export interface BoardRequest {
  /** What the video is about, in the user's words. */
  prompt: string;
  /** How long the video should run, in minutes. */
  minutes: number;
  /** Art direction, kept as the storyboard's look. */
  look?: string;
}

/** Narration is spoken at about this many words a second (the voice-over runs at about 150 words a minute). */
export const WORDS_PER_SECOND = 2.4;
export const BOARD_MINUTES = [1, 2, 3, 5, 8] as const;

/**
 * Every storyboard is written for 2D motion graphics first: that is what its animatic is drawn as. A 3D version
 * is built from the animatic afterwards, scene by scene or as one Blender sequence.
 */
const STYLE = `STYLE: 2D motion graphics, After Effects style: flat shapes with soft shadows, kinetic type, shape layers that pop in with overshoot, staggered entrances, punch-ins, whips, iris and wipe transitions, arrows that draw on, counters that tick. Every scene is drawn as an animated 2D frame, so describe things that can be drawn flat and bold, and write camera and motion notes as an After Effects artist would (punch-in, whip pan, ease, overshoot, stagger), naming the transition into each scene (cut, punch-in, whip, iris, wipe, fade).`;

export const STORYBOARD_SYSTEM = `You are the director and writer of short educational explainer videos about computer science and engineering, in the spirit of the best YouTube explainers: one clear idea at a time, a concrete everyday analogy, visuals that do the explaining, narration that is spoken, not read.

You write a complete storyboard for one video as a single JSON object: the narration, and for every scene what is seen, how it moves, what it sounds like and what words appear on screen, timed to the second.

HOW TO WRITE IT
1. Find the arc: a hook that poses a question the viewer wants answered, an analogy that makes the idea graspable, the mechanism shown step by step, the cost or catch, and a payoff that answers the hook. Group it into chapters.
2. Write the narration first, scene by scene: short sentences, plain words, numbers written as a viewer would read them. Each scene is one idea.
3. Time every scene from its narration: about ${WORDS_PER_SECOND} words a second, plus room for the visuals to land. A scene runs 8 to 30 seconds.
4. For every scene, design what the viewer sees: 3 to 7 beats, each a visual event at a time within the scene, a new one every 2 to 4 seconds. Sound cues land on the beats. Type on screen is four words or fewer, in capitals.
5. Give colour a meaning (the legend), and keep it across every scene.

THE JSON
{
  "title": "…",                         the video's title
  "kicker": "…",                        one line above the title: series, episode, style
  "lede": "…",                          two sentences: what the video does and for whom
  "legend": [{"color": "#9FB48E", "label": "Sage: the right answer"}, …],     3 to 5 colours and what each means
  "categories": {"hook": {"label": "Hook", "color": "#C49A86"}, …},        the kinds of scene (hook, analogy, mechanism, cost, payoff…)
  "chapters": [{"id": "order", "name": "Order", "title": "Keeping things in order"}, …],
  "production": {
    "heroShots": [{"title": "Cold open", "text": "beat → beat → beat"}],   the 2 to 4 showpiece scenes
    "continuity": ["…"],               rules every scene follows: how things enter, travel and land, transitions, type
    "openQuestions": ["…"]
  },
  "scenes": [ { one object per scene, in order, like the example below } ]
}

A SCENE (an example of the depth expected; times inside a scene are seconds from its start):
{
  "id": "split-the-shelf",               lowercase-with-dashes, unique
  "title": "Halve it, then halve it again",
  "short": "Halving",                    one or two words for the timeline
  "seconds": 18,                         how long the scene runs
  "category": "mechanism",              a key of "categories"
  "chapter": "search",                  an id from "chapters"
  "hero": false,
  "camera": {"shot": "Medium wide, 35 mm", "angle": "Three-quarter, slightly above", "move": "Slow push in as the range narrows", "transition": "Match cut on the shelf"},
  "narration": [
    "Open the book in the middle. Too far? Then everything after that page is gone.",
    {"pause": "the half slides away", "weight": 4},
    "Halve what is left, and again. A thousand pages take ten looks."
  ],
  "visuals": ["0.0s A row of 16 tiles on a matte shelf, a cursor at the middle", "3.0s The right half dims and slides away", "7.0s Cursor jumps to the middle of what is left", "11.0s Counter ticks: 1, 2, 3, 4 looks", "15.0s Type: TEN LOOKS"],
  "motion": ["Tiles drop in with a stagger of 2 frames and settle with overshoot.", "The discarded half slides back on rails and fades into the dark.", "The cursor travels in an arc, eased out, and lands with a small squash."],
  "onScreen": ["TEN LOOKS"],
  "composition": "The shelf runs across the lower third; the cursor and counter share the upper right.",
  "focus": [0.5, 0.55],                 where the eye lands, as fractions across and down
  "beats": [[0, "Row of 16 tiles, cursor at the middle"], [3, "Right half dims and slides away"], [7, "Cursor jumps to the middle of what is left"], [11, "Counter ticks through four looks"], [15, "Type: ten looks"]],
  "sfx": [[0, "soft thud"], [3, "slide"], [7, "zip"], [11, "tick ×4"], [15, "pop"]],
  "type": [[15, "TEN LOOKS"]]
}

RULES
- Reply with the JSON object only: no markdown fence, no commentary.
- Every scene has every field shown. "narration" is a list of sentences and pauses: a pause is {"pause": what happens in it, "weight": the words it stands in for}.
- "visuals" are the beats again, each starting with its time ("3.0s …"). Beat, sound and type times lie within the scene.
- Narration is the script read aloud: no stage directions, no "In this video", no lists, no jargon before it is shown.
- Every number, count and fact is correct and agrees with every other scene: work out the arithmetic before you write it (a million halves down to one in about twenty steps, not ten).
- The first scene is a hero shot that hooks; the last pays it off.`;

/** The request as the model reads it. */
export function boardPrompt(r: BoardRequest): string {
  const seconds = Math.round(r.minutes * 60);
  return [
    `Write the storyboard for this video:\n${r.prompt.trim()}`,
    `Length: about ${r.minutes} minute${r.minutes === 1 ? '' : 's'} (${seconds} seconds) in total, so about ${Math.round(seconds * WORDS_PER_SECOND * 0.85)} words of narration over ${Math.max(3, Math.round(seconds / 20))} to ${Math.max(4, Math.round(seconds / 13))} scenes.`,
    STYLE,
    r.look?.trim() ? `ART DIRECTION from the user, which every scene follows:\n${r.look.trim()}` : '',
  ].filter(Boolean).join('\n\n');
}

/** The JSON object in a reply: fenced or not, with or without words around it. */
export function extractJson(text: string): unknown {
  const fenced = /```(?:json)?\s*([\s\S]*?)```/.exec(text)?.[1] ?? text;
  const start = fenced.indexOf('{'), end = fenced.lastIndexOf('}');
  if (start < 0 || end <= start) throw new Error('The reply has no JSON object in it.');
  return JSON.parse(fenced.slice(start, end + 1));
}

export const slug = (s: string, max = 40) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, max).replace(/-+$/, '');

const text = (v: unknown, fallback = '') => typeof v === 'string' ? v.trim() : fallback;
const strings = (v: unknown) => Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && !!x.trim()).map(x => x.trim()) : [];
const round = (n: number, step = 0.5) => Math.round(n / step) * step;
const GREYS = ['#8E9AA6', '#AFA77C', '#C49A86', '#B98A9A', '#9FB48E', '#D9A54E'];

/** [seconds, text] pairs, from the forms models write them in, inside the scene and in order. */
function cues(v: unknown, duration: number): Cue[] {
  if (!Array.isArray(v)) return [];
  return v.flatMap(c => {
    const pair = Array.isArray(c) ? [c[0], c[1]] : c && typeof c === 'object' ? [(c as { t?: unknown; at?: unknown; time?: unknown }).t ?? (c as { at?: unknown }).at ?? (c as { time?: unknown }).time, (c as { text?: unknown; what?: unknown }).text ?? (c as { what?: unknown }).what] : [];
    const t = Number(pair[0]), what = text(pair[1]);
    return Number.isFinite(t) && what ? [[Math.min(Math.max(0, t), Math.max(0, duration - 0.5)), what] as Cue] : [];
  }).sort((a, b) => a[0] - b[0]);
}

const spoken = (narration: StoryScene['narration']) =>
  narration.reduce((n, item) => n + (typeof item === 'string' ? item.split(/\s+/).filter(Boolean).length : item.weight), 0);

/**
 * What a model wrote, as a storyboard: defaults filled in, every reference resolved, and the timing rebuilt so
 * scenes follow one another without gaps and each is long enough to speak its narration.
 */
export function normalizeBoard(raw: unknown, id: string, look?: string): { doc?: StoryboardDoc; errors: string[] } {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const rawScenes = Array.isArray(r.scenes) ? r.scenes as Record<string, unknown>[] : [];
  if (!rawScenes.length) return { errors: ['There are no scenes.'] };

  const categories: StoryboardDoc['categories'] = {};
  if (r.categories && typeof r.categories === 'object') {
    for (const [key, c] of Object.entries(r.categories as Record<string, { label?: unknown; color?: unknown }>)) {
      const k = slug(key) || key;
      categories[k] = { label: text(c?.label, key), color: /^#[0-9a-f]{6}$/i.test(text(c?.color)) ? text(c?.color) : GREYS[Object.keys(categories).length % GREYS.length] };
    }
  }
  const chapters: StoryboardDoc['chapters'] = (Array.isArray(r.chapters) ? r.chapters as Record<string, unknown>[] : [])
    .map(c => ({ id: slug(text(c?.id) || text(c?.name)), name: text(c?.name) || text(c?.title), title: text(c?.title) || text(c?.name) }))
    .filter(c => c.id && c.name && c.title);

  const ids = new Set<string>();
  let start = 0;
  const scenes: StoryScene[] = rawScenes.map((s, i) => {
    const narration: StoryScene['narration'] = (Array.isArray(s.narration) ? s.narration : typeof s.narration === 'string' ? [s.narration] : []).flatMap((n): StoryScene['narration'] =>
      typeof n === 'string' ? (n.trim() ? [n.trim()] : [])
        : n && typeof n === 'object' && typeof (n as { pause?: unknown }).pause === 'string' ? [{ pause: (n as { pause: string }).pause, weight: Math.max(1, Number((n as { weight?: unknown }).weight) || 3) }] : []);
    const asked = Number(s.seconds ?? (Number(s.end) - Number(s.start)));
    const duration = round(Math.min(60, Math.max(4, Number.isFinite(asked) ? asked : 0, spoken(narration) / WORDS_PER_SECOND + 1.5)));
    let sceneId = slug(text(s.id) || text(s.title)) || `scene-${i + 1}`;
    while (ids.has(sceneId)) sceneId = `${sceneId}-${i + 1}`;
    ids.add(sceneId);
    const category = slug(text(s.category)) || 'scene';
    categories[category] ??= { label: text(s.category) || 'Scene', color: GREYS[Object.keys(categories).length % GREYS.length] };
    let chapter = slug(text(s.chapter));
    if (!chapters.some(c => c.id === chapter)) chapter = chapters.at(-1)?.id ?? 'main';
    const camera = (s.camera && typeof s.camera === 'object' ? s.camera : {}) as Record<string, unknown>;
    const focus = Array.isArray(s.focus) && s.focus.length === 2 && s.focus.every(v => typeof v === 'number') ? (s.focus as number[]).map(v => Math.min(1, Math.max(0, v))) as [number, number] : [0.5, 0.5] as [number, number];
    const beats = cues(s.beats, duration), type = cues(s.type, duration);
    const visuals = strings(s.visuals);
    const scene: StoryScene = {
      id: sceneId,
      title: text(s.title) || `Scene ${i + 1}`,
      short: text(s.short) || (text(s.title) || `Scene ${i + 1}`).split(/\s+/).slice(0, 2).join(' '),
      start, end: start + duration,
      category, chapter,
      ...(s.hero === true && { hero: true }),
      camera: { shot: text(camera.shot), angle: text(camera.angle), move: text(camera.move), transition: text(camera.transition, i ? 'Cut' : 'Fade up from black') },
      narration,
      visuals: visuals.length ? visuals : beats.map(([t, what]) => `${t.toFixed(1)}s ${what}`),
      motion: strings(s.motion),
      onScreen: strings(s.onScreen).length ? strings(s.onScreen) : type.map(([, what]) => what),
      composition: text(s.composition),
      focus,
      thumb: beats.length ? Math.min(0.95, (beats[Math.floor(beats.length / 2)][0] + 1) / duration) : 0.5,
      ...(beats.length && { beats }),
      ...(cues(s.sfx, duration).length && { sfx: cues(s.sfx, duration) }),
      ...(type.length && { type }),
    };
    start += duration;
    return scene;
  });
  if (!chapters.length) chapters.push({ id: 'main', name: 'Main', title: text(r.title) || 'Main' });
  // A scene sent to a chapter that never appeared went to the last one; make sure it exists.
  for (const s of scenes) if (!chapters.some(c => c.id === s.chapter)) chapters.push({ id: s.chapter, name: s.chapter, title: s.chapter });

  const legend = (Array.isArray(r.legend) ? r.legend as Record<string, unknown>[] : [])
    .map(l => ({ color: text(l?.color), label: text(l?.label) }))
    .filter(l => /^#[0-9a-f]{6}$/i.test(l.color) && l.label);
  const production = r.production && typeof r.production === 'object' ? r.production as Record<string, unknown> : {};
  const heroShots = (Array.isArray(production.heroShots) ? production.heroShots as Record<string, unknown>[] : [])
    .map(h => ({ title: text(h?.title), text: text(h?.text) })).filter(h => h.title && h.text);

  const doc: StoryboardDoc = {
    version: 1,
    id,
    title: text(r.title) || 'Untitled storyboard',
    ...(text(r.kicker) && { kicker: text(r.kicker) }),
    ...(text(r.lede) && { lede: text(r.lede) }),
    source: 'Written from a prompt on the storyboard page',
    duration: start,
    legend,
    categories,
    chapters: chapters.filter(c => scenes.some(s => s.chapter === c.id)),
    scenes,
    production: {
      ...(heroShots.length && { heroShots }),
      ...(strings(production.continuity).length && { continuity: strings(production.continuity) }),
      ...(strings(production.openQuestions).length && { openQuestions: strings(production.openQuestions) }),
    },
    ...(look?.trim() && { look: { notes: look.trim(), refs: [] } }),
  };
  const problems = scenes.filter(s => !s.narration.some(n => typeof n === 'string')).map(s => `Scene "${s.id}" has no narration.`);
  const { errors } = checkStoryboard(doc);
  return problems.length || errors.length ? { errors: [...problems, ...errors] } : { doc, errors: [] };
}

/** A storyboard id from its title that no storyboard has yet. */
export function freeBoardId(title: string, taken: Set<string>): string {
  const base = slug(title, 40) || 'storyboard';
  let id = BOARD_NAME.test(base) ? base : `board-${base}`.slice(0, 40);
  for (let n = 2; taken.has(id); n++) id = `${base.slice(0, 36)}-${n}`;
  return id;
}

/** The repair turn after a reply that could not be used. */
export const repairPrompt = (errors: string[]) =>
  `That storyboard could not be used:\n${errors.slice(0, 12).map(e => `- ${e}`).join('\n')}\n\nReply with the whole corrected storyboard as one JSON object, nothing else.`;
