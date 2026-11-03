// A chapter drawn freestyle, for exploring ideas: the agent is told what the chapter must make the viewer understand
// and the look to draw in, and nothing else: no plan, no narration, no staging. Every visual idea, the scenes, their
// pacing and the transitions between them are its own, written as one continuous draw(c, s, d) over the chapter on a
// library look's own style (its showcase's, not a copy this storyboard has extended with its things), in one call (as a quick redraw is). With several takes, one call first proposes that many concepts so
// the takes differ. Drafts are kept beside the storyboard (tools/chapter-draft-job.ts) and change nothing on it.
import { ANIMATIC_SYSTEM, styleCard } from './animatic.ts';
import { objectsSection } from './canvas-objects.ts';
import { chapterEnd, chapterStart, sceneLookOf, type Look2D, type StoryboardDoc } from './types.ts';
import type { ShotEngine } from './api.ts';

export const MAX_DRAFT_BRIEF = 4000;
export const MAX_DRAFT_TAKES = 3;
export const DRAFT_LENGTH = { min: 10, max: 300 } as const;
/** The one scene a draft plays as. */
export const DRAFT_SCENE = 'chapter-draft';

/** A scene the agent chose, as its outline lists it: where it starts in the chapter. */
export interface DraftMark { at: number; title: string; idea?: string }

export interface DraftTake {
  id: string;
  /** The concept it was asked to draw, when there were several takes; else the one it chose, from its outline. */
  title: string;
  concept: string;
  marks: DraftMark[];
  code?: string;
  error?: string;
}

/** A look of the library at one version, as a draft is drawn in it. */
export interface DraftLook { library: string; version: string }

export interface ChapterDraft {
  id: string;
  chapter: string;
  /** The library look it is drawn in, and that look's style as it was then: what its takes play on. */
  look: DraftLook & { name: string };
  style: string;
  brief: string;
  lookNote?: string;
  /** Seconds. */
  length: number;
  takes: DraftTake[];
  at: number;
  engine: string;
  model: string;
  cost?: number;
}

export interface ChapterDraftRequest { chapter: string; look: DraftLook; brief: string; lookNote?: string; length: number; takes: number; engine: ShotEngine; model: string; effort?: string }
export interface ChapterDraftJob { id: string; chapter: string; look: DraftLook; started: number; phase: 'concepts' | 'drawing'; total: number; done: number; failed: number }
export interface ChapterDraftStatus { job: ChapterDraftJob | null; last: { ok: boolean; error?: string; finished: number; draft?: string } | null; drafts: ChapterDraft[] }

const clip = (s: string, n: number) => { const t = s.replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1)}…` : t; };
const scenesOf = (doc: StoryboardDoc, chapter: string) => doc.scenes.filter(s => s.chapter === chapter);

/** The chapter's length on the storyboard now, the default for a draft. */
export const chapterLength = (doc: StoryboardDoc, chapter: string) => Math.round(Math.max(DRAFT_LENGTH.min, Math.min(DRAFT_LENGTH.max, chapterEnd(doc, chapter) - chapterStart(doc, chapter))));

/**
 * A starting point for the brief, from what the plan says the chapter does (its scenes' purposes and what they
 * establish): never their narration or visuals, which is what the creator wants to get away from.
 */
export function chapterBrief(doc: StoryboardDoc, chapter: string): string {
  const scenes = scenesOf(doc, chapter);
  const points = [...new Set(scenes.flatMap(s => [s.purpose, ...(s.establishes ?? [])]).filter((x): x is string => !!x?.trim()).map(x => x.trim()))];
  const title = doc.chapters.find(c => c.id === chapter)?.title ?? '';
  return [title && `${title}.`, points.length ? `By the end the viewer understands:\n${points.map(p => `- ${p}`).join('\n')}` : ''].filter(Boolean).join('\n\n').slice(0, MAX_DRAFT_BRIEF);
}

function videoSection(doc: StoryboardDoc, chapter: string): string {
  const b = doc.brief, i = doc.chapters.findIndex(c => c.id === chapter), prev = doc.chapters[i - 1], next = doc.chapters[i + 1];
  return [
    `## The video: ${doc.title}`,
    b ? `It explains: ${clip(b.topic, 400)}\nFor: ${(b.audience?.name ?? 'anyone')}${b.audience?.notes ? ` (${clip(b.audience?.notes, 200)})` : ''}` : doc.lede ? clip(doc.lede, 400) : '',
    `This is chapter ${i + 1} of ${doc.chapters.length}.${prev ? ` The chapter before: "${prev.title}".` : ' It opens the video.'}${next ? ` The chapter after: "${next.title}".` : ' It ends the video.'}`,
  ].filter(Boolean).join('\n');
}

function lookSection(look: Look2D, note?: string): string {
  return [
    `## The look: ${look.name}`,
    look.notes.trim() ? clip(look.notes, 1500) : '',
    look.spec?.signatures.length ? `What makes it this look:\n${look.spec.signatures.map(s => `- ${s}`).join('\n')}` : '',
    note?.trim() ? `The creator also wants, for this chapter:\n${note.trim()}` : '',
  ].filter(Boolean).join('\n\n');
}

const briefSection = (brief: string) => `## What the chapter must make the viewer understand\n${brief.trim()}`;

/** How the freestyle director works, before the canvas and the kit (the parts of ANIMATIC_SYSTEM that are not about a storyboard). */
export const CHAPTER_SYSTEM = `You direct and animate a whole chapter of an educational explainer yourself, the way 3Blue1Brown, Veritasium or Kurzgesagt would: you are told what the viewer must come away understanding and the look to draw in. There is no storyboard, no narration and no staging: every visual idea, the metaphors, the order of the scenes, the pacing and the transitions between them are yours. This is an exploration: be inventive, choose the clearest and most memorable way to show it, not the most obvious one.

THE CHAPTER
- One continuous animation, drawn by one function draw(c, s, d): s is the seconds into the chapter (0 ≤ s ≤ d), d the chapter's length. It opens on a cut; everything after, including every transition between your scenes, is yours to draw.
- Nobody narrates it: the picture carries the explanation. Type on screen is welcome where it helps (a title, a label, a key number, a short line), but it is a visual explanation, not slides of text.
- Open on a hook: a concrete, surprising picture, fact or question that gives a reason to keep watching, never a definition or a correction of terms. Build the idea step by step, each step a visible change the viewer can follow, and land it with a picture that sums it up.
- Pace it to be read: each step builds, then holds still long enough to take in (1.5–3 s) before the next. Fill the whole length; never go blank.
- Join the scenes: carry a thing from one scene into the next (it moves, grows, turns into the next thing, the camera dives into a detail of it or pulls out to reveal more) rather than fading everything away. A plain cut or a wipe is fine where the subject changes.

`;

const canvasAndKit = () => {
  const from = ANIMATIC_SYSTEM.indexOf('THE CANVAS'), to = ANIMATIC_SYSTEM.indexOf('HOW A SCENE MOVES');
  const organised = ANIMATIC_SYSTEM.indexOf('HOW THE CODE IS ORGANISED'), example = ANIMATIC_SYSTEM.indexOf('AN EXAMPLE');
  return `${ANIMATIC_SYSTEM.slice(from, to)}${ANIMATIC_SYSTEM.slice(organised, example)}`.trim();
};
export const chapterSystem = () => `${CHAPTER_SYSTEM}${canvasAndKit()}`;

const CONCEPT_COUNT_WORDS = ['', 'one', 'two', 'three'];

/** Concepts for several takes: genuinely different ways to explain the chapter. */
export function conceptsPrompt({ doc, look, chapter, brief, lookNote, length, count }: { doc: StoryboardDoc; look: Look2D; chapter: string; brief: string; lookNote?: string; length: number; count: number }): string {
  return [
    `You are the director of an educational explainer studio. Before a chapter is animated, propose ${CONCEPT_COUNT_WORDS[count] ?? count} genuinely different concepts for it, to be animated side by side and compared.`,
    videoSection(doc, chapter),
    lookSection(look, lookNote),
    look.style ? `What the look's style can draw with:\n${styleCard(look.style)}` : '',
    briefSection(brief),
    `## Asked for
${count} concepts for a ${length} s chapter, each a different way of seeing it: a central metaphor or place, a process unfolding, a diagram that builds, a story of one concrete case, a surprising comparison. Not variants of one idea. Each opens on a hook (never a definition), explains the idea as visible changes and is drawable in this look without narration.

Reply with JSON only:
{"concepts": [{"title": "two to five words", "concept": "the opening hook, the central picture and how it builds, in three sentences"}, …]}`,
  ].filter(Boolean).join('\n\n');
}

/** The concepts in a reply, or why they cannot be used. */
export function readConcepts(raw: unknown, count: number): { title: string; concept: string }[] {
  const list = (raw as { concepts?: unknown })?.concepts;
  if (!Array.isArray(list) || !list.length) throw new Error('Reply with {"concepts": [...]}.');
  return list.slice(0, count).map((o, i) => {
    const r = (o ?? {}) as Record<string, unknown>;
    const title = typeof r.title === 'string' ? r.title.trim().slice(0, 80) : '', concept = typeof r.concept === 'string' ? r.concept.trim().slice(0, 800) : '';
    if (!title || !concept) throw new Error(`concepts[${i}] needs a title and a concept.`);
    return { title, concept };
  });
}

/** Drawing the chapter, in one call: the brief, the look and its style, and the concept when one was chosen for it. */
export function chapterDrawPrompt({ doc, look, chapter, brief, lookNote, length, concept, refs = 0 }: {
  doc: StoryboardDoc; look: Look2D; chapter: string; brief: string; lookNote?: string; length: number;
  concept?: { title: string; concept: string }; refs?: number;
}): string {
  const title = doc.chapters.find(c => c.id === chapter)?.title ?? chapter;
  return [
    `# Chapter: ${title}`,
    `d = ${length} s.`,
    videoSection(doc, chapter),
    briefSection(brief),
    concept ? `## The concept to animate: ${concept.title}\n${concept.concept}\nOther takes animate other concepts: draw this one, fully and at its best.` : '',
    doc.legend.length ? `## Colour language (where a key in P has the meaning, draw it with that key)\n${doc.legend.map(l => `- ${l.color} ${l.label}`).join('\n')}` : '',
    lookSection(look, lookNote),
    styleCard(look.style) ? `## The style's helpers (call these where they fit)\n${styleCard(look.style)}` : '',
    `## The look's style (loaded before your code: use its P, LOOK and helpers)\nIt is the look as its library defines it: its own helpers draw the subjects it was shown on, not this chapter's. Use its palette, LOOK, textures and manner (how it brings things in, points the eye, labels and links), and its helpers where they fit; draw this chapter's things with functions of your own, in its hand. Never call background() or overlay(): they are drawn for you.\n\`\`\`js\n${look.style}\n\`\`\``,
    objectsSection(look.style),
    refs ? `## Look references\nThe ${refs === 1 ? 'picture attached is a look reference' : `${refs} pictures attached are look references`}: every frame should sit beside ${refs === 1 ? 'it' : 'them'}.` : '',
    `## Write it
Organise the code as the chapter: one function per scene of yours, drawing it from its own clock (scene time, its length), and draw(c, s, d) choosing the scene for s and drawing the transitions between them, where both may show. Things that recur are functions of their own, as the rules above say.

Reply with two blocks, nothing else:
1. A \`\`\`json block, the outline: {"title": "the chapter's concept in two to five words", "concept": "the idea in two sentences", "scenes": [{"at": seconds into the chapter it starts, "title": "a few words", "idea": "what it shows, in one sentence"}, …]}
2. A \`\`\`js block that defines function draw(c, s, d) for the whole ${length} s, and every function it calls that the style does not have.`,
  ].filter(Boolean).join('\n\n');
}

/** The outline in a reply: its json block, cleaned up. Missing or broken, an empty outline: the code is what counts. */
export function readOutline(reply: string, length: number): { title?: string; concept?: string; marks: DraftMark[] } {
  const block = /```json[^\n]*\n([\s\S]*?)```/.exec(reply)?.[1];
  if (!block) return { marks: [] };
  try {
    const o = JSON.parse(block) as Record<string, unknown>;
    const text = (v: unknown, n: number) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, n) : undefined);
    const marks = (Array.isArray(o.scenes) ? o.scenes : []).flatMap((x): DraftMark[] => {
      const r = (x ?? {}) as Record<string, unknown>, at = Number(r.at), title = text(r.title, 80);
      if (!Number.isFinite(at) || at < 0 || at > length || !title) return [];
      const idea = text(r.idea, 300);
      return [{ at: Math.round(at * 10) / 10, title, ...(idea && { idea }) }];
    }).sort((a, b) => a.at - b.at).slice(0, 40);
    const title = text(o.title, 80), concept = text(o.concept, 600);
    return { ...(title && { title }), ...(concept && { concept }), marks };
  } catch { return { marks: [] }; }
}

/** The js block in a reply, not the outline: the longest block that is not json. */
export function readDraftCode(reply: string): string {
  const blocks = [...reply.matchAll(/```([a-zA-Z]*)[^\n]*\n([\s\S]*?)```/g)].filter(m => m[1].toLowerCase() !== 'json').map(m => m[2]);
  if (blocks.length) return blocks.sort((a, b) => b.length - a.length)[0].trim();
  const open = /```(?:js|javascript)[^\n]*\n([\s\S]*)$/.exec(reply);
  return (open ? open[1] : reply).trim();
}

/**
 * How a chapter with a drawn take plays in the 2D animatic: Auto plays the take in its scenes not drawn in their look
 * yet, so the video has a picture there until they are; Draft plays it over every scene of the chapter; Scenes never.
 */
export type ChapterPlayMode = 'auto' | 'draft' | 'scenes';
export const CHAPTER_PLAY_MODES: readonly ChapterPlayMode[] = ['auto', 'draft', 'scenes'];
/** The creator's choice for a chapter: how it plays, and the take it plays (left out: the newest drawn). */
export interface ChapterPlay { mode: ChapterPlayMode; draft?: string; take?: string }

/** A chapter's take, as the 2D animatic plays it over the chapter's scenes. */
export interface ChapterTake {
  chapter: string;
  draft: ChapterDraft;
  take: DraftTake;
  mode: ChapterPlayMode;
  /** The chapter's scenes playing it now, and those drawn in their own look (which Auto leaves to it), by id. */
  playing: string[];
  drawn: string[];
  total: number;
  /** The take as a 2D look over every scene of the chapter, each its stretch of the take: what plays and what tiles show. */
  look: Look2D;
}

export interface ChapterTakes {
  /** The storyboard as the 2D animatic plays it, with the scenes playing a take in it. Shown only: never saved. */
  doc: StoryboardDoc;
  byChapter: Record<string, ChapterTake>;
  byScene: Record<string, ChapterTake>;
}

/** The drawn takes of a chapter, newest draft first. */
export const drawnTakes = (drafts: ChapterDraft[], chapter: string) =>
  drafts.filter(d => d.chapter === chapter).flatMap(draft => draft.takes.filter(t => t.code).map(take => ({ draft, take })));

/**
 * A scene's stretch of a take: the take's draw(c, s, d) over the chapter, called at the chapter's moment this scene's
 * s is. `rate` stretches the take to the chapter's length on the storyboard, so it keeps time with the voice-over.
 */
export function takeSceneCode(code: string, from: number, rate: number, length: number): string {
  return `const __take = (function () {\n${code}\n;return draw;\n})();\n`
    + `function draw(c, s, d) { __take(c, Math.min(${length}, ${from} + s * ${rate}), ${length}); }`;
}

/** Every chapter with a drawn take, playing it where its choice (Auto when none) says, and the storyboard as it then plays. */
export function chapterTakes(doc: StoryboardDoc, drafts: ChapterDraft[], plays: Record<string, ChapterPlay>): ChapterTakes {
  const byChapter: Record<string, ChapterTake> = {}, byScene: Record<string, ChapterTake> = {};
  for (const { id: chapter } of doc.chapters) {
    const takes = drawnTakes(drafts, chapter);
    if (!takes.length) continue;
    const play = plays[chapter], mode = play?.mode && CHAPTER_PLAY_MODES.includes(play.mode) ? play.mode : 'auto';
    const { draft, take } = takes.find(t => t.draft.id === play?.draft && t.take.id === play?.take) ?? takes[0];
    const scenes = scenesOf(doc, chapter), from = chapterStart(doc, chapter);
    const rate = draft.length / Math.max(0.1, chapterEnd(doc, chapter) - from);
    const drawn = scenes.filter(s => !!sceneLookOf(doc, s.id)?.scenes[s.id]).map(s => s.id);
    const playing = scenes.map(s => s.id).filter(id => mode === 'draft' || (mode === 'auto' && !drawn.includes(id)));
    const look: Look2D = {
      id: `take-${draft.id}-${take.id}`, name: draft.look.name, library: { look: draft.look.library, version: draft.look.version },
      notes: '', refs: [], staging: 'keep', style: draft.style, at: draft.at, engine: draft.engine, model: draft.model,
      scenes: Object.fromEntries(scenes.map(s => [s.id, { code: takeSceneCode(take.code!, (s.start - from) * rate, rate, draft.length), hash: 'take', at: draft.at }])),
    };
    byChapter[chapter] = { chapter, draft, take, mode, playing, drawn, total: scenes.length, look };
    for (const id of playing) byScene[id] = byChapter[chapter];
  }
  if (!Object.keys(byScene).length) return { doc, byChapter, byScene };
  // Each scene plays its take's look; within a run of scenes playing one take, the take draws its own transitions.
  const looks = [...new Map(Object.values(byScene).map(t => [t.look.id, t.look])).values()];
  const scenes = doc.scenes.map((s, i) => {
    const t = byScene[s.id], prev = i > 0 ? byScene[doc.scenes[i - 1].id] : undefined;
    return t && prev === t ? { ...s, camera: { ...s.camera, transition: 'cut' } } : s;
  });
  return {
    doc: { ...doc, scenes, looks2d: [...(doc.looks2d ?? []), ...looks], sceneLooks: { ...doc.sceneLooks, ...Object.fromEntries(Object.entries(byScene).map(([id, t]) => [id, t.look.id])) } },
    byChapter, byScene,
  };
}
