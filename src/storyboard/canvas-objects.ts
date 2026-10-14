// Objects of a canvas 2D look: the things its scenes draw (a hand, a server rack, an envelope), lifted out of the
// scenes' code into the look library (library/objects/<library look>.json), each a function drawn on the look's style.
// A board drawn in that look keeps a copy of the ones it uses in a managed block at the end of its style, so every
// player, check and export runs them as they are; its scenes call them by name. The library is the master: the block
// is written from it, never edited by hand.
import type { ShotEngine } from './api.ts';
import type { Look2D, StoryboardDoc } from './types.ts';

/** A thing a look draws, as a function on its style: `name(c, x, y, ...)` draws it centred on x, y. */
export interface CanvasObject {
  name: string;
  /** What it is, in a line. */
  means: string;
  /** Its signature, as a scene calls it, e.g. `pageStack(c, x, y, sc = 1, o = {})`. */
  params: string;
  /** One top-level function declaration named `name`; anything it needs of its own is inside it. */
  code: string;
  /** The board, look and scenes it was lifted from, and when. */
  from: { board: string; look: string; scenes: string[] };
  at: number;
  /** What the last revision was asked, and the versions before it, newest first. */
  note?: string;
  earlier?: { code: string; params: string; at: number; note?: string }[];
}

/** An object as a revision would leave it, for the creator to look at before it is kept. */
export interface ObjectProposal { name: string; code: string; params: string; note: string; cost?: number }
export interface ReviseRequest { look: string; name: string; note: string; engine: ShotEngine; model: string; effort?: string; /** A PNG data URL of how it draws now. */ picture?: string }

/** library/objects/<library look>.json */
export interface ObjectLibrary { look: string; objects: CanvasObject[] }

export interface ObjectsRequest { look: string; scenes: string[]; engine: ShotEngine; model: string; effort?: string }
export interface ObjectsJob {
  id: string; board: string; look: string; started: number;
  phase: 'find' | 'rewrite';
  scenes: string[];
  /** Objects found so far (new to the library) and scenes rewritten to call them. */
  found: string[]; done: string[]; failed: { scene: string; error: string }[];
  log: { at: number; text: string; tone?: 'ok' | 'warn' | 'error' }[];
  cost?: number;
}
export interface ObjectsDone { id: string; board: string; ok: boolean; error?: string; found: string[]; done: string[]; failed: { scene: string; error: string }[]; finished: number; seconds: number; cost?: number }
export interface ObjectsStatus { job: ObjectsJob | null; last: ObjectsDone | null }

export const MAX_OBJECT_CODE = 20_000;
const NAME = /^[a-z][A-Za-z0-9]{1,39}$/;

const BEGIN = '// ── Library objects: kept in step with the look library by the studio; change them there ──';
const END = '// ── End of library objects ──';

/** The style without its block of library objects. */
export function withoutObjects(style: string): string {
  const a = style.indexOf(BEGIN);
  if (a < 0) return style;
  const b = style.indexOf(END, a);
  return (style.slice(0, a).replace(/\n+$/, '') + (b < 0 ? '' : style.slice(b + END.length).replace(/^\n+/, '\n'))).replace(/\n+$/, '');
}

/** The style with these objects as its block, at its end (none: no block). */
export function withObjects(style: string, objects: CanvasObject[]): string {
  const base = withoutObjects(style);
  if (!objects.length) return base;
  return `${base}\n\n${BEGIN}\n${objects.map(o => `// ${o.params.replace(/\s+/g, ' ')}: ${o.means.replace(/\s+/g, ' ')}\n${o.code.trim()}`).join('\n\n')}\n${END}\n`;
}

/** The objects a style carries in its block, as each is introduced there: its call and what it is. */
export function objectsIn(style: string): { name: string; params: string; means: string }[] {
  const a = style.indexOf(BEGIN), b = style.indexOf(END, a);
  if (a < 0 || b < 0) return [];
  return [...style.slice(a, b).matchAll(/^\/\/ (([A-Za-z]\w*)\(.*?\)): (.*)\nfunction /gm)].map(m => ({ name: m[2], params: m[1], means: m[3] }));
}

/** What a scene writer is told about them: draw each of these things with its object. */
export function objectsSection(style: string): string {
  const list = objectsIn(style);
  return list.length ? `## The look's library objects (defined in the style)
These things have an object in the look's library. Wherever the scene shows one of them, draw it by calling its object, with its options for what differs (labels, colours, progress); never draw it by hand or with a function of your own. Draw by hand only what no object here draws, and what connects them.
${list.map(o => `- ${o.params}: ${o.means}`).join('\n')}` : '';
}

/** A style written anew (restyled, or put back) keeps the board's objects. */
export function keepObjects(look: Pick<Look2D, 'style' | 'objects'>, style: string): string {
  if (!look.objects?.length) return style;
  const block = look.style.indexOf(BEGIN), end = look.style.indexOf(END, block);
  if (block < 0 || end < 0) return style;
  return `${withoutObjects(style)}\n\n${look.style.slice(block, end + END.length)}\n`;
}

/** Scenes whose code calls `name`. */
export const callsOf = (doc: StoryboardDoc, look: Look2D, name: string) =>
  doc.scenes.flatMap((s, i) => new RegExp(`(^|[^\\w.$])${name}\\s*\\(`).test(look.scenes[s.id]?.code ?? '') ? [i] : []);

/** The top-level function names a style or scene defines, to keep new names apart from them. */
export const definedIn = (code: string) => [...code.matchAll(/(?:^|\n)\s*(?:function\s+([A-Za-z_$][\w$]*)|(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=)/g)].map(m => m[1] ?? m[2]);

/** A specimen: the object on its own, centred, with its defaults. */
export const specimenCode = (name: string) => `function draw(c, s, d) { ${name}(c, 800, 470); }`;

export const OBJECTS_SYSTEM = `You maintain the object library of a 2D motion-design look drawn with the HTML Canvas 2D API. Scenes of explainer videos were written in this look as JavaScript, each a draw(c, s, d) function on the look's style (its palette P, LOOK and helpers). Many draw the same kinds of things inline. Your job is to lift those things out into reusable functions, and to rewrite scenes to call them so each scene still draws exactly the same picture at every moment.`;

/** Phase one: the objects in these scenes, written as library functions. */
export function findPrompt(o: { lookName: string; notes: string; styleNames: string[]; library: CanvasObject[]; found: CanvasObject[]; entities: { id: string; name: string; means?: string }[]; scenes: { id: string; title: string; code: string }[] }): string {
  const known = [...o.library, ...o.found];
  return [
    `# The look: ${o.lookName}\n${o.notes.trim()}`,
    `## Names already defined by the kit and the look's style (call them; never reuse these names)\n${o.styleNames.join(', ')}`,
    known.length ? `## Objects already in the library (reuse them; never write one twice)\n${known.map(k => `- ${k.params}: ${k.means}`).join('\n')}` : '',
    o.entities.length ? `## The things this video is about\n${o.entities.map(e => `- ${e.name}${e.means ? `: ${e.means}` : ''}`).join('\n')}` : '',
    `## Scenes\n${o.scenes.map(s => `### ${s.id} · ${s.title}\n\`\`\`js\n${s.code}\n\`\`\``).join('\n\n')}`,
    `## Find the objects
An object is a recognisable thing a scene draws: a hand, a server rack, an envelope, a page stack, a chip, a logo card, a chart frame. Not a motion, timing or layout helper, and not a one-off composition.

For each object worth keeping (one drawn in two scenes or more, or clearly reusable in other videos in this look), write it as a library function:
- One top-level \`function name(c, x, y, sc = 1, o = {})\` declaration, centred on x, y at scale sc; options in o (colours from P, a progress 0..1 for anything it animates, labels). Any helper it needs goes inside it.
- It never reads the scene's s, d or variables: what it needs is a parameter, with a default, so \`name(c, 800, 470)\` alone draws it finished.
- It uses only the kit, the style's P, LOOK and helpers, and other objects listed above.
- It draws the thing exactly as the scenes draw it now, in this look.
- A camelCase name of what it is, not used above.
Leave out things only one scene draws once unless they are plainly reusable. Fewer, solid objects beat many thin ones.

A scene may still draw, inline, a thing an object already in the library draws. Do not write that object again: list it under "reused", with the scenes that still draw it themselves instead of calling it. A scene that already calls it is not listed.

Reply with one JSON object, nothing else:
{"objects": [{"name": "pageStack", "means": "a stack of paper pages, slightly fanned", "params": "pageStack(c, x, y, sc = 1, o = {})", "scenes": ["<scene id>", "…"], "code": "function pageStack(c, x, y, sc = 1, o = {}) { … }"}],
 "reused": [{"name": "<an object already in the library>", "scenes": ["<scene id>", "…"]}]}
"scenes" lists every scene above that draws it. {"objects": [], "reused": []} when there is nothing to lift or reuse.`,
  ].filter(Boolean).join('\n\n');
}

/** Phase two: one scene, calling the library's objects in place of drawing them itself. */
export function rewritePrompt(o: { title: string; code: string; objects: CanvasObject[] }): string {
  return [
    `## Library objects this scene can call (defined in the style)\n${o.objects.map(k => `- ${k.params}: ${k.means}\n\`\`\`js\n${k.code}\n\`\`\``).join('\n')}`,
    `## The scene: ${o.title}\n\`\`\`js\n${o.code}\n\`\`\``,
    `## Rewrite it to call the objects
Replace each place the scene draws one of these things itself with a call to its object, passing what the scene used (position, scale, colours, progress driven by s as before). Remove the scene's own helpers that the objects replace.
Everything else stays exactly as it is: the timing, positions, sizes, colours, text and transitions. At every moment the scene must draw the same picture as now. Where an object cannot reproduce what the scene draws exactly, keep the scene's own drawing there.
Reply with one \`\`\`js block that defines function draw(c, s, d), nothing else.`,
  ].join('\n\n');
}

/** The objects in a find reply, checked; with why each one that is not usable was dropped. */
export interface Found { object: Omit<CanvasObject, 'from' | 'at'>; scenes: string[] }
/** An object already in the library that these scenes still draw themselves. */
export interface Reused { name: string; scenes: string[] }
export function readFound(raw: unknown, taken: Set<string>, scenes: string[], existing: Set<string> = new Set()): { found: Found[]; reused: Reused[]; dropped: string[] } {
  const list = (raw as { objects?: unknown })?.objects;
  const found: Found[] = [], dropped: string[] = [];
  const more = (raw as { reused?: unknown })?.reused;
  const reused: Reused[] = (Array.isArray(more) ? more as Record<string, unknown>[] : []).flatMap(x => {
    const name = String(x?.name ?? ''), in_ = Array.isArray(x?.scenes) ? (x.scenes as unknown[]).map(String).filter(s => scenes.includes(s)) : [];
    return existing.has(name) && in_.length ? [{ name, scenes: in_ }] : [];
  });
  if (!Array.isArray(list)) return { found, reused, dropped: ['The reply has no "objects" list.'] };
  for (const x of list as Record<string, unknown>[]) {
    const name = String(x?.name ?? ''), code = String(x?.code ?? '');
    if (!NAME.test(name)) { dropped.push(`"${name}" is not a camelCase name.`); continue; }
    if (taken.has(name)) { dropped.push(`"${name}" is a name taken already.`); continue; }
    if (!new RegExp(`^\\s*function\\s+${name}\\s*\\(`).test(code) || code.length > MAX_OBJECT_CODE) { dropped.push(`"${name}" is not one function declaration named so.`); continue; }
    const in_ = Array.isArray(x.scenes) ? (x.scenes as unknown[]).map(String).filter(s => scenes.includes(s)) : [];
    taken.add(name);
    found.push({ object: { name, code: code.trim(), means: String(x.means ?? '').trim().slice(0, 300) || name, params: String(x.params ?? '').trim().slice(0, 200) || `${name}(c, x, y, sc = 1, o = {})` }, scenes: in_ });
  }
  return { found, reused, dropped };
}

/** The call a function declaration makes, as its params line: `name(c, x, y, sc = 1, o = {})`. */
export const paramsOf = (code: string, name: string) => {
  const m = new RegExp(`function\\s+${name}\\s*\\(`).exec(code);
  if (!m) return `${name}(c, x, y, sc = 1, o = {})`;
  let depth = 0, i = m.index + m[0].length - 1;
  for (; i < code.length; i++) { if (code[i] === '(') depth++; else if (code[i] === ')' && --depth === 0) break; }
  return `${name}${code.slice(m.index + m[0].length - 1, i + 1).replace(/\s+/g, ' ')}`;
};

/** One object revised from the creator's note, every call to it still working. */
export function revisePrompt(o: { lookName: string; notes: string; styleNames: string[]; object: CanvasObject; calls: string[]; note: string; picture: boolean }): string {
  return [
    `# The look: ${o.lookName}\n${o.notes.trim()}`,
    `## Names the kit and the look's style define (call them as you need)\n${o.styleNames.join(', ')}`,
    `## The object: ${o.object.params}\n${o.object.means}\n\`\`\`js\n${o.object.code}\n\`\`\``,
    o.picture ? '## How it draws now\nThe picture attached is the object drawn on its own, with its defaults, centred in a 1600 × 900 frame.' : '',
    o.calls.length ? `## How scenes call it (each must keep working and keep its meaning)\n${o.calls.map(c => `- \`${c}\``).join('\n')}` : '',
    `## What the creator asks
${o.note.trim()}

Revise the object for that, and nothing else: keep how it draws otherwise, in this look.
- Keep its name and its parameters. New options go in o, each with a default that draws as it does now.
- It stays centred on x, y at scale sc; \`${o.object.name}(c, 800, 470)\` alone draws it finished.
- It uses only the kit, the style's P, LOOK and helpers; any helper of its own goes inside it.
Reply with one \`\`\`js block holding the one function declaration, nothing else.`,
  ].filter(Boolean).join('\n\n');
}
