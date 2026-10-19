// The look's helpers in its style: which one draws a thing, where it sits in the code, which scenes call it and which
// draw the thing their own way, and the style with one helper rewritten. A thing is drawn by one helper in every
// scene, so changing how the look draws it is one change to the style, not one per scene.
import type { Entity, Look2D, StoryboardDoc } from './types.ts';
import { beatsOf } from './types.ts';

export interface CodeFunction { name: string; start: number; end: number }

/**
 * Where a bracket opened at `open` ("(", "{" or "[") closes: past strings, template literals (and the code inside
 * their ${}), and comments. -1 when it never does.
 */
function closing(code: string, open: number): number {
  const stack: string[] = [];
  for (let i = open; i < code.length; i++) {
    const ch = code[i], top = stack.at(-1);
    if (top === '`') {
      if (ch === '\\') i++;
      else if (ch === '`') stack.pop();
      else if (ch === '$' && code[i + 1] === '{') { stack.push('{'); i++; }
      continue;
    }
    if (ch === '/' && code[i + 1] === '/') { const nl = code.indexOf('\n', i); i = nl < 0 ? code.length : nl; continue; }
    if (ch === '/' && code[i + 1] === '*') { const e = code.indexOf('*/', i + 2); i = e < 0 ? code.length : e + 1; continue; }
    if (ch === '"' || ch === '\'') {
      for (i++; i < code.length && code[i] !== ch && code[i] !== '\n'; i++) if (code[i] === '\\') i++;
      continue;
    }
    if (ch === '`' || ch === '{' || ch === '(' || ch === '[') stack.push(ch);
    else if (ch === '}' || ch === ')' || ch === ']') { stack.pop(); if (!stack.length) return i; }
  }
  return -1;
}

/** The functions declared at the top level of some code (at the start of a line), each from "function" to its "}". */
export function topFunctions(code: string): CodeFunction[] {
  const out: CodeFunction[] = [];
  for (const m of code.matchAll(/^function\s+([A-Za-z_$][\w$]*)\s*\(/gm)) {
    if (out.length && m.index! < out.at(-1)!.end) continue;
    // Past its arguments first: a default like o = {} is not its body.
    const args = closing(code, m.index! + m[0].length - 1), brace = args < 0 ? -1 : code.indexOf('{', args), end = brace < 0 ? -1 : closing(code, brace);
    if (end > 0) out.push({ name: m[1], start: m.index!, end: end + 1 });
  }
  return out;
}

/** A helper this short goes in whole either way: its body costs about what its stub would. */
const STUB_ABOVE = 400;

/**
 * The style as one scene's revision needs it: every helper the scene's code calls, those they call in turn and any
 * `also` names (a note, another scene's code) in full; every other helper as its signature and its comments only,
 * so the scene can still call it by its options. The scene runs on the whole style: this is only what it is shown.
 */
export function styleForScene(style: string, code: string, also = ''): string {
  const fns = topFunctions(style), text = (f: CodeFunction) => style.slice(f.start, f.end);
  const kept = new Set<string>();
  const queue = fns.filter(f => callsHelper(code, f.name) || new RegExp(`\\b${f.name}\\b`).test(also)).map(f => f.name);
  while (queue.length) {
    const name = queue.pop()!;
    if (kept.has(name)) continue;
    kept.add(name);
    const body = text(fns.find(f => f.name === name)!);
    for (const f of fns) if (!kept.has(f.name) && callsHelper(body, f.name)) queue.push(f.name);
  }
  let out = '', at = 0;
  for (const f of fns) {
    const whole = text(f);
    if (kept.has(f.name) || whole.length < STUB_ABOVE) continue;
    const brace = whole.indexOf('{', closing(whole, whole.indexOf('(')));
    out += `${style.slice(at, f.start)}${whole.slice(0, brace + 1)} /* body left out: this scene does not call it */ }`;
    at = f.end;
  }
  return out + style.slice(at);
}

const camel = (s: string) => s.toLowerCase().replace(/^the\s+/, '').replace(/[^a-z0-9]+(.)/g, (_, c: string) => c.toUpperCase()).replace(/[^A-Za-z0-9]/g, '');
const words = (s: string) => s.toLowerCase().replace(/^the\s+/, '').split(/[^a-z0-9]+/).filter(w => w.length > 2 && !FILLER.has(w));
/** Words in a thing's name that no helper is named after ("Your own hardware" → ownHardware). */
const FILLER = new Set(['the', 'your', 'our', 'its', 'their', 'and', 'with']);

/**
 * The style's helper that draws a thing: the function named after it ("model-card" → modelCard), or else the one
 * function whose name holds every word of its id or its name ("training-run" → trainingCost holds "training"), or
 * else the one its "// Depicts:" line names first ("Model as The engine: …" → engineCard).
 */
export function helperOf(style: string, thing: Pick<Entity, 'id' | 'name'>): string | undefined {
  const fns = topFunctions(style), names = fns.map(f => f.name);
  // A plural thing ("AI chips") is drawn one at a time by its singular helper (aiChip): its name first, as an id
  // ("chips" → chip) can be another helper's word.
  const exact = [camel(thing.id), camel(thing.name)];
  for (const name of [...exact, ...exact.reverse().map(n => n.replace(/s$/, ''))]) if (names.includes(name)) return name;
  // Helpers that draw at a place, (c, x, y…): a name holding the words that is not one (appear) is passed over.
  const draws = names.filter((n, i) => /^function\s+[\w$]+\s*\(\s*\w+\s*,\s*x\s*,\s*y\b/.test(style.slice(fns[i].start, fns[i].end)));
  // A "// Depicts:" line that names the helpers it is drawn with ("— webPage(), citeBadge()", "(idxChip)"): its first.
  const depicts = [...style.matchAll(/^\/\/\s*Depicts:\s*(.+?)\s+as\s+(.+)$/gm)].find(m => m[1].trim().toLowerCase() === thing.name.trim().toLowerCase())?.[2];
  const named = depicts && [...depicts.matchAll(/(?<![\w$.])([A-Za-z_$][\w$]*)\(|\(([A-Za-z_$][\w$]*)\)/g)].map(m => m[1] ?? m[2]).find(n => names.includes(n));
  const parts = (n: string) => n.split(/(?=[A-Z])/).map(w => singular(w.toLowerCase()));
  for (const ws of [words(thing.id), words(thing.name)]) {
    if (!ws.length) continue;
    const hits = names.filter(n => ws.every(w => n.toLowerCase().includes(w)));
    if (hits.length === 1) return hits[0];
  }
  if (named) return named;
  // Else the helper with the most of its words as whole parts of its name ("Nvidia market value" → nvidiaCard), not as
  // letters inside one ("app" in appear, mapPlate); of several, a drawing helper, and of several of those, see below.
  const said = [...new Set([...words(thing.id), ...words(thing.name)].map(singular))].filter(w => !GENERIC.has(w));
  const overlap = (n: string) => said.filter(w => parts(n).includes(w)).length;
  const most = Math.max(0, ...names.map(overlap)), top = most ? names.filter(n => overlap(n) === most) : [], drawn = top.filter(n => draws.includes(n));
  if (top.length === 1) return top[0];
  if (drawn.length === 1) return drawn[0];
  const pool = drawn.length ? drawn : top;
  // Still several, or none: the one whose word comes first in what the look depicts it as, its head noun ("A solid
  // sage block…" → weightsBlock over weightsStack). Among all helpers, only a telling word near the start counts.
  if (!depicts) return undefined;
  const narrowed = pool.length > 0, lead = words(depicts.split(/[:.;,]/)[0]).map(singular).filter(w => narrowed || !GENERIC.has(w)).slice(0, narrowed ? undefined : 4);
  const at = (n: string) => Math.min(...parts(n).map(w => lead.indexOf(w)).filter(i => i >= 0));
  const ranked = (narrowed ? pool : draws).map(n => ({ n, i: at(n) })).filter(r => Number.isFinite(r.i)).sort((a, b) => a.i - b.i);
  return ranked.length && (ranked.length === 1 || ranked[0].i < ranked[1].i) ? ranked[0].n : undefined;
}
const singular = (w: string) => w.length > 3 && /[^s]s$/.test(w) ? w.slice(0, -1) : w;
/** Words most depictions share: alone they say nothing about which thing a helper draws. */
const GENERIC = new Set(['card', 'block', 'box', 'stack', 'icon', 'glyph', 'pill', 'row', 'shape', 'thing', 'item', 'small', 'big', 'white', 'solid', 'flat', 'rounded', 'round', 'thin', 'fine', 'ink', 'grey', 'gray', 'black', 'one', 'two', 'three', 'tag', 'line', 'label', 'frame', 'panel']);

const callOf = (name: string) => new RegExp(`(?<![\\w$.])${name.replace(/\$/g, '\\$')}\\s*\\(`, 'g');
/** Whether code calls a helper (its own declaration of one by that name is not a call). */
export const callsHelper = (code: string, name: string) => [...code.matchAll(callOf(name))].some(m => !/function\s+$/.test(code.slice(Math.max(0, m.index! - 12), m.index!)));
/** How some code calls a helper: a few of its lines, as written. */
export const callLines = (code: string, name: string, n = 3) => code.split('\n').filter(line => callsHelper(line, name)).map(l => l.trim().slice(0, 180)).slice(0, n);

/** The things a scene shows for sure: those carried over from the scene before and those its beats put the eye on. */
export function shownThings(doc: StoryboardDoc, look: Pick<Look2D, 'direction'>, sceneId: string): string[] {
  const s = doc.scenes.find(x => x.id === sceneId);
  if (!s) return [];
  return [...new Set([...(look.direction?.scenes[sceneId]?.carries ?? []), ...[...beatsOf(s), ...(s.type ?? [])].flatMap(c => c[2]?.attend ? [c[2].attend] : [])])];
}

/** The helpers a scene owes: for each thing it shows for sure that the style has a helper for, that helper. */
export function owedHelpers(doc: StoryboardDoc, look: Pick<Look2D, 'direction'>, style: string, sceneId: string): { thing: string; name: string; helper: string }[] {
  return shownThings(doc, look, sceneId).flatMap(t => {
    const e = doc.entities?.find(x => x.id === t), helper = e && helperOf(style, e);
    return e && helper ? [{ thing: t, name: e.name, helper }] : [];
  });
}

/**
 * The drawn scenes and a helper: those that call it, and those that do not although they show its thing for sure
 * (each with its own top-level functions, where its own drawing of the thing most likely is).
 */
export function helperUse(doc: StoryboardDoc, look: Pick<Look2D, 'direction' | 'scenes'>, thing: string, helper: string): { calls: string[]; own: { scene: string; functions: string[] }[] } {
  const calls: string[] = [], own: { scene: string; functions: string[] }[] = [];
  for (const s of doc.scenes) {
    const code = look.scenes[s.id]?.code;
    if (!code) continue;
    if (callsHelper(code, helper)) calls.push(s.id);
    else if (shownThings(doc, look, s.id).includes(thing)) own.push({ scene: s.id, functions: topFunctions(code).map(f => f.name).filter(n => n !== 'draw') });
  }
  return { calls, own };
}

/** The "// Depicts: <name> as …" line of a thing in a style, when it has one. */
export function depictsLine(style: string, name: string): string | undefined {
  const lower = `// depicts: ${name.toLowerCase()} as `;
  return style.split('\n').find(l => l.trim().toLowerCase().startsWith(lower))?.trim();
}

/**
 * The style with helper `name` replaced by a rewrite: the reply's code in its place (the helper, and any functions
 * or constants it adds), and the thing's "// Depicts:" line replaced by the reply's when it has one. A reply that
 * redeclares another of the style's functions, or lacks the helper, is refused.
 */
export function spliceHelper(style: string, name: string, thingName: string, reply: string): { style?: string; depicts?: string; errors: string[] } {
  const old = topFunctions(style), at = old.find(f => f.name === name);
  if (!at) return { errors: [`The style has no function ${name}().`] };
  const depicts = reply.split('\n').find(l => /^\s*\/\/\s*Depicts:/i.test(l))?.trim();
  const body = reply.split('\n').filter(l => !/^\s*\/\/\s*Depicts:/i.test(l)).join('\n').trim();
  const fns = topFunctions(body);
  if (!fns.some(f => f.name === name)) return { errors: [`The reply has no top-level function ${name}(c, x, y, sc, o): write the whole helper, starting at the beginning of a line.`] };
  const taken = fns.filter(f => f.name !== name && old.some(o => o.name === f.name)).map(f => f.name);
  if (taken.length) return { errors: [`The reply redeclares ${taken.map(n => `${n}()`).join(', ')}, which the style has already: change only ${name}(), and give any helper of its own a new name.`] };
  let next = `${style.slice(0, at.start)}${body}${style.slice(at.end)}`;
  const was = depictsLine(style, thingName);
  if (depicts && was) next = next.replace(was, depicts);
  return { style: next, ...(depicts && { depicts }), errors: [] };
}

/** What a "// Depicts: <name> as <how>" line says the thing is drawn as. */
export const depictionOf = (line: string) => line.replace(/^\s*\/\/\s*Depicts:\s*/i, '').replace(/^.*?\s+as\s+/i, '').trim();
