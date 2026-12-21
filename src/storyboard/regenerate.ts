// The plan regenerated from the creator's instructions (the review notes that once fed it went with the specialists,
// MG-20; a regeneration kept from before still lists its notes): one call to the engine that planned it, with the
// planner's own instructions, the plan as it is and what to change. The reply names
// every scene of the revised plan in order, and writes out only the ones it changes or adds; a scene it names by
// id alone is taken from the plan as it is, so a scene no note touches cannot drift. Nothing on the board changes
// until the creator has looked at the regenerated plan and kept it, as one revision.
import { planChanges, retime, spokenSeconds } from './edit.ts';
import { boardPrompt, lengthOf, normalizeBoard, sceneForPrompt, slug, type BoardRequest } from './generate.ts';
import { graphBoardPrompt, graphPlanForPrompt, graphSceneForPrompt, normalizeGraphBoard, type GraphBoardRequest, type Medium } from './graph-plan.ts';
import { anchoredTimes, durationOf, timecode, type GuidanceStamp, type SceneChange, type StoryboardDoc, type StoryScene } from './types.ts';

/** The parts of a board a regeneration may change: the plan itself, none of what was produced from it. */
export const PLAN_FIELDS = ['title', 'kicker', 'lede', 'legend', 'categories', 'chapters', 'entities', 'production'] as const;
/**
 * The longest the creator's instructions may be: a brief the chat writes for a change of the plan's shape names
 * chapters, scenes by id and what each new one must do, and can carry ideas from a file the creator attached.
 */
export const MAX_EXTRA_CHARS = 6000;
export type PlanPart = Pick<StoryboardDoc, (typeof PLAN_FIELDS)[number] | 'scenes' | 'duration'>;
/**
 * Whether the plan is written and read in the graph planner's form (nodes and one tagged narration text). A board
 * marked as a graph whose scenes were never drafted as graphs (written in full, by hand) is read in the full form: its
 * scenes have no nodes to send, and the graph form would drop their camera, visuals, beats and the rest.
 */
export const plannedAsGraph = (doc: Pick<StoryboardDoc, 'plan' | 'scenes'>) => doc.plan === 'graph' && doc.scenes.some(s => s.draft);

/** A note as it was sent: which review and note it came from, and its words then. */
export interface SentNote { kind: string; severity: string; scenes: string[]; problem: string; fix: string; review: string; note: string }

export interface Regeneration {
  id: string;
  board: string;
  /** The plan revision it was made from; it can be kept only while the plan is still at it. */
  revision: number;
  at: number;
  notes: SentNote[];
  /** What the creator asked besides the notes. */
  extra?: string;
  /** The chapters it rewrote, when it was held to them; the rest of the plan was sent in outline and kept as it is. */
  chapters?: string[];
  /** Per note, in the order sent: whether it was applied, and how. */
  applied: { done: boolean; how: string }[];
  plan: PlanPart;
  /** What it changes in the plan as it was, field by field. */
  changes: SceneChange[];
  guidance: GuidanceStamp;
  cost?: number;
  kept?: { at: number; revision: number };
  discarded?: number;
}

/** A board's regenerations, newest first; whether one is being written, and how the last failed one ended. */
export interface RegenerationStatus {
  regenerations: Regeneration[];
  regenerating: boolean;
  regenerateFailed?: { at: number; error: string };
}

/**
 * A scene outside the chapters being rewritten, as the planner needs it to write around it: what it is for, what it
 * relies on and sets up, how it hands on and how long it runs, without its narration, beats and cues.
 */
export function outlineForPrompt(s: StoryScene) {
  return {
    id: s.id, title: s.title, chapter: s.chapter, outline: true, purpose: s.purpose ?? '',
    assumes: s.assumes ?? [], establishes: s.establishes ?? [], link: s.link ?? '', seconds: Math.round(durationOf(s)),
  };
}

/**
 * The plan in the planner's own form: what the reply is written against. Held to `chapters`, only their scenes are
 * written out and the rest are outlines.
 */
export function planForPrompt(doc: StoryboardDoc, chapters?: string[]) {
  const full = (s: StoryScene) => !chapters?.length || chapters.includes(s.chapter);
  return {
    title: doc.title, kicker: doc.kicker ?? '', lede: doc.lede ?? '', legend: doc.legend, categories: doc.categories,
    chapters: doc.chapters, entities: doc.entities ?? [], production: doc.production ?? {},
    scenes: doc.scenes.map(s => full(s) ? sceneForPrompt(s) : outlineForPrompt(s)),
  };
}

/**
 * The request: the brief, the plan as it is, the notes to apply and what the reply looks like. Held to `chapters`,
 * the plan outside them is sent in outline, which is most of what a one-chapter change would otherwise read.
 */
export function regeneratePrompt(request: BoardRequest, doc: StoryboardDoc, notes: SentNote[], extra?: string, chapters?: string[]): string {
  if (plannedAsGraph(doc)) return graphRegeneratePrompt(request, doc, extra, chapters);
  const name = (id: string) => `"${id}"`;
  const held = chapters?.length ? doc.chapters.filter(c => chapters.includes(c.id)) : [];
  // The brief's length was the first plan's target: a revision takes the time its changes need, and the creator trims.
  const length = doc.brief && lengthOf(doc, doc.brief.minutes);
  const fits = !length ? '' : `\n- Length: the brief first asked for ${timecode(length.asked)}; the plan runs ${timecode(doc.duration)} as it is timed, with ${length.words} words of narration. That was the first plan's target, not a limit: apply the notes and instructions with the time they need, and cut only what a note or instruction asks to cut. A creator instruction about the length comes first.`;
  return [
    boardPrompt(request, 'revise'),
    `THE PLAN AS IT IS (in your own form; scene ids and narration part ids are kept from it)\n${JSON.stringify(planForPrompt(doc, chapters))}`,
    held.length ? `THE CHAPTERS TO REWRITE
Only ${held.map(c => `chapter ${name(c.id)} ("${c.title}")`).join(' and ')} change${held.length === 1 ? 's' : ''}. Their scenes are written out in full above. Every other scene is an outline ("outline": true): its title, purpose, what it assumes and establishes, its link and its seconds, so you know what comes before and after and what the viewer already knows. Write only these chapters' scenes:
- Name every outlined scene by id alone ({"id": "<scene id>"}), in its place: never write one out, move it or leave it out. It stays exactly as it is.
- New scenes go in these chapters, or in a new chapter you add beside them. A scene of these chapters may move between them.
- These chapters still join the plan: the first scene picks up from the outlined scene before it, and the last hands on to the outlined scene after it, as its link and what it assumes say.` : '',
    notes.length ? `THE REVIEW NOTES TO APPLY (the creator accepted each one)\n${notes.map((n, k) => [
      `${k + 1}. [${n.kind} · ${n.severity}]${n.scenes.length ? ` scenes ${n.scenes.map(name).join(', ')}` : ' the whole plan'}`,
      `   Problem: ${n.problem}`,
      `   Fix: ${n.fix}`,
    ].join('\n')).join('\n')}` : '',
    extra?.trim() ? `INSTRUCTIONS FROM THE CREATOR\n${extra.trim()}` : '',
    `REVISE THE PLAN
Apply the creator instructions and every accepted note above, and change nothing else. Creator instructions can be used without review notes; in that case return "applied": []. Reply with one JSON object, nothing else:
{
  "scenes": [ every scene of the revised plan, in order:
    {"id": "<scene id>"} for a scene you leave exactly as it is,
    {"id": "<scene id>", "chapter": "<chapter id>"} for a scene you leave exactly as it is in another chapter,
    a whole scene object in the planner's form for a scene you change (its id kept) or add (a new id) ],
  "applied": [{"note": 1, "done": true, "how": "what you changed for it, in one sentence"}, … one per note, in order],
  and, only where a note or creator instruction needs it changed, the whole new value of any of ${PLAN_FIELDS.map(f => `"${f}"`).join(', ')}
}
- A scene left out of "scenes" is dropped: drop, split or move a scene only where a note or creator instruction asks for it.
- In a scene you change, keep the id of every narration part you keep or reword ({"id": "m3", "say": "…"}); a new sentence is a plain string. "says" in beats and type is a part id, or the index of a new item in the scene's narration list.
- A new scene is written in full in the planner's form, with an id no scene has; give it a chapter from "chapters" and entities from "entities" (send either whole if you add to it).
- A scene split in two: the first part keeps the scene's id, the second has a new one, and its narration goes between them, split where the idea turns. Two scenes merged into one keep the first one's id. Where a scene is dropped, split or merged, the scenes around it still join: the one before leads into what now follows, and nothing the rest of the plan relies on is lost.
- Chapters: to add, split, merge, rename or reorder them, send "chapters" whole, in the order they play, and give every scene one of them (a scene that only moves is named by id and chapter). A chapter left with no scene is dropped. A new chapter opens on its own question or turn, not a summary of the last.
- Every number and fact stays correct and agrees with the brief: work out any arithmetic you touch, and keep values the same where scenes show the same example.
- When a note cannot be applied as written, apply its intent as far as the brief allows, or leave it and say why in "applied" with "done": false.${fits}`,
  ].filter(Boolean).join('\n\n');
}

/** A plan written as a graph (MG-20), revised: the same request in the graph planner's form. */
function graphRegeneratePrompt(request: GraphBoardRequest, doc: StoryboardDoc, extra?: string, chapters?: string[]): string {
  const held = chapters?.length ? doc.chapters.filter(c => chapters.includes(c.id)) : [];
  return [
    graphBoardPrompt(request, 'revise'),
    `THE PLAN AS IT IS (in your own form; scene ids are kept from it)\n${JSON.stringify(graphPlanForPrompt(doc, chapters))}`,
    held.length ? `THE CHAPTERS TO REWRITE\nOnly ${held.map(c => `chapter "${c.id}" ("${c.title}")`).join(' and ')} change. Every other scene is an outline ("outline": true): name it by id alone ({"id": "<scene id>"}), in its place, and never write it out, move it or leave it out.` : '',
    extra?.trim() ? `INSTRUCTIONS FROM THE CREATOR\n${extra.trim()}` : '',
    `REVISE THE PLAN
Apply the creator's instructions and change nothing else. Reply with one JSON object, nothing else:
{
  "scenes": [ every scene of the revised plan, in order:
    {"id": "<scene id>"} for a scene you leave exactly as it is,
    {"id": "<scene id>", "chapter": "<chapter id>"} for one you leave as it is in another chapter,
    a whole scene in the planner's form ({id, title, short, chapter, nodes, narration}) for a scene you change (its id kept) or add (a new id) ],
  "applied": [],
  and, only where the instructions need it changed, the whole new value of "title", "chapters" or "types"
}
- A scene left out of "scenes" is dropped: drop, split or move a scene only where the instructions ask for it.
- In a scene you change, keep every sentence you do not need to change word for word: a sentence kept keeps its voice-over. Keep node ids where the thing stays.
- A new scene has an id no scene has, a chapter of "chapters" and nodes of "types" (send "types" whole if you add to it).
- Where a scene is dropped, split or merged, the scenes around it still join: the one before leads into what now follows.
- Every number and fact stays correct and agrees with the creator's notes.`,
  ].filter(Boolean).join('\n\n');
}

const text = (v: unknown) => typeof v === 'string' ? v.trim() : '';
const round = (n: number) => Math.round(n * 10) / 10;

/** The plan part of a board, for keeping beside it and comparing. Shots are production, carried by scene id. */
export function planPart(doc: Pick<StoryboardDoc, (typeof PLAN_FIELDS)[number] | 'scenes' | 'duration'>): PlanPart {
  const part = Object.fromEntries(PLAN_FIELDS.flatMap(f => doc[f] === undefined ? [] : [[f, doc[f]]])) as Partial<PlanPart>;
  return { ...part, scenes: doc.scenes.map(({ shot: _, ...s }) => s as StoryScene), duration: doc.duration } as PlanPart;
}

/**
 * The reply as a revised plan of `doc`: scenes named by id alone are taken as they are; changed ones keep the time
 * they had beyond their words, with their cues laid on the parts they land with; new ones are timed by their
 * words. What cannot be used is listed, for one more try. Its length is never a reason to send it back. Held to
 * `chapters`, a scene outside them and its chapter are taken as they are, whatever the reply wrote for them.
 */
export function readRegeneration(raw: unknown, doc: StoryboardDoc, notes: number, chapters?: string[], medium?: Medium): { plan?: PlanPart; applied: Regeneration['applied']; changes: SceneChange[]; errors: string[] } {
  const held = new Set(chapters ?? []), outside = (s: StoryScene) => held.size > 0 && !held.has(s.chapter);
  // A plan written as a graph is read in the graph planner's form: its scenes' narration with tags, and their nodes.
  const graph = plannedAsGraph(doc), sceneForm = graph ? graphSceneForPrompt : sceneForPrompt;
  const sent = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>, errors: string[] = [];
  const r = held.size && Array.isArray(sent.chapters)
    ? { ...sent, chapters: (sent.chapters as Record<string, unknown>[]).map(c => doc.chapters.find(d => d.id === text(c?.id) && !held.has(d.id)) ?? c) }
    : sent;
  const current = new Map(doc.scenes.map(s => [s.id, s]));
  const items = Array.isArray(r.scenes) ? r.scenes as Record<string, unknown>[] : [];
  const applied: Regeneration['applied'] = Array.from({ length: notes }, () => ({ done: false, how: '' }));
  const given = Array.isArray(r.applied) ? r.applied as Record<string, unknown>[] : [];
  for (const a of given) {
    const k = Number(a?.note) - 1;
    if (Number.isInteger(k) && k >= 0 && k < notes) applied[k] = { done: a?.done === true, how: text(a?.how) };
  }
  if (given.length < notes || applied.some(a => !a.how)) errors.push(`"applied" says, for each of the ${notes} notes in order, whether it was applied and how.`);
  if (!items.length) return { applied, changes: [], errors: [...errors, '"scenes" lists every scene of the revised plan.'] };

  // Which scenes are kept as they are, changed or new; the whole plan in the planner's form for the planner's check.
  // A kept scene may name the chapter it moves to, and nothing else.
  const kept = new Map<string, string>(), seen = new Set<string>();
  const scenes = items.map((item, i) => {
    const id = text(item?.id), alone = !!item && typeof item === 'object' && Object.keys(item).every(k => k === 'id' || k === 'chapter');
    if (id && seen.has(id)) errors.push(`Scene "${id}" is listed twice.`);
    if (id) seen.add(id);
    const outlined = current.get(id);
    if (outlined && outside(outlined)) { kept.set(id, outlined.chapter); return sceneForm(outlined); }
    if (alone) {
      const was = current.get(id);
      if (!was) { errors.push(`Scene ${i + 1} is named only by "${id}", which is not a scene of the plan: write it out in full.`); return item; }
      const chapter = slug(text(item.chapter)) || was.chapter;
      kept.set(id, chapter);
      return { ...sceneForm(was), chapter };
    }
    return item;
  });
  if (held.size) {
    const outlined = doc.scenes.filter(outside).map(s => s.id), missing = outlined.filter(id => !seen.has(id));
    if (missing.length) errors.push(`Name every scene outside the chapters being rewritten by id alone, in its place: ${missing.map(name => `"${name}"`).join(', ')} ${missing.length === 1 ? 'is' : 'are'} missing.`);
    else if (items.map(i => text(i?.id)).filter(id => outlined.includes(id)).join() !== outlined.join()) errors.push('The scenes outside the chapters being rewritten stay in the order the plan has them.');
  }
  // (a graph plan names its kinds of thing "types": what the board keeps as its entities)
  const sentField = (f: string) => graph && f === 'entities' ? r.types ?? r.entities : r[f];
  const board = graph
    ? { ...graphPlanForPrompt(doc), ...(r.title !== undefined && { title: r.title }), ...(r.chapters !== undefined && { chapters: r.chapters }), ...(sentField('entities') !== undefined && { types: sentField('entities') }), scenes }
    : { ...planForPrompt(doc), ...Object.fromEntries(PLAN_FIELDS.flatMap(f => r[f] === undefined ? [] : [[f, r[f]]])), scenes };
  const normalize = (plan: unknown, excused?: Set<string>) => graph
    ? normalizeGraphBoard(plan, doc.id, { medium, known: doc.scenes, excused })
    : normalizeBoard(plan, doc.id, undefined, undefined, doc.scenes, excused);
  let { doc: made, errors: wrong } = normalize(board);
  // A plan may already fall short of the planner's check (scenes written by hand with nothing they establish, no
  // entities): a revision is held only to not adding problems of its own, or no sentence could be reworded.
  if (!made) ({ doc: made, errors: wrong } = normalize(board, new Set(normalize(graph ? graphPlanForPrompt(doc) : planForPrompt(doc)).errors)));
  if (!made) return { applied, changes: [], errors: [...errors, ...wrong] };
  // The planner's check puts a scene of a chapter it does not know in the last one: a kept scene is never moved so.
  for (const s of made.scenes) {
    if (kept.has(s.id) && s.chapter !== kept.get(s.id)) errors.push(`Scene "${s.id}" is in chapter "${kept.get(s.id)}", which "chapters" does not have: name its chapter ({"id": "${s.id}", "chapter": "<chapter id>"}).`);
    else if (!kept.has(s.id) && held.size && !held.has(s.chapter) && doc.chapters.some(c => c.id === s.chapter)) errors.push(`Scene "${s.id}" is written into chapter "${s.chapter}", which is not being rewritten: put it in ${[...held].map(c => `"${c}"`).join(' or ')}, or a new chapter beside them.`);
  }
  if (errors.length) return { applied, changes: [], errors };

  const laid = made.scenes.map((s): StoryScene => {
    const was = current.get(s.id);
    if (!was) return s;
    if (kept.has(s.id)) return { ...was, chapter: s.chapter, start: s.start, end: s.start + durationOf(was) };
    // A changed scene keeps the time it had beyond its words, the frame it was pictured by, and the picture the
    // planner's form does not carry (camera, motion, composition, words on screen) where the change gives none.
    const extra = Math.max(0, durationOf(was) - spokenSeconds(was.narration));
    const d = round(Math.min(120, Math.max(4, spokenSeconds(s.narration) + extra)));
    const draft: StoryScene = {
      ...s, end: s.start + d, thumb: was.thumb,
      ...(!s.camera.shot && !s.camera.angle && !s.camera.move && { camera: was.camera }),
      ...(!s.motion.length && { motion: was.motion }),
      ...(!s.composition && { composition: was.composition }),
      ...(!s.onScreen.length && { onScreen: was.onScreen }),
      ...(!s.focus && was.focus && { focus: was.focus }),
    };
    return {
      ...draft,
      ...(draft.beats && { beats: anchoredTimes(draft, draft.beats) }),
      ...(draft.type && { type: anchoredTimes(draft, draft.type) }),
      ...(draft.sfx && { sfx: anchoredTimes(draft, draft.sfx) }),
    };
  });
  const { scenes: timed, duration } = retime(laid);
  // A field the reply did not send stays exactly as it was (not as the planner's check rewrites it); categories and
  // chapters follow the scenes: new ones a new scene brought, none left empty.
  const fields = Object.fromEntries(PLAN_FIELDS.map(f => [f, sentField(f) !== undefined ? made[f] : doc[f]])) as Partial<PlanPart>;
  fields.categories = r.categories !== undefined ? made.categories : { ...made.categories, ...doc.categories };
  fields.chapters = (r.chapters !== undefined ? made.chapters : doc.chapters).filter(c => timed.some(s => s.chapter === c.id));
  const plan = planPart({ ...doc, ...fields, scenes: timed, duration });
  const changes = planChanges({ ...doc, ...planPart(doc) }, { ...doc, ...plan });
  if (!changes.length) return { applied, changes, errors: ['The revised plan is the same as the plan: apply the notes.'] };
  return { plan, applied, changes, errors: [] };
}
