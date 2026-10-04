// Planning a new storyboard from a brief: the instructions a model plans it from, and turning what it wrote into a
// storyboard the page can play. The evidence cards and the planning procedure (library/learning) are read fresh
// for every plan by the job and added to the instructions here. Models get timing arithmetic wrong (gaps,
// overlaps, a scene too short for its narration), so timing is rebuilt here from each scene's length rather than
// trusted.
import { BOARD_NAME, checkStoryboard, type Cue, type ExplanationBrief, type StoryboardDoc, type StoryScene } from './types.ts';

export interface BoardRequest {
  /** What the video is about, in the creator's words: the brief's topic when there is a brief. */
  prompt: string;
  /** How long the video should run, in minutes. */
  minutes: number;
  /** Art direction, kept as the storyboard's look for later; the plan is not written to it. */
  look?: string;
  /** What to explain and to whom. */
  brief?: ExplanationBrief;
  /** The earlier videos the brief builds on: their titles and what they explained. */
  earlier?: { title: string; objective: string }[];
}

/** Narration is spoken at about this many words a second (the voice-over runs at about 150 words a minute). */
export const WORDS_PER_SECOND = 2.4;
export const BOARD_MINUTES = [1, 2, 3, 5, 8] as const;
/** Raised whenever the planning instructions change, so a board says which ones planned it. */
export const PLANNING_VERSION = 4;

/**
 * The planner's instructions before the guidance is added (planningSystem). Domain-neutral: the plan is drawn
 * first as a plain mock, and its look is chosen later, so it says what is shown and why, not how it looks.
 */
export const STORYBOARD_SYSTEM = `You plan visual explanations: short videos that make one idea clear to a stated audience, in any field. You write the whole plan for one video as a single JSON object: the narration, and for every scene what is on screen, what changes and when, where the viewer should look, and the few words that appear on screen, timed to the second.

The plan is drawn first as a plain mock for review: labelled boxes, rows of cells, arrows, groups, simple icons and plots in greys, with the colour language as the only colour. It is then produced in a look, in 2D or 3D, which is free to stage it anew: its own depictions (a row of cells may become lockers or books), camera moves, scale and composition, as long as it keeps what the plan says must stay true. So describe what is shown by what it is and what it stands for, never by its style, and for every scene say what must stay true in any picture of it.

HOW TO WRITE IT
1. Work through the planning procedure below before you write: the objective, the prerequisites, the structure, the evidence for each claim.
2. Write the narration scene by scene: short spoken sentences in plain words, numbers written as a viewer would read them. Each scene is one step of the explanation.
3. Time each scene from its narration, about ${WORDS_PER_SECOND} words a second, plus room to look: a hold wherever the viewer needs to read or think.
4. For every scene, plan what the viewer sees as beats: timed visual events, each landing with the words about it. Use as many beats as the idea needs; a still hold is a beat too.
5. Give colour a meaning (the legend) only where it helps tell things apart, and keep it the same in every scene.

THE JSON
{
  "title": "…",                         the video's title
  "kicker": "…",                        one line above the title: the series or the subject
  "lede": "…",                          two sentences: what the viewer will understand afterwards, and who it is for
  "legend": [{"color": "#5FA8A0", "label": "Teal: a request in flight"}, …],   0 to 5 colours and what each means
  "categories": {"setup": {"label": "Setup", "color": "#8E9AA6"}, …},           the kinds of scene this video has, named for what they do
  "chapters": [{"id": "spread", "name": "Spread", "title": "Spreading the load"}, …],
  "production": {
    "heroShots": [],                    the scenes that matter most, if any: {"title": "…", "text": "beat → beat → beat"}
    "continuity": ["…"],               what stays the same from scene to scene: where things sit, what each colour means
    "openQuestions": ["…"]             what the creator should decide
  },
  "scenes": [ { one object per scene, in order, like the example below } ]
}

A SCENE (an example of the form, not of the content; times inside a scene are seconds from its start):
{
  "id": "round-robin",                   lowercase-with-dashes, unique
  "title": "Taking turns",
  "short": "Turns",                      one or two words for the timeline
  "seconds": 14,                         how long the scene runs
  "category": "mechanism",              a key of "categories"
  "chapter": "spread",                  an id from "chapters"
  "hero": false,
  "camera": {"shot": "Wide", "angle": "Straight on", "move": "Static", "transition": "Cut"},
  "narration": [
    "The balancer hands each new request to the next server in line.",
    {"pause": "the fourth request goes back to the first server", "weight": 4},
    "Every server gets the same share, and none sits idle."
  ],
  "visuals": ["0.0s Balancer on the left, three idle servers on the right", "2.0s Request 1 travels to server 1", "4.5s Requests 2 and 3 go to servers 2 and 3", "8.0s Request 4 goes back to server 1, which is highlighted", "11.0s Hold on the even spread"],
  "motion": ["Each request slides along its arrow to its server; nothing else moves."],
  "onScreen": ["Round robin"],
  "composition": "Balancer at left centre, three servers stacked at right; requests travel left to right.",
  "keep": ["The balancer and all three servers stay in view", "Requests reach the servers in turn: 1, 2, 3, then 1 again", "Each request is numbered where it lands"],   what any picture of this scene must keep true, in any look
  "focus": [0.62, 0.5],                 where the eye should land, as fractions across and down
  "beats": [[0, "Balancer and three idle servers"], [2, "Request 1 travels to server 1"], [4.5, "Requests 2 and 3 go to servers 2 and 3"], [8, "Request 4 goes back to server 1"], [11, "Hold on the even spread"]],
  "sfx": [],
  "type": [[2, "Round robin"]]
}

RULES
- Reply with the JSON object only: no markdown fence, no commentary.
- Every scene has every field shown; "sfx", "type", "motion" and "onScreen" may be empty lists. "narration" is a list of sentences and pauses: a pause is {"pause": what happens in it, "weight": the words it stands in for}.
- Every scene has at least one spoken sentence: a hold sits inside a narrated scene, as a pause.
- "visuals" are the beats again, each starting with its time ("3.0s …"). Beat, sound and type times lie within the scene.
- Narration is the script read aloud: no stage directions, no "In this video", no term before it is introduced.
- Every number, count and fact is correct, agrees with the brief's facts and with every other scene: work out the arithmetic before you write it.
- On-screen words are in ordinary case, except names and code.
- "keep" lists, in two to five short lines, what any picture of the scene must keep true for the explanation to work: counts, order, values, the words that must be readable, what must stay in view, and a particular picture only when the explanation relies on it (an analogy the narration names). Everything else is the look's to choose.`;

/** What the planner knows about explaining: the active evidence cards and the planning procedure. */
export interface PlanningGuidance {
  /** The active cards: the rule each gives, and where it stops. */
  cards: { id: string; version: number; title: string; rule: string; boundary: string }[];
  /** The planning skill (library/learning/skills/explanation-planning/SKILL.md), without its frontmatter. */
  skill: string;
}

/** The planner's instructions with the guidance in them: what a plan is written from, and what its hash covers. */
export function planningSystem(g: PlanningGuidance): string {
  return [
    STORYBOARD_SYSTEM,
    g.cards.length ? `EVIDENCE-BASED RULES (follow each within its boundary)\n${g.cards.map(c => `- [${c.id}@${c.version}] ${c.title}. ${c.rule} Boundary: ${c.boundary}`).join('\n')}` : '',
    g.skill.trim() ? `THE PLANNING PROCEDURE\n${g.skill.trim()}` : '',
  ].filter(Boolean).join('\n\n');
}

const listOf = (items: string[] = []) => items.map(x => `- ${x}`).join('\n');

/** The request as the model reads it: the brief in plain sections, and the length. */
export function boardPrompt(r: BoardRequest): string {
  const seconds = Math.round(r.minutes * 60), b = r.brief;
  const hook = !b?.hook || b.hook.mode === 'auto' ? 'Open with a hook only if it poses the question the video answers.'
    : b.hook.mode === 'none' ? 'No hook: start with the idea itself.' : `Open with this: ${b.hook.text?.trim()}`;
  return [
    `Plan this video: ${(b?.topic ?? r.prompt).trim()}`,
    b && `AUDIENCE: ${b.audience.name}${b.audience.notes?.trim() ? `. ${b.audience.notes.trim()}` : ''}\nThey know:\n${listOf(b.audience.knows) || '- Nothing stated: introduce what you rely on.'}\nNew to them:\n${listOf(b.audience.newTo) || '- Nothing stated.'}`,
    r.earlier?.length && `EARLIER VIDEOS THEY HAVE SEEN (what these explained counts as known; refer back to them where it helps):\n${r.earlier.map(e => `- ${e.title}${e.objective ? `: ${e.objective}` : ''}`).join('\n')}`,
    b && (b.objective?.trim() ? `OBJECTIVE (what the viewer can explain afterwards): ${b.objective.trim()}` : 'OBJECTIVE: choose one that fits the topic and this audience, and state it in the lede.'),
    b?.misconceptions?.length && `MISCONCEPTIONS TO CORRECT (each one):\n${listOf(b.misconceptions)}`,
    b?.facts?.length && `FACTS (the plan agrees with every one; "supplied" ones are the creator's own, taken as given):\n${b.facts.map(f => `- ${f.statement}${f.source ? ` (${f.source})` : ''}${f.status === 'supplied' ? ' [supplied]' : ''}`).join('\n')}`,
    b?.leaveOut?.length && `LEAVE OUT (do not cover these):\n${listOf(b.leaveOut)}`,
    b && `HOOK: ${hook}`,
    `LENGTH: about ${r.minutes} minute${r.minutes === 1 ? '' : 's'} (${seconds} seconds) in total, so about ${Math.round(seconds * WORDS_PER_SECOND * 0.85)} words of narration over ${Math.max(3, Math.round(seconds / 20))} to ${Math.max(4, Math.round(seconds / 13))} scenes.`,
    b?.language?.trim() && !/^english$/i.test(b.language.trim()) && `LANGUAGE: write the narration and the on-screen words in ${b.language.trim()}.`,
  ].filter(Boolean).join('\n\n');
}

/** A rewrite of one scene: the plan around it, the scene as it is, and the creator's note. */
export function rewritePrompt(r: BoardRequest, doc: StoryboardDoc, index: number, note: string): string {
  const s = doc.scenes[index];
  const outline = doc.scenes.map((x, i) => `${i === index ? '→' : ' '} ${String(i + 1).padStart(2, '0')} "${x.id}" ${x.title} (${Math.round(x.end - x.start)} s): ${x.narration.filter(n => typeof n === 'string').join(' ')}`).join('\n');
  const { start: _s, end: _e, shot: _shot, thumb: _t, ...scene } = s;
  return [
    boardPrompt(r),
    `THE PLAN SO FAR\n${outline}`,
    `THE SCENE TO REWRITE (seconds: ${Math.round((s.end - s.start) * 10) / 10})\n${JSON.stringify(scene, null, 1)}`,
    `WHAT THE CREATOR WANTS CHANGED\n${note.trim()}`,
    'Rewrite only this scene, keeping its id, so it still fits between its neighbours. Reply with that one scene as a JSON object in the same form, with "seconds": nothing else.',
  ].join('\n\n');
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

/** One scene as a model wrote it, at `start`: long enough to speak its narration, its cues inside it. */
function sceneFrom(s: Record<string, unknown>, i: number, place: { id: string; category: string; chapter: string; start: number }): StoryScene {
  const narration: StoryScene['narration'] = (Array.isArray(s.narration) ? s.narration : typeof s.narration === 'string' ? [s.narration] : []).flatMap((n): StoryScene['narration'] =>
    typeof n === 'string' ? (n.trim() ? [n.trim()] : [])
      : n && typeof n === 'object' && typeof (n as { pause?: unknown }).pause === 'string' ? [{ pause: (n as { pause: string }).pause, weight: Math.max(1, Number((n as { weight?: unknown }).weight) || 3) }] : []);
  const asked = Number(s.seconds ?? (Number(s.end) - Number(s.start)));
  const duration = round(Math.min(60, Math.max(4, Number.isFinite(asked) ? asked : 0, spoken(narration) / WORDS_PER_SECOND + 1.5)));
  const camera = (s.camera && typeof s.camera === 'object' ? s.camera : {}) as Record<string, unknown>;
  const focus = Array.isArray(s.focus) && s.focus.length === 2 && s.focus.every(v => typeof v === 'number') ? (s.focus as number[]).map(v => Math.min(1, Math.max(0, v))) as [number, number] : [0.5, 0.5] as [number, number];
  const beats = cues(s.beats, duration), type = cues(s.type, duration), sfx = cues(s.sfx, duration);
  const visuals = strings(s.visuals);
  return {
    id: place.id,
    title: text(s.title) || `Scene ${i + 1}`,
    short: text(s.short) || (text(s.title) || `Scene ${i + 1}`).split(/\s+/).slice(0, 2).join(' '),
    start: place.start, end: place.start + duration,
    category: place.category, chapter: place.chapter,
    ...(s.hero === true && { hero: true }),
    camera: { shot: text(camera.shot), angle: text(camera.angle), move: text(camera.move), transition: text(camera.transition, i ? 'Cut' : 'Fade up from black') },
    narration,
    visuals: visuals.length ? visuals : beats.map(([t, what]) => `${t.toFixed(1)}s ${what}`),
    motion: strings(s.motion),
    onScreen: strings(s.onScreen).length ? strings(s.onScreen) : type.map(([, what]) => what),
    composition: text(s.composition),
    ...(strings(s.keep).length && { keep: strings(s.keep).slice(0, 8) }),
    focus,
    thumb: beats.length ? Math.min(0.95, (beats[Math.floor(beats.length / 2)][0] + 1) / duration) : 0.5,
    ...(beats.length && { beats }),
    ...(sfx.length && { sfx }),
    ...(type.length && { type }),
  };
}

/**
 * A rewritten scene as a model wrote it, cleaned up as a planned one is, in the place of scene `index`: its id,
 * and its category and chapter unless it names ones the storyboard has.
 */
export function normalizeScene(raw: unknown, doc: StoryboardDoc, index: number): { scene?: StoryScene; errors: string[] } {
  const was = doc.scenes[index];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { errors: ['The reply is not one scene as a JSON object.'] };
  const s = raw as Record<string, unknown>, category = slug(text(s.category)), chapter = slug(text(s.chapter));
  const scene = sceneFrom(s, index, {
    id: was.id, start: was.start,
    category: doc.categories[category] ? category : was.category,
    chapter: doc.chapters.some(c => c.id === chapter) ? chapter : was.chapter,
  });
  return scene.narration.some(n => typeof n === 'string') ? { scene, errors: [] } : { errors: [`Scene "${was.id}" has no narration.`] };
}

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
    let sceneId = slug(text(s.id) || text(s.title)) || `scene-${i + 1}`;
    while (ids.has(sceneId)) sceneId = `${sceneId}-${i + 1}`;
    ids.add(sceneId);
    const category = slug(text(s.category)) || 'scene';
    categories[category] ??= { label: text(s.category) || 'Scene', color: GREYS[Object.keys(categories).length % GREYS.length] };
    let chapter = slug(text(s.chapter));
    if (!chapters.some(c => c.id === chapter)) chapter = chapters.at(-1)?.id ?? 'main';
    const scene = sceneFrom(s, i, { id: sceneId, category, chapter, start });
    start = scene.end;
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
