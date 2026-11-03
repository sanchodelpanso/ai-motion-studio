// Exploring visuals the video's direction would otherwise hold in place. A look depicts each thing once and every
// scene reuses it, which keeps a video consistent and keeps it from trying anything else: asked to change, a
// depiction comes back as the same idea restructured. An exploration breaks out on purpose, cheaply, side by side:
// - a thing: a few genuinely different depictions of it (never the current one, nor a variant), each drawn as a
//   sample scene in the look; the one picked becomes how the look draws it, in every scene;
// - a scene: a few different stagings of it, each free to depict things its own way; the one picked is the scene's.
// One call proposes the ideas, then one call draws each. Narration that an idea no longer fits is flagged, with
// new wording suggested for the creator to change in the plan.
import { HELPER_MOTION, styleCard } from './animatic.ts';
import { topFunctions } from './look-helpers.ts';
import { narrationLine, pad2, type Look2D, type StoryboardDoc } from './types.ts';
import type { ShotEngine } from './api.ts';

export type ExploreKind = 'thing' | 'scene';
/** Ideas an exploration proposes and draws. */
export const EXPLORE_COUNT: Record<ExploreKind, number> = { thing: 4, scene: 3 };
export const MAX_EXPLORE_ASK = 2000;

/** Whether the narration still fits an idea, and what to say instead where it does not. */
export interface NarrationFit { fits: boolean; sentences: string[]; rewrite: string[] }

export interface ExploreOption {
  id: string;
  title: string;
  /** The idea in a sentence: what the thing is pictured as, or how the scene is staged. */
  idea: string;
  /** A thing's: how the look would draw it, as its "// Depicts:" line says. */
  depiction?: string;
  why: string;
  narration: NarrationFit;
  /**
   * The drawing: a scene's draw(c, s, d) for a scene; for a thing, its "// Depicts:" line, its new helper (the same
   * name and arguments) and the sample scene's draw(c, s, d), in one block that runs on the look's style as it is.
   */
  code?: string;
  error?: string;
}

export interface Exploration {
  id: string;
  kind: ExploreKind;
  /** The 2D look it explores, the scene its options are drawn on, and the thing explored (an entity id). */
  look: string;
  scene: string;
  thing?: string;
  /** For a thing: the style's helper that draws it. */
  helper?: string;
  ask?: string;
  options: ExploreOption[];
  at: number;
  engine: string;
  model: string;
  cost?: number;
  /** The option picked, and when. */
  picked?: { option: string; at: number };
}

export interface ExploreRequest { kind: ExploreKind; look: string; scene: string; thing?: string; ask?: string; engine: ShotEngine; model: string; effort?: string }
export interface ExploreJob { id: string; kind: ExploreKind; look: string; scene: string; thing?: string; started: number; phase: 'ideas' | 'drawing'; total: number; done: number; failed: number }
export interface ExploreStatus { job: ExploreJob | null; last: { ok: boolean; error?: string; finished: number; exploration?: string } | null; explorations: Exploration[] }

const clip = (s: string, n: number) => { const t = s.replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1)}…` : t; };

/** The look as the explorer reads it: its words, its signatures and its style's helpers. */
function lookSection(look: Look2D): string {
  return [
    `## The look: ${look.name}`,
    look.notes.trim() ? clip(look.notes, 1500) : '',
    look.spec?.signatures.length ? `What makes it this look:\n${look.spec.signatures.map(s => `- ${s}`).join('\n')}` : '',
    look.style ? `What its style can draw with:\n${styleCard(look.style)}` : '',
  ].filter(Boolean).join('\n\n');
}

function videoSection(doc: StoryboardDoc): string {
  const b = doc.brief;
  return [`## The video: ${doc.title}`, b ? `It explains: ${clip(b.topic, 400)}\nFor: ${(b.audience?.name ?? 'anyone')}${b.audience?.notes ? ` (${clip(b.audience?.notes, 200)})` : ''}${b.objective ? `\nAfterwards the viewer can: ${clip(b.objective, 300)}` : ''}` : doc.lede ? clip(doc.lede, 400) : ''].filter(Boolean).join('\n');
}

const sceneLine = (doc: StoryboardDoc, id: string) => {
  const i = doc.scenes.findIndex(s => s.id === id), s = doc.scenes[i];
  return `- ${pad2(i + 1)} ${s.title}${s.purpose ? `: ${clip(s.purpose, 160)}` : ''}\n  Narration: ${clip(narrationLine(s.narration), 500)}`;
};

const NARRATION_RULE = `THE NARRATION
The narration is accepted and the viewer hears it while seeing the picture. Prefer ideas the narration still fits. An idea may break a metaphor the narration uses (it says "engine" and the idea is not one): then say so, quote each sentence that no longer fits, and suggest new wording for each, the same length, in the narration's language.`;

const REPLY = (what: string) => `Reply with JSON only:
{"options": [{"title": "two to five words", "idea": "${what}", ${what.startsWith('what') ? '"depiction": "how the look draws it, in one sentence: what it is pictured as, its parts, shape and scale", ' : ''}"why": "what it makes clear that the others do not", "narration": {"fits": true | false, "sentences": ["each narration sentence that no longer fits, quoted exactly"], "rewrite": ["new wording for each, in the same order"]}}, …]}`;

/** Ideas for a thing: genuinely different depictions, never the current one. */
export function thingIdeasPrompt({ doc, look, thing, current, tried, scenes, ask, count = EXPLORE_COUNT.thing }: {
  doc: StoryboardDoc; look: Look2D; thing: { id: string; name: string; means: string; states?: string[] };
  /** How the look draws it now, and what the creator asked of that drawing before. */
  current?: string; tried?: string[];
  /** The scenes that show it. */
  scenes: string[]; ask?: string; count?: number;
}): string {
  return [
    `You are the visual director of an educational explainer studio, exploring how to picture one thing of a video. The video holds one depiction of each thing in every scene; the creator wants to see real alternatives to this one before choosing, not the same idea restructured.`,
    videoSection(doc),
    lookSection(look),
    `## The thing: ${thing.name}\nWhat it is in this video: ${thing.means}${thing.states?.length ? `\nIts states: ${thing.states.join(' → ')}` : ''}`,
    current ? `## How the look draws it now (not this)\n${current}${tried?.length ? `\nWhat the creator asked of it before, which kept the same idea:\n${tried.map(t => `- ${clip(t, 300)}`).join('\n')}` : ''}` : '',
    scenes.length ? `## The scenes that show it\n${scenes.map(id => sceneLine(doc, id)).join('\n')}` : '',
    ask?.trim() ? `## What the creator wants to explore\n${ask.trim()}` : '',
    `## Asked for
${count} ideas for picturing ${thing.name}, each genuinely different from the others and from how the look draws it now: a different metaphor or form, never the current one, a variant of it or the same idea in another arrangement. Spread them: one close to what the thing literally is, one a concrete everyday object or place the audience knows, one a process or living system, and any others as bold as fits the subject. Each must:
- make what ${thing.name} is and does in this video clearer, in every scene that shows it, and show each of its states as a change to the same picture;
- be drawable in this look (its line, palette, texture and type), recognisable at a glance at the size scenes give it;
- stay true to everything the scenes must keep.

${NARRATION_RULE}

${REPLY('what it is pictured as, in a sentence')}`,
  ].filter(Boolean).join('\n\n');
}

/** Ideas for a scene: different stagings, each free to depict things its own way. */
export function sceneIdeasPrompt({ doc, look, scene, current, ask, count = EXPLORE_COUNT.scene }: {
  doc: StoryboardDoc; look: Look2D; scene: string;
  /** How the scene is staged now (not this). */
  current?: string; ask?: string; count?: number;
}): string {
  const s = doc.scenes.find(x => x.id === scene)!;
  return [
    `You are the visual director of an educational explainer studio, exploring how to stage one scene. The creator wants real alternatives to how it is staged now, not the same idea rearranged.`,
    videoSection(doc),
    lookSection(look),
    `## The scene\n${sceneLine(doc, scene)}${s.keep?.length ? `\nMust keep true in any picture:\n${s.keep.map(k => `- ${k}`).join('\n')}` : ''}${s.beats?.length ? `\nBeats: ${s.beats.map(([t, w]) => `${t}s ${w}`).join('; ')}` : ''}`,
    current ? `## How it is staged now (not this)\n${current}` : '',
    ask?.trim() ? `## What the creator wants to explore\n${ask.trim()}` : '',
    `## Asked for
${count} ideas for staging this scene, each genuinely different from the others and from how it is staged now: a different way of seeing it (a cutaway, an analogy, a diagram, a close-up, a place, a process), and where it helps, a different picture of the things it shows: in this scene they need not look as they do in the rest of the video. Each must make the scene's point clearer, keep every beat at its time and everything the scene must keep, and be drawable in this look.

${NARRATION_RULE}

${REPLY('how the scene is staged and what each thing in it is pictured as, in two sentences')}`,
  ].filter(Boolean).join('\n\n');
}

/** The ideas in a reply, cleaned up, or why they cannot be used. */
export function readIdeas(raw: unknown, kind: ExploreKind, count: number): Omit<ExploreOption, 'id'>[] {
  const list = (raw as { options?: unknown })?.options;
  if (!Array.isArray(list) || !list.length) throw new Error('Reply with {"options": [...]}.');
  const str = (v: unknown, n: number) => typeof v === 'string' ? v.trim().slice(0, n) : '';
  const strs = (v: unknown) => Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && !!x.trim()).map(x => x.trim().slice(0, 600)).slice(0, 8) : [];
  const out = list.slice(0, count).map((o, i) => {
    const r = (o ?? {}) as Record<string, unknown>, n = (r.narration ?? {}) as Record<string, unknown>;
    const title = str(r.title, 80), idea = str(r.idea, 600), depiction = str(r.depiction, 600);
    if (!title || !idea || (kind === 'thing' && !depiction)) throw new Error(`options[${i}] needs a title, an idea${kind === 'thing' ? ' and a depiction' : ''}.`);
    const sentences = strs(n.sentences), fits = n.fits === false ? false : !sentences.length;
    return { title, idea, ...(kind === 'thing' && { depiction }), why: str(r.why, 400), narration: { fits, sentences, rewrite: strs(n.rewrite) } };
  });
  return out;
}

/** What drawing one idea asks, on top of the scene's own prompt. */
export function drawIdeaDirection(kind: ExploreKind, o: Pick<ExploreOption, 'title' | 'idea' | 'depiction'>, thing?: { name: string; helper: string; signature: string }): string {
  if (kind === 'scene') return `## Explore: stage this scene anew as "${o.title}"
${o.idea}
This is one of a few explorations of this scene, drawn to compare. It is free from the video's depictions: where this idea pictures a thing differently, draw it with functions of your own in the scene instead of the style's helper for it. Everything else stays: the look (P, LOOK, its line, texture and type), every beat at its time, the words on screen and everything the scene must keep.`;
  return `## Explore: picture ${thing!.name} as "${o.title}"
${o.depiction}
${o.idea}
This replaces how the look draws ${thing!.name}: ignore its "// Depicts:" line and the style's ${thing!.helper}() for it. Write, in one block:
1. First line: \`// Depicts: ${thing!.name} as <how it is drawn now, in one line>\`.
2. The whole new \`function ${thing!.helper}(${thing!.signature})\`, with exactly these arguments, in the look's hand with its P and LOOK. It is drawn centred on (x, y) at about the size the old one had, so the other scenes that call it still frame it; its shape and parts are the new idea's. It animates itself through these options, each with a default that draws it whole and still:
${HELPER_MOTION}
Any function it needs of its own goes with it, named starting with ${thing!.helper}. Its states show as changes to this same picture.
3. Then this scene's \`function draw(c, s, d)\`, staged around the new picture: it draws ${thing!.name} only with ${thing!.helper}().
Keep every beat at its time, the words on screen and everything the scene must keep.`;
}

/** A thing option's code split for the look: the helper (and its own functions, with the Depicts line) and the scene's draw. */
export function splitThingCode(code: string): { helper: string; draw: string } | null {
  const draw = topFunctions(code).find(f => f.name === 'draw');
  if (!draw) return null;
  return { helper: `${code.slice(0, draw.start)}${code.slice(draw.end)}`.trim(), draw: code.slice(draw.start, draw.end) };
}

/**
 * The arguments of a helper as the style declares them: "c, x, y, sc = 1, o = {}". A helper handed to another function
 * (function model(...a) { return engineUnit(...a); }) takes that function's.
 */
export function helperSignature(style: string, name: string, seen: string[] = []): string {
  const fallback = 'c, x, y, sc = 1, o = {}', f = topFunctions(style).find(x => x.name === name);
  if (!f) return fallback;
  const text = style.slice(f.start, f.end), open = text.indexOf('(');
  let depth = 0, args = '';
  for (let i = open; i < text.length; i++) {
    if (text[i] === '(') depth++;
    else if (text[i] === ')' && --depth === 0) { args = text.slice(open + 1, i).trim(); break; }
  }
  if (!args.startsWith('...')) return args || fallback;
  const to = /return\s+([A-Za-z_$][\w$]*)\s*\(/.exec(text)?.[1];
  return to && !seen.includes(to) ? helperSignature(style, to, [...seen, name]) : fallback;
}
