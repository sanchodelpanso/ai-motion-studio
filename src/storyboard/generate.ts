// Planning a new storyboard from a brief: the instructions a model plans it from, and turning what it wrote into a
// storyboard the page can play. The evidence cards and the planning procedure (library/learning) are read fresh
// for every plan by the job and added to the instructions here. The plan is the explanation, not the picture:
// what must be understood, what is said, and what each beat shows, anchored to the words it lands with. Times
// are worked out here from the narration (an estimate until the voice is measured), never asked of the model.
import { sourceHeading } from './markdown-source.ts';
import { BOARD_MINUTES, BOARD_NAME, CYRILLIC_WORDS_PER_SECOND, LENGTH_TOLERANCE, PAUSE_REASONS, SENTENCE_BREAK, SHORT_TOLERANCE, WORDS_PER_SECOND, anchoredTimes, beatsOf, checkStoryboard, durationOf, isPause, lengthFloor, lengthLimit, narrationLine, newPartId, partAt, pointsOf, partSeconds, pauseSeconds, spokenWords, timecode, type Cue, type CueAnchor, type Entity, type ExplanationBrief, type NarrationItem, type PauseReason, type PresentationAttachment, type ProductionTarget, type StoryboardDoc, type StoryScene } from './types.ts';

export { BOARD_MINUTES, WORDS_PER_SECOND };

export interface BoardRequest {
  /** What the video is about, in the creator's words: the brief's topic when there is a brief. */
  prompt: string;
  /** How long the video should run, in minutes. */
  minutes: number;
  /** Art direction, kept as the storyboard's look for later; the plan is not written to it. */
  look?: string;
  /** What it will be produced in, when decided; kept on the board, not sent to the planner. */
  target?: ProductionTarget;
  /** What to explain and to whom. */
  brief?: ExplanationBrief;
  /** PowerPoint presentation attached to guide the video plan. */
  presentation?: PresentationAttachment;
  /** The presentation's pictures attached to the request, when they are: which slide each is from, in words. */
  slidePictures?: { count: number; key: string };
  /** The earlier videos the brief builds on: their titles and what they explained. */
  earlier?: { title: string; objective: string }[];
}

/** Raised whenever the planning instructions change, so a board says which ones planned it. */
export const PLANNING_VERSION = 7;
/**
 * Room around a scene's narration until the voice is measured: about what the voice-over adds once it is (a breath
 * between sentences and a tail at the end, src/editor/cut.ts), so a plan timed at the length asked for is still
 * that long once it is voiced at the pace it was written for.
 */
const SCENE_PAD = 0.9;
/** A scene's length before its voice is measured: its narration spoken at the plan's rate, and the room around it. */
export const estimateSeconds = (narration: NarrationItem[]) => narration.reduce((n, p) => n + partSeconds(p), 0) + SCENE_PAD;
/** The share of a video that is narration: the rest is the room around each scene and its pauses. */
const SPOKEN_SHARE = 0.92;
/** The rate narration in the brief's language is timed at: wordsPerSecond, before there are words to look at. */
export const speechRate = (language?: string) => /ukr|україн|russian|русск|росій/i.test(language ?? '') ? CYRILLIC_WORDS_PER_SECOND : WORDS_PER_SECOND;

/**
 * The planner's instructions before the guidance is added (planningSystem). Domain-neutral, and about the
 * explanation only: a visual director decides later how each thing is depicted, for the look and the renderer the
 * video is produced in.
 */
export const STORYBOARD_SYSTEM = `You plan visual explanations: short videos that make one idea clear to a stated audience, in any field. You write the whole plan for one video as a single JSON object: what the viewer must come to understand, the narration, and for every scene what the viewer must see, anchored to the words it lands with.

You plan the explanation, not the picture. A visual director later decides how each thing is depicted, where it sits, how the camera moves and how it looks, for the look and the renderer the video is produced in (2D or 3D). So name the things the video talks about and the states they pass through, say what each beat shows and what it proves, and say what any picture of a scene must keep true. Do not say where things sit on screen, how they are drawn or how the camera moves. A colour, a picture or an arrangement belongs in the plan only when the explanation itself depends on it (an analogy the narration names, two things that must be seen side by side to be compared).

HOW TO WRITE IT
1. Work through the planning procedure below before you write: the objective, the prerequisites, the structure, the evidence for each claim.
2. Name the entities: the things the explanation talks about, each with what it stands for and the states the explanation relies on (unchecked, then checked; empty, then full).
3. Write the narration scene by scene: short spoken sentences in plain words, one sentence to a string, numbers written as a viewer would read them. Each scene is one step of the explanation.
4. For every scene, say its purpose, what it assumes the viewer already knows, what it establishes, and its link: how it leads into the next scene. The next scene starts from what this one establishes; if the topic turns, the narration says why.
5. Plan the beats: each beat is a visual event that lands with one narration item (a sentence or a pause), shows something specific and, where it helps, sends the eye to one entity. Use as many beats as the idea needs.
6. Hold only with a purpose. A pause is a hold the viewer uses: to read, to predict, to compare, to observe a change, or to move to a new idea. Give it that reason and the seconds it needs.
7. Give colour a meaning (the legend) only where it helps tell things apart, and keep it the same in every scene.

THE JSON
{
  "title": "…",                         the video's title
  "kicker": "…",                        one line above the title: the series or the subject
  "lede": "…",                          two sentences: what the viewer will understand afterwards, and who it is for
  "legend": [{"color": "#5FA8A0", "label": "Teal: a request in flight"}, …],   0 to 5 colours and what each means
  "categories": {"setup": {"label": "Setup", "color": "#8E9AA6"}, …},           the kinds of scene this video has, named for what they do
  "chapters": [{"id": "spread", "name": "Spread", "title": "Spreading the load"}, …],
  "entities": [{"id": "request", "name": "Request", "means": "one call from a client, waiting for its answer", "states": ["waiting", "served"]}, …],
  "production": {
    "heroShots": [],                    the scenes that matter most, if any: {"title": "…", "text": "beat → beat → beat"}
    "continuity": ["…"],               what stays the same from scene to scene: what each colour means, which entities recur
    "openQuestions": ["…"]             what the creator should decide
  },
  "scenes": [ { one object per scene, in order, like the example below } ]
}

A SCENE (an example of the form, not of the content):
{
  "id": "round-robin",                   lowercase-with-dashes, unique
  "title": "Taking turns",
  "short": "Turns",                      one or two words for the timeline
  "category": "mechanism",              a key of "categories"
  "chapter": "spread",                  an id from "chapters"
  "hero": false,
  "purpose": "Show how round robin spreads requests evenly",
  "assumes": ["what a load balancer does", "requests arrive one after another"],
  "establishes": ["round robin hands each new request to the next server in line"],
  "link": "Even turns ignore how busy each server is; the next scene shows what that costs.",
  "narration": [
    "The balancer hands each new request to the next server in line.",
    {"pause": "the fourth request goes back to the first server", "reason": "observe", "seconds": 2},
    "Every server gets the same share, and none sits idle."
  ],
  "beats": [
    {"says": 0, "shows": "Requests 1, 2 and 3 go to servers 1, 2 and 3 in turn", "attend": "request"},
    {"says": 1, "shows": "Request 4 goes back to server 1", "attend": "request"},
    {"says": 2, "shows": "Every server holds its share: an even spread", "attend": "server", "at": "end"}
  ],
  "type": [{"says": 0, "text": "Round robin"}],
  "sfx": [],
  "keep": ["The balancer and all three servers stay in view", "Requests reach the servers in turn: 1, 2, 3, then 1 again", "Each request is numbered where it lands"]
}

RULES
- Reply with the JSON object only: no markdown fence, no commentary.
- Every scene has every field shown; "sfx" and "type" may be empty lists. "narration" is a list of sentences (one to a string) and pauses: {"pause": what happens in it, "reason": one of ${PAUSE_REASONS.join(', ')}, "seconds": how long it holds}.
- "says" is the index in the scene's "narration" (0 for the first item) of the sentence or pause a beat, a type cue or a sound lands with. A beat lands as those words start, or with "at": "end" as they finish. "attend" is an entity id. "sfx" items are {"says", "text"}, only for sounds the explanation needs.
- No "seconds", "composition", "camera", "focus", "visuals" or "motion": a scene lasts as long as its narration, and the picture is the director's.
- The length the request asks for is a limit on the whole plan: choose what fits it and leave the rest out, rather than cover everything briefly or run long.
- Every scene has at least one spoken sentence: a hold sits inside a narrated scene, as a pause.
- Narration is the script read aloud: no stage directions, no "In this video", no term before it is introduced.
- Narration never reads out the words on screen: while a card, table or label fills, it says one natural sentence about what matters in it.
- Every number, count and fact is correct, agrees with the brief's facts and with every other scene: work out the arithmetic before you write it.
- Nothing is invented: no statistic, quote, motive or feeling the record does not hold. A fact the brief does not give is one you are certain of, said no more strongly than the evidence allows.
- On-screen words are in ordinary case, except names and code.
- "keep" lists, in two to five short lines, what any picture of the scene must keep true for the explanation to work: counts, order, values, the words that must be readable, what must stay in view, which states must be told apart, and a particular picture only when the explanation relies on it. Refer to entities by name. Everything else is the director's to choose.
- "link" is a sentence the next scene can start from. Two scenes in a row never change topic without the narration saying how they connect.`;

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

/**
 * The request as the model reads it: the brief in plain sections, and the length. The brief's length is the first
 * plan's target; every later pass on the plan ('revise') reads it as where the plan started, the length being the
 * creator's call from then on.
 */
export function boardPrompt(r: BoardRequest, stage: 'plan' | 'revise' = 'plan'): string {
  const seconds = Math.round(r.minutes * 60), b = r.brief, rate = speechRate(b?.language);
  const pres = r.presentation ?? b?.presentation;
  const about = pointsOf(b?.audience?.notes), objective = pointsOf(b?.objective);
  const hook = !b?.hook || b.hook.mode === 'auto'
    ? 'Open on the question the whole video answers, with something concrete and true the viewer recognises or did not expect (a surprising fact, a real event and its stakes, a puzzle, something shown happening) that the video pays off. Never open on a definition, a correction of terms, a greeting or a list of what is coming.'
    : b.hook.mode === 'none' ? 'No attention-getter: start from something this audience recognises and say plainly what the video will let them do. Still never a definition or a correction of terms as the first sentence.'
    : `Open with this: ${b.hook.text?.trim()}`;
  const isUk = b?.language?.trim() && /ukrainian|українськ|ukr/i.test(b.language.trim());
  const langPrompt = isUk
    ? 'LANGUAGE: Write all human-readable content in Ukrainian (Українська): the title, kicker, lede, chapter names, scene titles, scene purpose, narration, on-screen text in "type" cues, visual beat descriptions ("shows"), and "keep" rules.\nImportant: Keep all JSON keys, IDs (scene "id", entity "id", chapter "id"), and category keys in lowercase English ASCII letters with hyphens (e.g. "intro", "main-concept", "summary").'
    : b?.language?.trim() && !/^english$/i.test(b.language.trim())
      ? `LANGUAGE: Write all human-readable content in ${b.language.trim()} (title, lede, scene titles, narration, and on-screen words). Keep IDs in lowercase English ASCII with hyphens.`
      : '';
  return [
    `Plan this video: ${(b?.topic ?? r.prompt).trim()}`,
    pres && `${sourceHeading(pres)}:\n${pres.summaryText}\n\nPresentation Instructions:\n- Ground the video explanation in the presentation's structure, facts, and progression.\n- Adapt the slide material into spoken narration and animated visual beats suited for an engaging motion graphics video.${r.slidePictures?.count ? `\n\nTHE SLIDES' PICTURES: the ${r.slidePictures.count === 1 ? 'picture attached is a picture' : `${r.slidePictures.count} pictures attached are the pictures`} from the slides, in order (${r.slidePictures.key}). They are source material as much as the notes, and where a slide has no text they are the slide: read their headings, statements, numbers, diagrams and citations, and what each diagram relates to what. Take the facts, the structure and the things they picture; name as entities the real things they show (say in "means" what each physically is), so the director depicts those. Their layout, colours and style are not the video's.` : ''}`,
    b?.audience && `AUDIENCE: ${b.audience.name}${about.length ? `\nAbout them:\n${listOf(about)}` : ''}\nThey know:\n${listOf(b.audience.knows) || '- Nothing stated: introduce what you rely on.'}\nNew to them:\n${listOf(b.audience.newTo) || '- Nothing stated.'}`,
    r.earlier?.length && `EARLIER VIDEOS THEY HAVE SEEN (what these explained counts as known; refer back to them where it helps):\n${r.earlier.map(e => `- ${e.title}${e.objective ? `: ${pointsOf(e.objective).join(' ')}` : ''}`).join('\n')}`,
    b && (objective.length ? `OBJECTIVE (what the viewer can explain afterwards):\n${listOf(objective)}` : 'OBJECTIVE: choose one that fits the topic and this audience, and state it in the lede.'),
    b?.misconceptions?.length && `MISCONCEPTIONS TO CORRECT (each one):\n${listOf(b.misconceptions)}`,
    b?.facts?.length && `FACTS (the plan agrees with every one; "supplied" ones are the creator's own, taken as given):\n${b.facts.map(f => `- ${f.statement}${f.source ? ` (${f.source})` : ''}${f.status === 'supplied' ? ' [supplied]' : ''}`).join('\n')}`,
    b?.leaveOut?.length && `LEAVE OUT (do not cover these):\n${listOf(b.leaveOut)}`,
    b && `HOOK: ${hook}`,
    b?.research && `RESEARCH: you can search the web and read pages. Before you rely on a fact the brief does not supply that could have changed or that a viewer could dispute (who makes or runs what, partnerships, licences, dates, prices, records, "the biggest", "the first"), check it against a primary source or a reputable report, and leave out what you cannot confirm. Use what you find: the dates, numbers and turns of events the record holds make the drama, so tell them as the sources do. List in "openQuestions" each fact you checked with its source, and what is likely to change before the video is made.`,
    stage === 'revise'
      ? `LENGTH: the brief first asked for ${r.minutes} minute${r.minutes === 1 ? '' : 's'} (${seconds} seconds). That was the first plan's target, not a limit: since then the length is the creator's call. A change takes the time it needs, longer or shorter; nothing is cut or padded to meet the first target. The plan is timed from its words: narration at ${rate} words a second, each pause at its seconds, and ${SCENE_PAD} seconds more for each scene.`
      : `LENGTH: ${r.minutes} minute${r.minutes === 1 ? '' : 's'} (${seconds} seconds) in total, which is about ${Math.round(seconds * rate * SPOKEN_SHARE)} words of narration over ${Math.max(3, Math.round(seconds / 20))} to ${Math.max(4, Math.round(seconds / 13))} scenes. The plan is timed from its words: narration at ${rate} words a second, each pause at its seconds, and ${SCENE_PAD} seconds more for each scene. The length is a target both ways, and it decides how much the video covers: when the material does not fit, cover less of it (fewer scenes, fewer facts, one example carried through) rather than run long; when it falls short, give the brief's own sections the depth it asks for rather than stop early. A fact of the brief or a slide of a presentation may be left out, never contradicted. A plan that runs more than ${Math.round((LENGTH_TOLERANCE - 1) * 100)}% over is sent back to be cut, and one more than ${Math.round((1 - SHORT_TOLERANCE) * 100)}% short is sent back to be filled.`,
    langPrompt,
  ].filter(Boolean).join('\n\n');
}

/**
 * A scene as a prompt shows it to be rewritten: its links, its narration parts with their ids, and its beats and
 * cues by the part they land with. The same form the planner writes, so the reply comes back in it.
 */
export function sceneForPrompt(s: StoryScene) {
  const cue = (c: Cue, key: 'shows' | 'text') => {
    const part = c[2]?.part ?? partAt(s, c[0])?.id;
    return { says: part, [key]: c[1], ...(c[2]?.at === 'end' && { at: 'end' }), ...(c[2]?.attend && { attend: c[2].attend }) };
  };
  return {
    id: s.id, title: s.title, short: s.short, category: s.category, chapter: s.chapter, hero: !!s.hero,
    purpose: s.purpose ?? '', assumes: s.assumes ?? [], establishes: s.establishes ?? [], link: s.link ?? '',
    narration: s.narration.map(n => isPause(n) ? { id: n.id, pause: n.pause, ...(n.reason && { reason: n.reason }), seconds: Math.round(pauseSeconds(n) * 10) / 10 } : { id: n.id, say: n.say }),
    beats: beatsOf(s).map(c => cue(c, 'shows')),
    type: (s.type ?? []).map(c => cue(c, 'text')),
    sfx: (s.sfx ?? []).map(c => cue(c, 'text')),
    keep: s.keep ?? [],
  };
}

/** A rewrite of one scene: the plan around it, the scene as it is, and the creator's note. */
export function rewritePrompt(r: BoardRequest, doc: StoryboardDoc, index: number, note: string): string {
  const outline = doc.scenes.map((x, i) => `${i === index ? '→' : ' '} ${String(i + 1).padStart(2, '0')} "${x.id}" ${x.title}${x.purpose ? ` (purpose: ${x.purpose})` : ''}: ${narrationLine(x.narration)}${x.link ? `\n     link: ${x.link}` : ''}`).join('\n');
  return [
    boardPrompt(r, 'revise'),
    doc.entities?.length ? `THE ENTITIES\n${doc.entities.map(e => `- "${e.id}" ${e.name}: ${e.means}${e.states?.length ? ` (states: ${e.states.join(', ')})` : ''}`).join('\n')}` : '',
    `THE PLAN SO FAR\n${outline}`,
    `THE SCENE TO REWRITE\n${JSON.stringify(sceneForPrompt(doc.scenes[index]), null, 1)}`,
    `WHAT THE CREATOR WANTS CHANGED\n${note.trim()}`,
    `Rewrite only this scene, keeping its id, so it still fits between its neighbours: it starts from what the scene before establishes and ends where its link leads. Keep the "id" of every narration part you keep or reword; write a new sentence as a plain string and a new pause without an id; leave out the parts you drop. A beat's or cue's "says" is the id of the part it lands with, or, for a new part, its index in your narration list. Reply with that one scene as a JSON object in the same form, nothing else.`,
  ].filter(Boolean).join('\n\n');
}

/** The JSON object in a reply: fenced or not, with or without words around it. */
export function extractJson(text: string): unknown {
  const fenced = /```(?:json)?\s*([\s\S]*?)```/.exec(text)?.[1] ?? text;
  const start = fenced.indexOf('{'), end = fenced.lastIndexOf('}');
  if (start < 0 || end <= start) throw new Error('The reply has no JSON object in it.');
  return JSON.parse(fenced.slice(start, end + 1));
}

const UK_MAP: Record<string, string> = {
  'а': 'a', 'б': 'b', 'в': 'v', 'г': 'h', 'ґ': 'g', 'д': 'd', 'е': 'e', 'є': 'ye', 'ж': 'zh',
  'з': 'z', 'и': 'y', 'і': 'i', 'ї': 'yi', 'й': 'y', 'к': 'k', 'л': 'l', 'м': 'm', 'н': 'n',
  'о': 'o', 'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'у': 'u', 'ф': 'f', 'х': 'kh', 'ц': 'ts',
  'ч': 'ch', 'ш': 'sh', 'щ': 'shch', 'ь': '', 'ю': 'yu', 'я': 'ya', 'ъ': '', 'ы': 'y', 'э': 'e', 'ё': 'yo',
};
export const transliterate = (s: string) => s.replace(/[а-яіїєґёыэ]/gi, ch => {
  const lower = ch.toLowerCase();
  const repl = UK_MAP[lower] ?? ch;
  return ch === ch.toUpperCase() && ch !== lower ? repl.charAt(0).toUpperCase() + repl.slice(1) : repl;
});

export const slug = (s: string, max = 40) =>
  transliterate(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, max).replace(/-+$/, '');

export const text = (v: unknown, fallback = '') => typeof v === 'string' ? v.trim() : fallback;
const strings = (v: unknown) => Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && !!x.trim()).map(x => x.trim()) : [];
const round = (n: number, step = 0.5) => Math.round(n / step) * step;
export const GREYS = ['#8E9AA6', '#AFA77C', '#C49A86', '#B98A9A', '#9FB48E', '#D9A54E'];

const PAUSE_SECONDS = [0.3, 20] as const;

/** The narration a model wrote, as parts with ids: ids it kept from `known` stay, everything else gets a new one. */
function narrationFrom(v: unknown, known: Set<string>): { narration: NarrationItem[]; first: string[] } {
  const narration: NarrationItem[] = [], first: string[] = [], used = new Set<string>();
  const id = (asked: unknown) => {
    const keep = typeof asked === 'string' && known.has(asked) && !used.has(asked);
    const next = keep ? asked : newPartId([...known, ...used]);
    used.add(next);
    return next;
  };
  for (const item of Array.isArray(v) ? v : typeof v === 'string' ? [v] : []) {
    const o = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
    if (typeof item === 'string' || typeof o.say === 'string') {
      const sentences = String(typeof item === 'string' ? item : o.say).split(SENTENCE_BREAK).map(t => t.trim()).filter(Boolean);
      // A reworded part keeps its id on its first sentence; a sentence added to it is a part of its own.
      sentences.forEach((say, k) => { const part = { id: id(k ? undefined : o.id), say }; if (!k) first.push(part.id); narration.push(part); });
      if (!sentences.length) first.push('');
    } else if (typeof o.pause === 'string') {
      const reason = PAUSE_REASONS.includes(o.reason as PauseReason) ? o.reason as PauseReason : undefined;
      const asked = Number(o.seconds ?? (Number(o.weight) / WORDS_PER_SECOND));
      const seconds = Math.round(Math.min(PAUSE_SECONDS[1], Math.max(PAUSE_SECONDS[0], Number.isFinite(asked) && asked > 0 ? asked : 2)) * 10) / 10;
      const part = { id: id(o.id), pause: o.pause.trim() || 'Hold', ...(reason && { reason }), seconds };
      first.push(part.id);
      narration.push(part);
    } else first.push('');
  }
  return { narration, first };
}

/**
 * Cues as a model wrote them: each lands with a narration part ("says": its index in the narration as written, or
 * its id), or, in the form from before anchors, at a time. Anchored ones are timed from the narration once the
 * scene's length is known.
 */
function cuesFrom(v: unknown, key: 'shows' | 'text', what: string, parts: { narration: NarrationItem[]; first: string[] }, entities: Set<string> | null, errors: string[]): Cue[] {
  if (!Array.isArray(v)) return [];
  return v.flatMap((c, k): Cue[] => {
    if (Array.isArray(c)) { const t = Number(c[0]), label = text(c[1]); return Number.isFinite(t) && label ? [[Math.max(0, t), label]] : []; }
    const o = (c && typeof c === 'object' ? c : {}) as Record<string, unknown>;
    const label = text(o[key]) || text(o.text) || text(o.what) || text(o.shows);
    if (!label) return [];
    if (o.says === undefined && (o.t ?? o.time) !== undefined) { const t = Number(o.t ?? o.time); return Number.isFinite(t) ? [[Math.max(0, t), label]] : []; }
    const part = typeof o.says === 'number' ? parts.first[o.says] : typeof o.says === 'string' && parts.narration.some(n => n.id === o.says) ? o.says : /^\d+$/.test(String(o.says)) ? parts.first[Number(o.says)] : undefined;
    if (!part) { errors.push(`${what} ${k + 1} ("${label}") says ${JSON.stringify(o.says)}, which is not an item of the scene's narration.`); return []; }
    const attend = typeof o.attend === 'string' && (!entities || entities.has(o.attend)) ? o.attend : undefined;
    const anchor: CueAnchor = { part, ...(o.at === 'end' && { at: 'end' }), ...(attend && { attend }) };
    return [[0, label, anchor]];
  });
}

/** One scene as a model wrote it, at `start`: long enough to speak its narration, its cues timed from it. */
function sceneFrom(s: Record<string, unknown>, i: number, place: { id: string; category: string; chapter: string; start: number; known?: StoryScene; entities: Set<string> | null }): { scene: StoryScene; errors: string[] } {
  const errors: string[] = [], where = `Scene "${place.id}"`;
  const parts = narrationFrom(s.narration, new Set(place.known?.narration.map(n => n.id) ?? []));
  const { narration } = parts;
  const asked = Number(s.seconds);
  const estimate = narration.reduce((n, p) => n + partSeconds(p), 0) + SCENE_PAD;
  const duration = round(Math.min(60, Math.max(4, Number.isFinite(asked) ? asked : 0, estimate)));
  const camera = (s.camera && typeof s.camera === 'object' ? s.camera : {}) as Record<string, unknown>;
  const focus = Array.isArray(s.focus) && s.focus.length === 2 && s.focus.every(v => typeof v === 'number') ? (s.focus as number[]).map(v => Math.min(1, Math.max(0, v))) as [number, number] : undefined;
  const draft = {
    id: place.id,
    title: text(s.title) || `Scene ${i + 1}`,
    short: text(s.short) || (text(s.title) || `Scene ${i + 1}`).split(/\s+/).slice(0, 2).join(' '),
    start: place.start, end: place.start + duration,
    category: place.category, chapter: place.chapter,
    ...(s.hero === true && { hero: true }),
    camera: { shot: text(camera.shot), angle: text(camera.angle), move: text(camera.move), transition: text(camera.transition, i ? 'Cut' : 'Fade up from black') },
    narration,
    visuals: [] as string[],
    motion: strings(s.motion),
    onScreen: [] as string[],
    composition: text(s.composition),
    ...(text(s.purpose) && { purpose: text(s.purpose) }),
    ...(strings(s.assumes).length && { assumes: strings(s.assumes) }),
    ...(strings(s.establishes).length && { establishes: strings(s.establishes) }),
    ...(text(s.link) && { link: text(s.link) }),
    ...(strings(s.keep).length && { keep: strings(s.keep).slice(0, 8) }),
    ...(focus && { focus }),
    thumb: 0.5,
  } satisfies StoryScene;
  // Anchored cues land where their part does in the estimate; cues written with a time keep it, inside the scene.
  const timed = (list: Cue[]) => anchoredTimes(draft, list.map((c): Cue => c[2] ? c : [Math.min(c[0], Math.max(0, duration - 0.5)), c[1]])).sort((a, b) => a[0] - b[0]);
  const beats = timed(cuesFrom(s.beats, 'shows', 'Beat', parts, place.entities, errors));
  const type = timed(cuesFrom(s.type, 'text', 'Type cue', parts, place.entities, errors));
  const sfx = timed(cuesFrom(s.sfx, 'text', 'Sound', parts, place.entities, errors));
  const visuals = strings(s.visuals);
  const scene: StoryScene = {
    ...draft,
    visuals: beats.length ? beats.map(([t, what]) => `${t.toFixed(1)}s ${what}`) : visuals,
    onScreen: type.length ? type.map(([, what]) => what) : strings(s.onScreen),
    thumb: beats.length ? Math.min(0.95, (beats[Math.floor(beats.length / 2)][0] + 1) / duration) : 0.5,
    ...(beats.length && { beats }),
    ...(sfx.length && { sfx }),
    ...(type.length && { type }),
  };
  if (!narration.some(n => !isPause(n))) errors.push(`${where} has no spoken sentence.`);
  return { scene, errors: errors.map(e => e.startsWith('Scene') ? e : `${where}: ${e}`) };
}

/** The entities a model named: ids made safe, each once, the name and what it stands for kept. */
function entitiesFrom(v: unknown): Entity[] {
  const seen = new Set<string>();
  return (Array.isArray(v) ? v as Record<string, unknown>[] : []).flatMap(e => {
    const id = slug(text(e?.id) || text(e?.name), 40), name = text(e?.name) || text(e?.id);
    if (!id || !name || seen.has(id)) return [];
    seen.add(id);
    const states = strings(e?.states);
    return [{ id, name, means: text(e?.means), ...(states.length && { states }) }];
  });
}

/**
 * A rewritten scene as a model wrote it, cleaned up as a planned one is, in the place of scene `index`: its id,
 * the ids of the narration parts it kept, and its category and chapter unless it names ones the storyboard has.
 */
export function normalizeScene(raw: unknown, doc: StoryboardDoc, index: number): { scene?: StoryScene; errors: string[] } {
  const was = doc.scenes[index];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { errors: ['The reply is not one scene as a JSON object.'] };
  const s = raw as Record<string, unknown>, category = slug(text(s.category)), chapter = slug(text(s.chapter));
  const { scene, errors } = sceneFrom(s, index, {
    id: was.id, start: was.start, known: was,
    category: doc.categories[category] ? category : was.category,
    chapter: doc.chapters.some(c => c.id === chapter) ? chapter : was.chapter,
    entities: doc.entities?.length ? new Set(doc.entities.map(e => e.id)) : null,
  });
  return errors.length ? { errors } : { scene, errors };
}

/**
 * Scenes a model wrote to stand in for a stretch of the plan (a version of it, src/storyboard/versions.ts), cleaned
 * up as planned ones are: ids of their own that no scene in `taken` has, the board's chapters and categories (else
 * the stretch's), and timed one after another from `start`.
 */
export function normalizeStretch(raw: unknown, doc: StoryboardDoc, o: { start: number; chapter: string; category: string; taken: Set<string> }): { scenes: StoryScene[]; errors: string[] } {
  const rawScenes = Array.isArray(raw) ? raw.filter((s): s is Record<string, unknown> => !!s && typeof s === 'object' && !Array.isArray(s)) : [];
  if (!rawScenes.length) return { scenes: [], errors: ['A version needs at least one scene.'] };
  const entities = doc.entities?.length ? new Set(doc.entities.map(e => e.id)) : null, taken = new Set(o.taken), errors: string[] = [];
  let start = o.start;
  const scenes = rawScenes.map((s, i) => {
    const base = slug(text(s.id) || text(s.title)) || `scene-${i + 1}`;
    let id = base;
    for (let n = 2; taken.has(id); n++) id = `${base.slice(0, 36)}-${n}`;
    taken.add(id);
    const category = slug(text(s.category)), chapter = slug(text(s.chapter));
    const { scene, errors: wrong } = sceneFrom(s, i, {
      id, start, entities,
      category: doc.categories[category] ? category : o.category,
      chapter: doc.chapters.some(c => c.id === chapter) ? chapter : o.chapter,
    });
    errors.push(...wrong);
    const where = `Scene "${id}"`;
    if (!scene.purpose) errors.push(`${where} needs a purpose.`);
    if (!scene.establishes?.length) errors.push(`${where} needs at least one thing it establishes.`);
    if (!scene.link) errors.push(`${where} needs a link to the next scene, or how the video closes.`);
    if (!scene.beats?.length) errors.push(`${where} needs at least one beat.`);
    start = scene.end;
    return scene;
  });
  return { scenes, errors };
}

/**
 * What a model wrote, as a storyboard: defaults filled in, every reference resolved, narration given part ids,
 * and the timing worked out so scenes follow one another without gaps, each long enough to speak its narration.
 * `excused`: problems the plan it revises already had (a scene written by hand with nothing it establishes), which
 * a revision may carry on but not add to.
 */
export function normalizeBoard(raw: unknown, id: string, look?: string, target?: ProductionTarget, known: StoryScene[] = [], excused?: Set<string>): { doc?: StoryboardDoc; errors: string[] } {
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
  const rawEntities = Array.isArray(r.entities) ? r.entities : [];
  const entities = entitiesFrom(r.entities), knownEntities = entities.length ? new Set(entities.map(e => e.id)) : null;
  // A plan revised from one that exists: a scene it keeps keeps the ids of the narration parts it keeps.
  const was = new Map(known.map(sc => [sc.id, sc]));

  const ids = new Set<string>(), problems: string[] = [];
  if (!rawEntities.length) problems.push('"entities" is missing or empty.');
  else if (entities.length !== rawEntities.length || entities.some(e => !e.means.trim())) problems.push('"entities" must give each entity a unique id, name and meaning.');
  let start = 0;
  const scenes: StoryScene[] = rawScenes.map((s, i) => {
    let sceneId = slug(text(s.id) || text(s.title)) || `scene-${i + 1}`;
    while (ids.has(sceneId)) sceneId = `${sceneId}-${i + 1}`;
    ids.add(sceneId);
    const category = slug(text(s.category)) || 'scene';
    categories[category] ??= { label: text(s.category) || 'Scene', color: GREYS[Object.keys(categories).length % GREYS.length] };
    let chapter = slug(text(s.chapter));
    if (!chapters.some(c => c.id === chapter)) chapter = chapters.at(-1)?.id ?? 'main';
    const { scene, errors } = sceneFrom(s, i, { id: sceneId, category, chapter, start, entities: knownEntities, ...(was.get(sceneId) && { known: was.get(sceneId) }) });
    problems.push(...errors);
    const where = `Scene "${sceneId}"`;
    if (!scene.purpose) problems.push(`${where} needs a purpose.`);
    if (!Array.isArray(s.assumes) || !(s.assumes as unknown[]).every(x => typeof x === 'string')) problems.push(`${where} needs an "assumes" list (it may be empty).`);
    if (!Array.isArray(s.establishes) || !strings(s.establishes).length) problems.push(`${where} needs at least one thing it establishes.`);
    if (!scene.link) problems.push(`${where} needs a link to the next scene, or how the video closes.`);
    if (!scene.beats?.length) problems.push(`${where} needs at least one beat.`);
    else if (scene.beats.some(c => !c[2])) problems.push(`${where}: every beat must say which narration item it lands with.`);
    if (scene.type?.some(c => !c[2])) problems.push(`${where}: every type cue must say which narration item it lands with.`);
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
    ...(entities.length && { entities }),
    ...(target && { target }),
    ...(look?.trim() && { look: { notes: look.trim(), refs: [] } }),
  };
  const { errors } = checkStoryboard(doc), left = [...problems, ...errors].filter(e => !excused?.has(e));
  return left.length ? { errors: left } : { doc, errors: [] };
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

/**
 * The tokens a whole plan of `minutes` may take to write on a local model: about 24 000 up to 8 minutes, and 3 000
 * a minute past that (an 8-minute plan runs to about 38 000 characters, Cyrillic narration taking more tokens).
 * Engines that set their own output limit do not use it.
 */
export const planTokens = (minutes: number) => Math.max(24_000, minutes * 3_000);

/**
 * How a plan's length stands against the length asked for: its seconds over (short when negative), whether it is
 * past either bound, and the words its scenes and pauses leave room for.
 */
export function lengthOf(doc: Pick<StoryboardDoc, 'scenes' | 'duration'>, minutes: number) {
  const asked = minutes * 60, words = doc.scenes.reduce((n, s) => n + spokenWords(s.narration), 0);
  const spoken = doc.scenes.reduce((n, s) => n + s.narration.reduce((t, p) => t + (isPause(p) ? 0 : partSeconds(p)), 0), 0);
  // What the same scenes and pauses hold at the length asked for, at the rate these words are timed at.
  const room = Math.max(0, Math.floor((asked - (doc.duration - spoken)) * (spoken ? words / spoken : WORDS_PER_SECOND) / 10) * 10);
  return { asked, words, room, over: doc.duration - asked, tooLong: doc.duration > lengthLimit(minutes), tooShort: doc.duration < lengthFloor(minutes) };
}

/**
 * The turn after a plan that runs too long or falls too short: how far off it is, where its time goes, and how to
 * cut it or fill it. Null when it fits.
 */
export function lengthRepair(doc: StoryboardDoc, minutes: number): string | null {
  const { asked, words, room, over, tooLong, tooShort } = lengthOf(doc, minutes);
  if (!tooLong && !tooShort) return null;
  const where = `Where its time goes:\n${doc.scenes.map(s => `- "${s.id}": ${Math.round(durationOf(s))} s · ${spokenWords(s.narration)} words`).join('\n')}`;
  if (tooShort) return `That storyboard runs ${timecode(doc.duration)} as it is timed, and the brief asks for ${timecode(asked)}: it is ${Math.round(-over)} seconds short, and a video shorter than its promised length loses the viewer's trust. It has ${words} words of narration in ${doc.scenes.length} scenes; at the length asked for, these scenes and their pauses leave room for about ${room}.
${where}

Fill it to length with what the brief asks for, not with padding: give the sections the brief gives time to, or asks to be more than a mention, that time; carry the example a step further where the viewer needs it; add the segment or the step the objective is missing. Never a recap, a repeated point or a longer way of saying the same thing. What is added is as correct and connected as the rest: each scene starts from what the one before establishes, and its link says where it leads.

Reply with the whole lengthened storyboard as one JSON object, nothing else.`;
  return `That storyboard runs ${timecode(doc.duration)} as it is timed, and the brief asks for ${timecode(asked)}: it is ${Math.round(over)} seconds too long. It has ${words} words of narration in ${doc.scenes.length} scenes; at the length asked for, these scenes and their pauses leave room for about ${room}.
${where}

Cut it to length by covering less, not by clipping every sentence a little: merge or drop the scenes the objective can do without, leave out a fact or an aside, say each thing once. What stays is still correct and connected: each scene starts from what the one before establishes, and its link says where it leads.

Reply with the whole shortened storyboard as one JSON object, nothing else.`;
}
