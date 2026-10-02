// Running a model's animatic code before it is saved: compiled with the kit in a context of its own (no Node,
// no eval, a time limit) and drawn at moments across the scene onto a fake canvas that fails as a browser's
// does (a negative radius, a bad gradient stop) and notes what a browser would silently get wrong (NaN
// coordinates, a colour that is undefined). What fails goes back to the model to fix.
import vm from 'node:vm';
import { PALETTE_KEYS, animaticSource, type Transition } from '../src/storyboard/animatic.ts';

/** A canvas 2D context that records how much is drawn, in the sandbox's own realm so nothing of Node leaks in. */
const FAKE_CANVAS = `globalThis.__canvas = function () {
  let calls = 0, depth = 0, font = '10px sans-serif', fill = '#000', stroke = '#000';
  const issues = [];
  const note = m => { if (issues.length < 6 && !issues.includes(m)) issues.push(m); };
  const nums = (name, args) => { for (const a of args) if (typeof a === 'number' && !Number.isFinite(a)) { note('c.' + name + '() was given ' + a); return; } };
  const radius = (name, ...r) => { for (const v of r) if (v < 0) throw new RangeError('IndexSizeError: c.' + name + '(): the radius provided (' + v + ') is negative.'); };
  const colour = (where, v) => { if (v === undefined || v === null || (typeof v === 'string' && /NaN|undefined/.test(v))) note(where + ' was set to ' + v + ' (a colour P lacks?)'); };
  const gradient = () => ({ addColorStop(o, col) {
    if (!(o >= 0 && o <= 1)) throw new RangeError('IndexSizeError: addColorStop(): the offset ' + o + ' is outside 0-1.');
    if (typeof col !== 'string' || /NaN|undefined/.test(col)) throw new SyntaxError('addColorStop(): "' + col + '" is not a colour.');
  } });
  const path = name => (...a) => nums(name, a);
  const paint = name => (...a) => { nums(name, a); calls++; };
  const ctx = {
    canvas: { width: 1600, height: 900 },
    globalAlpha: 1, globalCompositeOperation: 'source-over', lineWidth: 1, lineCap: 'butt', lineJoin: 'miter', miterLimit: 10, lineDashOffset: 0,
    textAlign: 'start', textBaseline: 'alphabetic', direction: 'inherit', shadowBlur: 0, shadowColor: 'transparent', shadowOffsetX: 0, shadowOffsetY: 0,
    filter: 'none', imageSmoothingEnabled: true, letterSpacing: '0px',
    get font() { return font; }, set font(v) { font = String(v); },
    get fillStyle() { return fill; }, set fillStyle(v) { colour('c.fillStyle', v); fill = v; },
    get strokeStyle() { return stroke; }, set strokeStyle(v) { colour('c.strokeStyle', v); stroke = v; },
    save() { depth++; }, restore() { if (depth > 0) depth--; }, reset() { depth = 0; },
    scale: path('scale'), rotate: path('rotate'), translate: path('translate'), transform: path('transform'), setTransform: path('setTransform'), resetTransform() {},
    beginPath() {}, closePath() {}, moveTo: path('moveTo'), lineTo: path('lineTo'), bezierCurveTo: path('bezierCurveTo'), quadraticCurveTo: path('quadraticCurveTo'), rect: path('rect'),
    arc(x, y, r, a0, a1) { nums('arc', [x, y, r, a0, a1]); radius('arc', r); },
    arcTo(x1, y1, x2, y2, r) { nums('arcTo', [x1, y1, x2, y2, r]); radius('arcTo', r); },
    ellipse(x, y, rx, ry, rot, a0, a1) { nums('ellipse', [x, y, rx, ry, rot, a0, a1]); radius('ellipse', rx, ry); },
    roundRect(x, y, w, h, r = 0) { nums('roundRect', [x, y, w, h]); radius('roundRect', ...(Array.isArray(r) ? r : [r]).filter(v => typeof v === 'number')); },
    fill: paint('fill'), stroke: paint('stroke'), fillRect: paint('fillRect'), strokeRect: paint('strokeRect'), clearRect: paint('clearRect'), drawImage: paint('drawImage'),
    fillText(t, x, y) { nums('fillText', [x, y]); calls++; }, strokeText(t, x, y) { nums('strokeText', [x, y]); calls++; },
    clip() {}, isPointInPath() { return false; }, isPointInStroke() { return false; },
    setLineDash(d) { if (!Array.isArray(d)) throw new TypeError('c.setLineDash() takes an array.'); }, getLineDash() { return []; },
    measureText(t) { const px = Number((/([0-9.]+)px/.exec(font) || [])[1] || 10); return { width: String(t).length * px * .58, actualBoundingBoxAscent: px * .75, actualBoundingBoxDescent: px * .2, fontBoundingBoxAscent: px * .8, fontBoundingBoxDescent: px * .2 }; },
    createLinearGradient(...a) { nums('createLinearGradient', a); return gradient(); },
    createRadialGradient(x0, y0, r0, x1, y1, r1) { nums('createRadialGradient', [x0, y0, r0, x1, y1, r1]); radius('createRadialGradient', r0, r1); return gradient(); },
    createConicGradient(...a) { nums('createConicGradient', a); return gradient(); },
    createPattern() { return null; },
    getTransform() { return { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0, inverse() { return this; }, transformPoint(p) { return { x: (p && p.x) || 0, y: (p && p.y) || 0 }; } }; },
  };
  return { ctx, calls: () => calls, depth: () => depth, issues };
};`;

/** What running the code found: what stops it (it throws, draws nothing, never ends) and what is merely wrong. */
export interface CodeCheck { errors: string[]; warnings: string[] }

const SCRIPT = 'animatic.js';
/** A frame that takes longer than this in the sandbox is stuck in a loop. */
const LIMIT_MS = 1500;
/** More drawing calls than this in one frame and the page stutters. */
const MAX_CALLS = 20_000;

/** Where in the model's code an error is, from the line in the compiled script, with that line. */
function locate(stack: string, src: ReturnType<typeof animaticSource>, style: string, code: string) {
  const m = new RegExp(`${SCRIPT}:(\\d+)`).exec(stack);
  if (!m) return '';
  const line = Number(m[1]);
  const at = (label: string, text: string, from: number) => {
    const lines = text.split('\n'), n = line - from + 1;
    // Past its last line is the wrapper around it, which only fails for something missing from it.
    if (n > lines.length) return '';
    const shown = lines[n - 1]?.trim();
    return ` (line ${n} of ${label}${shown ? `: ${shown.slice(0, 140)}` : ''})`;
  };
  if (line >= src.codeLine) return at('the scene', code, src.codeLine);
  if (line >= src.styleLine) return at('the style', style, src.styleLine);
  return ' (in a kit function: check the arguments you passed it)';
}

const firstLine = (e: unknown) => String((e as Error)?.message ?? e).split('\n')[0];

/** Moments to draw a scene at: its opening, every beat as it lands, and through to its end. */
export function probeTimes(duration: number, beats: number[]): number[] {
  const at = [0, 0.15, 0.4, ...beats.flatMap(t => [t + 0.1, t + 0.6]), duration * 0.25, duration * 0.5, duration * 0.75, duration - 0.05, duration];
  return [...new Set(at.filter(t => t >= 0 && t <= duration).map(t => Math.round(t * 100) / 100))].sort((a, b) => a - b);
}

/**
 * Compile `code` (a scene defining draw) with the kit and `style`, and draw it at `times`. With `code` left out
 * the style is checked on its own: its palette and its background.
 */
export function checkAnimaticCode(style: string, code: string | null, transition: Transition, duration: number, times: number[]): CodeCheck {
  const errors: string[] = [], warnings: string[] = [];
  const scene = code ?? 'function draw(c, s, d) {}';
  const src = animaticSource(style, scene, transition);
  // A global without Node's prototype chain, so the code cannot reach this realm's Function through it; promises
  // settle inside the time limit.
  const context = vm.createContext(Object.create(null), { codeGeneration: { strings: false, wasm: false }, microtaskMode: 'afterEvaluate' });
  try {
    vm.runInContext(FAKE_CANVAS, context, { timeout: LIMIT_MS });
    // On the first line, so the script's line numbers are the source's.
    vm.runInContext(`globalThis.__made = (function () {${src.source}\n})();`, context, { filename: SCRIPT, timeout: LIMIT_MS });
  } catch (e) {
    const stack = String((e as Error)?.stack ?? e);
    errors.push(`${/Script execution timed out/.test(stack) ? 'It never finished loading: a loop that does not end?' : firstLine(e)}${locate(stack, src, style, scene)}`);
    return { errors, warnings };
  }

  if (code === null) {
    const palette = JSON.parse(vm.runInContext(`JSON.stringify(Object.fromEntries(Object.entries(globalThis.__made.palette || {}).map(([k, v]) => [k, typeof v === 'string' ? v : typeof v])))`, context, { timeout: LIMIT_MS })) as Record<string, string>;
    const missing = PALETTE_KEYS.filter(k => !palette[k] || palette[k] === 'undefined');
    if (missing.length) errors.push(`P needs ${missing.map(k => `P.${k}`).join(', ')} as colour strings.`);
    const odd = Object.entries(palette).filter(([, v]) => !/^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$|^(rgb|hsl)a?\(/i.test(v)).map(([k]) => `P.${k}`);
    if (odd.length) warnings.push(`${odd.join(', ')} ${odd.length === 1 ? 'is' : 'are'} not a hex, rgb() or hsl() colour.`);
  }

  // Each frame whole (background and transition included), then the scene's own draw on a canvas of its own,
  // to tell a scene that draws nothing from one whose background fills the frame.
  const probe = `(function () {
    const made = globalThis.__made, out = [];
    for (const s of ${JSON.stringify(times)}) {
      const whole = __canvas(), own = __canvas();
      try { made.frame(whole.ctx, s, ${duration}); } catch (e) { return JSON.stringify({ s, error: String(e && e.stack || e) }); }
      if (${code !== null}) { try { made.draw(own.ctx, s, ${duration}); } catch (e) { return JSON.stringify({ s, error: String(e && e.stack || e) }); } }
      out.push({ s, calls: whole.calls(), own: own.calls(), depth: own.depth(), issues: whole.issues });
    }
    return JSON.stringify({ out });
  })()`;
  let result: { s?: number; error?: string; out?: { s: number; calls: number; own: number; depth: number; issues: string[] }[] };
  try {
    result = JSON.parse(vm.runInContext(probe, context, { filename: 'probe.js', timeout: LIMIT_MS * 4 }));
  } catch (e) {
    const stack = String((e as Error)?.stack ?? e);
    errors.push(/Script execution timed out/.test(stack) ? 'A frame never finished drawing: a loop that does not end?' : `${firstLine(e)}${locate(stack, src, style, scene)}`);
    return { errors, warnings };
  }
  if (result.error) {
    errors.push(`At s = ${result.s}: ${firstLine(result.error)}${locate(result.error, src, style, scene)}`);
    return { errors, warnings };
  }
  const frames = result.out ?? [];
  if (code === null && frames.every(f => f.calls <= 1)) errors.push('background(c, s) draws nothing.');
  if (code !== null && frames.every(f => f.own === 0)) errors.push('draw(c, s, d) draws nothing at any moment of the scene.');
  const blank = frames.filter(f => f.s > 0.5 && f.own === 0).map(f => f.s);
  if (code !== null && blank.length && blank.length < frames.length) warnings.push(`At s = ${blank.slice(0, 4).join(', ')} the scene draws nothing: it should hold its last beat, not go blank.`);
  const unbalanced = frames.find(f => f.depth > 0);
  if (unbalanced) warnings.push(`At s = ${unbalanced.s}, ${unbalanced.depth} c.save() call${unbalanced.depth === 1 ? ' has' : 's have'} no c.restore().`);
  const heavy = frames.find(f => f.calls > MAX_CALLS);
  if (heavy) warnings.push(`At s = ${heavy.s} a frame makes ${heavy.calls} drawing calls: keep it under ${MAX_CALLS / 4}.`);
  for (const f of frames) for (const issue of f.issues) if (!warnings.some(w => w.endsWith(issue))) warnings.push(`At s = ${f.s}: ${issue}`);
  return { errors, warnings: warnings.slice(0, 8) };
}
