// Expressions: the small safe language a prefab's values and a scene's procedural motion are written in —
// "r*0.24*0.62", "eout(seg(p,0.85,1))", "0.5+0.5*sin(t*5)", "from[0]". Arithmetic, comparisons, &&, ||, a ? b : c,
// indexing (a[0], a.x; m.slot: a field of a machine's state), and a fixed set of functions. No assignment, no access
// to anything but the scope.
// Each distinct source is compiled once to a closure.

import { SPRING_PRESETS, springAt, springConfig, springEase, springSettle } from '../engine/spring.ts';

export type Value = number | Value[] | string | boolean | undefined;
export type Scope = Record<string, unknown>;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (s: number, a: number, b: number) => (b > a ? clamp((s - a) / (b - a)) : s >= a ? 1 : 0);
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
export const EASES: Record<string, (p: number) => number> = {
  linear: p => p,
  step: p => (p >= 1 ? 1 : 0),
  ein: p => p * p * p,
  eout: p => 1 - Math.pow(1 - p, 3),
  eio: p => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2),
  expo: p => (p >= 1 ? 1 : 1 - Math.pow(2, -10 * p)),
  bout: p => { const k = 1.70158; return 1 + (k + 1) * Math.pow(p - 1, 3) + k * Math.pow(p - 1, 2); },
  elastic: p => (p <= 0 ? 0 : p >= 1 ? 1 : Math.pow(2, -10 * p) * Math.sin((p * 10 - 0.75) * 2 * Math.PI / 3) + 1),
  // A physical spring fitted to the span, settling as it ends: no overshoot, a small one, a bounce.
  smooth: p => springEase(p, SPRING_PRESETS.smooth),
  snappy: p => springEase(p, SPRING_PRESETS.snappy),
  bouncy: p => springEase(p, SPRING_PRESETS.bouncy),
};
export const ease = (name: string | undefined, p: number) => (EASES[name ?? 'linear'] ?? EASES.linear)(clamp(p));

/** The kit's hash: the same pseudo-random number for the same arguments, as the original scenes use it. */
export function hash(a: number, b = 0) {
  let n = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177); n ^= n >>> 16;
  return (n >>> 0) / 4294967296;
}

const n = (v: unknown) => (typeof v === 'number' ? v : Number(v) || 0);
/** How text is measured: a canvas in the browser (set by the renderer for the look being drawn), an estimate elsewhere. */
let measure = (text: string, size: number, _weight: number, mono: boolean) => text.length * size * (mono ? 0.6 : 0.58);
export function setMeasure(fn: typeof measure) { measure = fn; }
export const FUNCTIONS: Record<string, (...a: unknown[]) => Value> = {
  min: (...a) => Math.min(...a.map(n)), max: (...a) => Math.max(...a.map(n)),
  clamp: (v, a = 0, b = 1) => clamp(n(v), n(a), n(b)), lerp: (a, b, p) => lerp(n(a), n(b), n(p)),
  seg: (s, a, b) => seg(n(s), n(a), n(b)),
  abs: v => Math.abs(n(v)), floor: v => Math.floor(n(v)), ceil: v => Math.ceil(n(v)), round: v => Math.round(n(v)),
  fract: v => n(v) - Math.floor(n(v)), sqrt: v => Math.sqrt(n(v)), pow: (a, b) => Math.pow(n(a), n(b)), exp: v => Math.exp(n(v)),
  sin: v => Math.sin(n(v)), cos: v => Math.cos(n(v)), atan2: (y, x) => Math.atan2(n(y), n(x)), hash: (a, b) => hash(n(a), n(b)),
  /** Text: a number with `digits` decimals, or anything as text. */
  str: v => String(v ?? ''), fixed: (v, d = 0) => n(v).toFixed(n(d)),
  /** The kit's counter: an integer from `from` to `to` over [t0, t1], eased in and out. */
  count: (s, t0, t1, from, to) => Math.round(lerp(n(from), n(to), EASES.eio(seg(n(s), n(t0), n(t1))))),
  /** The width of text in the look's face at a size (`mono` 1 for its mono face): for plates sized to their words. */
  textw: (text, size = 32, weight = 0, mono = 0) => measure(String(text ?? ''), n(size), n(weight), !!n(mono)),
  // The kit's motion shorthands, so a value can follow time the way the originals do.
  pop: (s, t, d = 0.35) => (n(s) < n(t) ? 0 : EASES.bout(seg(n(s), n(t), n(t) + n(d)))),
  fade: (s, t, d = 0.3) => 1 - seg(n(s), n(t), n(t) + n(d)),
  ...Object.fromEntries(Object.entries(EASES).map(([k, f]) => [k, (p: unknown) => f(clamp(n(p)))])),
  /**
   * The kit's spring: 0 before t, then a physical spring toward 1. `how` is a preset ('smooth', 'snappy', 'bouncy',
   * 'heavy') or a damping (stiffness 100, mass 1); with `dur` it is fitted to land exactly at t + dur.
   */
  spring: (s, t, how, dur = 0) => {
    const e = n(s) - n(t), config = springConfig(typeof how === 'string' ? how : typeof how === 'number' ? { damping: how } : undefined);
    if (!(e > 0)) return 0;
    if (n(dur) > 0) return e >= n(dur) ? 1 : springAt(e * springSettle(config) / n(dur), config);
    return springAt(e, config);
  },
};
const CONSTANTS: Scope = { PI: Math.PI, true: 1, false: 0 };

type Node = (s: Scope) => Value;
const cache = new Map<string, Node>();

/** Compiles an expression; a source that does not parse throws with what was expected where. */
export function compile(src: string): Node {
  let fn = cache.get(src);
  if (fn) return fn;
  const tokens = [...src.matchAll(/\s*('[^']*'|\d+\.?\d*(?:e[+-]?\d+)?|\.\d+|[A-Za-z_$][\w$]*|&&|\|\||[<>=!]=|[-+*/%()<>?:,![\].])/g)];
  if (tokens.map(t => t[0]).join('').replace(/\s/g, '') !== src.replace(/\s/g, '')) throw new Error(`Cannot read "${src}".`);
  const tk = tokens.map(t => t[1]);
  let i = 0;
  const peek = () => tk[i], next = () => tk[i++];
  const expect = (t: string) => { if (tk[i] !== t) throw new Error(`"${src}": expected "${t}" at "${tk.slice(i).join(' ') || 'the end'}".`); i++; };
  const ternary = (): Node => {
    const c = or();
    if (peek() !== '?') return c;
    next(); const a = ternary(); expect(':'); const b = ternary();
    return s => (c(s) ? a(s) : b(s));
  };
  const binary = (sub: () => Node, ops: Record<string, (a: Value, b: Value) => Value>) => (): Node => {
    let left = sub();
    while (peek() in ops) { const op = ops[next()], l = left, r = sub(); left = s => op(l(s), r(s)); }
    return left;
  };
  const unary = (): Node => {
    if (peek() === '-') { next(); const v = unary(); return s => -n(v(s)); }
    if (peek() === '!') { next(); const v = unary(); return s => (v(s) ? 0 : 1); }
    return postfix();
  };
  const mul = binary(unary, { '*': (a, b) => n(a) * n(b), '/': (a, b) => n(a) / n(b), '%': (a, b) => n(a) % n(b) });
  const add = binary(mul, { '+': (a, b) => (typeof a === 'string' || typeof b === 'string' ? `${a ?? ''}${b ?? ''}` : n(a) + n(b)), '-': (a, b) => n(a) - n(b) });
  const cmp = binary(add, { '<': (a, b) => +(n(a) < n(b)), '<=': (a, b) => +(n(a) <= n(b)), '>': (a, b) => +(n(a) > n(b)), '>=': (a, b) => +(n(a) >= n(b)), '==': (a, b) => +(a === b), '!=': (a, b) => +(a !== b) });
  const and = binary(cmp, { '&&': (a, b) => (a ? b : a) });
  const or = binary(and, { '||': (a, b) => (a ? a : b) });
  function postfix(): Node {
    let v = primary();
    for (;;) {
      if (peek() === '[') { next(); const k = ternary(); expect(']'); const o = v; v = s => { const a = o(s); return Array.isArray(a) ? a[n(k(s))] : undefined; }; continue; }
      if (peek() === '.') {
        next(); const name = next(), idx = { x: 0, y: 1, z: 2 }[name]; const o = v;
        v = s => { const a = o(s); return Array.isArray(a) ? (idx !== undefined ? a[idx] : undefined) : a && typeof a === 'object' && Object.hasOwn(a, name) ? (a as Record<string, Value>)[name] : undefined; };
        continue;
      }
      return v;
    }
  }
  function primary(): Node {
    const t = next();
    if (t === undefined) throw new Error(`"${src}" ends too soon.`);
    if (t === '(') { const v = ternary(); expect(')'); return v; }
    if (t.startsWith("'")) { const v = t.slice(1, -1); return () => v; }
    if (/^[\d.]/.test(t)) { const v = Number(t); return () => v; }
    if (/^[A-Za-z_$]/.test(t)) {
      if (peek() === '(') {
        next(); const f = FUNCTIONS[t];
        if (!f) throw new Error(`"${src}": no function ${t}.`);
        const args: Node[] = [];
        if (peek() !== ')') { args.push(ternary()); while (peek() === ',') { next(); args.push(ternary()); } }
        expect(')');
        return s => f(...args.map(a => a(s)));
      }
      return s => (t in s ? s[t] : CONSTANTS[t]) as Value;
    }
    throw new Error(`"${src}": unexpected "${t}".`);
  }
  const root = ternary();
  if (i < tk.length) throw new Error(`"${src}": unexpected "${tk.slice(i).join(' ')}".`);
  cache.set(src, fn = root);
  return fn;
}

/** A number: as given, or an expression over the scope. */
export function num(v: unknown, scope: Scope, fallback = 0): number {
  if (typeof v === 'number') return v;
  if (typeof v === 'string' && v.trim()) { const r = compile(v)(scope); return typeof r === 'number' && Number.isFinite(r) ? r : typeof r === 'boolean' ? +r : fallback; }
  return fallback;
}
