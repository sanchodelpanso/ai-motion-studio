// The specialists who review a plan once it is written, each for one thing a plan written scene by scene tends to
// get wrong: the opening (a video that starts out of nowhere) and the connections (narration that turns to a new
// direction without saying why). Each reads the brief and the whole plan with its own craft
// (library/learning/skills/<opening|connection>-review/SKILL.md, read fresh by the job) and proposes scene edits
// with the words it found wrong. A proposal remembers each scene it edits as it was: keeping it is refused once
// one of them has changed, so a proposal never lands on a scene it was not written for.
import { applySceneEdit, sceneChanges, spokenSeconds, type EditResult, type SceneEdit } from './edit.ts';
import { boardPrompt, normalizeScene, sceneForPrompt, type BoardRequest, type PlanningGuidance } from './generate.ts';
import { beatsOf, durationOf, isPause, pad2, pauseSeconds, type Cue, type GuidanceStamp, type StoryboardDoc, type StoryScene } from './types.ts';

export type SpecialistKind = 'opening' | 'connections';
export const SPECIALISTS: SpecialistKind[] = ['opening', 'connections'];
export const SPECIALIST_LABEL: Record<SpecialistKind, string> = { opening: 'Opening', connections: 'Connections' };
/** Each specialist's craft: library/learning/skills/<this>/SKILL.md. */
export const SPECIALIST_SKILL: Record<SpecialistKind, string> = { opening: 'opening-review', connections: 'connection-review' };
/** Raised whenever the specialists' instructions change, so a review says which ones wrote it. */
export const SPECIALIST_VERSION = 1;

export type OpeningRating = 'strong' | 'adequate' | 'weak';
export type JoinRating = 'smooth' | 'weak' | 'broken';
/** How the narration moves from one scene into the next, as the viewer hears it. */
export interface Join { from: string; to: string; rating: JoinRating; note: string }

export interface SpecialistProposal {
  /** Unique within its review. */
  id: string;
  /** The scenes it edits, in the order of the plan. */
  scenes: string[];
  /** Connections: the neighbouring scenes whose join it fixes. */
  join?: [string, string];
  /** Opening: the way in this alternative takes. */
  approach?: string;
  problem: string;
  /** The words it found wrong, quoted from the narration. */
  evidence: string[];
  why: string;
  edits: Record<string, SceneEdit>;
  /** Each scene it edits as it was when proposed. */
  before: Record<string, StoryScene>;
  kept?: { at: number; revision: number };
  discarded?: number;
}

export interface SpecialistReview {
  id: string;
  kind: SpecialistKind;
  board: string;
  /** The plan revision it read. Proposals are checked scene by scene, so other scenes may change meanwhile. */
  revision: number;
  at: number;
  summary: string;
  /** Opening: how it reads now, and each point of the craft. */
  rating?: OpeningRating;
  checks?: { check: string; ok: boolean; note: string }[];
  /** Connections: every join, in order. */
  joins?: Join[];
  proposals: SpecialistProposal[];
  /** What it proposed that could not be used, even after it was sent back once. */
  unusable?: string[];
  guidance: GuidanceStamp;
  cost?: number;
}

/** A board's specialist reviews, newest first, which are running, and how the last failed run of each ended. */
export interface SpecialistStatus {
  reviews: SpecialistReview[];
  running: SpecialistKind[];
  failed: Partial<Record<SpecialistKind, { at: number; error: string }>>;
}

/** Run one specialist, or both. Left out, the engine is the one that planned the board (Claude when it was Ollama). */
export interface SpecialistRun { kind?: SpecialistKind; engine?: 'claude' | 'codex'; model?: string; effort?: string }

const ROLE: Record<SpecialistKind, string> = {
  opening: `You are the opening specialist on a team that plans short explainer videos. A planner has written the whole plan; you review only its opening: the first scene, as a viewer meets it in the seconds after pressing play, and how it hands over to the second scene. Where it falls short, you rewrite the first scene.

You read the brief (who the viewer is, what they know, what the video must make clear), the whole plan (so the opening asks the question the video actually answers, and promises nothing it does not deliver) and the craft below. Judge the opening against each point of the craft, then propose at most two alternative rewrites of the first scene, or none when it already works. You edit the first scene only.`,
  connections: `You are the connections specialist on a team that plans short explainer videos. A planner has written the whole plan scene by scene; you review only how the narration moves from each scene into the next, as the viewer hears it, and write the smallest spoken bridge where it does not carry the viewer across.

Rate every join between neighbouring scenes, then propose a fix for each weak or broken join from the second scene on. The first scene and how it leads into the second belong to the opening specialist: rate that join, but never edit the first scene. You change only the words around a join; what the scenes explain, their order and their facts stay as they are.`,
};

const WRITING_RULES = `WRITING RULES (the planner's; your words keep to them)
- Narration is the script read aloud: short spoken sentences in plain words, one sentence to a string, numbers written as a viewer would read them. No stage directions, no "In this video", no term before it is introduced.
- Every number and fact is correct and agrees with the brief's facts and with every other scene.
- Keep the voice of the narration around your words: the same plain register and sentence length.
- A beat lands with one narration part and shows something specific the words say; "attend" is the entity the eye goes to.`;

/** A specialist's instructions: its role, the planner's writing rules, the evidence cards and its craft. */
export function specialistSystem(kind: SpecialistKind, g: PlanningGuidance): string {
  return [
    ROLE[kind],
    WRITING_RULES,
    g.cards.length ? `EVIDENCE-BASED RULES THE PLAN WAS WRITTEN UNDER (your edits follow each within its boundary)\n${g.cards.map(c => `- [${c.id}@${c.version}] ${c.title}. ${c.rule} Boundary: ${c.boundary}`).join('\n')}` : '',
    `THE CRAFT\n${g.skill.trim()}`,
  ].filter(Boolean).join('\n\n');
}

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${pad2(Math.round(seconds % 60))}`;

function sceneBlock(doc: StoryboardDoc, s: StoryScene, i: number): string {
  const chapter = doc.chapters.find(c => c.id === s.chapter);
  const lands = (c: Cue) => c[2] ? `with ${c[2].part}${c[2].at === 'end' ? ' (as it ends)' : ''}` : `at ${c[0].toFixed(1)} s`;
  const beats = beatsOf(s);
  return [
    `## ${pad2(i + 1)} "${s.id}": ${s.title} (≈ ${Math.round(durationOf(s))} s)${chapter ? ` · chapter "${chapter.title}"` : ''}`,
    s.purpose && `Purpose: ${s.purpose}`,
    s.assumes?.length && `Assumes: ${s.assumes.join('; ')}`,
    s.establishes?.length && `Establishes: ${s.establishes.join('; ')}`,
    s.link && `Link (a planning note; the viewer never hears it): ${s.link}`,
    `Narration:\n${s.narration.map(n => isPause(n) ? `  ${n.id}: [pause${n.reason ? `, ${n.reason}` : ''}, ${Math.round(pauseSeconds(n) * 10) / 10} s: ${n.pause}]` : `  ${n.id}: "${n.say}"`).join('\n')}`,
    beats.length && `Beats:\n${beats.map(c => `  - ${lands(c)}: ${c[1]}${c[2]?.attend ? ` (eye on ${c[2].attend})` : ''}`).join('\n')}`,
    s.type?.length && `On-screen words:\n${s.type.map(c => `  - ${lands(c)}: "${c[1]}"`).join('\n')}`,
  ].filter(Boolean).join('\n');
}

const EDITS_FORM = `EDITS
"edits" maps a scene id to the fields of that scene you change, in the form the planner writes. A field you leave out stays as it is.
{
  "narration": [{"id": "m1", "say": "a sentence kept or reworded"}, "a new sentence", {"id": "m4", "pause": "what happens in it", "reason": "observe", "seconds": 2}, …],
  "link": "how the scene now leads into the next",
  "beats": [{"says": "m1", "shows": "what is seen", "attend": "<entity id>"}, {"says": 1, "shows": "…", "at": "end"}, …],
  "type": [{"says": "m1", "text": "on-screen words"}, …],
  "title": "…", "purpose": "…", "establishes": ["…"]
}
- "narration", when you give it, is the scene's whole narration in order: every part you keep, with its id, reworded or not; a new sentence as a plain string; leave out only the parts you drop.
- "says" is a part's id, or, for a new sentence, its index in your narration list (0 for the first item).
- Beats you do not give stay with the parts they land with. If you drop a part a beat or on-screen words land with, give "beats" (or "type") too.
- "evidence" quotes the narration as it is now, word for word.`;

/** The request: the brief as the planner read it, the entities, every scene, and what this specialist replies. */
export function specialistPrompt(kind: SpecialistKind, request: BoardRequest, doc: StoryboardDoc): string {
  const first = doc.scenes[0], second = doc.scenes[1];
  const task = kind === 'opening'
    ? `REVIEW THE OPENING
The first scene is "${first.id}" (about ${Math.round(durationOf(first))} s of a ${clock(doc.duration)} video)${second ? `; it hands over to "${second.id}"` : ''}. Judge it against each point of the craft as a viewer of this audience meets it, then reply with one JSON object, nothing else:
{
  "rating": "strong" | "adequate" | "weak",
  "summary": "two or three sentences: what the viewer meets in the first seconds, and what they would say the video is about",
  "checks": [{"check": "Starts where the viewer stands", "ok": false, "note": "…"}, … one per point of the craft],
  "proposals": [
    {"approach": "a few words: the way in", "problem": "what is wrong with the opening, in one sentence", "evidence": ["…"], "why": "what the viewer loses, and what the rewrite gives them", "edits": {"${first.id}": { the fields you change }}}
  ]
}
- No proposal when the opening is strong. Otherwise one, or two alternatives that take different ways in; each stands on its own and edits only "${first.id}".
- Its last sentence leads into the second scene's first sentence as that is now.`
    : `REVIEW THE CONNECTIONS
Rate each of the ${doc.scenes.length - 1} joins between neighbouring scenes, reading the end of one and the start of the next as one spoken passage, then reply with one JSON object, nothing else:
{
  "summary": "two or three sentences: how the narration holds together as one talk, and where it loses the viewer",
  "joins": [{"from": "<scene id>", "to": "<the next scene's id>", "rating": "smooth" | "weak" | "broken", "note": "what the viewer hears at the cut, in a few words"}, … every neighbouring pair, in order],
  "proposals": [
    {"join": ["<scene id>", "<the next scene's id>"], "problem": "what the viewer hears go wrong, in one sentence", "evidence": ["the end of one scene and the start of the next, quoted"], "why": "why the bridge you write fixes it", "edits": {"<scene id>": { the fields you change }, "<the next scene's id>": { … }}}
  ]
}
- One proposal for each weak or broken join, except the first ("${first.id}" → "${second?.id ?? ''}"): that belongs to the opening specialist, and "${first.id}" is never edited.
- A proposal edits one or both scenes of its join and nothing else, and no scene is edited by two proposals: where two joins in a row need the same scene, fix one of them from its other side.
- Update the "link" of a scene whose ending you change, so it says what the words now say.`;
  return [
    boardPrompt(request),
    doc.entities?.length ? `THE ENTITIES\n${doc.entities.map(e => `- "${e.id}" ${e.name}: ${e.means}${e.states?.length ? ` (states: ${e.states.join(', ')})` : ''}`).join('\n')}` : '',
    `THE PLAN: ${doc.title} (${clock(doc.duration)}, ${doc.scenes.length} scenes)${doc.lede ? `\n${doc.lede}` : ''}`,
    ...doc.scenes.map((s, i) => sceneBlock(doc, s, i)),
    task,
    EDITS_FORM,
  ].filter(Boolean).join('\n\n');
}

const text = (v: unknown) => typeof v === 'string' ? v.trim() : '';
const lines = (v: unknown) => Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && !!x.trim()).map(x => x.trim()) : [];
const EDITABLE = ['title', 'narration', 'beats', 'type', 'sfx', 'keep', 'purpose', 'assumes', 'establishes', 'link'] as const;
const round = (n: number) => Math.round(n * 10) / 10;

/** The edit a specialist wrote for one scene, cleaned up as a rewrite is; only the fields it gave change. */
function readEdit(doc: StoryboardDoc, id: string, raw: unknown, where: string, errors: string[]): SceneEdit | null {
  const index = doc.scenes.findIndex(s => s.id === id), was = doc.scenes[index];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) { errors.push(`${where}: the edit of "${id}" is not an object of fields.`); return null; }
  const given = raw as Record<string, unknown>, fields = EDITABLE.filter(k => given[k] !== undefined);
  if (!fields.length) { errors.push(`${where}: the edit of "${id}" changes none of ${EDITABLE.join(', ')}.`); return null; }
  // The scene as the planner writes it, with the given fields over it: cues left as they were still have to find their parts.
  const merged = { ...sceneForPrompt(was), ...Object.fromEntries(fields.map(k => [k, given[k]])) };
  const { scene, errors: wrong } = normalizeScene(merged, doc, index);
  if (!scene) { errors.push(...wrong.map(e => `${where}: ${e}`)); return null; }
  const edit: SceneEdit = {};
  for (const k of fields) {
    if (k === 'beats' || k === 'type' || k === 'sfx') edit[k] = scene[k] ?? [];
    else if (k === 'keep' || k === 'assumes' || k === 'establishes') edit[k] = scene[k] ?? [];
    else if (k === 'narration') edit.narration = scene.narration;
    else edit[k] = scene[k] ?? '';
  }
  if (edit.narration || edit.beats || edit.type || edit.sfx) {
    // Cues land where their parts do once the scene is laid out again; the scene keeps the time it had beyond its words.
    edit.narration ??= was.narration;
    const extra = Math.max(0, durationOf(was) - spokenSeconds(was.narration));
    edit.duration = round(Math.min(120, Math.max(4, spokenSeconds(edit.narration) + extra)));
  }
  return edit;
}

/** `doc` with a proposal's edits made, one scene after another. */
export function applyProposal(doc: StoryboardDoc, p: Pick<SpecialistProposal, 'scenes' | 'edits'>): EditResult {
  let next = doc;
  const warnings: string[] = [];
  for (const id of p.scenes) {
    const r = applySceneEdit(next, id, p.edits[id]);
    if (!r.doc) return { errors: r.errors, warnings };
    next = r.doc;
    warnings.push(...r.warnings);
  }
  return { doc: next, errors: [], warnings };
}

/** Whether every scene a proposal edits is still as it was when proposed. */
export const baseHolds = (doc: StoryboardDoc, p: Pick<SpecialistProposal, 'before'>) => Object.entries(p.before).every(([id, was]) => {
  const now = doc.scenes.find(s => s.id === id);
  return !!now && !sceneChanges([was], [now]).length;
});

/** Whether a proposal can still be kept: not settled, and its scenes as they were. */
export const proposalOpen = (doc: StoryboardDoc, p: SpecialistProposal) => !p.kept && !p.discarded && baseHolds(doc, p);

type ReviewContent = Pick<SpecialistReview, 'summary' | 'rating' | 'checks' | 'joins' | 'proposals'>;

/**
 * A specialist's reply as a review of `doc`: the proposals that can be used, and what is wrong with the rest, for
 * one more try. A proposal that would change nothing is left out without complaint.
 */
export function readSpecialistReply(kind: SpecialistKind, raw: unknown, doc: StoryboardDoc): { review: ReviewContent; errors: string[] } {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>, errors: string[] = [];
  const order = new Map(doc.scenes.map((s, i) => [s.id, i]));
  const first = doc.scenes[0].id;
  const review: ReviewContent = { summary: text(r.summary), proposals: [] };
  if (!review.summary) errors.push('"summary" is missing.');
  if (kind === 'opening') {
    const rating = (['strong', 'adequate', 'weak'] as const).find(x => x === r.rating);
    if (rating) review.rating = rating; else errors.push('"rating" is strong, adequate or weak.');
    review.checks = (Array.isArray(r.checks) ? r.checks as Record<string, unknown>[] : [])
      .map(c => ({ check: text(c?.check), ok: c?.ok === true, note: text(c?.note) })).filter(c => c.check);
  } else {
    review.joins = (Array.isArray(r.joins) ? r.joins as Record<string, unknown>[] : []).flatMap(j => {
      const from = text(j?.from), to = text(j?.to), rating = (['smooth', 'weak', 'broken'] as const).find(x => x === j?.rating);
      return order.has(from) && order.get(to) === order.get(from)! + 1 && rating ? [{ from, to, rating, note: text(j?.note) }] : [];
    });
    if (doc.scenes.length > 1 && !review.joins.length) errors.push('"joins" rates every pair of neighbouring scenes: {from, to, rating, note}.');
  }
  const given = Array.isArray(r.proposals) ? r.proposals as Record<string, unknown>[] : [];
  const edited = new Set<string>();
  // At most two alternative openings: any more are left out rather than sent back.
  given.slice(0, kind === 'opening' ? 2 : undefined).forEach((p, k) => {
    const where = `Proposal ${k + 1}`, problem = text(p?.problem);
    const edits = (p?.edits && typeof p.edits === 'object' && !Array.isArray(p.edits) ? p.edits : {}) as Record<string, unknown>;
    const ids = Object.keys(edits);
    if (!problem) { errors.push(`${where} needs its "problem".`); return; }
    if (!ids.length) { errors.push(`${where} has no "edits".`); return; }
    const unknown = ids.filter(id => !order.has(id));
    if (unknown.length) { errors.push(`${where} edits ${unknown.map(id => `"${id}"`).join(', ')}, which ${unknown.length === 1 ? 'is not a scene' : 'are not scenes'} of the plan.`); return; }
    let join: [string, string] | undefined;
    if (kind === 'opening') {
      if (ids.some(id => id !== first)) { errors.push(`${where} edits more than the first scene "${first}".`); return; }
    } else {
      const pair = lines(p?.join);
      if (pair.length !== 2 || !order.has(pair[0]) || order.get(pair[1]) !== order.get(pair[0])! + 1) { errors.push(`${where}: "join" is two neighbouring scene ids, in order.`); return; }
      if (pair[0] === first) { errors.push(`${where} is about the first join, which belongs to the opening specialist.`); return; }
      if (ids.some(id => !pair.includes(id))) { errors.push(`${where} edits a scene outside its join ${pair[0]} → ${pair[1]}.`); return; }
      const twice = ids.filter(id => edited.has(id));
      if (twice.length) { errors.push(`${where} edits "${twice[0]}", which an earlier proposal edits too: fix that join from its other side.`); return; }
      join = [pair[0], pair[1]];
    }
    const out: Record<string, SceneEdit> = {};
    for (const id of ids) {
      const edit = readEdit(doc, id, edits[id], where, errors);
      if (!edit) return;
      out[id] = edit;
    }
    const scenes = ids.sort((a, b) => order.get(a)! - order.get(b)!);
    const applied = applyProposal(doc, { scenes, edits: out });
    if (!applied.doc) { errors.push(...applied.errors.map(e => `${where}: ${e}`)); return; }
    if (!sceneChanges(doc.scenes, applied.doc.scenes).length) return;
    if (kind === 'connections') ids.forEach(id => edited.add(id));
    review.proposals.push({
      id: `p${k + 1}`, scenes, ...(join && { join }), ...(text(p.approach) && { approach: text(p.approach) }),
      problem, evidence: lines(p.evidence), why: text(p.why), edits: out,
      before: Object.fromEntries(scenes.map(id => [id, doc.scenes[order.get(id)!]])),
    });
  });
  return { review, errors };
}
