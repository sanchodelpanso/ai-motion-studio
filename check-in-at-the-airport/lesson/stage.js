const __MEDIA = new URL('./media/', import.meta.url).href;
// check-in-at-the-airport: the stage's look and parts as one module (src/lesson/build.ts)
export default function (THREE, LINES, MODELS, ADD) {
"use strict";
const __overlay = (function () {
"use strict";
const W = 1600, H = 900;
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
}
// ---- figures: shaded forms, tones, rigs ----
const __tcache = new Map();
let __normCv = null;
function __rgb(col) {
  if (typeof col !== 'string') return null;
  let s = col.trim();
  let m = /^#([0-9a-f]{3,8})$/i.exec(s);
  if (!m && typeof OffscreenCanvas === 'function') {
    try { __normCv = __normCv || new OffscreenCanvas(1, 1).getContext('2d'); __normCv.fillStyle = '#000'; __normCv.fillStyle = s; s = String(__normCv.fillStyle); m = /^#([0-9a-f]{6})$/i.exec(s); } catch (e) { /* no canvas: not a colour we can shade */ }
  }
  if (m) {
    let h = m[1];
    if (h.length === 3 || h.length === 4) h = h.split('').map(q => q + q).join('');
    if (h.length !== 6 && h.length !== 8) return null;
    const n = parseInt(h.slice(0, 6), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const r = /^rgba?\(([^)]+)\)$/i.exec(s);
  if (!r) return null;
  const v = r[1].split(/[\s,\/]+/).filter(Boolean).map(parseFloat);
  return v.length >= 3 && v.slice(0, 3).every(isFinite) ? [v[0], v[1], v[2]] : null;
}
function __lin(v) { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }
function __gam(v) { v = v <= .0031308 ? 12.92 * v : 1.055 * Math.pow(Math.max(0, v), 1 / 2.4) - .055; return Math.round(clamp(v) * 255); }
function __oklab(c) {
  const r = __lin(c[0]), g = __lin(c[1]), b = __lin(c[2]);
  const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
  return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s];
}
function __hexLab(L, A, B) {
  const l = Math.pow(L + .3963377774 * A + .2158037573 * B, 3), m = Math.pow(L - .1055613458 * A - .0638541728 * B, 3), s = Math.pow(L - .0894841775 * A - 1.291485548 * B, 3);
  return '#' + [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s].map(v => __gam(v).toString(16).padStart(2, '0')).join('');
}
function __rgba(hex, a) { const c = __rgb(hex) || [0, 0, 0]; return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + clamp(a) + ')'; }
// tonesOf(col, k): the colour's tones in the look's light, from OKLab: the shade deeper and turned toward violet, the
// highlight lighter and turned toward gold, the line a dark tone of its own (mixed with the look's line colour)
function tonesOf(col, k) {
  const L0 = __look(), src = (typeof P !== 'undefined' && P && typeof col === 'string' && P[col]) || col;
  k = k ?? L0.shade ?? 1;
  const ink = (L0.line && L0.line.col) || '', key = src + '|' + k + '|' + ink;
  let t = __tcache.get(key);
  if (t) return t;
  const rgb = __rgb(src);
  if (!rgb) t = { base: src, shade: src, deep: src, hi: src, rim: src, line: ink || src };
  else {
    const [L, A, B] = __oklab(rgb), C = Math.hypot(A, B), h = Math.atan2(B, A);
    const turn = (to, max) => { const d = Math.atan2(Math.sin(to - h), Math.cos(to - h)); return h + Math.sign(d) * Math.min(Math.abs(d), max); };
    const mk = (l, cc, hh) => __hexLab(clamp(l), cc * Math.cos(hh), cc * Math.sin(hh));
    const VIOLET = 5.2, GOLD = 1.6;
    let line = mk(Math.min(L * .42, .34), C * .7, turn(VIOLET, .5));
    const ir = ink && __rgb(ink);
    if (ir) { const a = __oklab(__rgb(line)), b = __oklab(ir); line = __hexLab((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); }
    t = {
      base: src,
      shade: mk(L - .115 * k, C * (1 + .06 * k), turn(VIOLET, .12 * k)),
      deep: mk(L - .22 * k, C * (1 + .02 * k), turn(VIOLET, .26 * k)),
      hi: mk(Math.min(.98, L + .1 * k), C * .8, turn(GOLD, .1)),
      rim: mk(Math.min(.99, L + .17), C * .55, turn(GOLD, .1)),
      line,
    };
  }
  if (__tcache.size > 2000) __tcache.clear();
  __tcache.set(key, t);
  return t;
}
// A path to fill, from an SVG path string (cached), a Path2D, or a function building one, with its bounds when known.
function __pathBuilder() {
  const p = new Path2D(), b = [Infinity, Infinity, -Infinity, -Infinity];
  const add = (x, y) => { if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y; };
  return { p, b,
    moveTo(x, y) { add(x, y); p.moveTo(x, y); }, lineTo(x, y) { add(x, y); p.lineTo(x, y); },
    quadraticCurveTo(a, q, x, y) { add(a, q); add(x, y); p.quadraticCurveTo(a, q, x, y); },
    bezierCurveTo(a, q, e, f, x, y) { add(a, q); add(e, f); add(x, y); p.bezierCurveTo(a, q, e, f, x, y); },
    arc(x, y, r, a0 = 0, a1 = Math.PI * 2, ccw) { r = Math.max(0, r); add(x - r, y - r); add(x + r, y + r); p.arc(x, y, r, a0, a1, ccw); },
    arcTo(x1, y1, x2, y2, r) { add(x1, y1); add(x2, y2); p.arcTo(x1, y1, x2, y2, Math.max(0, r)); },
    ellipse(x, y, rx, ry = rx, rot = 0, a0 = 0, a1 = Math.PI * 2, ccw) { rx = Math.max(0, rx); ry = Math.max(0, ry); const R = Math.max(rx, ry); add(x - R, y - R); add(x + R, y + R); p.ellipse(x, y, rx, ry, rot, a0, a1, ccw); },
    rect(x, y, w, h) { add(x, y); add(x + w, y + h); p.rect(x, y, w, h); },
    roundRect(x, y, w, h, r = 0) { add(x, y); add(x + w, y + h); if (p.roundRect) p.roundRect(x, y, w, h, r); else p.rect(x, y, w, h); },
    closePath() { p.closePath(); },
  };
}
function __svgBounds(d) {
  const t = d.match(/[a-df-z]|[-+]?(?:\d*\.\d+|\d+\.?)(?:e[-+]?\d+)?/gi) || [];
  const b = [Infinity, Infinity, -Infinity, -Infinity], add = (x, y) => { if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y; };
  let i = 0, cmd = '', x = 0, y = 0, sx = 0, sy = 0;
  const num = () => parseFloat(t[i++]);
  while (i < t.length) {
    if (/[a-z]/i.test(t[i])) cmd = t[i++];
    const rel = cmd === cmd.toLowerCase(), C = cmd.toUpperCase(), ox = rel ? x : 0, oy = rel ? y : 0;
    if (C === 'Z') { x = sx; y = sy; if (i < t.length && !/[a-z]/i.test(t[i])) cmd = rel ? 'l' : 'L'; continue; }
    if (C === 'M' || C === 'L' || C === 'T') { x = ox + num(); y = oy + num(); add(x, y); if (C === 'M') { sx = x; sy = y; cmd = rel ? 'l' : 'L'; } }
    else if (C === 'H') { x = ox + num(); add(x, y); }
    else if (C === 'V') { y = oy + num(); add(x, y); }
    else if (C === 'C') { add(ox + num(), oy + num()); add(ox + num(), oy + num()); x = ox + num(); y = oy + num(); add(x, y); }
    else if (C === 'S' || C === 'Q') { add(ox + num(), oy + num()); x = ox + num(); y = oy + num(); add(x, y); }
    else if (C === 'A') { const r = Math.max(Math.abs(num()), Math.abs(num())); i += 3; const x0 = x, y0 = y; x = ox + num(); y = oy + num(); add(x, y); add((x0 + x) / 2 - r, (y0 + y) / 2 - r); add((x0 + x) / 2 + r, (y0 + y) / 2 + r); }
    else i++;
    if (!isFinite(x) || !isFinite(y)) break;
  }
  return isFinite(b[0]) ? b : null;
}
const __svgPaths = new Map();
function __pathOf(path) {
  if (typeof path === 'string') {
    let e = __svgPaths.get(path);
    if (!e) { e = { p: new Path2D(path), b: __svgBounds(path) }; if (__svgPaths.size > 1000) __svgPaths.clear(); __svgPaths.set(path, e); }
    return e;
  }
  if (typeof path === 'function') { const r = __pathBuilder(); path(r); return { p: r.p, b: isFinite(r.b[0]) ? r.b : null }; }
  return { p: path, b: null };
}
// shaded(c, path, col, o): a solid part filled in col and shaded as a rounded form in the look's light (see the kit's
// doc). The shade is an inset shadow of everything outside the part, thrown toward the light, so it hugs the outline on
// the far side whatever the shape; the light stays where it is on screen however the part is turned.
function shaded(c, path, col, o = {}) {
  const { p, b } = __pathOf(path), L0 = __look(), t = tonesOf(col, o.k);
  const m = c.getTransform(), dev = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) || 1;
  const bb = b || (o.size ? [-o.size / 2, -o.size / 2, o.size / 2, o.size / 2] : [-40, -40, 40, 40]);
  const bw = bb[2] - bb[0], bh = bb[3] - bb[1], s = Math.max(2, Math.min(bw, bh)) * (o.soft ?? 1);
  const lt = o.light || L0.light || [-.6, -.8], ln = Math.hypot(lt[0], lt[1]) || 1, lx = lt[0] / ln, ly = lt[1] / ln;
  // the light's direction in the part's own units, for what is placed in them (the highlight, the heavier line)
  const det = m.a * m.d - m.b * m.c || 1, iu = (m.d * lx - m.c * ly) / det, iv = (-m.b * lx + m.a * ly) / det, il = Math.hypot(iu, iv) || 1, ux = iu / il, uy = iv / il;
  const pad = s * 1.5 + 8, ring = new Path2D();
  ring.rect(bb[0] - pad, bb[1] - pad, bw + pad * 2, bh + pad * 2); ring.addPath(p);
  c.save();
  if (o.a != null) c.globalAlpha *= clamp(o.a);
  c.fillStyle = t.base; c.fill(p);
  if (!o.flat && L0.flat !== true) {
    c.save(); c.clip(p);
    const inset = (col2, d, blur, a) => {
      if (!(a > 0)) return;
      c.save(); c.globalAlpha *= a; c.shadowColor = col2; c.shadowBlur = blur * dev;
      c.shadowOffsetX = lx * d * dev; c.shadowOffsetY = ly * d * dev;
      c.fillStyle = col2; c.fill(ring, 'evenodd'); c.restore();
    };
    inset(t.shade, s * .22, s * .38, .95);
    inset(t.deep, s * .07, s * .1, .55);
    if (o.rim) inset(t.rim, -s * .04, s * .05, typeof o.rim === 'number' ? o.rim : .8);
    if (o.hi !== false) {
      const k = typeof o.hi === 'number' ? o.hi : 1, cx = (bb[0] + bb[2]) / 2 + ux * bw * .2, cy = (bb[1] + bb[3]) / 2 + uy * bh * .2, r = s * .45 * Math.max(.2, k);
      const g = c.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, __rgba(t.hi, .75 * Math.min(1, k))); g.addColorStop(1, __rgba(t.hi, 0));
      c.fillStyle = g; c.fillRect(bb[0] - 2, bb[1] - 2, bw + 4, bh + 4);
    }
    c.restore();
  }
  const lw = o.lw ?? (L0.line && L0.line.lw) ?? 3;
  if (o.line !== false && (o.line !== undefined || L0.line) && lw > 0) {
    c.lineJoin = 'round'; c.lineCap = 'round'; c.lineWidth = lw;
    c.strokeStyle = typeof o.line === 'string' ? ((typeof P !== 'undefined' && P && P[o.line]) || o.line) : t.line;
    const wt = o.weight ?? .5;
    if (wt > 0) { c.save(); c.clip(ring, 'evenodd'); c.translate(-ux * lw * wt, -uy * lw * wt); c.stroke(p); c.restore(); }
    c.stroke(p);
  }
  c.restore();
}
// rig: a jointed figure. Bones hang down +y from their joints; a bone's matrix is its parent's, then its joint
// (at + the pose's x, y), its turn (rot + the pose's) and the pose's squash. reach bends a bone and its parent so the
// bone's tip lands on a point (two-bone IK, law of cosines).
const __rigCache = new WeakMap();
function __rigSort(bones) {
  let e = __rigCache.get(bones);
  if (e) return e;
  const names = Object.keys(bones), order = [], seen = new Set();
  const visit = n => { if (seen.has(n)) return; seen.add(n); const pa = bones[n].parent; if (pa && bones[pa]) visit(pa); order.push(n); };
  names.forEach(visit);
  const draw = names.map((n, i) => [n, i]).sort((a, b) => ((bones[a[0]].z || 0) - (bones[b[0]].z || 0)) || a[1] - b[1]).map(a => a[0]);
  e = { order, draw };
  __rigCache.set(bones, e);
  return e;
}
const __mul = (A, B) => [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3], A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]];
const __ang = (vx, vy) => Math.atan2(-vx, vy);
function __rigWorld(bones, S) {
  const M = {};
  for (const n of __rigSort(bones).order) {
    const b = bones[n], s = S[n], at = b.at || [0, 0], r = (b.rot || 0) + s.rot, cs = Math.cos(r), sn = Math.sin(r);
    const local = [cs * s.sx, sn * s.sx, -sn * s.sy, cs * s.sy, at[0] + s.x, at[1] + s.y];
    M[n] = b.parent && M[b.parent] ? __mul(M[b.parent], local) : local;
  }
  return M;
}
function __rigSolve(bones, pose) {
  if (pose && pose.__mix) {
    const [a, q, k] = pose.__mix, A = __rigSolve(bones, a), B = __rigSolve(bones, q), out = {};
    for (const n in bones) { const u = A[n], v = B[n]; out[n] = { rot: u.rot + Math.atan2(Math.sin(v.rot - u.rot), Math.cos(v.rot - u.rot)) * k, x: lerp(u.x, v.x, k), y: lerp(u.y, v.y, k), sx: lerp(u.sx, v.sx, k), sy: lerp(u.sy, v.sy, k) }; }
    return out;
  }
  pose = pose || {};
  const out = {};
  for (const n in bones) {
    const v = pose[n];
    out[n] = typeof v === 'number' ? { rot: v, x: 0, y: 0, sx: 1, sy: 1 } : v && typeof v === 'object' ? { rot: v.rot || 0, x: v.x || 0, y: v.y || 0, sx: v.sx ?? 1, sy: v.sy ?? 1 } : { rot: 0, x: 0, y: 0, sx: 1, sy: 1 };
  }
  for (const end in pose.reach || {}) {
    const B = bones[end], A = B && bones[B.parent], tg = pose.reach[end];
    if (!A || !tg || !B.at) continue;
    const l1 = Math.hypot(B.at[0], B.at[1]), l2 = B.len || 0;
    if (!(l1 > 0) || !(l2 > 0)) continue;
    const M = __rigWorld(bones, out), Ma = M[B.parent], Mp = A.parent ? M[A.parent] : null, ja = [Ma[4], Ma[5]];
    const dx = tg[0] - ja[0], dy = tg[1] - ja[1], dd = clamp(Math.hypot(dx, dy), Math.abs(l1 - l2) + 1e-3, l1 + l2 - 1e-3);
    const bend = (tg[2] ?? B.bend ?? 1) >= 0 ? 1 : -1, a = Math.acos(clamp((l1 * l1 + dd * dd - l2 * l2) / (2 * l1 * dd), -1, 1));
    const t1 = __ang(dx, dy) + bend * a, jb = [ja[0] - Math.sin(t1) * l1, ja[1] + Math.cos(t1) * l1], t2 = __ang(tg[0] - jb[0], tg[1] - jb[1]);
    const up = Mp ? Math.atan2(Mp[1], Mp[0]) : 0;
    out[B.parent].rot = t1 - __ang(B.at[0], B.at[1]) - up - (A.rot || 0);
    out[end].rot = t2 - (up + (A.rot || 0) + out[B.parent].rot) - (B.rot || 0);
  }
  return out;
}
function __rigExtra(pose) {
  if (!pose) return {};
  if (!pose.__mix) return pose;
  const [a, b, k] = pose.__mix, A = __rigExtra(a), B = __rigExtra(b), out = Object.assign({}, A);
  for (const key in B) out[key] = typeof A[key] === 'number' && typeof B[key] === 'number' ? lerp(A[key], B[key], k) : k < .5 && key in A ? A[key] : B[key];
  return out;
}
// poseMix(a, b, k): pose a turning into pose b as k goes 0→1
function poseMix(a, b, k) { return !(k > 0) ? a : k >= 1 ? b : { __mix: [a, b, k] }; }
// vec: one of the board's traced things (__VEC: tools/motion/vectors.ts): its shapes in their stacking order, each
// moved by its part's matrix (the rig's, a bone at each part's joint), so a part turns about its joint in place.
const __vecPaths = new Map(), __vecBones = new Map();
function __vecRig(name, V) {
  let b = __vecBones.get(name);
  if (b) return b;
  const cx = V.s[0] / 2, cy = V.s[1] / 2, bones = {};
  V.j.forEach(([n, jx, jy, pi]) => { const up = pi >= 0 ? V.j[pi] : null; bones[n] = up ? { parent: up[0], at: [jx - up[1], jy - up[2]] } : { at: [jx - cx, jy - cy] }; });
  b = { bones, cx, cy };
  __vecBones.set(name, b);
  return b;
}
// vec(c, name, x, y, h, o): the traced thing h px tall centred on x, y (o.anchor 'bottom': on its feet); its joints
function vec(c, name, x, y, h, o = {}) {
  const V = typeof __VEC !== 'undefined' ? __VEC[name] : null;
  if (!V) { c.save(); c.strokeStyle = '#999'; c.setLineDash([6, 5]); c.strokeRect(x - h * .3, y - h / 2, h * .6, h); c.restore(); return null; }
  const { bones, cx, cy } = __vecRig(name, V), k = o.w ? o.w / V.s[0] : h / V.s[1], f = o.flip ? -1 : 1;
  const M = __rigWorld(bones, __rigSolve(bones, o.pose)), hide = o.hide ? new Set(o.hide) : null, only = o.only ? new Set(o.only) : null;
  const T = V.j.map(([n, jx, jy]) => __mul(M[n], [1, 0, 0, 1, -jx, -jy])), root = [1, 0, 0, 1, -cx, -cy];
  const ay = o.anchor === 'bottom' ? y - V.s[1] * k / 2 : y;
  c.save(); c.translate(x, ay); c.scale(k * f, k);
  if (o.a != null) c.globalAlpha *= clamp(o.a);
  const base = c.getTransform();
  for (let i = 0; i < V.p.length; i++) {
    const q = V.p[i], pi = q[2], pn = pi >= 0 ? V.j[pi][0] : '';
    if ((hide && hide.has(pn)) || (only && !only.has(pn))) continue;
    let p = __vecPaths.get(name + ':' + i);
    if (!p) { p = new Path2D(q[0]); __vecPaths.set(name + ':' + i, p); }
    const m = pi >= 0 ? T[pi] : root;
    c.setTransform(base); c.transform(m[0], m[1], m[2], m[3], m[4], m[5]);
    c.fillStyle = o.fill || q[1]; c.fill(p);
  }
  c.restore();
  const parts = {};
  V.j.forEach(([n]) => { const m = M[n]; parts[n] = { x: x + k * f * m[4], y: ay + k * m[5], a: f * Math.atan2(m[1], m[0]) }; });
  return { w: V.s[0] * k, h: V.s[1] * k, parts };
}
// thru(c, pts, o): a smooth path through points (Catmull-Rom laid as cubic Béziers), the way a part drawn from a measure
// (tools/motion/measures.ts) turns a region's outline into curves; a point [x, y, 1] is a corner the curve turns sharply at.
function thru(c, pts, o = {}) {
  const n = pts.length, closed = o.open !== true, k = (o.k ?? 1) / 6;
  if (o.begin !== false) c.beginPath();
  if (n < 2) return c;
  const at = i => pts[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))];
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    const s1 = p1[2] ? 0 : k, s2 = p2[2] ? 0 : k;
    c.bezierCurveTo(p1[0] + (p2[0] - p0[0]) * s1, p1[1] + (p2[1] - p0[1]) * s1, p2[0] - (p3[0] - p1[0]) * s2, p2[1] - (p3[1] - p1[1]) * s2, p2[0], p2[1]);
  }
  if (closed) c.closePath();
  return c;
}
// skel / skelPose / skin / skelAt: bones under a part's own shapes, so a limb drawn as points (thru) bends at its joints
// instead of breaking there: each point follows the bones near it, blended only where two bones meet.
function skel(def) {
  const K = {};
  for (const n of __skelOrder(def)) { const b = def[n]; K[n] = { from: b.from, to: b.to, parent: b.parent, len: Math.hypot(b.to[0] - b.from[0], b.to[1] - b.from[1]), dir: Math.atan2(b.to[1] - b.from[1], b.to[0] - b.from[0]) }; }
  return K;
}
function __skelOrder(def) {
  const out = [], seen = new Set(), walk = n => { if (seen.has(n) || !def[n]) return; seen.add(n); if (def[n].parent) walk(def[n].parent); out.push(n); };
  Object.keys(def).forEach(walk);
  return out;
}
// skelPose(K, angles, {reach: {bone: [x, y]}, bend: {bone: 1 | -1}}): each bone turned by its angle about its joint, carrying
// the bones hung from it; reach turns a bone and its parent so the bone's end lands on the point (two-bone IK, bending
// to the side bend says), out of reach it points straight at it.
function skelPose(K, angles = {}, o = {}) {
  const a = { ...angles }, M = {}, R = (ang, x, y) => { const c = Math.cos(ang), s = Math.sin(ang); return [c, s, -s, c, x - c * x + s * y, y - s * x - c * y]; };
  const solve = () => { for (const n in K) { const b = K[n]; M[n] = __mul(b.parent ? M[b.parent] : [1, 0, 0, 1, 0, 0], R(a[n] || 0, b.from[0], b.from[1])); } };
  solve();
  for (const [n, target] of Object.entries(o.reach || {})) {
    const b = K[n], up = b && K[b.parent];
    if (!up) continue;
    const base = up.parent ? M[up.parent] : [1, 0, 0, 1, 0, 0], j = [base[0] * up.from[0] + base[2] * up.from[1] + base[4], base[1] * up.from[0] + base[3] * up.from[1] + base[5]];
    const baseAng = Math.atan2(base[1], base[0]), dx = target[0] - j[0], dy = target[1] - j[1], d = Math.min(Math.hypot(dx, dy), up.len + b.len - 1e-3);
    const side = (o.bend && o.bend[n]) || 1, cosA = clamp((up.len * up.len + d * d - b.len * b.len) / (2 * up.len * d), -1, 1);
    const toT = Math.atan2(dy, dx), upAng = toT - side * Math.acos(cosA);
    const elbow = [j[0] + Math.cos(upAng) * up.len, j[1] + Math.sin(upAng) * up.len], foreAng = Math.atan2(target[1] - elbow[1], target[0] - elbow[0]);
    a[b.parent] = upAng - up.dir - baseAng;
    a[n] = foreAng - b.dir - (upAng - up.dir);
    solve();
  }
  return { K, M, angles: a };
}
// skin(S, pts, {soft = 14, only}): the points moved by the posed bones: each follows its nearest bone, blended with the
// others within soft units of as near, so a shape round a joint bends smoothly; a point's third value (a corner) is kept.
function skin(S, pts, o = {}) {
  const names = o.only || Object.keys(S.K), soft = o.soft ?? 14;
  return pts.map(p => {
    const d = names.map(n => { const b = S.K[n], vx = b.to[0] - b.from[0], vy = b.to[1] - b.from[1], t = clamp(((p[0] - b.from[0]) * vx + (p[1] - b.from[1]) * vy) / (b.len * b.len || 1)); return Math.hypot(p[0] - b.from[0] - vx * t, p[1] - b.from[1] - vy * t); });
    const near = Math.min(...d);
    let wx = 0, wy = 0, ws = 0;
    names.forEach((n, i) => { const w = Math.exp(-Math.pow((d[i] - near) / soft, 2)), m = S.M[n]; wx += w * (m[0] * p[0] + m[2] * p[1] + m[4]); wy += w * (m[1] * p[0] + m[3] * p[1] + m[5]); ws += w; });
    return p.length > 2 ? [wx / ws, wy / ws, p[2]] : [wx / ws, wy / ws];
  });
}
// skelAt(S, bone, [x, y]): where a point carried wholly by one bone is now (a hand, a cuff, a detail on the limb).
function skelAt(S, n, p) { const m = S.M[n]; return [m[0] * p[0] + m[2] * p[1] + m[4], m[1] * p[0] + m[3] * p[1] + m[5]]; }
// rig(c, x, y, sc, bones, pose, o): the figure drawn at x, y scaled by sc (o.flip mirrors it); where each bone is drawn
function rig(c, x, y, sc, bones, pose, o = {}) {
  const S = __rigSolve(bones, pose), M = __rigWorld(bones, S), f = o.flip ? -1 : 1, extra = __rigExtra(pose);
  for (const n of __rigSort(bones).draw) {
    const b = bones[n];
    if (typeof b.draw !== 'function') continue;
    const m = M[n];
    c.save(); c.translate(x, y); c.scale(sc * f, sc); c.transform(m[0], m[1], m[2], m[3], m[4], m[5]);
    b.draw(c, { name: n, far: !!b.far, len: b.len || 0, pose: extra, flip: f < 0 });
    c.restore();
  }
  const out = {};
  for (const n in M) {
    const m = M[n], l = bones[n].len || 0;
    out[n] = { x: x + sc * f * (m[2] * l + m[4]), y: y + sc * (m[3] * l + m[5]), jx: x + sc * f * m[4], jy: y + sc * m[5], a: f * Math.atan2(m[1], m[0]) };
  }
  return out;
}

const P = { bg: '#101215', bg2: '#1c2026', ink: '#f6f3ec', ind: '#14171b', muted: '#a7adb6', dim: '#646b75', shadow: 'rgba(0,0,0,.32)', deep: '#000000', accent: '#ffd166', warn: '#ff6b5a' };
const LOOK = { r: 999 };
function background(c, s) {}
;const __VEC = {};

const __components = {};
__components["text"] = (function () {

function __col(v, d) { return (typeof P !== 'undefined' && P && P[v]) || (typeof v === 'string' && /^(#|rgb|hsl)/.test(v) ? v : (P && P[d]) || '#fff'); }
function __e(v) { v = Math.max(0, Math.min(1, v)); return 1 - Math.pow(1 - v, 3); }
function draw(c, p, ch, x) {
  if (!(ch.in > 0) || !p.text) return;
  const [bx, , bw] = x.box || [-320, -45, 640, 90], col = __col(p.color, 'ink'), size = p.size || 56;
  const ax = p.align === 'left' ? bx : p.align === 'right' ? bx + bw : 0;
  if (p.role === 'label') { pill(c, p.text, ax, 0, __e(ch.in), { size: size * .55, align: p.align || 'center', fill: col }); return; }
  if (p.role === 'typed') { const cps = 28; typeOn(c, p.text, ax, 0, ch.in * String(p.text).length / cps, 0, { size, col, align: p.align || 'left', caret: ch.in < 1 }); return; }
  c.save(); c.globalAlpha *= __e(ch.in); c.translate(0, (1 - __e(ch.in)) * size * .3);
  c.font = FD(size); c.fillStyle = col; c.textAlign = p.align || 'center'; c.textBaseline = 'middle'; c.fillText(String(p.text), ax, 0);
  c.restore();
}
;return typeof draw === 'function' ? draw : null;
})();
if (!__components["text"]) throw new Error("Component \"text\" defines no function draw(c, p, ch, x).");
__components["media"] = (function () {

function __e(v) { v = Math.max(0, Math.min(1, v)); return 1 - Math.pow(1 - v, 3); }
function draw(c, p, ch, x) {
  if (!(ch.in > 0) || !p.asset) return;
  const [bx, by, bw, bh] = x.box || [-240, -135, 480, 270];
  pic(c, p.asset, bx + bw / 2, by + bh / 2, bw, bh, { a: __e(ch.in), sc: .96 + .04 * __e(ch.in), fit: p.fit || 'contain', at: ch.play || 0 });
}
;return typeof draw === 'function' ? draw : null;
})();
if (!__components["media"]) throw new Error("Component \"media\" defines no function draw(c, p, ch, x).");
__components["tag"] = (function () {

function __col(v, d) { return (typeof P !== 'undefined' && P && P[v]) || (typeof v === 'string' && /^(#|rgb|hsl)/.test(v) ? v : (P && P[d]) || '#fff'); }
function __e(v) { v = Math.max(0, Math.min(1, v)); return 1 - Math.pow(1 - v, 3); }
function draw(c, p, ch, x) {
  if (!(ch.in > 0)) return;
  const col = __col(p.color, 'ink'), to = p._to;
  if (to) { c.save(); c.strokeStyle = col; c.lineWidth = 2; c.setLineDash([6, 5]); c.beginPath(); c.moveTo(0, 0); c.lineTo(to[0] * __e(ch.in), to[1] * __e(ch.in)); c.stroke(); c.restore(); dot(c, to[0], to[1], 6 * __e(ch.in), { fill: col }); }
  if (p.text) pill(c, p.text, 0, 0, __e(ch.in), { size: p.size || 26, fill: col });
}
;return typeof draw === 'function' ? draw : null;
})();
if (!__components["tag"]) throw new Error("Component \"tag\" defines no function draw(c, p, ch, x).");
__components["flow"] = (function () {

function __col(v, d) { return (typeof P !== 'undefined' && P && P[v]) || (typeof v === 'string' && /^(#|rgb|hsl)/.test(v) ? v : (P && P[d]) || '#fff'); }
function draw(c, p, ch, x) {
  const a = p._from, b = p._to;
  if (!a || !b || !(ch.in > 0)) return;
  const col = __col(p.color, 'accent'), bend = p.bend || 0;
  arrow(c, a[0], a[1], b[0], b[1], ch.in, { col, lw: p.width || 5, head: p.head !== 'no', bend });
  if (ch.run > 0 && ch.run < 1) {
    const mx = (a[0] + b[0]) / 2 - (b[1] - a[1]) * bend, my = (a[1] + b[1]) / 2 + (b[0] - a[0]) * bend, t = ch.run;
    dot(c, (1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * mx + t * t * b[0], (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * my + t * t * b[1], (p.width || 5) * 1.8, { fill: col });
  }
}
;return typeof draw === 'function' ? draw : null;
})();
if (!__components["flow"]) throw new Error("Component \"flow\" defines no function draw(c, p, ch, x).");
__components["focus"] = (function () {

function __col(v, d) { return (typeof P !== 'undefined' && P && P[v]) || (typeof v === 'string' && /^(#|rgb|hsl)/.test(v) ? v : (P && P[d]) || '#fff'); }
function __e(v) { v = Math.max(0, Math.min(1, v)); return 1 - Math.pow(1 - v, 3); }
function draw(c, p, ch, x) {
  const r = p._rect;
  if (!r || !(ch.in > 0)) return;
  const pad = p.pad == null ? 18 : p.pad, col = __col(p.color, 'accent'), k = __e(ch.in);
  const x0 = r[0] - pad, y0 = r[1] - pad, w = r[2] + pad * 2, h = r[3] + pad * 2;
  if (p.style === 'ring') { ring(c, x0 + w / 2, y0 + h / 2, Math.hypot(w, h) / 2, k, { col, lw: 4 }); return; }
  if (p.style === 'box') { trace(c, x0, y0, w, h, (typeof LOOK !== 'undefined' && LOOK && LOOK.r) || 8, k, col, 4); return; }
  const L = Math.min(w, h) * .22 * k;
  c.save(); c.strokeStyle = col; c.lineWidth = 4; c.lineCap = 'square'; c.globalAlpha *= Math.min(1, ch.in * 2);
  for (const [cx, cy, sx, sy] of [[x0, y0, 1, 1], [x0 + w, y0, -1, 1], [x0, y0 + h, 1, -1], [x0 + w, y0 + h, -1, -1]]) {
    c.beginPath(); c.moveTo(cx, cy + sy * L); c.lineTo(cx, cy); c.lineTo(cx + sx * L, cy); c.stroke();
  }
  c.restore();
}
;return typeof draw === 'function' ? draw : null;
})();
if (!__components["focus"]) throw new Error("Component \"focus\" defines no function draw(c, p, ch, x).");
__components["placeholder"] = (function () {


function draw(c, p, ch, x) {
  if (!(ch.in > 0)) return;
  const [bx, by, bw, bh] = x.box || [-160, -90, 320, 180];
  c.save(); c.globalAlpha *= Math.min(1, ch.in); c.strokeStyle = (typeof P !== 'undefined' && P.ink) || '#fff'; c.lineWidth = 2; c.setLineDash([10, 7]);
  c.strokeRect(bx, by, bw, bh); c.setLineDash([]);
  c.fillStyle = c.strokeStyle; c.font = FM(Math.max(12, Math.min(28, bh / 6))); c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(String(p.label || 'placeholder'), bx + bw / 2, by + bh / 2);
  c.restore();
}
;return typeof draw === 'function' ? draw : null;
})();
if (!__components["placeholder"]) throw new Error("Component \"placeholder\" defines no function draw(c, p, ch, x).");
return { components: __components, frame: function (c, s, d, paint, prev) { __now = s; __frame(c, s, d, "cut", paint, prev); }, background: function (c, s) { __now = s; c.fillStyle = P.deep; c.fillRect(0, 0, W, H); c.save(); background(c, s); c.restore(); }, finish: function (c, s) { __now = s; if (typeof overlay === 'function') { c.save(); overlay(c, s); c.restore(); } } };
})();
/* RECIPE — Optical Daylight (3D): the look of the e-learning showcases' lessons (showcases/photography/design-system.md).
   A calm daylight studio: an endless cool-white sweep, one large soft key from the upper left, a cool fill, a room's
   reflections and soft contact shadows (the design's rgba(30, 41, 59, .14)), never a harsh black. Hardware is matte
   charcoal and anodized slate with cyan glass glints (P.charcoal, P.slate, P.glint); the interface's colours stay in
   the interface, the world only shows what the lesson is about.
   Units: 1 unit = 1 mm; y is up, the floor is y = 0 and things rest on it.
   FX: the picture as a whole, set by a part from its channels (lensfx): blur 0 (sharp) … 1 (the most): a depth of
   field round what the camera looks at, or `focus` mm from the camera when above 0; exposure, a multiplier; coc, the
   largest circle of confusion (at blur 1, for what is far behind the focus) as a fraction of the picture's width.
   Three.js add-ons come as ADD (RoundedBoxGeometry, RoomEnvironment, EffectComposer, RenderPass, BokehPass, OutputPass…);
   models and pictures as MODELS (load, texture), paths relative to the lesson's asset folder. */
const P = {
  // the interface's tokens, for the rare world part that shows one (a lit index mark)
  canvas: '#E8EEF2', surface: '#FFFFFF', subtle: '#F4F7FA', border: '#D9E2EC', ink: '#1E293B', inkSoft: '#52606D',
  teal: '#3B9AA9', mint: '#57B192', amber: '#EC9F5E', coral: '#E58074', blue: '#7E97BF',
  // optical hardware
  charcoal: '#2B323B', slate: '#454F5B', glint: '#64D2C6', black: '#14181D', rubber: '#1B2026', chrome: '#C9CED4',
  engrave: '#E8EEF2', light: '#F3FFFD',
};
// TUNE: exposure; key (strength), keyYaw/keyPitch (where it comes from), fill, hemi, env (the room's reflections);
// shadow (how dark the floor's shadow is), shadowSoft (its blur).
const TUNE = { exposure: 1, key: 2.3, keyYaw: -44, keyPitch: 56, fill: .55, hemi: .85, env: .9, shadow: .16, shadowSoft: 22 };
const FX = { on: false, blur: 0, focus: 0, exposure: 1, coc: .024 };

// ---- materials, each made once ----
const __mats = new Map();
function mat(col, o) {
  o = o || {};
  const key = col + JSON.stringify(o);
  if (!__mats.has(key)) __mats.set(key, new THREE.MeshStandardMaterial({ color: col, roughness: o.rough ?? .6, metalness: o.metal ?? 0, envMapIntensity: o.env ?? .7, side: o.side ?? THREE.FrontSide, ...(o.transparent && { transparent: true, opacity: o.opacity ?? 1, depthWrite: o.depthWrite ?? true }) }));
  return __mats.get(key);
}
const metal = (col, rough) => mat(col, { metal: .8, rough: rough ?? .34, env: 1 });

// ---- shapes ----
// a solid turned round the z axis (a lens's axis): its profile [[r, z], …] in mm, both sides drawn
function turned(profile, material, seg) {
  const g = new THREE.LatheGeometry(profile.map(([r, z]) => new THREE.Vector2(r, z)), seg ?? 128);
  g.rotateX(Math.PI / 2);
  const m = new THREE.Mesh(g, material); m.castShadow = true; m.receiveShadow = true;
  return m;
}
// a ring of a turned part as a band: r0 inside, r1 outside, from z0 to z1, its outer edges bevelled b
function band(r0, r1, z0, z1, material, b) {
  b = b ?? .8;
  return turned([[r0, z0], [r1 - b, z0], [r1, z0 + b], [r1, z1 - b], [r1 - b, z1], [r0, z1], [r0, z0]], material);
}
function rbox(w, h, d, material, r) {
  const g = new ADD.RoundedBoxGeometry(w, h, d, 3, Math.max(.01, Math.min(r ?? Math.min(w, h, d) * .15, w / 2 - .01, h / 2 - .01, d / 2 - .01)));
  const m = new THREE.Mesh(g, material); m.castShadow = true; m.receiveShadow = true;
  return m;
}
function named(o, name) { o.name = name; o.userData.part = name; return o; }
// a canvas texture, drawn in px
function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
// a picture by id (the lesson's assets, loaded before the stage draws): {img, w, h} or null
const asset = (id) => (globalThis.__ASSETS || {})[id] || null;
// a soft dark ellipse lying on the floor under a thing: its contact shadow (w across x, d along z)
function contact(w, d, strength) {
  const t = canvasTexture(256, 256, (x) => {
    const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, `rgba(30, 41, 59, ${strength ?? .14})`); g.addColorStop(.55, `rgba(30, 41, 59, ${(strength ?? .14) * .45})`); g.addColorStop(1, 'rgba(30, 41, 59, 0)');
    x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = .2; m.userData.flat = true; m.renderOrder = -1;
  return m;
}

// ---- the studio ----
const __S = { key: null, fill: null, hemi: null, floor: null };
function __sweep() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 576;
  const x = c.getContext('2d'), g = x.createRadialGradient(512, 230, 0, 512, 300, 720);
  g.addColorStop(0, '#FBFCFD'); g.addColorStop(.55, P.subtle); g.addColorStop(1, '#E3E9EE');
  x.fillStyle = g; x.fillRect(0, 0, 1024, 576);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function setup(scene, renderer) {
  renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = TUNE.exposure;
  scene.background = __sweep();
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new ADD.RoomEnvironment(), .04).texture; scene.environmentIntensity = TUNE.env; pm.dispose();
  scene.add(__S.hemi = new THREE.HemisphereLight('#FFFFFF', '#D9E2EC', TUNE.hemi));
  const key = __S.key = new THREE.DirectionalLight('#FFFDF8', TUNE.key); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.radius = TUNE.shadowSoft; key.shadow.blurSamples = 20; key.shadow.bias = -.0004; key.shadow.normalBias = .2;
  scene.add(key, key.target);
  scene.add(__S.fill = new THREE.DirectionalLight('#EEF4FF', TUNE.fill), __S.fill.target);
  const fl = __S.floor = new THREE.Mesh(new THREE.PlaneGeometry(40000, 40000), new THREE.ShadowMaterial({ color: P.ink, opacity: TUNE.shadow }));
  fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; fl.userData.flat = true; fl.name = 'floor'; scene.add(fl);
}
// the key, the fill and the shadow's box follow what the camera looks at, sized to how much of the floor it sees
const __v = new THREE.Vector3(), __d = new THREE.Vector3();
function __fit(camera) {
  camera.getWorldDirection(__d);
  const aim = __v.set(...(camera.userData.target || [0, 0, 0]));
  const dist = camera.position.distanceTo(aim), half = Math.max(80, dist * Math.tan((camera.fov || 30) * Math.PI / 360) * 2.2);
  const y = TUNE.keyYaw * Math.PI / 180, p = TUNE.keyPitch * Math.PI / 180, R = half * 4;
  const k = __S.key, s = k.shadow.camera;
  k.position.set(aim.x + Math.sin(y) * Math.cos(p) * R, aim.y + Math.sin(p) * R, aim.z + Math.cos(y) * Math.cos(p) * R); k.target.position.copy(aim);
  s.left = -half; s.right = half; s.top = half; s.bottom = -half; s.near = R * .2; s.far = R * 2; s.updateProjectionMatrix();
  k.shadow.radius = TUNE.shadowSoft; k.intensity = TUNE.key;
  __S.fill.position.set(aim.x + R * .7, aim.y + R * .25, aim.z + R * .3); __S.fill.target.position.copy(aim); __S.fill.intensity = TUNE.fill;
  __S.floor.position.x = aim.x; __S.floor.position.z = aim.z; __S.floor.material.opacity = TUNE.shadow;
  return dist;
}
// The depth of field: the scene drawn once into a picture with its depth (antialiased), then every pixel gathered from
// the pixels round it whose circles of confusion reach it (scatter as gather). A circle grows with the opening (FX.blur)
// and with how far a pixel is from the focus (|1 - focus / distance|). A sample behind a pixel spreads over it no more
// than the pixel's own blur, so a sharp subject keeps its edge and the blurred background never takes on its colour.
const __D = { rt: null, size: new THREE.Vector2(), at: [0, 0], mat: null, scene: null, cam: null };
function __dof() {
  if (__D.mat) return __D.mat;
  __D.mat = new THREE.ShaderMaterial({
    uniforms: { tColor: { value: null }, tDepth: { value: null }, near: { value: 1 }, far: { value: 1000 }, focus: { value: 300 }, cocMax: { value: 20 }, blur: { value: 0 }, texel: { value: new THREE.Vector2() } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `#include <packing>
      uniform sampler2D tColor; uniform sampler2D tDepth;
      uniform float near; uniform float far; uniform float focus; uniform float cocMax; uniform float blur; uniform vec2 texel;
      varying vec2 vUv;
      float dist(vec2 uv) { return -perspectiveDepthToViewZ(texture2D(tDepth, uv).x, near, far); }
      // under a pixel and a half a circle is sharp: it neither gathers nor spreads (a few stray samples would speckle an edge)
      float coc(float z) { float c = cocMax * blur * abs(1.0 - focus / max(z, 1.0)); return c < 1.5 ? 0.0 : min(cocMax, c); }
      void main() {
        // a pixel is as near as the nearest of it and its neighbours: an antialiased edge (its colour half the subject's,
        // its depth one sample's) belongs to the subject, so the outline is never eaten into by the blur behind it
        float zc = dist(vUv);
        for (int dy = -1; dy <= 1; dy++) for (int dx = -1; dx <= 1; dx++) zc = min(zc, dist(vUv + vec2(float(dx), float(dy)) * texel));
        float cc = coc(zc);
        vec3 c0 = texture2D(tColor, vUv).rgb;
        float w0 = 1.0 / max(cc * cc, 1.0);
        vec3 acc = c0 * w0; float wsum = w0;
        // 16 samples within 4 px, where a slightly blurred edge decides what a pixel takes, and 48 over the rest of the
        // circle; each weighs the area it stands for (64 spread evenly left an edge's few px to chance: speckle)
        float R = cocMax * blur, r0 = min(4.0, R);
        float spin = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831853;
        for (int i = 0; i < 64; i++) {
          float fi = float(i);
          bool inner = i < 16;
          float r = inner ? sqrt((fi + 0.5) / 16.0) * r0 : sqrt(r0 * r0 + (R * R - r0 * r0) * (fi - 15.5) / 48.0);
          float area = inner ? r0 * r0 / 16.0 : (R * R - r0 * r0) / 48.0, a = fi * 2.39996323 + spin;
          vec2 uv = vUv + vec2(cos(a), sin(a)) * r * texel;
          float zs = dist(uv), cs = coc(zs);
          float ce = zs > zc ? min(cs, cc) : cs;
          float w = area * smoothstep(r - 1.0, r + 0.5, ce) / max(ce * ce, 1.0);
          acc += texture2D(tColor, uv).rgb * w; wsum += w;
        }
        gl_FragColor = vec4(acc / wsum, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    depthTest: false, depthWrite: false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), __D.mat); quad.frustumCulled = false;
  __D.scene = new THREE.Scene(); __D.scene.add(quad);
  __D.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  return __D.mat;
}
function render(renderer, scene, camera) {
  const dist = __fit(camera);
  scene.environmentIntensity = TUNE.env; __S.hemi.intensity = TUNE.hemi;
  renderer.toneMappingExposure = TUNE.exposure * FX.exposure;
  if (!(FX.on && FX.blur > .002)) { renderer.render(scene, camera); return; }
  const size = renderer.getDrawingBufferSize(__D.size);
  if (!__D.rt || __D.at[0] !== size.x || __D.at[1] !== size.y) {
    __D.rt?.dispose();
    __D.rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(size.x, size.y) });
    __D.at = [size.x, size.y];
  }
  const u = __dof().uniforms;
  renderer.setRenderTarget(__D.rt); renderer.render(scene, camera); renderer.setRenderTarget(null);
  u.tColor.value = __D.rt.texture; u.tDepth.value = __D.rt.depthTexture;
  u.near.value = camera.near; u.far.value = camera.far;
  u.focus.value = FX.focus > 0 ? FX.focus : dist; u.blur.value = FX.blur;
  u.cocMax.value = FX.coc * size.x; u.texel.value.set(1 / size.x, 1 / size.y);
  renderer.render(__D.scene, __D.cam);
}

;const __components = { group: { build: function () { return new THREE.Group(); }, update: null } };
__components["airport"] = (function () {
// The airport lesson's stage, version 4 (showcases/english/lesson-plan.md "Version 4"): an illustrated terminal in
// layers. Four scenes (the check-in desk, the scales, the concourse under the departures board, the gate), each a
// background picture far off, the things in front of it nearer (the counter, Amy, a passenger, a queue post, the
// traveller's suitcase), so a camera that moves or a pointer that drifts sees them slide against each
// other. The pictures are generated (Higgsfield Nano Banana, showcases/english/v4/gen.sh) with nothing to read on them;
// every word and number is drawn here: the departures board's split-flap rows, the scales' display, the signs, the
// luggage tag. (The passport lies over the cards, so it is the page's own: editorial.ts.)
// A layer is placed by where it shows from the home camera (px of a 1440 × 810 frame, the camera 1511.5 away with a
// 30° lens, looking straight at the part's origin) and how deep it lies (z; 0 the counter's plane, nearer is +).
// Amy is a rig of drawn states in one frame (welcome, wave, listen, check, skeptic, nod, explain): the state asked for
// takes its place at once, and she blinks (a patch of closed eyes over the open ones). Nobody moves otherwise (the creator's
// rule): no one walks, slides or breathes; the people stand as drawn.
// Channels:
// - show: which step's scene, in the lesson's order (ORDER); between two different ones, a dip through paper;
// - amy: her state (0 welcome, 1 wave, 2 listen, 3 check, 4 skeptic, 5 nod, 6 explain);
// - queue: 1 the queue's things there (the post and its belt, the passenger ahead) → 0 gone as the camera steps up;
// - shoes / book / jacket / bottle: 0 in the suitcase → 1 in the carry-on (the jacket: worn); the display reads the weight;
// - unit: 0 kilos, 1 pounds on the display;
// - board, boardStep (added): the departures board: 0 Lisbon's gate not shown, 1 shown as 14 (flipping between);
//   2 at 10:10, Lisbon boarding; 3 Lyon's gate flipped from 22 to 40;
// - lit: 1 the Lisbon row lit on the board (found);
// - held: the thing being dragged out of the case (1 … 4, HELD), not drawn in it meanwhile;
// - drift: 0 → 1 a slow sway while a step rests.
const D0 = 1511.5, HW = 1440, HH = 810;
const FONT = '"Lesson Roboto Condensed", "Lesson DM Sans", sans-serif';
const INK = '#1B2A4A', CREAM = '#F7F3EA', IVORY = '#EFE8D8', TERRA = '#C86D51', SAGE = '#6E9B7B', GOLD = '#D9B872';
// the step's scene, in the lesson's order
const ORDER = ['desk', 'desk', 'concourse', 'desk', 'desk', 'scale', 'desk', 'desk', 'concourse', 'gate'];
const STATES = ['welcome', 'wave', 'listen', 'check', 'skeptic', 'nod', 'explain'];
const BLINKS = ['welcome', 'wave', 'listen', 'skeptic', 'explain'];
const HELD = ['shoes', 'book', 'jacket', 'bottle'];
const BAG = { start: 24.6, limit: 23, parts: { shoes: .9, book: .8, jacket: .7, bottle: .6 } };
// the board's flights: flight, destination, boarding time, gate, status early and late
const FLIGHTS = [
  ['BA458', 'MADRID', '09:55', '7', 'BOARDING', 'DEPARTED'],
  ['BA502', 'LISBON', '10:10', '14', 'ON TIME', 'BOARDING'],
  ['BA834', 'DUBLIN', '10:25', '31', 'ON TIME', 'ON TIME'],
  ['BA520', 'LYON', '10:40', '22', 'ON TIME', 'ON TIME'],
  ['BA552', 'ROME', '11:05', '9', 'ON TIME', 'ON TIME'],
];
const LISBON = 1, LYON = 3;

// each scene: its background (the picture's px size, how many home px one of its px is, the px at the frame's
// middle, its depth), and what stands in it
const SCENES = {
  desk: {
    bg: { asset: 'desk', pw: 1344, ph: 768, m: 1.307, cx: 672, cy: 384, z: -900 },
    amy: { cx: 978, top: 272, h: 344, z: -40 },
    layers: [
      { id: 'passenger', asset: 'passenger', at: [352, 500], w: 152, z: -120, order: 5, gate: 'queue' },
      { id: 'counter', asset: 'counter', at: [792, 664], w: 637, z: 0, order: 6 },
      { id: 'suitcase', asset: 'suitcase', at: [952, 898], w: 366, z: 430, order: 10 },
      { id: 'tag', draw: 'tag', at: [1062, 730], w: 150, h: 120, rot: 0, z: 440, order: 11 },
      { id: 'stanchion', asset: 'stanchion', at: [60, 700], w: 420, z: 560, order: 12, gate: 'queue' },
    ],
    // points for bubbles and pins, home px and depth
    anchors: { suitcase: [952, 800, 430], tag: [1074, 742, 440], monitor: [720, 430, 0] },
  },
  scale: {
    bg: { asset: 'scale', pw: 1484, ph: 768, m: 1.13, cx: 682, cy: 364.6, z: -300 },
    amy: { cx: 955, top: 118, h: 322, z: -300, order: 1 },
    front: { asset: 'scale-front', order: 2 }, near: { asset: 'scale-near', order: 2.8 },
    // the display's screen and the things in the case, in the picture's px
    on: [{ draw: 'lcd', corners: [[274, 359], [467, 349], [486, 446], [294, 467]], w: 520, h: 270 }],
    things: {
      jacket: { asset: 'item-jacket', from: [748, 590], w: 118, to: [960, 610] },
      book: { asset: 'item-book', from: [655, 590], w: 72, to: [1056, 608] },
      shoes: { asset: 'item-shoes', from: [562, 574], w: 84, to: [1004, 598] },
      bottle: { asset: 'item-bottle', from: [826, 566], w: 36, to: [948, 596] },
    },
    regions: { holdall: [836, 548, 1110, 768], case: [448, 430, 868, 716] },
    layers: [],
    panchors: { display: [380, 405], hang: [318, 452], holdall: [962, 588], case: [650, 520], bottleSpot: [948, 590], 'item-shoes': [562, 574], 'item-book': [655, 590], 'item-jacket': [748, 590], 'item-bottle': [826, 566] },
  },
  concourse: {
    bg: { asset: 'concourse', pw: 1344, ph: 768, m: 1.16, cx: 672, cy: 362.4, z: -600 },
    on: [
      { draw: 'board', corners: [[441, 110], [903, 110], [903, 317], [441, 317]], w: 1848, h: 828, rows: true },
      { draw: 'gate', corners: [[884, 350], [974, 350], [974, 385], [884, 385]], w: 400, h: 156 },
    ],
    layers: [
      { id: 'traveller', asset: 'traveller', at: [946, 596], w: 300, z: 260, order: 6, gate: 'late' },
      { id: 'suitcase3', asset: 'suitcase', at: [952, 898], w: 366, z: 430, order: 10 },
    ],
    panchors: { board: [672, 213], gateSign: [943, 368] },
  },
  gate: {
    bg: { asset: 'gate', pw: 1344, ph: 768, m: 1.12, cx: 672, cy: 384, z: -600 },
    on: [{ draw: 'gate', corners: [[912, 279], [1014, 279], [1014, 317], [912, 317]], w: 408, h: 152 }],
    layers: [
      { id: 'suitcase4', asset: 'suitcase', at: [952, 898], w: 366, z: 430, order: 10 },
    ],
    panchors: { jet: [520, 330], door: [962, 300] },
  },
};

// ---- placing ----
const __s = (z) => (D0 - z) / D0;
// a home point (px) at a depth, in the part's own space
const __at = (hx, hy, z) => [(hx - HW / 2) * __s(z), (HH / 2 - hy) * __s(z), z];
// a background's px as a home point
const __home = (bg, u, v) => [HW / 2 + (u - bg.cx) * bg.m, HH / 2 + (v - bg.cy) * bg.m];
function __mat(tex, o) { return new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, transparent: true, depthTest: false, depthWrite: false, ...(o ?? {}) }); }
function __texOf(id) { const a = asset(id); if (!a) return { t: null, a: null }; const t = new THREE.Texture(a.img); t.needsUpdate = true; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { t, a }; }
function __canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { c, x: c.getContext('2d'), t, key: '' }; }
// the unit square onto four corners (top left, top right, bottom right, bottom left), as a projective map
function __quad([[x0, y0], [x1, y1], [x2, y2], [x3, y3]]) {
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
  let g = 0, h = 0;
  if (Math.abs(dx3) > 1e-9 || Math.abs(dy3) > 1e-9) { const det = dx1 * dy2 - dx2 * dy1; g = (dx3 * dy2 - dx2 * dy3) / det; h = (dx1 * dy3 - dx3 * dy1) / det; }
  const a = x1 - x0 + g * x1, b = x3 - x0 + h * x3, d = y1 - y0 + g * y1, e = y3 - y0 + h * y3;
  return (s, t) => { const w = g * s + h * t + 1; return [(a * s + b * t + x0) / w, (d * s + e * t + y0) / w]; };
}
// a picture drawn in code over four corners of its parent's unit plane (corners as fractions: x right, y down)
function __over(tex, corners) {
  const geo = new THREE.PlaneGeometry(1, 1, 8, 8), pos = geo.attributes.position, uv = geo.attributes.uv, map = __quad(corners);
  for (let i = 0; i < pos.count; i++) { const [u, v] = map(uv.getX(i), 1 - uv.getY(i)); pos.setXYZ(i, u - .5, .5 - v, 0); }
  pos.needsUpdate = true; geo.computeBoundingSphere();
  const m = new THREE.Mesh(geo, __mat(tex)); m.raycast = () => {};
  return m;
}

// ---- what is drawn in code ----
const __font = (wt, px) => `${wt} ${Math.round(px)}px ${FONT}`;
// the departures board: a cream header, then rows of split-flap tiles; Lisbon's row lit sage once it is the learner's
function __flapChar(n) { return 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'[(n * 7 + 3) % 36]; }
function __board(s, v, lit) {
  const flipA = v > 1e-3 && v < 1 - 1e-3, flipB = v > 2 + 1e-3 && v < 3 - 1e-3, late = v >= 2 - 1e-3, tick = Math.floor(v * 36);
  const key = `${late}|${flipA ? tick : v >= 1 - 1e-3}|${flipB ? tick : v >= 3 - 1e-3}|${lit > .5}`;
  if (s.key === key) return;
  s.key = key;
  const { x, c } = s, w = c.width, h = c.height;
  x.fillStyle = '#16233F'; x.fillRect(0, 0, w, h);
  const pad = w * .022, head = h * .135, labels = h * .085, top = pad + head + labels, rowH = (h - top - pad * .7) / FLIGHTS.length;
  // the header
  x.fillStyle = '#EFE6CF'; x.beginPath(); x.roundRect(pad, pad, w - pad * 2, head, 10); x.fill();
  x.fillStyle = INK; x.textBaseline = 'middle'; x.textAlign = 'left'; x.font = __font(700, head * .56);
  x.fillText('DEPARTURES', pad + head * 1.25, pad + head * .54);
  // a little plane in a navy square
  x.fillStyle = INK; x.beginPath(); x.roundRect(pad + head * .2, pad + head * .16, head * .8, head * .68, 6); x.fill();
  x.save(); x.translate(pad + head * .6, pad + head * .5); x.scale(head / 60, head / 60); x.fillStyle = '#EFE6CF';
  x.beginPath(); x.moveTo(14, 0); x.lineTo(3, -3); x.lineTo(-4, -13); x.lineTo(-8, -13); x.lineTo(-4, -3); x.lineTo(-11, -3); x.lineTo(-14, -8); x.lineTo(-16, -8); x.lineTo(-14, 0); x.lineTo(-16, 8); x.lineTo(-14, 8); x.lineTo(-11, 3); x.lineTo(-4, 3); x.lineTo(-8, 13); x.lineTo(-4, 13); x.lineTo(3, 3); x.closePath(); x.fill(); x.restore();
  x.textAlign = 'right'; x.font = __font(600, head * .5); x.fillStyle = INK; x.fillText(late ? '10:10' : '09:40', w - pad - head * .4, pad + head * .54);
  // columns: flight, destination, time, gate, status, in tiles
  const tw = (w - pad * 2) / 35, cols = [0, 6, 14.5, 20.5, 24], lens = [5, 7, 5, 3, 11];
  x.textAlign = 'left'; x.font = __font(600, labels * .46); x.fillStyle = '#AEB8CC';
  ['FLIGHT', 'DESTINATION', 'BOARDS', 'GATE', 'STATUS'].forEach((t, i) => x.fillText(t, pad + cols[i] * tw + tw * .12, pad + head + labels * .58));
  FLIGHTS.forEach((f, r) => {
    const y = top + r * rowH, th = rowH * .8, ty = y + (rowH - th) / 2;
    let [flight, dest, time, gate, early, later] = f, status = late ? later : early, row = null, ink = '#F3EBD8', statusInk = /BOARDING/.test(status) ? '#A9D4B2' : /DEPARTED/.test(status) ? '#8A93A8' : '#F3EBD8';
    if (r === LISBON) {
      if (v < 1 - 1e-3) gate = flipA ? __flapChar(tick) + __flapChar(tick + 5) : '--';
      if (lit > .5 || late) { row = SAGE; ink = INK; statusInk = INK; }
    }
    if (r === LYON && v > 2 + 1e-3) { gate = flipB ? __flapChar(tick + 2) + __flapChar(tick + 9) : '40'; status = flipB ? 'GATE' : 'GATE CHANGE'; statusInk = '#F0B49E'; }
    const dim = late && r !== LISBON && !(r === LYON && v > 2 + 1e-3) ? .62 : 1;
    [flight, dest, time, gate, status].forEach((text, ci) => {
      for (let k = 0; k < lens[ci]; k++) {
        const tx = pad + (cols[ci] + k) * tw, chr = text[k] ?? '';
        x.fillStyle = row ? (ci === 3 ? '#F7F3EA' : '#8FBD9B') : '#22335A'; x.globalAlpha = row ? 1 : .95;
        x.beginPath(); x.roundRect(tx + 1.5, ty, tw - 3, th, 4); x.fill();
        x.fillStyle = 'rgba(8, 14, 30, .38)'; x.fillRect(tx + 1.5, ty + th / 2 - 1, tw - 3, 2);
        if (!chr || chr === ' ') continue;
        x.globalAlpha = dim; x.textAlign = 'center'; x.font = __font(600, th * .62);
        x.fillStyle = row && ci === 3 ? INK : ci === 4 ? statusInk : ink; x.fillText(chr, tx + tw / 2, ty + th * .54);
      }
    });
    x.globalAlpha = 1;
  });
  s.t.needsUpdate = true;
}
// the scales' display: the weight in seven segments, terracotta over the limit, sage within it; kilos or pounds
const __SEGS = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
function __digit(x, d, X, Y, w, h, t, on, off) {
  const half = h / 2, segs = { a: [X + t * .6, Y, w - t * 1.2, t, 0], g: [X + t * .6, Y + half - t / 2, w - t * 1.2, t, 0], d: [X + t * .6, Y + h - t, w - t * 1.2, t, 0], f: [X, Y + t * .6, t, half - t * .7, 1], b: [X + w - t, Y + t * .6, t, half - t * .7, 1], e: [X, Y + half + t * .1, t, half - t * .7, 1], c: [X + w - t, Y + half + t * .1, t, half - t * .7, 1] };
  for (const [k, [sx, sy, sw, sh, v]] of Object.entries(segs)) {
    x.fillStyle = (__SEGS[d] ?? '').includes(k) ? on : off;
    x.beginPath();
    if (!v) { x.moveTo(sx, sy + sh / 2); x.lineTo(sx + sh / 2, sy); x.lineTo(sx + sw - sh / 2, sy); x.lineTo(sx + sw, sy + sh / 2); x.lineTo(sx + sw - sh / 2, sy + sh); x.lineTo(sx + sh / 2, sy + sh); }
    else { x.moveTo(sx + sw / 2, sy); x.lineTo(sx + sw, sy + sw / 2); x.lineTo(sx + sw, sy + sh - sw / 2); x.lineTo(sx + sw / 2, sy + sh); x.lineTo(sx, sy + sh - sw / 2); x.lineTo(sx, sy + sw / 2); }
    x.closePath(); x.fill();
  }
}
function __lcd(s, kg, lb) {
  const over = kg > BAG.limit + 1e-6, text = (lb ? kg * 2.20462 : kg).toFixed(1), key = `${text}${over}${lb}`;
  if (s.key === key) return;
  s.key = key;
  const { x, c } = s, w = c.width, h = c.height, on = over ? '#F08A66' : '#9BD3A6', off = over ? 'rgba(240, 138, 102, .09)' : 'rgba(155, 211, 166, .09)';
  x.fillStyle = '#121C33'; x.fillRect(0, 0, w, h);
  x.save(); x.shadowColor = on; x.shadowBlur = h * .05;
  const dh = h * .56, dw = dh * .5, t = dh * .12, y0 = (h - dh) / 2, chars = text.padStart(4, ' ').split('');
  let X = w * .09;
  for (const ch of chars) {
    if (ch === '.') { x.fillStyle = on; x.beginPath(); x.arc(X + t * .2, y0 + dh - t / 2, t * .55, 0, Math.PI * 2); x.fill(); X += t * 1.6; continue; }
    __digit(x, ch === ' ' ? -1 : +ch, X, y0, dw, dh, t, on, off); X += dw + t * 1.3;
  }
  x.restore();
  x.fillStyle = on; x.font = __font(600, h * .24); x.textBaseline = 'alphabetic'; x.textAlign = 'left';
  x.fillText(lb ? 'lb' : 'kg', w * .79, y0 + dh);
  s.t.needsUpdate = true;
}
// a gate's sign: white on navy
function __gate(s, early) {
  const key = early ? 'gates' : 'gate';
  if (s.key === key) return; s.key = key;
  const { x, c } = s, w = c.width, h = c.height;
  x.fillStyle = INK; x.beginPath(); x.roundRect(0, 0, w, h, 14); x.fill();
  x.fillStyle = CREAM; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = __font(600, h * .58); x.fillText(early ? 'Gates' : 'Gate 14', w / 2, h * .54);
  s.t.needsUpdate = true;
}
// the luggage tag: kraft paper, a hole, the route, hanging on a cord from the suitcase's handle
function __tag(s) {
  if (s.key) return; s.key = 'tag';
  const { x, c } = s, w = c.width, h = c.height, u = w / 150;
  x.clearRect(0, 0, w, h);
  x.strokeStyle = '#5B3A1E'; x.lineWidth = 3 * u; x.lineCap = 'round';
  x.beginPath(); x.moveTo(4 * u, 8 * u); x.bezierCurveTo(26 * u, 4 * u, 34 * u, 26 * u, 44 * u, 40 * u); x.stroke();
  x.beginPath(); x.moveTo(4 * u, 16 * u); x.bezierCurveTo(16 * u, 34 * u, 30 * u, 40 * u, 44 * u, 42 * u); x.stroke();
  x.save(); x.translate(40 * u, 38 * u); x.rotate(.42);
  const W = 96 * u, H = 46 * u;
  x.fillStyle = '#E3C79A'; x.beginPath(); x.moveTo(14 * u, -H / 2); x.lineTo(W - 6 * u, -H / 2); x.arcTo(W, -H / 2, W, -H / 2 + 6 * u, 6 * u); x.lineTo(W, H / 2 - 6 * u); x.arcTo(W, H / 2, W - 6 * u, H / 2, 6 * u); x.lineTo(14 * u, H / 2); x.lineTo(-2 * u, 10 * u); x.lineTo(-2 * u, -10 * u); x.closePath(); x.fill();
  x.strokeStyle = '#A47C46'; x.lineWidth = 1.8 * u; x.stroke();
  x.fillStyle = '#7A5A30'; x.beginPath(); x.arc(8 * u, 0, 4 * u, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#3A2A14'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = __font(700, 21 * u); x.fillText('LHR-LIS', W * .57, 1.5 * u);
  x.restore();
  s.t.needsUpdate = true;
}
const __DRAW = { tag: __tag };

// the pointer over the page, -1 … 1 across the window (one listener for the page; none where there is no window)
const __ptr = (globalThis.__airportPtr ??= (() => {
  const p = { x: 0, y: 0, sx: 0, sy: 0 };
  if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('pointermove', e => { p.x = Math.max(-1, Math.min(1, e.clientX / Math.max(1, window.innerWidth) * 2 - 1)); p.y = Math.max(-1, Math.min(1, e.clientY / Math.max(1, window.innerHeight) * 2 - 1)); }, { passive: true });
  return p;
})());

// ---- Amy: her states on one plane each, the plane's foot at the group's origin ----
function __amy(def) {
  const g = new THREE.Group(), geo = new THREE.PlaneGeometry(1, 1); geo.translate(0, .5, 0);
  const a0 = asset('amy-welcome'), ar = a0 ? a0.w / a0.h : .905, w = def.h * ar, s = __s(def.z);
  const p = __at(def.cx, def.top + def.h, def.z);
  g.position.set(p[0], p[1], p[2]);
  const body = new THREE.Group(); body.scale.set(w * s, def.h * s, 1); g.add(body);
  const states = STATES.map(st => { const { t } = __texOf(`amy-${st}`), m = new THREE.Mesh(geo, __mat(t)); m.raycast = () => {}; m.visible = false; body.add(m); return m; });
  const blinks = {};
  for (const st of BLINKS) { const { t } = __texOf(`amy-${st}-blink`); if (!t) continue; const m = new THREE.Mesh(geo, __mat(t)); m.raycast = () => {}; m.visible = false; body.add(m); blinks[st] = m; }
  // a region for her (clicks, comments)
  const hit = named(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ visible: false })), 'amy'); body.add(hit);
  return { g, body, states, blinks, state: 0, since: -9, def, w, head: [def.cx + w * .02, def.top + def.h * .04, def.z], face: [def.cx + w * .02, def.top + def.h * .15, def.z], mouth: [def.cx - w * .16, def.top + def.h * .2, def.z] };
}

function build() {
  const g = new THREE.Group(), anchors = {}, scenes = {}, unit = new THREE.PlaneGeometry(1, 1);
  const ghost = new THREE.MeshBasicMaterial({ visible: false });
  for (const [id, def] of Object.entries(SCENES)) {
    const sg = named(new THREE.Group(), id), sc = { id, g: sg, mats: [], amy: null, things: {}, draws: [], gated: [], sway: [], def };
    const push = (mesh, order, z) => { mesh.renderOrder = order; sc.mats.push({ mesh, base: 1 }); sc.sway.push({ mesh, z, x0: mesh.position.x, y0: mesh.position.y }); return mesh; };
    // the background, and what is drawn on it
    const bg = def.bg, { t: bt } = __texOf(bg.asset), plane = new THREE.Mesh(unit, __mat(bt, { color: bt ? '#FFFFFF' : '#D9C9A8' }));
    const bc = __home(bg, bg.pw / 2, bg.ph / 2), bp = __at(bc[0], bc[1], bg.z), bs = __s(bg.z);
    plane.position.set(bp[0], bp[1], bp[2]); plane.scale.set(bg.pw * bg.m * bs, bg.ph * bg.m * bs, 1); plane.raycast = () => {};
    sg.add(named(push(plane, 0, bg.z), `${id} picture`));
    for (const o of def.on ?? []) {
      const s = __canvas(o.w, o.h), m = __over(s.t, o.corners.map(([u, v]) => [u / bg.pw, v / bg.ph]));
      m.renderOrder = .5; plane.add(m); sc.mats.push({ mesh: m, base: 1 }); sc.draws.push({ kind: o.draw, s });
      // the board's rows, each a region to tap
      if (o.rows) {
        const [[x0, y0], , [x1, y1]] = o.corners, pf = o.w * .022 / o.h, tf = pf + .22, top = y0 + (y1 - y0) * tf, rh = (y1 - y0) * (1 - tf - pf * .7) / FLIGHTS.length; // (as __board draws them)
        FLIGHTS.forEach((f, r) => { const hm = named(new THREE.Mesh(unit, ghost), `row-${f[0]}`); hm.position.set((x0 + x1) / 2 / bg.pw - .5, .5 - (top + rh * (r + .5)) / bg.ph, .001); hm.scale.set((x1 - x0) / bg.pw, rh / bg.ph, 1); plane.add(hm); for (const [k, hx] of [['row', (x0 + x1) / 2], ['rowL', x0 + (x1 - x0) * .012], ['rowR', x1 - (x1 - x0) * .012]]) { const hp = __home(bg, hx, top + rh * (r + .5)); anchors[`${k}-${f[0]}`] = __at(hp[0], hp[1], bg.z); } });
        const hm = named(new THREE.Mesh(unit, ghost), 'board'); hm.position.set((x0 + x1) / 2 / bg.pw - .5, .5 - (y0 + y1) / 2 / bg.ph, .0005); hm.scale.set((x1 - x0) / bg.pw, (y1 - y0) / bg.ph, 1); plane.add(hm);
      }
    }
    for (const [name, [u, v]] of Object.entries(def.panchors ?? {})) { const hp = __home(bg, u, v); anchors[name] = __at(hp[0], hp[1], bg.z); }
    for (const [name, [u0, v0, u1, v1]] of Object.entries(def.regions ?? {})) { const hm = named(new THREE.Mesh(unit, ghost), name); hm.position.set((u0 + u1) / 2 / bg.pw - .5, .5 - (v0 + v1) / 2 / bg.ph, .002); hm.scale.set((u1 - u0) / bg.pw, (v1 - v0) / bg.ph, 1); plane.add(hm); }
    // Amy
    if (def.amy) { const A = __amy(def.amy); A.g.renderOrder = def.amy.order ?? 4; A.states.concat(Object.values(A.blinks)).forEach(m => { m.renderOrder = def.amy.order ?? 4; }); sg.add(A.g); sc.amy = A; sc.sway.push({ mesh: A.g, z: def.amy.z, x0: A.g.position.x, y0: A.g.position.y }); }
    // what stands in front of her in the background's own picture (a counter)
    if (def.front) { const { t } = __texOf(def.front.asset), fm = new THREE.Mesh(unit, __mat(t)); fm.position.copy(plane.position); fm.scale.copy(plane.scale); fm.raycast = () => {}; fm.visible = !!t; sg.add(push(fm, def.front.order, bg.z)); }
    // and the near wall of an open case, in front of what is in it
    if (def.near) { const { t } = __texOf(def.near.asset), fm = new THREE.Mesh(unit, __mat(t)); fm.position.copy(plane.position); fm.scale.copy(plane.scale); fm.raycast = () => {}; fm.visible = !!t; sg.add(push(fm, def.near.order, bg.z)); }
    // the things in the case (the scales): each a sprite that travels to the carry-on
    for (const [name, th] of Object.entries(def.things ?? {})) {
      const { t, a } = __texOf(th.asset), m = named(new THREE.Mesh(unit, __mat(t)), name), ar = a ? a.h / a.w : 1;
      m.renderOrder = 2.5; sg.add(m); sc.mats.push({ mesh: m, base: 1 });
      sc.things[name] = { mesh: m, th, ar, bg };
    }
    // the layers in front
    for (const L of def.layers ?? []) {
      let tex, ar = 1, canvas = null;
      if (L.asset) { const { t, a } = __texOf(L.asset); tex = t; ar = a ? a.h / a.w : 1; } else { canvas = __canvas(Math.round(L.w * 4), Math.round(L.h * 4)); tex = canvas.t; ar = L.h / L.w; sc.draws.push({ kind: L.draw, s: canvas }); }
      const m = named(new THREE.Mesh(unit, __mat(tex)), L.id), p = __at(L.at[0], L.at[1], L.z), s = __s(L.z);
      m.position.set(p[0], p[1], p[2]); m.scale.set(L.w * s, L.w * ar * s, 1); m.rotation.z = L.rot ?? 0; m.visible = !!tex;
      sg.add(push(m, L.order, L.z));
      if (L.gate) sc.gated.push({ mesh: m, ch: L.gate, L });
      for (const q of L.quads ?? []) { const s2 = __canvas(q.w, q.h), qm = __over(s2.t, q.corners); qm.renderOrder = L.order + .1; m.add(qm); sc.mats.push({ mesh: qm, base: 1 }); sc.draws.push({ kind: q.draw, s: s2 }); }
    }
    for (const [name, [hx, hy, z]] of Object.entries(def.anchors ?? {})) anchors[name] = __at(hx, hy, z);
    g.add(sg); scenes[id] = sc;
  }
  const veil = new THREE.Mesh(unit, new THREE.MeshBasicMaterial({ color: '#F1E8D4', toneMapped: false, transparent: true, opacity: 0, depthTest: false, depthWrite: false }));
  veil.position.set(0, 0, 700); veil.scale.set(1600, 1000, 1); veil.renderOrder = 500; veil.raycast = () => {}; veil.visible = false; g.add(veil);
  g.userData = { scenes, anchors, veil, noShadow: true, t0: (typeof performance !== 'undefined' ? performance.now() : 0) };
  return g;
}

const __clamp = (v) => Math.max(0, Math.min(1, v));
const __ease = (k) => k * k * (3 - 2 * k);

function update(g, p, ch) {
  const { scenes, anchors } = g.userData, now = (typeof performance !== 'undefined' ? performance.now() : 0) / 1000;
  const n = ORDER.length, s = Math.max(0, Math.min(n - 1, ch.show ?? 0)), base = Math.floor(s + 1e-6), f = s - base;
  const from = ORDER[base], to = ORDER[Math.min(n - 1, base + 1)], weight = {};
  for (const id of Object.keys(scenes)) weight[id] = 0;
  // a change of scene dips through paper: the last gone before the next comes, so no two pictures ever show at once
  const cut = to !== from, top = cut && f > .5 ? to : from;
  weight[top] = 1;
  const veil = cut ? 1 - Math.abs(2 * f - 1) : 0;
  g.userData.veil.visible = veil > .002; g.userData.veil.material.opacity = Math.min(1, veil * 1.35);
  // the sway: the drift's and the pointer's, as a camera stepping sideways would show it (near things move most)
  __ptr.sx += (__ptr.x - __ptr.sx) * .06; __ptr.sy += (__ptr.y - __ptr.sy) * .06;
  const dx = Math.sin((ch.drift ?? 0) * Math.PI * 2) * 14 + __ptr.sx * 22, dy = __ptr.sy * 5;
  for (const [id, sc] of Object.entries(scenes)) {
    const w = weight[id], on = w > .002;
    sc.g.visible = on;
    if (!on) continue;
    const add = 0;
    for (const sw of sc.sway) { const k = sw.z / (D0 - sw.z); sw.mesh.position.x = sw.x0 + dx * k; sw.mesh.position.y = sw.y0 - dy * k; }
    for (const m of sc.mats) { m.mesh.material.opacity = w * m.base; if (m.mesh.userData.order0 === undefined) m.mesh.userData.order0 = m.mesh.renderOrder; m.mesh.renderOrder = m.mesh.userData.order0 + add; }
    // the queue's things: gone as the camera steps up (the post passes on the left; the passenger fades where he stands)
    for (const gt of sc.gated) {
      const q = gt.ch === 'late' ? ((ch.board ?? 0) >= 1.5 ? 1 : 0) : __clamp(ch[gt.ch] ?? 0), L = gt.L, sz = __s(L.z), p0 = __at(L.at[0], L.at[1], L.z);
      gt.mesh.visible = q > .01;
      if (gt.ch === 'late') continue;
      if (L.id === 'passenger') gt.mesh.material.opacity = w * __clamp((q - .55) * 4);
      else { gt.mesh.position.x = p0[0] - (1 - q) * 520 * sz + dx * (L.z / (D0 - L.z)); gt.mesh.material.opacity = w * __clamp(q * 1.6); }
    }
    // what is drawn in code
    for (const d of sc.draws) {
      if (d.kind === 'board') __board(d.s, Math.max(0, Math.min(3, (ch.board ?? 0) + (ch.boardStep ?? 0))), ch.lit ?? 0);
      else if (d.kind === 'lcd') __lcd(d.s, BAG.start - Object.entries(BAG.parts).reduce((sum, [k, kg]) => sum + kg * (__clamp(ch[k] ?? 0) > .5 ? 1 : 0), 0), (ch.unit ?? 0) > .5);
      else if (d.kind === 'gate') __gate(d.s, id === 'concourse' && (ch.board ?? 0) < 1.5);
      else __DRAW[d.kind]?.(d.s);
    }
    // the things in the case: each on its way to the carry-on by its channel (an arc; small and gone as it drops in)
    for (const [name, T] of Object.entries(sc.things)) {
      const k = __ease(__clamp(ch[name] ?? 0)), th = T.th, bg = T.bg, worn = name === 'jacket';
      const tx = worn ? th.from[0] - 40 : th.to[0], ty = worn ? th.from[1] + 330 : th.to[1];
      const u = th.from[0] + (tx - th.from[0]) * k, v = th.from[1] + (ty - th.from[1]) * k - Math.sin(k * Math.PI) * (worn ? 20 : 120);
      const hp = __home(bg, u, v), pp = __at(hp[0], hp[1], bg.z), sz = __s(bg.z), size = th.w * bg.m * sz * (worn ? 1 + k * 1.6 : 1 - k * .16);
      T.mesh.position.set(pp[0] + dx * (bg.z / (D0 - bg.z)), pp[1], pp[2] + 1); T.mesh.scale.set(size, size * T.ar, 1); T.mesh.rotation.z = (worn ? .2 : name === 'bottle' ? .1 : name === 'book' ? -.14 : -.1) * k + (worn ? 0 : Math.sin(k * Math.PI) * -.35);
      T.mesh.material.opacity = w * (worn ? __clamp((1 - k) * 2.4) : 1);
      T.mesh.visible = T.mesh.material.opacity > .01 && HELD[Math.round(ch.held ?? 0) - 1] !== name;
      T.mesh.renderOrder = (k > .02 && k < .72 ? 3 : name === 'jacket' ? 2.4 : 2.5) + add;
    }
    // Amy: the state asked for, as drawn; she blinks
    const A = sc.amy;
    if (A) {
      const want = Math.max(0, Math.min(STATES.length - 1, Math.round(ch.amy ?? 0)));
      if (want !== A.state) { A.state = want; A.since = now; }
      const order = (A.def.order ?? 4) + add;
      // a new state takes the last one's place at once (two faded over each other would show two heads)
      A.states.forEach((m, i) => { m.visible = i === A.state; m.material.opacity = w; m.renderOrder = order + .02; });
      // a blink: about every four seconds, a tenth of a second; now and then two
      const cyc = now / 3.9, part = cyc - Math.floor(cyc), turn = Math.floor(cyc), two = (turn * 7919) % 5 === 0;
      const shut = now - A.since > .26 && (part < .033 || (two && part > .075 && part < .105));
      for (const [st, m] of Object.entries(A.blinks)) { m.visible = shut && STATES[A.state] === st; m.material.opacity = w; m.renderOrder = order + .03; }
      if (id === top) { anchors.amy = __at(...A.head); anchors.amyFace = __at(...A.face); anchors.amyMouth = __at(...A.mouth); }
    }
  }
}

;return { build: typeof build === 'function' ? build : null, update: typeof update === 'function' ? update : null };
})();
if (!__components["airport"].build) throw new Error("3D component \"airport\" defines no function build(p, x).");
const __drawOver = null;
return { components: __components, setup: typeof setup === 'function' ? setup : null, render: typeof render === 'function' ? render : null, overlay: __overlay, drawOver: __drawOver ? (c, s) => __drawOver(c, s, 0, __x) : null };
}
