// The 2D animatic a model writes for a storyboard: motion graphics drawn with the Canvas 2D API, the way the
// arrays motion board was drawn by hand. A small motion kit (easing, kinetic type, boxes, arrows, a 2D camera,
// transitions) is fixed here; the model writes the video's style on top of it (palette P, background(c, s) and
// helpers for what recurs), then each scene as draw(c, s, d). The page compiles them with the kit
// (sketches/index.ts) and the dev server checks them in a sandbox before they are saved (tools/animatic-check.ts).
import { assetSection } from './assets.ts';
import { objectsSection } from './canvas-objects.ts';
import type { Direction } from './direction.ts';
import { FIGURE_KIT, FIGURE_KIT_DOCS } from './kit-figures.ts';
import { topFunctions } from './look-helpers.ts';
import { beatsOf, durationOf, narrationLine, pad2, themeOf, timecode, type Cue, type LookFamily, type LookSpec, type Staging, type StoryboardDoc, type StoryScene } from './types.ts';

/** The transitions a scene can open on, as the kit draws them (__frame). */
export const TRANSITIONS = ['cut', 'fade', 'dissolve', 'slide', 'whip', 'wipe', 'clock', 'iris', 'punch', 'zoom'] as const;
export type Transition = typeof TRANSITIONS[number];
/**
 * A scene's transition in: its kind at the kit's length for it, or with a length of its own (a motion graph's, MG-11).
 * A zoom dives into the scene before: that scene's last frame grows about `at` (frame px; its centre when not given)
 * by `scale` (6 when not given) while this scene grows out of that point to fill the frame, so the cut reads as going
 * inside the thing there.
 */
export type SceneTransition = Transition | { kind: Transition; length: number; at?: [number, number]; scale?: number };
/** How long a transition in runs, in seconds, as the kit's __frame plays it. */
export function transitionLength(t: SceneTransition): number {
  if (typeof t === 'object') return t.kind === 'cut' ? 0 : t.length;
  return t === 'cut' ? 0 : t === 'fade' ? .6 : t === 'zoom' ? .9 : t === 'dissolve' || t === 'slide' || t === 'clock' ? .5 : .32;
}

/** The colours every style's palette has, which the kit draws with. */
export const PALETTE_KEYS = ['bg', 'bg2', 'ink', 'ind', 'muted', 'dim', 'shadow', 'deep', 'accent', 'warn'] as const;

/** The transition a scene opens on: the one its visual direction chose, else read from its camera notes. */
export function transitionOf(scene: StoryScene, shot?: { transition?: Transition }): Transition {
  if (shot?.transition) return shot.transition;
  // "No black, no title card" is not a fade, and how a scene ends ("fade out at the end") is not how it opens.
  const t = scene.camera.transition.toLowerCase().replace(/\b(no|not|without|never)\s+[a-z-]+/g, '').replace(/\b(fades?|dissolves?)\s+(out|to black)\b[^,;.]*/g, '');
  if (/iris|circle/.test(t)) return 'iris';
  if (/clock/.test(t)) return 'clock';
  if (/wipe/.test(t)) return 'wipe';
  if (/whip|swish|swipe/.test(t)) return 'whip';
  if (/slide/.test(t)) return 'slide';
  if (/punch|zoom|smash|push/.test(t)) return 'punch';
  // A dissolve mixes the two shots; a fade goes through the dark between them.
  if (/dissolve|cross-?fade|\bmix/.test(t)) return 'dissolve';
  if (/fade|black/.test(t)) return 'fade';
  return 'cut';
}

/**
 * How a thing's helper animates itself, so every scene animates it the same way: its entrance, its change from one
 * state to another, and its own motion. The scene says when (from its beats); the helper says how.
 */
export const HELPER_MOTION = `- o.in, 0..1 (default 1): its entrance, the way this look brings a thing in (say a fineliner outline drawing on, then the marker fill flooding in); at 0 nothing is drawn, at 1 it is whole.
- o.from and o.k, 0..1 (default 1): its change from state o.from to o.state, the way this thing changes (clamps closing, a gauge filling, a colour washing over); at k = 0 it is drawn as o.from, at 1 as o.state.
- o.t, seconds: its own continuous motion (dials turning, flow, a pulse); with o.t left out it is still, so a scene holds it still by not passing it.`;

/** What a scene is told about the helpers' own animation: drive it from the beats, never animate the thing itself. */
/**
 * The system prompt of a run's scene and cut calls in a look: the rules, then the look's style. It is the same for every
 * scene of the look, so a provider's prompt cache reads it after the first call rather than every call writing it anew
 * (the style was most of every request). The request then says where it is (sharedStyle).
 */
export function sceneSystem(style: string): string {
  return `${ANIMATIC_SYSTEM}\n\nTHE VIDEO'S STYLE\nEvery scene runs on this style, loaded before its code: use its P, LOOK and helpers. ${DRIVE_HELPERS}\n\`\`\`js\n${promptStyle(style)}\n\`\`\``;
}
const SHARED_STYLE = 'It is in the system prompt (THE VIDEO\'S STYLE), loaded before your code: use its P, LOOK and helpers.';
/** A system prompt made by sceneSystem: the one a look's scene and cut calls share. */
export const sharesStyle = (system: string) => system.startsWith(`${ANIMATIC_SYSTEM}\n\nTHE VIDEO'S STYLE\n`);

export const DRIVE_HELPERS = 'Where a helper takes o.in (its entrance, 0..1), o.from with o.k (its change from one state to o.state, 0..1) or o.t (its own motion), drive those from the scene\'s time instead of animating the thing yourself, so it enters and changes the way it does in every scene: { in: seg(s, 1.2, 1.8) }, { from: \'idle\', state: \'active\', k: seg(s, 4, 4.6) }, { t: s }. Leave o.t out over a hold, so it is still.';

/**
 * The motion kit, as JavaScript every animatic is compiled with. No backticks in it: it is a template string.
 * It draws with the style's palette P and calls the style's background(c, s).
 */
export const ANIMATIC_KIT = `const W = 1600, H = 900;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
// Voice sync (src/storyboard/sync.ts): a scene whose code sets __sync plays each animation in the window its sync gives
// it, found by the window it was drawn in, in scene seconds (a call on a clock of its own, s - t, by that clock's
// offset). __now is the scene's time, set before it draws. Without __sync every helper is as it always was.
let __sync = null, __now = 0;
const __seg0 = (s, a, b) => b > a ? clamp((s - a) / (b - a)) : s >= a ? 1 : 0;
function __warp(s, a, b) {
  if (__sync === null) return s;
  const o = __now - s, w = __sync.get(Math.round((a + o) * 1000) + ',' + Math.round((b + o) * 1000));
  if (!w) return s;
  const a1 = w[0] - o, b1 = w[1] - o;
  return s <= a1 ? a + s - a1 : s >= b1 ? b + s - b1 : a + (s - a1) * (b - a) / (b1 - a1);
}
const seg = (s, a, b) => __seg0(__warp(s, a, b), a, b);
const since = (s, t, t1 = t) => __warp(s, t, t1) - t;
const lerp = (a, b, p) => a + (b - a) * p;
const ein = p => p * p * p;
const eout = p => 1 - Math.pow(1 - p, 3);
const eio = p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
const expo = p => p >= 1 ? 1 : 1 - Math.pow(2, -10 * p);
const bout = p => { const k = 1.70158; return 1 + (k + 1) * Math.pow(p - 1, 3) + k * Math.pow(p - 1, 2); };
const elastic = p => p <= 0 ? 0 : p >= 1 ? 1 : Math.pow(2, -10 * p) * Math.sin((p * 10 - .75) * 2 * Math.PI / 3) + 1;
const pop = (s, t, d = .35) => { const u = __warp(s, t, t + d); return u < t ? 0 : bout(__seg0(u, t, t + d)); };
const fade = (s, t, d = .3) => 1 - seg(s, t, t + d);
const land = (s, t, k = .2) => { const u = __warp(s, t, t + .5); return u < t ? 0 : k * Math.exp(-(u - t) * 9) * Math.cos((u - t) * 24); };
const shake = (s, t, amp = 14, d = .3) => { const u = __warp(s, t, t + d); return u < t || u > t + d ? 0 : amp * (1 - (u - t) / d) * Math.sin((u - t) * 70); };
const count = (s, t0, t1, from, to) => Math.round(lerp(from, to, eio(seg(s, t0, t1))));
// A physical spring (src/sg/spring.ts has the same formulas). Declared as functions, so a style's own
// function of the same name replaces them instead of failing to compile.
const __SPRINGS = { smooth: { damping: 200 }, snappy: { damping: 20, stiffness: 200 }, bouncy: { damping: 8 }, heavy: { damping: 15, stiffness: 80, mass: 2 } };
function __spr(o) {
  const q = o && typeof o === 'object' ? o : {}, b = __SPRINGS[typeof o === 'string' ? o : q.preset] || {};
  const pos = (v, f) => typeof v === 'number' && v > 0 && isFinite(v) ? v : f;
  return { c: pos(q.damping, pos(b.damping, 10)), k: pos(q.stiffness, pos(b.stiffness, 100)), m: pos(q.mass, pos(b.mass, 1)), dur: pos(q.dur, 0), from: typeof q.from === 'number' ? q.from : 0, to: typeof q.to === 'number' ? q.to : 1, clamp: !!(q.clamp || q.overshootClamping) };
}
function __springX(e, q) {
  if (!(e > 0)) return 0;
  const w0 = Math.sqrt(q.k / q.m), z = q.c / (2 * Math.sqrt(q.k * q.m));
  if (z < 1) { const w1 = w0 * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w0 * e) * (Math.cos(w1 * e) + z * w0 / w1 * Math.sin(w1 * e)); }
  return 1 - Math.exp(-w0 * e) * (1 + w0 * e);
}
const __settled = new Map();
function measureSpring(o) {
  const q = __spr(o), key = q.c + '|' + q.k + '|' + q.m;
  if (__settled.has(key)) return __settled.get(key);
  const w0 = Math.sqrt(q.k / q.m), z = q.c / (2 * Math.sqrt(q.k * q.m)), dt = 1 / 240;
  const end = Math.min(60, z < 1 ? Math.log(1 / (.005 * Math.sqrt(1 - z * z))) / (z * w0) : 60);
  let last = 0;
  for (let e = dt; e <= end; e += dt) { if (Math.abs(1 - __springX(e, q)) >= .005) last = e; else if (z >= 1) break; }
  const r = Math.round((last + dt) * 1000) / 1000;
  __settled.set(key, r);
  return r;
}
function spring(s, t, o) {
  const q = __spr(o);
  if (__sync !== null) s = __warp(s, t, t + (q.dur || measureSpring(o)));
  if (!(s > t)) return q.from;
  let e = s - t;
  if (q.dur) { if (e >= q.dur) return q.to; e *= measureSpring(o) / q.dur; }
  const x = __springX(e, q);
  return lerp(q.from, q.to, q.clamp ? Math.min(1, x) : x);
}
function hash(a, b = 0) { let n = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); n ^= n >>> 16; return (n >>> 0) / 4294967296; }
// Inspect: a drawn part and where it lands, as fractions of the canvas, through every transform in effect.
function __node(c, type, x, y, w, h, label) {
  const tree = globalThis.__TREE;
  if (!tree || !(c.globalAlpha > 0)) return;
  const m = c.getTransform(), xs = [], ys = [];
  for (const [px, py] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) { xs.push(m.a * px + m.c * py + m.e); ys.push(m.b * px + m.d * py + m.f); }
  const cw = c.canvas.width, ch = c.canvas.height, x0 = Math.min(...xs), y0 = Math.min(...ys);
  tree.push({ type, label: label == null ? '' : String(label), bounds: [x0 / cw, y0 / ch, (Math.max(...xs) - x0) / cw, (Math.max(...ys) - y0) / ch] });
}
const __L0 = {};
function __look() { try { return typeof LOOK === 'undefined' || !LOOK ? __L0 : LOOK; } catch (e) { return __L0; } }
function __shadow(dy) { const o = __look().shadow; return o === false || o === 0 ? null : Array.isArray(o) ? o : [0, dy]; }
function __ink(c) { const l = __look().line; if (!l) return; c.strokeStyle = l.col || P.ink; c.lineWidth = l.lw || 4; c.lineJoin = 'round'; c.stroke(); }
const FD = (size, weight) => (weight ?? __look().weight ?? 800) + ' ' + size + 'px ' + (__look().font || '"Archivo Variable", Archivo, "Arial Black", sans-serif');
const FM = (size, weight = 600) => weight + ' ' + size + 'px ' + (__look().mono || '"JetBrains Mono", Menlo, monospace');
function rr(c, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function qpt(x0, y0, x1, y1, h, p) { const mx = (x0 + x1) / 2, my = Math.min(y0, y1) - h; return [(1 - p) * (1 - p) * x0 + 2 * (1 - p) * p * mx + p * p * x1, (1 - p) * (1 - p) * y0 + 2 * (1 - p) * p * my + p * p * y1]; }
function flash(c, a, col = '#fff') { if (a <= 0) return; c.save(); c.globalAlpha = Math.min(1, a); c.fillStyle = col; c.fillRect(0, 0, W, H); c.restore(); }
function box(c, x, y, w, h, o = {}) {
  const { fill = P.ink, label = null, txt = P.ind, fs = null, font = FD, sc = 1, sx = 1, sq = 0, rot = 0, a = 1, r = __look().r ?? 16, shadow = true, outline = null, lw = 5, dash = false } = o;
  if (a <= 0 || sc <= 0) return;
  c.save(); c.globalAlpha *= Math.min(1, a); c.translate(x, y); c.rotate(rot); c.scale(sc * sx * (1 + sq), sc * (1 - sq));
  __node(c, 'box', -w / 2, -h / 2, w, h, label);
  const R = Math.max(0, Math.min(r, w / 2, h / 2));
  if (dash) { c.setLineDash([12, 10]); c.strokeStyle = P.muted; c.lineWidth = 4; rr(c, -w / 2, -h / 2, w, h, R); c.stroke(); c.restore(); return; }
  const so = shadow && __shadow(Math.min(8, h * .07));
  if (so) { c.fillStyle = P.shadow; rr(c, -w / 2 + so[0], -h / 2 + so[1], w, h, R); c.fill(); }
  c.fillStyle = fill; rr(c, -w / 2, -h / 2, w, h, R); c.fill(); __ink(c);
  if (outline) { c.strokeStyle = outline; c.lineWidth = lw; rr(c, -w / 2 - lw - 2, -h / 2 - lw - 2, w + 2 * lw + 4, h + 2 * lw + 4, R + lw); c.stroke(); }
  if (label != null && w > 10) { c.fillStyle = txt; c.font = font(fs || Math.min(w * .46, h * .5, 62)); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(label), 0, h * .03); }
  c.restore();
}
// The video's own pictures (its assets: logos, photos), which the page loads before it draws: __ASSETS[id] is
// {img, w, h, tint(col)}. Until one has loaded, and in the sandbox that checks the code, a labelled frame stands in.
// A clip's img is a sheet of its frames ({clip: {frames, cols, fps}}, w × h each): o.at, seconds into it, picks the
// frame, and past either end it holds its first or last.
// A sliced photo's planes (tools/motion/photo_planes.py), back to front, over the photo drawn whole: each stands
// depth × its width apart in depth (the middle on the paper, the back behind, the front before it) and is seen from
// the frame's centre, so as the picture moves across the frame (the camera pans, the print drifts) the front slides
// against the back, never further than the slicer filled in behind it. Where the drawing sits in the frame is read off
// the canvas's transform: the frame's centre in the picture's own px.
function __planes(c, planes, dw, dh, depth) {
  const m = c.getTransform && c.getTransform();
  if (!m || !m.inverse || !c.canvas) return;
  const k = Math.hypot(m.a, m.b) || 1, eye = m.inverse().transformPoint({ x: c.canvas.width / 2, y: c.canvas.height / 2 });
  const D = .76 * Math.hypot(c.canvas.width, c.canvas.height) / k, z0 = depth * dw, lim = .045 * dw;
  c.save(); c.beginPath(); c.rect(-dw / 2, -dh / 2, dw, dh); c.clip();
  for (const p of planes) {
    const z = (.5 - p.depth) * 2 * z0, s = D / Math.max(1, D + z);
    let dx = (1 - s) * eye.x, dy = (1 - s) * eye.y;
    const l = Math.hypot(dx, dy);
    if (l > lim) { dx *= lim / l; dy *= lim / l; }
    c.drawImage(p.img, -dw / 2 + dx, -dh / 2 + dy, dw, dh);
  }
  c.restore();
}
function pic(c, id, x, y, w, h, o = {}) {
  const { a = 1, sc = 1, rot = 0, fit = 'contain', tint = null, r = 0, at = 0 } = o;
  if (a <= 0 || sc <= 0 || !(w > 0) || !(h > 0)) return;
  const it = (globalThis.__ASSETS || {})[id];
  c.save(); c.globalAlpha *= Math.min(1, a); c.translate(x, y); c.rotate(rot); c.scale(sc, sc);
  __node(c, 'pic', -w / 2, -h / 2, w, h, id);
  if (it && it.img) {
    const k = fit === 'cover' ? Math.max(w / it.w, h / it.h) : Math.min(w / it.w, h / it.h), dw = it.w * k, dh = it.h * k;
    if (fit === 'cover' || r > 0) { rr(c, -w / 2, -h / 2, w, h, r); c.clip(); }
    if (it.clip) {
      const f = Math.max(0, Math.min(it.clip.frames - 1, Math.floor(at * it.clip.fps + 1e-6)));
      c.drawImage(it.img, (f % it.clip.cols) * it.w, Math.floor(f / it.clip.cols) * it.h, it.w, it.h, -dw / 2, -dh / 2, dw, dh);
    } else {
      c.drawImage(tint && it.tint ? it.tint(tint) : it.img, -dw / 2, -dh / 2, dw, dh);
      if (it.planes && !tint && o.depth !== 0) __planes(c, it.planes, dw, dh, o.depth ?? .04);
    }
  } else {
    c.setLineDash([10, 8]); c.strokeStyle = P.muted; c.lineWidth = 3; rr(c, -w / 2, -h / 2, w, h, Math.min(14, w / 4, h / 4)); c.stroke(); c.setLineDash([]);
    c.fillStyle = P.muted; c.font = FM(Math.max(10, Math.min(22, w / 10))); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(id), 0, 0);
  }
  c.restore();
}
function dot(c, x, y, r, o = {}) {
  const { fill = P.ink, a = 1, shadow = true, outline = null, lw = 4 } = o;
  if (a <= 0 || !(r > 0)) return;
  c.save(); c.globalAlpha *= Math.min(1, a);
  __node(c, 'dot', x - r, y - r, r * 2, r * 2);
  const so = shadow && __shadow(Math.min(8, r * .12));
  if (so) { c.fillStyle = P.shadow; c.beginPath(); c.arc(x + so[0], y + so[1], r, 0, Math.PI * 2); c.fill(); }
  c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); __ink(c);
  if (outline) { c.strokeStyle = outline; c.lineWidth = lw; c.beginPath(); c.arc(x, y, r + lw + 2, 0, Math.PI * 2); c.stroke(); }
  c.restore();
}
function kin(c, text, x, y, s, t0, o = {}) {
  const { size = 64, col = P.ink, align = 'center', hl = [], hlCol = P.accent, out = Infinity, stagger = .07, plate = false } = o;
  if (__warp(s, t0, t0 + .3) < t0 || __warp(s, out, out + .25) > out + .25) return;
  const words = String(text).split(' ');
  c.save(); c.font = FD(size); c.textBaseline = 'middle'; c.textAlign = 'center';
  const ga = c.globalAlpha, sp = size * .3, ws = words.map(w => c.measureText(w).width), tot = ws.reduce((a, b) => a + b, 0) + sp * (words.length - 1);
  let xx = align === 'center' ? x - tot / 2 : align === 'right' ? x - tot : x;
  __node(c, 'text', xx, y - size * .78, tot, size * 1.56, text);
  const oa = 1 - seg(s, out, out + .25);
  if (plate) { c.globalAlpha = ga * seg(s, t0, t0 + .2) * oa * .9; c.fillStyle = P.deep; rr(c, xx - 28, y - size * .78, tot + 56, size * 1.56, Math.min(18, __look().r ?? 18)); c.fill(); }
  words.forEach((w, k) => {
    const ts = t0 + k * stagger, p = seg(s, ts, ts + .3);
    if (p > 0) {
      const k2 = bout(p) * (.6 + .4 * oa);
      c.save(); c.translate(xx + ws[k] / 2, y + (1 - Math.min(1, p * 1.4)) * 20); c.scale(k2, k2); c.globalAlpha = ga * Math.min(1, p * 3) * oa;
      if (hl.includes(k)) { c.fillStyle = hlCol; rr(c, -ws[k] / 2 - 12, -size * .6, ws[k] + 24, size * 1.14, Math.min(12, __look().r ?? 12)); c.fill(); c.fillStyle = P.ind; } else c.fillStyle = col;
      c.fillText(w, 0, size * .04); c.restore();
    }
    xx += ws[k] + sp;
  });
  c.restore();
}
function typeOn(c, text, x, y, s, t0, o = {}) {
  const { size = 34, col = P.ink, cps = 28, mono = true, align = 'left', caret = true, weight } = o;
  text = String(text);
  const u = __warp(s, t0, t0 + text.length / cps);
  if (u < t0) return;
  const n = Math.min(text.length, Math.floor((u - t0) * cps)), shown = text.slice(0, n);
  c.save(); c.font = (mono ? FM : FD)(size, weight); c.fillStyle = col; c.textAlign = align; c.textBaseline = 'middle';
  const tw = c.measureText(text).width;
  __node(c, 'text', align === 'center' ? x - tw / 2 : align === 'right' ? x - tw : x, y - size * .6, tw, size * 1.2, text);
  c.fillText(shown, x, y);
  // The caret leads the typing, then fades once the line is typed: a hold stays still, so it never blinks.
  const ca = n < text.length ? 1 : fade(s, t0 + text.length / cps, .3);
  if (caret && ca > 0) {
    const w = c.measureText(shown).width, at = align === 'left' ? x + w + 4 : align === 'right' ? x + 4 : x + w / 2 + 4;
    c.globalAlpha *= ca; c.fillRect(at, y - size * .5, size * .08 + 2, size);
  }
  c.restore();
}
function pill(c, text, x, y, sc, o = {}) {
  if (!(sc > 0)) return;
  const { fill = P.ink, txt = P.ind, size = 30, rot = 0, font = FM, align = 'center', a = 1 } = o;
  text = String(text);
  c.save(); c.globalAlpha *= Math.min(1, a); c.font = font(size);
  const w = c.measureText(text).width + size * 1.3, h = size * 1.8, x0 = align === 'right' ? -w : align === 'left' ? 0 : -w / 2, R = Math.min(h / 2, __look().r ?? h), so = __shadow(6);
  c.translate(x, y); c.rotate(rot); c.scale(sc, sc);
  __node(c, 'pill', x0, -h / 2, w, h, text);
  if (so) { c.fillStyle = P.shadow; rr(c, x0 + so[0], -h / 2 + so[1], w, h, R); c.fill(); }
  c.fillStyle = fill; rr(c, x0, -h / 2, w, h, R); c.fill(); __ink(c);
  c.fillStyle = txt; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, x0 + w / 2, 2);
  c.restore();
}
function arrow(c, x0, y0, x1, y1, p, o = {}) {
  const { col = P.accent, lw = 6, head = true, dash = null, bend = 0 } = o;
  if (!(p > 0)) return;
  p = Math.min(1, p);
  const mx = (x0 + x1) / 2 - (y1 - y0) * bend, my = (y0 + y1) / 2 + (x1 - x0) * bend;
  const at = t => [(1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * mx + t * t * x1, (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * my + t * t * y1];
  { const e = at(p), ax = Math.min(x0, e[0]), ay = Math.min(y0, e[1]); __node(c, 'arrow', ax - lw, ay - lw, Math.abs(e[0] - x0) + 2 * lw, Math.abs(e[1] - y0) + 2 * lw); }
  c.save(); c.strokeStyle = col; c.fillStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.lineJoin = 'round';
  if (dash) c.setLineDash(dash);
  c.beginPath(); c.moveTo(x0, y0);
  for (let i = 1; i <= 24; i++) { const q = at(p * i / 24); c.lineTo(q[0], q[1]); }
  c.stroke(); c.setLineDash([]);
  if (head) {
    const q = at(p), b = at(Math.max(0, p - .02)), an = Math.atan2(q[1] - b[1], q[0] - b[0]), L = lw * 3.2;
    c.beginPath(); c.moveTo(q[0] + Math.cos(an) * lw, q[1] + Math.sin(an) * lw); c.lineTo(q[0] - L * Math.cos(an - .5), q[1] - L * Math.sin(an - .5)); c.lineTo(q[0] - L * Math.cos(an + .5), q[1] - L * Math.sin(an + .5)); c.closePath(); c.fill();
  }
  c.restore();
}
function trace(c, x, y, w, h, r, p, col = P.accent, lw = 5) { if (!(p > 0)) return; const L = 2 * (Math.abs(w) + Math.abs(h)); c.save(); c.strokeStyle = col; c.lineWidth = lw; c.setLineDash([L * Math.min(1, p), L]); rr(c, x, y, w, h, r); c.stroke(); c.restore(); }
function ring(c, x, y, r, p, o = {}) {
  const { col = P.accent, lw = 8, from = -Math.PI / 2, track = null } = o;
  if (!(r > 0)) return;
  c.save(); c.lineCap = 'round'; c.lineWidth = lw;
  if (track) { c.strokeStyle = track; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.stroke(); }
  if (p > 0) { c.strokeStyle = col; c.beginPath(); c.arc(x, y, r, from, from + Math.PI * 2 * Math.min(1, p)); c.stroke(); }
  c.restore();
}
function tick(c, x, y, sc, col = P.accent) {
  if (!(sc > 0)) return;
  const so = __shadow(6);
  c.save(); c.translate(x, y); c.scale(sc, sc); c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = 18;
  for (const [dx, dy, k] of so ? [[so[0], so[1], P.shadow], [0, 0, col]] : [[0, 0, col]]) { c.strokeStyle = k; c.beginPath(); c.moveTo(-34 + dx, dy); c.lineTo(-10 + dx, 26 + dy); c.lineTo(36 + dx, -28 + dy); c.stroke(); }
  c.restore();
}
function cross(c, x, y, sc, col = P.warn) {
  if (!(sc > 0)) return;
  const so = __shadow(6);
  c.save(); c.translate(x, y); c.rotate(-.12); c.scale(sc, sc); c.lineCap = 'round'; c.lineWidth = 22;
  for (const [dx, dy, k] of so ? [[so[0], so[1], P.shadow], [0, 0, col]] : [[0, 0, col]]) { c.strokeStyle = k; c.beginPath(); c.moveTo(-40 + dx, -40 + dy); c.lineTo(40 + dx, 40 + dy); c.moveTo(40 + dx, -40 + dy); c.lineTo(-40 + dx, 40 + dy); c.stroke(); }
  c.restore();
}
function burst(c, x, y, s, t0, o = {}) {
  const { col = P.ink, n = 10, r = 70 } = o, p = seg(s, t0, t0 + .4);
  if (p <= 0 || p >= 1) return;
  c.save(); c.strokeStyle = col; c.lineCap = 'round'; c.lineWidth = 7 * (1 - p) + 1;
  for (let k = 0; k < n; k++) { const an = k / n * Math.PI * 2 + .3, r0 = r * (.55 + eout(p) * .9), r1 = r0 + 34 * (1 - p); c.beginPath(); c.moveTo(x + Math.cos(an) * r0, y + Math.sin(an) * r0); c.lineTo(x + Math.cos(an) * r1, y + Math.sin(an) * r1); c.stroke(); }
  c.restore();
}
function streaks(c, x, y, dir, a, o = {}) {
  const { len = 180, col = P.ink } = o;
  if (!(a > 0)) return;
  c.save(); c.globalAlpha *= Math.min(1, a) * .6; c.strokeStyle = col; c.lineCap = 'round'; c.lineWidth = 5;
  [-22, 0, 22].forEach((off, k) => { const l = len * (k === 1 ? 1 : .65); c.beginPath(); c.moveTo(x - dir * 20, y + off); c.lineTo(x - dir * (20 + l), y + off); c.stroke(); });
  c.restore();
}
function camera(c, s, keys) {
  if (!keys || !keys.length) return;
  let x = keys[0][1], y = keys[0][2], z = keys[0][3] ?? 1;
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1], b = keys[i];
    const q = seg(s, a[0], b[0]);
    if (__sync === null ? s <= a[0] : q <= 0) break;
    const p = eio(q);
    x = lerp(a[1], b[1], p); y = lerp(a[2], b[2], p); z = lerp(a[3] ?? 1, b[3] ?? 1, p);
  }
  c.translate(W / 2, H / 2); c.scale(z, z); c.translate(-x, -y);
}
function dots(c, s, o = {}) {
  const { col = P.dim, gap = 50, size = 4, drift = 10 } = o, off = (s * drift) % gap;
  c.fillStyle = col;
  for (let x = -gap + off; x < W + gap; x += gap) for (let y = -gap + off * .6; y < H + gap; y += gap) c.fillRect(x - size / 2, y - size / 2, size, size);
}
function vignette(c, k = .5) {
  const g = c.createRadialGradient(W / 2, H / 2, H * .3, W / 2, H / 2, W * .75);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,' + clamp(k) + ')');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
}
const __tex = new Map();
function __tile(kind, col, size, gap, density, lw) {
  const T = kind === 'grain' ? 256 : Math.max(3, Math.round(gap)), cv = new OffscreenCanvas(T, T), x = cv.getContext('2d');
  x.fillStyle = col; x.strokeStyle = col;
  if (kind === 'grain') {
    const n = Math.round(T * T * clamp(density) / Math.max(1, size * size));
    for (let i = 0; i < n; i++) { x.globalAlpha = .35 + .65 * hash(i, 31); x.fillRect(Math.floor(hash(i, 1) * T), Math.floor(hash(i, 2) * T), size, size); }
  } else if (kind === 'halftone') {
    const r = T * Math.sqrt(clamp(density) / (2 * Math.PI));
    for (const [cx, cy] of [[T / 2, T / 2], [0, 0], [T, 0], [0, T], [T, T]]) { x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill(); }
  } else {
    x.lineWidth = lw; x.lineCap = 'square';
    for (const k of [-1, 0, 1]) { x.beginPath(); x.moveTo(k * T, T); x.lineTo(k * T + T, 0); x.stroke(); }
  }
  return x.createPattern(cv, 'repeat');
}
function texture(kind, o = {}) {
  const { col = P.ink, size = 2, gap = 10, density = .35, lw = 2, angle = 0 } = o;
  const key = [kind, col, size, gap, density, lw, angle].join('|');
  if (!__tex.has(key)) {
    let made = null;
    // Patterns need a canvas to draw the tile on; where there is none (the code check), fills are clear.
    if (typeof OffscreenCanvas === 'function') {
      try { made = __tile(kind, col, size, gap, density, lw); if (made && angle && typeof DOMMatrix === 'function') made.setTransform(new DOMMatrix().rotateSelf(angle)); } catch (e) { made = null; }
    }
    if (__tex.size > 64) __tex.clear();
    __tex.set(key, made || 'rgba(0,0,0,0)');
  }
  return __tex.get(key);
}
function grain(c, s, o = {}) {
  const { amount = .12, col = P.ink, size = 2, density = .35, boil = 12, mode = 'multiply' } = o;
  if (!(amount > 0)) return;
  const k = Math.floor(s * boil), dx = Math.floor(hash(k, 3) * 256), dy = Math.floor(hash(k, 4) * 256);
  c.save(); c.globalAlpha *= Math.min(1, amount); c.globalCompositeOperation = mode; c.fillStyle = texture('grain', { col, size, density });
  c.translate(-dx, -dy); c.fillRect(dx, dy, W, H); c.restore();
}
// A scene opens on its transition. Given the previous scene's last frame (prev, an image of the whole frame), a
// wipe, iris, clock, whip, slide or dissolve shows it where this scene has not arrived yet; without it, the deep
// colour is under the scene.
function __frame(c, s, d, given, draw, prev) {
  // a transition is its kind, at the kit's length for it, or {kind, length} at a length of its own
  const tr = given && typeof given === 'object' ? given.kind : given;
  const p = seg(s, 0, given && typeof given === 'object' && given.length > 0 ? given.length : tr === 'fade' ? .6 : tr === 'zoom' ? .9 : tr === 'dissolve' || tr === 'slide' || tr === 'clock' ? .5 : .32), on = p < 1;
  const join = on && !!prev && (tr === 'iris' || tr === 'wipe' || tr === 'clock' || tr === 'whip' || tr === 'slide' || tr === 'dissolve' || tr === 'zoom');
  // a zoom: where it dives (the scene before's frame px), how far, and the point that point travels to (the centre)
  const zat = (given && typeof given === 'object' && given.at) || [W / 2, H / 2], zs = (given && typeof given === 'object' && given.scale) || 6, ze = eio(p);
  const zx = lerp(zat[0], W / 2, ze), zy = lerp(zat[1], H / 2, ze);
  const ri = lerp(0, 960, eout(p)), xw = W * eout(p), sweep = eio(p) * Math.PI * 2;
  const ox = !on ? 0 : tr === 'whip' ? (1 - expo(p)) * (join ? W : 760) : tr === 'slide' ? (1 - eio(p)) * W : 0;
  c.fillStyle = P.deep; c.fillRect(0, 0, W, H);
  c.save();
  if (on && !join && tr === 'iris') { c.beginPath(); c.arc(W / 2, H / 2, ri, 0, Math.PI * 2); c.clip(); }
  if (on && !join && tr === 'wipe') { c.beginPath(); c.rect(0, 0, xw, H); c.clip(); }
  if (on && !join && tr === 'clock') { c.beginPath(); c.moveTo(W / 2, H / 2); c.arc(W / 2, H / 2, 1000, -Math.PI / 2, -Math.PI / 2 + sweep); c.closePath(); c.clip(); }
  if (ox) c.translate(ox, 0);
  if (on && tr === 'punch') { const z = lerp(1.25, 1, eout(p)); c.translate(W / 2, H / 2); c.scale(z, z); c.translate(-W / 2, -H / 2); }
  if (on && tr === 'zoom') { const z = Math.pow(zs, ze - 1); c.translate(zx, zy); c.scale(z, z); c.translate(-W / 2, -H / 2); }
  c.save(); background(c, s); c.restore();
  c.save(); draw(c, s, d); c.restore();
  c.restore();
  const fin = () => { if (typeof overlay === 'function') { c.save(); overlay(c, s); c.restore(); } };
  // The previous frame already has its finish, so this scene's goes on first and the previous frame over it.
  if (join) {
    fin();
    c.save(); c.beginPath();
    if (tr === 'iris') { c.rect(0, 0, W, H); c.moveTo(W / 2 + ri, H / 2); c.arc(W / 2, H / 2, ri, 0, Math.PI * 2); c.clip('evenodd'); }
    if (tr === 'wipe') { c.rect(xw, 0, W - xw, H); c.clip(); }
    if (tr === 'clock') { c.moveTo(W / 2, H / 2); c.arc(W / 2, H / 2, 1000, -Math.PI / 2 + sweep, Math.PI * 1.5); c.closePath(); c.clip(); }
    if (tr === 'whip' || tr === 'slide') c.translate(ox - W, 0);
    if (tr === 'dissolve') c.globalAlpha = 1 - eio(p);
    if (tr === 'zoom') { const z = Math.pow(zs, ze); c.globalAlpha = 1 - clamp((ze - .3) / .55); c.translate(zx, zy); c.scale(z, z); c.translate(-zat[0], -zat[1]); }
    c.drawImage(prev, 0, 0, W, H);
    c.restore();
  }
  if (on && tr === 'whip') { c.save(); c.globalAlpha = (1 - p) * .7; c.strokeStyle = P.ink; c.lineCap = 'round'; for (let k = 0; k < 14; k++) { const y = hash(k, 9) * H, l = 200 + hash(k, 8) * 500, x = hash(k, 7) * W; c.lineWidth = 3 + hash(k, 6) * 6; c.beginPath(); c.moveTo(x, y); c.lineTo(x + l, y); c.stroke(); } c.restore(); }
  if (on && tr === 'punch') flash(c, .3 * (1 - p));
  if (on && tr === 'iris') { c.save(); c.strokeStyle = P.accent; c.lineWidth = 14 * (1 - p) + 2; c.beginPath(); c.arc(W / 2, H / 2, ri, 0, Math.PI * 2); c.stroke(); c.restore(); }
  // Through the deep colour: a fade, and a dissolve with no previous scene to mix with.
  if ((tr === 'fade' || tr === 'dissolve') && !join) { const a = 1 - p; if (a > 0) { c.save(); c.globalAlpha = a; c.fillStyle = P.deep; c.fillRect(0, 0, W, H); c.restore(); } }
  if (!join) fin();
}` + FIGURE_KIT;

/** What compiling a scene gives: the scene with its background and transition, and its parts on their own. */
export interface AnimaticScene {
  /** `prev`, the previous scene's last frame, shows through the transition in; without it the deep colour does. */
  frame(c: CanvasRenderingContext2D, s: number, d: number, prev?: CanvasImageSource | null): void;
  draw(c: CanvasRenderingContext2D, s: number, d: number): void;
  background(c: CanvasRenderingContext2D, s: number): void;
  palette: Record<string, unknown>;
}

const lineCount = (text: string) => text.split('\n').length;

/**
 * A scene as the body of a function that returns an AnimaticScene: the kit, the style, then the scene's code in a
 * scope of its own. `style` and `code` are the first lines of each, to tell an error's line back to its author.
 */
export function animaticSource(style: string, code: string, transition: Transition) {
  const head = `"use strict";\n${ANIMATIC_KIT}\n`;
  const mid = '\nconst __draw = (function () {\n';
  const source = `${head}${style}${mid}${code}\n;return typeof draw === 'function' ? draw : null;\n})();\n`
    + `if (!__draw) throw new Error('The scene defines no function draw(c, s, d).');\n`
    // The scene's time is kept for the voice sync (__warp) before each draw.
    + `return { draw: function (c, s, d) { __now = s; return __draw(c, s, d); }, background: background, palette: P, frame: function (c, s, d, prev) { __now = s; __frame(c, s, d, ${JSON.stringify(transition)}, __draw, prev); } };`;
  const styleLine = lineCount(head);
  // `mid` starts by ending the style's last line.
  return { source, styleLine, codeLine: styleLine + lineCount(style) + lineCount(mid) - 2 };
}

/**
 * The code in a reply: its longest fenced block, the rest of a block that was cut off, the code in a JSON reply
 * ({"code": "…"}, as a model told to answer in JSON sends it), or the whole reply.
 */
export function extractCode(text: string): string {
  const blocks = [...text.matchAll(/```[a-zA-Z]*[^\n]*\n([\s\S]*?)```/g)].map(m => m[1]);
  if (blocks.length) return blocks.sort((a, b) => b.length - a.length)[0].trim();
  const open = /```[a-zA-Z]*[^\n]*\n([\s\S]*)$/.exec(text);
  if (open) return open[1].trim();
  try {
    const json = JSON.parse(text.trim()) as unknown;
    const code = typeof json === 'string' ? json : json && typeof json === 'object' ? Object.values(json).filter((v): v is string => typeof v === 'string').sort((a, b) => b.length - a.length)[0] : undefined;
    if (code) return extractCode(code);
  } catch { /* not JSON: the reply is the code */ }
  return text.trim();
}

export const ANIMATIC_SYSTEM = `You produce an accepted visual explanation in its chosen art direction, using the HTML Canvas 2D API. The storyboard decides what the viewer learns, what is shown, its exact words, and when each event happens. The art direction decides how it is depicted. Preserve the narration, counts, order, values, attention targets, holds and every scene's "Must keep" constraints. Do not add a hook, payoff, label, sound hit or decorative event.

The look is the style's. While the video is blocked out, that is a plain schematic mock: neutral greys, the colour language as the only colour, labelled shapes. Once it is produced in an art direction (a print, a paper cut-out, an ink drawing, a toon or anything else), every frame is drawn in that look: its palette and nothing else (but the colours of a chapter's theme, where the scene's request gives one), its line, its texture, its type.

THE CANVAS
- 1600 × 900, origin top left. Title safe is x 80–1520, y 45–855: keep type inside it.
- A scene is drawn by function draw(c, s, d): c is the CanvasRenderingContext2D, s the seconds into the scene (0 ≤ s ≤ d), d the scene's length in seconds.
- draw is called for any s in any order (the timeline is scrubbed back and forth, and frames are exported out of order), so it is a pure function of s: no state kept between calls, no Date, no Math.random (use hash(a, b)), no timers, no promises, no DOM, no images of your own (the video's pictures are drawn with pic()), no fetch, no getImageData. Textures come from the kit's texture() and grain().
- The background and the scene's transition in are drawn for you before draw runs, and draw runs inside c.save()/c.restore(). Do not clear the canvas or repaint the whole backdrop unless the scene's world changes.
- The transition in comes from the storyboard and is drawn for you over the scene's first 0.3–0.6 s: cut; fade (up from the deep colour); dissolve (the previous scene's last frame mixes into this one); slide (this scene pushes the previous one out to the left); whip (a fast push with speed lines); wipe (left to right), clock (a clock wipe from 12 o'clock) and iris (a circle opening from the centre), each uncovering this scene over the previous scene's last frame; punch (a zoom in with a flash). Draw the scene's own opening state from s = 0 and let the transition join it to the scene before: never draw the previous scene yourself.
- Fonts: only FD(size, weight) (the display face) and FM(size, weight) (the mono face). The style picks the faces in LOOK, from those the page has: "Archivo Variable" (a grotesque, 100–900 and widths), "DM Sans Variable" (a geometric sans), "Source Serif 4 Variable" (a text serif, italic too), "Roboto Condensed" (700 only), "JetBrains Mono" and "DM Mono" (400 and 500). End a stack with a generic family (sans-serif, serif, monospace).
- Every c.save() has its c.restore(). Radii are never negative. Colours come from P (and a chapter theme's, where given); a key P lacks is undefined and draws nothing.
- Keep a frame under a few thousand drawing calls.

THE KIT (defined before your code: call these, never redefine their names)
Time and numbers
- W = 1600, H = 900; clamp(v, a = 0, b = 1); lerp(a, b, p)
- seg(s, a, b): 0 before a, 1 after b, linear between: the progress of anything happening from a to b
- eases, each 0→1 for p 0→1: ein (accelerates), eout (decelerates), eio (both), expo (snaps to a stop), bout (overshoots, settles), elastic (wobbles in)
- pop(s, t, d = .35): 0 before t, then overshoots to 1 over d: scale things in with it
- fade(s, t, d = .3): 1 before t, 0 after t + d: fade things out with it
- land(s, t, k = .2): a squash that rings out after a landing at t: pass it as sq
- shake(s, t, amp = 14, d = .3): an offset that shakes after an impact at t
- count(s, t0, t1, from, to): a whole number ticking from → to between t0 and t1
- since(s, t, t1 = t): the seconds since t (below 0 before it), for motion that runs on from a moment, such as a loop that starts at t; give the window t..t1 of the animation it belongs to, so it moves with that animation
- spring(s, t, o): 0 before t, then a physical spring toward 1, which overshoots and settles when it is bouncy. o is a preset ('smooth' never overshoots, 'snappy' barely, 'bouncy', 'heavy' slow with weight) or {damping = 10, stiffness = 100, mass = 1, dur, from = 0, to = 1, clamp}; with dur it is fitted to land exactly at t + dur, so it has settled before the next beat or a hold. Drive a scale, a position or a progress with it: box(c, x, y, w, h, {sc: spring(s, 2, 'bouncy')}), lerp(x0, x1, spring(s, 3, {preset: 'snappy', dur: .5}))
- measureSpring(o): the seconds the spring o takes to settle (ignoring dur)
- hash(a, b): a stable pseudo-random number 0–1 for integers a, b
Type
- FD(size, weight = 800), FM(size, weight = 600): font strings for c.font
- kin(c, text, x, y, s, t0, {size = 64, col = P.ink, align = 'center', hl = [], hlCol = P.accent, out = Infinity, stagger = .07, plate = false}): kinetic type whose words pop in one by one from t0; the words at the indexes in hl sit on a coloured plate; it leaves at out
- typeOn(c, text, x, y, s, t0, {size = 34, col = P.ink, cps = 28, mono = true, align = 'left', caret = true}): typed out at cps characters a second behind a caret, which fades once the line is typed
- pill(c, text, x, y, sc, {fill = P.ink, txt = P.ind, size = 30, rot = 0, font = FM, align = 'center', a = 1}): a label on a rounded pill, scaled by sc (0 hides it)
Shapes
- rr(c, x, y, w, h, r): a rounded-rectangle path from its top-left corner x, y (unlike box, which is centred), then c.fill() or c.stroke()
- box(c, x, y, w, h, {fill = P.ink, label, txt = P.ind, fs, font = FD, sc = 1, sx = 1, sq = 0, rot = 0, a = 1, r = LOOK.r, shadow = true, outline, lw = 5, dash = false}): a rounded box centred on x, y with the look's drop shadow and line and an optional label; sc scales it, sx squeezes or flips it, sq squashes it (pass land(...)), outline rings it, dash draws an empty dashed slot
- dot(c, x, y, r, {fill = P.ink, a = 1, shadow = true, outline, lw = 4}): a disc
- arrow(c, x0, y0, x1, y1, p, {col = P.accent, lw = 6, head = true, dash, bend = 0}): an arrow drawing on from x0, y0 towards x1, y1 as p goes 0→1; bend ±0.1–0.4 curves it
- trace(c, x, y, w, h, r, p, col = P.accent, lw = 5): a rounded rectangle's outline from its top-left corner x, y, drawing on as p goes 0→1; to ring a box centred on bx, by, trace from bx - w / 2, by - h / 2
- ring(c, x, y, r, p, {col = P.accent, lw = 8, from = -π/2, track}): a circle drawing on as p goes 0→1; track colours the full circle behind it
- tick(c, x, y, sc, col = P.accent), cross(c, x, y, sc, col = P.warn): a check mark and an X, scaled by sc
- burst(c, x, y, s, t0, {col = P.ink, n = 10, r = 70}): rays bursting out at t0 for 0.4 s: an impact, a "found it"
- streaks(c, x, y, dir, a, {len = 180, col = P.ink}): speed lines behind something moving in direction dir (1 right, -1 left)
- qpt(x0, y0, x1, y1, h, p): [x, y], the point p of the way along an arc h pixels high: things that hop
Pictures
- pic(c, id, x, y, w, h, {a = 1, sc = 1, rot = 0, fit = 'contain', tint, r = 0, at = 0, depth = .04}): one of the video's own pictures (a real logo or photo; the prompt lists them by id when the video has any), centred on x, y and fitted inside w × h without distorting it; fit 'cover' fills the box and crops, r rounds its corners, tint draws a one-colour logo in that colour (a P key), a and sc fade and scale it like box. A clip (a stretch of a real recording, listed as one) plays by at, seconds into it: at: s - 2 plays it from s = 2 at its own speed, at: (s - 2) / 4 at a quarter of it; past its end it holds its last frame. Where the video has a picture of a logo or a face, show it with pic(): never trace it by hand. A photo listed as sliced into planes is drawn in them: as it moves across the frame (a camera pan, a drift) its front slides against its back, inside its own edge; depth, a share of its width, is how far apart they stand (0 draws it flat).
Frame
- camera(c, s, [[t, x, y, zoom], …]): a 2D camera framing the point x, y at zoom, easing from key to key. Call it after c.save(), draw what it films, then c.restore() before type that stays put.
- flash(c, a, col = '#fff'): a full-frame flash of opacity a
- dots(c, s, {col = P.dim, gap = 50, size = 4, drift = 10}), vignette(c, k = .5): texture for a background
Texture
- texture(kind, {col = P.ink, size = 2, gap = 10, density = .35, lw = 2, angle = 0}): a pattern to fill or stroke with (c.fillStyle = texture(...)): 'grain' specks size px across covering density of the area; 'halftone' a dot screen gap px apart whose dots cover density of it; 'hatch' diagonal lines gap px apart, lw thick. angle turns it. Fill a shape's path with it to shade that shape: the dark side in halftone, a cast shadow in hatch, a fill in grain.
- grain(c, s, {amount = .12, col = P.ink, size = 2, density = .35, boil = 12, mode = 'multiply'}): grain over the whole frame that changes boil times a second: paper tooth, print grain, film
${FIGURE_KIT_DOCS}

THE STYLE
Each video has style code, written once, that every scene shares: the palette P (P.bg, P.bg2, P.ink, P.ind, P.muted, P.dim, P.shadow, P.deep, P.accent, P.warn and a key per colour of the colour language), background(c, s), the look the kit draws in (LOOK), a finish over every frame (overlay), and helpers for the things that recur in the video. A colour of the colour language means the same thing in every scene.
- const LOOK = {shadow, r, line, font, weight, mono, light, shade, flat}: how the kit's own shapes and type look, so they belong to the art direction. shadow: true (a soft drop shadow below in P.shadow, the default), false (none) or [dx, dy] (a hard offset in P.shadow, like a second ink printed out of register); r: the corner radius of boxes and pills (16; 0 for cut paper or print); line: null, or {col, lw} for an outline round every box, dot and pill (ink line work, toon); font and weight: FD's face and its usual weight; mono: FM's face. light: [x, y], the way the light comes from, which shaded() shades away from ([-.6, -.8], the upper left, by default); shade: how deep shaded() shades (0 to 1.5, 1 by default); flat: true for a look with no shading on its forms (shaded() then draws fill and line only).
- function overlay(c, s): drawn over every finished frame, after the scene and its transition: grain, a halftone screen, paper tooth, a colour wash, a vignette. Leave it out when the look has no finish over everything.

HOW A SCENE MOVES
- Time every beat to the storyboard: a beat at 3.0 s starts at s = 3. Type cues appear at their times, in their exact words and letter case. Do not impose a word count or uppercase style.
- Animate only a planned change. Use transitions that make that change legible in the chosen look; pop, spring, overshoot, squash and camera moves are optional tools, never defaults or extra beats.
- Keep the eye on the relevant thing. After an event settles, leave the scene still until the next planned event. Preserve every requested hold and enough visible context to follow the explanation.
- A hold includes the whole frame: no drifting background, pulsing marker, animated texture, blinking caret or camera motion. Shared background and overlay functions use a static finish (e.g. grain with a fixed time), so they cannot animate over a scene's hold.
- Make labels readable and keep them apart. Use the storyboard's text without shortening, rewriting or changing its case. Captions are handled separately.
- The last beat holds to the end of the scene; it never goes blank before d.

HOW THE CODE IS ORGANISED (so each thing it draws can be found, reused in other scenes and lifted into the look's library)
- Every recognisable thing (a device, an engine, a document, a card, a chart, a character, a logo plate) is drawn by one function, never inline in draw(): the style's helper or library object for it when there is one (its "// Depicts:" line or the library objects section names it), otherwise a top-level function of the scene's own.
- A thing of the scene's own is \`function <name>(c, x, y, sc = 1, o = {})\`, preceded by one line \`// Draws: <the thing, in a few words>\`. Its name is a camelCase name of what it is (engineBlock, invoiceCard), never of where or when it is (leftPart, s4Thing), and none the style, the library or the kit uses. It draws centred on x, y at scale sc.
- It reads nothing of the scene: not s, d, nor the scene's variables. What differs between its uses (labels, colours from P, its state, a value) comes in through o, each with a default, so \`name(c, 800, 450)\` alone draws it whole. The tables and small functions only it uses go inside it.
- It animates itself as the style's helpers do, each option defaulting to whole and still; the scene drives them from its beats:
${HELPER_MOTION.replace(/^/gm, '  ')}
- draw(c, s, d) composes: where each thing is and when (positions, the camera, the beats' timing), what connects things (arrows, leader lines, flows) and the type. It draws no thing itself.
- Several of a thing are several calls of its function, with different options, never copies of its code.
- The scene's top-level constants are for layout and timing, named for what they are (ENGINE_X, SPLIT_AT); a thing's own numbers belong inside its function.

HOW A VIDEO'S CODE IS ORGANISED ACROSS SCENES (library/skills/canvas-video-code has the reasons):
- A thing that appears in more than one scene is one function in the look's shared code (or the style, when the whole video uses it), named for the thing; scenes call it, never paste it or draw a look-alike.
- What one scene needs otherwise is an option of that function with a default that keeps the other scenes as they are (o.texts, o.still, o.pins); the thing's proportions, radii, fonts and shadow live inside it.
- A scene that opens on the scene before calls that scene's shared code, sceneNN(c, PREV_END, PREV_END, options), never a pasted copy of it.
- One definition per name: delete an old draw or helper instead of leaving it above its replacement.
- The style's standard objects: winDots (a desktop window's red, yellow and green buttons; a phone has none), appTitle (the product's own mark and name, never the company's logo), pinIcon (a location), chips of kind 'right' and 'wrong' with P.right and P.wrong (good and bad). An app window on a desktop is always the three coloured buttons, then the product's mark and name on the same row; on a phone (the style's phone) the mark and name sit centred under the notch.
- Keep one model through a transition: move the camera instead of swapping a 3D drawing for a flat one. One soft, blurred shadow for everything lifted.
- No citations ("Source: …") or other small print on screen; text a viewer must read is read in 1–2 seconds.

AN EXAMPLE of implementing events and a hold (d = 12; at 0 show a client and a server; at 3 a request travels to the server, settling at 4; hold until 12). The example demonstrates the API, not a required composition or storytelling pattern:
\`\`\`js
function draw(c, s, d) {
  box(c, 400, 450, 240, 120, { label: 'Client', fill: P.ink });
  box(c, 1200, 450, 240, 120, { label: 'Server', fill: P.ink });
  if (s >= 3) {
    const progress = eio(seg(s, 3, 4));
    arrow(c, 550, 450, 1050, 450, progress, { col: P.accent });
    c.fillStyle = P.ink;
    c.font = FM(36);
    c.textAlign = 'center';
    c.fillText('Request', 800, 370);
  }
}
\`\`\``;

const sceneLine = (s: StoryScene, i: number) => `- ${pad2(i + 1)} ${s.title} (${s.category}, ${durationOf(s)} s): ${s.visuals.slice(0, 4).join(' · ')}`;

/**
 * The look an animatic is drawn in, as one string: the art direction's words, its look references and its parts.
 * Saved with the style it was written in, to tell when the look has changed since. Only the words when there is
 * nothing else, as animatics from before saved it.
 */
export function lookStamp(doc: Pick<StoryboardDoc, 'look'>): string {
  const l = doc.look;
  if (!l) return '';
  return [l.notes, ...(l.refs.length ? [`refs: ${l.refs.join(', ')}`] : []), ...(l.spec ? [`spec: ${JSON.stringify(l.spec)}`] : [])].join('\n');
}

/** Whether the storyboard has a look to draw in: words, pictures or parts. */
export const hasLook = (doc: Pick<StoryboardDoc, 'look'>) => !!(doc.look?.notes.trim() || doc.look?.refs.length || doc.look?.spec);

/** What each family of look is when it is drawn flat. */
const FAMILY_2D: Record<LookFamily, string> = {
  realistic: 'a lit 3D look; in 2D, soft gradients for light and shade, soft cast shadows, depth from overlap and scale',
  toon: 'toon: flat colour in two or three hard bands of light, ink outlines',
  print: 'print: a few inks on paper, shading as grain, halftone or hatching, never a gradient',
  flat: 'flat vector: flat fills, no shading',
};

/** The art direction's parts as a 2D brief: what the style is written to, and every scene holds to. */
export function lookLines(spec: LookSpec, legend: StoryboardDoc['legend']): string[] {
  const p = spec.palette, meant = new Map((spec.meanings ?? []).map(m => [m.label, m.treatment]));
  return [
    `- Medium: ${FAMILY_2D[spec.family]}${spec.medium ? `. ${spec.medium}` : ''}`,
    p && `- Palette: background ${p.paper}; ${p.inks.length ? p.inks.map(i => `${i.color}${i.role ? ` (${i.role})` : ''}`).join(', ') : 'no inks named'}${p.limit ? `. At most ${p.limit} ink${p.limit === 1 ? '' : 's'} besides the background: every colour in P is one of these or a tint of one` : ''}`,
    spec.texture && `- Texture: ${spec.texture}`,
    spec.shading && `- Shading: ${spec.shading}`,
    spec.shadows && `- Shadows: ${spec.shadows}`,
    spec.line && `- Line: ${spec.line}`,
    spec.camera && spec.camera.projection !== 'perspective' && `- Projection: ${spec.camera.projection}; draw floors, boxes and objects in it${spec.camera.note ? ` (${spec.camera.note})` : ''}`,
    spec.composition && `- Composition: ${spec.composition}`,
    spec.type && `- Type: ${spec.type}`,
    spec.signatures.length && `- What makes it this look (every frame shows these in how it is drawn; objects named here are the look's own subjects', not this video's):\n${spec.signatures.map(x => `  - ${x}`).join('\n')}`,
    spec.avoid.length && `- Avoid: ${spec.avoid.join('; ')}`,
    meant.size && legend.length && `- The colour language in this look (keep every meaning; show it this way, not in the legend's own colour):\n${legend.map(l => `  - ${l.label}: ${meant.get(l.label) ?? `in ${l.color}`}`).join('\n')}`,
  ].filter((l): l is string => !!l);
}

/** Whether the look shows the colour language in colours of its own rather than the legend's. */
const ownColours = (doc: Pick<StoryboardDoc, 'look'>) => !!(doc.look?.spec?.meanings?.length || doc.look?.spec?.palette?.limit);

export interface StylePromptInput {
  doc: StoryboardDoc;
  /** What the director wants changed, in their words. */
  direction?: string;
  /** The style the video has now, when it is being restyled. */
  current?: string;
  /** How many look reference pictures are attached. */
  pictures: number;
  /**
   * The look is redone and the blocking kept: the scenes run on the new style as they are ('style'), or until
   * each is revised in it ('scenes'), so P and the helpers keep their names. Left out, the style is the mock's.
   */
  restyle?: 'style' | 'scenes';
  /** The look's style as the look library drew it for its own showcase: where its palette and hand come from. */
  reference?: string;
  /** The video's recurring things (what each stands for), when the look stages it anew: depicted once, here. */
  depict?: string[];
  /** The director's decisions, in place of `depict`: each thing as the look depicts it, and each scene's view by id. */
  directed?: { vocabulary: string[]; views: Record<string, string> };
  /** Pictures of the subject attached after the look's: the source slides, and which slide each is from. */
  subjects?: { count: number; key: string };
  /**
   * The base of a motion graph look: the things are depicted in words only, each drawn once later as a component on top
   * of the style, so the style holds what they share (palette, ground, light, line, faces) and no helper per thing.
   */
  base?: boolean;
}

/**
 * A style as a prompt shows it: a composed style with each other look's closure folded to one line (its code draws,
 * but a scene never calls into it), so a model reads the things look's style and the roles handed over, not every
 * look's whole style. Any other style as it is.
 */
export function promptStyle(style: string): string {
  if (!style.includes('\n// ---- Combined by role ----\n')) return style;
  return style.replace(/^(\/\/ (.+), in a closure of its own: .*\n)?const (__look\d+) = \(function \(\) \{\n[\s\S]*?\n\}\)\(\);$/gm,
    (_, __, name: string | undefined, id: string) => `const ${id} = (function () { /* ${name ?? 'another look'}'s own kit and style, folded here: reach it only through the helpers below */ })();`);
}

/** What the mock looks like: plain enough that it reads as blocking, not as a look. */
const MOCK_LOOK = `## This is the mock
The video's look is chosen later. This animatic is the mock: it shows what is on screen, where, and how it moves, and the finished 2D and the 3D shots are built from it. Keep it plain and schematic:
- A neutral ground (a dark or a light grey, no hue), shapes and type in a few neutral greys, and the colour language as the only colour: each meaning in its own colour, nothing else coloured.
- Things as simple labelled shapes: a box with its name, a few rounded shapes for a character or an object, plain arrows and leader lines. Recognisable at a glance, never illustrated.
- LOOK: a soft shadow or none, r about 10, no line, the default faces. No overlay, no texture, no grain, no gradients, no vignette.`;


/** The names of the helpers every styled style defines: the look's manner of composing and moving, reusable. */
export const STYLE_CONTRACT = ['appear', 'vanish', 'focus', 'tag', 'flow'] as const;

/** Asks a style for the look's manner as helpers and a recipe, so scenes compose it rather than work it out again. */
/**
 * How a look made from pictures reads their finish before it is written, so its line and shading are the pictures'
 * (a look that outlined every shape of a lineless, softly shaded picture led every part and fix after it astray).
 */
export const FINISH_READ = `Read their finish first, close up on the characters and things, and write it down before anything else as a /* FINISH … */ comment of 3 to 6 lines after the recipe:
- Outlines: none (shapes meet as areas of colour), a contour round each figure only, or a line round every shape; its colour, and its width in px at 1600 × 900. A darker tone of a fill along one side is shading, not an outline.
- Shading: flat, two-tone cel, or soft gradients; where the light comes from; how far the shade side darkens; highlights.
- Edges, texture and grain; how characters are built (head to body, the view they are seen from, how a limb or a curl of hair is shaped).
Then LOOK and every helper draw exactly that: when the pictures have no outlines, LOOK.line is null and no helper strokes round a shape; when they shade their forms, LOOK.light and LOOK.shade are set and solid parts are drawn with the kit's shaded() (curved paths, not stacks of circles and boxes); when they are flat, LOOK.flat is true.`;

export const STYLE_SKILLS = `- The look's own way of composing and moving, as helpers every scene calls instead of working it out again (these names exactly):
  - appear(s, t, d) → {a, sc, p}: how a thing comes on in this look from t over d seconds (d defaults to the look's own pace): its opacity a, scale sc and draw-on progress p, each 0→1, eased the way this look moves (a line look draws on, a toon pops, a print fades in). Scenes pass them to the helpers.
  - vanish(s, t, d) → {a, sc, p}: how it goes, the same shape, falling 1→0 from t.
  - focus(c, x, y, w, h, p): how this look points the eye at a thing centred on x, y, w × h, drawing on as p goes 0→1 (a ring, brackets, a spotlight, an underline: whatever this look does).
  - tag(c, text, x, y, o = {}): a label as this look writes it, centred on x, y, with clear space round it; o.to = [x, y] draws its leader to a thing; o.sc and o.a take appear's.
  - flow(c, x0, y0, x1, y1, p, o = {}): something travelling or linking from one thing to another in this look (a cable with a packet, a dashed path, an arrow), drawing on or travelling as p goes 0→1.
- Begin the style with a comment block, /* RECIPE … */, of 6 to 10 short lines telling another artist how a scene is composed in this look: where the main subject sits and how big, how many things share the frame, how a beat unfolds (appear → act → focus → hold) and over how long, how this look shows a change of state, a comparison and a quantity, and what it never does.`;

/**
 * The style as a card for whoever draws a scene in it: its recipe and its helpers with their one-line comments,
 * so a scene finds what to call without reading the whole style.
 */
export function styleCard(style: string): string {
  const recipe = /\/\*\s*RECIPE\b([\s\S]*?)\*\//.exec(style)?.[1].trim();
  const finish = /\/\*\s*FINISH\b([\s\S]*?)\*\//.exec(style)?.[1].trim();
  const lines = style.split('\n'), helpers: string[] = [];
  lines.forEach((line, i) => {
    const m = /^(?:function\s+([A-Za-z]\w*)\s*\(([^)]*)\)|const\s+([A-Za-z]\w*)\s*=\s*(?:function\s*)?\(([^)]*)\)\s*=>)/.exec(line);
    const name = m?.[1] ?? m?.[3];
    if (!name || name === 'background' || name === 'overlay') return;
    const note = /^\s*\/\/\s*(.+)$/.exec(lines[i - 1] ?? '')?.[1];
    // A comment that gives the call itself replaces the bare signature.
    helpers.push(note?.startsWith(`${name}(`) ? `- ${note}` : `- ${name}(${(m![2] ?? m![4]).trim()})${note ? `: ${note}` : ''}`);
  });
  return [recipe ? `How a scene is composed in this look:\n${recipe.split('\n').map(l => l.replace(/^\s*\*?\s?/, '')).filter(Boolean).join('\n')}` : '',
    finish ? `Its finish (draw every part in it):\n${finish.split('\n').map(l => l.replace(/^\s*\*?\s?/, '')).filter(Boolean).join('\n')}` : '',
    helpers.length ? `Its helpers:\n${helpers.join('\n')}` : ''].filter(Boolean).join('\n\n');
}

const hasContract = (style: string) => STYLE_CONTRACT.every(n => new RegExp(`\\bfunction\\s+${n}\\s*\\(|\\bconst\\s+${n}\\s*=`).test(style));

/** Warnings for a scene that ignores the style it runs on: it should compose the style's helpers, not redraw the look. */
export function styleUseWarnings(style: string, code: string): string[] {
  const out: string[] = [];
  for (const name of ['background', 'overlay']) if (new RegExp(`\\b${name}\\s*\\(\\s*c\\b`).test(code)) out.push(`It calls ${name}(): that is drawn for you, before the scene (and over it). Remove the call.`);
  const helpers = [...style.matchAll(/^(?:function\s+([A-Za-z]\w*)|const\s+([A-Za-z]\w*)\s*=\s*(?:function\s*)?\()/gm)].map(m => m[1] ?? m[2]).filter(n => n !== 'background' && n !== 'overlay');
  const redefined = helpers.filter(n => new RegExp(`\\bfunction\\s+${n}\\s*\\(|\\b(?:const|let)\\s+${n}\\s*=`).test(code));
  if (redefined.length) out.push(`It redefines the style's ${redefined.join(', ')}: call ${redefined.length === 1 ? 'it' : 'them'} as the style defines ${redefined.length === 1 ? 'it' : 'them'} instead.`);
  const used = helpers.filter(n => new RegExp(`\\b${n}\\s*\\(`).test(code));
  if (hasContract(style)) {
    if (!used.includes('appear')) out.push('Nothing comes on with the style\'s appear(): bring every thing on with it (and off with vanish()), so it moves the way this look moves.');
    if (used.filter(n => !(STYLE_CONTRACT as readonly string[]).includes(n)).length < 2) out.push(`It draws the look's things itself: draw them with the style's helpers (${helpers.filter(n => !(STYLE_CONTRACT as readonly string[]).includes(n)).slice(0, 8).join(', ')}) wherever one fits.`);
  } else if (helpers.length >= 3 && used.length < 2) out.push(`It hardly uses the style: draw the look's things with its helpers (${helpers.slice(0, 8).join(', ')}) wherever one fits.`);
  return out;
}
/** The subject's own pictures, for whoever decides or draws how a thing is depicted: what to take from them, and what not. */
export const subjectSection = (subjects: { count: number; key: string }, after: number) => `## The subject as its source shows it
${after ? `After the look's ${after === 1 ? 'picture' : `${after} pictures`}, the` : 'The'} ${subjects.count === 1 ? 'picture attached is a slide' : `${subjects.count} pictures attached are slides`} of the presentation this video was planned from (${subjects.key}). They show the things this video talks about as its audience knows them. Where one pictures a real thing (an organ, a cell, a device, a chart's shape), depict that thing so it matches the picture in silhouette, proportions and parts. Take only what the things are: none of the slides' style, colours, gradients, icons or layout. The look alone decides how it is drawn.`;

/** The style there already, shown to whoever writes on top of it. */
export const styleBaseSection = (base: string) => `## The style, defined already\nEvery scene runs on it. Its own helpers draw the subjects the look was shown on elsewhere: draw this video's things with its palette, LOOK, textures and manner (appear, emphasis and the like), not with its objects.\n\`\`\`js\n${promptStyle(base)}\n\`\`\``;

/** What an addition to a style holds: colour keys it lacks, and the helpers named (`helpers`: "One helper per thing above"). */
export const additionRules = (helpers: string) => `- Object.assign(P, { … }) with a key per colour of the colour language the palette lacks, named by what it means (e.g. found, cost), in the look's colours. Leave it out when none is missing.
${helpers ? `- ${helpers}, drawn in this look's hand with its palette, LOOK and helpers, positioned by its centre and scaled, with a one-line comment giving its arguments, e.g. function boat(c, x, y, sc = 1, o = {}). Scenes will call them.\n` : ''}Redefine nothing in the style (no const P, LOOK, background, overlay, or a helper of the same name) and none of the kit's names. No draw function.`;

/**
 * What a style there already (the try's, or the library look's own showcase style) lacks for this video: its colour
 * language as palette keys, and a helper per thing the scenes drawn now show. Written on top of it, never again: the
 * look's palette, LOOK, background, finish and manner are not paid for twice.
 */
export function styleAdditionPrompt({ doc, base, things, scenes, views, pictures, subjects }: {
  doc: StoryboardDoc; base: string; things: string[]; scenes: string[]; views: Record<string, string>; pictures: number; subjects?: { count: number; key: string };
}): string {
  const look = doc.look?.notes.trim(), spec = doc.look?.spec;
  return [
    `# ${doc.title}${doc.kicker ? ` · ${doc.kicker}` : ''}`,
    `## Art direction\n${look || 'The style below is the look.'}${spec ? `\n\nIts parts:\n${lookLines(spec, doc.legend).join('\n')}` : ''}`,
    pictures ? `## Look references\nThe ${subjects?.count ? 'first ' : ''}${pictures === 1 ? 'picture attached is' : `${pictures} pictures attached are`} the look's references.` : '',
    subjects?.count ? subjectSection(subjects, pictures) : '',
    doc.legend.length ? `## Colour language (each colour means one thing in every scene)\n${doc.legend.map(l => `- ${l.label}`).join('\n')}` : '',
    styleBaseSection(base),
    things.length ? `## This video's things, and how this look depicts them\n${things.map(t => `- ${t}`).join('\n')}` : '',
    `## The scenes drawn now\n${doc.scenes.flatMap((s, i) => scenes.includes(s.id) ? [`- ${pad2(i + 1)} ${s.title} (${durationOf(s)} s): ${s.purpose ?? s.visuals.slice(0, 2).join(' · ')}${views[s.id] ? ` · seen as: ${views[s.id]}` : ''}`] : []).join('\n')}`,
    `## Write only what is added\nReply with one \`\`\`js block, nothing else, run after the style above:\n${additionRules(things.length ? 'One helper per thing above' : '')}`,
  ].filter(Boolean).join('\n\n');
}

/**
 * Changing how the look draws one thing, for every scene at once: its helper in the style rewritten from what the
 * creator asked, a scene's own drawing of it or a picture. Every scene that calls the helper is drawn by the new one,
 * so its name, arguments and states stay as they are.
 */
export function restylePrompt({ doc, style, thing, helper, depiction, states, change, from, calls, pictures }: {
  doc: StoryboardDoc; style: string; thing: string; helper: string; depiction?: string; states?: Record<string, string>;
  change: string; from?: { label: string; code: string }; calls: string[]; pictures: number;
}): string {
  return [
    `# ${doc.title}${doc.kicker ? ` · ${doc.kicker}` : ''}`,
    `## The look's style\nEvery scene of the video runs on it. It draws ${thing} with ${helper}(), and every scene that shows ${thing} calls it.\n\`\`\`js\n${promptStyle(style)}\n\`\`\``,
    `## How the look draws ${thing} now\n${depiction ?? `As ${helper}() above draws it.`}${states && Object.keys(states).length ? `\nIts states:\n${Object.entries(states).map(([k, v]) => `- ${k}: ${v}`).join('\n')}` : ''}`,
    `## What the creator wants changed, in every scene\n${change.trim()}`,
    from ? `## ${from.label}, as drawn\nThe creator points to how this scene draws ${thing}. Take that drawing (its parts, proportions, detail and how it moves) into ${helper}(), so every scene draws ${thing} like this:\n\`\`\`js\n${from.code}\n\`\`\`` : '',
    pictures ? `## Reference\nThe ${pictures === 1 ? 'picture attached shows' : `${pictures} pictures attached show`} what the creator means: draw ${thing} like it, in the look's own palette, line and texture.` : '',
    calls.length ? `## How the scenes call it\nEvery one of these calls must still work and still draw ${thing} in the state, place and size it asks for:\n${calls.map(c => `- ${c}`).join('\n')}` : '',
    `## Write it
Reply with one \`\`\`js block, nothing else:
- First line: \`// Depicts: ${thing} as <how the look draws it now, in one line>\`.
- Then the whole new ${helper}(), with the same name and arguments: (c, x, y, sc = 1, o = {}) as it has now, every option and state it takes still taken. Draw around (x, y) at the same overall size, so no scene's layout moves.
- It animates itself through these options, each with a default that draws it whole and still, so scenes that do not pass them still draw (keep any it takes already):
${HELPER_MOTION}
- Any function or constant it needs of its own goes in the same block, with a name the style does not use yet, starting with ${helper}. Change nothing else in the style.
- Use the style's P, LOOK and its drawing helpers (sline, markerFill, letter and the rest), so it sits in the look.`,
  ].filter(Boolean).join('\n\n');
}

/** A scene that draws a thing its own way, brought onto the style's helper for it: everything else kept as drawn. */
export const convergeChange = ({ thing, helper, functions }: { thing: string; helper: string; functions: string[] }) =>
  `This scene draws ${thing} with code of its own${functions.length ? ` (most likely in ${functions.slice(0, 6).map(f => `${f}()`).join(', ')})` : ''} instead of the style's ${helper}(), which the look draws ${thing} with in every scene. Draw ${thing} with ${helper}() instead: in the same place, at the same size, in the same state and at the same moments, passing the scene's time as \`t\` where ${helper}() takes it. Remove the scene's own drawing of ${thing}, and any function only it used. Keep everything else exactly as it is drawn.`;

/** The style request: the video's subject, colour language, look and recurring things. */
export function stylePrompt({ doc, direction, current, pictures, restyle, reference, depict, directed, subjects, base }: StylePromptInput): string {
  const look = doc.look?.notes.trim(), spec = doc.look?.spec, own = !!restyle && ownColours(doc);
  return [
    `# ${doc.title}${doc.kicker ? ` · ${doc.kicker}` : ''}`,
    doc.lede ?? '',
    `${timecode(doc.duration)} long, ${doc.scenes.length} scenes.`,
    !restyle ? MOCK_LOOK : `## Art direction\n${look || (spec ? '' : pictures ? 'None written: the look references below are the look.' : 'None written. Choose a look that suits the subject and its audience: flat, bold and warm rather than corporate.')}${spec ? `${look ? '\n\n' : ''}Its parts:\n${lookLines(spec, doc.legend).join('\n')}` : ''}`,
    restyle && pictures ? `## Look references\nThe ${subjects?.count ? 'first ' : ''}${pictures === 1 ? 'picture attached is' : `${pictures} pictures attached are`} the video's look references: take the palette, shapes, line, texture, type and mood from them.${restyle ? ` Match them: someone who knows these pictures should recognise the look in any frame.\n${FINISH_READ}` : ''}` : '',
    reference ? `## This look as the look library draws it\nIts style for its own showcase, which draws other subjects. Take its palette, LOOK, background, overlay and textures from it, and draw this video's things in the same hand. Take none of its objects: each of this video's things is drawn as itself, or as depicted below:\n\`\`\`js\n${reference}\n\`\`\`` : '',
    directed ? `## This video's things, and how this look depicts them
The director decided, from the explanation, how this look shows each thing the video talks about:
${directed.vocabulary.map(t => `- ${t}`).join('\n')}
Where a depiction is of a real thing (an organ, a cell, a device…), draw its true silhouette, proportions and parts, simplified in the look's hand, so someone who knows it recognises it at once; never reduce it to a primitive solid.
Begin the style with one comment line per thing, "// Depicts: <thing> as <depiction>", and write a helper for each, taking its state as an argument where it has states, so every scene draws a thing the same way.` : '',
    !directed && depict?.length ? `## This video's things, and how this look depicts them
The scenes will be staged anew in this look, not copied from the mock. These are the things the video shows, by what each stands for:
${depict.map(t => `- ${t}`).join('\n')}
Decide here, once, how this look depicts each, so a viewer reads it at once: a thing with a real form (an organ, a cell, a device…) as itself, its true silhouette and parts simplified in the look's hand; an abstract thing as a picture from the subject's own world that shows what it stands for, or a plain shape. The look decides how things are drawn, not what they are. Begin the style with one comment line per thing, "// Depicts: <thing> as <depiction>", ${base ? 'and draw none of them here: each is drawn once, later, as a component of its own on this style.' : 'and write a helper for each, so every scene draws a thing the same way.'}` : '',
    subjects?.count ? subjectSection(subjects, restyle ? pictures : 0) : '',
    doc.legend.length ? `## Colour language (each colour means one thing in every scene)\n${doc.legend.map(l => `- ${l.color} ${l.label}`).join('\n')}${own ? '\nThese are meanings, not the palette: give each its key of P in the look\'s own colours, as the art direction shows it.' : ''}` : '',
    doc.production?.continuity?.length ? `## Continuity rules\n${doc.production.continuity.map(c => `- ${c}`).join('\n')}` : '',
    `## The scenes\n${directed
      ? doc.scenes.map((s, i) => `- ${pad2(i + 1)} ${s.title} (${durationOf(s)} s): ${s.purpose ?? s.visuals.slice(0, 2).join(' · ')}${directed.views[s.id] ? ` · seen as: ${directed.views[s.id]}` : ''}`).join('\n')
      : doc.scenes.map(sceneLine).join('\n')}`,
    current && restyle ? `## The style it has now\n\`\`\`js\n${promptStyle(current)}\n\`\`\`\nRedo its look in the art direction above: the palette, the background, LOOK, overlay and how every helper draws. The scenes call this style as it is and ${restyle === 'style' ? 'are not redrawn' : 'keep running on it until each is revised in it'}: keep every key of P and every helper's name and arguments (add more if the look needs them), and change what they draw.`
      : current ? `## The style it has now\n\`\`\`js\n${promptStyle(current)}\n\`\`\`\nRewrite it as asked below. Keep the helpers' names and arguments where you can, so the scenes keep working.` : '',
    direction?.trim() ? `## ${restyle ? 'Also change' : 'What to change'}\n${direction.trim()}` : '',
    `## Write the style
Reply with one \`\`\`js block, nothing else, that defines:
- const P = { … }: the palette as hex strings. bg the backdrop; bg2 a raised surface; ink the main colour of shapes and type; ind the colour of type on an ink or coloured fill; muted and dim for secondary and inactive things; shadow for drop shadows (darker than bg); deep for plates and the frame behind transitions; accent the brightest highlight${restyle ? '' : ' (white or the lightest grey, unless the colour language names a highlight)'}; warn a wrong answer or a cost. Then one key per colour of the colour language, named by what it means (e.g. P.found, P.cost), with ${own ? 'the colour the look gives that meaning' : 'its colour'}.
- const LOOK = { … }: the kit's shadow, corner radius, line and faces in this look.
- function background(c, s): paints the whole W × H frame: the world every scene sits in, ${restyle ? 'in the look, with static texture, grain or a vignette; no drift or animation' : 'plain: a flat ground, at most faint static dots or a grid'}.
${restyle ? '- function overlay(c, s), if the look has a finish over everything (static grain, a screen, paper tooth). It must stay still during holds; use a fixed time for grain and no animation.\n' : ''}${base ? `- LOOK.light and LOOK.shade (or LOOK.flat), so the kit's shaded() draws every solid part in this look's light, then a few small, general helpers for what the things share in this look (the eyes and mouth of a face, a hand, a soft ground shadow, a panel), each with a one-line comment giving its arguments. No helper draws a whole thing: the components do.` : `${directed ? '- One helper per thing above, then any others the scenes share' : '- 4 to 10 helpers'} for the things that recur in the scenes above (the objects, characters and diagrams they name), each drawn in this look${restyle ? '' : ' (schematic, labelled)'}, positioned by its centre and scaled, with a one-line comment giving its arguments, e.g. function boat(c, x, y, sc = 1, o = {}). Scenes will call them.`}
${restyle ? `${STYLE_SKILLS}\n` : ''}Do not redefine the kit's names. No draw function here.`,
  ].filter(Boolean).join('\n\n');
}

export interface ScenePromptInput {
  doc: StoryboardDoc;
  index: number;
  style: string;
  direction?: string;
  /** The scene's code now, when it is being revised. */
  current?: string;
  /** Revise `current` in the style and look and keep its blocking: what is where, and when. */
  keepBlocking?: boolean;
  /**
   * The scene as drawn now (a hand-made animatic) is attached as pictures, first, taken at these seconds into it:
   * it is drawn again keeping their blocking.
   */
  frames?: number[];
  /** How many look references are attached after the frames. */
  refs?: number;
  /** The frames have most of their colour taken out, so their colours are not copied. */
  muted?: boolean;
  /** The frames are the board's stills, not the scene as drawn: each one's brief, in the same order. */
  stills?: string[];
  /** Drawn in a look (being produced), rather than as the mock. */
  styled?: boolean;
  /** The scene's mock plan (src/storyboard/mock-plan.ts), as JSON: the blocking to keep, from a sketched mock. */
  plan?: string;
  /** With a plan: stage the scene anew in the look ('free'), or keep the mock's layout ('keep', the default). */
  stage?: Staging;
  /** The style is in the system prompt (sceneSystem), so it is not written into the request again. */
  sharedStyle?: boolean;
  /**
   * The director's scenes: this scene is drawn from its direction and the explanation, with its neighbours only
   * as their boundaries (the scene before's closes, the scene after's opens). Not with a plan or frames.
   */
  shots?: Direction['scenes'];
  /**
   * Finished scenes in the same style and look, shown as worked examples of the craft expected: given to models
   * that draw better from an example than from instructions alone (local ones).
   */
  examples?: SceneExample[];
}

export interface SceneExample { title: string; note?: string; code: string }

/** Finished scenes shown before the brief is written: how much to draw, and how, in this style. */
const examplesSection = (examples: SceneExample[]) => `## Scenes already drawn in this look
${examples.length === 1 ? 'This is a finished scene' : `These ${examples.length} are finished scenes`} in this style, drawn for other subjects and approved. Match their craft, not their content:
- how much they draw: a full designed frame, never a few bare shapes;
- how they use the style: P for every colour, LOOK, and the style's helpers wherever one fits;
- how motion is timed to the beats and eased, and how every element enters, holds and leaves;
- how the frame and the type are laid out: margins, scale, clear space around every label.
Your scene shows its own subject. Do not reuse their objects, words or layout.

${examples.map(e => `### ${e.title}${e.note ? ` (${e.note})` : ''}\n\`\`\`js\n${e.code}\n\`\`\``).join('\n\n')}`;

/** The board's stills of a scene, attached first: the scene's design, rebuilt in the look. */
const stillsSection = (at: number[], briefs: string[]) => `## The scene's stills: its design
${at.length === 1 ? 'The first picture attached is this scene\'s still' : `The first ${at.length} pictures attached are this scene's stills`}, at s = ${at.map(t => t.toFixed(1)).join(', ')}${!briefs.some(Boolean) ? '.' : new Set(briefs).size === 1 ? `, from this brief: ${briefs[0]}` : `, each from its brief:\n${briefs.map((b, i) => `- s = ${at[i].toFixed(1)}: ${b}`).join('\n')}`}
They are the design of this scene and its main reference, ahead of the camera and composition lines above and of anything the style's own examples suggest: rebuild what they show as closely as the look allows.
- Keep from them: the layout (where each thing sits, its size, and the empty space around it), which things are on screen and how they relate (what links to, sits beside or inside what), every label and number, and the framing. At each still's s the frame reads as that still at a glance.
- Do not keep their rendering. Some were made in another look: their colours, lighting, camera tilt, textures and drawing manner give way to this look's (every colour from P, the look's line, type and cards). Where a still shows a meaning with a colour of its own, show that meaning as this look does. Its forms stay: a line chart stays a line chart, a grid stays a grid.
- Between them, animate: the beats say what appears, moves and leaves when, arriving at each still's picture by its moment. Only the words on screen and the "Must keep" lines win over a still.`;

const cueLines = (cues: Cue[]) => cues.map(([t, what]) => `- ${t.toFixed(1)} s ${what}`).join('\n');

/** The look as a scene needs it beside the style's code: the words, and the traits every frame shows. */
function sceneLook(doc: StoryboardDoc): string {
  const notes = doc.look?.notes.trim(), spec = doc.look?.spec;
  const lines = spec ? lookLines(spec, doc.legend).filter(l => /^- (What makes|Avoid|The colour language|Projection|Type|Shading|Line)/.test(l)) : [];
  if (!notes && !lines.length) return '';
  return `## The look (the style draws in it: hold every frame to it)\n${[notes, lines.join('\n')].filter(Boolean).join('\n\n')}`;
}

/** The theme of the scene's chapter, after the look: what it adds wins over the look's palette in this chapter. */
function themeSection(doc: StoryboardDoc, s: StoryScene): string {
  const t = themeOf(doc, s.id);
  if (!t) return '';
  return `## This chapter's theme: ${t.chapter.title}
Every scene of this chapter keeps the look's line, type, texture and ground, and shows this as well. Here it wins over the look's palette and colour rules, and over the rule to leave the stills' colours behind: draw what it names as it says.
${t.theme.brief}${t.theme.colours.length ? `\nIts colours, written into the scene as they are (a const for each at the top of the code), only where the theme puts them; P for everything else:\n${t.theme.colours.map(c => `- ${c.hex}: ${c.means}`).join('\n')}` : ''}`;
}

/** A scene drawn from its direction: what it explains, how the director stages it, and its neighbours' boundaries. */
function directedScene({ doc, index, style, direction, refs = 0, shot, shots, current, frames, stills, sharedStyle }: Pick<ScenePromptInput, 'doc' | 'index' | 'style' | 'direction' | 'refs' | 'current' | 'frames' | 'stills' | 'sharedStyle'> & { shot: Direction['scenes'][string]; shots: Direction['scenes'] }): string {
  const s = doc.scenes[index], d = durationOf(s), prev = doc.scenes[index - 1], next = doc.scenes[index + 1], beats = beatsOf(s);
  const name = (id: string) => doc.entities?.find(e => e.id === id)?.name ?? id;
  return [
    `# Scene ${pad2(index + 1)} of ${doc.scenes.length}: ${s.title}`,
    `d = ${d} s. It opens on a ${transitionOf(s, shot)} transition, drawn for you.${s.hero ? ' A hero shot: make it the most striking scene of the video.' : ''}`,
    `## What it explains
${[s.purpose && `Purpose: ${s.purpose}`, s.establishes?.length && `Establishes: ${s.establishes.join('; ')}`, `Narration over it (not to put on screen): ${narrationLine(s.narration)}`].filter(Boolean).join('\n')}
Beats (seconds into the scene), each staged as directed:
${beats.map(([t, what, a], k) => `- ${t.toFixed(1)} s ${what}${a?.attend ? ` (eye on: ${name(a.attend)})` : ''}${shot.beats[k] ? `\n  staged: ${shot.beats[k]}` : ''}`).join('\n')}
${s.type?.length ? `Type on screen, in these exact words and letter case:\n${cueLines(s.type)}` : ''}
${s.sfx?.length ? `Sound cues (only those planned; do not invent a visual event for a sound):\n${cueLines(s.sfx)}` : ''}
${s.keep?.length ? `Must keep true:\n${s.keep.map(k => `- ${k}`).join('\n')}` : ''}`.replace(/\n{2,}/g, '\n'),
    `## Its direction
View: ${shot.view} (${shot.why})
Composition: ${shot.composition}
Camera: ${shot.camera}
Opens on: ${shot.opens}
Closes on: ${shot.closes}${shot.carries?.length ? `\nCarries over from the scene before, where and as it was: ${shot.carries.map(name).join(', ')}` : ''}`,
    frames?.length && stills ? stillsSection(frames, stills) : '',
    `## Around it\n${prev ? `Before it: ${pad2(index)} ${prev.title}, closing on: ${shots[prev.id]?.closes ?? prev.visuals.at(-1) ?? ''}${prev.link ? `\nHow the idea carries on: ${prev.link}` : ''}` : 'It opens the video.'}\n${next ? `After it: ${pad2(index + 2)} ${next.title}, opening on: ${shots[next.id]?.opens ?? next.visuals[0] ?? ''}` : 'It ends the video: hold its last beat to the end.'}`,
    doc.legend.length ? `## Colour language${ownColours(doc) ? ' (each meaning has its key in P: draw it with that key, never a colour of its own)' : ''}\n${doc.legend.map(l => `- ${l.color} ${l.label}`).join('\n')}` : '',
    sceneLook(doc),
    themeSection(doc, s),
    assetSection(doc, s.id),
    sharedStyle ? `## The video's style\n${SHARED_STYLE} Its "// Depicts:" lines say how this look draws each thing: draw every one of them with its helper.`
      : `## The video's style (loaded before your code: use its P, LOOK and helpers)\nIts "// Depicts:" lines say how this look draws each thing: draw every one of them with its helper. ${DRIVE_HELPERS}\n\`\`\`js\n${promptStyle(style)}\n\`\`\``,
    objectsSection(style),
    refs ? `## Look references\nThe ${frames?.length && stills ? 'last ' : ''}${refs === 1 ? 'picture attached is a look reference' : `${refs} pictures attached are look references`}: draw so that this scene could sit beside ${refs === 1 ? 'it' : 'them'}.` : '',
    current ? `## The scene as drawn now\n\`\`\`js\n${current}\n\`\`\`\nRevise it for what is asked below: change what that is about, keep everything else as it is drawn.` : '',
    direction?.trim() ? `## ${current ? 'What to change' : 'Also change'}\n${direction.trim()}` : '',
    `## Write it
Stage the scene as directed: its view, composition and camera, each beat at its time with the eye on its target, opening and closing as described. Every label, number and sign has clear space of its own. Where the plan has no beat, nothing moves.
Reply with one \`\`\`js block, nothing else, that defines function draw(c, s, d) and any helpers only this scene needs.`,
  ].filter(Boolean).join('\n\n');
}

/** The most of a style's head a drawer with tools is shown: its helpers it reads one by one. */
const HEAD_CHARS = 12_000;
/** The style above its first helper: its recipe, P, LOOK and the values every scene uses. */
export function styleHead(style: string): string {
  const first = topFunctions(style)[0]?.start ?? style.length, head = style.slice(0, first).trim();
  return head.length > HEAD_CHARS ? `${head.slice(0, HEAD_CHARS)}\n// …(the head goes on for ${head.length - HEAD_CHARS} more characters)` : head;
}

/** A scene's request as a drawer with tools reads it: without the style itself (it reads the helpers it calls) or the reply's form. */
export function sceneBrief(prompt: string, style: string): string {
  const parts = prompt.split(/\n\n(?=## )/).filter(p => !/^## The video's style\b/.test(p))
    .map(p => p.startsWith('## Write it') ? p.replace(/\n?Reply with one ```js block[^\n]*/g, '').trim() : p).filter(p => p !== '## Write it');
  const card = styleCard(style);
  if (card && !parts.some(p => p.startsWith('## The style\'s helpers'))) parts.push(`## The style's helpers (call these; do not redraw what they draw)\n${card}`);
  return parts.join('\n\n');
}

/** One scene's request: its storyboard entry, its neighbours, and the style it is drawn in. */
export function scenePrompt({ doc, index, style, direction, current, keepBlocking, frames, refs = 0, muted, stills, styled, plan, stage = 'keep', shots, examples, sharedStyle }: ScenePromptInput): string {
  const s = doc.scenes[index], d = durationOf(s), prev = doc.scenes[index - 1], next = doc.scenes[index + 1];
  const beats = beatsOf(s), spoken = narrationLine(s.narration), shot = shots?.[s.id];
  if (shot) return directedScene({ doc, index, style, direction, refs, shot, shots: shots!, ...(current && { current }), ...(frames?.length && stills && { frames, stills }), ...(sharedStyle && { sharedStyle }) });
  return [
    `# Scene ${pad2(index + 1)} of ${doc.scenes.length}: ${s.title}`,
    `d = ${d} s. It opens on a ${transitionOf(s, shots?.[s.id])} transition, drawn for you.${s.hero ? ' A hero shot: make it the most striking scene of the video.' : ''}`,
    `## The storyboard for it
Camera: ${[s.camera.shot, s.camera.angle, s.camera.move].filter(Boolean).join(' · ')}
${beats.length ? `Beats (seconds into the scene):\n${cueLines(beats)}` : `Visuals:\n${s.visuals.map(v => `- ${v}`).join('\n')}`}
${s.motion.length ? `Motion:\n${s.motion.map(m => `- ${m}`).join('\n')}` : ''}
${s.type?.length ? `Type on screen:\n${cueLines(s.type)}` : s.onScreen.length ? `Type on screen: ${s.onScreen.join(' · ')}` : ''}
${s.sfx?.length ? `Sound cues (only those planned; do not invent a visual event for a sound):\n${cueLines(s.sfx)}` : ''}
Composition: ${s.composition || 'free'}
${s.keep?.length ? `Must keep true, in any look:\n${s.keep.map(k => `- ${k}`).join('\n')}` : ''}
${s.focus ? `The eye lands at ${Math.round(s.focus[0] * 1600)}, ${Math.round(s.focus[1] * 900)}.` : ''}
Narration over it (not to put on screen): ${spoken}`.replace(/\n{2,}/g, '\n'),
    frames?.length && stills ? stillsSection(frames, stills) : '',
    doc.legend.length ? `## Colour language${styled && ownColours(doc) ? ' (each meaning has its key in P: draw it with that key, never a colour of its own)' : ''}\n${doc.legend.map(l => `- ${l.color} ${l.label}`).join('\n')}` : '',
    `## Around it\n${prev ? `Before it: ${pad2(index)} ${prev.title}, ending on: ${prev.visuals.at(-1) ?? prev.composition}` : 'It opens the video.'}\n${next ? `After it: ${pad2(index + 2)} ${next.title} (${next.camera.transition}), opening on: ${next.visuals[0] ?? next.composition}` : 'It ends the video: hold its last beat to the end.'}`,
    assetSection(doc, s.id),
    styled ? [sceneLook(doc), themeSection(doc, s)].filter(Boolean).join('\n\n') : '## The mock\nDraw it as the style draws: plain and schematic, labelled shapes, colour only where the colour language puts it. What matters is what is on screen, where, and how it moves, every beat on time.',
    styled && styleCard(style) && stills ? `## The style's helpers (use one only where it draws a thing as the stills show it)\n${styleCard(style)}\n\nThe stills decide what each thing looks like and where it sits. A helper that draws a thing another way (a bar where the still has a line chart, another layout, another size) is not used for it: draw that thing as the still shows it, in the look's palette P, line, type and card treatment, with a top-level function of the scene's own. This wins over the rule to draw a thing with the style's helper for it (its "// Depicts:" line). Use appear(), vanish(), focus(), tag() and flow() for motion and labels where the style has them. Never call background() or overlay(): they are drawn for you.`
    : styled && styleCard(style) ? `## The style's helpers (call these; do not redraw what they draw)\n${styleCard(style)}${hasContract(style) ? '\n\nCompose the scene from them: appear() and vanish() for every entrance and exit, focus() where the eye must go, tag() for every label, flow() for whatever travels or links, and the look\'s own helpers for its things. Write your own drawing only for what no helper draws. Never call background() or overlay(): they are drawn for you.' : ''}` : '',
    sharedStyle ? `## The video's style\n${SHARED_STYLE}` : `## The video's style (loaded before your code: use its P, LOOK and helpers)\n${DRIVE_HELPERS}\n\`\`\`js\n${promptStyle(style)}\n\`\`\``,
    styled ? objectsSection(style) : '',
    frames?.length && !stills && !(plan && stage === 'free') ? `## The scene as it is drawn now\n${frames.length === 1 ? 'The first picture attached is' : `The first ${frames.length} pictures attached are`} this scene as it is drawn now, at s = ${frames.map(t => t.toFixed(1)).join(', ')}${muted ? ', with most of their colour taken out: the colours are the look\'s, not theirs' : ''}. Redraw it in the style and look above and keep its blocking: what is where in the frame, what appears, moves and leaves when, the framing and the type on screen. Change how things are drawn, not where or when.` : '',
    plan && stage === 'free' ? `## What the scene must show
${frames?.length ? `The first ${frames.length === 1 ? 'picture attached is' : `${frames.length} pictures attached are`} its mock at s = ${frames.map(t => t.toFixed(1)).join(', ')}: a plain schematic, for review.` : 'Its mock is a plain schematic, for review.'} Its plan, with what each thing stands for ("means"):
\`\`\`json
${plan}
\`\`\`
This says what the scene shows and when, not how or where to draw it. Stage it anew in the look: depict each thing as this look does (the style's depiction of it, from its helpers), and choose where things sit, the camera (push in, pan, pull out to reveal) and the scale, so the scene is a designed frame of this look and not the mock recoloured. Keep exactly:
- every beat at its time, and what each beat makes visible;
- the one thing to look at in each beat: the eye goes there;
- the counts, order, values and words on screen (the same words, in the same letter case);
- every line under "Must keep" above;
- the holds: where the plan has no step, nothing moves.
Give every label, number and sign clear space of its own: nothing sits on another thing unless the plan puts it "on" it.` : '',
    plan && stage === 'keep' ? `## The scene as blocked in its mock
Its mock plan: things at positions on the 1600 × 900 frame (centres and sizes) and timed steps (show, hide, move, highlight, set, point, count, at seconds into the scene)${frames?.length ? ', drawn in the pictures above' : ''}:
\`\`\`json
${plan}
\`\`\`
Redraw it in the style and look above and keep this blocking: every thing where the plan puts it, every step at its time, the same words on screen in the same letter case. The plan says what is where and when, not how it looks: draw each thing as this look draws it (the style's helpers wherever one fits) and show a highlight, a pointer or a count the way the look would. The plan comes from the reviewed storyboard: where it has no step, nothing moves, and its words are kept exactly. Every label, number and sign keeps clear space of its own.` : '',
    refs ? `## Look references\nThe ${refs === 1 ? 'last picture attached is a look reference' : `last ${refs} pictures attached are look references`}: draw so that this scene could sit beside ${refs === 1 ? 'it' : 'them'}.` : '',
    current && keepBlocking ? `## The scene as it is now\n\`\`\`js\n${current}\n\`\`\`\nRedraw it in the style and look above and keep its blocking: what is where, what appears, moves and leaves when (every beat at its time), the camera keys and the type. Change only how things are drawn: colours from P (none written into the scene but a chapter theme's), the style's helpers in place of the scene's own drawing wherever one fits, and the line, texture, shading and type the look asks for.`
      : current ? `## The scene as it is now\n\`\`\`js\n${current}\n\`\`\`\nRevise it as asked below; keep what works.` : '',
    examples?.length ? examplesSection(examples) : '',
    direction?.trim() ? `## ${keepBlocking ? 'Also change' : 'What to change'}\n${direction.trim()}` : '',
    `## Write it\nReply with one \`\`\`js block, nothing else, that defines function draw(c, s, d) and any helpers only this scene needs.`,
  ].filter(Boolean).join('\n\n');
}

/**
 * Extend a finished style with the look's manner (STYLE_SKILLS), learnt from the scenes drawn in it: every scene
 * keeps drawing as it does, and new ones, by any model, compose the look instead of working it out again.
 */
export function teachStylePrompt({ name, notes, style, examples }: { name: string; notes: string; style: string; examples: SceneExample[] }): string {
  return [
    `# Teach the style of "${name}"`,
    notes.trim() ? `## Its art direction\n${notes.trim()}` : '',
    `## The style\n\`\`\`js\n${promptStyle(style)}\n\`\`\``,
    `## Scenes drawn in it\nFinished and approved. They show this look's manner: how it brings things on, points the eye, labels and links things, and lays out a frame.\n\n${examples.map(e => `### ${e.title}${e.note ? ` (${e.note})` : ''}\n\`\`\`js\n${e.code}\n\`\`\``).join('\n\n')}`,
    `## Extend it
Other artists, some far less experienced, will now draw new scenes in this look from the style alone. Keep every line of it working: every key of P, LOOK, background, overlay and every helper, with its name, arguments and drawing unchanged. The scenes above call them and must draw exactly as they do now. Add:
${STYLE_SKILLS}
Make the new helpers what the scenes above do again and again, made reusable: their eases and timings, their way of pointing and labelling, and their sizes and margins in the recipe.`,
    `## Write it\nReply with one \`\`\`js block, nothing else: the whole style, extended.`,
  ].filter(Boolean).join('\n\n');
}

/** What a taught style lacks of the contract and its recipe. */
export function missingSkills(style: string): string[] {
  const missing: string[] = STYLE_CONTRACT.filter(n => !new RegExp(`\\bfunction\\s+${n}\\s*\\(|\\bconst\\s+${n}\\s*=`).test(style)).map(n => `${n}()`);
  if (!/\/\*\s*RECIPE\b/.test(style)) missing.push('the /* RECIPE */ comment');
  return missing;
}

/** The repair turn after code that failed its check. */
export const repairCodePrompt = (errors: string[]) =>
  `That code failed when it was run:\n${errors.slice(0, 8).map(e => `- ${e}`).join('\n')}\n\nFix it and reply with the whole corrected code in one \`\`\`js block, nothing else.`;

export interface ConnectPromptInput {
  doc: StoryboardDoc;
  /** The scene to connect to the one before it. */
  index: number;
  style: string;
  /** Its code, and the code of the scene before it, both in the look. */
  code: string;
  before: string;
  /** Whether the last frame before and the first frame of this scene are attached (they are drawn in the page). */
  pictures?: boolean;
  /** The director's scenes: the boundary the scene before closes on and this one opens on. */
  shots?: Direction['scenes'];
  /** What the creator said about this cut, watching the video. */
  note?: string;
  /** How many pictures attached after the frames are the creator's, with the note: what they mean. */
  notePictures?: number;
  /** The scene before was revised in this run, so its picture may be from before that. */
  revisedBefore?: boolean;
  /** The scene before plays in another look than this scene (sceneLooks): the cut is a move from that look into this one. */
  across?: { name: string; notes: string; spec?: LookSpec; closes?: string };
  /** The style is in the system prompt (sceneSystem), so it is not written into the request again. */
  sharedStyle?: boolean;
  /** The things this scene shows for sure that the style has a helper for: asked for, never required. */
  owed?: { name: string; helper: string }[];
}

/** The transition a connect between two looks chose, from its reply's first line: "// Transition: wipe". */
export function chosenTransition(code: string): Transition | undefined {
  const t = /^\s*\/\/\s*Transition:\s*([a-z]+)/i.exec(code)?.[1]?.toLowerCase();
  return (TRANSITIONS as readonly string[]).includes(t ?? '') ? t as Transition : undefined;
}

/** What connecting asks when the scene before is in another look: the opening is the move from that look into this one. */
function acrossSection(index: number, a: NonNullable<ConnectPromptInput['across']>, now: Transition): string {
  const notes = a.notes.trim(), clip = notes.length > 1200 ? `${notes.slice(0, 1199)}…` : notes;
  return `## The cut is between two looks
Scene ${pad2(index)} plays in another of this video's looks, "${a.name}"${clip ? `:\n${clip}` : '.'}${a.spec?.signatures.length ? `\nWhat makes it that look: ${a.spec.signatures.join('; ')}.` : ''}${a.closes ? `\nIt closes on: ${a.closes}` : ''}
This scene is in the look of the style below, and its code runs on that style only: the other look's helpers do not exist here. Its code is shown so you know what is where at the cut, not to call.
Design this scene's opening as the move from that look into this one, so the change of look reads as intended, never as a jump:
- Over the first 0.6 to 1.5 s, carry the viewer across: what both scenes show (an object, a label, a shape, the place the eye is) starts where and as big as it was at the end of scene ${pad2(index)}, redrawn in this look's own hand, then carries on; this look's ground and medium arrive as a move that suits both (ink or paint spreading from that thing, a sheet sliding over, a wipe along a line scene ${pad2(index)} ends on, a push through the old frame).
- Then the scene carries on as planned, every beat at its time; the move takes nothing from the first beat.
- Choose the transition drawn for you at this cut (now ${now}), on the first line of your reply: \`// Transition: <one of ${TRANSITIONS.join(', ')}>\`. Dissolve, wipe, clock and iris show scene ${pad2(index)}'s last frame, in its own look, under this scene while they run (the first picture attached is that frame); cut, fade and punch show none of it; slide and whip push it away. Pick the one your opening is built on.`;
}

/** What a transition that shows the scene before means for carrying things over the cut. */
const JOINED: Partial<Record<Transition, string>> = {
  dissolve: 'While it runs, the last frame of the scene before mixes into this one: what starts where it was blends with itself, and what is new fades in over the old.',
  wipe: 'While it runs, the last frame of the scene before stays where this one has not been uncovered yet: what starts where it was continues across the edge.',
  clock: 'While it runs, the last frame of the scene before stays where this one has not been uncovered yet: what starts where it was continues across the edge.',
  iris: 'While it runs, the last frame of the scene before stays outside the opening circle: what starts where it was continues across the edge.',
  slide: 'It pushes the last frame of the scene before out to the left as this scene comes in from the right: the cut is a move to a new place, so nothing has to start where it was, and anything that does would show twice while it slides.',
  whip: 'It pushes the last frame of the scene before out to the left as this scene comes in from the right: the cut is a move to a new place, so nothing has to start where it was, and anything that does would show twice while it moves.',
};

/**
 * Connecting a scene to the one before it, once both are drawn in the look: the pictures attached are the last
 * frame of the scene before and the first frame of this one. Only the opening changes.
 */
export function connectPrompt({ doc, index, style, code, before, pictures = true, shots, note, notePictures = 0, revisedBefore, across, sharedStyle, owed = [] }: ConnectPromptInput): string {
  const s = doc.scenes[index], prev = doc.scenes[index - 1], closes = shots?.[prev.id]?.closes, opens = shots?.[s.id]?.opens, tr = transitionOf(s, shots?.[s.id]);
  // A cut out of a themed chapter into another: the theme's colours do not carry over.
  const left = prev.chapter !== s.chapter ? themeOf(doc, prev.id) : undefined;
  return [
    `# Connecting scene ${pad2(index + 1)} (${s.title}) to scene ${pad2(index)} (${prev.title})`,
    `Each scene was drawn on its own. ${pictures ? `The two pictures attached are the last frame of scene ${pad2(index)} and the first frame of scene ${pad2(index + 1)} as drawn now.` : `Read both scenes' code below for where everything is at the end of scene ${pad2(index)} and at the start of scene ${pad2(index + 1)}.`} Make the cut between them read as one video.`,
    pictures && revisedBefore ? `Scene ${pad2(index)} was just revised: its picture may be from before that, and its code below is current.` : '',
    note?.trim() ? `## What the creator said about this cut, watching the video\n${note.trim()}\nThis is why it is being connected again: make what the note is about read as one smooth move.${notePictures ? ` The ${notePictures === 1 ? 'last picture attached is' : `last ${notePictures} pictures attached are`} the creator's, with the note: what they mean, drawn in the look's own palette, line and texture.` : ''}` : '',
    across ? acrossSection(index, across, tr) : '',
    closes || opens ? `## Where the cut lands\n${closes ? `Scene ${pad2(index)} closes on: ${closes}\n` : ''}${opens ? `Scene ${pad2(index + 1)} was directed to open on: ${opens}\n` : ''}${prev.link ? `How the idea carries on: ${prev.link}\n` : ''}Start this scene on the frame scene ${pad2(index)} ends on: the same framing (zoom and pan), the same projection (isometric stays isometric, flat stays flat), everything both show in the same place, size and state. Where its directed opening differs (closer, another projection, another arrangement), get there by moving the camera or the things over the first second or two, as part of this scene, never by jumping at the cut.` : '',
    `## What to change
- Anything both scenes show (the same object, label or row of cells) starts this scene where the scene before left it: the same place, size, colour and state. Where it moves on, it moves from there.
- What the scene before shows and this one does not leaves at the cut or within the opening; what is new enters as this scene's beats say.
- Keep the transition into this scene (${tr}, drawn for you) and every beat at its time.${JOINED[tr] ? ` ${JOINED[tr]}` : ''} Change only the opening, without delaying a cue or animating over a hold. The accepted plan below wins if either drawing contradicts it; do not carry a mistake forward for continuity.`,
    `## Accepted scene constraints
Narration: ${narrationLine(s.narration)}
Beats: ${JSON.stringify(beatsOf(s))}
Exact text cues: ${JSON.stringify(s.type ?? [])}
Must keep: ${JSON.stringify(s.keep ?? [])}
Preserve counts, order, values and letter case. Keep the last beat visible through ${durationOf(s)} seconds. No new event, decorative motion or sound hit.`,
    `## The scene before, as drawn${across ? ` in ${across.name} (on that look's own style, not loaded here)` : ''}\n\`\`\`js\n${before}\n\`\`\``,
    `## This scene, as drawn\n\`\`\`js\n${code}\n\`\`\``,
    owed.length ? `## The style's helpers this scene draws with\nThis scene shows these for sure (carried over or in focus). The style's helper draws each one the way the look does in every scene: use it wherever you draw one, unless the scene as drawn pictures it its own way on purpose, then keep that.\n${owed.map(o => `- ${o.name}: ${o.helper}()`).join('\n')}` : '',
    doc.production?.continuity?.length ? `## Continuity rules\n${doc.production.continuity.map(c => `- ${c}`).join('\n')}` : '',
    themeSection(doc, s),
    left ? `## The cut leaves a themed chapter\nScene ${pad2(index)} closes chapter "${left.chapter.title}", whose theme is: ${left.theme.brief}\nIts colours belong to that chapter: what carries over the cut ${themeOf(doc, s.id) ? 'takes on this chapter\'s theme' : 'returns to the look\'s own palette'} over the opening, never at a jump.` : '',
    sharedStyle ? `## The video's style\n${SHARED_STYLE}` : `## The video's style (loaded before your code)\n\`\`\`js\n${promptStyle(style)}\n\`\`\``,
    across ? 'Reply with one ```js block, nothing else: its first line `// Transition: …`, then this scene\'s whole code, connected.' : 'Reply with one ```js block, nothing else: this scene\'s whole code, connected.',
  ].filter(Boolean).join('\n\n');
}
