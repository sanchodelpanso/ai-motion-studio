// A scene, a chapter or the whole video reviewed and improved by two agents in turn (ChatLoop, src/chat/types.ts), in a
// chat of its own: the reviewer looks at each scene's important frames and comments on areas of them, as the creator
// does in the player, against the creator's aim and pictures when they gave them; the fixer carries the comments out
// and answers each; the reviewer checks the fixes against its comments, accepting each or opening it again for one
// more round, at most LOOP_ROUNDS; after the last, it checks once more and what is still open waits for the creator.
// A whole video goes chapter by chapter, each a turn of its own (one turn could not hold every frame), after a first
// look at the whole of it against the aim; what holds across every scene is one comment, fixed first, once.
// A loop on one version (ChatLoop.take) looks at that take and changes it alone, while the takes that play stay as they are.
// Each answer is a turn of the chat (turn.ts), so the chat shows the whole exchange and every change can be taken back
// from it. A process of its own, started by POST /api/chat/<board>/review-loop, so it carries on through the API's
// restarts; stopping the chat's answer stops it.
import { appendFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { SPECIALIST_LABEL, SPECIALISTS, specialistOf, specialistTag, type ChatImage, type ChatLoop, type LoopAgent, type Specialist } from '../../src/chat/types.ts';
import { cameraCuts } from '../../src/mg/camcuts.ts';
import { solveTiming } from '../../src/mg/time.ts';
import { timedNarration } from '../../src/storyboard/animatic-review.ts';
import { beatsOf, durationOf, frameOf, isPause, NOTE_REVIEWER, type EditNote, type StoryScene, type StoryboardDoc } from '../../src/storyboard/types.ts';
import type { MotionDoc } from '../../src/mg/types.ts';
import { changingMoments, settledMoments } from '../motion/frames.ts';
import { componentsOf, readMotion, spanOf, takeVoice, voiceWords } from '../motion/store.ts';
import { clockOf, craftFound, watchOf, watchText, type CraftFrame, type SceneWatch, type Sig } from '../motion/watch.ts';
import { readRules, scanParts, scanText } from '../motion/rules.ts';
import { composeLines } from '../motion/compose.ts';
import type { CoveredWord } from '../../src/mg/crossings.ts';
import type { FrameOwn } from '../../src/mg/render3d-page.ts';
import { API_PORT } from '../api-process.ts';
import { ROOT } from '../paths.ts';
import { readStoryboard } from '../storyboard-store.ts';
import { imagesDir, newId, readChat, updateChat } from './store.ts';
import { engineFor, runTurn, type TurnOptions } from './turn.ts';

const r1 = (t: number) => Math.round(t * 10) / 10;
const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
/** The most moments the reviewer is pointed at in one scene, and the most halfway through a change. */
const MOMENTS = 6, CHANGES = 4;
/** The most comments the fixer is given in one answer: whole scenes while they fit (nextBatch). */
const FIX_BATCH = 8;
/** The most comments of one scene in one answer: a scene with more is fixed in answers one after another. */
const SCENE_MOST = 12;
/** How many more answers the fixer gets to clear the faults the gate finds its batch made, before they go to the reviewers. */
const GATE_TRIES = 2;

/** The reviewer's comments of this loop: on its scenes, written since it started. */
export function loopNotes(doc: StoryboardDoc, loop: Pick<ChatLoop, 'scenes' | 'started'>): EditNote[] {
  const mine = doc.scenes.filter(s => loop.scenes.includes(s.id));
  return (doc.sequence?.notes ?? []).filter(n => n.by === NOTE_REVIEWER && n.at >= loop.started && mine.some(s => n.start >= s.start - 0.01 && n.start < s.end))
    .sort((a, b) => a.start - b.start || a.n - b.n);
}

/** What the loop does after the reviewer's answer: stop when nothing is open, or out of rounds; else the fixer goes. */
export function afterReview(open: number, round: number, max: number): 'accepted' | 'rounds' | 'fix' {
  return !open ? 'accepted' : round > max ? 'rounds' : 'fix';
}

/** The scene a note is on: the one its start is in. */
const sceneOf = (doc: StoryboardDoc, n: EditNote) => doc.scenes.find(s => n.start >= s.start - 0.01 && n.start < s.end);

/**
 * The take a scene is reviewed in: the loop's own (`take`) where it plays the scene, else the one that plays it in the
 * video; and where the scene starts on its clock (inside a shot: past its start).
 */
function takeOf(doc: StoryboardDoc, motion: MotionDoc | null, scene: StoryScene, take?: string) {
  const own = take ? motion?.sequences[take] : undefined;
  const key = own && (own.span ?? [own.scene]).includes(scene.id) ? take : motion?.play?.[scene.id], seq = key ? motion!.sequences[key] : undefined;
  if (!key || !seq) return null;
  const off = (seq.span?.length ?? 0) > 1 ? spanOf(doc, seq).find(x => x.scene.id === scene.id)?.at ?? 0 : 0;
  return { key, seq, off };
}

/**
 * The moments of a scene worth a frame, in seconds into it: just after each of its take's moments settles (a scene
 * inside a shot, those in its stretch of the shot), else after each beat, else three through it.
 */
export function momentsOf(doc: StoryboardDoc, motion: MotionDoc | null, scene: StoryScene, version?: string): number[] {
  const d = durationOf(scene), take = takeOf(doc, motion, scene, version);
  let all: number[] = [];
  if (take) {
    try { all = settledMoments(doc, take.seq, 48).filter(t => t >= take.off && t < take.off + d).map(t => r1(t - take.off)); } catch { all = []; }
  } else all = beatsOf(scene).map(([at]) => r1(Math.min(d - 0.1, at + 0.6)));
  all = [...new Set(all)].filter(t => t >= 0 && t < d).sort((a, b) => a - b);
  if (!all.length) return [d * 0.2, d * 0.6, d * 0.95].map(r1);
  return all.length <= MOMENTS ? all : Array.from({ length: MOMENTS }, (_, k) => all[Math.round(k * (all.length - 1) / (MOMENTS - 1))]);
}

/**
 * The moments halfway through what changes in a scene (its take's entrances, exits, fades and grows, changingMoments),
 * in seconds into it: settled frames never show a label tearing as it fades or a part passing through another.
 */
export function changesOf(doc: StoryboardDoc, motion: MotionDoc | null, scene: StoryScene, version?: string): number[] {
  const d = durationOf(scene), take = takeOf(doc, motion, scene, version);
  if (!take) return [];
  let all: number[];
  try { all = changingMoments(doc, take.seq, 48).filter(t => t >= take.off && t < take.off + d).map(t => r1(t - take.off)); } catch { return []; }
  const settled = new Set(momentsOf(doc, motion, scene, version));
  all = [...new Set(all)].filter(t => t > 0 && t < d && !settled.has(t)).sort((a, b) => a - b);
  return all.length <= CHANGES ? all : Array.from({ length: CHANGES }, (_, k) => all[Math.round(k * (all.length - 1) / (CHANGES - 1))]);
}
/** The most frames of one scene's watch strip. */
const STRIP = 24;
/**
 * A scene's watch strip, in seconds into it: a frame every second and a half or so, from its first moment to its last,
 * at least six and at most STRIP (2026-11-18: an outside review of the RAM video's chapter 4 watched so and found about
 * 25 faults the loop had passed; the loop's reviewers had three frames a scene, at a fifth, three fifths and the end,
 * because that video's clips are keys across the whole take and its settled moments found none).
 */
export function stripOf(scene: StoryScene): number[] {
  const d = durationOf(scene), n = Math.max(6, Math.min(STRIP, Math.round(d / 1.6) + 1));
  return Array.from({ length: n }, (_, k) => r1(Math.min(d - 0.1, 0.1 + (d - 0.2) * k / (n - 1))));
}
/** What the voice says around a moment of a scene (seconds into it), as a viewer hears it there; "(silence)" between sentences. */
export function saidAt(doc: StoryboardDoc, scene: StoryScene, t: number): string {
  let words: { text: string; start: number; end: number }[] = [];
  try { words = voiceWords(doc, scene.id).flatMap(p => p.words); } catch { return ''; }
  const near = words.filter(w => w.end >= t - 0.9 && w.start <= t + 0.9);
  if (!near.length) return '(silence)';
  const on = near.find(w => w.start <= t && w.end >= t);
  return `${near[0] !== words[0] ? '…' : ''}${near.map(w => (w === on ? `[${w.text}]` : w.text)).join(' ')}${near.at(-1) !== words.at(-1) ? '…' : ''}`;
}

/**
 * The moment a scene's plan from straight above is drawn at (look_at plan: true), on a 3D take: its last settled
 * moment, where everything stands in place, or `at`. A 2D take has none.
 */
export function planAt(doc: StoryboardDoc, motion: MotionDoc | null, scene: StoryScene, version?: string, at?: number): number | undefined {
  if (takeOf(doc, motion, scene, version)?.seq.dim !== '3d') return undefined;
  return at ?? momentsOf(doc, motion, scene, version).at(-1);
}
/** Every moment a scene's frames are drawn at up front: its settled moments and those halfway through a change. */
const allMoments = (doc: StoryboardDoc, motion: MotionDoc | null, s: StoryScene, version?: string) => [...momentsOf(doc, motion, s, version), ...changesOf(doc, motion, s, version)];

/**
 * What a reviewer looks for in every frame besides the plan and the aim (2026-11-15: a review passed cards standing
 * half off the road's edge, a strip lying over the processor, a label tearing as it faded, and tags one step off their
 * objects, all in frames it had; then parts crowding their clock cards on steps too narrow for both, which the
 * camera's frames hid: the plan from above measures it).
 */
const STAGING_LOOK = `In every frame, also look for these, which are easy to pass over: a thing standing half off an edge, floating above what it stands on, or sunk into it; two things passing through each other, or one covering what is being named; text that is broken, torn, clipped or unreadable, in the frames halfway through a fade or a move as much as in the settled ones; each label or tag beside the thing it names (say which tag stands by which thing: a tag one place off is wrong); a thing cut off by the frame's edge while it matters; an outline or a box round something that runs through it (its edge crossing the words or cells it goes round), a leader or arrow running through a word. Judge what you see in the frame, never what a plan or a fixer says is there.
Each frame of a 3D scene also comes with its words measured ("Its words, measured"): a line running through a word, two words printed over each other, a word cut by the frame's edge. A frame 960 px wide hides these (a thin light line through a light word reads as part of the letter): each one measured is a comment at its moment and place unless it is meant (a long list running past the edge on purpose, a word leaving with its card as the camera moves on). For small type, thin lines and edges, look closer: look_at with area draws that part of the frame finer.
A 3D scene also comes with its plan from straight above (look_at plan: true draws one at any moment): each part's footprint named, red where two parts overlap, orange where a part runs past the edge of what it stands on, with the same measured in words. Seen through the camera, with depth of field, two things crowding one place read as one standing behind the other: trust the plan for whether things fit. Each overlap or overhang it measures is a comment unless it is meant (a part set into another); where a surface is too small for what stands on it, say so in one comment on it with how much larger it must be, from its line in the plan, rather than asking to nudge parts that cannot fit.`;
/** Motion's own: what changes between frames (2026-11-15, memory note 28: a camera cut passed as meant). */
const MOTION_LOOK = `Each scene also comes with its jumps (look_at jumps: true): every place where part of the frame changes within one frame while the frames either side hold still, measured at each point of the graph where something starts, ends or lands, with what the graph does there and a sheet of each as the frame before and the frame after. A viewer sees each as a pop; settled frames never show it. Each jump not meant (meant: a value snapping on the word that says it) is a comment at its moment and area: what appears, vanishes or snaps at once, and how it should come or go instead (travel and arrive, fade or grow over several frames, fill one by one).
Each scene also comes with its camera cuts measured from its graph (the camera in one place on one frame and another on the next): none is meant unless the take plays it through a transition ("plays as" in its line). A hard cut is a comment at its moment: how it should go (the camera travels on through, the old view pushing in and fading into the new: a zoom, or a dissolve) and for how long. A cut that plays as a transition is judged in its frames (the strip round it): the old view holding until it, no blank or halfway frame, the new one readable as it comes.`;
/** What a reviewer looks for in every frame besides the plan and the aim, when it is not split into specialists. */
const LOOK_FOR = `${STAGING_LOOK}\n${MOTION_LOOK}`;

// ── the reviewer's specialists (src/chat/types.ts SPECIALISTS): each its own frames, its own eyes, its own comments ──

/** The specialists a loop runs, in the order they look; left out, all four. */
export const specsOf = (loop: Pick<ChatLoop, 'specialists'>): Specialist[] => (loop.specialists?.length ? SPECIALISTS.filter(s => loop.specialists!.includes(s)) : [...SPECIALISTS]);
/** Whose a comment is to check: its tag's specialist; one without a tag (a loop from before them) staging's, or the first's. */
export const ownerOf = (n: EditNote, specs: Specialist[]): Specialist => { const s = specialistOf(n.text); return s && specs.includes(s) ? s : specs.includes('staging') ? 'staging' : specs[0]; };
/** What a specialist's first review waits on: the teacher's comments, until each is accepted or handed to the creator (no polish on a scene that does not explain). */
export const waitsOnTeacher = (spec: Specialist, specs: Specialist[], notes: EditNote[], reviewed: Specialist[]) =>
  spec !== 'teacher' && specs.includes('teacher') && (!reviewed.includes('teacher') || notes.some(n => ownerOf(n, specs) === 'teacher' && !settled(n)));

/** A specialist as the task speaks to it. */
const YOU: Record<Specialist, string> = { teacher: 'the Teacher', art: 'the Art director', staging: 'the Staging reviewer', motion: 'the Motion reviewer' };
const r2 = (t: number) => Math.round(t * 100) / 100;
/** Up to n of a list, spread evenly through it. */
const spread = <T>(xs: T[], n: number) => (xs.length <= n ? xs : Array.from({ length: n }, (_, k) => xs[Math.round(k * (xs.length - 1) / (n - 1))]));

/** The camera's cuts in a scene's stretch of its take (src/mg/camcuts.ts), seconds into the scene, each with how it plays. */
export function cutsIn(doc: StoryboardDoc, motion: MotionDoc | null, scene: StoryScene, version?: string): { at: number; play?: string }[] {
  const take = takeOf(doc, motion, scene, version);
  if (!take) return [];
  const { duration, wordAt } = takeVoice(doc, take.seq), d = durationOf(scene);
  return cameraCuts(take.seq, solveTiming(take.seq, { duration, wordAt })).filter(c => c.t >= take.off && c.t < take.off + d)
    .map(c => ({ at: r2(c.t - take.off), ...(c.play && c.play.kind !== 'cut' && c.play.length > 0 && { play: `${c.play.kind} over ${c.play.length} s` }) }));
}
const cutLine = (doc: StoryboardDoc, motion: MotionDoc | null, s: StoryScene, version?: string) => {
  const cuts = cutsIn(doc, motion, s, version);
  return `- @board:${doc.id}/${s.id}: camera cuts measured: ${cuts.length ? cuts.map(c => `at ${c.at} s, ${c.play ? `plays as ${c.play}` : 'HARD: one frame to the next'}`).join('; ') : 'none'}.`;
};
/** The frames round a cut a viewer sees it by: the last in the old place, the first after, and the transition playing out. */
const cutStrip = (doc: StoryboardDoc, motion: MotionDoc | null, s: StoryScene, version?: string) => {
  const d = durationOf(s);
  return cutsIn(doc, motion, s, version).slice(0, 2).flatMap(c => [c.at - 0.05, c.at + 0.04, c.at + 0.3, c.at + 0.6]).filter(t => t >= 0 && t < d).map(r2);
};

/** What a specialist's first review draws of one scene up front. */
export function wantedFor(spec: Specialist, doc: StoryboardDoc, motion: MotionDoc | null, s: StoryScene, version?: string): Wanted {
  // every specialist watches the scene through, a frame every second and a half with what is said there
  const strip = stripOf(s);
  if (spec === 'teacher') return { scene: s, times: strip, strip: true };
  if (spec === 'art') return { scene: s, times: strip.filter((_, k) => k % 2 === 0 || k === strip.length - 1), strip: true };
  if (spec === 'staging') return { scene: s, times: strip, plan: planAt(doc, motion, s, version), strip: true };
  // and halfway through its changes, and round each camera cut
  return { scene: s, times: [...strip, ...changesOf(doc, motion, s, version), ...cutStrip(doc, motion, s, version)], jumps: !!takeOf(doc, motion, s, version), strip: true };
}
/** The scenes either side of a part the art director holds it up to (outside the loop): one settled frame of each. */
function neighbours(doc: StoryboardDoc, motion: MotionDoc | null, g: LoopGroup, version?: string): Wanted[] {
  const i = doc.scenes.indexOf(g.scenes[0]), j = doc.scenes.indexOf(g.scenes.at(-1)!), mine = new Set(g.scenes.map(s => s.id));
  return [doc.scenes[i - 1], doc.scenes[j + 1]].filter((s): s is StoryScene => !!s && !mine.has(s.id)).map(s => ({ scene: s, times: momentsOf(doc, motion, s, version).slice(-1) }));
}

/** The teacher's silent read: the frames alone, as a viewer with the sound off; no words, no plan, no titles. */
export function silentTask(wanted: Wanted[], frames: number): string {
  return [`A silent read, before anything else: ${frames} frame picture${frames === 1 ? '' : 's'} with this message, in order, of ${wanted.length} scene${wanted.length === 1 ? '' : 's'} (${wanted.map((w, k) => `scene ${k + 1} at ${w.times.join(', ')} s into it`).join('; ')}). You hear nothing and know nothing of what they are for.`,
    `Watch as a viewer with the sound off, honestly, not generously: do not fill a gap with what you guess was meant. Write, scene by scene: what happens, step by step, with the frame picture each step shows in; what changes, and what the result is; what the scene as a whole tells you; and where you are lost or could read it two ways. Leave no comments and call no tools: this answer is your evidence for the review that follows.`].join('\n');
}

/** What a specialist reviews a part for, in its task: its own eyes, measures and evidence. */
/** What the watch measured (watch.ts) that a specialist judges, as a block of its task; and the composition measures' findings that are its own (compose.ts). */
function measuredPart(doc: StoryboardDoc, spec: Specialist, g: LoopGroup, measured?: Map<string, SceneWatch>): string[] {
  if (!measured?.size) return [];
  const out: string[] = [];
  if (spec === 'teacher' || spec === 'motion') {
    const parts: ('sync' | 'endings' | 'stills' | 'cuts')[] = spec === 'teacher' ? ['sync', 'cuts'] : ['sync', 'endings', 'stills', 'cuts'];
    out.push(`MEASURED WITH THE VOICE (from the take's graph, its frames' brightness and the voice's words; times are in the video; each one is a comment at its moment unless it is meant, and say why when you let one pass):`, watchText(doc, measured, g.scenes, parts));
  }
  // (the watch's own kinds are above: the composition adds who covers whom, the subject, names, arrows, each sentence's picture)
  const comp = g.scenes.flatMap(s => (measured.get(s.id)?.composition ?? []).filter(f => f.spec === spec && !['still', 'sync', 'ending', 'cutin'].includes(f.key.split('|')[0])).map(f => `- @board:${doc.id}/${s.id} ${f.level === 'hard' ? 'HARD' : 'soft'} ${f.key}${f.at.length ? ` at ${f.at.slice(0, 3).join(', ')} s into the scene` : ''}: ${f.line}`));
  if (comp.length) out.push(`THE COMPOSITION, MEASURED (no model, in drawn frames: who covers whom, things cut by the frame or under the status tag, the subject against what the voice is on, names and arrows against what they name and join, what each sentence shows; each one is a comment at its moment unless it is meant, and say why when you let one pass):`, ...comp.slice(0, 30));
  return out;
}

function eyesOf(spec: Specialist, doc: StoryboardDoc, motion: MotionDoc | null, loop: ChatLoop, g: LoopGroup, o: { silent?: string; frames: boolean; check?: boolean; measured?: Map<string, SceneWatch>; scan?: string[] }): string[] {
  if (spec === 'teacher') return [
    ...measuredPart(doc, spec, g, o.measured),
    ...(o.check ? [] : [o.silent ? `YOUR SILENT READ, before you heard a word (the evidence: where it missed what a scene is for, find what in the pictures caused it):\n${clip(o.silent, 4000)}` : `First, from the frames alone, before you read the narration below, write in your answer what they show step by step (the silent read), then review with the words.`]),
    `WHAT EACH SCENE IS FOR, and what is said over it:`,
    ...g.scenes.map(s => [`- @board:${doc.id}/${s.id} "${s.title}"${s.purpose ? `: ${s.purpose}` : ''}${s.establishes?.length ? `\n  Afterwards the viewer knows: ${s.establishes.join('; ')}` : ''}${s.assumes?.length ? `\n  It assumes: ${s.assumes.join('; ')}` : ''}`, `  The narration, at its seconds:\n${timedNarration(s).split('\n').map(l => `    ${l}`).join('\n')}`].join('\n')),
    `For each scene write its chain (the steps it must get across, from what it establishes), each step with the strip frame it shows in (#n) or MISSING, then leave a comment for each missing step, each moment the words and picture disagree, each number or claim someone who knows the field would correct.`,
    `Then read the chapter as one story (THE STORY in your guide): write in a few lines what the viewer is told, in order (when, who, how many, what happens because of what), and check it: dates and their years, a word or a "you" that changes meaning, a name said with nothing on screen for it, a metaphor the picture contradicts, a picture of the wrong kind of quantity, a consequence not shown, a board not recognisable, every line on screen as written. Each a comment (kind story or language).`];
  if (spec === 'art') return [
    ...(o.check ? [] : [`The frames with this message include one settled frame of the scene before and after (outside the loop, not yours to comment on): hold these scenes up to them for what should look the same.`]),
    `First write, in your answer, the colours that mark something in these frames and what each means there (a table: colour, meaning, where); a colour with two meanings, or a meaning drawn two ways, is a comment.`,
    ...(o.scan?.length ? [`THE PARTS IN THESE SCENES AGAINST THE VIDEO'S DESIGN RULES (their code, scanned): a colour typed as hex is a comment when it is a near copy of a role's colour or outside the palette (one that is the palette's own colour only needs its name); a box drawn by hand where the rules name a helper (a card, a label) is a comment when it shows as a card or label on screen. One comment for each kind of fault, naming every part that has it, to be fixed once at the source:`, ...o.scan.map(l => `- ${l}`)] : []),
    ...(aimOf(loop, o.frames).length ? [WHOLE_FIRST] : []), ...measuredPart(doc, spec, g, o.measured)];
  if (spec === 'staging') return [STAGING_LOOK, ...measuredPart(doc, spec, g, o.measured)];
  return [MOTION_LOOK, ...g.scenes.map(s => cutLine(doc, motion, s, loop.take)), ...measuredPart(doc, spec, g, o.measured)];
}

const said = (s: StoryScene) => clip(s.narration.map(p => (isPause(p) ? `[pause: ${p.pause}]` : p.say)).join(' '), 400);
/** A comment across every scene the loop reviews, not on one frame (review_note add without a scene). */
export const across = (n: EditNote) => n.end - n.start > 1.5;
const where = (doc: StoryboardDoc, n: EditNote) => { if (across(n)) return 'every scene the loop reviews'; const s = sceneOf(doc, n); return s ? `@board:${doc.id}/${s.id} at ${r1(n.start - s.start)} s into it` : `${clock(n.start)} in the video`; };
const stands = (n: EditNote) => (n.done ? `the fixer: done, "${clip(n.done.reply ?? 'marked done', 400)}"` : n.declined ? `the fixer left it as it was: "${clip(n.declined.reason, 400)}"` : 'the fixer did not answer it');
const lastReopen = (n: EditNote) => [...(n.replies ?? [])].reverse().find(r => r.verdict === 'reopened');
/** The reviewer accepted it as it stands now: after it was last marked done. */
export const accepted = (n: EditNote) => !!n.done && !!n.replies?.some(r => r.verdict === 'accepted' && r.at >= n.done!.at);
/**
 * The reviewer handed it to the creator (review_note creator): still open, but only the creator can settle it (a
 * re-voice, or against one of their decisions), so no fixer works on it again and no specialist waits on it (2026-11-15:
 * one re-voice comment kept the Art director, Staging and Motion from ever reviewing chapter 2).
 */
export const forCreator = (n: EditNote) => !n.done && [...(n.replies ?? [])].reverse().find(r => r.verdict)?.verdict === 'creator';
/** Nothing more for the loop to do on it: accepted, or waiting for the creator. */
export const settled = (n: EditNote) => accepted(n) || forCreator(n);
/** The picture the reviewer gave with a comment, by the id the fixer looks at it by (review_note keeps it as refs/review-<id>). */
const refOf = (n: EditNote) => (n.images ?? (n.image ? [n.image] : [])).map(p => /review-(img-[a-z0-9-]+)\.\w+$/.exec(p)?.[1]).find(Boolean);

/** The sections an outside review is written in (2026-11-18), and the comment kinds each gathers. */
const LENSES: { title: string; kinds: string[]; spec?: Specialist }[] = [
  { title: 'Story and narration', kinds: ['story'], spec: 'teacher' },
  { title: 'Narration and picture in sync', kinds: ['sync', 'content'] },
  { title: 'Continuity', kinds: ['continuity', 'cut'] },
  { title: 'Visual language', kinds: ['language', 'style', 'colour', 'light', 'material', 'redraw'], spec: 'art' },
  { title: 'Per-frame craft', kinds: ['layout', 'text', 'artifact'], spec: 'staging' },
  { title: 'Retention and motion', kinds: ['retention', 'motion'], spec: 'motion' },
];
/**
 * The loop's comments written up as a review, section by section (story, sync, continuity, visual language, craft,
 * retention), each a line with its scene and moment: how the creator reads an outside review, so the loop's reads the same.
 */
export function reviewDigest(doc: StoryboardDoc, notes: EditNote[]): string {
  const kindOf = (n: EditNote) => /^(?:\[[A-Z][a-z ]+\] )?\[([a-z]+)\]/.exec(n.text)?.[1];
  const lensOf = (n: EditNote) => { const k = kindOf(n); return LENSES.find(l => k && l.kinds.includes(k)) ?? LENSES.find(l => l.spec === specialistOf(n.text)) ?? LENSES[4]; };
  const line = (n: EditNote) => {
    const s = sceneOf(doc, n), body = n.text.split('\n')[0].replace(/^(\[[A-Z][a-z ]+\] )?(\[[a-z]+\] )?/, ''), first = /^.{20,}?[.!?](\s|$)/.exec(body)?.[0]?.trim() ?? body;
    return `- Comment ${n.n}${across(n) ? ', every scene' : s ? `, ${s.title} (${clockOf(n.start)})` : ''}: ${clip(first, 260)}${forCreator(n) ? ' (for you to decide)' : ''}`;
  };
  return LENSES.map(l => { const ns = notes.filter(n => lensOf(n) === l); return ns.length ? `${l.title}\n${ns.map(line).join('\n')}` : ''; }).filter(Boolean).join('\n\n');
}

/** What a loop reviews, in words. */
export function scopeLabel(doc: StoryboardDoc, loop: Pick<ChatLoop, 'scope' | 'chapter' | 'scenes'>): string {
  if (loop.scope === 'video') return 'the whole video';
  if (loop.scope === 'scene') { const s = doc.scenes.find(x => x.id === loop.scenes[0]); return `the scene @board:${doc.id}/${loop.scenes[0]}${s ? ` "${s.title}"` : ''}`; }
  const at = doc.chapters.findIndex(c => c.id === loop.chapter);
  return `chapter ${at + 1}, "${doc.chapters[at]?.name ?? loop.chapter}"`;
}

/** A part of the loop's work, each a turn: a chapter of a whole video, else all of it; `all`: its comments across every scene. */
export interface LoopGroup { all?: true; label: string; scenes: StoryScene[] }

/** The loop's parts: a whole video's chapters (the scenes of each it reviews), else its scenes as one. */
export function groupsOf(doc: StoryboardDoc, loop: Pick<ChatLoop, 'scope' | 'chapter' | 'scenes'>): LoopGroup[] {
  const mine = doc.scenes.filter(s => loop.scenes.includes(s.id));
  if (loop.scope !== 'video') return [{ label: scopeLabel(doc, loop), scenes: mine }];
  const chapters = doc.chapters.filter(c => mine.some(s => s.chapter === c.id));
  return chapters.map((c, k) => ({ label: `chapter ${doc.chapters.indexOf(c) + 1}${chapters.length > 1 ? ` (${k + 1} of the ${chapters.length} drawn)` : ''}, "${c.name}"`, scenes: mine.filter(s => s.chapter === c.id) }));
}
const allOf = (doc: StoryboardDoc, loop: ChatLoop): LoopGroup => ({ all: true, label: `${scopeLabel(doc, loop)}, across every scene`, scenes: doc.scenes.filter(s => loop.scenes.includes(s.id)) });
/** Whether a comment is that part's to fix and to check. */
const inGroup = (doc: StoryboardDoc, g: LoopGroup, n: EditNote) => (g.all ? across(n) : !across(n) && g.scenes.some(s => s.id === sceneOf(doc, n)?.id));

/** A whole video with an aim is looked at as a whole first, for what holds across it, before its chapters one by one. */
export const surveys = (loop: ChatLoop, groups: LoopGroup[]) => loop.scope === 'video' && groups.length > 1 && !!(loop.brief || loop.refs?.length);

/**
 * The whole frame judged beside the creator's pictures before any area of it: comments that each ask for one feature
 * end accepted while the frame stays unlike the picture (the finish, how a thing is built), so those come first, as
 * redraws.
 */
const WHOLE_FIRST = `First judge each frame whole, beside the creator's picture: would someone who knows the picture take it for the same artist's work? Where it would not, say why before any detail, in a comment of kind "redraw": the finish (outlines or none, how forms are shaded, edges, palette) on the look, without a scene; a thing built unlike the picture (its proportions, silhouette, the view it is seen from, the shapes of its parts) on that thing, with ref on where the picture shows it. A redraw asks for the thing to be drawn again from the picture, not adjusted: leave out small fixes to anything a redraw covers.`;

/** The creator's aim and pictures, in every task: what the frames are judged against, besides their own faults. */
function aimOf(loop: ChatLoop, shown = false): string[] {
  if (!loop.brief && !loop.refs?.length) return [];
  return [loop.brief ? `The creator's aim for this loop: "${clip(loop.brief, 2000)}"` : 'The creator gave pictures of how it should look.',
    ...(loop.refs?.length ? [`Their picture${loop.refs.length === 1 ? '' : 's'} of how it should look: ${loop.refs.map(r => `${r.id}${r.name ? ` (${r.name})` : ''}`).join(', ')}. ${shown ? `${loop.refs.length === 1 ? 'It comes' : 'They come'} with this message, before the frames: look at ${loop.refs.length === 1 ? 'it' : 'them'} first.` : `Look at ${loop.refs.length === 1 ? 'it' : 'each'} with attachment before anything else.`}`] : [])];
}

/**
 * The frames that come with a reviewer's task, drawn by the loop before it (each line names its pictures and what
 * look_at said of them), and what it is still to look at itself.
 */
const framesPart = (frames: string[]) => [`THE FRAMES WITH THIS MESSAGE (drawn as look_at draws them; judge these first):`, ...frames,
  `look_at only for what these do not show: through a stretch wherever things move, the cut into a scene (cut: true), a close-up of a detail (area: that part of the frame drawn finer), a part held up to the creator's picture. Your looks are counted (${LOOKS.review} in a review, ${LOOKS.check} in a check) and the same look is never drawn twice: decide from what you have seen rather than looking again.`];

/** Which take draws a scene in this loop, in words: the one that plays it, or the loop's own version. */
const drawnBy = (motion: MotionDoc | null, s: StoryScene, take: NonNullable<ReturnType<typeof takeOf>>) => `${motion?.play?.[s.id] === take.key ? 'played by' : 'drawn by the version'} ${take.key}`;

const sceneLine = (doc: StoryboardDoc, motion: MotionDoc | null, s: StoryScene, version?: string) => {
  const take = takeOf(doc, motion, s, version);
  return `- @board:${doc.id}/${s.id} "${s.title}" (${clock(s.start)}–${clock(s.end)}, ${r1(durationOf(s))} s)${take ? `, ${drawnBy(motion, s, take)}${take.off ? ` (one shot from ${take.seq.span![0]}, the scene ${take.off} s into it)` : ''}` : ''}. Watched through: ${stripOf(s).length} frames, #1 at its start to #${stripOf(s).length} at its end.${(ch => (ch.length ? ` Halfway through a change (an entrance, exit or fade): ${ch.join(', ')} s.` : ''))(changesOf(doc, motion, s, version))} It says: "${said(s)}"`;
};

/**
 * A loop on one version (ChatLoop.take), in every task: the reviewer looks at that take; the fixer changes it alone,
 * since what the board shares (its types, its turn of the look, the plan) draws the version that plays too.
 */
export function versionOf(loop: Pick<ChatLoop, 'take'>, agent: LoopAgent, motion?: MotionDoc | null): string[] {
  const key = loop.take;
  if (!key) return [];
  const seq = motion?.sequences[key], plays = !!seq && (seq.span ?? [seq.scene]).some(id => motion!.play?.[id] === key);
  const which = `the take ${key}${!motion ? '' : plays ? ', the version that plays' : ', a version beside the one that plays'}`;
  if (agent === 'reviewer') return [`This loop works on ${which}: look_at draws it here when key is left out. Judge it, not another take.`];
  return [`This loop works on ${which}, and changes it alone (the tools refuse the rest): ops on its key; its own copy of a part (edit_motion code with key "${key}": a board type is copied into it first, by itself); what holds across every scene in its own turn of the look (edit_motion scene_look with key "${key}", on top of the board's); one-off parts and its overlay with that key. Never the board's types, the board's turn of the look, a still's parts, the plan or narration, or which take plays: ${plays ? 'the other takes' : 'the version that plays'} draw${plays ? '' : 's'} with those.`];
}

/** A whole video's first look: the creator's pictures, then a few frames of each chapter, for what holds across it. */
/** A whole video's first look: a few scenes of each chapter, each at the middle one of its moments. */
export function surveyPicks(doc: StoryboardDoc, motion: MotionDoc | null, loop: ChatLoop, groups: LoopGroup[]): { group: LoopGroup; scene: StoryScene; at: number }[] {
  const each = Math.min(3, Math.max(1, Math.floor(9 / groups.length)));
  return groups.flatMap(g => Array.from(new Set(Array.from({ length: Math.min(each, g.scenes.length) }, (_, k) => g.scenes[Math.floor((k + 0.5) * g.scenes.length / Math.min(each, g.scenes.length))]))).map(s => {
    const m = momentsOf(doc, motion, s, loop.take);
    return { group: g, scene: s, at: m[Math.floor(m.length / 2)] };
  }));
}

/** `frames`: the frames drawn for it up front, which come with the task (framesPart). */
export function surveyTask(doc: StoryboardDoc, motion: MotionDoc | null, loop: ChatLoop, groups: LoopGroup[], frames?: string[]): string {
  const picks = surveyPicks(doc, motion, loop, groups).map(p => `- ${p.group.label}: @board:${doc.id}/${p.scene.id} "${p.scene.title}" at ${p.at} s into it`);
  return [`Review the whole video of @board:${doc.id} against the creator's aim: round 1 of at most ${loop.max}, its first look. ${groups.reduce((k, g) => k + g.scenes.length, 0)} drawn scenes in ${groups.length} chapters; the chapters come one by one after this, each a turn of its own.`,
    ...aimOf(loop, !!frames), ...versionOf(loop, 'reviewer', motion),
    ...(frames ? [`First the look of the whole of it. Look at the creator's pictures, then at these frames:`, ...picks, ...framesPart(frames)] : [`First the look of the whole of it. Look at the creator's pictures, then at these frames (look_at, one scene at a time):`, ...picks]), WHOLE_FIRST,
    `Leave a comment without a scene (review_note add with no scene, at or area) for each way the video falls short of the aim across all of it: light (where it comes from, how soft, how bright against how dark, reflections), materials (what each kind of surface is and how it takes light), colour (palette, saturation, how black the blacks are), finish (grain, depth of field, edges, vignette), detail. Each with ref: the creator's picture and the area of it that shows how it should look. Nothing scene by scene yet: that is the chapters' turns. Then say what you found.`].join('\n');
}

/** A review of the loop's scenes, or of one chapter of them, at their important moments. */
export function reviewTask(doc: StoryboardDoc, motion: MotionDoc | null, loop: ChatLoop, group = groupsOf(doc, loop)[0], at: { k: number; n: number; across: EditNote[] } = { k: 1, n: 1, across: [] }, frames?: string[], spec?: Specialist, silent?: string, measured?: Map<string, SceneWatch>, scan?: string[]): string {
  const aim = spec && spec !== 'art' ? [] : aimOf(loop, !!frames);
  // what the other specialists said already on these scenes: one fault, one comment (2026-11-18: the RAM test left 200
  // comments on 9 scenes, the "YOU" arrow three times, "+8 MORE" four)
  const others = spec ? loopNotes(doc, loop).filter(n => !across(n) && inGroup(doc, group, n) && specialistOf(n.text) !== spec) : [];
  return [`Review ${group.label} of @board:${doc.id}${at.n > 1 ? `, part ${at.k} of ${at.n} of ${scopeLabel(doc, loop)}` : ''}: ${loop.max ? `round 1 of at most ${loop.max}` : 'a review only: nothing is fixed after it, your comments go to the creator as they are, so make each one exact'}. Its scenes, in order:`, ...group.scenes.map(s => sceneLine(doc, motion, s, loop.take)),
    ...aim, ...versionOf(loop, 'reviewer', motion),
    ...(at.across.length ? [`Comments across every scene left already (don't repeat them; comment on what is particular to these scenes):`, ...at.across.map(n => `- Comment ${n.n}: "${clip(n.text.split('\n')[0], 300)}"`)] : []),
    ...(others.length ? [`Comments the other specialists left on these scenes already. Never leave one on the same fault again, even in your own words: the creator reads every comment. Comment where you see something they missed, or a fault of yours they only touched:`, ...others.map(n => `- Comment ${n.n}, ${sceneOf(doc, n)?.id ?? ''} at ${r1(n.start - (sceneOf(doc, n)?.start ?? 0))} s: "${clip(n.text.split('\n')[0].replace(/^(\[[A-Z][a-z ]+\] )?(\[[a-z]+\] )?/, ''), 170)}"`)] : []),
    ...(aim.length && !spec ? [WHOLE_FIRST] : []),
    ...(frames ? framesPart(frames) : [`Look at each scene at its important moments and halfway through its changes (look_at with those times, at most four at a time), through a stretch wherever things move, and at the cut into each scene (cut: true).`]),
    ...(spec ? [`You are ${YOU[spec]}: judge only what is yours (the guide above); the other specialists judge the rest.`, ...eyesOf(spec, doc, motion, loop, group, { silent, frames: !!frames, measured, scan })] : [LOOK_FOR]),
    `Leave a comment on each area of a frame that is wrong${spec ? ' in what you judge' : ''} (review_note add)${aim.length ? ', or that falls short of the aim: then with ref, the creator\'s picture and the area of it that shows how that area should look' : ''}.${at.n === 1 ? ' What holds across all of these scenes, say once, in a comment without a scene.' : ''} Then say, scene by scene, what you found.`].join('\n');
}

/** A check of the fixer's work: the reviewer's comments of one part it answered, with what it said. */
/** The moments a check looks at: each comment's on its scene (one across every scene: none of its own). */
/** With `motion`: also each of those scenes halfway through its changes, where the fixes are looked over for what they broke. */
export function checkMoments(doc: StoryboardDoc, notes: EditNote[], motion?: MotionDoc | null, version?: string, spec?: Specialist): Wanted[] {
  const by = new Map<string, Wanted>();
  for (const n of notes.filter(x => !settled(x) && !across(x))) {
    const s = sceneOf(doc, n); if (!s) continue;
    const w = by.get(s.id) ?? by.set(s.id, { scene: s, times: [], strip: true }).get(s.id)!, t = r1(n.start - s.start);
    w.times.push(t);
    // and the watch strip's frames from three seconds before it to three after: a fix judged in motion, beside what
    // comes before and after it, not on its one frame (2026-11-18: fixes accepted on their moment broke the scene round them)
    w.times.push(...stripOf(s).filter(x => Math.abs(x - t) <= 3 && Math.abs(x - t) > 0.2));
    // a close-up of the area it names, at its moment: what it asked about, drawn fine enough to judge (a 3D take's)
    const area = closeUpOf(n.text);
    if (area && motion && takeOf(doc, motion, s, version) && spec !== 'teacher' && spec !== 'motion') (w.zooms ??= []).push({ t, area, n: n.n });
  }
  // the plan from above at the last comment's moment, before the changes' moments join them
  if (motion) for (const w of by.values()) {
    // each specialist's measures again, where its fixes are looked over: staging's plan, motion's jumps, changes and cuts
    if (!spec || spec === 'staging') w.plan = planAt(doc, motion, w.scene, version, Math.max(...w.times));
    if (!spec || spec === 'motion') { w.jumps = !!takeOf(doc, motion, w.scene, version); w.times.push(...changesOf(doc, motion, w.scene, version)); }
    if (spec === 'motion') w.times.push(...cutStrip(doc, motion, w.scene, version));
  }
  return [...by.values()];
}

/** `frames`: the scenes as they are now at the comments' moments, drawn up front, which come with the task. */
export function checkTask(doc: StoryboardDoc, loop: ChatLoop, notes: EditNote[], group?: LoopGroup, frames?: string[], spec?: Specialist, motion?: MotionDoc | null, measured?: Map<string, SceneWatch>, scan?: string[], others: EditNote[] = []): string {
  const judged = notes.filter(n => !settled(n)), last = loop.round > loop.max;
  const bare = (n: EditNote) => clip(n.text.split('\n')[0].replace(/^(\[[A-Z][a-z ]+\] )?(\[[a-z]+\] )?/, ''), 170);
  return [`Check ${loop.round - 1} of ${loop.max}${group ? ` on ${group.label}` : ''}: the fixer has worked through your comments. Check ${judged.length === 1 ? 'it' : `each of the ${judged.length}`} against the scene as it is now (${frames ? 'the frames with this message, at its moment' : 'look_at at its moment'}${group?.all ? '; a comment across every scene, on several scenes, one of each chapter at least' : ''}), and judge ${judged.length === 1 ? 'it' : 'each'} with review_note (accept, reopen, or creator: still wrong, but only the creator can settle it, as a re-voice or a change against one of their decisions the fixer rightly left):`,
    ...judged.map(n => `- Comment ${n.n} on ${where(doc, n)}: "${clip(n.text, 700)}". ${stands(n)}.`),
    ...(!spec || spec === 'art' ? aimOf(loop, !!frames) : []), ...versionOf(loop, 'reviewer'), ...(frames?.length ? framesPart(frames) : []),
    ...((loop.brief || loop.refs?.length) && (!spec || spec === 'art') ? [`Accept a comment only when that area now looks like the creator's picture beside it, not because its words are met: for a part, look_at with part and ref (the picture's area) shows how much its silhouette overlaps the picture's. A thing still built unlike the picture is opened again as a redraw.`] : []),
    `Judge each comment first from its frames with this message: where it names an area, its close-up shows that area drawn finer, and its words are measured. look_at only where these leave it open.`,
    // (2026-11-18: in the C++ chapter's check five of the 17 new comments were the art director and staging filing the
    // same fault, the cut line, the tag against the panel, the leader across the blocks, each twice)
    ...(others.length ? [`Comments of the other specialists still open on these scenes, some left in this check (filed already: a fault one of them names is never commented again, even in your own words; where you see it, say so in your answer):`, ...others.map(n => `- Comment ${n.n}, ${sceneOf(doc, n)?.id ?? ''} at ${r1(n.start - (sceneOf(doc, n)?.start ?? 0))} s: "${bare(n)}"`)] : []),
    `Then look over every frame with this message (the comments' moments, and halfway through each scene's changes) for what the fixes broke or brought in, above all in what the fixer changed or made: each fault a new comment (review_note add). A fault you see is commented, not let pass as small or brief.`,
    ...(spec ? [`You are ${YOU[spec]}: check your own comments, and look over the fixes for what they broke in what you judge.`, ...eyesOf(spec, doc, motion ?? null, loop, group ?? { label: '', scenes: doc.scenes.filter(x => notes.some(n => sceneOf(doc, n)?.id === x.id)) }, { frames: !!frames, check: true, measured, scan })] : [LOOK_FOR]),
    last ? `This is the last check: a comment you open again, or leave new, stays open for the creator. Say for each what is still wrong.` : ''].filter(Boolean).join('\n');
}

/** The fixer's work: the reviewer's comments still open in one part, with what it said on those it opened again. */
export function fixTask(doc: StoryboardDoc, motion: MotionDoc | null, loop: ChatLoop, open: EditNote[], group = groupsOf(doc, loop)[0], rules = true): string {
  return [`Round ${loop.round} of at most ${loop.max}: carry out the reviewer's ${open.length} open comment${open.length === 1 ? '' : 's'} on ${group.label} of @board:${doc.id}:`,
    ...open.map(n => {
      const s = across(n) ? undefined : sceneOf(doc, n), take = s && takeOf(doc, motion, s, loop.take), again = lastReopen(n), ref = refOf(n);
      return `- Comment ${n.n} (id ${n.id}) on ${where(doc, n)}${take ? `, ${drawnBy(motion, s!, take)}${take.off ? ` (${r1(n.start - s!.start + take.off)} s on the shot's clock)` : ''}` : ''}: "${clip(n.text, 900)}"${ref ? `\n  How it should look: ${ref} (attachment)` : ''}${again ? `\n  Opened again by the reviewer: "${clip(again.text, 600)}"` : ''}`;
    }),
    ...aimOf(loop), ...versionOf(loop, 'fixer', motion),
    ...(group.all ? [`These hold across every scene the loop reviews (${group.scenes.length}): change them where every scene takes them from, once (${loop.take ? `${loop.take}'s own turn of the look and its own copies of the parts` : 'the look\'s turn, the board\'s types and shared parts'}), never scene by scene, and look at several scenes, one of each chapter at least, before and after.`] : []),
    ...(open.some(n => /^(\[[A-Z][a-z ]+\] )?\[redraw\]/.test(n.text)) ? [`A [redraw] comment is not done with the cheapest edit. The finish: change it in the look's turn, in the helpers every part fills and strokes with (own them, then edits), and write the turn's own /* FINISH */ and /* RECIPE */ blocks so every part written after follows them. A thing: draw it again, whole, from the picture: its parts as curved paths with shaded() (a character as a rig() with its poses), the code beginning with a // ref: line on the area of the picture it is drawn from; look_at with part (and ref) before and after, drawing its outer shapes through the outline points it gives, until its silhouette overlaps the picture's.`] : []),
    ...(motion && open.some(n => { const s = across(n) ? undefined : sceneOf(doc, n); return s && planAt(doc, motion, s, loop.take) !== undefined; }) ? [`Where a comment is about parts overlapping or not fitting what they stand on, look_at with plan: true before and after: the plan from above measures each overlap, how far a part runs past an edge, and how much larger a crowded surface must be. Make the room (a wider step, a larger surface, a smaller part) where parts cannot fit; moving one onto another's place only trades one overlap for another.`] : []),
    ...(motion && open.some(n => { const s = across(n) ? undefined : sceneOf(doc, n); return !!s && !!takeOf(doc, motion, s, loop.take); }) ? [`Where a comment is about something popping in, out or snapping (not smooth), look_at with jumps: true before and after: it measures every jump in the scene with what the graph does there; the comment is done when its jump is gone from the list, and no new one came in.`] : []),
    ...(open.some(n => specialistOf(n.text)) ? [`Each comment is from one of the reviewer's specialists, named at its start: [Teacher] (what the scene explains), [Art director] (colour, finish, the same thing drawn the same), [Staging] (what stands where, words, tags), [Motion] (between frames). Do the Teacher's first: where two disagree, what the scene explains wins; a colour another asks for keeps to the look's palette and its one-colour-one-meaning (the Art director's).`] : []),
    ...(open.some(n => /camera cut|\bcut\b/i.test(n.text) && specialistOf(n.text) === 'motion') ? [`Where a comment is about a camera cut (the camera in one place on one frame and another on the next), let the camera travel on through where the two places are near, or give the take its cuts: ops set "cuts" to [{kind: "zoom" | "dissolve", length: seconds, scale?}], one for each cut in the take in order (look_at with jumps: true lists them), a zoom pushing on into the old view as it fades into the new; then look_at the frames round it: the old view holds until it, the new comes readable.`] : []),
    ...(open.some(n => /^(\[[A-Z][a-z ]+\] )?\[(colour|style|language|layout|text|material|light)\]/.test(n.text) || specialistOf(n.text) === 'art') ? [rules
      ? `A comment about how something is drawn (a colour, a shape, a size, a layout) is fixed where every scene takes it from, by the video's design rules (above): the palette name, the look's helper, the rule. Never a value typed into one part. If the fix needs a colour, a shape or a rule the rules do not have, add it to look/rules.json first, then to the palette or helper, then use it. After the fix, sweep: api GET /api/storyboards/${doc.id}/motion/rules?types=<the parts you touched> lists every part still typing that colour or drawing that box by hand; bring every one in line in this turn, not only the one in the comment.`
      : `A comment about how something is drawn (a colour, a shape, a size, a layout) is fixed where every scene takes it from: the look's palette name, the look's helper, never a value typed into one part. (This video has no design rules file yet: don't write one, the creator picks its values.) After the fix, sweep: api GET /api/storyboards/${doc.id}/motion/rules?types=<the parts you touched> lists every part typing colours by hand and drawing boxes itself; bring each that types the same value, or draws the same kind of thing another way, in line in this turn, not only the one in the comment.`] : []),
    `After your answer the loop measures each scene you worked on as the reviewers do (frame craft and words on its watch strip, still stretches, endings, said and shown, the cut into it) against how it measured before your answer, and hands every fault your fixes made back to you. So look at the whole scene after a change, not only the comment's moment: a camera moved in can cut a line at the frame's edge, a part made smaller can leave its words too small, a thing moved can land on another.`,
    `Answer each with answer_note once its change is made and looked at: done, or declined with why.`].join('\n');
}

/**
 * The fixer's next batch from a part's open comments: whole scenes in story order, so one answer settles all the
 * specialists said about a scene together (2026-11-18: batched by specialist, all nine of the C++ chapter's batches
 * edited the same take, later ones re-framing and re-timing what earlier ones had set). The first scene's comments (at
 * most SCENE_MOST: how a thing is drawn first, then what the scene explains, then the rest), then the scenes after it
 * while they fit whole in FIX_BATCH.
 */
export function nextBatch(doc: StoryboardDoc, open: EditNote[], specs: Specialist[]): EditNote[] {
  const first = (n: EditNote) => { const s = ownerOf(n, specs); return s === 'art' ? 0 : s === 'teacher' ? 1 : s === 'staging' ? 2 : 3; };
  const byScene = new Map<string, EditNote[]>();
  for (const n of [...open].sort((a, b) => a.start - b.start || a.n - b.n)) { const k = across(n) ? '' : sceneOf(doc, n)?.id ?? ''; byScene.set(k, [...byScene.get(k) ?? [], n]); }
  const out: EditNote[] = [];
  for (const ns of byScene.values()) {
    const sorted = ns.sort((a, b) => first(a) - first(b) || a.start - b.start);
    // (a scene with more than SCENE_MOST in even answers, a few over rather than one answer for the last two or three)
    if (!out.length) { const parts = Math.max(1, Math.ceil((sorted.length - 3) / SCENE_MOST)); out.push(...sorted.slice(0, Math.ceil(sorted.length / parts))); continue; }
    if (out.length + sorted.length > FIX_BATCH) break;
    out.push(...sorted);
  }
  return out;
}

// ── the gate: what a batch of fixes made (2026-11-18) ──
// On the C++ chapter about ten of the 17 new faults the checks found were made by the fixes themselves: the camera moved
// in and cut the refused line at the frame's edge, devices scaled down until their screen words were too small to read,
// a moved note crowded the rack, a widened tag hung off the board. The fixer had looked at the moment it fixed; the
// checks came only after all nine batches. So after each batch its scenes are measured as the reviewers measure them,
// against the same measures taken before it, and whatever is new goes straight back to the fixer.

/**
 * A fault the gate measures in a scene. `key`: what it is about (its kind and the things it names, never where or when,
 * so the same fault keeps its key when a fix moves it a little); `line`: as the reviewers read it; `at`: the moments it
 * shows, seconds into the scene; a still stretch's span; whose lens it is.
 */
export interface Fault { key: string; scene: string; line: string; at: number[]; from?: number; to?: number; spec: Specialist }

/** A crossing's key (src/mg/crossings.ts): a line through or into a print's words by the two prints, else the line without where it is. */
export const crossKey = (c: string) => {
  const m = /^a line drawn by (\S+).*?(runs through|starts inside).*?\(?([^\s("]+?)'s words?\b/.exec(c);
  return m ? `${m[2] === 'runs through' ? 'line' : 'touch'}|${m[1]}|${m[3]}` : c.replace(/ at x -?\d+%, y -?\d+%.*$/, '');
};

/** The faults of a scene's watch with the voice (watch.ts): said and not shown, an ending without its hold, a question without its beat, still stretches, the cut into it undoing the scene before. */
export function watchFaults(w: SceneWatch, scene: StoryScene): Fault[] {
  const secs = (s: string) => [...s.matchAll(/(\d+):(\d{2}(?:\.\d)?)/g)].map(m => r1(Number(m[1]) * 60 + Number(m[2]) - scene.start));
  const out: Fault[] = [];
  const add = (key: string, line: string, extra: Partial<Fault> = {}) => out.push({ key, scene: scene.id, line, at: secs(line).slice(0, 1), spec: 'motion', ...extra });
  for (const l of w.sync) { const q = /^"([^"]+)"/.exec(l)?.[1]; if (q) add(`sync|${q}`, l); }
  for (const l of w.endings) {
    const q = /^The question "(.+?)"/.exec(l)?.[1];
    if (q) { if (/needs about a second/.test(l)) add(`question|${q}`, l); continue; }
    if (/lands after the voice has ended/.test(l)) add('ending|late', l);
    else if (/gets no hold to land/.test(l)) add('ending|nohold', l);
    else if (/no beat for the line to land/.test(l)) add('ending|nobeat', l);
  }
  for (const l of w.stills) { const [from, to] = secs(l); if (from !== undefined && to !== undefined) add('still', l, { from, to, at: [from] }); }
  for (const l of w.cuts) add('cut', l);
  return out;
}

/** The faults in `after` that were not in `before`: by key, in the same scene; a still stretch by its span (one overlapping a still stretch before by half its length is that one). */
export function newFaults(before: Fault[], after: Fault[]): Fault[] {
  return after.filter(f => (f.key === 'still'
    ? !before.some(b => b.key === 'still' && b.scene === f.scene && Math.min(b.to!, f.to!) - Math.max(b.from!, f.from!) >= 0.5 * (f.to! - f.from!))
    : !before.some(b => b.key === f.key && b.scene === f.scene)));
}

/** The composition measures of scenes (the compose route, tools/motion/compose.ts), by scene: each finding with its specialist, its moments in scene seconds. */
async function composedOf(board: string, doc: StoryboardDoc, motion: MotionDoc, scenes: StoryScene[], version?: string): Promise<Map<string, NonNullable<SceneWatch['composition']>>> {
  const byTake = new Map<string, string[]>(), out = new Map<string, NonNullable<SceneWatch['composition']>>();
  for (const s of scenes) { const t = takeOf(doc, motion, s, version); if (t && t.seq.dim === '3d') byTake.set(t.key, [...(byTake.get(t.key) ?? []), s.id]); }
  for (const [key, ids] of byTake) {
    const r = await fetch(`http://127.0.0.1:${API_PORT}/api/storyboards/${encodeURIComponent(board)}/motion/${encodeURIComponent(key)}/compose`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ scenes: ids, pictures: 'none', most: 80, still: 'graph' }) });
    if (!r.ok) continue;
    const j = await r.json() as { findings?: { spec: string; level: 'hard' | 'soft'; key: string; line: string; at: number[]; scene: string; allowed?: string }[] };
    for (const f of j.findings ?? []) if (!f.allowed) out.set(f.scene, [...(out.get(f.scene) ?? []), { spec: f.spec, level: f.level, key: f.key, line: f.line, at: f.at }]);
  }
  return out;
}

/** A take's frames as their brightness at moments of its clock (the frames route with sig): still stretches as a viewer sees them. */
const sigsFrom = (board: string) => async (key: string, times: number[]): Promise<Sig[]> => {
  const r = await fetch(`http://127.0.0.1:${API_PORT}/api/storyboards/${encodeURIComponent(board)}/motion/${encodeURIComponent(key)}/frames`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ times, width: 320, sig: true }) });
  const j = await r.json() as { frames?: { t: number; sig?: number[] }[] };
  return (j.frames ?? []).flatMap(f => (f.sig ? [{ t: f.t, sig: f.sig }] : []));
};

/**
 * The gate's measures of scenes as they are now (in the loop's `version` where it plays them): each scene's watch strip
 * drawn with its nodes and words (its frame craft; words crossed, run together or cut by the frame's edge), and its
 * watch with the voice, all keyed (Fault).
 */
export async function measureFaults(board: string, scenes: StoryScene[], version?: string): Promise<Fault[]> {
  const doc = await readStoryboard(board), motion = await readMotion(board).catch(() => null);
  if (!motion || !scenes.length) return [];
  const { defs } = await componentsOf(board, motion);
  const drawn = new Set(Object.entries(defs).filter(([, d]) => 'write' in (d.channels ?? {}) || 'draw' in (d.channels ?? {})).map(([k]) => k));
  const onBoard = !!(await readRules(board).catch(() => null))?.layout?.onBoard, out: Fault[] = [];
  for (const s of scenes) {
    const take = takeOf(doc, motion, s, version); if (!take || take.seq.dim !== '3d') continue;
    const pairs = take.seq.instances.filter(n => n.rel?.role === 'name' && n.rel.of).map(n => [n.id, n.rel!.of!]);
    const draw = async (times: number[]) => {
      const got: (CraftFrame & { crossings?: string[]; covered?: CoveredWord[]; own?: FrameOwn })[] = [];
      for (let k = 0; k < times.length; k += 12) {
        const r = await fetch(`http://127.0.0.1:${API_PORT}/api/storyboards/${encodeURIComponent(board)}/motion/${encodeURIComponent(take.key)}/frames`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ times: times.slice(k, k + 12).map(t => Math.round((t + take.off) * 100) / 100), width: 960, rects: true, crossings: true, words: true, own: { foot: true, ...(pairs.length && { pairs }) } }) });
        if (!r.ok) throw new Error(`${take.key}'s frames did not draw (${r.status})`);
        const j = await r.json() as { frames?: (CraftFrame & { crossings?: string[]; error?: string; covered?: CoveredWord[]; own?: FrameOwn })[] };
        got.push(...(j.frames ?? []).filter(f => !f.error).map(f => ({ t: r1(f.t - take.off), nodes: f.nodes, words: f.words, crossings: f.crossings, covered: f.covered, own: f.own })));
      }
      return got;
    };
    // the frame faults of some frames: their craft, and their words crossed, run together or cut by the frame's edge
    // (overlaps and words onto things by the owner map, not by rectangles: two pieces side by side are not over each other)
    const composedIn = async (frames: (CraftFrame & { covered?: CoveredWord[]; own?: FrameOwn })[]): Promise<Fault[]> => {
      const fs = await composeLines(doc, motion, take.key, frames.map(f => ({ t: r1(f.t + take.off), own: f.own, words: f.words, covered: f.covered }))).catch(() => []);
      return fs.filter(f => !take.seq.allow?.some(a => a.key === f.key) && f.level === 'hard').map(f => ({ key: `compose|${f.key}`, scene: s.id, line: f.line, at: f.at.map(t => r1(t - take.off)), spec: (SPECIALISTS as readonly string[]).includes(f.spec) ? f.spec as Specialist : 'staging' }));
    };
    const faultsIn = (frames: (CraftFrame & { crossings?: string[] })[]): Fault[] => {
      const words = new Map<string, Fault>();
      for (const f of frames) for (const c of f.crossings ?? []) { const key = `words|${crossKey(c)}`, e = words.get(key); if (e) e.at.push(f.t); else words.set(key, { key, scene: s.id, line: c, at: [f.t], spec: 'staging' }); }
      return [...craftFound(frames, frameOf(doc), drawn, onBoard, { skip: ['over', 'onto'] }).map(f => ({ key: `craft|${f.key}`, scene: s.id, line: f.line, at: f.at, spec: 'staging' as const })), ...words.values()];
    };
    const strip = await draw(stripOf(s));
    const found = [...faultsIn(strip), ...await composedIn(strip)];
    // a fault in one frame of the strip is a fault when it holds: there 0.3 s before it and after it too (2026-11-18:
    // split-flap tiles caught mid-flip in one frame read as words printed over each other; the fixer shortened the
    // flip from 1 s to 0.4 s to dodge the frame, and one was filed as a comment)
    const lone = [...new Set(found.filter(f => f.at.length === 1).map(f => f.at[0]))], d = durationOf(s);
    const near = lone.length ? await draw(lone.flatMap(t => [r1(t - 0.3), r1(t + 0.3)]).filter(x => x >= 0 && x <= d - 0.05)) : [];
    const keysAt = new Map(near.map(f => [f.t, new Set(faultsIn([f]).map(x => x.key))]));
    out.push(...found.filter(f => f.at.length > 1 || [r1(f.at[0] - 0.3), r1(f.at[0] + 0.3)].filter(x => keysAt.has(x)).every(x => keysAt.get(x)!.has(f.key))));
  }
  const ws = await watchOf(doc, motion, scenes, s => takeOf(doc, motion, s, version)?.key, sigsFrom(board));
  for (const s of scenes) { const w = ws.get(s.id); if (w) out.push(...watchFaults(w, s)); }
  return out;
}

/** The fixer's task when the gate finds faults its batch made (each loop answer starts afresh: the batch's comments and answers come with it). */
export function gateTask(doc: StoryboardDoc, batch: EditNote[], fresh: Fault[], again: boolean): string {
  const scenes = new Set(fresh.map(f => f.scene)).size;
  return [`The gate${again ? ', again' : ''}: measured after the fixer's last answer, ${scenes === 1 ? 'the scene it worked on has' : `the ${scenes} scenes it worked on have`} ${fresh.length === 1 ? 'a fault' : `${fresh.length} faults`} not there before that answer (the reviewers' own measures: each scene's watch strip drawn with its nodes and words, and its watch with the voice):`,
    ...fresh.map(f => `- @board:${doc.id}/${f.scene}${f.at.length ? ` at ${f.at.slice(0, 4).join(', ')} s` : ''}: ${clip(f.line, 420)}`),
    `The comments that answer carried out (keep what each asked for):`,
    ...batch.map(n => `- Comment ${n.n}: "${clip(n.text.split('\n')[0], 220)}"${n.done ? `: done, "${clip(n.done.reply ?? '', 220)}"` : n.declined ? `: left as it was, "${clip(n.declined.reason, 160)}"` : ''}`),
    `Fix each fault in this answer without undoing what the comments asked for: where a fix itself made the fault (the camera moved in and a line is cut by the frame's edge; a part made smaller and its words too small to read; a thing moved onto another's place), take another way to the same result. look_at each moment before and after. Where one is meant (a thing passing in front of another as it moves), leave it and say why in a line. Don't answer the comments again: they stand as answered. The gate measures again after this answer, and a fault still new goes to the reviewers as a comment.`].join('\n');
}

/** A fault the gate still finds after the fixer's tries, as its specialist's comment: what was measured, said as the reviewers read it. */
export function gateNoteText(f: Fault, specs: Specialist[]): string {
  const kind = f.spec !== 'motion' ? (/^craft\|tiny|^words\|/.test(f.key) ? 'text' : 'layout') : f.key === 'cut' ? 'continuity' : f.key.startsWith('sync') ? 'sync' : 'motion';
  return `${specs.includes(f.spec) ? `${specialistTag(f.spec)} ` : ''}[${kind}] Made by this round's fixes (measured after them; the scene did not have it before): ${f.line}${f.at.length && !/ At [\d., ]+ s\.$/.test(f.line) ? ` At ${f.at.slice(0, 4).join(', ')} s.` : ''}`;
}

// ---------------------------------------------------------------------------------------------------------------

class Stopped extends Error { constructor() { super('Stopped.'); this.name = 'AbortError'; } }

/** What look_at showed of a scene: its words (when it was drawn, where each node shows) and its pictures. */
export interface Shown { text: string; images: { data: string; mime: string }[] }
/** Draws a scene at moments into it as look_at does (the loop's version, when it has one, as look_at takes it). */
export type Looker = (a: { board: string; scene: string; times: number[]; plan?: boolean; jumps?: boolean; area?: Area }) => Promise<Shown>;
/** What a reviewer's task draws of one scene up front: its moments, the plan from above, its jumps, and close-ups. */
export interface Wanted { scene: StoryScene; times: number[]; plan?: number; jumps?: boolean; zooms?: { t: number; area: Area; n: number }[]; /** its frames numbered as a watch strip, each with what is said there */ strip?: boolean }
/** How far back a comment's fix counts as recent for the art director's close-ups: two days before the loop started. */
const RECENT = 48 * 3600e3;
/**
 * The art director's close-ups in its first review: where comments on the scene were fixed lately (in the two days
 * before the loop started), newest first, at their moments: what changed is judged drawn finer (2026-11-15: blue cells
 * left on a new red fill passed in 960 px frames, where they were 8 px across).
 */
export function withFixed(doc: StoryboardDoc, motion: MotionDoc | null, w: Wanted, loop: Pick<ChatLoop, 'started' | 'take'>): Wanted {
  if (!motion || !takeOf(doc, motion, w.scene, loop.take)) return w;
  const fixed = (doc.sequence?.notes ?? []).filter(n => n.done && n.done.at >= loop.started - RECENT && n.done.at <= loop.started && !across(n) && sceneOf(doc, n)?.id === w.scene.id)
    .sort((a, b) => b.done!.at - a.done!.at);
  const zooms = fixed.flatMap(n => { const area = closeUpOf(n.text); return area ? [{ t: r1(n.start - w.scene.start), area, n: n.n }] : []; }).slice(0, ZOOM_MOST);
  return zooms.length ? { ...w, zooms: [...(w.zooms ?? []), ...zooms] } : w;
}
/** An area of the frame in percent. */
export interface Area { x: number; y: number; w: number; h: number }
/** The area a comment names ("[Area: x 25–77%, y 37–50% …]"), widened a little and to at least a fifth of the frame: its close-up. */
export function closeUpOf(text: string): Area | undefined {
  const m = /\[Area: x (\d+(?:\.\d+)?)\s*[–-]\s*(\d+(?:\.\d+)?)%, y (\d+(?:\.\d+)?)\s*[–-]\s*(\d+(?:\.\d+)?)%/.exec(text); if (!m) return undefined;
  const [x0, x1, y0, y1] = m.slice(1, 5).map(Number), span = (a: number, b: number) => { const c = (a + b) / 2, h = Math.max(20, b - a + 8) / 2; const lo = Math.max(0, Math.min(100 - 2 * h, c - h)); return [Math.round(lo), Math.round(Math.min(100, 2 * h))]; };
  const [x, w] = span(x0, x1), [y, h] = span(y0, y1);
  return { x, y, w, h };
}
/** A reviewer's own looks in one turn, as look_at counts them (mcp/chat-server.ts LOOK_BUDGET). */
const LOOKS = { review: 24, check: 12 };
/** The most moments drawn of one scene up front: look_at's own most; the most close-ups of one scene. */
const LOOK_MOST = 40, ZOOM_MOST = 6;

/** look_at itself, from the chat's own tool server with that tool alone: the frames are drawn as the reviewer would draw them. */
export async function toolLooker(board: string, chat: string): Promise<{ look: Looker; close(): Promise<void> }> {
  const { Client } = await import('@modelcontextprotocol/client');
  const { StdioClientTransport } = await import('@modelcontextprotocol/client/stdio');
  const client = new Client({ name: 'cs-motion-review-loop', version: '0.1.0' });
  const transport = new StdioClientTransport({ command: process.execPath, args: ['--import', 'tsx', 'mcp/chat-server.ts'], cwd: ROOT, stderr: 'ignore', env: { ...process.env, CS_MOTION_CHAT: `${board}/${chat}/${newId()}`, CS_MOTION_TOOLS: 'look_at', CS_MOTION_LOOKER: '1' } as Record<string, string> });
  await client.connect(transport);
  return {
    async look(a) {
      const r = await client.callTool({ name: 'look_at', arguments: a }) as { content?: { type: string; text?: string; data?: string; mimeType?: string }[]; isError?: boolean };
      const content = r.content ?? [], text = content.filter(c => c.type === 'text').map(c => c.text ?? '').join('\n');
      if (r.isError) throw new Error(text || 'look_at failed');
      return { text, images: content.flatMap(c => (c.type === 'image' && c.data ? [{ data: c.data, mime: c.mimeType ?? 'image/jpeg' }] : [])) };
    },
    close: () => client.close().catch(() => undefined),
  };
}

/**
 * Frames for a reviewer's task, drawn up front: each scene at its moments, kept in the chat's images (so the chat keeps
 * what the reviewer saw), with a line for each naming its pictures and what look_at said of them.
 */
export async function drawFrames(board: string, chat: string, look: Looker, wanted: Wanted[], said?: (scene: StoryScene, t: number) => string): Promise<{ lines: string[]; frames: ChatImage[] }> {
  const dir = imagesDir(board, chat), lines: string[] = [], frames: ChatImage[] = [];
  await mkdir(dir, { recursive: true });
  for (const w of wanted) {
    const every = [...new Set(w.times)].filter(t => t >= 0).sort((a, b) => a - b).slice(0, LOOK_MOST);
    // a strip's frames numbered through the scene (#1 its first), each with its moment in the video and what is said there
    const number = new Map(every.map((t, i) => [t, i + 1]));
    // four at a time: look_at puts more into one contact sheet of small frames
    for (let k = 0; k < every.length; k += 4) {
      const times = every.slice(k, k + 4);
      let shown: Shown;
      try { shown = await look({ board, scene: w.scene.id, times }); } catch (e) {
        lines.push(`- @board:${board}/${w.scene.id} at ${times.join(', ')} s: not drawn up front (${clip((e as Error).message, 300)}): look_at it.`);
        continue;
      }
      const first = frames.length + 1;
      for (const img of shown.images) {
        const id = `img-${newId()}`, file = `${id}.${img.mime === 'image/png' ? 'png' : 'jpg'}`;
        await writeFile(path.join(dir, file), Buffer.from(img.data, 'base64'));
        frames.push({ id, file, mime: img.mime, name: `${w.scene.id} at ${times.join(', ')} s` });
      }
      const n = frames.length - first + 1, which = !n ? 'no picture' : n === 1 ? `frame picture ${first}` : `frame pictures ${first}–${frames.length}`;
      lines.push(`- ${which}: ${clip(shown.text.replace(/\nA change to it:[^\n]*/, ''), 5000)}`);
      if (w.strip && n === times.length) lines.push(...times.map((t, i) => `  frame picture ${first + i}: #${number.get(t)} of ${w.scene.id}, ${clockOf(w.scene.start + t)} in the video (${t} s into it)${said ? `; said: ${said(w.scene, t)}` : ''}`));
    }
    // a 3D scene's plan from straight above: whether its parts fit and keep clear of each other
    if (w.plan !== undefined) {
      try {
        const shown = await look({ board, scene: w.scene.id, times: [w.plan], plan: true });
        const first = frames.length + 1;
        for (const img of shown.images) {
          const id = `img-${newId()}`, file = `${id}.jpg`;
          await writeFile(path.join(dir, file), Buffer.from(img.data, 'base64'));
          frames.push({ id, file, mime: img.mime, name: `${w.scene.id} from above at ${w.plan} s` });
        }
        lines.push(`- ${frames.length >= first ? `frame picture ${first}, the plan from straight above` : 'the plan from straight above (no picture)'}: ${clip(shown.text, 2400)}`);
      } catch (e) { lines.push(`- @board:${board}/${w.scene.id}: its plan from above was not drawn (${clip((e as Error).message, 300)}): look_at it with plan: true.`); }
    }
    // where it jumps: part of the frame changing within one frame at a point of its graph
    if (w.jumps) {
      try {
        const shown = await look({ board, scene: w.scene.id, times: [], jumps: true });
        const first = frames.length + 1;
        for (const img of shown.images) {
          const id = `img-${newId()}`, file = `${id}.jpg`;
          await writeFile(path.join(dir, file), Buffer.from(img.data, 'base64'));
          frames.push({ id, file, mime: img.mime, name: `${w.scene.id}: its jumps` });
        }
        lines.push(`- ${frames.length >= first ? `frame picture ${first}, its jumps` : 'its jumps (no picture)'}: ${clip(shown.text, 3000)}`);
      } catch (e) { lines.push(`- @board:${board}/${w.scene.id}: its jumps were not measured (${clip((e as Error).message, 300)}): look_at it with jumps: true.`); }
    }
    // each comment's area as a close-up at its moment, drawn finer: small type and thin lines the whole frame hides
    for (const z of (w.zooms ?? []).slice(0, ZOOM_MOST)) {
      try {
        const shown = await look({ board, scene: w.scene.id, times: [z.t], area: z.area });
        const first = frames.length + 1;
        for (const img of shown.images) {
          const id = `img-${newId()}`, file = `${id}.jpg`;
          await writeFile(path.join(dir, file), Buffer.from(img.data, 'base64'));
          frames.push({ id, file, mime: img.mime, name: `${w.scene.id} close-up at ${z.t} s (comment ${z.n})` });
        }
        if (frames.length >= first) lines.push(`- frame picture ${first}, a close-up for comment ${z.n}: @board:${board}/${w.scene.id} at ${z.t} s, x ${z.area.x}–${z.area.x + z.area.w}%, y ${z.area.y}–${z.area.y + z.area.h}% of the frame, drawn finer.`);
      } catch (e) { lines.push(`- @board:${board}/${w.scene.id}: the close-up for comment ${z.n} was not drawn (${clip((e as Error).message, 200)}): look_at it with area.`); }
    }
  }
  return { lines, frames };
}

/**
 * `run` stands in for the engine in tests; `look` for look_at. The frames each reviewer task points at are drawn up
 * front and go with the task when the reviewer can take pictures with it (Claude, or a `look` given), so it judges
 * them at once instead of calling for each.
 */
export async function runLoop(board: string, chat: string, signal: AbortSignal, log: (line: string) => void, run?: TurnOptions['run'], look?: Looker): Promise<ChatLoop['status']> {
  const setLoop = (p: Partial<ChatLoop>) => updateChat(board, chat, c => ({ ...c, updated: Date.now(), loop: { ...c.loop!, ...p } }));
  const note = (text: string) => updateChat(board, chat, c => ({ ...c, updated: Date.now(), messages: [...c.messages, { id: newId(), role: 'note', at: Date.now(), text }] }));
  const started = await readChat(board, chat);
  const upFront = !!look || (!run && engineFor(started, 'reviewer').engine === 'claude');
  const server: { opened?: Awaited<ReturnType<typeof toolLooker>> } = {};
  const looker: Looker = async a => (look ?? (server.opened ??= await toolLooker(board, chat)).look)(a);
  /** The frames for one reviewer task, or none when they are not drawn up front (the reviewer calls look_at). */
  const framesFor = async (wanted: Wanted[]) => {
    if (!upFront || !wanted.length) return undefined;
    const doc = await readStoryboard(board);
    const got = await drawFrames(board, chat, looker, wanted, (scene, t) => saidAt(doc, scene, t));
    log(`drew ${got.frames.length} frame pictures of ${wanted.length} scene${wanted.length === 1 ? '' : 's'} for the reviewer`);
    return got;
  };
  /**
   * A part's scenes watched with the voice (watch.ts): what the teacher and motion are given besides the frames, once a
   * round for each part (nothing changes between the reviews of a round; the fixer works after them).
   */
  const watches = new Map<string, Map<string, SceneWatch>>();
  const sigsOf = async (key: string, times: number[]): Promise<Sig[]> => {
    const r = await fetch(`http://127.0.0.1:${API_PORT}/api/storyboards/${encodeURIComponent(board)}/motion/${encodeURIComponent(key)}/frames`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ times, width: 320, sig: true }) });
    const j = await r.json() as { frames?: { t: number; sig?: number[] }[] };
    return (j.frames ?? []).flatMap(f => (f.sig ? [{ t: f.t, sig: f.sig }] : []));
  };
  /** The parts the scenes' takes place, scanned against the video's design rules (tools/motion/rules.ts): the art director's. */
  const scanned = async (doc: StoryboardDoc, motion: MotionDoc | null, scenes: StoryScene[]) => {
    const rules = await readRules(board).catch(() => null);
    if (!rules || !motion) return undefined;
    const types = [...new Set(scenes.flatMap(s => takeOf(doc, motion, s, loop?.take)?.seq.instances.map(n => n.type) ?? []))];
    return scanText(await scanParts(board, motion, rules, types), 60);
  };
  const watched = async (round: number, doc: StoryboardDoc, motion: MotionDoc | null, scenes: StoryScene[]) => {
    if (!motion || !scenes.length) return undefined;
    const key = `${round}|${scenes.map(x => x.id).join(',')}`;
    if (!watches.has(key)) {
      try { watches.set(key, await watchOf(doc, motion, scenes, s => takeOf(doc, motion, s, loop?.take)?.key, sigsOf)); log(`watched ${scenes.length} scene${scenes.length === 1 ? '' : 's'} with the voice`); }
      catch (e) { log(`the watch failed: ${(e as Error).message}`); return undefined; }
      // and their composition (tools/motion/compose.ts), each finding its specialist's
      try {
        const comp = await composedOf(board, doc, motion, scenes, loop?.take), ws = watches.get(key)!;
        for (const [id, fs] of comp) { const w = ws.get(id) ?? { scene: id, sync: [], endings: [], stills: [], cuts: [] }; w.composition = fs; ws.set(id, w); }
        if (comp.size) log(`measured the composition of ${comp.size} scene${comp.size === 1 ? '' : 's'}`);
      } catch (e) { log(`the composition was not measured: ${(e as Error).message}`); }
    }
    return watches.get(key);
  };
  const faultsOf = (scenes: StoryScene[]) => measureFaults(board, scenes, loop?.take);
  /** The faults the gate still finds after the fixer's tries, each its specialist's comment at its first moment: the next check sees them, the creator after the last round. Their ids. */
  const fileFaults = async (faults: Fault[]): Promise<string[]> => {
    const doc = await readStoryboard(board), r2 = (v: number) => Math.round(v * 100) / 100;
    const add = faults.flatMap((f, i) => {
      const s = doc.scenes.find(x => x.id === f.scene); if (!s) return [];
      // (an ending's fault at the scene's last second)
      const t = Math.min(durationOf(s) - 0.05, Math.max(0, f.at[0] ?? (f.key.startsWith('ending') ? durationOf(s) - 1 : 0)));
      return [{ id: `${Date.now().toString(36)}${i.toString(36)}${Math.random().toString(36).slice(2, 5)}`, start: r2(s.start + t), end: r2(Math.min(s.end, s.start + t + 1)), text: gateNoteText(f, specs), at: Date.now(), by: NOTE_REVIEWER }];
    });
    if (!add.length) return [];
    const r = await fetch(`http://127.0.0.1:${API_PORT}/api/storyboards/${encodeURIComponent(board)}`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ notes: { add } }) });
    if (!r.ok) throw new Error(`the gate's comments were not saved (${r.status})`);
    return add.map(a => a.id);
  };
  /**
   * One answer of one agent: the loop's task for it, then its turn. The creator's pictures go with the first task, and
   * with every reviewer task whose frames go with it (each answer starts afresh, so it sees them again there).
   */
  const ask = async (agent: LoopAgent, text: string, frames?: ChatImage[], spec?: Specialist) => {
    if (signal.aborted) throw new Stopped();
    await updateChat(board, chat, c => {
      const refs = !c.messages.some(m => m.agent) || (agent === 'reviewer' && frames && (!spec || spec === 'art')) ? c.loop?.refs ?? [] : [];
      return { ...c, updated: Date.now(), messages: [...c.messages, { id: newId(), role: 'user', at: Date.now(), text, agent, ...(spec && { specialist: spec }), ...(refs.length && { images: refs }), ...(frames?.length && { frames }) }] };
    });
    const t = await runTurn({ scope: board, chat, turn: newId(), signal, log, ...(run && { run }) });
    if (t.phase === 'stopped' || signal.aborted) throw new Stopped();
    if (t.phase === 'failed') throw new Error(`The ${spec ? SPECIALIST_LABEL[spec] : agent}'s answer failed: ${t.error ?? 'no reason given'}`);
  };
  /** The text of the loop's last answer (the teacher's silent read). */
  const lastAnswer = async () => (await readChat(board, chat)).messages.filter(m => m.role === 'assistant').at(-1)?.text ?? '';
  const end = async (status: ChatLoop['status'], text: string, error?: string) => {
    await setLoop({ status, ended: Date.now(), ...(error && { error }) });
    // the loop's comments still open, written up as a review in its sections
    try {
      const doc = await readStoryboard(board), open = loopNotes(doc, (await readChat(board, chat)).loop!).filter(n => !accepted(n));
      if (open.length && status !== 'failed') await note(`The review, as an outside reviewer writes it up (the ${open.length} comment${open.length === 1 ? '' : 's'} still open):\n\n${reviewDigest(doc, open)}`);
    } catch { /* the review's write-up is a courtesy; the comments stand without it */ }
    await note(text);
    log(`review loop ${status}`);
    return status;
  };

  let loop = (await readChat(board, chat)).loop;
  if (!loop) throw new Error(`Chat ${chat} is not a review loop.`);
  loop = (await setLoop({ pid: process.pid, status: 'running' })).loop!;
  const specs = specsOf(loop);
  /** One specialist's first review of every part: its own frames, the teacher's silent read first, the art director's survey of a whole video. */
  const firstReview = async (spec: Specialist, round: number) => {
    const doc = await readStoryboard(board), motion = await readMotion(board).catch(() => null), groups = groupsOf(doc, loop!);
    if (spec === 'art' && surveys(loop!, groups)) {
      loop = (await setLoop({ on: `${SPECIALIST_LABEL[spec]} on ${scopeLabel(doc, loop!)}` })).loop!;
      const shown = await framesFor(surveyPicks(doc, motion, loop, groups).map(p => ({ scene: p.scene, times: [p.at] })));
      await ask('reviewer', surveyTask(doc, motion, loop, groups, shown?.lines), shown?.frames, spec);
    }
    for (const [k, g] of groups.entries()) {
      loop = (await setLoop({ on: `${SPECIALIST_LABEL[spec]} on ${g.label}` })).loop!;
      const now = await readStoryboard(board), wanted = g.scenes.map(s => { const w = wantedFor(spec, now, motion, s, loop!.take); return spec === 'art' ? withFixed(now, motion, w, loop!) : w; });
      const shown = await framesFor(spec === 'art' ? [...wanted, ...neighbours(now, motion, g, loop.take)] : wanted);
      let silent: string | undefined;
      if (spec === 'teacher' && shown?.frames.length) { await ask('reviewer', silentTask(wanted, shown.frames.length), shown.frames, spec); silent = await lastAnswer(); }
      const measured = await watched(round, now, motion, g.scenes);
      const scan = spec === 'art' ? await scanned(now, motion, g.scenes) : undefined;
      await ask('reviewer', reviewTask(now, motion, loop, g, { k: k + 1, n: groups.length, across: loopNotes(now, loop).filter(across) }, shown?.lines, spec, silent, measured, scan), shown?.frames, spec);
    }
    loop = (await setLoop({ reviewed: [...new Set([...(loop!.reviewed ?? []), spec])], reviewedIn: { ...(loop!.reviewedIn ?? {}), [spec]: round } })).loop!;
  };
  // a specialist's rounds are spent once its last check has run: max rounds of fixes from the round of its first review
  // (a loop from before the record: from round 1)
  const spent = (spec: Specialist, round: number) => round >= (loop!.reviewedIn?.[spec] ?? 1) + loop!.max;
  // never more rounds than every specialist reviewing in turn and taking all of its own
  const roundsMost = loop.max + specs.length * (loop.max + 1) + 1;
  try {
    for (let round = loop.round; ; round++) {
      loop = (await setLoop({ round, step: round === 1 ? 'review' : 'check' })).loop!;
      const doc = await readStoryboard(board), groups = groupsOf(doc, loop), parts = [allOf(doc, loop), ...groups];
      // each specialist checks its own comments, part by part (those across every scene first), with its own frames
      for (const spec of specs) {
        if (!(loop.reviewed ?? []).includes(spec)) continue;
        for (const g of parts) {
          const now = await readStoryboard(board), mine = loopNotes(now, loop).filter(n => ownerOf(n, specs) === spec && inGroup(now, g, n) && !settled(n) && !!(n.done || n.declined));
          // (only what the fixer answered since: a comment opened again after its specialist's rounds were spent waits for the creator, not another look)
          if (!mine.length) continue;
          loop = (await setLoop({ on: `${SPECIALIST_LABEL[spec]} on ${g.label}` })).loop!;
          const motion = await readMotion(board).catch(() => null), shown = await framesFor(checkMoments(now, mine, motion, loop!.take, spec));
          const scenesOf = now.scenes.filter(x => mine.some(n => sceneOf(now, n)?.id === x.id));
          const measured = await watched(round, now, motion, scenesOf);
          const scan = spec === 'art' ? await scanned(now, motion, scenesOf) : undefined;
          // the other specialists' comments still open there (reopened, left new in this check, or filed by the gate):
          // one fault, one comment
          const others = loopNotes(now, loop).filter(n => ownerOf(n, specs) !== spec && !across(n) && !n.done && !n.declined && !forCreator(n) && scenesOf.some(x => sceneOf(now, n)?.id === x.id));
          await ask('reviewer', checkTask(now, loop, mine, groups.length > 1 || g.all ? g : undefined, shown?.lines.length ? shown.lines : undefined, spec, motion, measured, scan, others), shown?.frames, spec);
        }
      }
      // then the first review of each specialist whose turn has come: the teacher first, the others once none of its comments is open
      for (const spec of specs) {
        if ((loop.reviewed ?? []).includes(spec)) continue;
        if (waitsOnTeacher(spec, specs, loopNotes(await readStoryboard(board), loop), loop.reviewed ?? []) && !spent('teacher', round)) continue;
        await firstReview(spec, round);
      }
      const after = await readStoryboard(board), notes = loopNotes(after, loop), open = notes.filter(n => !n.done && !forCreator(n)), theirs = notes.filter(forCreator);
      // each specialist's comments are fixed in its own rounds, counted from its first review: one that reviewed late
      // (after the teacher's comments were settled) still gets its fixes and their check (2026-11-15: a 1-round loop
      // ended right after the art director, staging and motion first looked, handing all 27 of their comments over)
      const fixable = open.filter(n => !spent(ownerOf(n, specs), round));
      const waiting = specs.filter(sp => !(loop!.reviewed ?? []).includes(sp)), next = !open.length ? 'accepted' : fixable.length ? 'fix' : 'rounds';
      const unjudged = notes.filter(n => n.done && !accepted(n));
      const yours = theirs.length ? ` Waiting for you: ${theirs.map(n => `comment ${n.n}`).join(', ')} (only you can settle ${theirs.length === 1 ? 'it' : 'them'}).` : '';
      if (next === 'accepted' && !waiting.length) return await end('accepted', (notes.length
        ? `Review loop done: nothing is open (${notes.length} comment${notes.length === 1 ? '' : 's'} from ${specs.map(sp => SPECIALIST_LABEL[sp]).join(', ')} in ${round - 1} round${round === 2 ? '' : 's'}${unjudged.length ? `; not judged by their specialist: ${unjudged.map(n => `comment ${n.n}`).join(', ')}, marked done by the fixer` : ', every fix accepted'}).`
        : 'Review loop done: no specialist found anything to change.') + yours);
      if ((next === 'rounds' && !waiting.length) || round > roundsMost) return await end('rounds', loop.max === 0
        ? `Review done (review only, nothing changed): ${open.length} comment${open.length === 1 ? '' : 's'} wait for you on the timeline, from ${specs.map(sp => SPECIALIST_LABEL[sp]).join(', ')}.${yours}`
        : `Review loop out of rounds after ${loop.max}: ${open.length} of the ${notes.length} comments stay open for you${open.length ? ` (${open.map(n => `comment ${n.n}`).join(', ')})` : ''}${waiting.length ? `; ${waiting.map(sp => SPECIALIST_LABEL[sp]).join(', ')} did not get to review (waiting on the Teacher's comments)` : ''}.${yours}`);
      // nothing this round's fixer may take, and specialists still to come: they review in the next round
      if (!fixable.length) continue;
      loop = (await setLoop({ step: 'fix' })).loop!;
      // what holds across every scene is fixed first, once, then each part's own, scene by scene (nextBatch: a scene's
      // comments from every specialist in one answer; 2026-11-18: reviewers that watch closely leave 35–70 on a
      // chapter, too many to fix well in one answer), each batch read again after the one before, which may have
      // settled some. After each batch, the gate: its scenes measured again as before it, each fault it made handed
      // back to the fixer (at most GATE_TRIES more answers), what is still new filed as a comment for the reviewers
      const rules = !!(await readRules(board).catch(() => null));
      for (const g of parts) {
        const tried = new Set<string>();
        for (let k = 0; ; k++) {
          const now = await readStoryboard(board), open: EditNote[] = loopNotes(now, loop).filter(n => !n.done && !n.declined && !forCreator(n) && inGroup(now, g, n) && !spent(ownerOf(n, specs), round) && !tried.has(n.id));
          if (!open.length) break;
          const batch = nextBatch(now, open, specs);
          batch.forEach(n => tried.add(n.id));
          // (a change across every scene is measured on a few: the first scene of each chapter, else of the loop)
          const scenes = g.all ? (groups.length > 1 ? groups.map(x => x.scenes[0]) : g.scenes).slice(0, 8) : now.scenes.filter(s => batch.some(n => sceneOf(now, n)?.id === s.id));
          const label = `${g.all ? g.label : scenes.map(s => `"${s.title}"`).join(', ')}${batch.length < open.length || k ? `, ${batch.length} of the ${open.length} comments left` : ''}`;
          loop = (await setLoop({ on: label })).loop!;
          const measure = (when: string) => faultsOf(scenes).catch(e => { log(`the gate could not measure ${when}: ${(e as Error).message}`); return null; });
          const before = await measure('before the batch');
          await ask('fixer', fixTask(now, await readMotion(board).catch(() => null), loop, batch, g, rules));
          if (!before) continue;
          let after = await measure('after the batch'), fresh = after ? newFaults(before, after) : [];
          for (let t = 0; fresh.length && t < GATE_TRIES; t++) {
            log(`the gate: ${fresh.length} new fault${fresh.length === 1 ? '' : 's'} after the batch (${fresh.map(f => f.key).join(', ')})`);
            loop = (await setLoop({ on: `${label}: the gate, ${fresh.length} fault${fresh.length === 1 ? '' : 's'} the fixes made` })).loop!;
            const cur = await readStoryboard(board), answered = batch.map(n => cur.sequence?.notes?.find(x => x.id === n.id) ?? n);
            await ask('fixer', gateTask(cur, answered, fresh, t > 0));
            after = await measure('after the gate'); fresh = after ? newFaults(before, after) : [];
          }
          if (fresh.length) { (await fileFaults(fresh)).forEach(id => tried.add(id)); log(`the gate: ${fresh.length} still new, filed as comments`); }
          else if (after) log('the gate: nothing new');
        }
      }
    }
  } catch (e) {
    if (e instanceof Stopped || signal.aborted) return end('stopped', 'Review loop stopped: what each agent did stays (take changes back above).');
    return end('failed', `Review loop failed: ${(e as Error).message}`, (e as Error).message);
  } finally {
    await server.opened?.close();
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [board, chat] = process.argv.slice(2);
  if (!board || !chat) { console.log('Usage: review-loop.ts <board> <chat>'); process.exit(1); }
  const { enableDetachedMonitor } = await import('../dev-monitor.ts');
  const { API_LOG } = await import('../api-process.ts');
  enableDetachedMonitor({ source: `Review loop · ${board}`, board });
  const controller = new AbortController();
  process.on('SIGTERM', () => controller.abort());
  process.on('SIGINT', () => controller.abort());
  const log = (line: string) => { console.log(line); appendFile(API_LOG, `${new Date().toLocaleTimeString()} [review loop ${board}/${chat}] ${line}\n`).catch(() => undefined); };
  const status = await runLoop(board, chat, controller.signal, log).catch(e => { log(`failed: ${(e as Error).message}`); return 'failed' as const; });
  process.exit(status === 'failed' ? 1 : 0);
}
