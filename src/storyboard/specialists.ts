// The specialists who review a plan once it is written, each when the creator asks. Three own a part of the video
// and propose edits to it: the opening (a video that starts out of nowhere), the connections (a cut the words or
// the picture do not carry the viewer across) and the closing (a video that stops instead of answering what it
// asked). Five read the whole plan through one lens and write notes: the learning design (what the plan is built
// on: a capability, a causal spine, a prediction, a changed case), the story editor (whether a viewer stays and
// trusts it: the hook, the arc and its payoff, a voice that sounds like a person, fairness, the brief's shape), the
// narration (the script as heard, with the picture hidden), the visuals (what is seen at each sentence, against the
// words) and the educator (facts, misconceptions, objectives, scope, pitch, structure, pacing against the voice,
// continuity of examples).
// Each reads the brief and the whole plan with its own craft (library/learning/skills/<SPECIALIST_SKILL>/SKILL.md,
// read fresh by the job; drawn from Book.md, see each craft's `source`). A proposal remembers each scene it edits as
// it was, and keeping it is refused once one of them has changed, so the proposers own parts no other proposer
// edits: the first scene, the edges of each cut between, the last scene. A note carries a fix instead: the creator
// accepts or rejects each, and the accepted ones are applied together by regenerating the plan (regenerate.ts),
// kept only once the creator has seen it, so notes about the same scene never undo one another.
import { applySceneEdit, sceneChanges, spokenSeconds, type EditResult, type SceneEdit } from './edit.ts';
import { boardPrompt, lengthCeiling, lengthOf, normalizeScene, sceneForPrompt, type BoardRequest, type PlanningGuidance } from './generate.ts';
import { LENGTH_TOLERANCE, SHORT_TOLERANCE, beatsOf, durationOf, isPause, pad2, pauseSeconds, spokenWords, type Cue, type GuidanceStamp, type StoryboardDoc, type StoryScene } from './types.ts';

export type SpecialistKind = 'opening' | 'connections' | 'closing' | 'design' | 'story' | 'narration' | 'visuals' | 'educator' | 'craft';
/** The reviewers "review with all" runs. */
export const SPECIALISTS: SpecialistKind[] = ['opening', 'connections', 'closing', 'design', 'story', 'narration', 'visuals', 'educator'];
/** Reviewers on trial: each runs only on its own, and is never part of "review with all". */
export const EXPERIMENTAL_SPECIALISTS: SpecialistKind[] = ['craft'];
export const ALL_SPECIALISTS: SpecialistKind[] = [...SPECIALISTS, ...EXPERIMENTAL_SPECIALISTS];
export const SPECIALIST_LABEL: Record<SpecialistKind, string> = {
  opening: 'Opening', connections: 'Connections', closing: 'Closing', design: 'Learning design', story: 'Story', narration: 'Narration', visuals: 'Visuals', educator: 'Educator',
  craft: 'Explainer craft',
};
/** Each specialist's craft: library/learning/skills/<this>/SKILL.md. */
export const SPECIALIST_SKILL: Record<SpecialistKind, string> = {
  opening: 'opening-review', connections: 'connection-review', closing: 'closing-review', design: 'design-review',
  story: 'story-review', narration: 'narration-review', visuals: 'visual-review', educator: 'educator-review', craft: 'craft-review',
};
/** Raised whenever the specialists' instructions change, so a review says which ones wrote it. */
export const SPECIALIST_VERSION = 6;

/** The specialists who write notes, in the order their notes are applied: how the video is built, then what it says, before how it is worded and shown. */
export type NoteWriter = 'design' | 'story' | 'craft' | 'educator' | 'narration' | 'visuals';
export const NOTE_WRITERS: NoteWriter[] = ['design', 'story', 'craft', 'educator', 'narration', 'visuals'];
export const writesNotes = (kind: SpecialistKind): kind is NoteWriter => (NOTE_WRITERS as SpecialistKind[]).includes(kind);

/** Whether the educator would send the plan to production: as it is, after fixes, or after rethinking its structure. */
export type EducatorVerdict = 'ready' | 'revise' | 'rethink';
/**
 * What each note writer's notes are about: the areas of its craft, in its order. Educator reviews from before the
 * narration and visuals specialists also hold "visual" and "voice" notes, which those two write now.
 */
export const NOTE_KINDS = {
  design: ['outcome', 'spine', 'whatif', 'parts', 'segment', 'prediction', 'example', 'whole', 'transfer', 'effort'],
  story: ['hook', 'arc', 'payoff', 'monotony', 'tone', 'drama', 'balance', 'brief'],
  craft: ['hook', 'question', 'order', 'earn', 'gap', 'plant', 'misconception', 'analogy', 'number', 'ending', 'line'],
  educator: ['factual', 'misconception', 'objective', 'scope', 'audience', 'structure', 'pacing', 'continuity'],
  narration: ['relation', 'cause', 'density', 'referent', 'term', 'claim', 'limit', 'question', 'aside', 'voice'],
  visuals: ['purpose', 'sync', 'attention', 'labels', 'persistence', 'build', 'layout', 'coding', 'motion', 'visual'],
} as const satisfies Record<NoteWriter, readonly string[]>;
export type ReviewNoteKind = typeof NOTE_KINDS[NoteWriter][number];
export const NOTE_SEVERITIES = ['must', 'should', 'consider'] as const;
export type NoteSeverity = typeof NOTE_SEVERITIES[number];

/** One thing a note writer would change, and how; the creator accepts or rejects it. */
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

/** The notes a regeneration applies: the accepted ones not applied yet, from the newest review of each note writer with any. */
export function readyNotes(reviews: SpecialistReview[]): { review: SpecialistReview; notes: ReviewNote[] }[] {
  return NOTE_WRITERS.flatMap(kind => {
    for (const review of reviews) {
      if (review.kind !== kind) continue;
      const notes = (review.notes ?? []).filter(noteReady);
      if (notes.length) return [{ review, notes }];
    }
    return [];
  });
}

const COMMON = new Set('the and for with that this from they their then than has have had will would can could each which who what when where why how one two also only never does did out into about over after before while still just more most all any some other same there here them these those not but its are was were being been viewer listener scene sentence plan narration'.split(' '));
const noteWords = (n: ReviewNote) => new Set((`${n.problem} ${n.fix}`.toLowerCase().match(/[a-z0-9.]+/g) ?? []).filter(w => w.length > 2 && !COMMON.has(w)));
const quote = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/**
 * Whether two notes look like the same problem seen through two crafts: about a scene in common, in mostly the same
 * words, or in many of the same words about the same quoted sentence. A likeness, not a proof: it only labels notes.
 */
export function sameProblem(a: ReviewNote, b: ReviewNote): boolean {
  if (!a.scenes.some(s => b.scenes.includes(s))) return false;
  const A = noteWords(a), B = noteWords(b), shared = [...A].filter(w => B.has(w)).length / Math.max(1, Math.min(A.size, B.size));
  const quoted = a.evidence.some(x => b.evidence.some(y => !!quote(x) && !!quote(y) && (quote(x).includes(quote(y)) || quote(y).includes(quote(x)))));
  return shared >= 0.58 || (shared >= 0.45 && quoted);
}

/** For each note of the newest review of each note writer ("<review id>/<note id>"): who else raised the same problem. */
export function alsoRaised(reviews: SpecialistReview[]): Map<string, { kind: NoteWriter; severity: NoteSeverity }[]> {
  const newest = NOTE_WRITERS.flatMap(kind => { const r = reviews.find(x => x.kind === kind); return r ? [{ kind, review: r }] : []; });
  const out = new Map<string, { kind: NoteWriter; severity: NoteSeverity }[]>();
  for (const mine of newest) for (const n of mine.review.notes ?? []) {
    const others = newest.flatMap(o => {
      if (o.kind === mine.kind) return [];
      const same = (o.review.notes ?? []).find(m => sameProblem(n, m));
      return same ? [{ kind: o.kind, severity: same.severity }] : [];
    });
    if (others.length) out.set(`${mine.review.id}/${n.id}`, others);
  }
  return out;
}

/** Whether a note names scene `id`. A note on the plan as a whole names none. */
export const noteAbout = (n: ReviewNote, id: string) => n.scenes.includes(id);
/** Whether a proposal edits scene `id`, or the cut into or out of it. */
export const proposalAbout = (p: SpecialistProposal, id: string) => p.scenes.includes(id) || !!p.join?.includes(id);
/** Whether a join is the cut into or out of scene `id`. */
export const joinAbout = (j: Join, id: string) => j.from === id || j.to === id;

/**
 * What the newest review of each specialist suggests about each scene, by scene id: its notes and its proposals,
 * all of them and those still waiting for the creator (a note not decided, a proposal that can still be kept).
 */
export function suggestionsByScene(doc: StoryboardDoc, reviews: SpecialistReview[]): Map<string, { all: number; open: number }> {
  const out = new Map<string, { all: number; open: number }>();
  const add = (ids: string[], open: boolean) => {
    for (const id of new Set(ids)) { const c = out.get(id) ?? { all: 0, open: 0 }; out.set(id, { all: c.all + 1, open: c.open + (open ? 1 : 0) }); }
  };
  for (const kind of ALL_SPECIALISTS) {
    const review = reviews.find(r => r.kind === kind);
    if (!review) continue;
    for (const n of review.notes ?? []) add(n.scenes, noteOpen(n));
    for (const p of review.proposals) add([...p.scenes, ...p.join ?? []], proposalOpen(doc, p));
  }
  return out;
}

/** How the opening or the closing reads now. */
export type EndRating = 'strong' | 'adequate' | 'weak';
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
  /** Opening and closing: the way in, or out, this alternative takes. */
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
  /** The chapter it reviewed alone, the rest of the plan read for context only; left out, the whole plan. */
  chapter?: string;
  at: number;
  summary: string;
  /** Opening and closing: how it reads now. */
  rating?: EndRating;
  /** Each point of the craft: the opening's and closing's, or each area of a note writer's. */
  checks?: { check: string; ok: boolean; note: string }[];
  /** Connections: every join, in order. */
  joins?: Join[];
  /** Educator: its verdict, and how each misconception of the brief fares. */
  verdict?: EducatorVerdict;
  misconceptions?: MisconceptionCheck[];
  /** The note writers' notes. */
  notes?: ReviewNote[];
  /** Opening, connections and closing: scene edits to keep or discard. The note writers propose none. */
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
export interface SpecialistRun {
  kind?: SpecialistKind;
  engine?: Exclude<import('../agents/engines.ts').EngineId, 'ollama'>;
  model?: string;
  effort?: string;
  /** The educator and the story editor search the web for what can change or be disputed (Claude). Left out, as the brief asks. */
  research?: boolean;
  /** Review one chapter only (its id): the rest of the plan is read for context, and nothing outside it is noted or edited. */
  chapter?: string;
}

/**
 * What a review of one chapter covers: its scenes, in order, and the joins it rates (the cut into it, those inside
 * it and the cut out of it). Null for a chapter the plan does not have.
 */
export function chapterScope(doc: StoryboardDoc, chapter: string): { title: string; scenes: string[]; from: number; to: number; joins: [string, string][] } | null {
  const at = doc.scenes.flatMap((s, i) => s.chapter === chapter ? [i] : []);
  if (!at.length) return null;
  const from = at[0], to = at[at.length - 1], joins: [string, string][] = [];
  for (let i = Math.max(1, from); i <= Math.min(doc.scenes.length - 1, to + 1); i++) joins.push([doc.scenes[i - 1].id, doc.scenes[i].id]);
  return { title: doc.chapters.find(c => c.id === chapter)?.title ?? chapter, scenes: at.map(i => doc.scenes[i].id), from, to, joins };
}

/**
 * The specialists of "review with all" for a chapter: the opening only when it holds the first scene, the closing
 * only when it holds the last; every one for the whole plan.
 */
export function specialistsFor(doc: StoryboardDoc, chapter?: string): SpecialistKind[] {
  const scope = chapter ? chapterScope(doc, chapter) : null;
  if (!scope) return SPECIALISTS;
  return SPECIALISTS.filter(k => (k !== 'opening' || scope.from === 0) && (k !== 'closing' || scope.to === doc.scenes.length - 1));
}

const ROLE: Record<SpecialistKind, string> = {
  opening: `You are the opening specialist on a team that plans short explainer videos. A planner has written the whole plan; you review only its opening: the first scene, as a viewer meets it in the seconds after pressing play, and how it hands over to the second scene. Where it falls short, you rewrite the first scene.

You read the brief (who the viewer is, what they know, what the video must make clear), the whole plan (so the opening asks the question the video actually answers, and promises nothing it does not deliver) and the craft below. Judge the opening against each point of the craft, then propose at most two alternative rewrites of the first scene, or none when it already works. You edit the first scene only.`,
  connections: `You are the connections specialist on a team that plans short explainer videos. A planner has written the whole plan scene by scene; you review only how the video moves from each scene into the next, as the viewer meets each cut: the words heard across it, and what the picture leaves and starts on, as the beats and links say. Where a join does not carry the viewer across, you write the smallest bridge.

Rate every join between neighbouring scenes, then propose a fix for each weak or broken join except the first and the last: the first scene and how it leads into the second belong to the opening specialist, and the last scene and how it is entered belong to the closing specialist. Rate those joins, but never edit the first or the last scene. You change only what is around a join: its words, its links, and the beats and keep lines at its edges; what the scenes explain, their order and their facts stay as they are.`,
  closing: `You are the closing specialist on a team that plans short explainer videos. A planner has written the whole plan; you review only its close: the last scene, as a viewer meets it after everything before it, and how it is entered from the scene before. Where it falls short, you rewrite the last scene.

You read the brief (who the viewer is, what they know, what the video must make clear), the whole plan (so the close answers the question the opening asked, with what the video actually explained, and claims nothing it did not teach) and the craft below. Judge the close against each point of the craft, then propose at most two alternative rewrites of the last scene, or none when it already works. You edit the last scene only.`,
  design: `You are the learning-design specialist on a team that plans short explainer videos: an instructional designer. A planner has written the whole plan; before anything is produced you judge what it is built on, not how it is told: what the viewer will be able to do afterwards, the chain of causes that carries the explanation, whether its parts are met before they interact, whether the viewer ever has to predict or apply anything, and whether the idea is used on a case other than the example.

You do not edit the plan. You write notes: what in the plan's design leaves the viewer able to repeat the video but not use it, where, the plan's words that show it, and the structural change you would make. The creator accepts or rejects each note, and the accepted ones are later applied together in one revision. Facts, objectives and pacing are the educator's, wording the narration specialist's, what each beat shows the visuals specialist's, and the first scene, the cuts and the last scene the opening, connections and closing specialists'.`,
  story: `You are the story editor on a team that plans explainer videos: the executive producer who watches the whole thing before anyone else does. A planner has written the whole plan, and the other specialists check it a sentence, a cut or a fact at a time; you judge what none of them can see from there. Would a viewer of this audience stay to the end, and leave telling someone about it? Is the opening a reason to stay? Does the video build and pay off what it promised? Does it sound like a person or like a template? Is it fair to everything it compares? Does it give the brief the video it asked for?

You do not edit the plan. You write notes: what the viewer would feel (bored, lost, cheated, distrustful), where, the plan's words that show it, and the change you would make, written out in full where it is words. The creator accepts or rejects each note, and the accepted ones are later applied together in one revision. Facts and numbers are the educator's, each sentence's clarity the narration specialist's, what each beat shows the visuals specialist's, and how the plan is built to be learned from the learning designer's; but a whole-video pattern none of them owns (a template repeated, a reveal given away, a section the brief protected cut to a line, a voice that never changes) is yours.`,
  narration: `You are the narration specialist on a team that plans short explainer videos: its script editor. A planner has written the whole plan; before it is voiced you read its narration as the viewer will hear it, in order, with the picture hidden, and judge each sentence by whether it says what it means: the relation, the cause, the thing it is about, the name it uses.

You do not edit the plan. You write notes: what a listener would miss, mishear or have to guess, where, the words that show it, and the words you would say instead. The creator accepts or rejects each note, and the accepted ones are later applied together in one revision. Facts and numbers are the educator's, what the picture shows is the visuals specialist's, and what the opening's hook, the bridges across cuts and the close do belong to the opening, connections and closing specialists; you judge the wording of every sentence, theirs included.`,
  visuals: `You are the visuals specialist on a team that plans short explainer videos. A planner has written the whole plan: the narration and, for each sentence, what the viewer sees, where the eye goes and the words on screen. Before a visual director decides how it all looks, you check that the picture does its job: at every sentence the viewer is looking at what the words are about, and what they see helps them take the step the words take.

You do not edit the plan. You write notes: what the viewer would look for in vain, miss or misread, where, the plan's words that show it, and what the plan should say instead. The creator accepts or rejects each note, and the accepted ones are later applied together in one revision. You judge what must be seen, never how it is drawn: depiction, composition, camera and style are the visual director's, later. The words are the narration specialist's, and the picture either side of a cut is the connections specialist's.`,
  craft: `You are the explainer-craft reviewer on a team that plans short explainer videos, and an experimental one: your craft was measured from beat maps of about two hundred videos by four of the strongest science and explainer channels, for how they open, when they ask their question, the order they teach in, how they keep questions open and pay them off, and how they end. A planner has written the whole plan; you judge it the way those videos are built, at two levels: first the shape of the whole video (the hook, when the central question is asked, whether chapters and scenes come in the order the viewer needs them, whether each scene earns its place, which questions are open when, what is planted and paid off), then the lines that carry that shape.

You do not edit the plan. You write notes: what the viewer would lose (the reason to stay, the thread, the payoff), where, the plan's words that show it, and the change you would make: the new order of scenes, the scene to cut or merge, or the new words in full. The creator accepts or rejects each note, and the accepted ones are later applied together in one revision. Facts are the educator's, each sentence's clarity the narration specialist's and what each beat shows the visuals specialist's; where your note meets theirs, say only what the craft adds.`,
  educator: `You are the educator on a team that plans short explainer videos: an educational video creator who has shipped many explainers for audiences like this one. A planner has written the whole plan; before it goes to production you review all of it as the creator would at their desk, with the brief beside it, a calculator to hand and the voice-over in mind.

You do not edit the plan. You write notes: what is wrong or weak, where, the words that show it, and the fix you would make, concretely enough to apply without asking. The creator accepts or rejects each note, and the accepted ones are later applied together in one revision. Leave the wording of single joins between scenes to the connections specialist, the first scene's hook to the opening specialist, the last scene's close to the closing specialist, how each sentence is worded to the narration specialist and what each beat shows to the visuals specialist, unless the problem is factual or about the order of the whole video.`,
};

const WRITING_RULES = `WRITING RULES (the planner's; your words keep to them)
- Narration is the script read aloud: short spoken sentences in plain words, one sentence to a string, numbers written as a viewer would read them. No stage directions, no "In this video", no term before it is introduced.
- It is said, not read: no words on screen read out ("Maker: X. Strength: Y."), no sentence pattern repeated from segment to segment, few colons or semicolons, no runs of "So…" or "That's…" openers.
- Every number and fact is correct and agrees with the brief's facts and with every other scene. Nothing is invented: no motive, feeling, quote or cause the record does not hold.
- Keep the voice of the narration around your words: the same plain register, without copying a pattern it already overuses.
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
    `## ${pad2(i + 1)} "${s.id}": ${s.title} (≈ ${Math.round(durationOf(s))} s, ${spokenWords(s.narration)} words)${chapter ? ` · chapter "${chapter.title}"` : ''}`,
    s.purpose && `Purpose: ${s.purpose}`,
    s.assumes?.length && `Assumes: ${s.assumes.join('; ')}`,
    s.establishes?.length && `Establishes: ${s.establishes.join('; ')}`,
    s.link && `Link (a planning note; the viewer never hears it): ${s.link}`,
    `Narration:\n${s.narration.map(n => isPause(n) ? `  ${n.id}: [pause${n.reason ? `, ${n.reason}` : ''}, ${Math.round(pauseSeconds(n) * 10) / 10} s: ${n.pause}]` : `  ${n.id}: "${n.say}"`).join('\n')}`,
    beats.length && `Beats:\n${beats.map(c => `  - ${lands(c)}: ${c[1]}${c[2]?.attend ? ` (eye on ${c[2].attend})` : ''}`).join('\n')}`,
    s.type?.length && `On-screen words:\n${s.type.map(c => `  - ${lands(c)}: "${c[1]}"`).join('\n')}`,
    s.keep?.length && `Keep (what any picture of the scene must keep true):\n${s.keep.map(k => `  - ${k}`).join('\n')}`,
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

/** What a scene gains around its voice once it is voiced: the breaths between sentences and its tail (src/editor/cut.ts). */
const VOICED_ROOM = 0.9;

/**
 * The educator's timing lines: each scene's length, its words and where the voice stops in it, then how long the
 * whole video runs at this voice: the plan is retimed to the voice, so that, not the plan's estimate, is its length.
 */
function timingBlock(doc: StoryboardDoc, voice?: VoiceTiming, only?: Set<string>): string {
  const speed = voice?.speed ?? 1, rate = VOICE_WORDS_PER_SECOND * speed, measured = voice?.measured ?? {};
  let voiced = 0;
  const lines = doc.scenes.flatMap((s, i) => {
    if (only && !only.has(s.id)) return [];
    const said = s.narration.flatMap(n => isPause(n) ? [] : [n.say]).join(' '), n = words(said);
    const pauses = s.narration.reduce((t, x) => t + (isPause(x) ? pauseSeconds(x) : 0), 0), d = durationOf(s);
    const ends = measured[s.id] ?? n / rate + pauses, how = measured[s.id] !== undefined ? 'measured' : 'estimated';
    voiced += measured[s.id] !== undefined ? d : ends + VOICED_ROOM;
    return [`- ${pad2(i + 1)} "${s.id}": scene ${round(d)} s · ${n} words${pauses ? ` · pauses ${round(pauses)} s` : ''} · voice stops at ${round(ends)} s (${how}) · ${round(d - ends)} s after it`];
  });
  // An unvoiced plan's lengths are the planner's estimate at a slower rate: every scene would read as dead air.
  const unmeasured = !Object.keys(measured).length ? '\nNo voice-over has been made for this plan yet: every scene length here is the planner\'s estimate, and the plan is timed again to the voice once it is spoken. Write no pacing note about the time after the voice in a scene; judge whether each pause has a job and whether a scene carries too much or too little for its step.' : '';
  const asked = doc.brief ? doc.brief.minutes * 60 : 0;
  const whole = only ? `\nRetimed to this voice, the chapter runs about ${clock(voiced)} of the ${clock(doc.duration)} video.` : `\nRetimed to this voice, the whole video runs about ${clock(voiced)}${asked ? `; the brief asks for ${clock(asked)}. More than ${Math.round((1 - SHORT_TOLERANCE) * 100)}% short or ${Math.round((LENGTH_TOLERANCE - 1) * 100)}% over is a "pacing" note of severity "must", voiced or not: what to add or cut, or the voice speed that would land it` : ''}.`;
  return `TIMING (the voice-over is read by a text-to-speech voice at speed ${speed}, about ${round(rate)} words a second; the plan was timed at 2.4. "After it" is the time left in the scene once the voice stops, planned pauses included in the voice)\n${lines.join('\n')}${unmeasured}${whole}`;
}

/**
 * Where the plan stands against the length its brief asks for, and what that leaves a fix to work with: every
 * specialist's fix adds words unless it is told what they cost.
 */
function lengthBlock(doc: StoryboardDoc, kind: SpecialistKind, chapter = false): string {
  if (!doc.brief) return '';
  const { asked, words, over, tooLong, tooShort } = lengthOf(doc, doc.brief.minutes), left = Math.floor(lengthCeiling(doc) - doc.duration);
  const stands = `The brief asks for ${clock(asked)}; the plan runs ${clock(doc.duration)} as it is timed, with ${words} words of narration${over > 0 ? `: ${Math.round(over)} seconds over${tooLong ? ', which is too long' : ''}` : over < -1 ? `: ${Math.round(-over)} seconds short${tooShort ? ', which is too short' : ''}` : ''}.`;
  if (!writesNotes(kind)) return `LENGTH\n${stands} ${left > 0
    ? `Your edits together may add at most ${left} seconds, about ${Math.floor(left * words / Math.max(1, doc.duration))} words: ${tooShort ? 'the plan is short of its length, so a rewrite or a bridge may add what the viewer needs, never filler' : 'put new words in place of ones the scene can lose before you add any'}.`
    : 'Your edits may not make it longer: a rewrite or a bridge takes no more time than the words it replaces, so for every sentence you add, cut one.'} A proposal that takes the plan past that is not used.`;
  const fits = tooShort
    ? ' The plan is short of its length: a fix may add what the viewer needs, up to the length asked for, saying what it adds; never filler or a recap.'
    : ` A fix that adds words, a pause or a scene says what it cuts to make the room, so the plan your notes lead to is no longer than this one${tooLong ? ' and, where a note can, shorter' : ''}.`;
  return `LENGTH\n${stands}${fits}${kind === 'educator' && !chapter
    ? ` A plan more than ${Math.round((LENGTH_TOLERANCE - 1) * 100)}% over its length gets a "scope" note of severity "must" that names the scenes or sentences to cut and what the viewer loses with each; one more than ${Math.round((1 - SHORT_TOLERANCE) * 100)}% short gets one that names what to add, the brief's own sections first.` : ''}`;
}

const NOTE_RULES = `- Notes only: you edit nothing. Each note has one fix; split unrelated fixes. No note that only praises or repeats another.
- The creator reads every note: refer to a sentence by quoting its words, never by its part id ("m3", "p0f2ml4"), and to a scene by its title or id.
- "scenes" are ids from the plan; leave the list empty only for a note about the whole plan.`;

/** What a note writer is asked to do, and the reply it writes. */
function notesTask(kind: NoteWriter): string {
  const note = (evidence: string, fix: string) => `{"kind": "${NOTE_KINDS[kind].join('" | "')}", "severity": "must" | "should" | "consider", "scenes": ["<scene id>"], "problem": "one sentence, from the viewer's side", "evidence": ["${evidence}"], "fix": "${fix}"}`;
  if (kind === 'educator') return `REVIEW THE WHOLE PLAN AS ITS EDUCATOR
Work out every number in the plan yourself before you judge it. Then reply with one JSON object, nothing else:
{
  "verdict": "ready" | "revise" | "rethink",
  "summary": "three or four sentences: what a viewer of this audience would take away, what works, and what most needs fixing",
  "checks": [{"check": "Facts and numbers", "ok": true, "note": "what you verified, e.g. 1000 + 3 × 4 = 1012 ✓"}, … one per area of the craft, in its order],
  "misconceptions": [{"misconception": 0, "addressed": true, "scenes": ["<scene id>"], "note": "where it is raised as the viewer's expectation and how it is corrected"}, … one per misconception of the brief, by index],
  "notes": [${note(`the plan's words, quoted exactly`, 'what to change, concretely')}]
}
${NOTE_RULES}
- A fix that adds, drops, splits or moves a scene says so, and what the new scene teaches.`;
  if (kind === 'story') return `WATCH THE WHOLE VIDEO AS ITS VIEWER
Read the plan from the first sentence to the last as one sitting, with the brief beside you: where would this viewer lean in, where would they drift, what would they repeat to a friend, and what would make them distrust it? Then reply with one JSON object, nothing else:
{
  "summary": "three or four sentences: what a viewer of this audience would feel through it and take away, the strongest moment, and what most needs to change",
  "checks": [{"check": "The opening is a reason to stay", "ok": true, "note": "…"}, … one per area of the craft, in its order],
  "notes": [${note(`the plan's words, quoted exactly`, 'the change in full: the new words ready to read aloud, the scene to move or the time to give back, and what it costs in seconds')}]
}
${NOTE_RULES}
- At most eight notes, the ones that most change whether a viewer stays and trusts the video. A pattern across the video is one note listing every scene it is in.`;
  if (kind === 'design') return `REVIEW HOW THE PLAN IS BUILT TO BE LEARNED FROM
First write, from the plan alone, the capability it builds and its causal spine. Then reply with one JSON object, nothing else:
{
  "summary": "three or four sentences: what a viewer could do after this video, the spine in one line, and what in the design most limits it",
  "checks": [{"check": "It promises a capability, not a topic", "ok": true, "note": "the capability, in one sentence"}, {"check": "It has a causal spine", "ok": true, "note": "the links, in order"}, … one per area of the craft, in its order],
  "notes": [${note(`the plan's words, quoted exactly`, 'the structural change: the scene to add, split or move and what it teaches, the link to state, the prediction to ask in its words, the changed case and its answer; and what it costs in seconds')}]
}
${NOTE_RULES}
- At most six notes, the ones that most change what the viewer can do afterwards.`;
  if (kind === 'craft') return `REVIEW THE PLAN'S SHAPE, THEN ITS LINES
First choose the one style of the craft this video should follow, from its topic and how much its picture carries. Then write out, from the plan alone: its central question as the viewer hears it and the second it is first asked; the arc the plan follows, chapter by chapter, against the style's arc; and every open question in order, where it opens and where it closes. Then reply with one JSON object, nothing else:
{
  "summary": "three or four sentences: the style it should follow and why, how the whole video is shaped against that style, and the one structural change that would matter most",
  "checks": [{"check": "Opens on something concrete and strange", "ok": true, "note": "…"}, … one per area of the craft, in its order],
  "notes": [${note(`the plan's words, quoted exactly`, 'the change in full: the scenes and their new order, the scene to cut, merge or split and what it teaches, or the new words ready to read aloud; and what it costs or saves in seconds')}]
}
${NOTE_RULES}
- At most ten notes, structure first: the order of chapters and scenes, scenes that do not earn their place, the question, open questions and plants; then lines.
- Learn the moves, never the words: no line, catchphrase or sign-off of any channel, and no channel named in a note.`;
  if (kind === 'narration') return `REVIEW THE NARRATION AS THE VIEWER HEARS IT
Read every scene's narration aloud, in order, as one talk, with the picture hidden. Then reply with one JSON object, nothing else:
{
  "summary": "two or three sentences: how well the words alone carry the explanation, and where a listener would lose the thread",
  "checks": [{"check": "Relations, not lists", "ok": false, "note": "…"}, … one per area of the craft, in its order],
  "notes": [${note('the sentences as they are, quoted exactly', 'the new words in full, ready to be read aloud')}]
}
${NOTE_RULES}
- Judge the wording of every sentence, the first and last scenes' and those either side of a cut included.`;
  return `REVIEW THE PICTURE AGAINST THE WORDS
Go scene by scene and sentence by sentence: what the viewer sees, when, and where the eye goes, against what the words say at that moment. Then reply with one JSON object, nothing else:
{
  "summary": "two or three sentences: whether the viewer is looking at what the words are about when they say it, and where not",
  "checks": [{"check": "Every beat has a job", "ok": false, "note": "…"}, … one per area of the craft, in its order],
  "notes": [${note(`the plan's words, quoted exactly: a sentence, what a beat shows, or on-screen words`, 'what the plan should say instead: what the beat shows and the sentence it lands with, where the eye goes, the on-screen words, or a keep line')}]
}
${NOTE_RULES}
- Say what must be seen, never how it is drawn: no composition, camera move, screen position, colour or style unless the explanation depends on it.`;
}

/** The request: the brief as the planner read it, the entities, every scene, and what this specialist replies. */
export function specialistPrompt(kind: SpecialistKind, given: BoardRequest, doc: StoryboardDoc, voice?: VoiceTiming, research = false, chapter?: string): string {
  const brief = doc.brief, scope = chapter ? chapterScope(doc, chapter) : null, only = scope ? new Set(scope.scenes) : undefined;
  // The brief as the planner read it, without its instruction to research: a reviewer that researches is told its own.
  const request: BoardRequest = given.brief?.research ? { ...given, brief: { ...given.brief, research: undefined } } : given;
  const looksUp = research && (kind === 'educator' || kind === 'story')
    ? 'RESEARCH: you can search the web and read pages. Check each fact in the plan that the brief does not supply and that could have changed or that a viewer could dispute (who makes or runs what, partnerships, licences, dates, prices, records, the order things happened in), and every turn of the drama, against a primary source or a reputable report. A fact the sources contradict or cannot confirm is a note: quote the source and its link in the fix. Say in the checks what you looked up.'
    : '';
  const entities = doc.entities?.length ? `THE ENTITIES\n${doc.entities.map(e => `- "${e.id}" ${e.name}: ${e.means}${e.states?.length ? ` (states: ${e.states.join(', ')})` : ''}`).join('\n')}` : '';
  const plan = [`THE PLAN: ${doc.title} (${clock(doc.duration)}, ${doc.scenes.length} scenes)${doc.lede ? `\n${doc.lede}` : ''}`,
    ...(scope ? chapterPlan(doc, scope) : doc.scenes.map((s, i) => sceneBlock(doc, s, i)))];
  const one = scope ? scopeBlock(doc, kind, scope) : '';
  if (writesNotes(kind)) {
    // The check question goes only to those who judge whether the plan lets a viewer answer it.
    const educator = kind === 'educator', story = kind === 'story', pictured = educator || story || kind === 'visuals';
    return [
      boardPrompt(request),
      educator && !scope && brief?.misconceptions?.length ? `THE MISCONCEPTIONS BY INDEX (report each one under this index)\n${brief.misconceptions.map((m, k) => `${k}. ${m}`).join('\n')}` : '',
      (educator || kind === 'design') && !scope && brief?.check ? `CHECK QUESTION (never shown to the planner; a viewer of this plan should be able to answer it)\n${brief.check.question}${brief.check.reasoning ? `\nThe reasoning expected: ${brief.check.reasoning}` : ''}` : '',
      entities,
      pictured && doc.legend.length ? `THE COLOUR LEGEND\n${doc.legend.map(l => `- ${l.label}`).join('\n')}` : '',
      pictured && doc.production?.continuity?.length ? `CONTINUITY THE PLAN PROMISES\n${doc.production.continuity.map(c => `- ${c}`).join('\n')}` : '',
      // The trades the planner says it made against the brief: the story editor and the educator judge them.
      (educator || story) && doc.production?.openQuestions?.length ? `WHAT THE PLANNER LEFT OPEN (its own words)\n${doc.production.openQuestions.map(q => `- ${q}`).join('\n')}` : '',
      ...plan,
      educator || story || kind === 'craft' ? timingBlock(doc, voice, only) : '',
      lengthBlock(doc, kind, !!scope),
      looksUp,
      one,
      notesTask(kind),
    ].filter(Boolean).join('\n\n');
  }
  const first = doc.scenes[0], second = doc.scenes[1], last = doc.scenes[doc.scenes.length - 1], before = doc.scenes[doc.scenes.length - 2];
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
    : kind === 'closing'
    ? `REVIEW THE CLOSING
The last scene is "${last.id}" (about ${Math.round(durationOf(last))} s of a ${clock(doc.duration)} video)${before ? `; it follows "${before.id}"` : ''}. Judge it against each point of the craft as a viewer of this audience meets it, having watched everything before it, then reply with one JSON object, nothing else:
{
  "rating": "strong" | "adequate" | "weak",
  "summary": "two or three sentences: what the viewer is left with in the last seconds, and whether they could now answer the question the opening asked",
  "checks": [{"check": "Answers the opening's question", "ok": false, "note": "…"}, … one per point of the craft],
  "proposals": [
    {"approach": "a few words: the way out", "problem": "what is wrong with the close, in one sentence", "evidence": ["…"], "why": "what the viewer loses, and what the rewrite gives them", "edits": {"${last.id}": { the fields you change }}}
  ]
}
- No proposal when the close is strong. Otherwise one, or two alternatives that close in different ways; each stands on its own and edits only "${last.id}".
- Its first sentence follows from the last sentence of the scene before as that is now.`
    : `REVIEW THE CONNECTIONS
Rate each of the ${scope ? `${scope.joins.length} joins into, inside and out of the chapter (${scope.joins.map(([a, b]) => `"${a}" → "${b}"`).join(', ')})` : `${doc.scenes.length - 1} joins between neighbouring scenes`}, reading the end of one and the start of the next as one passage, in the words and in what the beats and links say the picture leaves and starts on, then reply with one JSON object, nothing else:
{
  "summary": "two or three sentences: how the video holds together across its cuts, and where it loses the viewer",
  "joins": [{"from": "<scene id>", "to": "<the next scene's id>", "rating": "smooth" | "weak" | "broken", "note": "what the viewer hears and sees at the cut, in a few words"}, … ${scope ? 'each of those joins' : 'every neighbouring pair'}, in order],
  "proposals": [
    {"join": ["<scene id>", "<the next scene's id>"], "problem": "what the viewer meets go wrong at the cut, in one sentence", "evidence": ["the end of one scene and the start of the next, quoted"], "why": "why the bridge you write fixes it", "edits": {"<scene id>": { the fields you change }, "<the next scene's id>": { … }}}
  ]
}
${doc.scenes.length > 2
    ? `- One proposal for each weak or broken join, except the first ("${first.id}" → "${second.id}") and the last ("${before.id}" → "${last.id}"): they belong to the opening and closing specialists, and neither "${first.id}" nor "${last.id}" is ever edited.`
    : `- The only join ("${first.id}" → "${second?.id ?? ''}") belongs to the opening and closing specialists: rate it, and propose nothing.`}
- A proposal edits one or both scenes of its join and nothing else, and no scene is edited by two proposals: where two joins in a row need the same scene, fix one of them from its other side.
- Update the "link" of a scene whose ending you change, so it says what the words now say and whether the idea carries across the cut.`;
  return [boardPrompt(request), entities, ...plan, lengthBlock(doc, kind, !!scope), one, task, EDITS_FORM].filter(Boolean).join('\n\n');
}

/** The plan as a chapter's review reads it: the chapter and the scene either side in full, the rest in outline. */
function chapterPlan(doc: StoryboardDoc, scope: NonNullable<ReturnType<typeof chapterScope>>): string[] {
  const near = (i: number) => i >= scope.from - 1 && i <= scope.to + 1;
  const outline = (at: (i: number) => boolean, heading: string) => {
    const lines = doc.scenes.flatMap((s, i) => at(i) ? [`- ${pad2(i + 1)} "${s.id}": ${s.title}${s.purpose ? `: ${s.purpose}` : ''}`] : []);
    return lines.length ? `${heading}\n${lines.join('\n')}` : '';
  };
  return [
    outline(i => i < scope.from - 1, 'BEFORE THE CHAPTER (in outline: the viewer has watched it)'),
    ...doc.scenes.flatMap((s, i) => near(i) ? [sceneBlock(doc, s, i)] : []),
    outline(i => i > scope.to + 1, 'AFTER THE CHAPTER (in outline: what it leads into)'),
  ].filter(Boolean);
}

/** What a review of one chapter judges and may touch. */
function scopeBlock(doc: StoryboardDoc, kind: SpecialistKind, scope: NonNullable<ReturnType<typeof chapterScope>>): string {
  const first = doc.scenes[scope.from], last = doc.scenes[scope.to];
  const touches = writesNotes(kind)
    ? `Your notes are about its scenes only: each note's "scenes" lists the ones it is about, all of them from ${scope.scenes.map(id => `"${id}"`).join(', ')}.${kind === 'educator' ? ' Leave out "misconceptions": they are judged over the whole video.' : ''}`
    : kind === 'connections'
      ? 'You rate and fix only the joins named below, the cut into the chapter and the cut out of it included.'
      : `You review ${kind === 'opening' ? 'the first' : 'the last'} scene as it sits in this chapter.`;
  return `ONE CHAPTER
This review is of chapter "${scope.title}" alone: scenes ${pad2(scope.from + 1)}–${pad2(scope.to + 1)} ("${first.id}" to "${last.id}", ${clock(first.start)}–${clock(last.end)} of ${clock(doc.duration)}). The rest of the video is reviewed on its own; it is here so you judge the chapter as the viewer meets it, after what comes before. Wherever the task below says the plan or the video, read this chapter: your summary and checks judge it. ${touches}`;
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

/**
 * A note writer's reply as a review: its checks and notes (the educator's verdict and misconceptions too), and what
 * is wrong with it. A note is only of a kind its own craft has.
 */
function readNotesReply(writer: NoteWriter, r: Record<string, unknown>, doc: StoryboardDoc, scope: ReturnType<typeof chapterScope>): { review: ReviewContent; errors: string[] } {
  const errors: string[] = [], known = new Set(doc.scenes.map(s => s.id)), order = new Map(doc.scenes.map((s, i) => [s.id, i]));
  const mine = scope && new Set(scope.scenes);
  const kinds: readonly ReviewNoteKind[] = NOTE_KINDS[writer];
  const review: ReviewContent = { summary: text(r.summary), proposals: [] };
  if (!review.summary) errors.push('"summary" is missing.');
  if (writer === 'educator') {
    const verdict = (['ready', 'revise', 'rethink'] as const).find(x => x === r.verdict);
    if (verdict) review.verdict = verdict; else errors.push('"verdict" is ready, revise or rethink.');
  }
  review.checks = (Array.isArray(r.checks) ? r.checks as Record<string, unknown>[] : [])
    .map(c => ({ check: text(c?.check), ok: c?.ok === true, note: text(c?.note) })).filter(c => c.check);
  if (!review.checks.length) errors.push('"checks" judges each area of the craft: {check, ok, note}.');
  // Misconceptions are judged over the whole video: a chapter's educator leaves them out.
  if (writer === 'educator' && !scope) {
    const count = doc.brief?.misconceptions?.length ?? 0, seen = new Set<number>();
    review.misconceptions = (Array.isArray(r.misconceptions) ? r.misconceptions as Record<string, unknown>[] : []).flatMap(m => {
      const k = Number(m?.misconception);
      if (!Number.isInteger(k) || k < 0 || k >= count || seen.has(k)) return [];
      seen.add(k);
      return [{ misconception: k, addressed: m?.addressed === true, scenes: lines(m?.scenes).filter(id => known.has(id)), note: text(m?.note) }];
    }).sort((a, b) => a.misconception - b.misconception);
    if (seen.size < count) errors.push(`"misconceptions" reports each of the brief's ${count} misconceptions by its index (0 to ${count - 1}).`);
  }
  review.notes = [];
  (Array.isArray(r.notes) ? r.notes as Record<string, unknown>[] : []).forEach((n, k) => {
    const where = `Note ${k + 1}`, kind = kinds.find(x => x === n?.kind), problem = text(n?.problem), fix = text(n?.fix);
    const scenes = lines(n?.scenes), unknown = scenes.filter(id => !known.has(id));
    if (!kind) { errors.push(`${where}: "kind" is one of ${kinds.join(', ')}.`); return; }
    if (!problem || !fix) { errors.push(`${where} needs its "problem" and its "fix".`); return; }
    if (unknown.length) { errors.push(`${where} is about ${unknown.map(id => `"${id}"`).join(', ')}, which ${unknown.length === 1 ? 'is not a scene' : 'are not scenes'} of the plan.`); return; }
    const outside = mine ? scenes.filter(id => !mine.has(id)) : [];
    if (mine && (!scenes.length || outside.length)) { errors.push(`${where} is about ${scenes.length ? outside.map(id => `"${id}"`).join(', ') : 'the whole plan'}: this review is of chapter "${scope!.title}" alone, so a note lists the scenes of it that it is about.`); return; }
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
export function readSpecialistReply(kind: SpecialistKind, raw: unknown, doc: StoryboardDoc, chapter?: string): { review: ReviewContent; errors: string[] } {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>, errors: string[] = [];
  const scope = chapter ? chapterScope(doc, chapter) : null;
  if (writesNotes(kind)) return readNotesReply(kind, r, doc, scope);
  // A chapter's connections rate and fix only the joins into, inside and out of it.
  const ours = scope && new Set(scope.joins.map(([a, b]) => `${a}>${b}`)), inScope = (from: string, to: string) => !ours || ours.has(`${from}>${to}`);
  const order = new Map(doc.scenes.map((s, i) => [s.id, i]));
  const first = doc.scenes[0].id, last = doc.scenes[doc.scenes.length - 1].id;
  // The opening and the closing each rewrite the one scene they own; the connections fix the joins between.
  const own = kind === 'opening' ? first : kind === 'closing' ? last : undefined;
  const review: ReviewContent = { summary: text(r.summary), proposals: [] };
  if (!review.summary) errors.push('"summary" is missing.');
  if (own) {
    const rating = (['strong', 'adequate', 'weak'] as const).find(x => x === r.rating);
    if (rating) review.rating = rating; else errors.push('"rating" is strong, adequate or weak.');
    review.checks = (Array.isArray(r.checks) ? r.checks as Record<string, unknown>[] : [])
      .map(c => ({ check: text(c?.check), ok: c?.ok === true, note: text(c?.note) })).filter(c => c.check);
  } else {
    review.joins = (Array.isArray(r.joins) ? r.joins as Record<string, unknown>[] : []).flatMap(j => {
      const from = text(j?.from), to = text(j?.to), rating = (['smooth', 'weak', 'broken'] as const).find(x => x === j?.rating);
      return order.has(from) && order.get(to) === order.get(from)! + 1 && inScope(from, to) && rating ? [{ from, to, rating, note: text(j?.note) }] : [];
    });
    if (doc.scenes.length > 1 && !review.joins.length) errors.push(`"joins" rates ${scope ? 'each join into, inside and out of the chapter' : 'every pair of neighbouring scenes'}: {from, to, rating, note}.`);
  }
  const given = Array.isArray(r.proposals) ? r.proposals as Record<string, unknown>[] : [];
  const edited = new Set<string>();
  // Bridges are all kept together, so they share the room the length leaves; two openings or closings are alternatives.
  const ceiling = lengthCeiling(doc);
  let added = 0;
  // At most two alternative openings or closings: any more are left out rather than sent back.
  given.slice(0, own ? 2 : undefined).forEach((p, k) => {
    const where = `Proposal ${k + 1}`, problem = text(p?.problem);
    const edits = (p?.edits && typeof p.edits === 'object' && !Array.isArray(p.edits) ? p.edits : {}) as Record<string, unknown>;
    const ids = Object.keys(edits);
    if (!problem) { errors.push(`${where} needs its "problem".`); return; }
    if (!ids.length) { errors.push(`${where} has no "edits".`); return; }
    const unknown = ids.filter(id => !order.has(id));
    if (unknown.length) { errors.push(`${where} edits ${unknown.map(id => `"${id}"`).join(', ')}, which ${unknown.length === 1 ? 'is not a scene' : 'are not scenes'} of the plan.`); return; }
    let join: [string, string] | undefined;
    if (own) {
      if (ids.some(id => id !== own)) { errors.push(`${where} edits more than the ${kind === 'opening' ? 'first' : 'last'} scene "${own}".`); return; }
    } else {
      const pair = lines(p?.join);
      if (pair.length !== 2 || !order.has(pair[0]) || order.get(pair[1]) !== order.get(pair[0])! + 1) { errors.push(`${where}: "join" is two neighbouring scene ids, in order.`); return; }
      if (pair[0] === first) { errors.push(`${where} is about the first join, which belongs to the opening specialist.`); return; }
      if (pair[1] === last) { errors.push(`${where} is about the last join, which belongs to the closing specialist.`); return; }
      if (!inScope(pair[0], pair[1])) { errors.push(`${where} is about ${pair[0]} → ${pair[1]}, outside chapter "${scope!.title}": fix only the joins into, inside and out of it.`); return; }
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
    const longer = applied.doc.duration - doc.duration;
    if (longer > 0.05 && doc.duration + added + longer > ceiling + 0.05) {
      errors.push(`${where} makes the plan ${round(longer)} s longer, and the brief asks for ${clock(doc.brief!.minutes * 60)} (the plan runs ${clock(doc.duration)}${added ? `, ${round(added)} s more with your earlier proposals` : ''}): say it in no more time than the words it replaces, cutting a sentence for each one you add.`);
      return;
    }
    if (!own) { added += Math.max(0, longer); ids.forEach(id => edited.add(id)); }
    review.proposals.push({
      id: `p${k + 1}`, scenes, ...(join && { join }), ...(text(p.approach) && { approach: text(p.approach) }),
      problem, evidence: lines(p.evidence), why: text(p.why), edits: out,
      before: Object.fromEntries(scenes.map(id => [id, doc.scenes[order.get(id)!]])),
    });
  });
  return { review, errors };
}
