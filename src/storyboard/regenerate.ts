// The plan regenerated from review notes the creator accepted (specialists.ts, the note writers'): one call to the
// engine that planned it, with the planner's own instructions, the plan as it is and the notes. The reply names
// every scene of the revised plan in order, and writes out only the ones it changes or adds; a scene it names by
// id alone is taken from the plan as it is, so a scene no note touches cannot drift. Nothing on the board changes
// until the creator has looked at the regenerated plan and kept it, as one revision.
import { planChanges, retime, spokenSeconds } from './edit.ts';
import { boardPrompt, lengthCeiling, lengthOf, normalizeBoard, sceneForPrompt, slug, type BoardRequest } from './generate.ts';
import type { ReviewNote } from './specialists.ts';
import { anchoredTimes, durationOf, timecode, type GuidanceStamp, type SceneChange, type StoryboardDoc, type StoryScene } from './types.ts';

/** The parts of a board a regeneration may change: the plan itself, none of what was produced from it. */
export const PLAN_FIELDS = ['title', 'kicker', 'lede', 'legend', 'categories', 'chapters', 'entities', 'production'] as const;
/**
 * The longest the creator's instructions may be: a brief the chat writes for a change of the plan's shape names
 * chapters, scenes by id and what each new one must do, and can carry ideas from a file the creator attached.
 */
export const MAX_EXTRA_CHARS = 6000;
export type PlanPart = Pick<StoryboardDoc, (typeof PLAN_FIELDS)[number] | 'scenes' | 'duration'>;

/** A note as it was sent: which review and note it came from, and its words then. */
export type SentNote = Pick<ReviewNote, 'kind' | 'severity' | 'scenes' | 'problem' | 'fix'> & { review: string; note: string };

export interface Regeneration {
  id: string;
  board: string;
  /** The plan revision it was made from; it can be kept only while the plan is still at it. */
  revision: number;
  at: number;
  notes: SentNote[];
  /** What the creator asked besides the notes. */
  extra?: string;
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

/** The plan in the planner's own form: what the reply is written against. */
export function planForPrompt(doc: StoryboardDoc) {
  return {
    title: doc.title, kicker: doc.kicker ?? '', lede: doc.lede ?? '', legend: doc.legend, categories: doc.categories,
    chapters: doc.chapters, entities: doc.entities ?? [], production: doc.production ?? {},
    scenes: doc.scenes.map(sceneForPrompt),
  };
}

/** The request: the brief, the plan as it is, the notes to apply and what the reply looks like. */
export function regeneratePrompt(request: BoardRequest, doc: StoryboardDoc, notes: SentNote[], extra?: string): string {
  const name = (id: string) => `"${id}"`;
  // Notes add words one by one; the revision is where they have to fit the length together.
  const length = doc.brief && lengthOf(doc, doc.brief.minutes);
  // A plan short of its length grows towards it: the notes that add what the viewer needs are its way there.
  const fits = !length ? '' : length.tooShort
    ? `\n- Length: the brief asks for ${timecode(length.asked)} and the plan runs ${timecode(doc.duration)} as it is timed, with ${length.words} words of narration: it is short of its length. The revised plan comes closer to ${timecode(length.asked)} and runs no longer than ${timecode(lengthCeiling(doc))}: keep what a note adds where the viewer needs it, and give the brief's own sections the time it asks for, never filler or a recap. A creator instruction about the length comes before this.`
    : `\n- Length: the brief asks for ${timecode(length.asked)} and the plan runs ${timecode(doc.duration)} as it is timed, with ${length.words} words of narration. The revised plan runs no longer than ${timecode(lengthCeiling(doc))}: where a note adds words, a pause or a scene, cut as much from what the objective can best do without${length.tooLong ? ', and where the notes allow, make it shorter' : ''}. A creator instruction about the length comes before this.`;
  return [
    boardPrompt(request),
    `THE PLAN AS IT IS (in your own form; scene ids and narration part ids are kept from it)\n${JSON.stringify(planForPrompt(doc))}`,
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
 * words. What cannot be used is listed, for one more try; a revision that only runs too long comes with its plan,
 * so the second try is not lost over it.
 */
export function readRegeneration(raw: unknown, doc: StoryboardDoc, notes: number): { plan?: PlanPart; applied: Regeneration['applied']; changes: SceneChange[]; errors: string[] } {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>, errors: string[] = [];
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
    if (alone) {
      const was = current.get(id);
      if (!was) { errors.push(`Scene ${i + 1} is named only by "${id}", which is not a scene of the plan: write it out in full.`); return item; }
      const chapter = slug(text(item.chapter)) || was.chapter;
      kept.set(id, chapter);
      return { ...sceneForPrompt(was), chapter };
    }
    return item;
  });
  const board = { ...planForPrompt(doc), ...Object.fromEntries(PLAN_FIELDS.flatMap(f => r[f] === undefined ? [] : [[f, r[f]]])), scenes };
  const { doc: made, errors: wrong } = normalizeBoard(board, doc.id, undefined, undefined, doc.scenes);
  if (!made) return { applied, changes: [], errors: [...errors, ...wrong] };
  // The planner's check puts a scene of a chapter it does not know in the last one: a kept scene is never moved so.
  for (const s of made.scenes) {
    if (kept.has(s.id) && s.chapter !== kept.get(s.id)) errors.push(`Scene "${s.id}" is in chapter "${kept.get(s.id)}", which "chapters" does not have: name its chapter ({"id": "${s.id}", "chapter": "<chapter id>"}).`);
  }
  if (errors.length) return { applied, changes: [], errors };

  const laid = made.scenes.map((s): StoryScene => {
    const was = current.get(s.id);
    if (!was) return s;
    if (kept.has(s.id)) return { ...was, chapter: s.chapter, start: s.start, end: s.start + durationOf(was) };
    // A changed scene keeps the time it had beyond its words, and the frame it was pictured by.
    const extra = Math.max(0, durationOf(was) - spokenSeconds(was.narration));
    const d = round(Math.min(120, Math.max(4, spokenSeconds(s.narration) + extra)));
    const draft: StoryScene = { ...s, end: s.start + d, thumb: was.thumb };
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
  const fields = Object.fromEntries(PLAN_FIELDS.map(f => [f, r[f] !== undefined ? made[f] : doc[f]])) as Partial<PlanPart>;
  fields.categories = r.categories !== undefined ? made.categories : { ...made.categories, ...doc.categories };
  fields.chapters = (r.chapters !== undefined ? made.chapters : doc.chapters).filter(c => timed.some(s => s.chapter === c.id));
  const plan = planPart({ ...doc, ...fields, scenes: timed, duration });
  const changes = planChanges({ ...doc, ...planPart(doc) }, { ...doc, ...plan });
  if (!changes.length) return { applied, changes, errors: ['The revised plan is the same as the plan: apply the notes.'] };
  if (duration > lengthCeiling(doc) + 0.05) {
    return { plan, applied, changes, errors: [`The revised plan runs ${timecode(duration)}, ${Math.round(duration - doc.duration)} s longer than the plan it revises, and the brief asks for ${timecode(doc.brief!.minutes * 60)}: apply the notes in no more time than ${timecode(lengthCeiling(doc))}, cutting as much as you add.`] };
  }
  return { plan, applied, changes, errors: [] };
}
