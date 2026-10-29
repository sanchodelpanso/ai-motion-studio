// What happens on screen in a drawn scene, and when (docs/vo-sync-plan.md, VS-04): every window the motion kit's time
// helpers are asked about on the scene's own clock, found by running the drawing as drawn on a canvas that draws
// nothing. A window that changes nothing on screen is left out; the rest are named from the code (the call, variable or
// property each sits under, and the comment over it) and grouped into moments (src/storyboard/sync.ts).
import vm from 'node:vm';
import { parseAst } from 'rolldown/parseAst';
import { animaticSource } from '../../src/storyboard/animatic.ts';
import { eventKey, groupMoments, stripSync, type SyncEvent, type SyncMoment } from '../../src/storyboard/sync.ts';

export interface FoundEvents {
  drawn: number;
  events: SyncEvent[];
  moments: SyncMoment[];
  /** Windows the drawing asks about that change nothing on screen (camera holds, settled states), by key. */
  quiet: string[];
  errors: string[];
}

// ── A 2D context that draws nothing. With `hashing` on it folds every call and state change into a hash, so two
// renders of a frame can be told apart without pixels.
const DEFAULTS: [string, unknown][] = [
  ['globalAlpha', 1], ['globalCompositeOperation', 'source-over'], ['fillStyle', '#000000'], ['strokeStyle', '#000000'],
  ['lineWidth', 1], ['lineCap', 'butt'], ['lineJoin', 'miter'], ['miterLimit', 10], ['lineDashOffset', 0], ['shadowBlur', 0],
  ['shadowColor', 'rgba(0, 0, 0, 0)'], ['shadowOffsetX', 0], ['shadowOffsetY', 0], ['font', '10px sans-serif'], ['textAlign', 'start'],
  ['textBaseline', 'alphabetic'], ['direction', 'ltr'], ['imageSmoothingEnabled', true], ['imageSmoothingQuality', 'low'], ['filter', 'none'],
  ['letterSpacing', '0px'], ['wordSpacing', '0px'], ['fontKerning', 'auto'],
];
interface Hash { on: boolean; h: number }
const fmt = (v: unknown): string => typeof v === 'number' ? String(Math.round(v * 100) / 100) : typeof v === 'string' ? v : v == null ? '' : Array.isArray(v) ? `[${v.map(fmt).join(';')}]` : typeof v === 'object' ? 'o' : String(v);
function stubContext(hash: Hash, width = 1600, height = 900): unknown {
  let state = new Map<PropertyKey, unknown>(DEFAULTS);
  const stack: Map<PropertyKey, unknown>[] = [];
  const mix = (s: string) => { let h = hash.h; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } hash.h = h; };
  const call = (name: string) => (...args: unknown[]) => { if (hash.on) mix(name + '(' + args.map(fmt).join(',') + ')'); };
  const matrix = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0, is2D: true, isIdentity: true, inverse() { return matrix; }, multiply() { return matrix; }, translate() { return matrix; }, scale() { return matrix; }, rotate() { return matrix; }, transformPoint: (p?: { x?: number; y?: number }) => ({ x: p?.x ?? 0, y: p?.y ?? 0, z: 0, w: 1 }) };
  const size = () => Number(/(\d+(?:\.\d+)?)px/.exec(String(state.get('font')))?.[1] ?? 10);
  const own: Record<string, unknown> = {
    canvas: { width, height },
    save: () => { stack.push(new Map(state)); if (hash.on) mix('save'); },
    restore: () => { const s = stack.pop(); if (s) state = s; if (hash.on) mix('restore'); },
    measureText: (t: unknown) => { const w = String(t).length * size() * .55; if (hash.on) mix('m' + fmt(t)); return { width: w, actualBoundingBoxAscent: size() * .75, actualBoundingBoxDescent: size() * .2, actualBoundingBoxLeft: 0, actualBoundingBoxRight: w, fontBoundingBoxAscent: size() * .8, fontBoundingBoxDescent: size() * .2 }; },
    getTransform: () => matrix,
    getLineDash: () => [],
    isPointInPath: () => false, isPointInStroke: () => false,
    createLinearGradient: (...a: unknown[]) => { call('lg')(...a); return { addColorStop: call('stop') }; },
    createRadialGradient: (...a: unknown[]) => { call('rg')(...a); return { addColorStop: call('stop') }; },
    createConicGradient: (...a: unknown[]) => { call('cg')(...a); return { addColorStop: call('stop') }; },
    createPattern: () => ({ setTransform() {} }),
    getImageData: (_x: number, _y: number, w: number, h: number) => ({ width: w, height: h, data: new Uint8ClampedArray(Math.max(4, Math.min(1 << 24, (w | 0) * (h | 0) * 4))) }),
    createImageData: (w: number, h: number) => ({ width: w, height: h, data: new Uint8ClampedArray(Math.max(4, Math.min(1 << 24, (w | 0) * (h | 0) * 4))) }),
  };
  const methods = new Map<PropertyKey, unknown>();
  return new Proxy({}, {
    get(_, k) {
      if (typeof k === 'string' && k in own) return own[k];
      if (state.has(k)) return state.get(k);
      if (typeof k !== 'string') return undefined;
      let m = methods.get(k);
      if (!m) methods.set(k, m = call(k));
      return m;
    },
    set(_, k, v) { state.set(k, v); if (hash.on) mix(String(k) + '=' + fmt(v)); return true; },
  });
}
class StubOffscreenCanvas {
  constructor(public width: number, public height: number) {}
  getContext() { return stubContext({ on: false, h: 0 }, this.width, this.height); }
  transferToImageBitmap() { return {}; }
}
class StubPath2D { constructor(..._a: unknown[]) {} addPath() {} closePath() {} moveTo() {} lineTo() {} bezierCurveTo() {} quadraticCurveTo() {} arc() {} arcTo() {} ellipse() {} rect() {} roundRect() {} }

// ── Naming: the code around a window's call (rolldown's parser: an ESTree tree with offsets, no comments).
const HELPERS = new Set(['seg', 'sg', 'eio', 'eout', 'ein', 'expo', 'bout', 'elastic', 'clamp', 'lerp', 'pop', 'fade', 'min', 'max', 'map', 'forEach', 'filter', 'reduce', 'some', 'every', 'flatMap']);
interface Node { type: string; start: number; end: number; [k: string]: unknown }
const isNode = (v: unknown): v is Node => !!v && typeof v === 'object' && typeof (v as Node).type === 'string' && typeof (v as Node).start === 'number';
function namer(code: string) {
  let ast: Node | null = null;
  try { ast = parseAst(code) as unknown as Node; } catch { /* named by line only */ }
  const lines = code.split('\n'), lineStart = [0];
  for (let i = 0; i < code.length; i++) if (code[i] === '\n') lineStart.push(i + 1);
  const lineOf = (pos: number) => { let lo = 0, hi = lineStart.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (lineStart[m] <= pos) lo = m; else hi = m - 1; } return lo + 1; };
  /** The nodes from the root down to the deepest one holding `pos`. */
  const path = (pos: number) => {
    const out: Node[] = [];
    let n: Node | null = ast;
    while (n) {
      out.push(n);
      let next: Node | null = null;
      for (const v of Object.values(n)) for (const ch of Array.isArray(v) ? v : [v]) if (isNode(ch) && ch.start <= pos && pos < ch.end) { next = ch; break; }
      n = next;
    }
    return out;
  };
  const calleeName = (c: Node) => { const e = c.callee as Node; return e?.type === 'Identifier' ? String(e.name) : e?.type === 'MemberExpression' && (e.property as Node)?.type === 'Identifier' ? String((e.property as Node).name) : ''; };
  const idName = (n: unknown) => isNode(n) && n.type === 'Identifier' ? String(n.name) : isNode(n) && n.type === 'Literal' ? String(n.value) : '';
  /** The comment lines just above a line, joined. */
  const commentAbove = (line: number) => {
    const got: string[] = [];
    for (let k = line - 2; k >= 0; k--) { const t = lines[k]?.trim() ?? ''; if (!t.startsWith('//')) break; got.unshift(t.replace(/^\/\/\s?/, '')); }
    return got.join(' ').trim() || undefined;
  };
  return (line: number, col: number): { name: string; note?: string } => {
    const pos = (lineStart[line - 1] ?? 0) + Math.max(0, col - 1);
    const chain = ast ? path(pos) : [];
    let i = chain.length - 1;
    while (i >= 0 && chain[i].type !== 'CallExpression') i--;
    const props: string[] = [];
    let callee = '', variable = '', fn = '', statement: Node | undefined;
    if (i >= 0) { const c = calleeName(chain[i]); if (c && !HELPERS.has(c)) callee = c; }
    for (let j = i - 1; j >= 0; j--) {
      const p = chain[j];
      if (p.type === 'Property' && !callee) props.unshift(idName(p.key));
      else if (p.type === 'CallExpression' && !callee) { const c = calleeName(p); if (c && !HELPERS.has(c)) callee = c; }
      else if (p.type === 'VariableDeclarator' && !variable && !callee) variable = idName(p.id);
      if (!fn && (p.type === 'FunctionDeclaration' || p.type === 'FunctionExpression') && p.id) fn = idName(p.id);
      if (!fn && p.type === 'ArrowFunctionExpression' && chain[j - 1]?.type === 'VariableDeclarator') fn = idName(chain[j - 1].id);
      if (!statement && ['ExpressionStatement', 'VariableDeclaration', 'ReturnStatement', 'IfStatement'].includes(p.type)) statement = p;
    }
    const name = [callee || variable, props.join('.')].filter(Boolean).join('.') || fn || `line ${line}`;
    // The comment just over the window's own line, else just over the statement it is in.
    const note = commentAbove(line) ?? (statement ? commentAbove(lineOf(statement.start)) : undefined);
    return { name: fn && fn !== 'draw' && !callee && !variable ? `${fn}.${name}` : name, ...(note && { note: note.slice(0, 160) }) };
  };
}

// A one-line wrapper, `const sg = (a, b) => seg(s, a, b)`: the window is named where the wrapper is called.
const WRAPPER = /^\s*(?:const|let|var)\s+\w+\s*=\s*\([^)]*\)\s*=>\s*(?:\w+\()?\s*(?:seg|__seg0|pop|fade)\(/;

interface Rec { from: number; to: number; frames: number; last: number; first: number; stack?: string }

/**
 * The events of a drawing, run as drawn (any baked sync block stripped first) through `drawn` seconds at `step`.
 * `style` is the look's style; the transition does not matter, since only the scene's draw is run.
 */
export function findEvents(style: string, code: string, drawn: number, { step = 1 / 30 }: { step?: number } = {}): FoundEvents {
  const bare = stripSync(code);
  const { source, codeLine } = animaticSource(style, bare, 'cut');
  const patched = source
    .replace('let __sync = null, __now = 0;', 'let __sync = __SYNC_INIT, __now = 0;')
    .replace('function __warp(s, a, b) {\n  if (__sync === null) return s;', 'function __warp(s, a, b) {\n  __rec(__now, s, a, b);\n  if (__sync === null) return s;');
  if (patched === source || !patched.includes('__rec(__now') || !patched.includes('__SYNC_INIT')) throw new Error('The motion kit has no voice-sync hook to record (src/storyboard/animatic.ts).');

  const recs = new Map<string, Rec>(), table = new Map<string, [number, number]>(), errors: string[] = [];
  let frame = 0, capture: Set<string> | null = null;
  const record = (now: number, s: number, a: number, b: number) => {
    if (!Number.isFinite(now) || !Number.isFinite(s) || !Number.isFinite(a) || !Number.isFinite(b)) return;
    const o = now - s, key = eventKey(a + o, b + o);
    let r = recs.get(key);
    if (!r) recs.set(key, r = { from: Math.round((a + o) * 1000) / 1000, to: Math.round((b + o) * 1000) / 1000, frames: 0, last: -1, first: frame });
    if (r.last !== frame) { r.frames++; r.last = frame; }
    if (capture?.has(key) && !r.stack) r.stack = new Error().stack;
  };
  const ctx = vm.createContext({ __rec: record, __SYNC_INIT: table, OffscreenCanvas: StubOffscreenCanvas, Path2D: StubPath2D, console: { log() {}, warn() {}, error() {} } });
  const hash: Hash = { on: false, h: 0 };
  const canvas = stubContext(hash);
  const limit = Error.stackTraceLimit;
  Error.stackTraceLimit = 80;
  try {
    const made = new vm.Script(`(function () {\n${patched}\n})()`, { filename: 'scene.js' }).runInContext(ctx, { timeout: 30_000 }) as { draw(c: unknown, s: number, d: number): void };
    const draw = (t: number) => { try { made.draw(canvas, t, drawn); } catch (e) { if (errors.length < 5) errors.push(`${t.toFixed(2)} s: ${(e as Error).message}`); } };
    const frames = Math.max(1, Math.round(drawn / step));
    for (frame = 0; frame <= frames; frame++) draw(Math.min(drawn, frame * step));

    // A window asked about on the scene's clock comes back frame after frame under one key; a value that is not a
    // time (a progress fed to seg) gives a new key every frame and is dropped here.
    const found = [...recs.entries()].filter(([, r]) => r.frames >= 3 && r.to >= r.from && r.to > 0 && r.from < drawn);

    // Where each one is asked from: one more run of the frame each was first seen in, keeping the call stack.
    capture = new Set(found.map(([k]) => k));
    for (const f of new Set(found.map(([, r]) => r.first))) { frame = -1 - f; draw(Math.min(drawn, f * step)); }
    capture = null;

    // What changes nothing on screen is not an event: the frame in the middle and at the end of the window, drawn
    // with it and with it held back (moved far into the future), hash the same.
    const hashAt = new Map<number, number>();
    const frameHash = (t: number) => { hash.on = true; hash.h = 2166136261; frame = -1e6; draw(t); hash.on = false; return hash.h; };
    const plain = (t: number) => { let h = hashAt.get(t); if (h === undefined) hashAt.set(t, h = frameHash(t)); return h; };
    const quiet: string[] = [];
    const live = found.filter(([key, r]) => {
      const times = [...new Set([(r.from + r.to) / 2, r.to].map(t => Math.min(drawn, Math.max(0, t))))];
      const same = times.every(t => {
        const h0 = plain(t);
        table.set(key, [1e6, 1e6 + (r.to - r.from)]);
        const h1 = frameHash(t);
        table.delete(key);
        return h0 === h1;
      });
      if (same) quiet.push(key);
      return !same;
    });

    // Named from the code: the innermost frame in the scene's own code that is not a one-line wrapper.
    const name = namer(bare), codeLines = bare.split('\n');
    const events = live.map(([key, r]) => {
      let line = 0, col = 0;
      for (const m of (r.stack ?? '').matchAll(/scene\.js:(\d+):(\d+)/g)) {
        const l = Number(m[1]) - 1 - codeLine;  // the wrapper adds a line; the code's first line is codeLine + 1
        if (l < 1 || l > codeLines.length) continue;
        if (WRAPPER.test(codeLines[l - 1] ?? '')) continue;
        line = l; col = Number(m[2]); break;
      }
      const n = line ? name(line, col) : { name: 'kit' };
      return { key, from: r.from, to: r.to, name: n.name, ...(n.note && { note: n.note }), line, moment: '' } as SyncEvent;
    });
    const { moments, of } = groupMoments(events);
    for (const e of events) e.moment = of.get(e.key)!;
    return { drawn, events: events.sort((a, b) => a.from - b.from || a.to - b.to), moments, quiet, errors };
  } finally {
    Error.stackTraceLimit = limit;
  }
}

/** The hash of every frame `step` apart, as the players draw them (any sync baked into the code playing). */
export function frameHashes(style: string, code: string, duration: number, step = .1): number[] {
  const { source } = animaticSource(style, code, 'cut');
  const ctx = vm.createContext({ OffscreenCanvas: StubOffscreenCanvas, Path2D: StubPath2D, console: { log() {}, warn() {}, error() {} } });
  const made = new vm.Script(`(function () {\n${source}\n})()`, { filename: 'scene.js' }).runInContext(ctx, { timeout: 30_000 }) as { draw(c: unknown, s: number, d: number): void };
  const hash: Hash = { on: true, h: 0 }, canvas = stubContext(hash), out: number[] = [];
  for (let i = 0, n = Math.round(duration / step); i <= n; i++) {
    hash.h = 2166136261;
    try { made.draw(canvas, Math.min(duration, i * step), duration); } catch { hash.h ^= i + 1; }
    out.push(hash.h);
  }
  return out;
}

/**
 * Where a drawing stands still: the stretches of at least `limit` seconds over which its frames, `step` apart, draw
 * exactly the same (on the canvas that draws nothing, by hash), so a loop, a pulse or a drift counts as motion.
 */
export function frozenStretches(style: string, code: string, duration: number, { step = .1, limit = 1 }: { step?: number; limit?: number } = {}): [number, number][] {
  const hashes = frameHashes(style, code, duration, step), out: [number, number][] = [];
  const at = (i: number) => Math.round(Math.min(duration, i * step) * 100) / 100;
  let from = 0;
  for (let i = 1; i <= hashes.length; i++) {
    if (i < hashes.length && hashes[i] === hashes[i - 1]) continue;
    if (at(i - 1) - at(from) >= limit - 1e-9) out.push([at(from), at(i - 1)]);
    from = i;
  }
  return out;
}
