const __MEDIA = new URL('./media/', import.meta.url).href;
// varden-freight: the stage's look and parts as one module (src/lesson/build.ts)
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
/* RECIPE — Alabaster Atlas (3D): Varden Freight v2 (showcases/logistics/PLAN-v2.md; the creator's concept screens in
   showcases/logistics/concepts-v2/). A photoreal daylight world:
   - baked(): surfaces whose light is baked into their texture (the terrain, the sea, a model's light map) are drawn
     unlit, in their exact colours, never tone-mapped;
   - lit(), metal(), glass(): models in soft north-west daylight, a bright sky fill and a studio's reflections, through
     neutral tone mapping;
   - glowing(o): signal amber that glows (routes, live pins, the shipment): drawn in its true colour and also into a
     glow layer that alone is bloomed and added over the picture, so its hue stays amber and nothing else glows.
   Units: 1 unit = 1 km on the map; y is up; north is -z. Models at toy scale stand on the map; a diorama sets its own.
   Three.js add-ons come as ADD (RoomEnvironment, EffectComposer, RenderPass, UnrealBloomPass, OutputPass, GTAOPass…);
   models and pictures as MODELS (load, texture, hdr), paths relative to the lesson's asset folder. */
const P = {
  alabaster: '#F4F6F9', land: '#D0D9DE', navy: '#0B1220', deep: '#000D22', ink: '#1E2733', inkSoft: '#5B6573',
  amber: '#F59E0B', amberCore: '#FFD48A', emerald: '#10B981', white: '#FBFCFD', steel: '#9AA4AE', charcoal: '#2B323B',
  truck: '#EEF1F4', cab: '#1C2A3F', glass: '#9FB4C8',
};
// TUNE: exposure; key (sun strength), keyYaw/keyPitch (where it comes from), hemi (sky fill), env (reflections);
// bloom (strength), bloomRadius, bloomThreshold (only amber's glow is over it); shadow (how dark), shadowSoft.
const TUNE = { exposure: 1, key: 1.5, keyYaw: -38, keyPitch: 48, hemi: .85, env: .7, bloom: .5, bloomRadius: .25, shadow: .22, shadowSoft: 6 };
// the layer of what glows
const GLOW = 1;
// the layer drawn over the bloom, crisp (trucks on the glowing routes)
const OVER = 2;
// 1 while the glow layer is drawn for the bloom: a route's grey (dimmed or not yet travelled) stretch gives no glow
const __GU = { value: 0 };

// ---- materials, each made once ----
const __mats = new Map();
const __once = (key, make) => { if (!__mats.has(key)) __mats.set(key, make()); return __mats.get(key); };
/** A surface lit by daylight: colour, roughness, metalness. */
function lit(col, o) {
  o = o || {};
  return __once('lit' + col + JSON.stringify(o), () => new THREE.MeshStandardMaterial({ color: col, roughness: o.rough ?? .55, metalness: o.metal ?? 0, envMapIntensity: o.env ?? .8, side: o.side ?? THREE.FrontSide }));
}
const metal = (col, rough) => lit(col, { metal: .85, rough: rough ?? .32, env: 1 });
/** Clear glass: tinted, a little reflective, see-through. */
function glass(col, opacity) {
  return __once('glass' + col + opacity, () => new THREE.MeshPhysicalMaterial({ color: col ?? P.glass, roughness: .08, metalness: 0, transmission: 0, transparent: true, opacity: opacity ?? .32, envMapIntensity: 1.2, depthWrite: false, side: THREE.DoubleSide }));
}
/** Light baked into a texture: drawn as it is (no lights, no tone mapping). */
function baked(map, o) {
  o = o || {};
  const m = new THREE.MeshBasicMaterial({ map, toneMapped: false, ...(o.alphaMap && { alphaMap: o.alphaMap, alphaTest: o.alphaTest ?? .5 }), ...(o.color && { color: o.color }), ...(o.vertexColors && { vertexColors: true }) });
  if (map) map.colorSpace = THREE.SRGBColorSpace;
  return m;
}
/** Signal amber, unlit (`k` times its colour, kept under 1 so it never clips to yellow). */
function glow(k, col) {
  return __once('glow' + k + (col || ''), () => { const c = new THREE.Color(col ?? P.amber).multiplyScalar(k ?? 1); return new THREE.MeshBasicMaterial({ color: c, toneMapped: false }); });
}
/** Puts a thing (and all it holds) in the glow layer as well: it is drawn as it is, and its bloom added round it. */
function glowing(o) { o.traverse(c => c.layers.enable(GLOW)); return o; }

// ---- shapes ----
function named(o, name) { o.name = name; o.userData.part = name; return o; }
function at(o, x, y, z, turn) { o.position.set(x, y, z); if (turn) o.rotation.y = turn; return o; }
function group(...kids) { const g = new THREE.Group(); for (const k of kids) g.add(k); return g; }
/** A box with rounded edges standing on y = 0: w along x, h up, d along z, r the rounding. */
function rbox(w, h, d, material, r) {
  const g = new ADD.RoundedBoxGeometry(w, h, d, 2, Math.min(r ?? .08, w / 2, h / 2, d / 2)).translate(0, h / 2, 0);
  const m = new THREE.Mesh(g, material); m.castShadow = true; m.receiveShadow = true; return m;
}
/**
 * A glowing route: a tube along points [[x, y, z], …] (a smooth curve through them), its own shader: amber at rest, light
 * pulses running along it in its direction (the clock, 0 → 1 a lap), dimmed by `dim` (0 lit … 1 off).
 */
function route(pts, radius, o) {
  o = o || {};
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'centripetal', .5);
  const len = curve.getLength(), seg = Math.max(16, Math.round(len / 4));
  const geo = new THREE.TubeGeometry(curve, seg, radius, 8, false);
  const mat = new THREE.ShaderMaterial({
    toneMapped: false, transparent: true,
    uniforms: { uTime: { value: 0 }, uLen: { value: len }, uDim: { value: 0 }, uBase: { value: new THREE.Color('#EDBA6E').multiplyScalar(o.base ?? 1) }, uCore: { value: new THREE.Color('#FFE6C0').multiplyScalar(o.core ?? 1.1) }, uOff: { value: new THREE.Color('#9AA4AF') }, uSpacing: { value: o.spacing ?? 160 }, uSpeed: { value: o.speed ?? 90 }, uCut: { value: 1 }, uGlow: __GU },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform float uTime, uLen, uDim, uSpacing, uSpeed, uCut, uGlow; uniform vec3 uBase, uCore, uOff; varying vec2 vUv;\n' +
      'void main() { float s = vUv.x * uLen - uTime * uSpeed; float ph = fract(s / uSpacing); float pulse = smoothstep(.0, .06, ph) * (1.0 - smoothstep(.06, .34, ph));\n' +
      '  float off = max(uDim, step(uCut, vUv.x)); vec3 c = mix(uBase, uCore, pulse); gl_FragColor = vec4(mix(c, uOff, off) * (1.0 - uGlow * off), mix(1.0, .45, off)); }',
  });
  const m = glowing(new THREE.Mesh(geo, mat)); m.userData.route = { curve, len, mat };
  return m;
}
/** A soft amber disc lying on the ground, `r` across its glow, in the glow layer (under a hub's marker, where routes meet). */
function halo(r) {
  const tex = __once('halo-tex', () => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,214,150,.62)'); g.addColorStop(.3, 'rgba(240,176,90,.42)'); g.addColorStop(.65, 'rgba(237,170,80,.1)'); g.addColorStop(1, 'rgba(237,170,80,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
  m.renderOrder = 2;
  return glowing(m);
}
/** A map pin: an amber drop, a white dot in its head (toward the camera's side, +z), `h` tall, its tip on y = 0. */
function pin(h) {
  h = h ?? 30;
  const g = new THREE.Group(), r = h * .23;
  const prof = [];
  for (let i = 0; i <= 24; i++) { const a = -Math.PI / 2 + Math.PI * 1.35 * i / 24; prof.push(new THREE.Vector2(Math.max(0, Math.cos(a) * r), h - r + Math.sin(a) * r)); }
  prof.push(new THREE.Vector2(0, 0));
  // lit, but kept under the bloom's threshold: only the routes glow
  const head = new THREE.Mesh(new THREE.LatheGeometry(prof.reverse(), 36), lit('#C67A06', { rough: .4, env: .6 }));
  head.castShadow = true;
  const dot = new THREE.Mesh(new THREE.CylinderGeometry(r * .5, r * .5, r * .1, 28), lit(P.white, { rough: .4 }));
  dot.rotation.x = Math.PI / 2; dot.position.set(0, h - r, r * .96);
  g.add(head, dot);
  return g;
}
/**
 * A map marker that always stands upright toward the camera and keeps its size on the screen (`px` tall in a picture
 * 1000 px high): an amber drop lit from the upper left, a white dot in its head, a soft shadow at its tip; its tip on the
 * point it marks.
 */
function marker(px) {
  const tex = __once('marker-tex', () => {
    const c = document.createElement('canvas'); c.width = 128; c.height = 176;
    const x = c.getContext('2d'), cx = 64, r = 46, cy = 58;
    // the shadow at the tip
    const sh = x.createRadialGradient(cx, 166, 0, cx, 166, 26); sh.addColorStop(0, 'rgba(11,18,32,.38)'); sh.addColorStop(1, 'rgba(11,18,32,0)');
    x.fillStyle = sh; x.beginPath(); x.ellipse(cx, 166, 26, 8, 0, 0, Math.PI * 2); x.fill();
    // the drop: a circle drawn into a point at the bottom
    x.beginPath(); x.arc(cx, cy, r, Math.PI * .8, Math.PI * .2); x.quadraticCurveTo(cx + r * .55, cy + r * 1.25, cx, 164); x.quadraticCurveTo(cx - r * .55, cy + r * 1.25, cx - r * Math.cos(Math.PI * .2), cy + r * Math.sin(Math.PI * .2)); x.closePath();
    const g = x.createLinearGradient(cx - r, cy - r, cx + r, cy + r * 1.6); g.addColorStop(0, '#FFC15A'); g.addColorStop(.45, '#F59E0B'); g.addColorStop(1, '#C77400');
    x.fillStyle = g; x.fill(); x.lineWidth = 3; x.strokeStyle = 'rgba(150,84,0,.55)'; x.stroke();
    // a highlight, the white dot
    x.fillStyle = 'rgba(255,255,255,.28)'; x.beginPath(); x.ellipse(cx - 16, cy - 20, 18, 11, -.6, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#FFFFFF'; x.beginPath(); x.arc(cx, cy, r * .42, 0, Math.PI * 2); x.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  });
  const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, sizeAttenuation: false, toneMapped: false, depthTest: true }));
  // a sprite of fixed size spans scale x the lens's 1 / tan(fov / 2) of the picture's half height: sized for the map's 20° lens
  const k = (px ?? 30) / 1000 * .55;
  m.scale.set(k * 128 / 176, k, 1); m.center.set(.5, 0); m.renderOrder = 5;
  return m;
}
/**
 * A toy tractor-trailer for the map, `L` long along +x, standing on y = 0: a white trailer on dark wheels, a slate cab
 * with its hood; drawn over the bloom (the OVER layer) so the routes' glow never washes it out, a soft shadow under it
 * drawn with the ground.
 */
function truck(L) {
  L = L ?? 16;
  const g = new THREE.Group(), body = new THREE.Group(), w = L * .19, hT = L * .22, slate = lit('#3B4656', { rough: .38, env: .9 }), dark = lit('#1E2530', { rough: .6 });
  body.add(at(rbox(L * .7, hT, w, lit(P.truck, { rough: .42 }), L * .018), -L * .12, L * .05, 0));
  body.add(at(rbox(L * .66, L * .045, w * .8, dark, L * .01), -L * .12, L * .012, 0));
  body.add(at(rbox(L * .17, hT * .95, w * .96, slate, L * .03), L * .33, L * .035, 0));
  body.add(at(rbox(L * .1, hT * .5, w * .9, slate, L * .025), L * .45, L * .035, 0));
  body.traverse(c => c.layers.set(OVER));
  const shTex = __once('truck-shadow', () => {
    const c = document.createElement('canvas'); c.width = 128; c.height = 32;
    const x = c.getContext('2d'), gr = x.createRadialGradient(64, 16, 0, 64, 16, 64); gr.addColorStop(0, 'rgba(11,18,32,.42)'); gr.addColorStop(1, 'rgba(11,18,32,0)');
    x.setTransform(1, 0, 0, .25, 0, 12); x.fillStyle = gr; x.fillRect(0, -48, 128, 128);
    return new THREE.CanvasTexture(c);
  });
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(L * 1.25, w * 2.2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false, toneMapped: false }));
  sh.position.set(-L * .02, .05, w * .15); sh.renderOrder = 1;
  g.add(sh, body);
  return g;
}

/**
 * A model whose light Blender baked (showcases/logistics/v2/blender/kit.py): its big surfaces lit by a light map (the
 * second UV map), its many small things by the light at their corners (vertex colours), each times its own colour,
 * unlit and never tone-mapped; its glass drawn as glass. `info`: the bake's numbers (light.intensity, vertex.scale);
 * `light`: the light map, once loaded; `o.gain` and `o.tint` ([r, g, b]) grade it toward the concept's whites.
 */
// a diorama's grade: the light on each surface (what it shows over its own colour) pushed away from full daylight,
// so shadows deepen and the lit sides stay as they are; a navy trailer stays navy, never black
function __graded(m, k, pivot, floor) {
  m.onBeforeCompile = sh => {
    sh.uniforms.uGradeK = { value: k }; sh.uniforms.uGradeP = { value: pivot }; sh.uniforms.uGradeF = { value: floor };
    sh.fragmentShader = 'uniform float uGradeK, uGradeP, uGradeF;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\n  { vec3 base = max(diffuse, vec3(0.02)), L = gl_FragColor.rgb / base; L = max(max(uGradeP + (L - uGradeP) * uGradeK, L * 0.55), vec3(uGradeF)); gl_FragColor.rgb = clamp(base * L, 0.0, 1.0); }');
  };
  m.customProgramCacheKey = () => `grade${k}_${pivot}_${floor}`;
  return m;
}
function diorama(model, info, light, o_) {
  o_ = o_ || {};
  const gk = o_.contrast ?? 1, gp = o_.pivot ?? 1, lf = o_.lightFloor ?? 0, grade = m => gk === 1 && !lf ? m : __graded(m, gk, gp, lf);
  const tint = new THREE.Color().setRGB(...(o_.tint || [1, 1, 1])).multiplyScalar(o_.gain ?? 1);
  if (light) { light.channel = 1; light.flipY = false; light.colorSpace = THREE.SRGBColorSpace; light.needsUpdate = true; }
  model.traverse(o => {
    if (!o.isMesh) return;
    const src = o.material, col = src && src.color ? src.color.clone() : new THREE.Color(1, 1, 1);
    o.castShadow = o.receiveShadow = false;
    if (/glass/i.test((src && src.name) || '') || /glass/i.test(o.name)) { if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals(); o.material = glass(o_.glass || '#C9DAE8', o_.glassOpacity ?? .34); o.renderOrder = 3; return; }
    if (o.geometry.attributes.color) {
      // light baked at corners that touch or sit inside other pieces comes out black (stacked boxes, a crane's foot on
      // the quay): raised to a floor, so a shadow stays a shadow and never a black speck
      const ca = o.geometry.attributes.color, fl = o_.floor ?? .3;
      if (fl > 0 && !ca.userData?.floored) { for (let i = 0; i < ca.count; i++) for (let c = 0; c < 3; c++) { const v = ca.getComponent(i, c); if (v < fl) ca.setComponent(i, c, fl + (v - fl) * .25 < fl * .8 ? fl * .8 : fl + (v - fl) * .25); } ca.userData = { ...(ca.userData || {}), floored: true }; ca.needsUpdate = true; }
      o.material = grade(new THREE.MeshBasicMaterial({ color: col.multiplyScalar(info.vertex.scale).multiply(tint), vertexColors: true, toneMapped: false }));
    }
    else if (light && o.geometry.attributes.uv1) o.material = grade(new THREE.MeshBasicMaterial({ color: col.multiply(tint), lightMap: light, lightMapIntensity: info.light.intensity, toneMapped: false }));
    else return;
    src?.dispose?.();
  });
  return model;
}
/**
 * Water for a diorama (a river at a port): navy, a little lighter along the quay, slow fine ripples catching the sky,
 * its edges away from the quay fading into the plate so it never ends as a cut slab. `box`: its rectangle in the
 * mesh's own frame [x0, x1, z0, z1]; `quay`: which side the quay is on ('x0' | 'x1' | 'z0' | 'z1').
 */
function water(box, quay) {
  return new THREE.ShaderMaterial({
    transparent: true, toneMapped: false, depthWrite: false,
    uniforms: { uBox: { value: new THREE.Vector4(...box) }, uQ: { value: ['x0', 'x1', 'z0', 'z1'].indexOf(quay || 'z1') }, uTime: { value: 0 } },
    vertexShader: 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec4 uBox; uniform float uQ, uTime; varying vec3 vP;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
void main() {
  vec2 u = vec2((vP.x - uBox.x) / (uBox.y - uBox.x), (vP.z - uBox.z) / (uBox.w - uBox.z));
  float q = uQ < 0.5 ? u.x : uQ < 1.5 ? 1.0 - u.x : uQ < 2.5 ? u.y : 1.0 - u.y;   // 0 at the quay, 1 across
  float along = uQ < 1.5 ? u.y : u.x;
  vec3 c = mix(vec3(0.11, 0.21, 0.34), vec3(0.035, 0.08, 0.16), smoothstep(0.0, 0.8, q));
  float r = noise(vec2(along * 60.0, q * 14.0 + uTime * 0.05)) * noise(vec2(along * 23.0 + 3.0, q * 40.0));
  c += vec3(0.32, 0.42, 0.55) * smoothstep(0.42, 0.62, r) * 0.22;
  float edge = smoothstep(0.0, 0.16, min(along, 1.0 - along)) * (1.0 - smoothstep(0.62, 1.0, q));
  gl_FragColor = vec4(c, edge);
}`,
  });
}

/**
 * A white studio plate (the ground round a diorama, a turntable's floor): a fine grid every `cell` units, a heavier one
 * every five, faint contour lines, its rim fading out from 62% of `r`. Its opacity uniform is what a tier fades.
 */
function plate(r, o) {
  o = o || {};
  const mat = new THREE.ShaderMaterial({
    transparent: true, toneMapped: false,
    uniforms: { uOpacity: { value: 1 }, uR: { value: r }, uCell: { value: o.cell ?? 2 }, uSeed: { value: o.seed ?? 3.1 }, uScale: { value: o.contourScale ?? 40 }, uBase: { value: new THREE.Color(o.base ?? '#E8ECF0') }, uLine: { value: new THREE.Color(o.line ?? '#D2D9E0') }, uContour: { value: new THREE.Color(o.contour ?? '#C3CCD5') }, uFade: { value: o.fade ?? .62 } },
    vertexShader: 'varying vec2 vP; void main() { vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uOpacity, uR, uCell, uSeed, uScale, uFade; uniform vec3 uBase, uLine, uContour; varying vec2 vP;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }
float grid(vec2 p, float c, float w) { vec2 g = abs(fract(p / c - 0.5) - 0.5) * c; vec2 l = 1.0 - smoothstep(vec2(0.0), fwidth(p) * w, g); return max(l.x, l.y); }
void main() {
  float d = length(vP);
  vec3 c = uBase;
  c = mix(c, uLine, grid(vP, uCell, 1.0) * 0.5);
  c = mix(c, uLine * 0.97, grid(vP, uCell * 5.0, 1.4) * 0.55);
  float h = fbm(vP / uScale + uSeed) * 9.0, e = abs(fract(h + 0.5) - 0.5);
  c = mix(c, uContour, (1.0 - smoothstep(0.0, fwidth(h) * 1.2, e)) * 0.5);
  gl_FragColor = vec4(c, (1.0 - smoothstep(uR * uFade, uR, d)) * uOpacity);
}`,
  });
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 96).rotateX(-Math.PI / 2), mat);
  m.renderOrder = -1;
  return m;
}

/**
 * A model lit live (the fleet on its turntable): its paint clear-coated, its chrome and aluminium metal, its occlusion
 * (baked by Blender at its corners) darkening the folds; glass see-through; what is named a glow glowing amber.
 */
function studio(model) {
  model.traverse(c => {
    if (!c.isMesh) return;
    const src = c.material, name = (src && src.name) || '', col = src && src.color ? src.color.clone() : new THREE.Color(1, 1, 1);
    c.castShadow = c.receiveShadow = true;
    if (name === 'glass') { c.material = new THREE.MeshPhysicalMaterial({ color: '#C9DDEE', roughness: .05, metalness: 0, transparent: true, opacity: .27, envMapIntensity: 1.4, depthWrite: false, side: THREE.DoubleSide }); c.castShadow = false; c.renderOrder = 4; return; }
    if (name === 'zoneglow') { c.material = new THREE.MeshBasicMaterial({ color: new THREE.Color('#FFB547').multiplyScalar(.95), toneMapped: false }); glowing(c); c.castShadow = false; c.userData.zone = true; return; }
    const paint = /^(navy|amber|white|cont|contdk|car[wsdbr])$/.test(name);
    c.material = new THREE.MeshPhysicalMaterial({ color: col, roughness: src.roughness ?? .5, metalness: src.metalness ?? 0, vertexColors: !!c.geometry.attributes.color, clearcoat: paint ? .8 : 0, clearcoatRoughness: .18, envMapIntensity: paint ? 1.1 : .9, side: name === 'cabglass' || name === 'carglass' ? THREE.DoubleSide : THREE.FrontSide });
  });
  return model;
}
// places whose sun comes from elsewhere (a studio lit from the camera's side): x, z, radius, the key's yaw and pitch
const __Z = new Map();
function lightZone(key, x, z, r, yaw, pitch) { __Z.set(key, { x, z, r, yaw, pitch }); }

// ---- tiers: what shows at what distance the camera stands from what it looks at (km on the map) ----
const __T = [];
/**
 * `o` shown as the camera comes near ('near': whole closer than a, gone past b) or as it goes far ('far': gone closer
 * than a, whole past b); 'show' switches it at the middle, 'fade' fades it (its materials' opacity), 'grow' raises it
 * out of the ground (its height). Kept until its part is built again.
 */
function tier(o, kind, a, b, how) { __T.push({ o, kind, a, b, how: how || 'show' }); return o; }
/** `o` kept the size on screen it has when the camera stands `ref` away (a truck on the map, near or far). */
const __F = [];
function fixed(o, ref) { __F.push({ o, ref }); return o; }
function __tiers(camera) {
  const reach = camera.position.distanceTo(__v.set(...(camera.userData.target || [0, 0, 0])));
  for (let i = __F.length - 1; i >= 0; i--) { const f = __F[i]; let r = f.o; while (r.parent) r = r.parent; if (!r.isScene) { if (f.seen) __F.splice(i, 1); continue; } f.seen = true; f.o.scale.setScalar(Math.max(.05, Math.min(1.5, reach / f.ref))); }
  for (let i = __T.length - 1; i >= 0; i--) {
    const t = __T[i];
    let root = t.o; while (root.parent) root = root.parent;
    if (!root.isScene) { if (t.seen) __T.splice(i, 1); continue; }
    t.seen = true;
    const s = THREE.MathUtils.smoothstep(reach, t.a, t.b), k = t.kind === 'near' ? 1 - s : s;
    if (t.how === 'show') { t.o.visible = k > .5; continue; }
    t.o.visible = k > .003;
    if (!t.o.visible) continue;
    if (t.how === 'grow') { if (t.sy === undefined) t.sy = t.o.scale.y; t.o.scale.y = Math.max(.002, k) * t.sy; continue; }
    t.o.traverse(c => {
      const ms = c.material ? (Array.isArray(c.material) ? c.material : [c.material]) : [];
      for (const m of ms) {
        if (m.uniforms && m.uniforms.uOpacity) { m.uniforms.uOpacity.value = k; continue; }
        if (m.userData.op === undefined) { m.userData.op = m.opacity; m.userData.tr = m.transparent; }
        m.opacity = m.userData.op * k; m.transparent = m.userData.tr || k < .999;
      }
    });
  }
}

// ---- the world: daylight ----
const __S = { key: null, hemi: null, glow: null, final: null, glowPass: null, pass: null, bloom: null, size: [0, 0] };
function setup(scene, renderer) {
  // no tone mapping: the baked terrain keeps its exact colours; the lights are kept low enough that models do not clip
  renderer.toneMapping = THREE.NoToneMapping; renderer.toneMappingExposure = TUNE.exposure;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  scene.background = new THREE.Color(P.deep);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new ADD.RoomEnvironment(), .04).texture; scene.environmentIntensity = TUNE.env; pm.dispose();
  scene.add(__S.hemi = new THREE.HemisphereLight('#F4F8FF', '#8E99A6', TUNE.hemi));
  __S.hemi.layers.enable(OVER);   // lights light only the layers they are on: the crisp overlay too
  const key = __S.key = new THREE.DirectionalLight('#FFF8EE', TUNE.key); key.castShadow = true; key.layers.enable(OVER);
  key.shadow.mapSize.set(2048, 2048); key.shadow.radius = TUNE.shadowSoft; key.shadow.bias = -.0004; key.shadow.normalBias = .02;
  scene.add(key, key.target);
}
// the sun and its shadow's box follow what the camera looks at, sized to the ground it sees
const __v = new THREE.Vector3();
function __fit(camera) {
  const aim = __v.set(...(camera.userData.target || [0, 0, 0]));
  const dist = camera.position.distanceTo(aim);
  const half = camera.isOrthographicCamera ? (camera.top - camera.bottom) / camera.zoom : Math.max(1, dist * Math.tan((camera.fov || 30) * Math.PI / 360) * 1.8);
  let zn = null; for (const q of __Z.values()) if (Math.hypot(aim.x - q.x, aim.z - q.z) < q.r) zn = q;
  const y = (zn ? zn.yaw : TUNE.keyYaw) * Math.PI / 180, p = (zn ? zn.pitch : TUNE.keyPitch) * Math.PI / 180, R = half * 4;
  const k = __S.key, s = k.shadow.camera;
  k.position.set(aim.x + Math.sin(y) * Math.cos(p) * R, aim.y + Math.sin(p) * R, aim.z - Math.cos(y) * Math.cos(p) * R); k.target.position.copy(aim);
  s.left = -half; s.right = half; s.top = half; s.bottom = -half; s.near = R * .1; s.far = R * 2.2; s.updateProjectionMatrix();
  k.intensity = TUNE.key; k.shadow.radius = TUNE.shadowSoft;
}
// The picture, and over it the bloom of the glow layer alone (three.js's selective bloom): amber keeps its hue and the
// white land, brighter than amber, never glows.
function render(renderer, scene, camera) {
  __fit(camera);
  __tiers(camera);
  scene.environmentIntensity = TUNE.env; __S.hemi.intensity = TUNE.hemi; renderer.toneMappingExposure = TUNE.exposure;
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  if (!__S.final || __S.size[0] !== size.x || __S.size[1] !== size.y) {
    __S.glow?.dispose?.(); __S.final?.dispose?.();
    const gc = __S.glow = new ADD.EffectComposer(renderer, new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType }));
    gc.renderToScreen = false; gc.setPixelRatio(1); gc.setSize(size.x, size.y);
    gc.addPass(__S.glowPass = new ADD.RenderPass(scene, camera));
    __S.glowPass.clearColor = new THREE.Color(0x000000); __S.glowPass.clearAlpha = 1;
    gc.addPass(__S.bloom = new ADD.UnrealBloomPass(new THREE.Vector2(size.x, size.y), TUNE.bloom, TUNE.bloomRadius, 0));
    const fc = __S.final = new ADD.EffectComposer(renderer, new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: 4 }));
    fc.setPixelRatio(1); fc.setSize(size.x, size.y);
    fc.addPass(__S.pass = new ADD.RenderPass(scene, camera));
    fc.addPass(new ADD.ShaderPass(new THREE.ShaderMaterial({
      uniforms: { baseTexture: { value: null }, bloomTexture: { value: gc.renderTarget2.texture } },
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      // added, and where the sum passes white it is scaled down whole (not clipped channel by channel), so amber stays amber
      fragmentShader: 'uniform sampler2D baseTexture, bloomTexture; varying vec2 vUv; void main() { vec3 c = texture2D(baseTexture, vUv).rgb + texture2D(bloomTexture, vUv).rgb; float m = max(max(c.r, c.g), c.b); if (m > 1.0) c /= m; gl_FragColor = vec4(c, 1.0); }',
    }), 'baseTexture'));
    // what is on the OVER layer, drawn over the picture and its bloom (crisp)
    fc.addPass({ enabled: true, needsSwap: false, clear: false, renderToScreen: false, setSize() {}, dispose() {},
      render(r, writeBuffer, readBuffer) {
        const sc = __S.pass.scene, cam = __S.pass.camera, mask = cam.layers.mask, bg = sc.background, ac = r.autoClear;
        r.setRenderTarget(readBuffer); r.autoClear = false; sc.background = null; cam.layers.set(OVER);
        r.clearDepth(); r.render(sc, cam);
        cam.layers.mask = mask; sc.background = bg; r.autoClear = ac;
      } });
    fc.addPass(new ADD.OutputPass());
    __S.size = [size.x, size.y];
  }
  __S.glowPass.scene = scene; __S.glowPass.camera = camera; __S.pass.scene = scene; __S.pass.camera = camera;
  __S.bloom.strength = TUNE.bloom; __S.bloom.radius = TUNE.bloomRadius;
  // a tight glow: mostly the two finest blurs, little of the wide ones (they tinted the navy sea brown round the routes)
  __S.bloom.compositeMaterial.uniforms.bloomFactors.value = [1, .82, .42, .13, .03];
  // the glow layer alone, over black
  const bg = scene.background, mask = camera.layers.mask;
  scene.background = null; camera.layers.set(GLOW);
  __GU.value = 1; __S.glow.render(); __GU.value = 0;
  scene.background = bg; camera.layers.mask = mask;
  __S.final.render();
}

;const __components = { group: { build: function () { return new THREE.Group(); }, update: null } };
__components["network"] = (function () {
// Varden Freight v2's map, tier 1 (showcases/logistics/PLAN-v2.md, phase 1; the creator's concepts-v2/1-network.png).
// In km, x east, z south (north is -z), y up; the sea at y 0. The terrain is NOAA's real relief and sea floor, baked to
// textures by showcases/logistics/v2/terrain.py: the sea a navy plane; the land a plate PLATE km up, its relief
// exaggerated EX times, cut to the shore by a fine land mask, a pale wall along the shore down to the sea. The carrier's
// routes glow amber, light running along them (clock); trucks drive them; amber pins stand on the hubs. The month is
// the season: the light along the routes runs denser and brighter, and more trucks drive, as the month's volume rises
// (D.season, the year's peak in November); routes dim that do not carry the chosen cargo (cargo). D (routes, hubs, the
// terrain's extent, the season) is written by showcases/logistics/v2/stage.ts. Anchors: each hub (its pin's head).
// The other parts wait for the map's terrain before they load their own models (globalThis.__vfReady), so the map
// comes first on a slow line.
const D = /*D*/{"terrain":{"extent":[-1689.178,1511.37,-1168.86,1224.52],"height":[640,479],"hmax":2000},"hubs":{"savannah":{"at":[-457,542.1],"name":"Savannah","open":0,"port":true},"charleston":{"at":[-350.3,463.1],"name":"Charleston","open":0,"port":true},"atlanta":{"at":[-746.8,367.4],"name":"Atlanta","open":0,"port":false},"charlotte":{"at":[-440.1,200.4],"name":"Charlotte","open":0,"port":false},"norfolk":{"at":[-28.4,14.5],"name":"Norfolk","open":2,"port":true},"richmond":{"at":[-127.1,-53.4],"name":"Richmond","open":4,"port":false},"baltimore":{"at":[-48.9,-250.5],"name":"Baltimore","open":6,"port":true},"harrisburg":{"at":[-75.6,-361.8],"name":"Harrisburg","open":6,"port":false},"newark":{"at":[164.5,-410.8],"name":"Newark","open":4,"port":true},"brooklyn":{"at":[178.7,-409.7],"name":"Brooklyn","open":4,"port":false,"marker":false},"boston":{"at":[440.1,-595.6],"name":"Boston","open":8,"port":true}},"routes":[{"id":"sav-clt","pts":[[-457,542.1],[-464.1,545.5],[-426.7,489.8],[-391.2,434.1],[-391.2,400.8],[-447.2,334],[-440.1,267.2],[-440.1,200.4]],"open":0,"cargo":[true,true,false],"trucks":6},{"id":"chs-clt","pts":[[-350.3,463.1],[-353.8,462],[-369,434.1],[-391.2,400.8],[-447.2,334],[-440.1,267.2],[-440.1,200.4]],"open":0,"cargo":[true,false,false],"trucks":4},{"id":"atl-clt","pts":[[-746.8,367.4],[-666.8,311.7],[-569,239.3],[-497.9,217.1],[-440.1,200.4]],"open":0,"cargo":[true,true,false],"trucks":5},{"id":"sav-atl","pts":[[-457,542.1],[-480.1,534.3],[-577.9,489.8],[-678.3,463.1],[-729,400.8],[-746.8,367.4]],"open":0,"cargo":[true,false,false],"trucks":5},{"id":"orf-ric","pts":[[-28.4,14.5],[-35.6,0],[-66.7,-27.8],[-127.1,-53.4]],"open":2,"cargo":[true,true,false],"trucks":3},{"id":"clt-ric","pts":[[-440.1,200.4],[-391.2,155.8],[-337.8,103.5],[-266.7,100.2],[-213.4,77.9],[-160,33.4],[-124.5,-22.3],[-127.1,-53.4]],"open":2,"cargo":[true,true,false],"trucks":5},{"id":"ric-ewr","pts":[[-127.1,-53.4],[-128.9,-61.2],[-128.9,-144.7],[-106.7,-205.9],[-84.5,-228.2],[-57.8,-256],[-22.2,-283.9],[-7.6,-287.8],[35.6,-300.6],[71.1,-328.4],[111.1,-356.2],[142.2,-389.6],[164.5,-410.8]],"open":4,"cargo":[true,true,false],"trucks":8},{"id":"bal-hbg","pts":[[-48.9,-250.5],[-57.8,-256],[-57.8,-300.6],[-75.6,-361.8]],"open":6,"cargo":[false,false,true],"trucks":3},{"id":"hbg-ewr","pts":[[-75.6,-361.8],[-17.8,-389.6],[44.5,-400.8],[93.3,-403],[164.5,-410.8]],"open":6,"cargo":[true,false,true],"trucks":4},{"id":"ewr-bos","pts":[[164.5,-410.8],[177.8,-428.6],[191.1,-428.6],[208.9,-445.3],[248.9,-467.5],[275.6,-478.7],[346.7,-484.2],[391.2,-500.9],[407.2,-536.6],[422.3,-567.7],[440.1,-595.6]],"open":8,"cargo":[true,true,true],"trucks":6}],"stories":[[[-457,542.1],[-464.1,545.5],[-426.7,489.8],[-391.2,434.1],[-391.2,400.8],[-447.2,334],[-440.1,267.2],[-440.1,200.4],[-391.2,155.8],[-337.8,103.5],[-266.7,100.2],[-213.4,77.9],[-160,33.4],[-124.5,-22.3],[-127.1,-53.4],[-128.9,-61.2],[-128.9,-144.7],[-106.7,-205.9],[-84.5,-228.2],[-57.8,-256],[-22.2,-283.9],[-7.6,-287.8],[35.6,-300.6],[71.1,-328.4],[111.1,-356.2],[142.2,-389.6],[164.5,-410.8],[178.7,-409.7]],[[-746.8,367.4],[-666.8,311.7],[-569,239.3],[-497.9,217.1],[-440.1,200.4],[-391.2,155.8],[-337.8,103.5],[-266.7,100.2],[-213.4,77.9],[-160,33.4],[-124.5,-22.3],[-127.1,-53.4],[-128.9,-61.2],[-128.9,-144.7],[-106.7,-205.9],[-84.5,-228.2],[-57.8,-256],[-22.2,-283.9],[-7.6,-287.8],[35.6,-300.6],[71.1,-328.4],[111.1,-356.2],[142.2,-389.6],[164.5,-410.8],[177.8,-428.6],[191.1,-428.6],[208.9,-445.3],[248.9,-467.5],[275.6,-478.7],[346.7,-484.2],[391.2,-500.9],[407.2,-536.6],[422.3,-567.7],[440.1,-595.6]],[[-28.4,14.5],[-35.6,0],[-66.7,-27.8],[-127.1,-53.4],[-128.9,-61.2],[-128.9,-144.7],[-106.7,-205.9],[-84.5,-228.2],[-57.8,-256],[-48.9,-250.5],[-57.8,-256],[-57.8,-300.6],[-75.6,-361.8]]],"season":[0.81,0.75,0.87,0.92,0.97,1.01,0.99,1.02,1.05,1.15,1.28,1.19]}/*/D*/;
const PLATE = 3, EX = 9, LAP = 140;
// the board's assets (the export rewrites this to its own folder)
const ASSETS = __MEDIA + '';

// a picture's pixels (a data texture's bytes as drawn: the height grid has no colour profile, so they pass unchanged)
function __pixels(tex) {
  const im = tex.image, c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
  return x.getImageData(0, 0, c.width, c.height).data;
}

// the shore as segments, by marching squares over the land's smooth field (its 127.5 line), each crossing placed where
// the field passes it along its cell's edge (a smooth curve, not steps), in the field's pixel space
function __shore(px, w, h) {
  const seg = [], V = (i, j) => px[(j * w + i) * 4], L = (i, j) => V(i, j) > 127.5 ? 1 : 0;
  const t = (a, b) => { const d = b - a; return Math.abs(d) < 1e-6 ? .5 : Math.max(0, Math.min(1, (127.5 - a) / d)); };
  for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++) {
    const a = L(i, j), b = L(i + 1, j), c = L(i + 1, j + 1), d = L(i, j + 1), k = a | b << 1 | c << 2 | d << 3;
    if (k === 0 || k === 15) continue;
    const v00 = V(i, j), v10 = V(i + 1, j), v11 = V(i + 1, j + 1), v01 = V(i, j + 1);
    const T = [i + t(v00, v10), j], R = [i + 1, j + t(v10, v11)], B = [i + t(v01, v11), j + 1], Lf = [i, j + t(v00, v01)];
    const s = { 1: [Lf, T], 2: [T, R], 3: [Lf, R], 4: [R, B], 5: [Lf, T, R, B], 6: [T, B], 7: [Lf, B], 8: [B, Lf], 9: [B, T], 10: [T, R, B, Lf], 11: [B, R], 12: [R, Lf], 13: [R, T], 14: [T, Lf] }[k];
    for (let q = 0; q < s.length; q += 2) seg.push(s[q][0] + .5, s[q][1] + .5, s[q + 1][0] + .5, s[q + 1][1] + .5);
  }
  return seg;
}

function build(p, x) {
  const g = new THREE.Group(), anchors = {};
  g.userData.anchors = anchors;
  if (!D) return g;
  const [x0, x1, z0, z1] = D.terrain.extent, W = x1 - x0, H = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  // the sea: its depths baked; beyond the data, plain deep navy
  const far_ = new THREE.Mesh(new THREE.PlaneGeometry(W * 6, H * 6).rotateX(-Math.PI / 2), baked(null, { color: P.deep }));
  far_.position.set(cx, -.2, cz); g.add(far_);
  const seaTex = MODELS.texture(ASSETS + 'terrain/sea.jpg');
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(W, H).rotateX(-Math.PI / 2), baked(null, { color: P.deep }));
  sea.position.set(cx, 0, cz); sea.userData.noPick = true; g.add(named(sea, 'sea'));
  seaTex.then(t => { sea.material = baked(t); });
  const S = g.userData.state = { routes: [], trucks: [], ready: false };
  let ready_; globalThis.__vfReady = new Promise(r => { ready_ = r; });
  // the land, its shore and what stands on it, once the relief has loaded
  MODELS.track(Promise.all([MODELS.texture(ASSETS + 'terrain/land.jpg'), MODELS.texture(ASSETS + 'terrain/mask.png'), MODELS.texture(ASSETS + 'terrain/height.png')]).then(([tl, tm, th]) => {
    const [nw, nh] = D.terrain.height, hp = __pixels(th), hmax = D.terrain.hmax;
    const hAt = new Float32Array(nw * nh);
    for (let i = 0; i < nw * nh; i++) hAt[i] = hp[i * 4 + 2] > 127 ? ((hp[i * 4] << 8) | hp[i * 4 + 1]) / 65535 * hmax : 0;
    const geo = new THREE.PlaneGeometry(W, H, nw - 1, nh - 1).rotateX(-Math.PI / 2).translate(cx, 0, cz), pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setY(i, PLATE + hAt[i] / 1000 * EX);
    geo.computeBoundingSphere();
    tm.colorSpace = THREE.NoColorSpace; tm.magFilter = THREE.LinearFilter; tm.minFilter = THREE.LinearMipmapLinearFilter;
    const land = named(new THREE.Mesh(geo, baked(tl, { alphaMap: tm, alphaTest: .5 })), 'land');
    g.add(land);
    // the surface's height at a point of the map (km): bilinear over the grid
    const surf = (px_, pz_) => {
      const u = Math.max(0, Math.min(nw - 1.001, (px_ - x0) / W * (nw - 1))), v = Math.max(0, Math.min(nh - 1.001, (pz_ - z0) / H * (nh - 1)));
      const i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j, A = hAt[j * nw + i], B = hAt[j * nw + i + 1], C = hAt[(j + 1) * nw + i], E = hAt[(j + 1) * nw + i + 1];
      return PLATE + ((A * (1 - fu) + B * fu) * (1 - fv) + (C * (1 - fu) + E * fu) * fv) / 1000 * EX;
    };
    S.surf = surf;
    // the shore's wall: the land's raised edge, slate falling to navy where it meets the sea
    const mp = __pixels(tm), mw = tm.image.width, mh = tm.image.height, sg = __shore(mp, mw, mh);
    const wp = new Float32Array(sg.length / 4 * 18), wc = new Float32Array(sg.length / 4 * 18), top = new THREE.Color('#4A5466'), bot = new THREE.Color('#1C2733');
    let n = 0;
    const put = (X, Y, Z, c) => { wp[n] = X; wp[n + 1] = Y; wp[n + 2] = Z; wc[n] = c.r; wc[n + 1] = c.g; wc[n + 2] = c.b; n += 3; };
    for (let q = 0; q < sg.length; q += 4) {
      const ax = x0 + sg[q] / mw * W, az = z0 + sg[q + 1] / mh * H, bx = x0 + sg[q + 2] / mw * W, bz = z0 + sg[q + 3] / mh * H;
      put(ax, 0, az, bot); put(bx, 0, bz, bot); put(bx, PLATE, bz, top); put(ax, 0, az, bot); put(bx, PLATE, bz, top); put(ax, PLATE, az, top);
    }
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.BufferAttribute(wp, 3)); wg.setAttribute('color', new THREE.BufferAttribute(wc, 3));
    const wm = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false });
    g.add(named(new THREE.Mesh(wg, wm), 'shore'));
    // what marks the network (routes, trucks, markers): gone as the camera comes down to a hub's diorama
    const over = named(new THREE.Group(), 'overlay'); g.add(over);
    tier(over, 'far', 230, 480);
    globalThis.__vfSurf = surf;
    // the routes: glowing tubes a little above the ground, light running along them; trucks on them
    for (const r of D.routes) {
      const pts = r.pts.map(([px_, pz_]) => [px_, surf(px_, pz_) + 1.6, pz_]);
      const m = route(pts, 2.5, { spacing: 170, speed: 80 });
      m.userData.info = r; over.add(m); S.routes.push(m);
      // closer in (the region, a case study), a thinner twin: a 5 km wide tube read as a road there
      const thin = route(pts, .8, { spacing: 120, speed: 80, core: .95 });
      thin.userData.info = r; over.add(thin); S.routes.push(thin);
      tier(m, 'far', 1800, 2600); tier(thin, 'near', 1800, 2600);
      // a truck on the longer routes, a second one each way in the busy months (the concept shows a handful, not a stream)
      const nt = m.userData.route.len > 300 ? 2 : m.userData.route.len > 120 ? 1 : 0;
      for (let k = 0; k < nt; k++) {
        const t = fixed(truck(58), 3420); t.userData.on = { m, at: ((r.id.length * .37) + k * .5) % 1, dir: k ? -1 : 1, busy: k > 0 || m.userData.route.len < 300 };
        over.add(t); S.trucks.push(t);
      }
    }
    // the hubs' markers, each on a soft amber disc the routes run into; the routes that end at each (to dim it with them)
    S.hubs = [];
    for (const [id, h] of Object.entries(D.hubs)) {
      const y = surf(h.at[0], h.at[1]);
      anchors[id] = [h.at[0], y, h.at[1]];   // the marker's tip: its name is set beside its head by the pin's offset
      if (h.marker === false) continue;
      const pn = named(marker(30), 'hub-' + id), hl = halo(17);
      pn.position.set(h.at[0], y, h.at[1]); hl.position.set(h.at[0], y + 1.7, h.at[1]); pn.userData.hub = h; over.add(hl, pn);
      const near = (q) => Math.hypot(q[0] - h.at[0], q[1] - h.at[1]) < 40;
      S.hubs.push({ pn, hl, routes: S.routes.filter(m => near(m.userData.info.pts[0]) || near(m.userData.info.pts[m.userData.info.pts.length - 1])) });
    }
    // the case studies: each path a thicker route, lit as far as its shipment has come; the shipment a truck on a disc
    S.stories = (D.stories || []).map(pts => {
      const m = route(pts.map(([px_, pz_]) => [px_, surf(px_, pz_) + 2.2, pz_]), 1.9, { spacing: 110, speed: 110, core: 1.2 });
      // the way still to go: a quiet amber (not grey), so the whole journey reads from its first stop
      m.userData.route.mat.uniforms.uOff.value = new THREE.Color('#D49A4A');
      m.visible = false; over.add(m); return m;
    });
    S.ship = new THREE.Group();
    const st = truck(64), sh = halo(22); sh.position.y = -.4; S.ship.add(sh, st); S.ship.visible = false; over.add(fixed(S.ship, 3420));
    anchors.ship = [0, 0, 0];
    S.ready = true;
    ready_();
  }));
  return g;
}

function update(g, p, ch, x) {
  const S = g.userData.state;
  if (!S || !S.ready) return;
  const clock = ch.clock ?? 0, month = Math.round((ch.month ?? 1) * 11), cargo = Math.round((ch.cargo ?? 0) * 3), tm = clock * LAP;
  // a lane not open that month or not carrying the cargo: a thin grey at 45%, out of the glow
  // a case study shown: its path lit to where its shipment is, the network's other lanes grey
  const story = Math.round((ch.story ?? 0) * 3), u = Math.max(0, Math.min(1, ch.ship ?? 0));
  const lit_ = (m) => { const r = m.userData.info; return !story && (cargo === 0 || r.cargo[cargo - 1]); };
  // the month's volume against the year's mean: the light along the routes denser and brighter in the busy months
  const vol = (D.season || [])[month] ?? 1;
  (S.stories || []).forEach((m, i) => { const on = story === i + 1; m.visible = on; if (on) { const un = m.userData.route.mat.uniforms; un.uTime.value = tm; un.uCut.value = Math.max(.002, u); } });
  if (S.ship) {
    S.ship.visible = !!story && !!S.stories[story - 1];
    if (S.ship.visible) {
      const c = S.stories[story - 1].userData.route.curve, p = c.getPointAt(Math.min(.9999, u)), tg = c.getTangentAt(Math.min(.9999, Math.max(.0001, u)));
      S.ship.position.set(p.x, p.y - 1.2, p.z); S.ship.children[1].rotation.y = Math.atan2(-tg.z, tg.x);
      const a = g.userData.anchors.ship; a[0] = p.x; a[1] = p.y + 2; a[2] = p.z;
    }
  }
  for (const m of S.routes) {
    const on = lit_(m), u = m.userData.route.mat.uniforms; u.uTime.value = tm; u.uDim.value = on ? 0 : 1;
    m.userData.sp0 ??= u.uSpacing.value; u.uSpacing.value = m.userData.sp0 / Math.pow(vol, 2.2);
    m.userData.b0 ??= u.uBase.value.clone(); u.uBase.value.copy(m.userData.b0).multiplyScalar(.82 + .2 * vol);
    if (on) m.layers.enable(GLOW); else m.layers.disable(GLOW);
  }
  // a hub with no lane lit: its marker slate at 60%, no disc
  for (const hb of S.hubs ?? []) {
    const on = !!story || hb.routes.some(lit_), mt = hb.pn.material, marks = (ch.marks ?? 1) > .5;
    hb.pn.visible = marks;
    mt.color.set(on ? '#FFFFFF' : '#8C96A4'); mt.transparent = true; mt.opacity = on ? 1 : .6; hb.hl.visible = on && marks;
  }
  const v = new THREE.Vector3(), tng = new THREE.Vector3();
  for (const t of S.trucks) {
    const o = t.userData.on, r = o.m.userData.info, on = !story && (cargo === 0 || r.cargo[cargo - 1]) && (!o.busy || vol > .97);
    t.visible = on;
    if (!on) continue;
    // 26 km a second of the round, a whole number of laps a round so the round closes
    const L = o.m.userData.route.len, laps = Math.max(1, Math.round(LAP * 26 / L)), s = ((o.at + o.dir * clock * laps) % 1 + 1) % 1, curve = o.m.userData.route.curve;
    curve.getPointAt(s, v); curve.getTangentAt(s, tng);
    t.position.set(v.x, v.y + .6, v.z);
    t.rotation.y = Math.atan2(-tng.z * o.dir, tng.x * o.dir);
  }
}

;return { build: typeof build === 'function' ? build : null, update: typeof update === 'function' ? update : null };
})();
if (!__components["network"].build) throw new Error("3D component \"network\" defines no function build(p, x).");
__components["charlotte"] = (function () {
// Varden Freight v2's Charlotte cross-dock (CLT-04), tier 3 (showcases/logistics/PLAN-v2.md, phase 2; the creator's
// concepts-v2/2-charlotte.png). Built and lit in Blender (showcases/logistics/v2/blender/charlotte.py): its yard, walls,
// roofs and floor drawn with their baked light map, its trailers, cars, racks and trusses with the light baked at their
// corners, its glass roof as glass. It stands on the map at Charlotte at toy scale (1 m = 0.1 km, x100), on a white plate
// with a fine grid and faint contours; both appear as the camera comes down to it: the plate fades in, the site rises
// out of it. D (where, how high, the bake's numbers) is written by showcases/logistics/v2/stage.ts.
// Anchors: docks (the south docks' middle), sort (the sortation floor under the glass), gate, centre.
const D = /*D*/{"at":[-440.1,200.4],"y":6.3,"scale":0.1,"model":"models/charlotte.glb","light":"models/charlotte_light.jpg","info":{"light":{"file":"charlotte_light.jpg","intensity":6.38962,"scale":2.03388},"vertex":{"scale":2.03388}}}/*/D*/;
const ASSETS = __MEDIA + '';

function build(p, x) {
  // (the part's own group is placed by its instance, at the origin: Charlotte's place is set one level in)
  const g = new THREE.Group(), w = new THREE.Group(), anchors = {};
  g.userData.anchors = anchors; g.add(w);
  w.position.set(D.at[0], D.y, D.at[1]);
  // the plate: in as the camera comes below ~900 km, whole under ~260
  const pl = plate(120, { cell: 2, contourScale: 16, fade: .55 });
  w.add(tier(pl, 'near', 260, 900, 'fade'));
  // the site, rising out of the plate as the camera comes down
  const site = new THREE.Group();
  // (the site's slab runs 1.6 m below its yard: its foot on the plate)
  site.scale.setScalar(D.scale); site.position.y = 1.6 * D.scale;
  w.add(tier(site, 'near', 420, 1100, 'grow'));
  // (loaded once the map's terrain has landed, so the map comes first on a slow line)
  const after = Promise.race([globalThis.__vfReady || Promise.resolve(), new Promise(r => setTimeout(r, 6000))]);
  const holder = new THREE.Group(); site.add(holder);
  MODELS.track(after.then(() => new Promise(done => {
    const light = MODELS.texture(ASSETS + D.light);
    holder.add(MODELS.load(ASSETS + D.model, m => {
      MODELS.track(light.then(t => { diorama(m, D.info, t, { gain: .86, tint: [1, .975, .93], glass: '#AFC8DE', glassOpacity: .5, floor: .26, contrast: 1.45, pivot: 1.0, lightFloor: .3 }); }).finally(done));
      // the hotspots' points, from the model's empties (metres, y up) to this group's frame
      m.traverse(o => { if (!o.isMesh && !o.children.length && o.name && o !== m) anchors[o.name] = [D.at[0] + o.position.x * D.scale, D.y + site.position.y + o.position.y * D.scale, D.at[1] + o.position.z * D.scale]; });
    }));
  })));
  return g;
}

function update(g, p, ch, x) {}

;return { build: typeof build === 'function' ? build : null, update: typeof update === 'function' ? update : null };
})();
if (!__components["charlotte"].build) throw new Error("3D component \"charlotte\" defines no function build(p, x).");
__components["savannah"] = (function () {
// Varden Freight v2's Savannah port hub (SAV-02), tier 3 (showcases/logistics/PLAN-v2.md, phase 6): the Charlotte part's way
// (charlotte.js) for the port: built and lit in Blender (showcases/logistics/v2/blender/savannah.py), its yard, quay
// and river drawn with their baked light map, its cranes, ship, stacks and rigs with the light baked at their corners.
// It stands on the map at Savannah at toy scale (1 m = 0.1 km, x100),
// on a white plate with a fine grid and faint contours; both appear as the camera comes down to it: the plate fades in, the site rises
// out of it. D (where, how high, the bake's numbers) is written by showcases/logistics/v2/stage.ts.
// Anchors: cranes, gate, yard, rail.
const D = /*D*/{"at":[-457,542.1],"y":3.8,"scale":0.1,"model":"models/savannah.glb","light":"models/savannah_light.jpg","info":{"light":{"file":"savannah_light.jpg","intensity":5.71904,"scale":1.82043},"vertex":{"scale":1.82043}}}/*/D*/;
const ASSETS = __MEDIA + '';

function build(p, x) {
  // (the part's own group is placed by its instance, at the origin: Charlotte's place is set one level in)
  const g = new THREE.Group(), w = new THREE.Group(), anchors = {};
  g.userData.anchors = anchors; g.add(w);
  w.position.set(D.at[0], D.y, D.at[1]);
  // the plate: in as the camera comes below ~900 km, whole under ~260
  const pl = plate(120, { cell: 2, contourScale: 16, fade: .55 });
  w.add(tier(pl, 'near', 260, 900, 'fade'));
  // the site, rising out of the plate as the camera comes down
  const site = new THREE.Group();
  // (the site's slab runs 1.6 m below its yard: its foot on the plate)
  site.scale.setScalar(D.scale); site.position.y = 1.6 * D.scale;
  w.add(tier(site, 'near', 420, 1100, 'grow'));
  // (loaded once the map's terrain has landed, so the map comes first on a slow line)
  const after = Promise.race([globalThis.__vfReady || Promise.resolve(), new Promise(r => setTimeout(r, 6000))]);
  const holder = new THREE.Group(); site.add(holder);
  MODELS.track(after.then(() => new Promise(done => {
    const light = MODELS.texture(ASSETS + D.light);
    holder.add(MODELS.load(ASSETS + D.model, m => {
      // the river (its navy slab, found before the bake's grade recolours it)
      const rivers = []; m.traverse(o => { if (o.isMesh && o.geometry.attributes.uv1 && o.material?.color && o.material.color.r + o.material.color.g + o.material.color.b < .25) rivers.push(o); });
      MODELS.track(light.then(t => { diorama(m, D.info, t, { gain: .9, tint: [1, .975, .925], floor: .3, contrast: 1.3, pivot: 1.0, lightFloor: .62 });
      // the river: water, not a navy slab (lighter along the quay, fading at its far edges into the plate)
      let yard = null; m.traverse(o => { if (o.isMesh && /_lm_1$/.test(o.name)) yard = o; });
      rivers.forEach(o => {
        o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox;
        let quay = 'z1';
        if (yard) { yard.geometry.computeBoundingBox(); const c = yard.geometry.boundingBox.getCenter(new THREE.Vector3()), wc = b.getCenter(new THREE.Vector3()), dx = c.x - wc.x, dz = c.z - wc.z;
          quay = Math.abs(dx) / (b.max.x - b.min.x) > Math.abs(dz) / (b.max.z - b.min.z) ? (dx > 0 ? 'x1' : 'x0') : (dz > 0 ? 'z1' : 'z0'); }
        o.material = water([b.min.x, b.max.x, b.min.z, b.max.z], quay); o.renderOrder = 1;
        // up to just under the quay's top: its baked side wall (striped, never meant to be seen) goes under the water
        o.geometry.translate(0, -b.max.y - .06, 0);
      }); }).finally(done));
      // the hotspots' points, from the model's empties (metres, y up) to this group's frame
      m.traverse(o => { if (!o.isMesh && !o.children.length && o.name && o !== m) anchors[o.name] = [D.at[0] + o.position.x * D.scale, D.y + site.position.y + o.position.y * D.scale, D.at[1] + o.position.z * D.scale]; });
    }));
  })));
  return g;
}

function update(g, p, ch, x) {}

;return { build: typeof build === 'function' ? build : null, update: typeof update === 'function' ? update : null };
})();
if (!__components["savannah"].build) throw new Error("3D component \"savannah\" defines no function build(p, x).");
__components["region"] = (function () {
// Varden Freight v2's region round New York harbour, tier 2 (showcases/logistics/PLAN-v2.md, phase 4; the creator's
// concepts-v2/4-offices.png): toy-scale pieces built in Blender (showcases/logistics/v2/blender/region.py) stood on the
// map where they are: glass towers over Manhattan, Varden's HQ and control tower at Newark, warehouses toward Elizabeth
// and Edison, cranes at Port Newark, container ships off Sandy Hook. They rise out of the map as the camera comes down
// to the region, and are gone from the whole coast's view. D (each piece's place, turn and sizes) is written by
// showcases/logistics/v2/stage.ts. Anchors: hq (over the control tower), boston, baltimore (the offices' pins).
const D = /*D*/{"model":"models/region.glb","items":[{"piece":"tower_a","at":[184,-430.8],"s":[0.5,0.3],"turn":0.4},{"piece":"tower_b","at":[204.5,-425.2],"s":[0.45,0.25],"turn":0.4},{"piece":"tower_c","at":[193.8,-445.3],"s":[0.42,0.21],"turn":0.4},{"piece":"hq","at":[146.7,-439.7],"s":[0.42,0.42],"turn":0.4},{"piece":"warehouse","at":[151.1,-400.8],"s":[0.28,0.28],"turn":0.4},{"piece":"warehouse","at":[135.1,-384.1],"s":[0.24,0.24],"turn":0.2},{"piece":"shed","at":[151.1,-431.9],"s":[0.26,0.26],"turn":0.4},{"piece":"shed","at":[119.1,-400.8],"s":[0.24,0.24],"turn":0.1},{"piece":"shed","at":[122.7,-369.6],"s":[0.22,0.22],"turn":0.3},{"piece":"crane","at":[167.1,-408],"s":[0.3,0.3],"turn":-1.2},{"piece":"crane","at":[165.4,-404.6],"s":[0.3,0.3],"turn":-1.2},{"piece":"ship","at":[195.6,-384.1],"s":[0.13,0.13],"turn":0.9,"sea":true},{"piece":"ship","at":[226.7,-361.8],"s":[0.13,0.13],"turn":0.5,"sea":true},{"piece":"tower_c","at":[435.6,-597.8],"s":[0.3,0.13],"turn":0.3},{"piece":"warehouse","at":[430.3,-593.3],"s":[0.2,0.2],"turn":0.3},{"piece":"tower_c","at":[-58.7,-256],"s":[0.3,0.12],"turn":0.2},{"piece":"warehouse","at":[-51.6,-250.5],"s":[0.2,0.2],"turn":0.5}],"hqTop":42,"anchors":{"hq":[146.7,30,-439.7],"boston":[435.6,4,-597.8],"baltimore":[-58.7,4,-256]},"tops":{"boston":11.700000000000001,"baltimore":10.8}}/*/D*/;
const ASSETS = __MEDIA + '';

function build(p, x) {
  // (shown by its channel, the Offices views only; grown by the camera's distance one level in)
  const g = new THREE.Group(), v = new THREE.Group(), w = new THREE.Group(), anchors = {};
  g.userData.anchors = anchors; g.add(v); v.add(w);
  if (!D.items) return g;
  tier(w, 'near', 2500, 3200, 'grow');
  const S = g.userData.state = { placed: [], grounded: false, v };
  for (const [name, a] of Object.entries(D.anchors)) anchors[name] = [a[0], a[1], a[2]];
  const after = Promise.race([globalThis.__vfReady || Promise.resolve(), new Promise(r => setTimeout(r, 6000))]);
  MODELS.track(after.then(() => new Promise(done => { const model = MODELS.load(ASSETS + D.model, m => {
    studio(m);
    for (const it of D.items) {
      const src = m.getObjectByName(it.piece);
      if (!src) continue;
      const o = src.clone(true);
      o.position.set(it.at[0], it.sea ? 0 : 3, it.at[1]); o.rotation.y = it.turn ?? 0;
      o.scale.set(it.s[0], it.s[1], it.s[0]);
      w.add(o); S.placed.push({ o, it });
    }
    done();
  }); model.visible = false; w.add(model); })));
  return g;
}

function update(g, p, ch, x) {
  const S = g.userData.state, surf = globalThis.__vfSurf;
  if (S) S.v.visible = (ch.show ?? 1) > .5;
  if (!S || S.grounded || !surf || !S.placed.length) return;
  // stood on the land once the map's relief has loaded (a little sunk, so no edge shows under them)
  for (const { o, it } of S.placed) if (!it.sea) o.position.y = surf(it.at[0], it.at[1]) - .15;
  const hq = S.placed.find(q => q.it.piece === 'hq');
  if (hq) g.userData.anchors.hq = [hq.it.at[0], hq.o.position.y + D.hqTop, hq.it.at[1]];
  // the offices' pins over their buildings' roofs
  for (const k of ['boston', 'baltimore']) { const a = g.userData.anchors[k]; a[1] = surf(a[0], a[2]) + (D.tops?.[k] ?? 0); }
  S.grounded = true;
}

;return { build: typeof build === 'function' ? build : null, update: typeof update === 'function' ? update : null };
})();
if (!__components["region"].build) throw new Error("3D component \"region\" defines no function build(p, x).");
__components["fleet"] = (function () {
// Varden Freight v2's fleet studio, tier 3 (showcases/logistics/PLAN-v2.md, phase 3; the creator's concepts-v2/3-fleet.png):
// a white precision-grid turntable far off the map (reached by a dissolve), lit from the camera's side, and on it the
// three rigs built in Blender (showcases/logistics/v2/blender/fleet.py): the reefer cut away, a container on its
// chassis, a car hauler. The cargo chips choose (kind): "All" lines the three up, a class brings its rig to the middle as
// the others slide off. A hovered callout lights its part (hl). In metres. D is written by showcases/logistics/v2/stage.ts.
// Anchors: each rig's callout points (reefer-gps, box-seal, car-deck, …), where that rig stands now.
const D = /*D*/{"at":[0,0,30000],"model":"models/fleet.glb","info":{"rigs":["reefer","box","car"],"units":"metres"}}/*/D*/;
const ASSETS = __MEDIA + '';
// each rig's chip (1 containers, 2 chilled, 3 vehicles) and its place in the line-up (x, z, along the rig and across)
const RIG = { box: { k: 1, at: [-2.5, 8.5] }, reefer: { k: 2, at: [0, 0] }, car: { k: 3, at: [2.5, -8.5] } };

function build(p, x) {
  const g = new THREE.Group(), w = new THREE.Group(), anchors = {};
  g.userData.anchors = anchors; g.add(w);
  if (!D.at) return g;
  w.position.set(D.at[0], D.at[1], D.at[2]);
  // the floor: a fine grid every metre, a heavier one every five, faint contours, its rim far beyond the picture
  w.add(plate(170, { cell: 1, contourScale: 22, fade: .45, base: '#E9EDF1', line: '#D3DAE1', contour: '#CBD3DB' }));
  const catcher = new THREE.Mesh(new THREE.PlaneGeometry(90, 90).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: .2 }));
  catcher.position.y = .01; catcher.receiveShadow = true; w.add(catcher);
  // the sun from the camera's side, high: the rigs' near sides lit, their shadows thrown behind them
  lightZone('fleet', D.at[0], D.at[2], 600, 205, 52);
  const S = g.userData.state = { rigs: {}, w, blobs: {} };
  const blobTex = __once('rig-blob', () => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 256;
    const x2 = c.getContext('2d'), gr = x2.createRadialGradient(32, 128, 4, 32, 128, 128);
    gr.addColorStop(0, 'rgba(11,18,32,.34)'); gr.addColorStop(.55, 'rgba(11,18,32,.16)'); gr.addColorStop(1, 'rgba(11,18,32,0)');
    x2.setTransform(1, 0, 0, 1, 0, 0); x2.fillStyle = gr; x2.scale(.25, 1); x2.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(c);
  });
  for (const key of Object.keys(RIG)) {
    const b = new THREE.Mesh(new THREE.PlaneGeometry(26, 5.2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, toneMapped: false }));
    b.position.set(1.5, .02, 0); b.renderOrder = 1; S.blobs[key] = b;
  }
  const after = Promise.race([globalThis.__vfReady || Promise.resolve(), new Promise(r => setTimeout(r, 6000))]);
  MODELS.track(after.then(() => new Promise(done => { const model = MODELS.load(ASSETS + D.model, m => {
    studio(m);
    for (const key of Object.keys(RIG)) {
      const r = m.getObjectByName('rig_' + key);
      if (!r) continue;
      S.rigs[key] = r; r.add(S.blobs[key]);
      // the parts its callouts light, their materials' own glow kept to put back
      r.userData.hl = {};
      r.traverse(o => { const mm = /_hl(\d)/.exec(o.name || ''); if (mm && o.isMesh) (r.userData.hl[mm[1]] ??= []).push(o); if (mm && !o.isMesh) o.traverse(c => { if (c.isMesh) (r.userData.hl[mm[1]] ??= []).push(c); }); });
    }
    done();
  }); w.add(model); })));
  return g;
}

function update(g, p, ch, x) {
  const S = g.userData.state;
  if (!S || !S.rigs.reefer) return;
  const k = Math.max(0, Math.min(3, (ch.kind ?? 0) * 3)), all = Math.max(0, 1 - k), hl = Math.round(ch.hl ?? 0), pulse = .82 + .18 * Math.sin((ch.clock ?? 0) * 140 * 2.4);
  const anchors = g.userData.anchors;
  for (const [key, info] of Object.entries(RIG)) {
    const r = S.rigs[key];
    if (!r) continue;
    // the line-up (All), the middle (its own chip), or slid off along its length (another chip)
    const mine = Math.max(0, 1 - Math.abs(k - info.k)), away = Math.max(0, 1 - all - mine), side = info.k === 1 ? -1 : 1;
    const s = all * .74 + mine + away;
    r.position.set(all * info.at[0] + away * (info.at[0] + side * 46), 0, all * info.at[1] + away * info.at[1]);
    r.scale.setScalar(s);
    r.visible = all + mine > .015;
    // its callout points where it stands now (this part's frame)
    r.children.forEach(o => { if (!o.isMesh && !o.children.length && o.name) anchors[o.name] = [D.at[0] + r.position.x + o.position.x * s, D.at[1] + o.position.y * s, D.at[2] + r.position.z + o.position.z * s]; });
    // the hovered callout's part glows amber; the outlined zone breathes
    for (const [n, list] of Object.entries(r.userData.hl ?? {})) for (const o of list) {
      const on = mine > .5 && Number(n) === hl;
      if (o.material.emissive) { o.material.emissive.set(on ? '#F59E0B' : '#000000'); o.material.emissiveIntensity = on ? .55 : 0; }
      if (on) o.layers.enable(GLOW); else o.layers.disable(GLOW);
    }
    r.traverse(o => { if (!o.userData.zone) return; o.userData.glowBase ??= o.material.color.clone(); o.material.color.copy(o.userData.glowBase).multiplyScalar(pulse); });
  }
}

;return { build: typeof build === 'function' ? build : null, update: typeof update === 'function' ? update : null };
})();
if (!__components["fleet"].build) throw new Error("3D component \"fleet\" defines no function build(p, x).");
const __drawOver = null;
return { components: __components, setup: typeof setup === 'function' ? setup : null, render: typeof render === 'function' ? render : null, overlay: __overlay, drawOver: __drawOver ? (c, s) => __drawOver(c, s, 0, __x) : null };
}
