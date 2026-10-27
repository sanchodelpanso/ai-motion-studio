// Objects of a canvas 2D look: the things its scenes draw (a hand, a server rack, an envelope), lifted out of the
// scenes' code into the look library (library/objects/<library look>.json), each a function drawn on the look's style.
// A board drawn in that look keeps a copy of the ones it uses in a managed block at the end of its style, so every
// player, check and export runs them as they are; its scenes call them by name. The library is the master: the block
// is written from it, never edited by hand.
import type { ShotEngine } from './api.ts';
import { HELPER_MOTION } from './animatic.ts';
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

/** Reading scenes for the objects they draw: what a model names, before the creator reviews it. */
export interface ObjectsRequest { look: string; scenes: string[]; engine: ShotEngine; model: string; effort?: string; /** Read the style's own helpers instead of scenes: the objects written into the style for this video. */ from?: 'scenes' | 'style' }
/** Writing a look's things' helpers from their depictions: the missing ones, or (again) those named, anew. */
export interface HelpersRequest { look: string; things: string[]; again?: boolean; /** Add this state to the one thing named, every state it has kept as drawn. */ state?: { name: string; means: string }; engine: ShotEngine; model: string; effort?: string }
/** Writing the approved candidates as library objects and rewriting scenes to call them. */
export interface ExtractRequest { look: string; engine: ShotEngine; model: string; effort?: string }

/** Where a candidate's code is: a function (all its calls), or lines of its scene (1-based, inclusive). */
export interface Placement { fn?: string; lines?: [number, number] }
/** x, y, width, height as fractions of the canvas. */
export type Bounds = [number, number, number, number];

/**
 * A thing a scene draws that a model named, before it is a library object: what it is, and the code that draws it.
 * The page runs the scene to measure where that code draws (`bounds`, per time looked at); the creator approves it,
 * discards it, or moves its box, which snaps to the drawing call that fits it.
 */
export interface Candidate {
  id: string;
  name: string;
  means: string;
  scene: string;
  at: Placement;
  /** Code merged into it by the creator: other functions or lines of the same scene that draw parts of the same thing. */
  also?: Placement[];
  /** An existing library object this is: approving it rewrites the scene to call that object, and writes nothing. */
  reuse?: string;
  status: 'proposed' | 'approved' | 'discarded';
  /** Where it draws at each time looked at, as seconds into the scene ("1.2"): filled by the page. */
  bounds?: Record<string, Bounds>;
  /** Why it cannot be placed on the frame (it draws nothing, its lines do not mark): it can still be approved. */
  problem?: string;
}

/** The candidates of one analysis of a canvas look's scenes, kept until they are extracted: renders/objects-review/. */
export interface ObjectReview {
  board: string; look: string;
  /** The run that named them. */
  run: string;
  at: number;
  scenes: string[];
  /** When each scene was drawn, as the analysis read it: a scene drawn since has stale lines and boxes. */
  sceneAt: Record<string, number>;
  candidates: Candidate[];
}
/** What the page changes of a candidate. */
export interface CandidatePatch { id: string; status?: Candidate['status']; at?: Placement; bounds?: Record<string, Bounds>; problem?: string | null }

export interface ObjectsJob {
  id: string; board: string; look: string; started: number;
  /** analyze and extract: candidates and objects from scenes; helpers: a look's things, their helpers written from their depictions. */
  kind: 'analyze' | 'extract' | 'helpers' | 'suggest';
  phase: 'analyze' | 'write' | 'rewrite';
  scenes: string[];
  /** Candidates named (analyze); objects written so far (extract), and scenes rewritten to call them. */
  found: string[]; done: string[]; failed: { scene: string; error: string }[];
  log: { at: number; text: string; tone?: 'ok' | 'warn' | 'error' }[];
  cost?: number;
}
export interface ObjectsDone { id: string; board: string; kind: 'analyze' | 'extract' | 'helpers' | 'suggest'; ok: boolean; error?: string; found: string[]; done: string[]; failed: { scene: string; error: string }[]; finished: number; seconds: number; cost?: number }
export interface ObjectsStatus { job: ObjectsJob | null; last: ObjectsDone | null }

/** The most code one library object may be: it carries its own parts (an engine with its dials and states runs to tens of thousands). */
export const MAX_OBJECT_CODE = 40_000;
/** Why code cannot be kept as one library object `name`, or null when it can. */
export const objectCodeProblem = (code: string, name: string) => !new RegExp(`^\\s*function\\s+${name}\\s*\\(`).test(code) ? `It must be one function declaration named ${name}, starting the code.`
  : code.length > MAX_OBJECT_CODE ? `${name} is ${code.length} characters: at most ${MAX_OBJECT_CODE}. Make it more compact (share repeated drawing in small functions inside it).` : null;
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

/** The function names a piece of code declares (a function expression's own name too). */
export const functionNames = (code: string) => [...new Set([...code.matchAll(/\bfunction\s*\*?\s+([A-Za-z_$][\w$]*)\s*\(/g)].map(m => m[1]))];
const NOT_AN_OBJECT = new Set(['draw', 'background', 'overlay']);
/** Functions a candidate can point at: the scene's own and its style's, not the library objects copied into the style (those are done). */
export const placeable = (code: string, style: string) => [...new Set([...functionNames(code), ...functionNames(withoutObjects(style))])].filter(n => !NOT_AN_OBJECT.has(n) && !n.startsWith('__'));
/** The lines of code, each with its number, as a model is told to name them. */
export const numbered = (code: string) => { const lines = code.split('\n'), w = String(lines.length).length; return lines.map((l, i) => `${String(i + 1).padStart(w)}  ${l}`).join('\n'); };

/** Why a placement cannot be used on this scene (null: it can). */
export function placementProblem(at: Placement | undefined, code: string, style: string): string | null {
  if (!at || (!at.fn === !at.lines)) return 'It names a function or lines of the scene, one of them.';
  if (at.fn !== undefined) return typeof at.fn === 'string' && placeable(code, style).includes(at.fn) ? null : `No function ${at.fn} in the scene or its style.`;
  const [from, to] = at.lines!, n = code.split('\n').length;
  return Array.isArray(at.lines) && [from, to].every(v => Number.isInteger(v)) && from >= 1 && from <= to && to <= n && to - from < 400 ? null : `Lines ${from}–${to} are not lines of the scene (it has ${n}).`;
}

/** First step: the objects in these scenes, named, with the code that draws each. Nothing is written yet. */
/**
 * The helpers of a board's style that were written for its video (not in the look's base style, not library objects)
 * and that this scene calls: things it draws through the style, as objects in all but name.
 */
export function videoHelpers(sceneCode: string, style: string, base: Set<string>, limit = 2500): { name: string; code: string }[] {
  return topLevel(withoutObjects(style))
    .filter(t => /^function/.test(t.text) && !base.has(t.name) && !NOT_AN_OBJECT.has(t.name) && !t.name.startsWith('__') && new RegExp(`(^|[^\\w.$])${t.name}\\s*\\(`).test(sceneCode))
    .map(t => ({ name: t.name, code: t.text.length > limit ? `${t.text.slice(0, limit)}\n  // … (${t.text.length - limit} more characters)` : t.text }));
}

/** The style's own helpers, read for objects: those a scene calls, with what they draw. */
export function stylePrompt(o: { lookName: string; notes: string; styleNames: string[]; library: CanvasObject[]; entities: { id: string; name: string; means?: string }[]; helpers: { name: string; code: string; scenes: number }[] }): string {
  return [
    `# The look: ${o.lookName}\n${o.notes.trim()}`,
    `## Names already defined by the kit and the look's style (never reuse these names for an object)\n${o.styleNames.join(', ')}`,
    o.library.length ? `## Objects already in the library\n${o.library.map(k => `- ${k.params}: ${k.means}`).join('\n')}` : '',
    o.entities.length ? `## The things this video is about\n${o.entities.map(e => `- ${e.name}${e.means ? `: ${e.means}` : ''}`).join('\n')}` : '',
    `## The helpers written into the style for this video\nEach is called by the scenes (how many is said); none is in the library yet.\n${o.helpers.map(h => `### ${h.name} · called in ${h.scenes} scene${h.scenes === 1 ? '' : 's'}\n\`\`\`js\n${h.code}\n\`\`\``).join('\n\n')}`,
    `## Name the objects
An object is a recognisable thing: a hand, a server rack, an engine, an envelope, a page stack, a chip, a logo card, a chart frame. Not a motion, timing or layout helper (appear, vanish, flow, focus), not a line or arrow helper, and not a one-off composition. List each helper above that draws one.
Do not write any code. For each, give the helper and a camelCase name of what it draws (not used above: the helper's own name is taken). If an object of the library already draws it, set "reuse" to that object's name.

Reply with one JSON object, nothing else:
{"candidates": [{"name": "engineBlock", "means": "a V-twin engine block with dials and a name plate", "helper": "model", "reuse": "<library object, only if one draws it>"}]}
{"candidates": []} when none draws a thing.`,
  ].filter(Boolean).join('\n\n');
}

export function analyzePrompt(o: { lookName: string; notes: string; styleNames: string[]; library: CanvasObject[]; entities: { id: string; name: string; means?: string }[]; scenes: { id: string; title: string; code: string; style: string; helpers?: { name: string; code: string }[] }[] }): string {
  return [
    `# The look: ${o.lookName}\n${o.notes.trim()}`,
    `## Names already defined by the kit and the look's style (never reuse these names for an object)\n${o.styleNames.join(', ')}`,
    o.library.length ? `## Objects already in the library\n${o.library.map(k => `- ${k.params}: ${k.means}`).join('\n')}` : '',
    o.entities.length ? `## The things this video is about\n${o.entities.map(e => `- ${e.name}${e.means ? `: ${e.means}` : ''}`).join('\n')}` : '',
    `## Scenes (each line numbered)\n${o.scenes.map(s => `### ${s.id} · ${s.title}\nFunctions it can name: ${placeable(s.code, s.style).join(', ') || 'none'}\n\`\`\`js\n${numbered(s.code)}\n\`\`\`${s.helpers?.length ? `\nHelpers of the video's style it calls (written for this video, not in the library), with what they draw:\n${s.helpers.map(h => `\`\`\`js\n${h.code}\n\`\`\``).join('\n')}` : ''}`).join('\n\n')}`,
    `## Name the objects
An object is a recognisable thing a scene draws: a hand, a server rack, an envelope, a page stack, a chip, a logo card, a chart frame. Not a motion, timing or layout helper, and not a one-off composition. List each that is drawn in two scenes or more, or is clearly reusable in other videos in this look. Fewer, solid ones beat many thin ones.

Do not write any code and never give positions or sizes: the studio runs the scene and measures where the code you point at draws. For each, say where its code is:
- {"fn": "hand"}: a function (listed under the scene) whose calls draw the whole thing and nothing else. Prefer this. A function with a \`// Draws: …\` line above it was written as one thing: point at it, and take what it draws from that line. Only a function the scene calls as it draws: a scene may carry helpers it never calls.
- {"lines": [from, to]}: whole statements of the scene, by the line numbers shown, when no function draws it alone.
A thing drawn in several scenes is one candidate for each scene, with the same name. A camelCase name of what it is, not used above. If an object of the library already draws it, set "reuse" to that object's name.
What a scene draws by calling an object of the library is done already: never list it. Only what a scene still draws with its own code is a candidate.
A helper of the video's style (shown under a scene) that draws a recognisable thing is a candidate too, often the most important one: it was written for this video and is not in the library yet. Point at it with {"fn": "<helper>"} and give the object a name of its own (the helper's name is taken).

Reply with one JSON object, nothing else:
{"candidates": [{"name": "pageStack", "means": "a stack of paper pages, slightly fanned", "scene": "<scene id>", "at": {"fn": "pages"}, "reuse": "<library object, only if one draws it>"}]}
{"candidates": []} when there is nothing to name.`,
  ].filter(Boolean).join('\n\n');
}

/** The candidates in an analysis reply, checked; with why each one that is not usable was dropped. */
export function readCandidates(raw: unknown, o: { scenes: Record<string, { code: string; style: string }>; taken: Set<string>; library: Set<string> }): { candidates: Candidate[]; dropped: string[] } {
  const list = (raw as { candidates?: unknown })?.candidates;
  if (!Array.isArray(list)) return { candidates: [], dropped: ['The reply has no "candidates" list.'] };
  const candidates: Candidate[] = [], dropped: string[] = [];
  for (const x of list as Record<string, unknown>[]) {
    const scene = String(x?.scene ?? ''), reuse = typeof x?.reuse === 'string' && o.library.has(x.reuse) ? x.reuse : o.library.has(String(x?.name)) ? String(x.name) : undefined;
    const name = reuse ?? String(x?.name ?? '');
    if (!NAME.test(name)) { dropped.push(`"${name}" is not a camelCase name.`); continue; }
    if (!reuse && o.taken.has(name)) { dropped.push(`"${name}" is a name taken already.`); continue; }
    const src = o.scenes[scene];
    if (!src) { dropped.push(`${name}: no scene ${scene}.`); continue; }
    // The scene calls the library object already, and has no function of its own by that name: nothing is left to lift.
    if (reuse && new RegExp(`(^|[^\\w.$])${reuse}\\s*\\(`).test(src.code) && !new RegExp(`function\\s+${reuse}\\s*\\(`).test(src.code)) { dropped.push(`${name}: ${scene} calls the library object already.`); continue; }
    const at = x.at as Placement | undefined;
    const bad = placementProblem(at, src.code, src.style);
    if (bad) { dropped.push(`${name}: ${bad}`); continue; }
    const place: Placement = at!.fn !== undefined ? { fn: at!.fn } : { lines: [at!.lines![0], at!.lines![1]] };
    if (candidates.some(c => c.scene === scene && c.name === name && JSON.stringify(c.at) === JSON.stringify(place))) continue;
    candidates.push({ id: `c${candidates.length + 1}`, name, means: String(x.means ?? '').trim().slice(0, 300) || name, scene, at: place, ...(reuse && { reuse }), status: 'proposed' });
  }
  return { candidates, dropped };
}

/** A function's source, from `function name(` to its closing brace; empty when it is not there. */
export function functionSource(code: string, name: string): string {
  const m = new RegExp(`\\bfunction\\s*\\*?\\s+${name}\\s*\\(`).exec(code);
  if (!m) return '';
  let i = m.index + m[0].length, depth = 1;
  for (; i < code.length && depth; i++) { if (code[i] === '(') depth++; else if (code[i] === ')') depth--; }
  i = code.indexOf('{', i);
  if (i < 0) return '';
  for (depth = 0; i < code.length; i++) {
    const ch = code[i];
    if (ch === '"' || ch === "'" || ch === '`') { for (i++; i < code.length && code[i] !== ch; i++) if (code[i] === '\\') i++; }
    else if (ch === '/' && code[i + 1] === '/') { while (i < code.length && code[i] !== '\n') i++; }
    else if (ch === '/' && code[i + 1] === '*') { i = code.indexOf('*/', i + 2); if (i < 0) return ''; i++; }
    else if (ch === '{') depth++;
    else if (ch === '}' && --depth === 0) return code.slice(m.index, i + 1);
  }
  return '';
}

/**
 * The declarations at the top level of a scene (outside draw), by name, in order: functions, and const/let/var with
 * a plain name. What a function of the scene reads of its own.
 */
export function topLevel(code: string): { name: string; text: string }[] {
  const out: { name: string; text: string }[] = [];
  let depth = 0, start = -1, name = '', isFn = false;
  const head = /^(?:function\s*\*?\s+([A-Za-z_$][\w$]*)|(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=)/;
  for (let i = 0; i < code.length; i++) {
    const ch = code[i];
    if (depth === 0 && start < 0 && (i === 0 || code[i - 1] === '\n' || code[i - 1] === ';')) {
      const m = head.exec(code.slice(i, i + 200));
      if (m) { start = i; name = m[1] ?? m[2]; isFn = !!m[1]; }
    }
    if (ch === '"' || ch === "'" || ch === '`') { for (i++; i < code.length && code[i] !== ch; i++) if (code[i] === '\\') i++; continue; }
    if (ch === '/' && code[i + 1] === '/') { while (i < code.length && code[i] !== '\n') i++; i--; continue; }
    if (ch === '/' && code[i + 1] === '*') { const e = code.indexOf('*/', i + 2); i = e < 0 ? code.length : e + 1; continue; }
    if (ch === '{' || ch === '(' || ch === '[') depth++;
    else if (ch === '}' || ch === ')' || ch === ']') {
      depth = Math.max(0, depth - 1);
      if (depth === 0 && start >= 0 && isFn && ch === '}') { out.push({ name, text: code.slice(start, i + 1) }); start = -1; }
    } else if (depth === 0 && start >= 0 && !isFn && (ch === ';' || (ch === '\n' && !/[=,+\-*/(?:&|[{.]\s*$/.test(code.slice(start, i)) && !/^\s*[.?:+\-*/&|]/.test(code.slice(i + 1, i + 40))))) {
      out.push({ name, text: code.slice(start, ch === ';' ? i + 1 : i) }); start = -1;
    }
  }
  return out;
}

/** What a function of the scene (or of the style) uses of its own top level, and what that uses in turn, in its order. */
export function dependencies(sceneCode: string, of: string, limit = 40_000, skip: Set<string> = new Set()): string[] {
  // What every style of the look has already (its base helpers, P, LOOK) is not carried, nor followed.
  const decls = topLevel(sceneCode).filter(d => d.name !== 'draw' && !skip.has(d.name)), by = new Map(decls.map(d => [d.name, d]));
  const seen = new Set<string>([of]), queue = [functionSource(sceneCode, of)];
  while (queue.length) {
    const text = queue.shift()!;
    for (const [, id] of text.matchAll(/(?<![\w$.])([A-Za-z_$][\w$]*)/g)) if (by.has(id) && !seen.has(id)) { seen.add(id); queue.push(by.get(id)!.text); }
  }
  let size = 0;
  return decls.filter(d => d.name !== of && seen.has(d.name)).map(d => d.text).filter(t => (size += t.length) <= limit);
}

/** The code a candidate points at, and how the scene calls it: what a model is shown to write it as an object. */
export interface Piece { scene: string; title: string; at: Placement; code: string; calls: string[]; sceneCode?: string; uses?: string[]; /** A helper of the style that will hand its calls to the object: the object takes its parameters exactly. */ hands?: string }
export function pieceOf(c: Pick<Candidate, 'scene' | 'at'>, title: string, sceneCode: string, style: string, base: Set<string> = new Set()): Piece {
  if (c.at.fn) {
    const fn = c.at.fn, own = functionSource(sceneCode, fn), calls = sceneCode.split('\n').filter(l => new RegExp(`(^|[^\\w.$])${fn}\\s*\\(`).test(l) && !new RegExp(`function\\s+${fn}\\s*\\(`).test(l)).map(l => l.trim().slice(0, 200));
    // A helper of the video's style: what it uses of the style that the look's base style lacks goes with it.
    const plain = withoutObjects(style);
    const uses = own ? dependencies(sceneCode, fn) : dependencies(plain, fn, 40_000, new Set([...base, 'P', 'LOOK']));
    return { scene: c.scene, title, at: c.at, code: own || functionSource(plain, fn), calls: [...new Set(calls)].slice(0, 6), ...(uses.length && { uses }) };
  }
  const [from, to] = c.at.lines!;
  return { scene: c.scene, title, at: c.at, code: sceneCode.split('\n').slice(from - 1, to).join('\n'), calls: [], sceneCode };
}

/** An object to write: the approved candidates of one name, and the code that draws it in each scene. */
export interface WriteItem { name: string; means: string; pieces: Piece[] }

/** Second step: the approved candidates, written as library functions from the code that draws them. */
export function writePrompt(o: { lookName: string; notes: string; styleNames: string[]; library: CanvasObject[]; written: CanvasObject[]; items: WriteItem[] }): string {
  const known = [...o.library, ...o.written];
  return [
    `# The look: ${o.lookName}\n${o.notes.trim()}`,
    `## Names already defined by the kit and the look's style (call them; never reuse these names)\n${o.styleNames.join(', ')}`,
    known.length ? `## Objects already in the library (call them; never write one twice)\n${known.map(k => `- ${k.params}: ${k.means}`).join('\n')}` : '',
    `## The objects the creator approved
${o.items.map(it => `### ${it.name}: ${it.means}\n${it.pieces.map(p => `${p.hands ? `The video's style draws it with its helper ${p.hands}. Once written, that helper hands every call to the object, so the object takes exactly the same parameters, in the same order with the same defaults and meaning: ${p.hands}.\n` : ''}${p.scene} · ${p.title}: drawn by ${p.at.fn ? `function ${p.at.fn}` : `lines ${p.at.lines![0]}–${p.at.lines![1]} of the scene`}\n\`\`\`js\n${p.code}\n\`\`\`${p.calls.length ? `\nCalled as:\n${p.calls.map(c => `- \`${c}\``).join('\n')}` : ''}${p.uses?.length ? `\nWhat it uses of the scene's or the video style's own code (tables, helpers), which the object must carry inside it to draw the same:\n\`\`\`js\n${p.uses.join('\n\n')}\n\`\`\`` : ''}${p.sceneCode ? `\nThe whole scene, for what those lines read:\n\`\`\`js\n${p.sceneCode}\n\`\`\`` : ''}`).join('\n\n')}`).join('\n\n')}`,
    `## Write the objects
Write each object above as a library function:
- One top-level \`function name(c, x, y, sc = 1, o = {})\` declaration with the name above, centred on x, y at scale sc; options in o (colours from P, labels; a scene's own progress where it animates something more). Any helper it needs goes inside it.
- It animates itself the way the scenes animate it now, through these options, each with a default that draws it whole and still:
${HELPER_MOTION}
- It never reads the scene's s, d or variables: what it needs is a parameter, with a default, so \`name(c, 800, 470)\` alone draws it finished.
- It uses only the kit, the style's P, LOOK and helpers, and other objects listed above.
- It draws the thing exactly as the scenes draw it now, in this look: the same shapes, proportions and details. What it uses of the scene's own code (shown with it) goes inside it, unchanged; do not simplify it or invent your own. Where the scenes draw it with different options, the options cover each.
- Where several pieces of code draw one object (the creator merged them), the object draws them all, as one thing; an option chooses between them where a scene draws only some.

Reply with one JSON object, nothing else:
{"objects": [{"name": "pageStack", "means": "a stack of paper pages, slightly fanned", "params": "pageStack(c, x, y, sc = 1, o = {})", "code": "function pageStack(c, x, y, sc = 1, o = {}) { … }"}]}`,
  ].filter(Boolean).join('\n\n');
}

/**
 * Phase two: one scene, calling the library's objects in place of drawing them itself. The model replies with edits
 * (search and replace blocks), not the whole scene: what it writes grows with what changes, not with the scene.
 */
export function rewritePrompt(o: { title: string; code: string; objects: CanvasObject[] }): string {
  return [
    `## Library objects this scene can call (defined in the style)\n${o.objects.map(k => `- ${k.params}: ${k.means}\n\`\`\`js\n${k.code}\n\`\`\``).join('\n')}`,
    `## The scene: ${o.title}\n\`\`\`js\n${o.code}\n\`\`\``,
    `## Rewrite it to call the objects
Replace each place the scene draws one of these things itself with a call to its object, passing what the scene used (position, scale, colours, progress driven by s as before). Remove the scene's own helpers that the objects replace.
Everything else stays exactly as it is: the timing, positions, sizes, colours, text and transitions. At every moment the scene must draw the same picture as now. Where an object cannot reproduce what the scene draws exactly, keep the scene's own drawing there.
If no object can reproduce what the scene draws anywhere, reply with NO CHANGES on its first line and why on the next, nothing else.

${EDITS_FORMAT}`,
  ].join('\n\n');
}

/** How a model writes changes to code: search and replace blocks, applied in order. */
export const EDITS_FORMAT = `Reply with edits to the scene, not the whole scene: one block per change, nothing else.
<<<<<<< SEARCH
lines copied exactly from the scene, enough of them to match one place only
=======
the lines to put there instead (empty to remove them)
>>>>>>> REPLACE
Each SEARCH is matched against the scene with the edits before it applied. Keep each block small: the lines that change and a line or two around them.`;

/** The edits a model sent back, and what could not be applied, to send back with the rest. */
export function rewriteRepairPrompt(problems: string[]): string {
  return `Those edits could not be used:\n${problems.slice(0, 8).map(p => `- ${p}`).join('\n')}\n\nReply with all the edits again, fixed, as blocks against the scene as it was first shown: nothing else.`;
}

// Lenient about the markers' length and the space around them, as models write them.
const EDIT = /^[ \t]*<{3,}[ \t]*SEARCH[^\n]*\n([\s\S]*?)\n?^[ \t]*={3,}[ \t]*\n([\s\S]*?)\n?^[ \t]*>{3,}[ \t]*REPLACE[^\n]*$/gm;

/**
 * Apply search and replace blocks to code, in order. A SEARCH matches exactly, or else line by line ignoring the space
 * around each line; it must match one place only. No blocks: null (the reply may be the whole code instead).
 */
export function applyEdits(code: string, reply: string): { code: string; problems: string[] } | null {
  const blocks = [...reply.matchAll(EDIT)].map(m => ({ search: m[1], replace: m[2] }));
  if (!blocks.length) return null;
  const problems: string[] = [];
  let out = code;
  for (const [k, { search, replace }] of blocks.entries()) {
    const label = `Edit ${k + 1} (SEARCH starting "${search.trim().split('\n')[0].slice(0, 80)}")`;
    if (!search.trim()) { problems.push(`${label} searches for nothing.`); continue; }
    // Exactly, from the start of a line (a match inside a line would keep that line's start twice).
    const exact: number[] = [];
    for (let at = out.indexOf(search); at >= 0; at = out.indexOf(search, at + 1)) if (at === 0 || out[at - 1] === '\n') exact.push(at);
    if (exact.length > 1) { problems.push(`${label} matches more than one place: give more lines.`); continue; }
    if (exact.length === 1) { out = out.slice(0, exact[0]) + replace + out.slice(exact[0] + search.length); continue; }
    // Line by line, ignoring indentation and trailing space.
    const lines = out.split('\n'), want = search.split('\n').map(l => l.trim());
    while (want.length && !want[0]) want.shift();
    while (want.length && !want.at(-1)) want.pop();
    const hits: number[] = [];
    for (let i = 0; i + want.length <= lines.length; i++) if (want.every((w, j) => lines[i + j].trim() === w)) hits.push(i);
    if (hits.length !== 1) { problems.push(`${label} ${hits.length ? 'matches more than one place: give more lines' : 'matches nothing in the scene: copy its lines exactly'}.`); continue; }
    lines.splice(hits[0], want.length, ...(replace ? replace.split('\n') : []));
    out = lines.join('\n');
  }
  return { code: out, problems };
}

/** An object a model wrote, checked. */
export interface Found { object: Omit<CanvasObject, 'from' | 'at'> }
/** The objects in a write reply, checked; with why each one that is not usable was dropped. */
export function readFound(raw: unknown, taken: Set<string>, wanted: Set<string>): { found: Found[]; dropped: string[] } {
  const list = (raw as { objects?: unknown })?.objects;
  const found: Found[] = [], dropped: string[] = [];
  if (!Array.isArray(list)) return { found, dropped: ['The reply has no "objects" list.'] };
  for (const x of list as Record<string, unknown>[]) {
    const name = String(x?.name ?? ''), code = String(x?.code ?? '');
    if (!wanted.has(name)) { dropped.push(`"${name}" is not one of the approved objects.`); continue; }
    if (taken.has(name)) { dropped.push(`"${name}" is a name taken already.`); continue; }
    const bad = objectCodeProblem(code, name);
    if (bad) { dropped.push(`"${name}": ${bad}`); continue; }
    taken.add(name);
    found.push({ object: { name, code: code.trim(), means: String(x.means ?? '').trim().slice(0, 300) || name, params: String(x.params ?? '').trim().slice(0, 200) || `${name}(c, x, y, sc = 1, o = {})` } });
  }
  return { found, dropped };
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
