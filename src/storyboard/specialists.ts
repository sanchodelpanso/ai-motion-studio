// The specialists who review a plan once it is written, each when the creator asks: the opening (a video that
// starts out of nowhere), the connections (narration that turns to a new direction without saying why) and the
// educator (the whole plan as an educational creator checks it before production: facts, misconceptions,
// objectives, scope, pitch, pacing against the voice, continuity of examples, what can be shown, spoken words).
// Each reads the brief and the whole plan with its own craft (library/learning/skills/<opening|connection|
// educator>-review/SKILL.md, read fresh by the job). The opening and connections propose scene edits with the words
// they found wrong; a proposal remembers each scene it edits as it was, and keeping it is refused once one of them
// has changed. The educator writes notes with a fix instead: the creator accepts or rejects each, and the accepted
// ones are applied together by regenerating the plan (regenerate.ts), kept only once the creator has seen it.
import { applySceneEdit, sceneChanges, spokenSeconds, type EditResult, type SceneEdit } from './edit.ts';
import { boardPrompt, normalizeScene, sceneForPrompt, type BoardRequest, type PlanningGuidance } from './generate.ts';
import { beatsOf, durationOf, isPause, pad2, pauseSeconds, type Cue, type GuidanceStamp, type StoryboardDoc, type StoryScene } from './types.ts';

export type SpecialistKind = 'opening' | 'connections' | 'educator';
export const SPECIALISTS: SpecialistKind[] = ['opening', 'connections', 'educator'];
export const SPECIALIST_LABEL: Record<SpecialistKind, string> = { opening: 'Opening', connections: 'Connections', educator: 'Educator' };
/** Each specialist's craft: library/learning/skills/<this>/SKILL.md. */
export const SPECIALIST_SKILL: Record<SpecialistKind, string> = { opening: 'opening-review', connections: 'connection-review', educator: 'educator-review' };
/** Raised whenever the specialists' instructions change, so a review says which ones wrote it. */
export const SPECIALIST_VERSION = 2;

/** Whether the educator would send the plan to production: as it is, after fixes, or after rethinking its structure. */
export type EducatorVerdict = 'ready' | 'revise' | 'rethink';
export const NOTE_KINDS = ['factual', 'misconception', 'objective', 'scope', 'audience', 'structure', 'pacing', 'continuity', 'visual', 'voice'] as const;
export type ReviewNoteKind = typeof NOTE_KINDS[number];
export const NOTE_SEVERITIES = ['must', 'should', 'consider'] as const;
export type NoteSeverity = typeof NOTE_SEVERITIES[number];

/** One thing the educator would change, and how; the creator accepts or rejects it. */
export interface ReviewNote {
  /** Unique within its review. */
  id: string;
  kind: ReviewNoteKind;
  severity: NoteSeverity;
  /** The scenes it is about; none for the plan as a whole. */
  scenes: string[];
  problem: string;
  /** The plan's words that show it, quoted. */
  evidence: string[];
  fix: string;
  /** Accepted to be applied; a factual note opens a finding (its id) that the regenerated plan resolves. */
  accepted?: { at: number; finding?: string };
  rejected?: number;
  /** Applied by a regenerated plan kept as this revision. */
  applied?: { at: number; revision: number };
}

/** How one of the brief's misconceptions fares in the plan, by its index in the brief. */
export interface MisconceptionCheck { misconception: number; addressed: boolean; scenes: string[]; note: string }

/** A note still waiting for the creator, or accepted and not applied yet. */
export const noteOpen = (n: ReviewNote) => !n.accepted && !n.rejected && !n.applied;
export const noteReady = (n: ReviewNote) => !!n.accepted && !n.applied;

/** The notes a regeneration applies: the accepted ones not applied yet, from the newest educator review with any. */
export function readyNotes(reviews: SpecialistReview[]): { review: SpecialistReview; notes: ReviewNote[] } | null {
  for (const review of reviews) {
    if (review.kind !== 'educator') continue;
    const notes = (review.notes ?? []).filter(noteReady);
    if (notes.length) return { review, notes };
  }
  return null;
}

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
  /** Educator: its verdict, how each misconception of the brief fares, and its notes. */
  verdict?: EducatorVerdict;
  misconceptions?: MisconceptionCheck[];
  notes?: ReviewNote[];
  /** Opening and connections: scene edits to keep or discard. The educator proposes none. */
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

/** Run one specialist, or all. Left out, the engine is the one that planned the board (Claude when it was Ollama). */
export interface SpecialistRun { kind?: SpecialistKind; engine?: 'claude' | 'codex'; model?: string; effort?: string }

const ROLE: Record<SpecialistKind, string> = {
  opening: `You are the opening specialist on a team that plans short explainer videos. A planner has written the whole plan; you review only its opening: the first scene, as a viewer meets it in the seconds after pressing play, and how it hands over to the second scene. Where it falls short, you rewrite the first scene.

You read the brief (who the viewer is, what they know, what the video must make clear), the whole plan (so the opening asks the question the video actually answers, and promises nothing it does not deliver) and the craft below. Judge the opening against each point of the craft, then propose at most two alternative rewrites of the first scene, or none when it already works. You edit the first scene only.`,
  connections: `You are the connections specialist on a team that plans short explainer videos. A planner has written the whole plan scene by scene; you review only how the narration moves from each scene into the next, as the viewer hears it, and write the smallest spoken bridge where it does not carry the viewer across.

Rate every join between neighbouring scenes, then propose a fix for each weak or broken join from the second scene on. The first scene and how it leads into the second belong to the opening specialist: rate that join, but never edit the first scene. You change only the words around a join; what the scenes explain, their order and their facts stay as they are.`,
  educator: `You are the educator on a team that plans short explainer videos: an educational video creator who has shipped many explainers for audiences like this one. A planner has written the whole plan; before it goes to production you review all of it as the creator would at their desk, with the brief beside it, a calculator to hand and the voice-over in mind.

You do not edit the plan. You write notes: what is wrong or weak, where, the words that show it, and the fix you would make, concretely enough to apply without asking. The creator accepts or rejects each note, and the accepted ones are later applied together in one revision. Leave the wording of single joins between scenes to the connections specialist and the first scene's hook to the opening specialist, unless the problem is factual or about the order of the whole video.`,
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

/** What a TTS voice at speed 1 says in a second (Kokoro af_heart, measured on real boards); the planner times at 2.4. */
export const VOICE_WORDS_PER_SECOND = 3;

/** How the voice-over fares in each scene: measured from its clips where they match the scene's words, else estimated. */
export interface VoiceTiming {
  speed: number;
  /** Per scene id: seconds from the scene's start to where the voice stops, for scenes whose clips are current. */
  measured: Record<string, number>;
}

const words = (t: string) => t.split(/\s+/).filter(Boolean).length;
const plain = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, '');

/**
 * Where the voice stops in each scene, from a voice-over's clips (ids "01", "04a"…, one or more per scene in
 * order): only for a scene whose clips say exactly its sentences, so a voice-over made for older words is not
 * taken for this plan's.
 */
export function measuredVoice(doc: StoryboardDoc, clips: { id: string; start: number; seconds: number; text: string }[]): Record<string, number> {
  const out: Record<string, number> = {};
  doc.scenes.forEach((s, i) => {
    const mine = clips.filter(c => c.id.startsWith(pad2(i + 1)) && /^\d{2}[a-z]?$/.test(c.id));
    const said = s.narration.flatMap(n => isPause(n) ? [] : [n.say]).join(' ');
    if (!mine.length || plain(mine.map(c => c.text).join(' ')) !== plain(said)) return;
    out[s.id] = round(Math.max(...mine.map(c => c.start + c.seconds)) - s.start);
  });
  return out;
}

/** The educator's timing lines: each scene's length, its words and where the voice stops in it. */
function timingBlock(doc: StoryboardDoc, voice?: VoiceTiming): string {
  const speed = voice?.speed ?? 1, rate = VOICE_WORDS_PER_SECOND * speed, measured = voice?.measured ?? {};
  const lines = doc.scenes.map((s, i) => {
    const said = s.narration.flatMap(n => isPause(n) ? [] : [n.say]).join(' '), n = words(said);
    const pauses = s.narration.reduce((t, x) => t + (isPause(x) ? pauseSeconds(x) : 0), 0), d = durationOf(s);
    const ends = measured[s.id] ?? n / rate + pauses, how = measured[s.id] !== undefined ? 'measured' : 'estimated';
    return `- ${pad2(i + 1)} "${s.id}": scene ${round(d)} s · ${n} words${pauses ? ` · pauses ${round(pauses)} s` : ''} · voice stops at ${round(ends)} s (${how}) · ${round(d - ends)} s after it`;
  });
  return `TIMING (the voice-over is read by a text-to-speech voice at speed ${speed}, about ${round(rate)} words a second; the plan was timed at 2.4. "After it" is the time left in the scene once the voice stops, planned pauses included in the voice)\n${lines.join('\n')}`;
}

/** The request: the brief as the planner read it, the entities, every scene, and what this specialist replies. */
export function specialistPrompt(kind: SpecialistKind, request: BoardRequest, doc: StoryboardDoc, voice?: VoiceTiming): string {
  const first = doc.scenes[0], second = doc.scenes[1], brief = doc.brief;
  if (kind === 'educator') {
    return [
      boardPrompt(request),
      brief?.misconceptions?.length ? `THE MISCONCEPTIONS BY INDEX (report each one under this index)\n${brief.misconceptions.map((m, k) => `${k}. ${m}`).join('\n')}` : '',
      brief?.check ? `CHECK QUESTION (never shown to the planner; a viewer of this plan should be able to answer it)\n${brief.check.question}${brief.check.reasoning ? `\nThe reasoning expected: ${brief.check.reasoning}` : ''}` : '',
      doc.entities?.length ? `THE ENTITIES\n${doc.entities.map(e => `- "${e.id}" ${e.name}: ${e.means}${e.states?.length ? ` (states: ${e.states.join(', ')})` : ''}`).join('\n')}` : '',
      doc.legend.length ? `THE COLOUR LEGEND\n${doc.legend.map(l => `- ${l.label}`).join('\n')}` : '',
      doc.production?.continuity?.length ? `CONTINUITY THE PLAN PROMISES\n${doc.production.continuity.map(c => `- ${c}`).join('\n')}` : '',
      `THE PLAN: ${doc.title} (${clock(doc.duration)}, ${doc.scenes.length} scenes)${doc.lede ? `\n${doc.lede}` : ''}`,
      ...doc.scenes.map((s, i) => sceneBlock(doc, s, i)),
      timingBlock(doc, voice),
      `REVIEW THE WHOLE PLAN AS ITS EDUCATOR
Work out every number in the plan yourself before you judge it. Then reply with one JSON object, nothing else:
{
  "verdict": "ready" | "revise" | "rethink",
  "summary": "three or four sentences: what a viewer of this audience would take away, what works, and what most needs fixing",
  "checks": [{"check": "Facts and numbers", "ok": true, "note": "what you verified, e.g. 1000 + 3 × 4 = 1012 ✓"}, … one per area of the craft, in its order],
  "misconceptions": [{"misconception": 0, "addressed": true, "scenes": ["<scene id>"], "note": "where it is raised as the viewer's expectation and how it is corrected"}, … one per misconception of the brief, by index],
  "notes": [{"kind": "${NOTE_KINDS.join('" | "')}", "severity": "must" | "should" | "consider", "scenes": ["<scene id>"], "problem": "one sentence, from the viewer's side", "evidence": ["the plan's words, quoted exactly"], "fix": "what to change, concretely"}]
}
- Notes only: you edit nothing. Each note has one fix; split unrelated fixes. No note that only praises or repeats another.
- The creator reads every note: refer to a sentence by quoting its words, never by its part id ("m3", "p0f2ml4"), and to a scene by its title or id.
- "scenes" are ids from the plan; leave the list empty only for a note about the whole plan.
- A fix that adds, drops, splits or moves a scene says so, and what the new scene teaches.`,
    ].filter(Boolean).join('\n\n');
  }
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

type ReviewContent = Pick<SpecialistReview, 'summary' | 'rating' | 'checks' | 'joins' | 'verdict' | 'misconceptions' | 'notes' | 'proposals'>;

/** The educator's reply as a review: its verdict, checks, misconceptions and notes, and what is wrong with it. */
function readEducatorReply(r: Record<string, unknown>, doc: StoryboardDoc): { review: ReviewContent; errors: string[] } {
  const errors: string[] = [], known = new Set(doc.scenes.map(s => s.id)), count = doc.brief?.misconceptions?.length ?? 0;
  const review: ReviewContent = { summary: text(r.summary), proposals: [] };
  if (!review.summary) errors.push('"summary" is missing.');
  const verdict = (['ready', 'revise', 'rethink'] as const).find(x => x === r.verdict);
  if (verdict) review.verdict = verdict; else errors.push('"verdict" is ready, revise or rethink.');
  review.checks = (Array.isArray(r.checks) ? r.checks as Record<string, unknown>[] : [])
    .map(c => ({ check: text(c?.check), ok: c?.ok === true, note: text(c?.note) })).filter(c => c.check);
  if (!review.checks.length) errors.push('"checks" judges each area of the craft: {check, ok, note}.');
  const seen = new Set<number>();
  review.misconceptions = (Array.isArray(r.misconceptions) ? r.misconceptions as Record<string, unknown>[] : []).flatMap(m => {
    const k = Number(m?.misconception);
    if (!Number.isInteger(k) || k < 0 || k >= count || seen.has(k)) return [];
    seen.add(k);
    return [{ misconception: k, addressed: m?.addressed === true, scenes: lines(m?.scenes).filter(id => known.has(id)), note: text(m?.note) }];
  }).sort((a, b) => a.misconception - b.misconception);
  if (seen.size < count) errors.push(`"misconceptions" reports each of the brief's ${count} misconceptions by its index (0 to ${count - 1}).`);
  review.notes = [];
  (Array.isArray(r.notes) ? r.notes as Record<string, unknown>[] : []).forEach((n, k) => {
    const where = `Note ${k + 1}`, kind = NOTE_KINDS.find(x => x === n?.kind), problem = text(n?.problem), fix = text(n?.fix);
    const scenes = lines(n?.scenes), unknown = scenes.filter(id => !known.has(id));
    if (!kind) { errors.push(`${where}: "kind" is one of ${NOTE_KINDS.join(', ')}.`); return; }
    if (!problem || !fix) { errors.push(`${where} needs its "problem" and its "fix".`); return; }
    if (unknown.length) { errors.push(`${where} is about ${unknown.map(id => `"${id}"`).join(', ')}, which ${unknown.length === 1 ? 'is not a scene' : 'are not scenes'} of the plan.`); return; }
    const order = new Map(doc.scenes.map((s, i) => [s.id, i]));
    review.notes!.push({
      id: `n${k + 1}`, kind, severity: NOTE_SEVERITIES.find(x => x === n?.severity) ?? 'should',
      scenes: [...new Set(scenes)].sort((a, b) => order.get(a)! - order.get(b)!), problem, evidence: lines(n?.evidence), fix,
    });
  });
  return { review, errors };
}

/**
 * A specialist's reply as a review of `doc`: the proposals that can be used, and what is wrong with the rest, for
 * one more try. A proposal that would change nothing is left out without complaint.
 */
export function readSpecialistReply(kind: SpecialistKind, raw: unknown, doc: StoryboardDoc): { review: ReviewContent; errors: string[] } {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>, errors: string[] = [];
  if (kind === 'educator') return readEducatorReply(r, doc);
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
