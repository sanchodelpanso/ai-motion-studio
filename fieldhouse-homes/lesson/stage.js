const __MEDIA = new URL('./media/', import.meta.url).href;
// fieldhouse-homes: the stage's look and parts as one module (src/lesson/build.ts)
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
/* RECIPE — Drafting (3D)
   An architect's drafting sheet made solid (Fieldhouse Homes, showcases/homes/PLAN.md; targets refs/sheet-a-iso-grid and
   refs/sheet-b-one-drawing): clean cream drafting paper (#EFECE6) with a faint metre grid, models in muted matte
   materials (birch ply, sand, sage, concrete grey, charcoal ribbed cladding, glass), every edge drawn with a thin dark
   ink line (the ink pass), soft short shadows, white scale figures, trees drawn as ink outlines on paper white, contour
   lines on the ground with crisp pads cut into them. One accent, terracotta (P.terra): labels, leaders, dimension lines,
   what is active. Warm light in windows (P.lamp) is light in the world, not an accent. Seen axonometric from the front
   right (orbit yaw 45, pitch 30, ortho), turned only in quarter turns.
   Units: 1 unit = 1 cm; y is up, the paper is y = 0.
   Helpers (as porcelain-iso, plus):
     box(w, h, d, col) a sharp block standing on y 0, centred on x and z
     dotted(points [[x, y, z]…], o) dotted segments (pairs of points), o.col, o.w (px), o.dash, o.gap (cm)
     figure(o) a white scale figure 175 cm tall (o.h, o.pose 'stand' | 'walk', o.turn)
     inkTree(o) a paper-white tree in ink outline, facing the camera (o.h, o.seed, o.kind 'round' | 'pine' | 'bare')
     canopyTree(o) a matte low-poly tree (o.h, o.col, o.seed)
     contours(w, d, o) contour lines printed on the paper (o.seed, o.step, o.hills [[x, z, r, h]…], o.holes [[x, z, w, d]…])
     stipple(w, d, o) a gravel print (o.col, o.dots per m², o.seed) · mat/glassMat/glowMat as porcelain-iso */
const P = {
  // the paper and the ink (sampled from refs/sheet-a and sheet-b, 2026-11-28)
  paper: '#f4f1e8', grid: '#e6e1d6', shadow: '#6f6350', line: '#3a3530', ink: '#2f2b27', inkSoft: '#6b645a', inkFaint: '#a59e92', pencil: '#b7b0a4',
  // materials, muted and matte
  birch: '#e6d4b6', birchDeep: '#d3bd98', sand: '#ded4c1', sage: '#aeb7a0', sageDeep: '#98a38b', concrete: '#d2cfc8', concreteDeep: '#b8b4ac',
  charcoal: '#5d5a56', charcoalDeep: '#4c4946', white: '#f7f5f0', insulation: '#d8c58f', membrane: '#e9e6de', earth: '#cdbb9f', gravel: '#dcd6ca',
  glass: '#dfe6e6', foliage: '#a9b08e', foliageDeep: '#8f9878', trunk: '#8a7a66',
  // the one accent, and the light in windows
  terra: '#9b4a33', terraSoft: '#d6a08e', lamp: '#f3b562',
  // porcelain-iso's names, kept so its helpers draw in this palette
  clay: '#e8e3d8', clayDeep: '#d9d1c0', clayDark: '#b7ad9b', engrave: '#a69e8e', engraveDeep: '#8c8476',
  teal: '#8e9a80', tealDeep: '#6f7c63', tealSoft: '#c3cab6', tealGlow: '#c3cab6', coral: '#a5503a', coralDeep: '#8a3f2c', coralSoft: '#d9a796', coralGlow: '#c76a50',
  mustard: '#d8c58f', mustardDeep: '#b9a56d', note: '#e9dcae', screen: '#f6f3ea', screenDark: '#34393b', photoSky: '#c9d3d3',
};
// TUNE: as porcelain-iso's (light, shadow, ao, ink, paper), in cm
const TUNE = {
  exposure: 1.0, key: 1.7, keyColor: '#fffaf2', keyYaw: -34, keyPitch: 60, fill: .36, fillColor: '#f4f4fb', fillYaw: 95, fillPitch: 24,
  hemi: 1.0, sky: '#f8f7f3', ground: '#d6cfc0', env: .3,
  shadow: .3, shadowSoft: 12, ao: .42, aoRadius: 9,
  ink: 1, inkW: 1.05, inkN: .24, inkD: 4.5, lineW: 1.0,
  gridCell: 100, grid: 0, vignette: 0,
};
function rng(seed) { let a = seed | 0; return () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function ease(k) { const e = Math.max(0, Math.min(1, k)); return 1 - Math.pow(1 - e, 3); }
function eio(k) { const e = Math.max(0, Math.min(1, k)); return e < .5 ? 4 * e * e * e : 1 - Math.pow(-2 * e + 2, 3) / 2; }
function clamp01(k) { return Math.max(0, Math.min(1, k)); }
function noInk(o) { o.userData.noInk = true; return o; }
function named(o, name) { o.name = name; return o; }
function group(...kids) { const g = new THREE.Group(); kids.forEach(k => k && g.add(k)); return g; }
function at(o, x, y, z, ry) { o.position.set(x || 0, y || 0, z || 0); if (ry !== undefined) o.rotation.y = ry; return o; }
// fading changes the material, and mat() hands one material to every mesh of a colour: a fading mesh first takes its own copy
function __ownMat(mm) { if (mm.userData.faded) return mm; const c = mm.clone(); c.userData = { ...mm.userData, faded: true }; return c; }
function fadeTo(o, a) { o.traverse(m => { if (!m.isMesh && !m.isSprite) return; if (Array.isArray(m.material)) m.material = m.material.map(__ownMat); else m.material = __ownMat(m.material); for (const mm of Array.isArray(m.material) ? m.material : [m.material]) { if (mm.userData.base === undefined) { mm.userData.base = mm.opacity; mm.userData.clear = mm.transparent; } mm.transparent = a < 1 || mm.userData.clear; mm.opacity = mm.userData.base * a; } }); o.visible = a > .001; }
const __shared = new Map();
// (VSM draws what takes shadows into its map as well: a standing print, a line or a glow would throw a shadow. These
// wear a depth material that writes nothing.)
const __noShadow = (() => { const m = new THREE.MeshDepthMaterial(); m.colorWrite = false; m.depthWrite = false; return m; })();
function noShadow(o) { o.traverse(m => { if (m.isMesh) m.customDepthMaterial = __noShadow; }); return o; }
function shared(key, make) { if (!__shared.has(key)) __shared.set(key, make()); return __shared.get(key); }

// ---- materials: matte porcelain, each made once (o.own: a material of its own, to animate) ----
const __mats = new Map();
function mat(col, o) {
  o = o || {};
  const make = () => new THREE.MeshStandardMaterial({ color: col, roughness: o.rough ?? .9, metalness: o.metal ?? 0, envMapIntensity: o.env ?? .3,
    ...(o.emissive && { emissive: o.emissive, emissiveIntensity: o.ei ?? 1 }), ...(o.transparent && { transparent: true, opacity: o.opacity ?? 1, depthWrite: o.depthWrite ?? true }), ...(o.side && { side: o.side }) });
  if (o.own) return make();
  const key = col + JSON.stringify(o);
  if (!__mats.has(key)) __mats.set(key, make());
  return __mats.get(key);
}
// frosted glass: milky, see-through, what is inside blurred (o.clear: less frost)
function glassMat(tint, o) {
  o = o || {};
  const make = () => new THREE.MeshPhysicalMaterial({ color: tint || P.glass, roughness: o.rough ?? .42, metalness: 0, transmission: o.trans ?? .9, thickness: o.thick ?? 24, ior: 1.32, envMapIntensity: .55, attenuationColor: new THREE.Color(o.att || '#e9efe9'), attenuationDistance: o.attD ?? 260, specularIntensity: .45, side: THREE.FrontSide });
  if (o.own) return make();
  const key = 'glass' + (tint || '') + JSON.stringify(o);
  if (!__mats.has(key)) __mats.set(key, make());
  return __mats.get(key);
}
// lit from inside (a shield that warns, a screen that glows)
function glowMat(col, k, o) { return mat(col, { ...(o || {}), emissive: col, ei: k ?? .8, own: true }); }
function inkMat(col) { return mat(col || P.line, { rough: 1, env: 0 }); }
const __m = (col) => (col && col.isMaterial) ? col : mat(col || P.clay);

// ---- outlines: closed paths with their corners rounded ----
// a closed outline [[x, y]…] with each corner rounded by r (n steps an arc); r may be a list, one per corner
function rounded(pts, r, n) {
  n = n ?? 8; const L = pts.length, out = []; out.corners = [];
  for (let i = 0; i < L; i++) {
    const a = pts[(i - 1 + L) % L], b = pts[i], c = pts[(i + 1) % L], rr = Array.isArray(r) ? r[i] : r;
    const ux = a[0] - b[0], uy = a[1] - b[1], vx = c[0] - b[0], vy = c[1] - b[1], la = Math.hypot(ux, uy) || 1e-9, lc = Math.hypot(vx, vy) || 1e-9;
    const u1 = [ux / la, uy / la], u2 = [vx / lc, vy / lc], cos = Math.max(-1, Math.min(1, u1[0] * u2[0] + u1[1] * u2[1])), th = Math.acos(cos);
    // a corner (an edge is drawn up it) only where the outline really turns, not along a curve's many points
    if (!(rr > 0)) { if (th < Math.PI * .8) out.corners.push(out.length); out.push([b[0], b[1]]); continue; }
    if (th < 1e-3 || th > Math.PI - 1e-3) { out.push([b[0], b[1]]); continue; }
    if (th < Math.PI * .8) out.corners.push(out.length + Math.round(n / 2));
    let t = rr / Math.tan(th / 2); const tmax = Math.min(la, lc) * .5; if (t > tmax) t = tmax;
    const r2 = t * Math.tan(th / 2), bx = u1[0] + u2[0], by = u1[1] + u2[1], bl = Math.hypot(bx, by), dc = r2 / Math.sin(th / 2);
    const cx = b[0] + bx / bl * dc, cy = b[1] + by / bl * dc, p1 = [b[0] + u1[0] * t, b[1] + u1[1] * t], p2 = [b[0] + u2[0] * t, b[1] + u2[1] * t];
    let a1 = Math.atan2(p1[1] - cy, p1[0] - cx), a2 = Math.atan2(p2[1] - cy, p2[0] - cx), da = a2 - a1;
    while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
    for (let k = 0; k <= n; k++) { const ang = a1 + da * k / n; out.push([cx + Math.cos(ang) * r2, cy + Math.sin(ang) * r2]); }
  }
  return out;
}
function rrectPts(w, d, r, n) { const x = w / 2, z = d / 2; return rounded([[-x, -z], [x, -z], [x, z], [-x, z]], Math.min(r, x, z), n ?? 10); }
function circlePts(r, n) { n = n ?? 72; return Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r]; }); }
function ngonPts(r, n, rot) { return Array.from({ length: n }, (_, i) => { const a = (rot ?? 0) + i / n * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r]; }); }

// the side of a block h tall, from its foot up: its foot rounded by bb, its top edge by b ([offset in from the outline, y, nx, ny])
function __profile(h, b, bb, n) {
  n = n ?? 6; b = Math.max(0, Math.min(b, h / 2)); bb = Math.max(0, Math.min(bb, h / 2));
  const pts = [];
  if (bb > 0) for (let k = 0; k <= n; k++) { const a = -Math.PI / 2 + Math.PI / 2 * k / n; pts.push([-bb + bb * Math.cos(a), bb + bb * Math.sin(a), Math.cos(a), Math.sin(a)]); }
  else pts.push([0, 0, 0, -1], [0, 0, 1, 0]);
  if (b > 0) for (let k = 0; k <= n; k++) { const a = Math.PI / 2 * k / n; pts.push([-b + b * Math.cos(a), h - b + b * Math.sin(a), Math.cos(a), Math.sin(a)]); }
  else pts.push([0, h, 1, 0], [0, h, 0, 1]);
  return pts;
}
// a closed outline [[x, z]…] (seen from above) swept up by a profile: smooth walls, flat top and foot. The geometry.
let g0lines = null;
function sweepGeo(path, prof, o) {
  o = o || {};
  let pts = path.map(p => [p[0], p[1]]), corners = new Set(path.corners ?? []);
  let area = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; area += a[0] * b[1] - b[0] * a[1]; }
  if (area > 0) { pts.reverse(); corners = new Set([...corners].map(i => pts.length - 1 - i)); }   // so (dz, -dx) points out
  const L = pts.length, en = [];
  for (let i = 0; i < L; i++) { const a = pts[i], b = pts[(i + 1) % L], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; en.push([-dz / l, dx / l]); }
  const nv = [], ov = [];
  for (let i = 0; i < L; i++) {
    const p = en[(i - 1 + L) % L], q = en[i]; let nx = p[0] + q[0], nz = p[1] + q[1]; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
    const m = Math.min(2.2, 1 / Math.max(.2, nx * q[0] + nz * q[1])); nv.push([nx, nz]); ov.push([nx * m, nz * m]);
  }
  const pos = [], nor = [], idx = [], J = prof.length;
  for (let i = 0; i < L; i++) for (let j = 0; j < J; j++) {
    const [off, y, px, py] = prof[j]; pos.push(pts[i][0] + ov[i][0] * off, y, pts[i][1] + ov[i][1] * off);
    const nx = nv[i][0] * px, nz = nv[i][1] * px, l = Math.hypot(nx, py, nz) || 1; nor.push(nx / l, py / l, nz / l);
  }
  // the outline runs clockwise (area ≤ 0), so (a, b, c) faces out along the profile's way: out on an outer wall going
  // up, in on an inner wall coming down (2026-11-27: a check on the first quad alone flipped every wall of the arch,
  // whose first quad sits in a fillet folded by its inset)
  for (let i = 0; i < L; i++) { const i2 = (i + 1) % L; for (let j = 0; j < J - 1; j++) { const a = i * J + j, b = i2 * J + j, c = i2 * J + j + 1, d = i * J + j + 1; idx.push(a, b, c, a, c, d); } }
  const cap = (j, up) => {
    const [off, y] = prof[j], base = pos.length / 3, ring = pts.map((p, i) => new THREE.Vector2(p[0] + ov[i][0] * off, p[1] + ov[i][1] * off));
    if (Math.abs(off) * 2 >= Math.min(...[0, 1].map(k => Math.max(...pts.map(p => p[k])) - Math.min(...pts.map(p => p[k]))))) return;
    ring.forEach(v => { pos.push(v.x, y, v.y); nor.push(0, up ? 1 : -1, 0); });
    const tris = THREE.ShapeUtils.triangulateShape(ring, []);
    // (x, z) clockwise seen from above: a triangle (a, b, c) faces up when its z-x cross is positive
    for (const [a, b, c] of tris) {
      const A = ring[a], B = ring[b], C = ring[c], cr = (B.x - A.x) * (C.y - A.y) - (B.y - A.y) * (C.x - A.x);
      if ((cr < 0) === up) idx.push(base + a, base + b, base + c); else idx.push(base + a, base + c, base + b);
    }
  };
  if (o.top !== false && Math.abs(prof[J - 1][3] - 1) < 1e-6) cap(J - 1, true);
  if (o.foot !== false && Math.abs(prof[0][3] + 1) < 1e-6) cap(0, false);
  // the edges an illustrator draws: round the top at the middle of its rounded edge, and up each corner of the outline
  // between the middles of its foot and top edges (o.edges false: none; 'top': the top only)
  if (o.edges !== false) {
    // the middle of the top's rounded edge (its normal half up, half out), and of the foot's (or the foot itself)
    const segs = [], hh = (prof[0][1] + prof[J - 1][1]) / 2, mid = (top) => { let best = -1, bd = 9; for (let j = 0; j < J; j++) { if ((prof[j][1] >= hh) !== top) continue; const d = Math.abs(Math.abs(prof[j][2]) - Math.abs(prof[j][3])); if (d < bd) { bd = d; best = j; } } return best < 0 ? (top ? J - 1 : 0) : best; };
    const jt = mid(true), jf = mid(false);
    const P3 = (i, j, lift) => [pts[i][0] + ov[i][0] * prof[j][0] + nv[i][0] * prof[j][2] * lift, prof[j][1] + prof[j][3] * lift, pts[i][1] + ov[i][1] * prof[j][0] + nv[i][1] * prof[j][2] * lift];
    const lift = o.lift ?? .35;
    for (const j of [jt, ...(o.rings ?? [])]) for (let i = 0; i < L; i++) { const a = P3(i, j, lift), b = P3((i + 1) % L, j, lift); segs.push(...a, ...b); }
    if (o.edges !== 'top') for (const i of corners) { const a = P3(i, jf, lift), b = P3(i, jt, lift); if (Math.abs(b[1] - a[1]) > 1) segs.push(...a, ...b); }
    g0lines = segs;
  }
  const g = new THREE.BufferGeometry(); g.userData.lines = g0lines; g0lines = null;
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0), 2)); g.setIndex(idx);
  return g;
}
function edgeLines(arr, o) {
  const g = new LINES.LineSegmentsGeometry(); g.setPositions(arr);
  const m = new LINES.LineMaterial({ color: (o && o.col) || P.line, linewidth: (o && o.w) || TUNE.lineW, worldUnits: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 });
  m.userData.px = (o && o.w) || TUNE.lineW;
  const l = new LINES.LineSegments2(g, m); l.isLine2 = true; l.userData.noInk = true; l.castShadow = false; l.receiveShadow = false; l.name = 'edges'; l.customDepthMaterial = __noShadow; return l;
}
function __mesh(g, col) {
  const m = new THREE.Mesh(g, __m(col)); m.castShadow = true; m.receiveShadow = true;
  if (g.userData.lines && g.userData.lines.length) m.add(edgeLines(g.userData.lines));
  return m;
}
// a rounded block: o.r its corners seen from above (default 16% of its smaller side), o.b its top edge, o.bb its foot
function slab(w, h, d, col, o) {
  o = o || {}; const r = o.r ?? Math.min(w, d) * .16, b = o.b ?? Math.min(h, w, d) * .1, bb = o.bb ?? b * .6;
  const key = `slab${w}|${h}|${d}|${r}|${b}|${bb}|${o.n ?? ''}|${o.edges ?? ''}`, make = () => sweepGeo(rrectPts(w, d, r, o.n), __profile(h, b, bb, o.pn), { edges: o.edges });
  return __mesh(o.fresh ? make() : shared(key, make), col);
}
// a rounded cylinder r, h tall (o.b its top edge, o.bb its foot)
function disc(r, h, col, o) {
  o = o || {}; const b = o.b ?? Math.min(h / 2, r * .12), bb = o.bb ?? b * .6, key = `disc${r}|${h}|${b}|${bb}|${o.seg ?? ''}|${o.edges ?? ''}`;
  return __mesh(shared(key, () => sweepGeo(circlePts(r, o.seg), __profile(h, b, bb, o.pn), { edges: o.edges })), col);
}
// any outline [[x, z]…] (o.r rounds its corners) up h with rounded edges
function prism(pts, h, col, o) {
  o = o || {}; const b = o.b ?? Math.min(h / 2, 3), bb = o.bb ?? b * .6;
  return __mesh(sweepGeo(o.r ? rounded(pts, o.r, o.n ?? 8) : pts, __profile(h, b, bb, o.pn), o), col);
}
// an outline [[x, y]…] in the front plane (y up), t deep along z, standing on y = 0 at its lowest point, centred in z
function plate(pts, t, col, o) {
  o = o || {}; const b = o.b ?? Math.min(t / 2, 2.4), bb = o.bb ?? b;
  const src = o.r ? rounded(pts, o.r, o.n ?? 8) : pts, flip = src.map(([x, y]) => [x, -y]); flip.corners = src.corners;
  const g = sweepGeo(flip, __profile(t, b, bb, o.pn), o);
  const M = new THREE.Matrix4().makeTranslation(0, 0, -t / 2).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2));
  g.applyMatrix4(M);
  if (g.userData.lines) { const v = new THREE.Vector3(), a = g.userData.lines; for (let i = 0; i < a.length; i += 3) { v.set(a[i], a[i + 1], a[i + 2]).applyMatrix4(M); a[i] = v.x; a[i + 1] = v.y; a[i + 2] = v.z; } }
  return __mesh(g, col);
}
// turned: a profile [[r, y]…] from the axis out and up, round the y axis
function lathe(profile, col, o) {
  o = o || {}; const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(Math.max(0, r), y)), o.seg ?? 72);
  return __mesh(g, col);
}
// a pipe along points [[x, y, z]…], r thick (a handle, a wire, a pin)
function tube(points, r, col, o) {
  o = o || {}; const c = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)), !!o.closed, 'centripetal');
  return __mesh(new THREE.TubeGeometry(c, o.seg ?? Math.max(16, points.length * 12), r, o.rs ?? 12, !!o.closed), col);
}
function ball(r, col, o) { return __mesh(shared(`ball${r}|${(o && o.seg) || 32}`, () => new THREE.SphereGeometry(r, (o && o.seg) || 32, Math.round(((o && o.seg) || 32) * .75))), col); }
// a straight rod from a to b (a pin's stick, a post)
function rod(a, b, r, col) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), len = A.distanceTo(B);
  const m = __mesh(shared(`rod${r}|${len.toFixed(2)}`, () => new THREE.CylinderGeometry(r, r, Math.max(.01, len), 14)), col);
  m.position.copy(A).add(B).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); return m;
}

// ---- prints: canvas surfaces lying on things, in mm ----
function decal(w, d, draw, o) {
  o = o || {};
  const k = Math.min(o.ppu ?? 10, 4096 / Math.max(w, d)), cv = document.createElement('canvas');
  cv.width = Math.max(2, Math.round(w * k)); cv.height = Math.max(2, Math.round(d * k));
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2);
  const props = { map: tex, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, depthWrite: false };
  const m = new THREE.Mesh(g, o.lit === false ? new THREE.MeshBasicMaterial({ ...props, toneMapped: false }) : new THREE.MeshStandardMaterial({ ...props, roughness: o.rough ?? .9, metalness: 0, envMapIntensity: .3 }));
  m.position.y = (o.y ?? 0) + .03; m.userData.flat = true; m.userData.noInk = true; m.receiveShadow = true; m.castShadow = false; m.renderOrder = o.order ?? 1; m.customDepthMaterial = __noShadow;
  m.userData.print = { cv, k, w, d, draw, want: null };
  redecal(m, o.state ?? null);
  return m;
}
function decalFront(w, h, draw, o) { const m = decal(w, h, draw, o); m.geometry = m.geometry.clone(); m.geometry.rotateX(Math.PI / 2); m.position.set(0, h / 2 + (o?.y ?? 0), (o?.z ?? 0) + .03); return m; }
function redecal(m, state) {
  const p = m && m.userData.print; if (!p) return;
  const want = JSON.stringify(state ?? null); if (p.want === want) return;
  const c = p.cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, p.cv.width, p.cv.height); c.scale(p.k, p.k);
  c.lineCap = 'round'; c.lineJoin = 'round'; p.draw(c, p.w, p.d, state); p.want = want; m.material.map.needsUpdate = true;
}
// the look's type on a canvas: o.face code (JetBrains Mono, names and values) | strong (Mona Sans bold, titles) | label
function write(c, s, x, y, px, o) {
  o = o || {};
  if (typeof DS !== 'undefined' && DS.text) return DS.text(c, s, x, y, px, { font: o.font ?? 'mona', face: o.face ?? 'code', align: o.align, base: o.base ?? 'middle', col: o.col ?? P.ink, track: o.track, caps: o.caps });
  c.save(); c.fillStyle = o.col ?? P.ink; c.font = `${o.face === 'strong' ? 700 : 500} ${px * 1.4}px "JetBrains Mono", monospace`; c.textAlign = o.align ?? 'left'; c.textBaseline = 'middle'; c.fillText(o.caps ? String(s).toUpperCase() : String(s), x, y); const w = c.measureText(String(s)).width; c.restore(); return w;
}
// the same words drawn as outlines only (an engraved number on glass: the 429 shield), o.lw the line in mm
function writeOutline(c, s, x, y, px, o) {
  o = o || {}; const f = c.fill, t0 = c.getTransform(), base = Math.hypot(t0.a, t0.b), lw = o.lw ?? px * .07;
  c.save(); c.strokeStyle = o.col ?? P.ink; c.lineJoin = 'round';
  c.fill = function (path) { const t = c.getTransform(); c.lineWidth = lw * base / (Math.hypot(t.a, t.b) || 1); if (path) c.stroke(path); else c.stroke(); };
  try { return write(c, s, x, y, px, o); } finally { c.fill = f; c.restore(); }
}
function textW(s, px, o) { o = o || {}; return typeof DS !== 'undefined' && DS.textWidth ? DS.textWidth(s, px, { font: o.font ?? 'mona', face: o.face ?? 'code', caps: o.caps, track: o.track }) : String(s).length * px * .78; }
// raised words lying on y = 0, reading along +x, capitals px tall, depth high (o.align left | center | right)
function emboss(s, px, depth, col, o) {
  o = o || {};
  if (typeof DS === 'undefined' || !DS.shapes) return new THREE.Group();
  const shapes = DS.shapes(s, px, { font: o.font ?? 'mona', face: o.face ?? 'code', align: o.align ?? 'center', caps: o.caps, track: o.track });
  const bev = Math.min(depth * .4, px * .06);
  const g = new THREE.ExtrudeGeometry(shapes, { depth: Math.max(.05, depth - bev), bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev * .6, bevelSegments: 2, curveSegments: 6 });
  g.rotateX(-Math.PI / 2); g.translate(0, 0, px / 2);   // lying flat, the capitals' middle on z 0
  const m = __mesh(g, col || P.clay); m.castShadow = false; if (!o.ink) m.userData.noInk = true; return m;
}

// ---- icons: line drawings on a 24-unit grid, for prints and tiles ----
const ICONS = {};
const __ic = (name, fn) => { ICONS[name] = fn; };
__ic('gear', (c) => { const n = 8; c.beginPath(); for (let i = 0; i < n * 2; i++) { const a0 = i / (n * 2) * Math.PI * 2 - Math.PI / (n * 2), a1 = (i + 1) / (n * 2) * Math.PI * 2 - Math.PI / (n * 2), r = i % 2 ? 7.2 : 9.6; c.arc(12, 12, r, a0, a1); } c.closePath(); c.fill(); c.stroke(); c.save(); c.fillStyle = c.__hole; c.beginPath(); c.arc(12, 12, 3, 0, 7); c.fill(); c.stroke(); c.restore(); });
__ic('lock', (c) => { c.beginPath(); c.moveTo(7.5, 11); c.lineTo(7.5, 7.5); c.arc(12, 7.5, 4.5, Math.PI, 0); c.lineTo(16.5, 11); c.lineWidth *= 1.5; c.stroke(); c.lineWidth /= 1.5; c.beginPath(); c.roundRect(4.5, 10.5, 15, 11, 2.2); c.fill(); c.stroke(); c.save(); c.fillStyle = c.__hole; c.beginPath(); c.arc(12, 15, 1.7, 0, 7); c.fill(); c.fillRect(11.3, 15, 1.4, 3.6); c.restore(); });
__ic('key', (c) => { c.beginPath(); c.arc(7, 12, 4.2, 0, 7); c.stroke(); c.beginPath(); c.arc(7, 12, 1.4, 0, 7); c.stroke(); c.beginPath(); c.moveTo(11.2, 12); c.lineTo(21, 12); c.moveTo(17, 12); c.lineTo(17, 15.5); c.moveTo(20, 12); c.lineTo(20, 14.5); c.stroke(); });
__ic('chip', (c) => { c.beginPath(); c.roundRect(6, 6, 12, 12, 1.6); c.fill(); c.stroke(); c.beginPath(); c.roundRect(9, 9, 6, 6, 1); c.stroke(); c.beginPath(); for (const p of [8.5, 12, 15.5]) { c.moveTo(p, 6); c.lineTo(p, 3); c.moveTo(p, 18); c.lineTo(p, 21); c.moveTo(6, p); c.lineTo(3, p); c.moveTo(18, p); c.lineTo(21, p); } c.stroke(); });
__ic('cloud', (c) => { c.beginPath(); c.moveTo(7, 18); c.bezierCurveTo(3, 18, 2.5, 12.5, 6.5, 12); c.bezierCurveTo(6.5, 7, 13, 5.5, 15, 9.5); c.bezierCurveTo(19, 8.5, 22, 12.5, 19.5, 15.5); c.bezierCurveTo(21, 18, 18, 18.2, 17, 18); c.closePath(); c.fill(); c.stroke(); });
__ic('db', (c) => { c.beginPath(); c.ellipse(12, 6.5, 7, 2.6, 0, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.moveTo(5, 6.5); c.lineTo(5, 17.5); c.ellipse(12, 17.5, 7, 2.6, 0, Math.PI, 0, true); c.lineTo(19, 6.5); c.stroke(); c.beginPath(); c.ellipse(12, 12, 7, 2.6, 0, 0, Math.PI); c.stroke(); });
__ic('crate', (c) => { c.beginPath(); c.roundRect(3.5, 6.5, 17, 11, 1); c.fill(); c.stroke(); c.beginPath(); for (let x = 6.5; x < 19; x += 2.6) { c.moveTo(x, 8.5); c.lineTo(x, 15.5); } c.stroke(); });
__ic('shield', (c) => { c.beginPath(); c.moveTo(12, 3); c.lineTo(19.5, 6); c.lineTo(19.5, 11.5); c.bezierCurveTo(19.5, 16.5, 16, 19.5, 12, 21); c.bezierCurveTo(8, 19.5, 4.5, 16.5, 4.5, 11.5); c.lineTo(4.5, 6); c.closePath(); c.fill(); c.stroke(); });
__ic('bolt', (c) => { c.beginPath(); c.moveTo(13.5, 2.5); c.lineTo(5.5, 13.5); c.lineTo(11.5, 13.5); c.lineTo(10, 21.5); c.lineTo(18.5, 10); c.lineTo(12.5, 10); c.closePath(); c.fill(); c.stroke(); });
__ic('nodes', (c) => { const P3 = [[6, 7], [18, 6], [12, 17], [19, 17]]; c.beginPath(); c.moveTo(6, 7); c.lineTo(18, 6); c.moveTo(6, 7); c.lineTo(12, 17); c.moveTo(18, 6); c.lineTo(12, 17); c.moveTo(12, 17); c.lineTo(19, 17); c.stroke(); for (const [x, y] of P3) { c.beginPath(); c.arc(x, y, 2.3, 0, 7); c.fill(); c.stroke(); } });
__ic('branch', (c) => { c.beginPath(); c.moveTo(7, 4); c.lineTo(7, 20); c.moveTo(7, 15); c.bezierCurveTo(7, 11, 17, 12, 17, 8); c.stroke(); for (const [x, y] of [[7, 4.5], [7, 19.5], [17, 7]]) { c.beginPath(); c.arc(x, y, 2.3, 0, 7); c.fill(); c.stroke(); } });
__ic('check', (c) => { c.beginPath(); c.moveTo(5.5, 12.5); c.lineTo(10, 17); c.lineTo(18.5, 7.5); c.lineWidth *= 2.2; c.stroke(); c.lineWidth /= 2.2; });
__ic('cross', (c) => { c.beginPath(); c.moveTo(6.5, 6.5); c.lineTo(17.5, 17.5); c.moveTo(17.5, 6.5); c.lineTo(6.5, 17.5); c.lineWidth *= 2.2; c.stroke(); c.lineWidth /= 2.2; });
__ic('bang', (c) => { c.beginPath(); c.moveTo(12, 4.5); c.lineTo(12, 14); c.lineWidth *= 2.4; c.stroke(); c.lineWidth /= 2.4; c.beginPath(); c.arc(12, 19, 1.9, 0, 7); c.fill(); });
__ic('image', (c) => { c.beginPath(); c.roundRect(3.5, 5, 17, 14, 1.6); c.fill(); c.stroke(); c.beginPath(); c.moveTo(4, 17.5); c.lineTo(10, 10.5); c.lineTo(14, 14.5); c.lineTo(16.5, 12); c.lineTo(20, 16); c.stroke(); c.beginPath(); c.arc(15.5, 8.8, 1.7, 0, 7); c.stroke(); });
__ic('chart', (c) => { c.beginPath(); c.moveTo(4, 4); c.lineTo(4, 20); c.lineTo(20.5, 20); c.stroke(); c.beginPath(); c.moveTo(6, 16); c.lineTo(10, 11); c.lineTo(13.5, 14); c.lineTo(19.5, 6.5); c.stroke(); });
__ic('globe', (c) => { c.beginPath(); c.arc(12, 12, 8.5, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.ellipse(12, 12, 3.8, 8.5, 0, 0, 7); c.moveTo(3.5, 12); c.lineTo(20.5, 12); c.moveTo(5, 7.5); c.lineTo(19, 7.5); c.moveTo(5, 16.5); c.lineTo(19, 16.5); c.stroke(); });
__ic('server', (c) => { for (const y of [4, 10, 16]) { c.beginPath(); c.roundRect(4, y, 16, 5, 1.2); c.fill(); c.stroke(); c.beginPath(); c.arc(7, y + 2.5, .9, 0, 7); c.stroke(); c.beginPath(); c.moveTo(11, y + 2.5); c.lineTo(17, y + 2.5); c.stroke(); } });
__ic('cube', (c) => { c.beginPath(); c.moveTo(12, 3.5); c.lineTo(19.5, 7.5); c.lineTo(19.5, 16.5); c.lineTo(12, 20.5); c.lineTo(4.5, 16.5); c.lineTo(4.5, 7.5); c.closePath(); c.fill(); c.stroke(); c.beginPath(); c.moveTo(4.5, 7.5); c.lineTo(12, 11.5); c.lineTo(19.5, 7.5); c.moveTo(12, 11.5); c.lineTo(12, 20.5); c.stroke(); });
__ic('search', (c) => { c.beginPath(); c.arc(10.5, 10.5, 6, 0, 7); c.stroke(); c.beginPath(); c.moveTo(15, 15); c.lineTo(20, 20); c.lineWidth *= 1.8; c.stroke(); c.lineWidth /= 1.8; });
__ic('wheel', (c) => { c.beginPath(); c.arc(12, 12, 6.4, 0, 7); c.stroke(); c.beginPath(); c.arc(12, 12, 2, 0, 7); c.fill(); c.stroke(); c.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; c.moveTo(12 + Math.cos(a) * 2, 12 + Math.sin(a) * 2); c.lineTo(12 + Math.cos(a) * 10, 12 + Math.sin(a) * 10); } c.stroke(); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; c.beginPath(); c.arc(12 + Math.cos(a) * 10, 12 + Math.sin(a) * 10, 1, 0, 7); c.fill(); } });
__ic('whale', (c) => { c.beginPath(); c.moveTo(3, 12); c.bezierCurveTo(3, 18, 9, 19.5, 13, 19.5); c.bezierCurveTo(18.5, 19.5, 21, 15, 21, 12); c.lineTo(17.5, 12); c.bezierCurveTo(18.5, 10.5, 20.5, 10, 21.5, 10.5); c.bezierCurveTo(20.5, 8.5, 18, 8.8, 17, 10.2); c.lineTo(3, 12); c.closePath(); c.fill(); c.stroke(); c.beginPath(); for (const [x, y] of [[5, 9], [8, 9], [11, 9], [8, 6], [11, 6], [14, 9]]) c.rect(x, y, 2.6, 2.4); c.stroke(); });
__ic('layers', (c) => { for (const y of [14, 10, 6]) { c.beginPath(); c.moveTo(12, y - 3.5); c.lineTo(20, y); c.lineTo(12, y + 3.5); c.lineTo(4, y); c.closePath(); c.fill(); c.stroke(); } });
__ic('clock', (c) => { c.beginPath(); c.arc(12, 12, 8.5, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.moveTo(12, 7); c.lineTo(12, 12); c.lineTo(15.5, 14); c.stroke(); });
__ic('code', (c) => { c.beginPath(); c.moveTo(8.5, 7); c.lineTo(3.5, 12); c.lineTo(8.5, 17); c.moveTo(15.5, 7); c.lineTo(20.5, 12); c.lineTo(15.5, 17); c.moveTo(13.5, 5.5); c.lineTo(10.5, 18.5); c.stroke(); });
__ic('user', (c) => { c.beginPath(); c.arc(12, 8.5, 3.8, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.moveTo(4.5, 20); c.bezierCurveTo(4.5, 14.5, 19.5, 14.5, 19.5, 20); c.closePath(); c.fill(); c.stroke(); });
__ic('mail', (c) => { c.beginPath(); c.roundRect(3.5, 6, 17, 12, 1.4); c.fill(); c.stroke(); c.beginPath(); c.moveTo(4, 7); c.lineTo(12, 13); c.lineTo(20, 7); c.stroke(); });
__ic('terminal', (c) => { c.beginPath(); c.roundRect(3, 4.5, 18, 15, 1.6); c.fill(); c.stroke(); c.beginPath(); c.moveTo(6.5, 9); c.lineTo(9.5, 12); c.lineTo(6.5, 15); c.moveTo(11.5, 15.5); c.lineTo(16.5, 15.5); c.stroke(); });
__ic('upload', (c) => { c.beginPath(); c.moveTo(12, 16); c.lineTo(12, 4.5); c.moveTo(7.5, 9); c.lineTo(12, 4.5); c.lineTo(16.5, 9); c.moveTo(4.5, 15); c.lineTo(4.5, 19.5); c.lineTo(19.5, 19.5); c.lineTo(19.5, 15); c.stroke(); });
__ic('gauge', (c) => { c.beginPath(); c.arc(12, 14, 8.5, Math.PI, 0); c.stroke(); c.beginPath(); c.moveTo(12, 14); c.lineTo(17, 8.5); c.lineWidth *= 1.5; c.stroke(); c.lineWidth /= 1.5; c.beginPath(); c.arc(12, 14, 1.5, 0, 7); c.fill(); });
__ic('queue', (c) => { for (let i = 0; i < 4; i++) { c.beginPath(); c.roundRect(3.5 + i * 4.3, 6, 3.4, 12, .8); c.fill(); c.stroke(); } });
__ic('phone', (c) => { c.beginPath(); c.roundRect(7, 3, 10, 18, 2.2); c.fill(); c.stroke(); c.beginPath(); c.moveTo(10.5, 5.6); c.lineTo(13.5, 5.6); c.stroke(); });
__ic('plug', (c) => { c.beginPath(); c.moveTo(9, 3.5); c.lineTo(9, 8); c.moveTo(15, 3.5); c.lineTo(15, 8); c.stroke(); c.beginPath(); c.roundRect(6, 8, 12, 6, 2); c.fill(); c.stroke(); c.beginPath(); c.moveTo(12, 14); c.lineTo(12, 20.5); c.stroke(); });
__ic('eye', (c) => { c.beginPath(); c.moveTo(2.5, 12); c.bezierCurveTo(7, 5, 17, 5, 21.5, 12); c.bezierCurveTo(17, 19, 7, 19, 2.5, 12); c.closePath(); c.fill(); c.stroke(); c.beginPath(); c.arc(12, 12, 3, 0, 7); c.stroke(); });
__ic('bell', (c) => { c.beginPath(); c.moveTo(5, 17); c.bezierCurveTo(7, 15, 6.5, 12, 6.5, 10); c.bezierCurveTo(6.5, 3.5, 17.5, 3.5, 17.5, 10); c.bezierCurveTo(17.5, 12, 17, 15, 19, 17); c.closePath(); c.fill(); c.stroke(); c.beginPath(); c.arc(12, 19, 1.8, 0, Math.PI); c.stroke(); });
// an icon drawn at (x, y) (its top-left), size mm across: o.col (its line), o.fill (its fill, or none), o.w (line, in 24ths)
function icon(c, name, x, y, size, o) {
  o = o || {}; const f = ICONS[name]; if (!f) return;
  c.save(); c.translate(x, y); c.scale(size / 24, size / 24);
  c.strokeStyle = o.col ?? P.line; c.fillStyle = o.fill ?? 'rgba(0,0,0,0)'; c.__hole = o.hole ?? (o.fill ? '#00000000' : 'rgba(0,0,0,0)');
  c.lineWidth = o.w ?? 1.6; c.lineCap = 'round'; c.lineJoin = 'round';
  f(c); c.restore();
}

// ---- glow: a soft halo of colour (normal blending: it tints the cream, as the sheets' glows do) ----
function __halo() {
  return shared('halo', () => { const cv = document.createElement('canvas'); cv.width = cv.height = 256; const x = cv.getContext('2d'), g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.55)'); g.addColorStop(.7, 'rgba(255,255,255,.14)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 256, 256); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; });
}
function glow(col, size, k) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: __halo(), color: col, transparent: true, opacity: k ?? .7, depthWrite: false, depthTest: true, toneMapped: false }));
  s.scale.set(size, size, 1); s.userData.noInk = true; s.userData.noAO = true; s.renderOrder = 5; s.material.userData.base = s.material.opacity; return s;
}
// a halo lying on the paper (a pool of light under a glowing thing)
function pool(col, size, k) {
  const m = new THREE.Mesh(shared('poolGeo', () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), new THREE.MeshBasicMaterial({ map: __halo(), color: col, transparent: true, opacity: k ?? .5, depthWrite: false, toneMapped: false }));
  m.scale.set(size, 1, size); m.position.y = .08; m.userData.noInk = true; m.userData.flat = true; m.userData.noOwn = true; m.renderOrder = 2; m.customDepthMaterial = __noShadow; return m;
}

// ---- the studio ----
const __S = { key: null, fill: null, hemi: null, floor: null, catcher: null, comp: null, size: [0, 0], nrt: null, ink: null, aoPass: null };
function __room() {
  const room = new THREE.Scene(), R = 100;
  room.add(new THREE.Mesh(new THREE.BoxGeometry(R * 2, R * 2, R * 2), new THREE.MeshBasicMaterial({ color: new THREE.Color('#efe9dc').multiplyScalar(.75), side: THREE.BackSide })));
  const panel = (yaw, pitch, w, h, k) => { const y = yaw * Math.PI / 180, p = pitch * Math.PI / 180, d = R * .8; const m = new THREE.Mesh(new THREE.PlaneGeometry(w * d, h * d), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .98, .95).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(Math.sin(y) * Math.cos(p) * d, Math.sin(p) * d, Math.cos(y) * Math.cos(p) * d); m.lookAt(0, 0, 0); room.add(m); };
  panel(TUNE.keyYaw, TUNE.keyPitch, 1.2, 1.2, 2.2); panel(0, 85, 1.6, 1.6, 1.1);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(R * 2, R * 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(P.paper).multiplyScalar(.8) })); fl.rotation.x = -Math.PI / 2; fl.position.y = -R * .2; room.add(fl);
  return room;
}
// the paper: unlit cream (its colour exact), ruled with the isometric grid in world mm, lines one pixel wide at any distance
function __paper() {
  const m = new THREE.MeshBasicMaterial({ color: P.paper, toneMapped: false });
  m.onBeforeCompile = (s) => {
    s.uniforms.gridCol = { value: new THREE.Color(P.grid) }; s.uniforms.cell = { value: TUNE.gridCell }; s.uniforms.gridK = { value: TUNE.grid };
    m.userData.u = s.uniforms;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\nvW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform vec3 gridCol; uniform float cell; uniform float gridK;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 gq = vW.xz / cell; vec2 fw = max(fwidth(gq), vec2(1e-5));
        vec2 gf = abs(fract(gq - 0.5) - 0.5) / fw;
        float gl = 1.0 - min(min(gf.x, gf.y), 1.0);
        float far = clamp(max(fw.x, fw.y) * 6.0 - 0.6, 0.0, 1.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, gridCol, gl * gridK * (1.0 - far));
        vec2 pg = floor(vW.xz * 0.9); float pn = fract(sin(dot(pg, vec2(12.9898, 78.233))) * 43758.5453); vec2 pg2 = floor(vW.xz * 0.11); float pn2 = fract(sin(dot(pg2, vec2(39.346, 11.135))) * 43758.5453);
        diffuseColor.rgb *= 1.0 - 0.022 * pn - 0.012 * pn2;`);
  };
  return m;
}
function setup(scene, renderer) {
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.VSMShadowMap;
  // no tone mapping: the paper prints exactly P.paper, and the light is set so porcelain never clips
  renderer.toneMapping = THREE.NoToneMapping; renderer.toneMappingExposure = TUNE.exposure;
  scene.background = new THREE.Color(P.paper);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(__room(), .03).texture; scene.environmentIntensity = TUNE.env;
  scene.add(__S.hemi = new THREE.HemisphereLight(TUNE.sky, TUNE.ground, TUNE.hemi));
  const key = __S.key = new THREE.DirectionalLight(TUNE.keyColor, TUNE.key); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.radius = TUNE.shadowSoft; key.shadow.blurSamples = 20; key.shadow.bias = -.0004; key.shadow.normalBias = .4;
  scene.add(key, key.target);
  scene.add(__S.fill = new THREE.DirectionalLight(TUNE.fillColor, TUNE.fill)); scene.add(__S.fill.target);
  const fl = __S.floor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), __paper());
  fl.scale.set(200000, 1, 200000); fl.position.y = -.2; fl.userData.noInk = true; fl.userData.flat = true; fl.userData.aoKeep = true; fl.name = 'paper'; fl.renderOrder = -10; scene.add(fl);
  const sc = __S.catcher = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: P.shadow, opacity: TUNE.shadow, depthWrite: false }));
  // (over the ground's prints, lawns and gravel and pads, and drawn after them: a shadow falls on those too)
  sc.scale.set(60000, 1, 60000); sc.position.y = 1.0; sc.receiveShadow = true; sc.userData.noInk = true; sc.userData.flat = true; sc.name = 'shadow-catcher'; sc.renderOrder = 2.6; scene.add(sc);
}
const __v = new THREE.Vector3(), __d = new THREE.Vector3();
function __fit(camera) {
  camera.getWorldDirection(__d);
  const t = __d.y < -.05 ? -camera.position.y / __d.y : 600, aim = __v.copy(camera.position).addScaledVector(__d, t);
  const half = camera.isOrthographicCamera ? Math.max(camera.right - camera.left, camera.top - camera.bottom) * .62 : Math.max(80, t * Math.tan(camera.fov * Math.PI / 360) * 1.9);
  const y = TUNE.keyYaw * Math.PI / 180, p = TUNE.keyPitch * Math.PI / 180, R = half * 4;
  const k = __S.key, s = k.shadow.camera;
  k.position.set(aim.x + Math.sin(y) * Math.cos(p) * R, aim.y + Math.sin(p) * R, aim.z + Math.cos(y) * Math.cos(p) * R); k.target.position.copy(aim);
  s.left = -half; s.right = half; s.top = half; s.bottom = -half; s.near = R * .1; s.far = R * 2.2; s.updateProjectionMatrix();
  k.shadow.radius = TUNE.shadowSoft * Math.max(.6, Math.min(2.2, 900 / half)); k.intensity = TUNE.key;
  const fy = TUNE.fillYaw * Math.PI / 180, fp = TUNE.fillPitch * Math.PI / 180;
  __S.fill.position.set(aim.x + Math.sin(fy) * Math.cos(fp) * R, aim.y + Math.sin(fp) * R, aim.z + Math.cos(fy) * Math.cos(fp) * R); __S.fill.target.position.copy(aim); __S.fill.intensity = TUNE.fill;
  __S.catcher.position.x = aim.x; __S.catcher.position.z = aim.z; __S.catcher.material.opacity = TUNE.shadow;
  __S.hemi.intensity = TUNE.hemi;
  const u = __S.floor.material.userData.u; if (u) { u.cell.value = TUNE.gridCell; u.gridK.value = TUNE.grid; }
  return half;
}
// the ink: lines where the depth steps back (silhouettes) and where the surface turns (creases), from a pass of
// normals and depth with prints, glows and the paper left out; drawn over the picture in P.line
const __INK = {
  uniforms: { tDiffuse: { value: null }, tNormal: { value: null }, tDepth: { value: null }, res: { value: new THREE.Vector2(1920, 1080) }, near: { value: 1 }, far: { value: 1000 },
    ortho: { value: 0 }, pxK: { value: .001 }, w: { value: 1 }, ink: { value: new THREE.Color() }, k: { value: 1 }, nT: { value: .2 }, dT: { value: 4 }, vig: { value: .05 }, bp: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform sampler2D tNormal; uniform sampler2D tDepth; uniform vec2 res; uniform float near; uniform float far;
    uniform float ortho; uniform float pxK; uniform float w; uniform vec3 ink; uniform float k; uniform float nT; uniform float dT; uniform float vig; uniform float bp;
    varying vec2 vUv;
    float lin(float d) { if (ortho > 0.5) return near + d * (far - near); return (near * far) / (far - d * (far - near)); }
    float D(vec2 uv) { return lin(texture2D(tDepth, uv).x); }
    vec3 N(vec2 uv) { return texture2D(tNormal, uv).xyz * 2.0 - 1.0; }
    float edgeAt(vec2 uv) {
      vec2 s = w / res;
      float d0 = D(uv); vec3 n0 = N(uv);
      float raw = texture2D(tDepth, uv).x;
      float px = ortho > 0.5 ? pxK : d0 * pxK;
      float thr = dT * px * w;
      float dl = D(uv - vec2(s.x, 0.0)), dr = D(uv + vec2(s.x, 0.0)), du = D(uv + vec2(0.0, s.y)), dd = D(uv - vec2(0.0, s.y));
      float dul = D(uv + vec2(-s.x, s.y)), ddr = D(uv + vec2(s.x, -s.y)), dur = D(uv + vec2(s.x, s.y)), ddl = D(uv + vec2(-s.x, -s.y));
      // the near side of a step back: this pixel is in front of where its neighbours fall away
      float lap = max(max(dl + dr - 2.0 * d0, du + dd - 2.0 * d0), max(dul + ddr - 2.0 * d0, dur + ddl - 2.0 * d0) * 0.7071);
      float de = raw > 0.99999 ? 0.0 : smoothstep(thr, thr * 1.8, lap);
      // an object against nothing (the paper is left out): its own rim
      float bg = 0.0;
      if (raw < 0.99999) { float fa = max(max(texture2D(tDepth, uv - vec2(s.x, 0.0)).x, texture2D(tDepth, uv + vec2(s.x, 0.0)).x), max(texture2D(tDepth, uv + vec2(0.0, s.y)).x, texture2D(tDepth, uv - vec2(0.0, s.y)).x)); bg = step(0.99999, fa); }
      float ne = 0.0;
      if (raw < 0.99999) {
        vec3 a = N(uv - vec2(s.x, 0.0)), b = N(uv + vec2(s.x, 0.0)), c = N(uv + vec2(0.0, s.y)), e = N(uv - vec2(0.0, s.y));
        ne = max(max(1.0 - dot(n0, a), 1.0 - dot(n0, b)), max(1.0 - dot(n0, c), 1.0 - dot(n0, e)));
        ne = smoothstep(nT, nT * 1.9, ne);
      }
      return max(max(de, bg), ne * 0.5);
    }
    void main() {
      vec4 col = texture2D(tDiffuse, vUv);
      vec2 h = 0.35 / res;
      float e = (edgeAt(vUv + vec2(-h.x, -h.y)) + edgeAt(vUv + vec2(h.x, -h.y)) + edgeAt(vUv + vec2(-h.x, h.y)) + edgeAt(vUv + vec2(h.x, h.y))) * 0.25;
      vec3 inked = mix(col.rgb, ink, clamp(e * k, 0.0, 1.0));
      // the blueprint (TUNE.bp): the paper Prussian blue, things a lighter blue by how dark they were, every line white
      if (bp > 0.001) {
        float l = dot(col.rgb, vec3(0.2126, 0.7152, 0.0722));
        vec3 base = mix(vec3(0.0137, 0.0612, 0.1845), vec3(0.075, 0.18, 0.40), clamp((0.9 - l) * 1.35, 0.0, 1.0));
        vec3 blue = mix(base, vec3(0.92, 0.95, 1.0), clamp(e * k * 1.25, 0.0, 1.0));
        inked = mix(inked, blue, bp);
      }
      col.rgb = inked;
      vec2 q = vUv - 0.5; col.rgb *= 1.0 - vig * smoothstep(0.35, 0.85, length(q * vec2(1.0, 0.75)) * 1.25);
      gl_FragColor = col;
    }`,
};
const __hidden = [];
function __inkPrepass(renderer, scene, camera, w, h) {
  if (!__S.nrt || __S.nrt.width !== w || __S.nrt.height !== h) {
    __S.nrt?.dispose?.();
    __S.nrt = new THREE.WebGLRenderTarget(w, h, { depthTexture: new THREE.DepthTexture(w, h), type: THREE.UnsignedByteType });
    __S.nmat = __S.nmat || new THREE.MeshNormalMaterial();
  }
  __hidden.length = 0;
  scene.traverseVisible(o => {
    const m = o.material, faint = m && !Array.isArray(m) && m.transparent && m.opacity < .4 && !m.transmission;
    if (o.userData.noInk || o.userData.flat || o.isSprite || o.isLine || o.isLineSegments2 || o.isLine2 || o.isPoints || faint) { o.visible = false; __hidden.push(o); }
  });
  const bg = scene.background, ov = scene.overrideMaterial, cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha();
  scene.background = null; scene.overrideMaterial = __S.nmat; renderer.setClearColor(0x8080ff, 1);
  const was = renderer.getRenderTarget(), sh = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
  renderer.setRenderTarget(__S.nrt); renderer.clear(); renderer.render(scene, camera); renderer.setRenderTarget(was);
  renderer.shadowMap.autoUpdate = sh; scene.background = bg; scene.overrideMaterial = ov; renderer.setClearColor(cc, ca);
  for (const o of __hidden) o.visible = true;
}
// what shows only at some scales (a room's furniture close up, a sheet's headings far out): o visible while the view
// is at most max (and at least min) cm tall
const __lod = [];
function lod(o, max, min) { __lod.push([o, max ?? Infinity, min ?? 0]); return o; }
// a stage's drawing (on one panel of a sheet, about x, z): shown far out, or while the view is on that panel; its
// neighbours stay out of a stage's picture (and out of its frame's cost)
const __stages = [];
function stageOf(o, x, z, near) { __stages.push([o, x, z, near ?? 4300]); return o; }
const __aimV = new THREE.Vector3(), __dirV = new THREE.Vector3();
// the evening (TUNE.dusk 0 → 1): the sun low and warm and weaker, the sky's light down, the paper a deep architectural
// slate-blue wash (2026-11-29: the creator's spec for Live's evening)
const __dusk = { key: new THREE.Color('#ffb47a'), paper: new THREE.Color('#6f7c93'), sky: new THREE.Color('#a2b1c8'), day: new THREE.Color(), skyDay: new THREE.Color() };
function render(renderer, scene, camera) {
  const oh = camera.isOrthographicCamera ? (camera.top - camera.bottom) / (camera.zoom || 1) : 0;
  for (const L of __lod) { const v = oh <= L[1] && oh >= L[2]; if (L[0].visible !== v) L[0].visible = v; }
  if (__stages.length) {
    camera.getWorldDirection(__dirV); const t = __dirV.y < -.05 ? -camera.position.y / __dirV.y : 0; __aimV.copy(camera.position).addScaledVector(__dirV, t);
    for (const [o, x, z, near] of __stages) { const dx = x - __aimV.x, dz = z - __aimV.z, sx = (dx - dz) * Math.SQRT1_2, sy = (dx + dz) * Math.SQRT1_2 * .5, v = oh > 6500 || Math.hypot(sx, sy) < near + oh * .15; if (o.visible !== v) o.visible = v; }
  }
  __fit(camera);
  const dk = Math.max(0, Math.min(1, TUNE.dusk || 0));
  __S.key.intensity = TUNE.key * (1 - .7 * dk); __S.key.color.set(TUNE.keyColor).lerp(__dusk.key, dk * .85);
  __S.hemi.intensity = TUNE.hemi * (1 - .45 * dk); __S.fill.intensity = TUNE.fill * (1 - .6 * dk); __S.hemi.color.set(TUNE.sky).lerp(__dusk.sky, dk);
  if (dk || __S.dusk) { __dusk.day.set(P.paper).lerp(__dusk.paper, dk); __S.floor.material.color.copy(__dusk.day); if (scene.background && scene.background.isColor) scene.background.copy(__dusk.day); __S.dusk = dk > 0; }
  scene.environmentIntensity = TUNE.env; renderer.toneMappingExposure = TUNE.exposure;
  const size = renderer.getDrawingBufferSize(new THREE.Vector2()), W = size.x, H = size.y;
  if (!__S.comp || __S.size[0] !== W || __S.size[1] !== H) {
    __S.comp?.dispose?.();
    const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
    const c = __S.comp = new ADD.EffectComposer(renderer, rt); c.setPixelRatio(1); c.setSize(W, H);
    c.addPass(__S.rp = new ADD.RenderPass(scene, camera));
    const ao = __S.aoPass = new ADD.GTAOPass(scene, camera, W, H); c.addPass(ao);
    // what is light, not a thing (glows, halos, panes: userData.noAO) stays out of the occlusion's surfaces
    const ov = ao._overrideVisibility.bind(ao), rv = ao._restoreVisibility.bind(ao), hid = [];
    ao._overrideVisibility = function () { ov(); scene.traverseVisible(o => { if ((o.isSprite || o.userData.noAO || o.isLineSegments2 || (o.userData.flat && !o.userData.aoKeep))) { o.visible = false; hid.push(o); } }); };
    ao._restoreVisibility = function () { rv(); for (const o of hid) o.visible = true; hid.length = 0; };
    c.addPass(__S.ink = new ADD.ShaderPass(__INK));
    c.addPass(new ADD.OutputPass());
    __S.size = [W, H];
  }
  // the normals and depth for the ink, at twice the picture's size so the lines come out smooth
  const ss = H > 1400 ? 1 : 2;
  if (TUNE.ink > 0) __inkPrepass(renderer, scene, camera, W * ss, H * ss);
  __S.rp.camera = camera; __S.aoPass.camera = camera;
  const r = Math.max(.5, Math.min(TUNE.aoRadius * 5, TUNE.aoRadius * (camera.isOrthographicCamera ? (camera.top - camera.bottom) / 600 : 1)));
  __S.aoPass.updateGtaoMaterial({ radius: r, distanceExponent: 1.5, thickness: r * 1.6, scale: 1, samples: 10 });
  __S.aoPass.blendIntensity = TUNE.ao; __S.aoPass.enabled = TUNE.ao > 0;
  scene.traverseVisible(o => { if (o.isLineSegments2 && !o.customDepthMaterial) o.customDepthMaterial = __noShadow; if (o.userData.noShadow && o.isMesh && !o.customDepthMaterial) o.customDepthMaterial = __noShadow; if (o.isLineSegments2 && o.material.resolution) { o.material.resolution.set(W, H); o.material.linewidth = (o.material.userData.px ?? TUNE.lineW) * H / 1080; } });
  const u = __S.ink.uniforms;
  u.tNormal.value = __S.nrt ? __S.nrt.texture : null; u.tDepth.value = __S.nrt ? __S.nrt.depthTexture : null;
  u.res.value.set(W * ss, H * ss); u.near.value = camera.near; u.far.value = camera.far; u.ortho.value = camera.isOrthographicCamera ? 1 : 0;
  u.pxK.value = camera.isOrthographicCamera ? (camera.top - camera.bottom) / camera.zoom / (H * ss) : 2 * Math.tan(camera.fov * Math.PI / 360) / (H * ss);
  u.w.value = TUNE.inkW * (H * ss) / 1080; u.ink.value.set(P.line); u.k.value = TUNE.ink; u.nT.value = TUNE.inkN; u.dT.value = TUNE.inkD; u.vig.value = TUNE.vignette; u.bp.value = Math.max(0, Math.min(1, TUNE.bp || 0));
  __S.ink.enabled = TUNE.ink > 0 && !!__S.nrt;
  __S.comp.render();
}


// ---- drafting's own pieces ----
function box(w, h, d, col, o) {
  const g = shared(`box${w}|${h}|${d}`, () => new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0));
  const m = new THREE.Mesh(g, __m(col)); m.castShadow = !(o && o.noCast); m.receiveShadow = true; return m;
}
function dotted(pts, o) {
  o = o || {};
  const g = new LINES.LineSegmentsGeometry(); g.setPositions(pts.flat ? pts.flat() : pts);
  const m = new LINES.LineMaterial({ color: o.col || P.line, linewidth: o.w || 1, worldUnits: false, dashed: true, dashSize: o.dash ?? 8, gapSize: o.gap ?? 9, dashScale: 1, transparent: true, opacity: o.opacity ?? .85 });
  m.userData.px = o.w || 1;
  const l = new LINES.LineSegments2(g, m); l.computeLineDistances(); l.isLine2 = true; l.userData.noInk = true; l.userData.noAO = true; l.castShadow = false; l.customDepthMaterial = __noShadow; l.name = o.name || 'dotted'; return l;
}
// a white scale figure, as the sheets draw them: slim legs, a torso narrowing to the waist, arms at the sides, a head
// on a neck; matte white, inked by the pass
function figure(o) {
  o = o || {}; const k = (o.h ?? 175) / 175, g = new THREE.Group(), white = mat('#fbfaf7', { rough: 1, emissive: '#ffffff', ei: .32 }), walk = o.pose === 'walk' ? .28 : 0;
  const part = (geo, x, y, z, rx, rz) => { const m = new THREE.Mesh(geo, white); m.position.set(x, y, z); m.rotation.x = rx || 0; m.rotation.z = rz || 0; m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
  const leg = shared('fig-leg2', () => new THREE.CapsuleGeometry(7.2, 72, 4, 12).translate(0, -42, 0)), arm = shared('fig-arm2', () => new THREE.CapsuleGeometry(4.6, 54, 4, 10).translate(0, -30, 0));
  const torso = shared('fig-torso', () => new THREE.LatheGeometry([[0, 0], [11, 0], [13, 14], [17, 44], [18, 52], [10, 58], [0, 58]].map(([r, y]) => new THREE.Vector2(r, y)), 18).scale(1, 1, .62));
  const head = shared('fig-head2', () => new THREE.SphereGeometry(10.5, 18, 14).scale(.9, 1.05, .95)), neck = shared('fig-neck', () => new THREE.CylinderGeometry(4.5, 5, 10, 10));
  part(leg, 0, 90, -7.5, walk * .6, 0); part(leg, 0, 90, 7.5, -walk * .6, 0);
  part(torso, 0, 88, 0).rotation.y = Math.PI / 2;
  part(arm, 0, 142, -19, -walk * .9, .05); part(arm, 0, 142, 19, walk * .9, -.05);
  part(neck, 0, 150, 0); part(head, 0, 165, 0);
  g.scale.setScalar(k); g.rotation.y = o.turn ?? 0; g.name = 'figure'; return g;
}
// trees drawn as ink outlines on paper white, facing the camera (sprites: never inked, never shadowed)
const __treeTex = new Map();
function __treeCanvas(kind, seed) {
  const key = kind + seed + 'v6'; if (__treeTex.has(key)) return __treeTex.get(key);
  const W = 512, Ht = 640, cv = document.createElement('canvas'); cv.width = W; cv.height = Ht;
  const c = cv.getContext('2d'), r = rng(seed * 7919 + 13); c.lineCap = 'round'; c.lineJoin = 'round';
  c.strokeStyle = P.line; c.fillStyle = '#fbfaf7';
  const trunk = (x0, y0, x1, y1, w) => { c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2 + (r() - .5) * 20, (y0 + y1) / 2, x1, y1); c.stroke(); };
  if (kind === 'pine') {
    c.lineWidth = 3.2; trunk(W / 2, Ht - 6, W / 2, 60, 4);
    const tiers = 9; for (let i = 0; i < tiers; i++) {
      const y = 70 + i * (Ht - 150) / tiers, wv = 30 + i * 22 + r() * 10;
      c.beginPath(); c.moveTo(W / 2, y - 26); c.lineTo(W / 2 - wv, y + 34); c.quadraticCurveTo(W / 2, y + 22, W / 2 + wv, y + 34); c.closePath(); c.lineWidth = 2.6; c.fill(); c.stroke();
    }
  } else {
    // a trunk that forks into branches, then a lobed canopy over it (round) or the branches alone (bare)
    const cx = W / 2, top = kind === 'bare' ? 70 : 120;
    trunk(cx, Ht - 4, cx + (r() - .5) * 16, Ht * .5, 7);
    const forks = [];
    for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i / 6 - .5) * 1.9 + (r() - .5) * .3, len = 120 + r() * 120; const x0 = cx + (r() - .5) * 10, y0 = Ht * .52 - r() * 40; forks.push([x0, y0, x0 + Math.cos(a) * len, y0 + Math.sin(a) * len]); }
    if (kind === 'bare') { for (const [a, b, x, y] of forks) { trunk(a, b, x, y, 3.4); for (let j = 0; j < 3; j++) trunk(x, y, x + (r() - .5) * 90, y - 30 - r() * 60, 1.8); } }
    else {
      // the crown, as the sheets draw it: one loose outline of uneven lobes round paper white, the trunk forking up
      // into it and its branches drawn over the white, short strokes for the lobes on the shade side
      const R = 168, cy = top + R + 4, n = 9 + Math.floor(r() * 4), amp = Array.from({ length: n }, () => .1 + r() * .14), ph = r() * 6;
      const rad = (a) => { const u = ((a + ph) / (Math.PI * 2) * n % n + n) % n, i = Math.floor(u), f = u - i; return R * (.76 + amp[i] * Math.sin(Math.PI * f) + .03 * Math.sin(a * 3 + ph)); };
      const pts = []; for (let i = 0; i <= 360; i++) { const a = i / 360 * Math.PI * 2, d = rad(a); pts.push([cx + Math.cos(a) * d * 1.06, cy + Math.sin(a) * d * .92]); }
      c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fillStyle = '#fbfaf6'; c.fill();
      c.strokeStyle = 'rgba(58,53,48,.95)'; const fy = cy + R * .38;
      trunk(cx, Ht - 4, cx + (r() - .5) * 8, fy, 5.5);
      for (const [dx, dy, w] of [[-92, -118, 3], [84, -126, 3], [-8, -176, 2.6], [-138, -44, 2], [130, -52, 2], [40, -150, 1.8]]) { const ex = cx + dx * (.82 + r() * .3), ey = fy + dy * (.82 + r() * .3); trunk(cx, fy + 8, ex, ey, w); trunk(ex, ey, ex + (r() - .5) * 60, ey - 22 - r() * 30, w * .55); }
      // the outline in two runs with a small gap, as a pen lifted once
      c.lineWidth = 2.8; c.strokeStyle = 'rgba(58,53,48,.92)'; const gap = Math.floor(r() * 300);
      for (const [a0, len] of [[gap + 8, 200], [gap + 214, 140]]) { c.beginPath(); for (let i = 0; i <= len; i++) { const [x, y] = pts[(a0 + i) % 360]; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
      c.lineWidth = 1.6; c.strokeStyle = 'rgba(58,53,48,.4)';
      for (let k = 0; k < 4; k++) { const a = .3 + k * .45 + r() * .2, d = rad(a) * (.66 + r() * .1), x = cx + Math.cos(a) * d * 1.06, y = cy + Math.sin(a) * d * .92; c.beginPath(); c.arc(x, y, 16 + r() * 12, a + 1.9, a + 3.6); c.stroke(); }
    }
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; __treeTex.set(key, t); return t;
}
function inkTree(o) {
  o = o || {}; const H = o.h ?? 900, s = new THREE.Sprite(new THREE.SpriteMaterial({ map: __treeCanvas(o.kind ?? 'round', o.seed ?? 1), transparent: true, alphaTest: .02, toneMapped: false }));
  s.center.set(.5, 0); s.scale.set(H * .8, H, 1); s.userData.noInk = true; s.userData.noAO = true; s.userData.flat = true; s.name = 'tree'; lod(s, 1e9, 1700); return s;
}
function canopyTree(o) {
  // soft round canopies in two tones (refs/1-neighbourhood, sheet-a's last panel): a slim trunk, three smooth lobes
  o = o || {}; const H = o.h ?? 700, r = rng((o.seed ?? 1) * 31 + 7), g = new THREE.Group();
  const t = new THREE.Mesh(shared('tree-trunk', () => new THREE.CylinderGeometry(5, 8, 1, 8).translate(0, .5, 0)), mat(P.trunk)); t.scale.y = H * .5; t.castShadow = true; g.add(t);
  const light = o.col ?? P.foliage, deep = o.deep ?? P.foliageDeep;
  for (let i = 0; i < 3; i++) { const R = H * (.21 - i * .028); const m = new THREE.Mesh(shared('tree-lobe', () => new THREE.IcosahedronGeometry(1, 3)), mat(i === 1 ? deep : light, { rough: 1 }));
    m.scale.set(R * (1 + r() * .18), R * (.9 + r() * .15), R * (1 + r() * .18)); m.position.set((r() - .5) * R * .9, H * (.62 + i * .1), (r() - .5) * R * .9); m.castShadow = true; m.receiveShadow = true; g.add(m); }
  g.name = 'tree'; return g;
}
// contour lines on the paper: a smooth height field (o.hills) cut into levels every o.step, every fifth heavier; o.holes
// (pads) left blank
function contours(w, d, o) {
  o = o || {}; const hills = o.hills ?? [[-w * .3, -d * .2, w * .35, 6], [w * .3, d * .25, w * .3, 4], [0, -d * .45, w * .25, 3]];
  const field = (x, z) => hills.reduce((a, [hx, hz, R, h]) => a + h * Math.exp(-((x - hx) ** 2 + (z - hz) ** 2) / (R * R)), 0) + (o.tilt ?? 0) * x / w;
  return decal(w, d, (c) => {
    const N = 220, sx = w / N, sz = d / N, step = o.step ?? .45, vals = [];
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) vals.push(field(-w / 2 + i * sx, -d / 2 + j * sz));
    const lo = Math.min(...vals), hi = Math.max(...vals);
    for (let lv = Math.ceil(lo / step) * step, n = 0; lv < hi; lv += step, n++) {
      const major = Math.round(lv / step) % 5 === 0; c.strokeStyle = major ? 'rgba(47,43,39,.42)' : 'rgba(47,43,39,.3)'; c.lineWidth = major ? 5.5 : 3.6; c.beginPath();
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const v = [vals[j * (N + 1) + i], vals[j * (N + 1) + i + 1], vals[(j + 1) * (N + 1) + i + 1], vals[(j + 1) * (N + 1) + i]];
        const pts = [], corner = [[0, 0], [1, 0], [1, 1], [0, 1]];
        for (let e = 0; e < 4; e++) { const a = v[e], b = v[(e + 1) % 4]; if ((a < lv) !== (b < lv)) { const t = (lv - a) / (b - a), p = corner[e], q = corner[(e + 1) % 4]; pts.push([(i + p[0] + (q[0] - p[0]) * t) * sx, (j + p[1] + (q[1] - p[1]) * t) * sz]); } }
        if (pts.length >= 2) { c.moveTo(pts[0][0], pts[0][1]); c.lineTo(pts[1][0], pts[1][1]); if (pts.length === 4) { c.moveTo(pts[2][0], pts[2][1]); c.lineTo(pts[3][0], pts[3][1]); } }
      }
      c.stroke();
    }
    // the pads cut out of the lines, and a soft fade at the edges into the paper
    c.globalCompositeOperation = 'destination-out';
    for (const [x, z, pw, pd] of o.holes ?? []) c.fillRect(w / 2 + x - pw / 2, d / 2 + z - pd / 2, pw, pd);
    for (const poly of o.polys ?? []) { c.beginPath(); poly.forEach(([x, z], i) => i ? c.lineTo(w / 2 + x, d / 2 + z) : c.moveTo(w / 2 + x, d / 2 + z)); c.closePath(); c.fill(); }
    const fade = Math.min(w, d) * .22;
    for (const [x0, y0, x1, y1, rx, ry, rw, rh] of [[0, 0, fade, 0, 0, 0, fade, d], [w, 0, w - fade, 0, w - fade, 0, fade, d], [0, 0, 0, fade, 0, 0, w, fade], [0, d, 0, d - fade, 0, d - fade, w, fade]]) {
      const gr = c.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(rx, ry, rw, rh);
    }
    c.globalCompositeOperation = 'source-over';
  }, { ppu: o.ppu ?? 1.2, lit: false, y: o.y ?? 0, order: 0 });
}
function stipple(w, d, o) {
  o = o || {}; const r = rng(o.seed ?? 3);
  return decal(w, d, (c) => {
    c.fillStyle = o.col ?? 'rgba(47,43,39,.38)'; const n = Math.round(w * d / 10000 * (o.dots ?? 260));
    for (let i = 0; i < n; i++) { const s = .7 + r() * 1.6; c.beginPath(); c.arc(r() * w, r() * d, s, 0, 7); c.fill(); }
  }, { ppu: o.ppu ?? 2, y: o.y ?? 0, order: 1, lit: false });
}

;const __components = { group: { build: function () { return new THREE.Group(); }, update: null } };
__components["sheet"] = (function () {
// generated by showcases/homes/board/make-board.ts from kit.js and sheet.js: change those, not this
const LAYOUT = {"sheet":{"design":[-7000,-2500],"build":[0,-2500],"move":[7000,-2500],"set":[-7000,2650],"live":[0,2650],"block":[7000,2650]},"panel":[6600,4800],"panels":{"design":[-8485,1414],"build":[-3536,-3536],"move":[1414,-8485],"set":[-1202,8697],"live":[3748,3748],"block":[8697,-1202]}};
// ==== Fieldhouse Homes: the kit every part of the board builds from (showcases/homes/board/kit.js). make-board.ts puts
// it in front of each part's own code, after LAYOUT (where each stage's drawing lies on the sheet), so the parts share one
// way of drawing a home: textures that keep their size in cm, walls with their openings, modules, the four homes a
// client can choose, the furniture from the model kit (showcases/homes/blender/kit.py), words printed on the sheet.
// What is heavy is made once for the page (globalThis.__fieldhouse): the textures, the kit's file. Units cm, y up.
const FH = globalThis.__fieldhouse ??= { tex: {}, tmats: {}, kit: null, asked: false, waiters: [] };
const ASSETS = __MEDIA + '';
const T = 16;   // a wall's thickness
const B = 30;   // the plinth the ground modules stand on
const H0 = 300; // a module's height, floor cassette to roof cassette

// ---- the fixed camera (yaw 45, pitch 30, orthographic): the sheet's own across and down, on the paper and in the air
const SQ2 = Math.SQRT2;
/** A point on the paper from where it is on the sheet: cm across (right), cm down. */
function onSheet(sx, sy) { return [(sx + 2 * sy) / SQ2, (2 * sy - sx) / SQ2]; }
/** The sheet's right and up as world directions (what faces the camera lies in their plane). */
const RIGHT = new THREE.Vector3(Math.SQRT1_2, 0, -Math.SQRT1_2), UPV = new THREE.Vector3(-.35355, .86603, -.35355), TOWARD = new THREE.Vector3(.61237, .5, .61237);
/** A point on a plane facing the camera through p: u cm right, v cm up (as the sheet reads). */
function faceAt(p, u, v, out = []) { out[0] = p[0] + RIGHT.x * u + UPV.x * v; out[1] = p[1] + RIGHT.y * u + UPV.y * v; out[2] = p[2] + RIGHT.z * u + UPV.z * v; return out; }

// ---- textures, generated once for the page: birch ply panels, planks, the roof membrane, concrete, plaster, film
function tex(kind) {
  if (FH.tex[kind]) return FH.tex[kind];
  const N = 512, cv = document.createElement('canvas'); cv.width = cv.height = N; const c = cv.getContext('2d'), r = rng(kind.length * 97 + 3);
  const base = { birch: '#b3875b', plank: '#ab8259', membrane: '#5a5754', concrete: '#cdcac3', plaster: '#f2eee6', floor: '#e6d2b0', film: '#f4f3ef', slab: '#dad6cd', ply: '#e9dcc3' }[kind] ?? '#e8e2d6';
  c.fillStyle = base; c.fillRect(0, 0, N, N);
  const grain = (a, n, len) => { for (let i = 0; i < n; i++) { c.strokeStyle = `rgba(120,85,45,${a * (.4 + r() * .6)})`; c.lineWidth = .6 + r() * 1.2; const x = r() * N, y = r() * N; c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + len * .3, y + (r() - .5) * 6, x + len * .7, y + (r() - .5) * 6, x + len, y + (r() - .5) * 4); c.stroke(); } };
  const speck = (n, dark, light) => { for (let i = 0; i < n; i++) { c.fillStyle = r() < .5 ? dark : light; const q = .8 + r() * 1.6; c.fillRect(r() * N, r() * N, q, q); } };
  if (kind === 'birch' || kind === 'floor' || kind === 'plank' || kind === 'ply') { c.save(); if (kind === 'birch') { c.translate(N, 0); c.rotate(Math.PI / 2); } grain(kind === 'ply' ? .1 : .16, 180, 160); c.restore(); }
  // (vertical timber boards, eight to the tile: each its own tone, a dark joint between, as the reference's cladding)
  if (kind === 'birch') { for (let b = 0; b < 8; b++) { const x0 = b * N / 8; c.fillStyle = r() < .5 ? `rgba(70,36,12,${.03 + r() * .13})` : `rgba(255,226,180,${.03 + r() * .12})`; c.fillRect(x0, 0, N / 8, N); c.fillStyle = 'rgba(58,32,14,.62)'; c.fillRect(x0, 0, 2.6, N); c.fillStyle = 'rgba(255,235,200,.16)'; c.fillRect(x0 + 2.6, 0, 1.4, N); } }
  if (kind === 'floor') { c.fillStyle = 'rgba(90,62,35,.32)'; for (let i = 0; i < 4; i++) c.fillRect(0, i * N / 4, N, 2); for (let i = 0; i < 4; i++) c.fillRect(((i * 0.37) % 1) * N, i * N / 4, 2, N / 4); }
  if (kind === 'plank') { c.fillStyle = 'rgba(60,36,16,.55)'; c.fillRect(0, 0, N, 4); c.fillStyle = `rgba(70,36,12,${.05 + r() * .1})`; c.fillRect(0, 0, N, N); }
  if (kind === 'membrane') speck(7000, 'rgba(20,18,16,.25)', 'rgba(255,255,255,.07)');
  if (kind === 'concrete' || kind === 'slab') speck(kind === 'slab' ? 5000 : 9000, 'rgba(90,85,78,.2)', 'rgba(255,255,255,.25)');
  if (kind === 'slab') { c.strokeStyle = 'rgba(90,85,78,.18)'; c.lineWidth = 1.5; c.strokeRect(0, 0, N, N); }
  if (kind === 'plaster') speck(2500, 'rgba(120,110,95,.08)', 'rgba(255,255,255,.2)');
  if (kind === 'film') { for (let i = 0; i < 40; i++) { c.strokeStyle = `rgba(150,150,150,${.05 + r() * .08})`; c.lineWidth = 1 + r() * 3; c.beginPath(); const y = r() * N; c.moveTo(0, y); c.bezierCurveTo(N * .3, y + (r() - .5) * 60, N * .6, y + (r() - .5) * 60, N, y + (r() - .5) * 30); c.stroke(); } }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  t.userData = { cm: { birch: 120, floor: 240, plank: 160, membrane: 200, concrete: 200, plaster: 200, film: 300, slab: 400, ply: 200 }[kind] ?? 200 };
  return FH.tex[kind] = t;
}
function texMat(kind, own) { const make = () => new THREE.MeshStandardMaterial({ color: '#ffffff', map: tex(kind), roughness: .92, metalness: 0, envMapIntensity: .3 }); if (own) return make(); return FH.tmats[kind] ??= make(); }
/** A box standing on y 0, centred on x and z, its texture (a kind, or a textured material) keeping its size in cm on every face. */
function texBox(w, h, d, kind, own) {
  const g = new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), mt = kind.isMaterial ? kind : texMat(kind, own), cm = mt.map?.userData?.cm ?? 200, uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) { const i = f * 4 + v; uv.setXY(i, uv.getX(i) * dims[f][0] / cm, uv.getY(i) * dims[f][1] / cm); }
  const m = new THREE.Mesh(g, mt); m.castShadow = m.receiveShadow = true; return m;
}
/** A plain box standing on y 0 in a material (made fresh: it is merged later). */
function pbox(w, h, d, mt) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), mt.isMaterial ? mt : mat(mt)); m.castShadow = m.receiveShadow = true; return m; }
/** An upholstered piece: a rounded slab standing on y 0. */
function soft(w, h, d, col, r) { return slab(w, h, d, col, { r: r ?? Math.min(w, d) * .12, b: Math.min(h, 8) * .5, bb: 1.5 }); }
function slash(x, y, z) { const s = 30; return [[x - s, y, z + s], [x + s, y, z - s]]; }
/** Solid lines (pairs of points) in screen pixels' width. */
function solidLines(pts, o) {
  const g = new LINES.LineSegmentsGeometry(); g.setPositions(pts.flat());
  const m = new LINES.LineMaterial({ color: o.col, linewidth: o.w, worldUnits: false, transparent: true, opacity: o.opacity ?? 1 }); m.userData.px = o.w;
  const l = new LINES.LineSegments2(g, m); l.userData.noInk = true; l.userData.noAO = true; l.castShadow = false; return l;
}
/** A polyline's points [[x, y, z]…] as segment pairs. */
function segs(pts) { const out = []; for (let i = 1; i < pts.length; i++) out.push(pts[i - 1], pts[i]); return out; }
/** A flat arrowhead lying on the paper at p, pointing along dir (x, z). */
function arrowHead(p, dir, col, s) {
  const d = new THREE.Vector3(dir[0], 0, dir[1]).normalize(), h = new THREE.Mesh(shared(`arrowhead${s ?? 1}`, () => new THREE.ConeGeometry(22 * (s ?? 1), 70 * (s ?? 1), 3)), mat(col ?? P.terra));
  h.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); h.position.set(p[0], p[1] ?? 5, p[2]); h.scale.z = .15; h.userData.noInk = true; h.castShadow = false; return h;
}

// ---- words printed on the sheet: a canvas facing the camera, as a drawing's lettering (never inked, never shadowed)
const FONT = '"Lesson Inter", Inter, -apple-system, "Helvetica Neue", Arial, sans-serif';
/**
 * Lines of lettering [{ text, px, weight, col, track, caps }…] as a sprite h cm tall per 100 canvas px; o.align left |
 * centre | right (where p is), o.base top | middle | bottom.
 */
function lettering(lines, o) {
  o = o || {}; const pad = 8, cv = document.createElement('canvas'), c = cv.getContext('2d'), S = 2;
  const font = (l) => `${l.weight ?? 400} ${l.px * S}px ${l.serif ? '"Lesson Serif", "Source Serif 4", Georgia, serif' : FONT}`;
  let W = 0, Hh = pad * 2 * S;
  for (const l of lines) { c.font = font(l); const t = l.caps ? l.text.toUpperCase() : l.text; l._w = c.measureText(t).width + (l.track ?? 0) * l.px * S * Math.max(0, t.length - 1); W = Math.max(W, l._w); Hh += l.px * S * (l.lh ?? 1.25); }
  cv.width = Math.ceil(W + pad * 2 * S); cv.height = Math.ceil(Hh);
  let y = pad * S;
  for (const l of lines) {
    c.font = font(l); c.fillStyle = l.col ?? P.ink; c.textBaseline = 'top';
    const t = l.caps ? l.text.toUpperCase() : l.text, x0 = o.align === 'center' ? (cv.width - l._w) / 2 : o.align === 'right' ? cv.width - pad * S - l._w : pad * S;
    if (l.track) { let x = x0; for (const ch of t) { c.fillText(ch, x, y); x += c.measureText(ch).width + l.track * l.px * S; } }
    else c.fillText(t, x0, y);
    y += l.px * S * (l.lh ?? 1.25);
  }
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthWrite: false, toneMapped: false, depthTest: o.depthTest ?? false }));
  const k = (o.scale ?? 1) / S; s.scale.set(cv.width * k, cv.height * k, 1);
  s.center.set(o.align === 'center' ? .5 : o.align === 'right' ? 1 : 0, o.base === 'bottom' ? 0 : o.base === 'middle' ? .5 : 1);
  if (o.turn) s.material.rotation = o.turn;
  s.userData.noInk = true; s.userData.noAO = true; s.userData.flat = true; s.renderOrder = o.order ?? 6; s.name = 'lettering';
  return s;
}

// ---- what is still is drawn as few meshes as can be: every mesh under root baked into one per material (and per
// whether it is inked, shadowed), in root's own space; what is marked keep (or moves) is left as it is
function mergeStatic(root) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), M = new THREE.Matrix4(), N3 = new THREE.Matrix3(), v = new THREE.Vector3();
  const bins = new Map(), drop = [];
  const take = (o, geo, Mw) => {
    const key = [o.material.uuid, o.userData.noInk ? 1 : 0, o.userData.noAO ? 1 : 0, o.castShadow ? 1 : 0, o.renderOrder].join('|');
    let b = bins.get(key); if (!b) bins.set(key, b = { m: o.material, o, pos: [], nor: [], uv: [] });
    const g = geo.index ? geo.toNonIndexed() : geo, P3 = g.attributes.position, NN = g.attributes.normal, UV = g.attributes.uv;
    M.multiplyMatrices(inv, Mw); N3.getNormalMatrix(M);
    for (let i = 0; i < P3.count; i++) {
      v.fromBufferAttribute(P3, i).applyMatrix4(M); b.pos.push(v.x, v.y, v.z);
      if (NN) { v.fromBufferAttribute(NN, i).applyMatrix3(N3).normalize(); b.nor.push(v.x, v.y, v.z); } else b.nor.push(0, 1, 0);
      if (UV) b.uv.push(UV.getX(i), UV.getY(i)); else b.uv.push(0, 0);
    }
  };
  root.traverse(o => {
    if (o === root || !o.isMesh || o.userData.keep || Array.isArray(o.material) || o.isSkinnedMesh) return;
    for (let p = o.parent; p && p !== root; p = p.parent) if (p.userData.keep) return;
    if (o.isInstancedMesh) { const I = new THREE.Matrix4(), W = new THREE.Matrix4(); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, I); take(o, o.geometry, W.multiplyMatrices(o.matrixWorld, I)); } }
    else take(o, o.geometry, o.matrixWorld);
    drop.push(o);
  });
  for (const o of drop) o.parent?.remove(o);
  for (const b of bins.values()) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, b.m); m.castShadow = b.o.castShadow; m.receiveShadow = b.o.receiveShadow; m.renderOrder = b.o.renderOrder; Object.assign(m.userData, { noInk: b.o.userData.noInk, noAO: b.o.userData.noAO, merged: true });
    root.add(m);
  }
  return root;
}

// ---- claddings: the four a client chooses from (the signature mix keeps each module's own)
const CLAD = { birch: P.birch, sage: '#82906e', charcoal: '#4a4845', concrete: P.concrete };
const CLADS = ['mix', 'birch', 'sage', 'charcoal'];
function cladMat(clad) {
  if (clad === 'birch') return FH.birchMat ??= texMat('birch', true);
  return FH['clad_' + clad] ??= mat(CLAD[clad] ?? P.birch, { own: true });
}

// a wall len long and h high along x, its outside facing +z: solid, glass (a glazed front with mullions), window (two
// windows), door (a glazed door and a window), bays (a sliding glazed door, a window and a second door between panels,
// the panels between them inset in the other material: charcoal in a timber wall, timber in a charcoal or sage one),
// frame (posts only: the room seen into), clad in its module's material;
// charcoal walls carry standing seams, sage walls board-and-batten; o.lit: the glass is a warm-lit pane (evening)
function wall(len, h, kind, clad, o) {
  o = o || {}; const g = new THREE.Group(), own = cladMat(clad);
  if (kind === 'frame') { const n = Math.max(1, Math.round(len / 270)); for (let i = 0; i <= n; i++) { const ps = pbox(7, h, 9, P.birchDeep); ps.position.set(-len / 2 + 3.5 + i * (len - 7) / n, 0, 0); g.add(ps); } const tb = pbox(len, 9, 9, P.birchDeep); tb.position.y = h - 9; g.add(tb); return g; }
  const inset = kind === 'bays' ? cladMat(clad === 'birch' ? 'charcoal' : 'birch') : null, insets = [];
  const open = kind === 'glass' ? [[-len / 2 + 30, len / 2 - 30, 20, h - 30]]
    : kind === 'bays' ? (len > 900 ? [[-len * .43, -len * .19, 0, h - 36], [-len * .07, len * .1, 72, h - 46], [len * .2, len * .42, 0, h - 36]] : [[-len * .3, len * .06, 0, h - 36]])
    : kind === 'door' ? [[-len * .3, len * .02, 0, h - 40], [len * .14, len * .36, 90, h - 50]]
    : kind === 'window' ? (len > 600 ? [[-len * .32, -len * .08, 80, h - 50], [len * .12, len * .36, 80, h - 50]] : [[-len * .22, len * .22, 90, h - 50]]) : [];
  let u = -len / 2;
  const piece = (u0, u1, y0, y1, mt = own) => {
    if (u1 - u0 < 1 || y1 - y0 < 1) return;
    const b = mt.map ? texBox(u1 - u0, y1 - y0, T, mt) : pbox(u1 - u0, y1 - y0, T, mt); b.position.set((u0 + u1) / 2, y0, 0); g.add(b);
    if (!o.bare) { const pl = texBox(u1 - u0, y1 - y0, 1, 'plaster'); pl.position.set((u0 + u1) / 2, y0, -T / 2 - .6); pl.castShadow = false; g.add(pl); }
  };
  for (const [i, [a, b, y0, y1]] of open.entries()) { const ins = inset && i > 0; if (ins) insets.push([u, a]); piece(u, a, 0, h, ins ? inset : own); piece(a, b, 0, y0); piece(a, b, y1, h); u = b; glazing(g, a, b, y0, y1, kind === 'glass' || (kind === 'bays' && y0 === 0), o); }
  piece(u, len / 2, 0, h);
  const rib = clad === 'charcoal' ? [16, 4, 3, '#3b3936'] : clad === 'sage' ? [30, 5, 2.5, '#768465'] : null;
  if (rib) {
    const [step, wv, dv, col] = rib, rm = FH['rib_' + col] ??= mat(col);
    for (let i = 0, n = Math.floor(len / step); i < n; i++) { const x = -len / 2 + step / 2 + i * step; if (open.some(([a, b]) => x > a - 6 && x < b + 6) || insets.some(([a, b]) => x > a && x < b)) continue; const r = pbox(wv, h, dv, rm); r.position.set(x, 0, T / 2 + dv / 2); g.add(r); }
  }
  return g;
}
// an opening: a charcoal frame set back in a reveal, a sill that sticks out, the glass (warm-lit for the evening when
// o.lit), mullions on a glazed wall
function glazing(g, a, b, y0, y1, mullions, o) {
  const pane = new THREE.Mesh(new THREE.BoxGeometry(b - a, y1 - y0, 1).translate(0, (y1 - y0) / 2, 0), o.lit ? (FH.litPane ??= glowMat('#f6c27a', .9)) : (FH.pane ??= mat('#eef2f1', { transparent: true, opacity: .1, depthWrite: false })));
  pane.position.set((a + b) / 2, y0, o.lit ? -6 : -2); pane.userData.noAO = true; pane.userData.noInk = true; pane.castShadow = false; if (!o.lit) pane.userData.pane = true; g.add(pane);
  const fm = FH.frameMat ??= mat(P.charcoal), fr = (x, y, w, h, d, z) => { const m = pbox(w, h, d ?? 5, fm); m.position.set(x, y, z ?? -2); g.add(m); };
  fr((a + b) / 2, y1 - 6, b - a, 6, 7); fr(a + 3, y0, 6, y1 - y0, 7); fr(b - 3, y0, 6, y1 - y0, 7);
  if (y0 > 5) { fr((a + b) / 2, y0, b - a, 3.5); fr((a + b) / 2, y0 - 2.5, b - a + 8, 2.5, T + 7, 3.5); }
  else fr((a + b) / 2, 0, b - a, 2.5, T + 2, 0);
  if (mullions) { const n = Math.max(b - a > 200 ? 2 : 1, Math.round((b - a) / 280)); for (let i = 1; i < n; i++) fr(a + (b - a) * i / n, y0, 3, y1 - y0); }
  if (!o.bare) for (const x of [a, b]) { const rv = texBox(1, y1 - y0, T, 'plaster'); rv.position.set(x, y0, 0); g.add(rv); }
}

/**
 * One module from the kit: its floor cassette, corner posts, four walls by kind, its roof (a flat cassette, a gable, or
 * none), the room inside (furnished when the kit's file lands). spec: { size [L, H, W], clad, front, back, left, right,
 * room, roof: 'flat' | 'gable' | 'none', skylight, terrace }; o.lit: lit windows; o.bare: no plaster or room (a far house).
 * The module's own pieces are merged; its roof and room stay apart (they move, and the room may be hidden far out).
 */
function moduleOf(spec, o) {
  o = o || {}; const g = new THREE.Group(), [L, H, W] = spec.size, clad = spec.clad ?? 'birch';
  g.name = spec.id ?? 'module'; g.userData.spec = spec;
  const body = new THREE.Group(); body.name = 'body';
  const fascia = FH.fasciaMat ??= mat('#4a4845');
  FH.floorEdge ??= mat(P.birchDeep);   // (the timber edge other pieces still use: beams, joists)
  const floor = pbox(L + 3, 24, W + 3, fascia); body.add(floor);
  if (!o.bare) { const top = texBox(L - 2 * T, 2, W - 2 * T, 'floor'); top.position.y = 24; body.add(top); }
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const post = pbox(T + 2, H - 24, T + 2, fascia); post.position.set(x * (L - T) / 2, 24, z * (W - T) / 2); body.add(post); }
  const sides = { front: [0, W / 2 - T / 2, 0, L], back: [0, -W / 2 + T / 2, Math.PI, L], left: [-L / 2 + T / 2, 0, -Math.PI / 2, W], right: [L / 2 - T / 2, 0, Math.PI / 2, W] };
  for (const [side, [x, z, ry, len]] of Object.entries(sides)) {
    const kind = spec[side]; if (!kind || kind === 'none' || kind === 'layers') continue;
    const w = wall(len - 2 * T, H - 24, kind, clad, o); w.position.set(x, 24, z); w.rotation.y = ry; body.add(w);
  }
  // a downpipe down the back corner
  const dp = pbox(8, H + 10, 8, FH.frameMat ??= mat(P.charcoal)); dp.position.set(L / 2 - 14, 0, -W / 2 - 6); body.add(dp);
  g.add(mergeStatic(body));
  // the roof: a flat cassette (a concrete-grey membrane inside a charcoal rim), or a gable over the module
  const roof = new THREE.Group(); roof.name = 'roof'; roof.position.y = H;
  if (spec.roof === 'gable') roof.add(gable(L, W, clad));
  else if (spec.roof !== 'none') {
    const rim = pbox(L + 8, 20, W + 8, FH.rimMat ??= mat(P.charcoal)); roof.add(rim);
    const deck = texBox(L - 22, 2, W - 22, 'membrane'); deck.position.y = 20; roof.add(deck);
    if (spec.skylight) { const sk = pbox(120, 14, 90, FH.rimMat); sk.position.set(-L * .2, 20, 0); roof.add(sk); const gl = pbox(104, 2, 74, FH.skyGlass ??= mat('#c9d4d4')); gl.position.set(-L * .2, 34, 0); roof.add(gl); }
    roof.add(Object.assign(rod([L * .3, 20, -W * .25], [L * .3, 50, -W * .25], 5, P.charcoal), {}));
    if (spec.terrace) {
      const tz = W / 2 - 100;
      for (let i = 0; i < 8; i++) { const b = texBox(L - 60, 4, 19, 'plank'); b.position.set(0, 22, tz - 76 + i * 21.5); roof.add(b); }
      const rail = new THREE.Mesh(new THREE.BoxGeometry(L - 50, 95, 1.5).translate(0, 47.5, 0), FH.pane ??= mat('#eef2f1', { transparent: true, opacity: .1, depthWrite: false })); rail.position.set(0, 26, W / 2 - 8); rail.userData.noAO = true; rail.userData.noInk = true; rail.castShadow = false; roof.add(rail);
      const cap = pbox(L - 50, 3, 4, FH.rimMat); cap.position.set(0, 121, W / 2 - 8); roof.add(cap); for (let i = 0; i <= 4; i++) { const ps = pbox(3, 95, 3, FH.rimMat); ps.position.set(-(L - 50) / 2 + i * (L - 50) / 4, 26, W / 2 - 8); roof.add(ps); }
      roof.userData.terrace = true;
    }
    mergeStatic(roof);
    if (spec.terrace && o.lived) withKit(() => { const tz = W / 2 - 100; for (const [name, x, z, turn, sc] of [['lounge', -L * .3, tz - 20, .5, .85], ['lounge', -L * .16, tz + 10, -.5, .85], ['side_table', -L * .23, tz + 40, 0, .7], ['plant_small', L * .4, tz, 0, .8]]) { const k = kitPiece(name, sc); if (!k) continue; k.position.set(x, 26, z); k.rotation.y = turn; roof.add(k); } });
  }
  g.add(roof); g.userData.roof = roof;
  // the room: what is built in here; the furniture placed when the kit's file lands (and shown only close up)
  if (spec.room && !o.bare) {
    const room = new THREE.Group(); room.name = 'room'; room.userData.room = spec.room; room.userData.L = L; room.userData.W = W;
    if (spec.room === 'bath') {
      // the wet-wall utility hub: a partition between the wet room and the plant, the heat-pump water heater, the 200 A
      // panel, the radiant floor's manifold with its loops' copper tails
      const px = L / 2 - 150, pw = texBox(4, 240, W - 40, 'plaster'); pw.position.set(px, 26, 0); room.add(pw);
      const tank = new THREE.Mesh(shared('wh-tank', () => new THREE.CylinderGeometry(30, 30, 175, 24).translate(0, 87.5, 0)), FH.whMat ??= mat('#f4f2ec')); tank.position.set(px + 70, 26, -W / 2 + 60); tank.castShadow = tank.receiveShadow = true; room.add(tank);
      const cap = new THREE.Mesh(shared('wh-cap', () => new THREE.CylinderGeometry(31, 31, 14, 24).translate(0, 7, 0)), FH.rimMat ??= mat(P.charcoal)); cap.position.set(px + 70, 201, -W / 2 + 60); room.add(cap);
      const panel = pbox(60, 90, 14, FH.panelMat ??= mat('#8f8b84')); panel.position.set(L / 2 - 30, 120, W / 2 - 110); panel.rotation.y = -Math.PI / 2; room.add(panel);
      const mani = pbox(70, 10, 10, FH.copper ??= mat('#b5734a')); mani.position.set(px + 60, 70, -W / 2 + 140); room.add(mani);
      for (let k = 0; k < 5; k++) { const tl = pbox(3, 44, 3, FH.copper); tl.position.set(px + 32 + k * 14, 26, -W / 2 + 140); room.add(tl); }
    }
    if (spec.room === 'kitchen' && L > 900) { const bx = L / 2 - 210; for (const [w, d, x, z] of [[4, W - 40, bx, 0], [100, 4, bx + 160, -30]]) { const pw = texBox(w, 240, d, 'plaster'); pw.position.set(x, 26, z); room.add(pw); } }
    g.add(room); g.userData.room = room;
    lod(room, o.near ?? 5200);
    room.userData.short = L < 900; room.userData.stair = !!spec.stair;
    withKit(() => furnish(room));
  }
  return g;
}
/** A gable roof over a module L by W: two sloped cassettes with their thickness (in the cladding's tone), charcoal fascia
 * boards along the eaves and a ridge cap, ply gable ends under the slopes, its ridge along x. */
function gable(L, W, clad) {
  const g = new THREE.Group(), rise = W * .42, eave = 22, th = 18, len = L + 2 * eave;
  // (a standing-seam roof: charcoal over timber and charcoal homes, sage green over sage ones)
  const mt = clad === 'sage' ? (FH.gableSage3 ??= mat('#8c957a')) : clad === 'concrete' ? (FH.gableCo ??= mat(P.concreteDeep)) : (FH.gableCh2 ??= mat('#4b4946')), seamM = clad === 'sage' ? (FH.seamSage2 ??= mat('#6f7a5e')) : clad === 'concrete' ? (FH.seamCo ??= mat('#a5a199')) : (FH.seamCh ??= mat('#3a3836'));
  const half = W / 2 + eave, slope = Math.hypot(half, rise), ang = Math.atan2(rise, half);
  for (const sz of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(len, th, slope), mt); p.castShadow = p.receiveShadow = true;
    p.rotation.x = sz * ang; p.position.set(0, rise / 2 + th / 2, sz * half / 2); g.add(p);
    // its seams, every 45 cm up the slope
    for (let x = -len / 2 + 22; x < len / 2 - 10; x += 45) { const sm = new THREE.Mesh(shared(`seam${Math.round(slope)}`, () => new THREE.BoxGeometry(6, 6, slope - 6)), seamM); sm.castShadow = false; sm.receiveShadow = true; sm.rotation.x = sz * ang; sm.position.set(x, rise / 2 + th / 2 + Math.cos(ang) * (th / 2 + 2), sz * half / 2 - sz * Math.sin(ang) * (th / 2 + 2)); g.add(sm); }
    const fascia = pbox(len + 4, 16, 5, FH.rimMat ??= mat(P.charcoal)); fascia.position.set(0, -4, sz * (half + 1)); g.add(fascia);
  }
  const ridge = pbox(len + 6, 12, 22, FH.rimMat); ridge.position.y = rise + th - 4; g.add(ridge);
  const endMat = FH.gableEnd ??= texMat('ply');
  for (const sx of [-1, 1]) { const tri = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-W / 2, 0), new THREE.Vector2(W / 2, 0), new THREE.Vector2(0, rise - 6)]), { depth: 4, bevelEnabled: false }), endMat); tri.rotation.y = Math.PI / 2; tri.position.set(sx * (L / 2 - 2) - 2, 0, 0); tri.castShadow = tri.receiveShadow = true; g.add(tri); }
  const rim = pbox(L + 8, 8, W + 8, FH.rimMat); rim.position.y = -8; g.add(rim);
  return mergeStatic(g);
}
// ---- the homes a client can choose: modules (where each stands, its walls, its room), a porch; cm, the home's front +z.
// Every home has its bath core (the wet-wall utility hub: the one point its water, power and waste connect at); the
// Cabin is two modules, the Standard three, the Family four (one up), the Compound five (two up, one cantilevered).
const PRESETS = {
  cabin: { label: 'Cabin', modules: [
    { id: 'a', at: [0, 0, 210], size: [1200, H0, 420], clad: 'birch', front: 'bays', back: 'window', left: 'door', right: 'window', room: 'living', skylight: true },
    { id: 'b', at: [-300, 0, -210], size: [600, H0, 420], clad: 'charcoal', front: 'none', back: 'window', left: 'window', right: 'solid', room: 'bath' }],
    porch: { at: [-230, 572], size: [720, 290] } },
  standard: { label: 'Standard', modules: [
    { id: 'a', at: [0, 0, 210], size: [1200, H0, 420], clad: 'birch', front: 'bays', back: 'none', left: 'door', right: 'window', room: 'living', skylight: true },
    { id: 'b', at: [-300, 0, -210], size: [600, H0, 420], clad: 'charcoal', front: 'none', back: 'window', left: 'window', right: 'solid', room: 'bath' },
    { id: 'c', at: [300, 0, -210], size: [600, H0, 420], clad: 'sage', front: 'none', back: 'window', left: 'none', right: 'window', room: 'bedroom' }],
    porch: { at: [-230, 572], size: [720, 290] } },
  family: { label: 'Family', modules: [
    { id: 'a', at: [0, 0, 210], size: [1200, H0, 420], clad: 'birch', front: 'bays', back: 'none', left: 'door', right: 'window', room: 'living', terrace: true },
    { id: 'b', at: [-300, 0, -210], size: [600, H0, 420], clad: 'charcoal', front: 'none', back: 'window', left: 'window', right: 'solid', room: 'bath' },
    { id: 'c', at: [300, 0, -210], size: [600, H0, 420], clad: 'birch', front: 'none', back: 'window', left: 'none', right: 'window', room: 'kitchen', stair: true },
    { id: 'd', at: [170, H0 + B, 0], size: [1080, H0, 420], clad: 'charcoal', front: 'bays', back: 'window', left: 'solid', right: 'window', room: 'bedroom', skylight: true }],
    porch: { at: [-230, 572], size: [720, 290] } },
  compound: { label: 'Compound', modules: [
    { id: 'a', at: [0, 0, 210], size: [1200, H0, 420], clad: 'birch', front: 'bays', back: 'none', left: 'door', right: 'window', room: 'living' },
    { id: 'b', at: [-300, 0, -210], size: [600, H0, 420], clad: 'charcoal', front: 'none', back: 'window', left: 'window', right: 'solid', room: 'bath' },
    { id: 'c', at: [300, 0, -210], size: [600, H0, 420], clad: 'birch', front: 'none', back: 'window', left: 'none', right: 'window', room: 'kitchen', stair: true },
    { id: 'd', at: [360, H0 + B, 210], size: [1200, H0, 420], clad: 'charcoal', front: 'bays', back: 'window', left: 'solid', right: 'window', room: 'bedroom', skylight: true },
    { id: 'e', at: [-300, H0 + B, -210], size: [600, H0, 420], clad: 'sage', front: 'window', back: 'window', left: 'window', right: 'solid', room: 'bedroom' }],
    porch: { at: [-230, 572], size: [720, 290] } },
};
// a module's room by name, as the drawings letter it; a module's size in feet and inches
const ROOM_NAMES = { living: 'Living', kitchen: 'Kitchen', bath: 'Bath core', bedroom: 'Bedroom', study: 'Study', porch: 'Porch' };
function feet(cm) { const inch = Math.round(cm / 2.54), f = Math.floor(inch / 12), i = inch - f * 12; return `${f}′-${i}″`; }
/** The same in the sheet's units (the title block's switch): metric, in metres to the centimetre. */
function lengthOf(cm, metric) { return metric ? `${(cm / 100).toFixed(2)} m` : feet(cm); }
/** A floor's area in the sheet's units, from its sides in cm. */
function areaOf(a, b, metric) { return metric ? `${Math.round(a * b / 1e4)} m²` : `${Math.floor(a * b / 929.03)} sq ft`; }
const PRESET_IDS = ['cabin', 'standard', 'family', 'compound'];
/** What a choice of knobs builds: the preset's modules in the chosen cladding (mix: each its own) and roof (gable on the top modules). */
function homeSpec(pi, ci, ri) {
  const pr = PRESETS[PRESET_IDS[Math.max(0, Math.min(3, pi))]], clad = CLADS[Math.max(0, Math.min(3, ci))], gableOn = ri > 0;
  const top = Math.max(...pr.modules.map(m => m.at[1]));
  return { ...pr, key: `${pi}|${ci}|${ri}`, modules: pr.modules.map(m => ({ ...m, clad: clad === 'mix' ? m.clad : clad, roof: gableOn && m.at[1] === top ? 'gable' : 'flat', terrace: gableOn ? false : m.terrace })) };
}
/**
 * A home: its modules (each a group in the home, its rest place in userData.rest), the plinths under its ground modules,
 * its porch. o as moduleOf's. Returns { root, mods: [group…], plinths, porch }.
 */
function homeOf(spec, o) {
  o = o || {}; const root = new THREE.Group(), mods = [], plinths = [];
  root.name = 'home';
  for (const m of spec.modules) {
    const g = moduleOf(m, o); const rest = [m.at[0], m.at[1] + B, m.at[2]]; g.position.set(...rest); g.userData.rest = rest; root.add(g); mods.push(g);
    if (m.at[1] === 0) { const [L, , W] = m.size, pl = texBox(L - 40, B, W - 40, 'concrete'); pl.position.set(m.at[0], 0, m.at[2]); root.add(pl); plinths.push(pl); g.userData.plinth = pl; }
  }
  let porch = null;
  if (spec.porch && !o.noPorch) {
    porch = new THREE.Group(); const [px, pz] = spec.porch.at, [plw, pld] = spec.porch.size;
    for (let i = 0; i < 9; i++) { const b = texBox(plw, 6, pld / 9 - 2, 'plank'); b.position.set(0, 48, -pld / 2 + (i + .5) * pld / 9); porch.add(b); }
    porch.add(pbox(plw - 30, 48, pld - 30, P.charcoalDeep));
    for (let s = 0; s < 3; s++) { const st = texBox(170, 6, 32, 'plank'); st.position.set(-plw / 2 + 120, 12 + s * 15, pld / 2 + 70 - s * 30); porch.add(st); const rs = pbox(170, 12 + s * 15, 4, P.charcoalDeep); rs.position.set(-plw / 2 + 120, 0, pld / 2 + 56 - s * 30); porch.add(rs); }
    const bench = texBox(150, 5, 40, 'plank'); bench.position.set(plw / 2 - 110, 92, -pld / 2 + 40); porch.add(bench); for (const dx of [-60, 60]) { const lg = pbox(5, 40, 34, P.charcoal); lg.position.set(plw / 2 - 110 + dx, 54, -pld / 2 + 40); porch.add(lg); }
    mergeStatic(porch); porch.position.set(px, 0, pz); root.add(porch);
    if (o.lived) withKit(() => { for (const [name, x, z, turn, sc] of [['lounge', -plw * .1, 20, 2.7, .9], ['lounge', plw * .12, 40, -2.5, .9], ['side_table', plw * .01, 70, 0, .75], ['planter', plw * .4, pld * .3, 0, .8], ['plant_tall', -plw * .42, -pld * .28, 0, .7]]) { const k = kitPiece(name, sc); if (!k) continue; k.position.set(x, 54, z); k.rotation.y = turn; porch.add(k); } });
  }
  return { root, mods, plinths, porch };
}

// ---- the furniture: each room's pieces [piece, x, z, turn (rad), y above the floor, scale]; cm in the module's frame
const FURNISH = {
  living: [['rug_living', -250, 30], ['sofa', -250, -118], ['coffee_table', -250, 30, Math.PI / 2], ['lounge', -60, 70, -2.3], ['ottoman', -450, 60, .3], ['side_table', -420, -130], ['vase', -420, -130, 0, 55],
    ['plant_tall', -545, -140], ['pillows', -250, -110, 0, 44, .8], ['dining_table', 300, -10], ['dining_chair', 240, -85], ['dining_chair', 300, -85], ['dining_chair', 360, -85],
    ['dining_chair', 240, 65, Math.PI], ['dining_chair', 300, 65, Math.PI], ['dining_chair', 360, 65, Math.PI], ['pendant', 300, -10, 0, 150], ['vase', 300, -10, 0, 75, .7], ['plant_small', 535, 150]],
  kitchen: [['kitchen', 130, -160], ['fridge', 330, -158], ['island', 110, 20], ['bar_stool', 50, 95], ['bar_stool', 110, 95], ['bar_stool', 170, 95], ['bath', 560, -140, -Math.PI / 2], ['plant_small', -20, -165, 0, 90, .6]],
  bedroom: [['rug_bed', -210, 10], ['bed', -210, -85], ['side_table', -340, -160, 0, 0, .8], ['side_table', -80, -160, 0, 0, .8], ['vase', -340, -160, 0, 44, .6], ['wardrobe', 340, -160], ['desk', 80, 150, Math.PI], ['dining_chair', 80, 95],
    ['lounge', -440, 90, 2.2], ['plant_tall', 480, 120, 0, 0, .9], ['shelves', -500, -100], ['books', -500, -100, 0, 100, .6]],
  study: [['rug_bed', -150, 0], ['desk', -250, -150], ['dining_chair', -250, -100, Math.PI], ['shelves', -540, 0, Math.PI / 2], ['books', -540, 0, Math.PI / 2, 100, .6], ['lounge', 200, 60, -2.4], ['ottoman', 300, -40], ['plant_tall', 520, -150], ['bed', 330, -80, 0, 0, .9]],
  bath: [['bath', 0, -60], ['plant_small', 220, 120]],
  bath_s: [['bath', -230, -150], ['plant_small', -260, 120, 0, 0, .8]],
  kitchen_s: [['kitchen', -100, -160], ['fridge', 130, -158], ['island', -190, 10, 0, 0, .8], ['bar_stool', -245, 85], ['bar_stool', -175, 85], ['plant_small', 240, -150, 0, 90, .6]],
  bedroom_s: [['rug_bed', -60, 10], ['bed', -60, -85], ['side_table', -190, -160, 0, 0, .8], ['side_table', 70, -160, 0, 0, .8], ['vase', -190, -160, 0, 44, .6], ['wardrobe', 200, -160], ['plant_tall', 230, 120, 0, 0, .9]],
  porch: [['lounge', -120, 0, 2.6], ['side_table', 0, 30, 0, 0, .8], ['planter', 160, -100], ['plant_tall', -230, -110, 0, 0, .8]],
};
const KIT_COL = { skin_a: '#e0b899', skin_b: '#96694d', skin_c: '#c7946f', hair_a: '#564438', hair_b: '#96683f', hair_c: '#3a332e', vest: '#d99553', band: '#f6efdf', helmet: '#f9f5ea', shirt_a: '#98a0a5', shirt_b: '#c4bdad', work: '#666b72', denim: '#6d7d92', chino: '#c4b294', top_cream: '#efe6d4', top_rust: '#b97250', top_sage: '#9aa68c', foliage_l: '#84975c', foliage_m: '#687d47', foliage_d: '#4b6238', conifer: '#5d7550', conifer_d: '#465d3d', trunk: '#75604a', carpaint: '#bdbbb5', carpaint2: '#8f9499', grass: '#a6a86c', blade: '#7c8e6e', stone: '#d2ccbf', cab: '#f7f5f0', chassis: '#8f8b84', tank: '#dedbd4', tyre: '#6b6761', rim: '#e9e6df', trailer: '#b9b5ad', deck: '#e0ceaf', tint: '#a9b4b5', board: '#f1ece1', beacon: '#d9a658', linen: '#e6dfd2', sand: P.sand, white: P.white, birch: P.birch, oak: '#b99670', walnut: '#8a6a4c', charcoal: P.charcoal, steel: '#a3a29d', concrete: P.concrete, sage: P.sage, foliage: P.foliageDeep, terra: P.terra, rubber: '#33312f', black: '#2f2e2c', cream: '#ebe5d8', mast: '#efece6', jib: '#efece6', cable: '#5d5a56' };
function kitMat(name) {
  const n = String(name || '').replace(/\.\d+$/, '');
  if (n === 'glass') return FH.kitGlass ??= mat('#d4dcdc', { transparent: true, opacity: .3, depthWrite: false });
  if (n === 'lamp') return FH.kitLamp ??= glowMat('#fff0d2', .55);
  return mat(KIT_COL[n] ?? P.clay, { rough: .95 });
}
/** The kit's pieces by name, once its file has landed (cb at once when it has). */
function withKit(cb) {
  if (FH.kit) { cb(FH.kit); return; }
  FH.waiters.push(cb);
  if (FH.asked) return;
  FH.asked = true;
  MODELS.track(new Promise(done => {
    MODELS.load(ASSETS + 'models/kit.glb', m => {
      m.traverse(o => { if (o.isMesh) { o.userData.kitName = String(o.material?.name || '').replace(/\.\d+$/, ''); o.material = kitMat(o.userData.kitName); o.castShadow = true; o.receiveShadow = true; if (o.material.transparent) { o.castShadow = false; o.userData.noAO = true; } } });
      FH.kit = {}; for (const c of [...m.children]) { FH.kit[c.name] = c; c.visible = false; }
      const w = FH.waiters.splice(0); for (const f of w) { try { f(FH.kit); } catch (e) { console.warn('Fieldhouse kit:', e); } }
      done();
    });
  }));
}
/** A piece of the kit as a fresh copy (its meshes shared), in cm. */
function kitPiece(name, scale) {
  const src = FH.kit?.[name]; if (!src) return null;
  const o = src.clone(true); o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(100 * (scale ?? 1)); o.visible = true; return o;
}
function furnish(room) {
  const r = room.userData.room, list = (room.userData.short && FURNISH[r + '_s']) || FURNISH[r] || [];
  for (const [name, x, z, turn, yy, sc] of [...list, ...(room.userData.stair && room.userData.short ? [['stair', 104, 152]] : [])]) { const o = kitPiece(name, sc); if (!o) continue; o.position.set(x, 26 + (yy ?? 0), z); o.rotation.y = turn ?? 0; room.add(o); }
}
/**
 * Planted things from the kit, placed when its file lands: list of [piece, x, z, scale, turn, y]. Each is kept in
 * S.plants (with a phase) so a part may sway them a little on its clock; o.sway false leaves a kind still (shrubs, cars).
 */
function plantAt(g, list, S) {
  withKit(() => { for (const [name, x, z, sc, turn, y] of list) { const o = kitPiece(name, sc ?? 1); if (!o) continue; o.position.set(x, y ?? 0, z); o.rotation.y = turn ?? 0; if (/^(tree|conifer)/.test(name)) { const hold = lod(new THREE.Group(), 1e9, 1300); hold.add(o); g.add(hold); if (S) (S.plants ??= []).push({ o, ph: x * .013 + z * .007 }); } else g.add(o); } });   // (trees stay out of the close-ups: a crown would fill a detail's frame)
}
/** The plants' sway at time t (s): a slow lean of a degree, each at its own phase. */
function sway(S, t) { for (const pl of S.plants ?? []) { pl.o.rotation.z = .011 * Math.sin(t * .9 + pl.ph); pl.o.rotation.x = .008 * Math.sin(t * .7 + pl.ph * 1.7); } }
/** A piece drawn pale (a crane, a machine beside the house): its own tones lifted toward the paper. */
const GHOST = { glass: '#e3e8e7', rubber: '#8d8982', charcoal: '#bdb8ae', steel: '#f1eee7', concrete: '#e9e5dc', terra: P.terra, oak: '#e6d9c2', lamp: '#f6f1e6', white: '#f8f6f1', mast: '#ddd8cd', jib: '#ddd8cd', cable: '#8d8982' };
function ghost(o, cast) { o.traverse(m => { if (m.isMesh) { m.material = mat(GHOST[m.userData.kitName] ?? '#f4f1ea', { rough: 1 }); m.castShadow = !!cast; } }); return o; }

// ---- the ground of a drawing: contour lines over its panel of the sheet (turned 45° so its edges run with the
// sheet's, fading out toward them), pads cut out of them (world-square rectangles [x, z, w, d] in the drawing's own
// cm), gravel on each pad
function groundOf(o) {
  o = o || {}; const g = new THREE.Group(), [W, Hs] = LAYOUT.panel, w = W, d = Hs * 2, c = Math.SQRT1_2;
  // a point of the drawing (x, z) in the turned decal's own (u along the sheet's right, v along its down)
  const uv = (x, z) => [(x - z) * c, (x + z) * c];
  const polys = (o.pads ?? []).map(([x, z, pw, pd]) => { const a = pw / 2 + 20, b = pd / 2 + 20; return [[x - a, z - b], [x + a, z - b], [x + a, z + b], [x - a, z + b]].map(([X, Z]) => uv(X, Z)); });
  const ct = contours(w, d, { hills: o.hills, step: o.step ?? .22, polys, tilt: o.tilt ?? 1.1, ppu: o.ppu });
  ct.rotation.y = Math.PI / 4; g.add(lod(ct, 1e9, 1500));
  for (const [x, z, pw, pd, seed] of o.pads ?? []) { const s = o.lawn ? lawn(pw, pd, seed ?? 5) : stipple(pw, pd, { y: .4, dots: 520, seed: seed ?? 5 }); s.position.x += x; s.position.z += z; g.add(s); }
  return g;
}
/** A lawn: a soft rounded patch of pale green, flecked, lying on the paper (refs/1-neighbourhood, sheet-a's Live). */
function lawn(w, d, seed) {
  const r = rng(seed * 13 + 1);
  // (no slope offset on the print: seen at 30° it would draw the lawn over anything under ~11 cm on it, a bed, a stone)
  const lw = decal(w + 260, d + 260, (c, W, D) => {
    const cx = W / 2, cy = D / 2, n = 28, pts = [];
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, k = .86 + r() * .14; pts.push([cx + Math.cos(a) * W / 2 * k, cy + Math.sin(a) * D / 2 * k]); }
    c.beginPath(); pts.forEach(([x, y], i) => { const [px, py] = pts[(i + n - 1) % n]; i ? c.quadraticCurveTo(px, py, (x + px) / 2, (y + py) / 2) : c.moveTo(x, y); }); c.closePath();
    c.fillStyle = 'rgba(170, 182, 132, .86)'; c.fill(); c.lineWidth = 2.2; c.strokeStyle = 'rgba(104, 122, 78, .5)'; c.stroke();
    c.fillStyle = 'rgba(96, 120, 70, .26)'; for (let i = 0; i < W * D / 900; i++) { const x = r() * W, y = r() * D; c.fillRect(x, y, 2, 2); }
  }, { ppu: .9, y: .3, order: 1, lit: false });
  lw.material.polygonOffset = false; return lw;
}
/** Paper-white ink trees and white figures at [x, z, h, kind, seed] / [x, z, turn, pose]. */
// (modelled trees from the Blender kit since the opening's reference: round and bare kinds a broadleaf, pines a conifer,
// each by its seed; hAt: the ground's height under one, on a slope)
function treesAt(g, list, S, hAt) { plantAt(g, list.map(([x, z, h, kind, seed]) => { const sd = Math.abs(Math.round(seed ?? x + z)), pine = kind === 'pine'; return [pine ? ['conifer_a', 'conifer_b'][sd % 2] : ['tree_a', 'tree_b', 'tree_c'][sd % 3], x, z, h / (pine ? 760 : 700) * (kind === 'bare' ? .85 : 1), sd * 1.7, hAt ? hAt(x, z) : 0]; }), S ?? (g.userData.plantS ??= {})); }
/** People from the Blender kit (2026-12-01, in place of the look's white pins), standing where they are put: a list of
 * [piece, x, z, turn (0 looks along +x), y]; kept out of the close-ups. Returns their holders, in order. */
function peopleAt(g, list, o) {
  return list.map(([name, x, z, turn, y]) => { const h = new THREE.Group(); h.name = 'person'; h.position.set(x, y ?? 0, z); h.rotation.y = turn ?? 0; g.add(o?.near ? h : lod(h, 1e9, o?.min ?? 1400)); withKit(() => { const q = kitPiece(name, 1); if (q) h.add(q); }); return h; });
}
/** An underdamped spring's answer to a step, 0 → 1 with its overshoot (z damping, w rad/s). */
const stepR = (t, z, w) => t <= 0 ? 0 : 1 - Math.exp(-z * t) * (Math.cos(w * t) + z / w * Math.sin(w * t));
/** The angle on the sheet of a way along the ground (dx, dz), turned so words along it read left to right. */
function wayAngle(dx, dz) { const sx = (dx - dz) / SQ2, sy = (dx + dz) / (2 * SQ2); return sx >= 0 ? Math.atan2(-sy, sx) : Math.atan2(sy, -sx); }
/** The angle on the sheet of the drawing's -z (a row of modules, a line of stations): lettering turned to run along it. */
const ALONG_Z = Math.atan2(.35355, .70711);
/** The player eases a move between its keys by a smoothstep: its inverse, so a loop's value runs in true time. */
const unsmooth = (u) => .5 - Math.sin(Math.asin(1 - 2 * Math.max(0, Math.min(1, u))) / 3);
/** A channel's stop index from a knob's value (0 → 1 over n stops), and how far it is between two. */
const stopOf = (v, n) => Math.max(0, Math.min(n - 1, (v ?? 0) * (n - 1)));
// ==== the part's own code follows

// ==== the sheet itself (showcases/homes/PLAN.md): the hairline rules round each drawing's panel, registration ticks at
// their corners, the process line that carries a home from drawing to drawing (dashes and arrowheads, as the sheets
// draw movement), and where each drawing's heading stands for its station on the whole sheet. Everything lies on the
// paper; the panels are LAYOUT.sheet's (cm across, cm down the sheet), as wide and tall as LAYOUT.panel.
// Channels: clock (the ambient move: keeps the page drawing for the parts' own little motions), bp (the blueprint: the
// title block's CAD stamp turns the whole sheet Prussian blue with white linework, TUNE.bp).
// Anchors: head-<stage> (a drawing's heading), go-<stage> (where its process line arrives).
function build(p) {
  const root = new THREE.Group(), A = {};
  root.userData.anchors = A;
  const [W, H] = LAYOUT.panel, at = (sx, sy) => { const [x, z] = onSheet(sx, sy); return [x, 1, z]; };
  // where each drawing's heading stands for its station (its label is centred there), cm across from the panel's left
  // and down from its top: over the drawing's top left; under the panel for Set and Live, whose crane and village rise
  // to their panels' tops while the process line runs between the rows
  // (Design's further in from its panel's left, whose edge is the card's own on the whole sheet: its circle off the frame line)
  const HEAD = { design: [1700, 420], set: [1300, H + 640], live: [1300, H + 640] };
  const rules = [], ticks = [];
  for (const [id, [sx, sy]] of Object.entries(LAYOUT.sheet)) {
    const l = sx - W / 2, r = sx + W / 2, t = sy - H / 2, b = sy + H / 2;
    if (id !== 'block') rules.push(...segs([at(l, t), at(r, t), at(r, b), at(l, b), at(l, t)]));
    for (const [cx, cy, dx, dy] of [[l, t, 1, 1], [r, t, -1, 1], [r, b, -1, -1], [l, b, 1, -1]]) ticks.push(at(cx - dx * 120, cy), at(cx + dx * 120, cy), at(cx, cy - dy * 120), at(cx, cy + dy * 120));
    const [hx, hy] = HEAD[id] ?? [1300, 420];
    A[`head-${id}`] = at(l + hx, t + hy);
    A[`go-${id}`] = at(l + 260, b - 240);
    A[`exit-${id}`] = at(r - 600, sy + 920);
  }
  // (the sheet's rules, ticks and process line are the whole sheet's: inside a stage they would be stray marks)
  root.add(lod(solidLines(rules, { col: P.line, w: .8, opacity: .28 }), 1e9, 6500));
  root.add(lod(solidLines(ticks, { col: P.line, w: 1, opacity: .7 }), 1e9, 6500));
  // the process line: across each row from drawing to drawing, and from the top row's end back to the bottom row's start
  const S = LAYOUT.sheet, piece = (pts) => {
    const curve = new THREE.CatmullRomCurve3(pts.map(([sx, sy]) => new THREE.Vector3(...at(sx, sy))), false, 'centripetal', .5), n = Math.max(12, Math.round(curve.getLength() / 60)), seg = [];
    for (let i = 0; i < n; i++) seg.push(curve.getPointAt(i / n).toArray(), curve.getPointAt((i + 1) / n).toArray());
    root.add(lod(dotted(seg, { col: P.terra, w: 1.8, dash: 70, gap: 60, opacity: .8 }), 1e9, 6500));
    const e = curve.getPointAt(1), d = curve.getTangentAt(1); root.add(lod(arrowHead([e.x, 4, e.z], [d.x, d.z], P.terra, 4), 1e9, 6500));
  };
  const gap = (a, b, y) => piece([[S[a][0] + W / 2 - 380, y], [(S[a][0] + S[b][0]) / 2, y - 60], [S[b][0] - W / 2 + 380, y]]);
  gap('design', 'build', S.design[1] + H / 2 - 320); gap('build', 'move', S.build[1] + H / 2 - 320);
  piece([[S.move[0] - W / 2 + 900, S.move[1] + H / 2 + 120], [S.move[0] - W / 2 - 900, (S.move[1] + S.set[1]) / 2 + 40], [S.set[0] + W / 2 + 900, (S.move[1] + S.set[1]) / 2 + 200], [S.set[0] + W / 2 - 900, S.set[1] - H / 2 - 120]]);
  gap('set', 'live', S.set[1] + H / 2 - 320);
  // the sheet's title, printed in its last panel over the title block (far out only: close up, a stage's caption says it)
  const [bx, by] = LAYOUT.sheet.block, tp = at(bx - W / 2 + 300, by - H / 2 + 500);
  const title = lettering([
    { text: 'FIELDHOUSE HOMES', px: 15, weight: 600, col: P.terra, track: .3 },
    { text: 'A home, from drawing', px: 44, weight: 700, serif: true, col: '#3b382f', lh: 1.12 },
    { text: 'to doorstep.', px: 44, weight: 700, serif: true, col: '#3b382f', lh: 1.5 },
    { text: 'Designed with you, built in our factory in ten weeks,', px: 17, weight: 400, col: '#4a453f', lh: 1.45 },
    { text: 'trucked out on a flatbed, set by crane in a day.', px: 17, weight: 400, col: '#4a453f', lh: 1.45 },
    { text: 'Open any drawing, or take the guided tour.', px: 17, weight: 400, col: P.terra, lh: 1.45 },
  ], { scale: 9.5 });
  title.position.set(tp[0], 0, tp[2]); lod(title, 1e9, 9000); root.add(title);
  return root;
}

// the blueprint: the title block's stamp turns the whole sheet Prussian blue, its lines white (the look's ink pass)
function update(root, p, ch) { TUNE.bp = Math.max(0, Math.min(1, ch.bp ?? 0)); }

;return { build: typeof build === 'function' ? build : null, update: typeof update === 'function' ? update : null };
})();
if (!__components["sheet"].build) throw new Error("3D component \"sheet\" defines no function build(p, x).");
__components["studio"] = (function () {
// generated by showcases/homes/board/make-board.ts from kit.js and studio.js: change those, not this
const LAYOUT = {"sheet":{"design":[-7000,-2500],"build":[0,-2500],"move":[7000,-2500],"set":[-7000,2650],"live":[0,2650],"block":[7000,2650]},"panel":[6600,4800],"panels":{"design":[-8485,1414],"build":[-3536,-3536],"move":[1414,-8485],"set":[-1202,8697],"live":[3748,3748],"block":[8697,-1202]}};
// ==== Fieldhouse Homes: the kit every part of the board builds from (showcases/homes/board/kit.js). make-board.ts puts
// it in front of each part's own code, after LAYOUT (where each stage's drawing lies on the sheet), so the parts share one
// way of drawing a home: textures that keep their size in cm, walls with their openings, modules, the four homes a
// client can choose, the furniture from the model kit (showcases/homes/blender/kit.py), words printed on the sheet.
// What is heavy is made once for the page (globalThis.__fieldhouse): the textures, the kit's file. Units cm, y up.
const FH = globalThis.__fieldhouse ??= { tex: {}, tmats: {}, kit: null, asked: false, waiters: [] };
const ASSETS = __MEDIA + '';
const T = 16;   // a wall's thickness
const B = 30;   // the plinth the ground modules stand on
const H0 = 300; // a module's height, floor cassette to roof cassette

// ---- the fixed camera (yaw 45, pitch 30, orthographic): the sheet's own across and down, on the paper and in the air
const SQ2 = Math.SQRT2;
/** A point on the paper from where it is on the sheet: cm across (right), cm down. */
function onSheet(sx, sy) { return [(sx + 2 * sy) / SQ2, (2 * sy - sx) / SQ2]; }
/** The sheet's right and up as world directions (what faces the camera lies in their plane). */
const RIGHT = new THREE.Vector3(Math.SQRT1_2, 0, -Math.SQRT1_2), UPV = new THREE.Vector3(-.35355, .86603, -.35355), TOWARD = new THREE.Vector3(.61237, .5, .61237);
/** A point on a plane facing the camera through p: u cm right, v cm up (as the sheet reads). */
function faceAt(p, u, v, out = []) { out[0] = p[0] + RIGHT.x * u + UPV.x * v; out[1] = p[1] + RIGHT.y * u + UPV.y * v; out[2] = p[2] + RIGHT.z * u + UPV.z * v; return out; }

// ---- textures, generated once for the page: birch ply panels, planks, the roof membrane, concrete, plaster, film
function tex(kind) {
  if (FH.tex[kind]) return FH.tex[kind];
  const N = 512, cv = document.createElement('canvas'); cv.width = cv.height = N; const c = cv.getContext('2d'), r = rng(kind.length * 97 + 3);
  const base = { birch: '#b3875b', plank: '#ab8259', membrane: '#5a5754', concrete: '#cdcac3', plaster: '#f2eee6', floor: '#e6d2b0', film: '#f4f3ef', slab: '#dad6cd', ply: '#e9dcc3' }[kind] ?? '#e8e2d6';
  c.fillStyle = base; c.fillRect(0, 0, N, N);
  const grain = (a, n, len) => { for (let i = 0; i < n; i++) { c.strokeStyle = `rgba(120,85,45,${a * (.4 + r() * .6)})`; c.lineWidth = .6 + r() * 1.2; const x = r() * N, y = r() * N; c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + len * .3, y + (r() - .5) * 6, x + len * .7, y + (r() - .5) * 6, x + len, y + (r() - .5) * 4); c.stroke(); } };
  const speck = (n, dark, light) => { for (let i = 0; i < n; i++) { c.fillStyle = r() < .5 ? dark : light; const q = .8 + r() * 1.6; c.fillRect(r() * N, r() * N, q, q); } };
  if (kind === 'birch' || kind === 'floor' || kind === 'plank' || kind === 'ply') { c.save(); if (kind === 'birch') { c.translate(N, 0); c.rotate(Math.PI / 2); } grain(kind === 'ply' ? .1 : .16, 180, 160); c.restore(); }
  // (vertical timber boards, eight to the tile: each its own tone, a dark joint between, as the reference's cladding)
  if (kind === 'birch') { for (let b = 0; b < 8; b++) { const x0 = b * N / 8; c.fillStyle = r() < .5 ? `rgba(70,36,12,${.03 + r() * .13})` : `rgba(255,226,180,${.03 + r() * .12})`; c.fillRect(x0, 0, N / 8, N); c.fillStyle = 'rgba(58,32,14,.62)'; c.fillRect(x0, 0, 2.6, N); c.fillStyle = 'rgba(255,235,200,.16)'; c.fillRect(x0 + 2.6, 0, 1.4, N); } }
  if (kind === 'floor') { c.fillStyle = 'rgba(90,62,35,.32)'; for (let i = 0; i < 4; i++) c.fillRect(0, i * N / 4, N, 2); for (let i = 0; i < 4; i++) c.fillRect(((i * 0.37) % 1) * N, i * N / 4, 2, N / 4); }
  if (kind === 'plank') { c.fillStyle = 'rgba(60,36,16,.55)'; c.fillRect(0, 0, N, 4); c.fillStyle = `rgba(70,36,12,${.05 + r() * .1})`; c.fillRect(0, 0, N, N); }
  if (kind === 'membrane') speck(7000, 'rgba(20,18,16,.25)', 'rgba(255,255,255,.07)');
  if (kind === 'concrete' || kind === 'slab') speck(kind === 'slab' ? 5000 : 9000, 'rgba(90,85,78,.2)', 'rgba(255,255,255,.25)');
  if (kind === 'slab') { c.strokeStyle = 'rgba(90,85,78,.18)'; c.lineWidth = 1.5; c.strokeRect(0, 0, N, N); }
  if (kind === 'plaster') speck(2500, 'rgba(120,110,95,.08)', 'rgba(255,255,255,.2)');
  if (kind === 'film') { for (let i = 0; i < 40; i++) { c.strokeStyle = `rgba(150,150,150,${.05 + r() * .08})`; c.lineWidth = 1 + r() * 3; c.beginPath(); const y = r() * N; c.moveTo(0, y); c.bezierCurveTo(N * .3, y + (r() - .5) * 60, N * .6, y + (r() - .5) * 60, N, y + (r() - .5) * 30); c.stroke(); } }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  t.userData = { cm: { birch: 120, floor: 240, plank: 160, membrane: 200, concrete: 200, plaster: 200, film: 300, slab: 400, ply: 200 }[kind] ?? 200 };
  return FH.tex[kind] = t;
}
function texMat(kind, own) { const make = () => new THREE.MeshStandardMaterial({ color: '#ffffff', map: tex(kind), roughness: .92, metalness: 0, envMapIntensity: .3 }); if (own) return make(); return FH.tmats[kind] ??= make(); }
/** A box standing on y 0, centred on x and z, its texture (a kind, or a textured material) keeping its size in cm on every face. */
function texBox(w, h, d, kind, own) {
  const g = new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), mt = kind.isMaterial ? kind : texMat(kind, own), cm = mt.map?.userData?.cm ?? 200, uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) { const i = f * 4 + v; uv.setXY(i, uv.getX(i) * dims[f][0] / cm, uv.getY(i) * dims[f][1] / cm); }
  const m = new THREE.Mesh(g, mt); m.castShadow = m.receiveShadow = true; return m;
}
/** A plain box standing on y 0 in a material (made fresh: it is merged later). */
function pbox(w, h, d, mt) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), mt.isMaterial ? mt : mat(mt)); m.castShadow = m.receiveShadow = true; return m; }
/** An upholstered piece: a rounded slab standing on y 0. */
function soft(w, h, d, col, r) { return slab(w, h, d, col, { r: r ?? Math.min(w, d) * .12, b: Math.min(h, 8) * .5, bb: 1.5 }); }
function slash(x, y, z) { const s = 30; return [[x - s, y, z + s], [x + s, y, z - s]]; }
/** Solid lines (pairs of points) in screen pixels' width. */
function solidLines(pts, o) {
  const g = new LINES.LineSegmentsGeometry(); g.setPositions(pts.flat());
  const m = new LINES.LineMaterial({ color: o.col, linewidth: o.w, worldUnits: false, transparent: true, opacity: o.opacity ?? 1 }); m.userData.px = o.w;
  const l = new LINES.LineSegments2(g, m); l.userData.noInk = true; l.userData.noAO = true; l.castShadow = false; return l;
}
/** A polyline's points [[x, y, z]…] as segment pairs. */
function segs(pts) { const out = []; for (let i = 1; i < pts.length; i++) out.push(pts[i - 1], pts[i]); return out; }
/** A flat arrowhead lying on the paper at p, pointing along dir (x, z). */
function arrowHead(p, dir, col, s) {
  const d = new THREE.Vector3(dir[0], 0, dir[1]).normalize(), h = new THREE.Mesh(shared(`arrowhead${s ?? 1}`, () => new THREE.ConeGeometry(22 * (s ?? 1), 70 * (s ?? 1), 3)), mat(col ?? P.terra));
  h.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); h.position.set(p[0], p[1] ?? 5, p[2]); h.scale.z = .15; h.userData.noInk = true; h.castShadow = false; return h;
}

// ---- words printed on the sheet: a canvas facing the camera, as a drawing's lettering (never inked, never shadowed)
const FONT = '"Lesson Inter", Inter, -apple-system, "Helvetica Neue", Arial, sans-serif';
/**
 * Lines of lettering [{ text, px, weight, col, track, caps }…] as a sprite h cm tall per 100 canvas px; o.align left |
 * centre | right (where p is), o.base top | middle | bottom.
 */
function lettering(lines, o) {
  o = o || {}; const pad = 8, cv = document.createElement('canvas'), c = cv.getContext('2d'), S = 2;
  const font = (l) => `${l.weight ?? 400} ${l.px * S}px ${l.serif ? '"Lesson Serif", "Source Serif 4", Georgia, serif' : FONT}`;
  let W = 0, Hh = pad * 2 * S;
  for (const l of lines) { c.font = font(l); const t = l.caps ? l.text.toUpperCase() : l.text; l._w = c.measureText(t).width + (l.track ?? 0) * l.px * S * Math.max(0, t.length - 1); W = Math.max(W, l._w); Hh += l.px * S * (l.lh ?? 1.25); }
  cv.width = Math.ceil(W + pad * 2 * S); cv.height = Math.ceil(Hh);
  let y = pad * S;
  for (const l of lines) {
    c.font = font(l); c.fillStyle = l.col ?? P.ink; c.textBaseline = 'top';
    const t = l.caps ? l.text.toUpperCase() : l.text, x0 = o.align === 'center' ? (cv.width - l._w) / 2 : o.align === 'right' ? cv.width - pad * S - l._w : pad * S;
    if (l.track) { let x = x0; for (const ch of t) { c.fillText(ch, x, y); x += c.measureText(ch).width + l.track * l.px * S; } }
    else c.fillText(t, x0, y);
    y += l.px * S * (l.lh ?? 1.25);
  }
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthWrite: false, toneMapped: false, depthTest: o.depthTest ?? false }));
  const k = (o.scale ?? 1) / S; s.scale.set(cv.width * k, cv.height * k, 1);
  s.center.set(o.align === 'center' ? .5 : o.align === 'right' ? 1 : 0, o.base === 'bottom' ? 0 : o.base === 'middle' ? .5 : 1);
  if (o.turn) s.material.rotation = o.turn;
  s.userData.noInk = true; s.userData.noAO = true; s.userData.flat = true; s.renderOrder = o.order ?? 6; s.name = 'lettering';
  return s;
}

// ---- what is still is drawn as few meshes as can be: every mesh under root baked into one per material (and per
// whether it is inked, shadowed), in root's own space; what is marked keep (or moves) is left as it is
function mergeStatic(root) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), M = new THREE.Matrix4(), N3 = new THREE.Matrix3(), v = new THREE.Vector3();
  const bins = new Map(), drop = [];
  const take = (o, geo, Mw) => {
    const key = [o.material.uuid, o.userData.noInk ? 1 : 0, o.userData.noAO ? 1 : 0, o.castShadow ? 1 : 0, o.renderOrder].join('|');
    let b = bins.get(key); if (!b) bins.set(key, b = { m: o.material, o, pos: [], nor: [], uv: [] });
    const g = geo.index ? geo.toNonIndexed() : geo, P3 = g.attributes.position, NN = g.attributes.normal, UV = g.attributes.uv;
    M.multiplyMatrices(inv, Mw); N3.getNormalMatrix(M);
    for (let i = 0; i < P3.count; i++) {
      v.fromBufferAttribute(P3, i).applyMatrix4(M); b.pos.push(v.x, v.y, v.z);
      if (NN) { v.fromBufferAttribute(NN, i).applyMatrix3(N3).normalize(); b.nor.push(v.x, v.y, v.z); } else b.nor.push(0, 1, 0);
      if (UV) b.uv.push(UV.getX(i), UV.getY(i)); else b.uv.push(0, 0);
    }
  };
  root.traverse(o => {
    if (o === root || !o.isMesh || o.userData.keep || Array.isArray(o.material) || o.isSkinnedMesh) return;
    for (let p = o.parent; p && p !== root; p = p.parent) if (p.userData.keep) return;
    if (o.isInstancedMesh) { const I = new THREE.Matrix4(), W = new THREE.Matrix4(); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, I); take(o, o.geometry, W.multiplyMatrices(o.matrixWorld, I)); } }
    else take(o, o.geometry, o.matrixWorld);
    drop.push(o);
  });
  for (const o of drop) o.parent?.remove(o);
  for (const b of bins.values()) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, b.m); m.castShadow = b.o.castShadow; m.receiveShadow = b.o.receiveShadow; m.renderOrder = b.o.renderOrder; Object.assign(m.userData, { noInk: b.o.userData.noInk, noAO: b.o.userData.noAO, merged: true });
    root.add(m);
  }
  return root;
}

// ---- claddings: the four a client chooses from (the signature mix keeps each module's own)
const CLAD = { birch: P.birch, sage: '#82906e', charcoal: '#4a4845', concrete: P.concrete };
const CLADS = ['mix', 'birch', 'sage', 'charcoal'];
function cladMat(clad) {
  if (clad === 'birch') return FH.birchMat ??= texMat('birch', true);
  return FH['clad_' + clad] ??= mat(CLAD[clad] ?? P.birch, { own: true });
}

// a wall len long and h high along x, its outside facing +z: solid, glass (a glazed front with mullions), window (two
// windows), door (a glazed door and a window), bays (a sliding glazed door, a window and a second door between panels,
// the panels between them inset in the other material: charcoal in a timber wall, timber in a charcoal or sage one),
// frame (posts only: the room seen into), clad in its module's material;
// charcoal walls carry standing seams, sage walls board-and-batten; o.lit: the glass is a warm-lit pane (evening)
function wall(len, h, kind, clad, o) {
  o = o || {}; const g = new THREE.Group(), own = cladMat(clad);
  if (kind === 'frame') { const n = Math.max(1, Math.round(len / 270)); for (let i = 0; i <= n; i++) { const ps = pbox(7, h, 9, P.birchDeep); ps.position.set(-len / 2 + 3.5 + i * (len - 7) / n, 0, 0); g.add(ps); } const tb = pbox(len, 9, 9, P.birchDeep); tb.position.y = h - 9; g.add(tb); return g; }
  const inset = kind === 'bays' ? cladMat(clad === 'birch' ? 'charcoal' : 'birch') : null, insets = [];
  const open = kind === 'glass' ? [[-len / 2 + 30, len / 2 - 30, 20, h - 30]]
    : kind === 'bays' ? (len > 900 ? [[-len * .43, -len * .19, 0, h - 36], [-len * .07, len * .1, 72, h - 46], [len * .2, len * .42, 0, h - 36]] : [[-len * .3, len * .06, 0, h - 36]])
    : kind === 'door' ? [[-len * .3, len * .02, 0, h - 40], [len * .14, len * .36, 90, h - 50]]
    : kind === 'window' ? (len > 600 ? [[-len * .32, -len * .08, 80, h - 50], [len * .12, len * .36, 80, h - 50]] : [[-len * .22, len * .22, 90, h - 50]]) : [];
  let u = -len / 2;
  const piece = (u0, u1, y0, y1, mt = own) => {
    if (u1 - u0 < 1 || y1 - y0 < 1) return;
    const b = mt.map ? texBox(u1 - u0, y1 - y0, T, mt) : pbox(u1 - u0, y1 - y0, T, mt); b.position.set((u0 + u1) / 2, y0, 0); g.add(b);
    if (!o.bare) { const pl = texBox(u1 - u0, y1 - y0, 1, 'plaster'); pl.position.set((u0 + u1) / 2, y0, -T / 2 - .6); pl.castShadow = false; g.add(pl); }
  };
  for (const [i, [a, b, y0, y1]] of open.entries()) { const ins = inset && i > 0; if (ins) insets.push([u, a]); piece(u, a, 0, h, ins ? inset : own); piece(a, b, 0, y0); piece(a, b, y1, h); u = b; glazing(g, a, b, y0, y1, kind === 'glass' || (kind === 'bays' && y0 === 0), o); }
  piece(u, len / 2, 0, h);
  const rib = clad === 'charcoal' ? [16, 4, 3, '#3b3936'] : clad === 'sage' ? [30, 5, 2.5, '#768465'] : null;
  if (rib) {
    const [step, wv, dv, col] = rib, rm = FH['rib_' + col] ??= mat(col);
    for (let i = 0, n = Math.floor(len / step); i < n; i++) { const x = -len / 2 + step / 2 + i * step; if (open.some(([a, b]) => x > a - 6 && x < b + 6) || insets.some(([a, b]) => x > a && x < b)) continue; const r = pbox(wv, h, dv, rm); r.position.set(x, 0, T / 2 + dv / 2); g.add(r); }
  }
  return g;
}
// an opening: a charcoal frame set back in a reveal, a sill that sticks out, the glass (warm-lit for the evening when
// o.lit), mullions on a glazed wall
function glazing(g, a, b, y0, y1, mullions, o) {
  const pane = new THREE.Mesh(new THREE.BoxGeometry(b - a, y1 - y0, 1).translate(0, (y1 - y0) / 2, 0), o.lit ? (FH.litPane ??= glowMat('#f6c27a', .9)) : (FH.pane ??= mat('#eef2f1', { transparent: true, opacity: .1, depthWrite: false })));
  pane.position.set((a + b) / 2, y0, o.lit ? -6 : -2); pane.userData.noAO = true; pane.userData.noInk = true; pane.castShadow = false; if (!o.lit) pane.userData.pane = true; g.add(pane);
  const fm = FH.frameMat ??= mat(P.charcoal), fr = (x, y, w, h, d, z) => { const m = pbox(w, h, d ?? 5, fm); m.position.set(x, y, z ?? -2); g.add(m); };
  fr((a + b) / 2, y1 - 6, b - a, 6, 7); fr(a + 3, y0, 6, y1 - y0, 7); fr(b - 3, y0, 6, y1 - y0, 7);
  if (y0 > 5) { fr((a + b) / 2, y0, b - a, 3.5); fr((a + b) / 2, y0 - 2.5, b - a + 8, 2.5, T + 7, 3.5); }
  else fr((a + b) / 2, 0, b - a, 2.5, T + 2, 0);
  if (mullions) { const n = Math.max(b - a > 200 ? 2 : 1, Math.round((b - a) / 280)); for (let i = 1; i < n; i++) fr(a + (b - a) * i / n, y0, 3, y1 - y0); }
  if (!o.bare) for (const x of [a, b]) { const rv = texBox(1, y1 - y0, T, 'plaster'); rv.position.set(x, y0, 0); g.add(rv); }
}

/**
 * One module from the kit: its floor cassette, corner posts, four walls by kind, its roof (a flat cassette, a gable, or
 * none), the room inside (furnished when the kit's file lands). spec: { size [L, H, W], clad, front, back, left, right,
 * room, roof: 'flat' | 'gable' | 'none', skylight, terrace }; o.lit: lit windows; o.bare: no plaster or room (a far house).
 * The module's own pieces are merged; its roof and room stay apart (they move, and the room may be hidden far out).
 */
function moduleOf(spec, o) {
  o = o || {}; const g = new THREE.Group(), [L, H, W] = spec.size, clad = spec.clad ?? 'birch';
  g.name = spec.id ?? 'module'; g.userData.spec = spec;
  const body = new THREE.Group(); body.name = 'body';
  const fascia = FH.fasciaMat ??= mat('#4a4845');
  FH.floorEdge ??= mat(P.birchDeep);   // (the timber edge other pieces still use: beams, joists)
  const floor = pbox(L + 3, 24, W + 3, fascia); body.add(floor);
  if (!o.bare) { const top = texBox(L - 2 * T, 2, W - 2 * T, 'floor'); top.position.y = 24; body.add(top); }
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const post = pbox(T + 2, H - 24, T + 2, fascia); post.position.set(x * (L - T) / 2, 24, z * (W - T) / 2); body.add(post); }
  const sides = { front: [0, W / 2 - T / 2, 0, L], back: [0, -W / 2 + T / 2, Math.PI, L], left: [-L / 2 + T / 2, 0, -Math.PI / 2, W], right: [L / 2 - T / 2, 0, Math.PI / 2, W] };
  for (const [side, [x, z, ry, len]] of Object.entries(sides)) {
    const kind = spec[side]; if (!kind || kind === 'none' || kind === 'layers') continue;
    const w = wall(len - 2 * T, H - 24, kind, clad, o); w.position.set(x, 24, z); w.rotation.y = ry; body.add(w);
  }
  // a downpipe down the back corner
  const dp = pbox(8, H + 10, 8, FH.frameMat ??= mat(P.charcoal)); dp.position.set(L / 2 - 14, 0, -W / 2 - 6); body.add(dp);
  g.add(mergeStatic(body));
  // the roof: a flat cassette (a concrete-grey membrane inside a charcoal rim), or a gable over the module
  const roof = new THREE.Group(); roof.name = 'roof'; roof.position.y = H;
  if (spec.roof === 'gable') roof.add(gable(L, W, clad));
  else if (spec.roof !== 'none') {
    const rim = pbox(L + 8, 20, W + 8, FH.rimMat ??= mat(P.charcoal)); roof.add(rim);
    const deck = texBox(L - 22, 2, W - 22, 'membrane'); deck.position.y = 20; roof.add(deck);
    if (spec.skylight) { const sk = pbox(120, 14, 90, FH.rimMat); sk.position.set(-L * .2, 20, 0); roof.add(sk); const gl = pbox(104, 2, 74, FH.skyGlass ??= mat('#c9d4d4')); gl.position.set(-L * .2, 34, 0); roof.add(gl); }
    roof.add(Object.assign(rod([L * .3, 20, -W * .25], [L * .3, 50, -W * .25], 5, P.charcoal), {}));
    if (spec.terrace) {
      const tz = W / 2 - 100;
      for (let i = 0; i < 8; i++) { const b = texBox(L - 60, 4, 19, 'plank'); b.position.set(0, 22, tz - 76 + i * 21.5); roof.add(b); }
      const rail = new THREE.Mesh(new THREE.BoxGeometry(L - 50, 95, 1.5).translate(0, 47.5, 0), FH.pane ??= mat('#eef2f1', { transparent: true, opacity: .1, depthWrite: false })); rail.position.set(0, 26, W / 2 - 8); rail.userData.noAO = true; rail.userData.noInk = true; rail.castShadow = false; roof.add(rail);
      const cap = pbox(L - 50, 3, 4, FH.rimMat); cap.position.set(0, 121, W / 2 - 8); roof.add(cap); for (let i = 0; i <= 4; i++) { const ps = pbox(3, 95, 3, FH.rimMat); ps.position.set(-(L - 50) / 2 + i * (L - 50) / 4, 26, W / 2 - 8); roof.add(ps); }
      roof.userData.terrace = true;
    }
    mergeStatic(roof);
    if (spec.terrace && o.lived) withKit(() => { const tz = W / 2 - 100; for (const [name, x, z, turn, sc] of [['lounge', -L * .3, tz - 20, .5, .85], ['lounge', -L * .16, tz + 10, -.5, .85], ['side_table', -L * .23, tz + 40, 0, .7], ['plant_small', L * .4, tz, 0, .8]]) { const k = kitPiece(name, sc); if (!k) continue; k.position.set(x, 26, z); k.rotation.y = turn; roof.add(k); } });
  }
  g.add(roof); g.userData.roof = roof;
  // the room: what is built in here; the furniture placed when the kit's file lands (and shown only close up)
  if (spec.room && !o.bare) {
    const room = new THREE.Group(); room.name = 'room'; room.userData.room = spec.room; room.userData.L = L; room.userData.W = W;
    if (spec.room === 'bath') {
      // the wet-wall utility hub: a partition between the wet room and the plant, the heat-pump water heater, the 200 A
      // panel, the radiant floor's manifold with its loops' copper tails
      const px = L / 2 - 150, pw = texBox(4, 240, W - 40, 'plaster'); pw.position.set(px, 26, 0); room.add(pw);
      const tank = new THREE.Mesh(shared('wh-tank', () => new THREE.CylinderGeometry(30, 30, 175, 24).translate(0, 87.5, 0)), FH.whMat ??= mat('#f4f2ec')); tank.position.set(px + 70, 26, -W / 2 + 60); tank.castShadow = tank.receiveShadow = true; room.add(tank);
      const cap = new THREE.Mesh(shared('wh-cap', () => new THREE.CylinderGeometry(31, 31, 14, 24).translate(0, 7, 0)), FH.rimMat ??= mat(P.charcoal)); cap.position.set(px + 70, 201, -W / 2 + 60); room.add(cap);
      const panel = pbox(60, 90, 14, FH.panelMat ??= mat('#8f8b84')); panel.position.set(L / 2 - 30, 120, W / 2 - 110); panel.rotation.y = -Math.PI / 2; room.add(panel);
      const mani = pbox(70, 10, 10, FH.copper ??= mat('#b5734a')); mani.position.set(px + 60, 70, -W / 2 + 140); room.add(mani);
      for (let k = 0; k < 5; k++) { const tl = pbox(3, 44, 3, FH.copper); tl.position.set(px + 32 + k * 14, 26, -W / 2 + 140); room.add(tl); }
    }
    if (spec.room === 'kitchen' && L > 900) { const bx = L / 2 - 210; for (const [w, d, x, z] of [[4, W - 40, bx, 0], [100, 4, bx + 160, -30]]) { const pw = texBox(w, 240, d, 'plaster'); pw.position.set(x, 26, z); room.add(pw); } }
    g.add(room); g.userData.room = room;
    lod(room, o.near ?? 5200);
    room.userData.short = L < 900; room.userData.stair = !!spec.stair;
    withKit(() => furnish(room));
  }
  return g;
}
/** A gable roof over a module L by W: two sloped cassettes with their thickness (in the cladding's tone), charcoal fascia
 * boards along the eaves and a ridge cap, ply gable ends under the slopes, its ridge along x. */
function gable(L, W, clad) {
  const g = new THREE.Group(), rise = W * .42, eave = 22, th = 18, len = L + 2 * eave;
  // (a standing-seam roof: charcoal over timber and charcoal homes, sage green over sage ones)
  const mt = clad === 'sage' ? (FH.gableSage3 ??= mat('#8c957a')) : clad === 'concrete' ? (FH.gableCo ??= mat(P.concreteDeep)) : (FH.gableCh2 ??= mat('#4b4946')), seamM = clad === 'sage' ? (FH.seamSage2 ??= mat('#6f7a5e')) : clad === 'concrete' ? (FH.seamCo ??= mat('#a5a199')) : (FH.seamCh ??= mat('#3a3836'));
  const half = W / 2 + eave, slope = Math.hypot(half, rise), ang = Math.atan2(rise, half);
  for (const sz of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(len, th, slope), mt); p.castShadow = p.receiveShadow = true;
    p.rotation.x = sz * ang; p.position.set(0, rise / 2 + th / 2, sz * half / 2); g.add(p);
    // its seams, every 45 cm up the slope
    for (let x = -len / 2 + 22; x < len / 2 - 10; x += 45) { const sm = new THREE.Mesh(shared(`seam${Math.round(slope)}`, () => new THREE.BoxGeometry(6, 6, slope - 6)), seamM); sm.castShadow = false; sm.receiveShadow = true; sm.rotation.x = sz * ang; sm.position.set(x, rise / 2 + th / 2 + Math.cos(ang) * (th / 2 + 2), sz * half / 2 - sz * Math.sin(ang) * (th / 2 + 2)); g.add(sm); }
    const fascia = pbox(len + 4, 16, 5, FH.rimMat ??= mat(P.charcoal)); fascia.position.set(0, -4, sz * (half + 1)); g.add(fascia);
  }
  const ridge = pbox(len + 6, 12, 22, FH.rimMat); ridge.position.y = rise + th - 4; g.add(ridge);
  const endMat = FH.gableEnd ??= texMat('ply');
  for (const sx of [-1, 1]) { const tri = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-W / 2, 0), new THREE.Vector2(W / 2, 0), new THREE.Vector2(0, rise - 6)]), { depth: 4, bevelEnabled: false }), endMat); tri.rotation.y = Math.PI / 2; tri.position.set(sx * (L / 2 - 2) - 2, 0, 0); tri.castShadow = tri.receiveShadow = true; g.add(tri); }
  const rim = pbox(L + 8, 8, W + 8, FH.rimMat); rim.position.y = -8; g.add(rim);
  return mergeStatic(g);
}
// ---- the homes a client can choose: modules (where each stands, its walls, its room), a porch; cm, the home's front +z.
// Every home has its bath core (the wet-wall utility hub: the one point its water, power and waste connect at); the
// Cabin is two modules, the Standard three, the Family four (one up), the Compound five (two up, one cantilevered).
const PRESETS = {
  cabin: { label: 'Cabin', modules: [
    { id: 'a', at: [0, 0, 210], size: [1200, H0, 420], clad: 'birch', front: 'bays', back: 'window', left: 'door', right: 'window', room: 'living', skylight: true },
    { id: 'b', at: [-300, 0, -210], size: [600, H0, 420], clad: 'charcoal', front: 'none', back: 'window', left: 'window', right: 'solid', room: 'bath' }],
    porch: { at: [-230, 572], size: [720, 290] } },
  standard: { label: 'Standard', modules: [
    { id: 'a', at: [0, 0, 210], size: [1200, H0, 420], clad: 'birch', front: 'bays', back: 'none', left: 'door', right: 'window', room: 'living', skylight: true },
    { id: 'b', at: [-300, 0, -210], size: [600, H0, 420], clad: 'charcoal', front: 'none', back: 'window', left: 'window', right: 'solid', room: 'bath' },
    { id: 'c', at: [300, 0, -210], size: [600, H0, 420], clad: 'sage', front: 'none', back: 'window', left: 'none', right: 'window', room: 'bedroom' }],
    porch: { at: [-230, 572], size: [720, 290] } },
  family: { label: 'Family', modules: [
    { id: 'a', at: [0, 0, 210], size: [1200, H0, 420], clad: 'birch', front: 'bays', back: 'none', left: 'door', right: 'window', room: 'living', terrace: true },
    { id: 'b', at: [-300, 0, -210], size: [600, H0, 420], clad: 'charcoal', front: 'none', back: 'window', left: 'window', right: 'solid', room: 'bath' },
    { id: 'c', at: [300, 0, -210], size: [600, H0, 420], clad: 'birch', front: 'none', back: 'window', left: 'none', right: 'window', room: 'kitchen', stair: true },
    { id: 'd', at: [170, H0 + B, 0], size: [1080, H0, 420], clad: 'charcoal', front: 'bays', back: 'window', left: 'solid', right: 'window', room: 'bedroom', skylight: true }],
    porch: { at: [-230, 572], size: [720, 290] } },
  compound: { label: 'Compound', modules: [
    { id: 'a', at: [0, 0, 210], size: [1200, H0, 420], clad: 'birch', front: 'bays', back: 'none', left: 'door', right: 'window', room: 'living' },
    { id: 'b', at: [-300, 0, -210], size: [600, H0, 420], clad: 'charcoal', front: 'none', back: 'window', left: 'window', right: 'solid', room: 'bath' },
    { id: 'c', at: [300, 0, -210], size: [600, H0, 420], clad: 'birch', front: 'none', back: 'window', left: 'none', right: 'window', room: 'kitchen', stair: true },
    { id: 'd', at: [360, H0 + B, 210], size: [1200, H0, 420], clad: 'charcoal', front: 'bays', back: 'window', left: 'solid', right: 'window', room: 'bedroom', skylight: true },
    { id: 'e', at: [-300, H0 + B, -210], size: [600, H0, 420], clad: 'sage', front: 'window', back: 'window', left: 'window', right: 'solid', room: 'bedroom' }],
    porch: { at: [-230, 572], size: [720, 290] } },
};
// a module's room by name, as the drawings letter it; a module's size in feet and inches
const ROOM_NAMES = { living: 'Living', kitchen: 'Kitchen', bath: 'Bath core', bedroom: 'Bedroom', study: 'Study', porch: 'Porch' };
function feet(cm) { const inch = Math.round(cm / 2.54), f = Math.floor(inch / 12), i = inch - f * 12; return `${f}′-${i}″`; }
/** The same in the sheet's units (the title block's switch): metric, in metres to the centimetre. */
function lengthOf(cm, metric) { return metric ? `${(cm / 100).toFixed(2)} m` : feet(cm); }
/** A floor's area in the sheet's units, from its sides in cm. */
function areaOf(a, b, metric) { return metric ? `${Math.round(a * b / 1e4)} m²` : `${Math.floor(a * b / 929.03)} sq ft`; }
const PRESET_IDS = ['cabin', 'standard', 'family', 'compound'];
/** What a choice of knobs builds: the preset's modules in the chosen cladding (mix: each its own) and roof (gable on the top modules). */
function homeSpec(pi, ci, ri) {
  const pr = PRESETS[PRESET_IDS[Math.max(0, Math.min(3, pi))]], clad = CLADS[Math.max(0, Math.min(3, ci))], gableOn = ri > 0;
  const top = Math.max(...pr.modules.map(m => m.at[1]));
  return { ...pr, key: `${pi}|${ci}|${ri}`, modules: pr.modules.map(m => ({ ...m, clad: clad === 'mix' ? m.clad : clad, roof: gableOn && m.at[1] === top ? 'gable' : 'flat', terrace: gableOn ? false : m.terrace })) };
}
/**
 * A home: its modules (each a group in the home, its rest place in userData.rest), the plinths under its ground modules,
 * its porch. o as moduleOf's. Returns { root, mods: [group…], plinths, porch }.
 */
function homeOf(spec, o) {
  o = o || {}; const root = new THREE.Group(), mods = [], plinths = [];
  root.name = 'home';
  for (const m of spec.modules) {
    const g = moduleOf(m, o); const rest = [m.at[0], m.at[1] + B, m.at[2]]; g.position.set(...rest); g.userData.rest = rest; root.add(g); mods.push(g);
    if (m.at[1] === 0) { const [L, , W] = m.size, pl = texBox(L - 40, B, W - 40, 'concrete'); pl.position.set(m.at[0], 0, m.at[2]); root.add(pl); plinths.push(pl); g.userData.plinth = pl; }
  }
  let porch = null;
  if (spec.porch && !o.noPorch) {
    porch = new THREE.Group(); const [px, pz] = spec.porch.at, [plw, pld] = spec.porch.size;
    for (let i = 0; i < 9; i++) { const b = texBox(plw, 6, pld / 9 - 2, 'plank'); b.position.set(0, 48, -pld / 2 + (i + .5) * pld / 9); porch.add(b); }
    porch.add(pbox(plw - 30, 48, pld - 30, P.charcoalDeep));
    for (let s = 0; s < 3; s++) { const st = texBox(170, 6, 32, 'plank'); st.position.set(-plw / 2 + 120, 12 + s * 15, pld / 2 + 70 - s * 30); porch.add(st); const rs = pbox(170, 12 + s * 15, 4, P.charcoalDeep); rs.position.set(-plw / 2 + 120, 0, pld / 2 + 56 - s * 30); porch.add(rs); }
    const bench = texBox(150, 5, 40, 'plank'); bench.position.set(plw / 2 - 110, 92, -pld / 2 + 40); porch.add(bench); for (const dx of [-60, 60]) { const lg = pbox(5, 40, 34, P.charcoal); lg.position.set(plw / 2 - 110 + dx, 54, -pld / 2 + 40); porch.add(lg); }
    mergeStatic(porch); porch.position.set(px, 0, pz); root.add(porch);
    if (o.lived) withKit(() => { for (const [name, x, z, turn, sc] of [['lounge', -plw * .1, 20, 2.7, .9], ['lounge', plw * .12, 40, -2.5, .9], ['side_table', plw * .01, 70, 0, .75], ['planter', plw * .4, pld * .3, 0, .8], ['plant_tall', -plw * .42, -pld * .28, 0, .7]]) { const k = kitPiece(name, sc); if (!k) continue; k.position.set(x, 54, z); k.rotation.y = turn; porch.add(k); } });
  }
  return { root, mods, plinths, porch };
}

// ---- the furniture: each room's pieces [piece, x, z, turn (rad), y above the floor, scale]; cm in the module's frame
const FURNISH = {
  living: [['rug_living', -250, 30], ['sofa', -250, -118], ['coffee_table', -250, 30, Math.PI / 2], ['lounge', -60, 70, -2.3], ['ottoman', -450, 60, .3], ['side_table', -420, -130], ['vase', -420, -130, 0, 55],
    ['plant_tall', -545, -140], ['pillows', -250, -110, 0, 44, .8], ['dining_table', 300, -10], ['dining_chair', 240, -85], ['dining_chair', 300, -85], ['dining_chair', 360, -85],
    ['dining_chair', 240, 65, Math.PI], ['dining_chair', 300, 65, Math.PI], ['dining_chair', 360, 65, Math.PI], ['pendant', 300, -10, 0, 150], ['vase', 300, -10, 0, 75, .7], ['plant_small', 535, 150]],
  kitchen: [['kitchen', 130, -160], ['fridge', 330, -158], ['island', 110, 20], ['bar_stool', 50, 95], ['bar_stool', 110, 95], ['bar_stool', 170, 95], ['bath', 560, -140, -Math.PI / 2], ['plant_small', -20, -165, 0, 90, .6]],
  bedroom: [['rug_bed', -210, 10], ['bed', -210, -85], ['side_table', -340, -160, 0, 0, .8], ['side_table', -80, -160, 0, 0, .8], ['vase', -340, -160, 0, 44, .6], ['wardrobe', 340, -160], ['desk', 80, 150, Math.PI], ['dining_chair', 80, 95],
    ['lounge', -440, 90, 2.2], ['plant_tall', 480, 120, 0, 0, .9], ['shelves', -500, -100], ['books', -500, -100, 0, 100, .6]],
  study: [['rug_bed', -150, 0], ['desk', -250, -150], ['dining_chair', -250, -100, Math.PI], ['shelves', -540, 0, Math.PI / 2], ['books', -540, 0, Math.PI / 2, 100, .6], ['lounge', 200, 60, -2.4], ['ottoman', 300, -40], ['plant_tall', 520, -150], ['bed', 330, -80, 0, 0, .9]],
  bath: [['bath', 0, -60], ['plant_small', 220, 120]],
  bath_s: [['bath', -230, -150], ['plant_small', -260, 120, 0, 0, .8]],
  kitchen_s: [['kitchen', -100, -160], ['fridge', 130, -158], ['island', -190, 10, 0, 0, .8], ['bar_stool', -245, 85], ['bar_stool', -175, 85], ['plant_small', 240, -150, 0, 90, .6]],
  bedroom_s: [['rug_bed', -60, 10], ['bed', -60, -85], ['side_table', -190, -160, 0, 0, .8], ['side_table', 70, -160, 0, 0, .8], ['vase', -190, -160, 0, 44, .6], ['wardrobe', 200, -160], ['plant_tall', 230, 120, 0, 0, .9]],
  porch: [['lounge', -120, 0, 2.6], ['side_table', 0, 30, 0, 0, .8], ['planter', 160, -100], ['plant_tall', -230, -110, 0, 0, .8]],
};
const KIT_COL = { skin_a: '#e0b899', skin_b: '#96694d', skin_c: '#c7946f', hair_a: '#564438', hair_b: '#96683f', hair_c: '#3a332e', vest: '#d99553', band: '#f6efdf', helmet: '#f9f5ea', shirt_a: '#98a0a5', shirt_b: '#c4bdad', work: '#666b72', denim: '#6d7d92', chino: '#c4b294', top_cream: '#efe6d4', top_rust: '#b97250', top_sage: '#9aa68c', foliage_l: '#84975c', foliage_m: '#687d47', foliage_d: '#4b6238', conifer: '#5d7550', conifer_d: '#465d3d', trunk: '#75604a', carpaint: '#bdbbb5', carpaint2: '#8f9499', grass: '#a6a86c', blade: '#7c8e6e', stone: '#d2ccbf', cab: '#f7f5f0', chassis: '#8f8b84', tank: '#dedbd4', tyre: '#6b6761', rim: '#e9e6df', trailer: '#b9b5ad', deck: '#e0ceaf', tint: '#a9b4b5', board: '#f1ece1', beacon: '#d9a658', linen: '#e6dfd2', sand: P.sand, white: P.white, birch: P.birch, oak: '#b99670', walnut: '#8a6a4c', charcoal: P.charcoal, steel: '#a3a29d', concrete: P.concrete, sage: P.sage, foliage: P.foliageDeep, terra: P.terra, rubber: '#33312f', black: '#2f2e2c', cream: '#ebe5d8', mast: '#efece6', jib: '#efece6', cable: '#5d5a56' };
function kitMat(name) {
  const n = String(name || '').replace(/\.\d+$/, '');
  if (n === 'glass') return FH.kitGlass ??= mat('#d4dcdc', { transparent: true, opacity: .3, depthWrite: false });
  if (n === 'lamp') return FH.kitLamp ??= glowMat('#fff0d2', .55);
  return mat(KIT_COL[n] ?? P.clay, { rough: .95 });
}
/** The kit's pieces by name, once its file has landed (cb at once when it has). */
function withKit(cb) {
  if (FH.kit) { cb(FH.kit); return; }
  FH.waiters.push(cb);
  if (FH.asked) return;
  FH.asked = true;
  MODELS.track(new Promise(done => {
    MODELS.load(ASSETS + 'models/kit.glb', m => {
      m.traverse(o => { if (o.isMesh) { o.userData.kitName = String(o.material?.name || '').replace(/\.\d+$/, ''); o.material = kitMat(o.userData.kitName); o.castShadow = true; o.receiveShadow = true; if (o.material.transparent) { o.castShadow = false; o.userData.noAO = true; } } });
      FH.kit = {}; for (const c of [...m.children]) { FH.kit[c.name] = c; c.visible = false; }
      const w = FH.waiters.splice(0); for (const f of w) { try { f(FH.kit); } catch (e) { console.warn('Fieldhouse kit:', e); } }
      done();
    });
  }));
}
/** A piece of the kit as a fresh copy (its meshes shared), in cm. */
function kitPiece(name, scale) {
  const src = FH.kit?.[name]; if (!src) return null;
  const o = src.clone(true); o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(100 * (scale ?? 1)); o.visible = true; return o;
}
function furnish(room) {
  const r = room.userData.room, list = (room.userData.short && FURNISH[r + '_s']) || FURNISH[r] || [];
  for (const [name, x, z, turn, yy, sc] of [...list, ...(room.userData.stair && room.userData.short ? [['stair', 104, 152]] : [])]) { const o = kitPiece(name, sc); if (!o) continue; o.position.set(x, 26 + (yy ?? 0), z); o.rotation.y = turn ?? 0; room.add(o); }
}
/**
 * Planted things from the kit, placed when its file lands: list of [piece, x, z, scale, turn, y]. Each is kept in
 * S.plants (with a phase) so a part may sway them a little on its clock; o.sway false leaves a kind still (shrubs, cars).
 */
function plantAt(g, list, S) {
  withKit(() => { for (const [name, x, z, sc, turn, y] of list) { const o = kitPiece(name, sc ?? 1); if (!o) continue; o.position.set(x, y ?? 0, z); o.rotation.y = turn ?? 0; if (/^(tree|conifer)/.test(name)) { const hold = lod(new THREE.Group(), 1e9, 1300); hold.add(o); g.add(hold); if (S) (S.plants ??= []).push({ o, ph: x * .013 + z * .007 }); } else g.add(o); } });   // (trees stay out of the close-ups: a crown would fill a detail's frame)
}
/** The plants' sway at time t (s): a slow lean of a degree, each at its own phase. */
function sway(S, t) { for (const pl of S.plants ?? []) { pl.o.rotation.z = .011 * Math.sin(t * .9 + pl.ph); pl.o.rotation.x = .008 * Math.sin(t * .7 + pl.ph * 1.7); } }
/** A piece drawn pale (a crane, a machine beside the house): its own tones lifted toward the paper. */
const GHOST = { glass: '#e3e8e7', rubber: '#8d8982', charcoal: '#bdb8ae', steel: '#f1eee7', concrete: '#e9e5dc', terra: P.terra, oak: '#e6d9c2', lamp: '#f6f1e6', white: '#f8f6f1', mast: '#ddd8cd', jib: '#ddd8cd', cable: '#8d8982' };
function ghost(o, cast) { o.traverse(m => { if (m.isMesh) { m.material = mat(GHOST[m.userData.kitName] ?? '#f4f1ea', { rough: 1 }); m.castShadow = !!cast; } }); return o; }

// ---- the ground of a drawing: contour lines over its panel of the sheet (turned 45° so its edges run with the
// sheet's, fading out toward them), pads cut out of them (world-square rectangles [x, z, w, d] in the drawing's own
// cm), gravel on each pad
function groundOf(o) {
  o = o || {}; const g = new THREE.Group(), [W, Hs] = LAYOUT.panel, w = W, d = Hs * 2, c = Math.SQRT1_2;
  // a point of the drawing (x, z) in the turned decal's own (u along the sheet's right, v along its down)
  const uv = (x, z) => [(x - z) * c, (x + z) * c];
  const polys = (o.pads ?? []).map(([x, z, pw, pd]) => { const a = pw / 2 + 20, b = pd / 2 + 20; return [[x - a, z - b], [x + a, z - b], [x + a, z + b], [x - a, z + b]].map(([X, Z]) => uv(X, Z)); });
  const ct = contours(w, d, { hills: o.hills, step: o.step ?? .22, polys, tilt: o.tilt ?? 1.1, ppu: o.ppu });
  ct.rotation.y = Math.PI / 4; g.add(lod(ct, 1e9, 1500));
  for (const [x, z, pw, pd, seed] of o.pads ?? []) { const s = o.lawn ? lawn(pw, pd, seed ?? 5) : stipple(pw, pd, { y: .4, dots: 520, seed: seed ?? 5 }); s.position.x += x; s.position.z += z; g.add(s); }
  return g;
}
/** A lawn: a soft rounded patch of pale green, flecked, lying on the paper (refs/1-neighbourhood, sheet-a's Live). */
function lawn(w, d, seed) {
  const r = rng(seed * 13 + 1);
  // (no slope offset on the print: seen at 30° it would draw the lawn over anything under ~11 cm on it, a bed, a stone)
  const lw = decal(w + 260, d + 260, (c, W, D) => {
    const cx = W / 2, cy = D / 2, n = 28, pts = [];
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, k = .86 + r() * .14; pts.push([cx + Math.cos(a) * W / 2 * k, cy + Math.sin(a) * D / 2 * k]); }
    c.beginPath(); pts.forEach(([x, y], i) => { const [px, py] = pts[(i + n - 1) % n]; i ? c.quadraticCurveTo(px, py, (x + px) / 2, (y + py) / 2) : c.moveTo(x, y); }); c.closePath();
    c.fillStyle = 'rgba(170, 182, 132, .86)'; c.fill(); c.lineWidth = 2.2; c.strokeStyle = 'rgba(104, 122, 78, .5)'; c.stroke();
    c.fillStyle = 'rgba(96, 120, 70, .26)'; for (let i = 0; i < W * D / 900; i++) { const x = r() * W, y = r() * D; c.fillRect(x, y, 2, 2); }
  }, { ppu: .9, y: .3, order: 1, lit: false });
  lw.material.polygonOffset = false; return lw;
}
/** Paper-white ink trees and white figures at [x, z, h, kind, seed] / [x, z, turn, pose]. */
// (modelled trees from the Blender kit since the opening's reference: round and bare kinds a broadleaf, pines a conifer,
// each by its seed; hAt: the ground's height under one, on a slope)
function treesAt(g, list, S, hAt) { plantAt(g, list.map(([x, z, h, kind, seed]) => { const sd = Math.abs(Math.round(seed ?? x + z)), pine = kind === 'pine'; return [pine ? ['conifer_a', 'conifer_b'][sd % 2] : ['tree_a', 'tree_b', 'tree_c'][sd % 3], x, z, h / (pine ? 760 : 700) * (kind === 'bare' ? .85 : 1), sd * 1.7, hAt ? hAt(x, z) : 0]; }), S ?? (g.userData.plantS ??= {})); }
/** People from the Blender kit (2026-12-01, in place of the look's white pins), standing where they are put: a list of
 * [piece, x, z, turn (0 looks along +x), y]; kept out of the close-ups. Returns their holders, in order. */
function peopleAt(g, list, o) {
  return list.map(([name, x, z, turn, y]) => { const h = new THREE.Group(); h.name = 'person'; h.position.set(x, y ?? 0, z); h.rotation.y = turn ?? 0; g.add(o?.near ? h : lod(h, 1e9, o?.min ?? 1400)); withKit(() => { const q = kitPiece(name, 1); if (q) h.add(q); }); return h; });
}
/** An underdamped spring's answer to a step, 0 → 1 with its overshoot (z damping, w rad/s). */
const stepR = (t, z, w) => t <= 0 ? 0 : 1 - Math.exp(-z * t) * (Math.cos(w * t) + z / w * Math.sin(w * t));
/** The angle on the sheet of a way along the ground (dx, dz), turned so words along it read left to right. */
function wayAngle(dx, dz) { const sx = (dx - dz) / SQ2, sy = (dx + dz) / (2 * SQ2); return sx >= 0 ? Math.atan2(-sy, sx) : Math.atan2(sy, -sx); }
/** The angle on the sheet of the drawing's -z (a row of modules, a line of stations): lettering turned to run along it. */
const ALONG_Z = Math.atan2(.35355, .70711);
/** The player eases a move between its keys by a smoothstep: its inverse, so a loop's value runs in true time. */
const unsmooth = (u) => .5 - Math.sin(Math.asin(1 - 2 * Math.max(0, Math.min(1, u))) / 3);
/** A channel's stop index from a knob's value (0 → 1 over n stops), and how far it is between two. */
const stopOf = (v, n) => Math.max(0, Math.min(n - 1, (v ?? 0) * (n - 1)));
// ==== the part's own code follows

// ==== 01 DESIGN (showcases/homes/PLAN.md; refs/sheet-a's first panel): the five module types in a row, open-topped
// and furnished (living, bedroom, kitchen, bath core, porch), and beside them the client's home built from the knobs:
// four homes of the same modules, in a cladding, under a flat or gable roof. It drops into place when the choice
// changes; Explode takes its modules apart, their roofs lifted (dotted lines from where each sat); a module pressed is
// looked at close (detail): the rest of the home fades, the module comes to the middle, its roof lifts, its dimensions and
// its marks are drawn; its CAD (userData.drawings.cad) is a sheet over the picture; the road
// limits draw each module's legal envelope on a low-bed (why a house is cut into these boxes). In cm; the drawing lies
// at LAYOUT.design on the sheet.
// Channels: preset, clad, roof, road (0 hide → 1 show), explode (0 whole → 1 apart), mod (the module looked at, k/5 of
// living, kitchen, bath core, bedroom, second bedroom), detail (0 → 1 looked at close), units (0 imperial, 1 metric), hl (a hotspot's
// module: 1 living, 2 kitchen, 3 bath core, 4 bedroom, 5 the second bedroom: its outline and dimensions drawn), clock.
// Anchors: d-1 … d-5 (the marks of the module looked at), ex-a, ex-b (the explode line), lineup, road, home, m-living, m-kitchen, m-bath, m-bedroom, m-bedroom2 (each
// module's hotspot, on its roof; none where the home has no such module).
// A change of cladding or roof washes the new home in over 250 ms (the old one fades off it); a change of home drops
// its modules into place.
const O = LAYOUT.panels.design;
const ROW = { x: -1500, z0: 1250, gap: 160 };          // the row of types: along -z from z0, their long sides along x
const HOME = [1650, 0, 120];                            // where the client's home stands
// each home's own step along the row's way from HOME (cabin, studio, family, hillside): the Hillside's upper floor sits
// back-left, so it stands 300 further on, its stack pulled apart kept clear of the row, its labels and the ADD arc
const SHIFT = [0, 0, 0, 120];
const TYPES = [
  { name: 'Living', size: [1200, H0, 420], clad: 'sage', room: 'living' },
  { name: 'Bedroom', size: [1080, H0, 420], clad: 'birch', room: 'bedroom', skylight: true },
  { name: 'Kitchen', size: [1200, H0, 420], clad: 'concrete', room: 'kitchen' },
  { name: 'Bath core', size: [600, H0, 420], clad: 'charcoal', room: 'bath' },
  { name: 'Porch', size: [720, H0, 420], clad: 'birch', room: 'porch', open: true },
];

function build(p) {
  const root = new THREE.Group(), g = new THREE.Group(), A = {}, S = { key: '', home: null, drop: 0, last: '' };
  root.userData.anchors = A; root.userData.state = S; g.position.set(O[0], 0, O[1]); root.add(g); S.g = g; stageOf(g, O[0], O[1]);
  g.add(groundOf({ pads: [[ROW.x, 0, 1500, 3000, 3], [HOME[0], HOME[2], 2100, 1700, 5]], hills: [[-2600, -2800, 2200, 5], [2600, 2600, 2400, 4], [-600, 3800, 1600, 3], [2400, -3600, 1500, 2.5]], step: .2 }));
  // ---- the row of types: open-topped, their near sides open or glazed so the rooms show, a name in front of each
  let z = ROW.z0;
  TYPES.forEach((t, i) => {
    const [L, , W] = t.size, at = [ROW.x, B, z - W / 2];
    // each type clad on its outside faces, its roof on, its front glazed so its room shows (the porch an open frame)
    const spec = t.open ? { id: t.name, size: t.size, clad: t.clad, front: 'none', back: 'frame', left: 'frame', right: 'none', room: t.room, roof: 'none' }
      : { id: t.name, size: t.size, clad: t.clad, front: 'glass', back: 'solid', left: 'solid', right: 'window', room: t.room, roof: 'flat', skylight: t.skylight };
    const m = moduleOf(spec, { near: 5600 }); m.position.set(at[0], at[1], at[2]); g.add(m);
    if (t.open) { const beams = new THREE.Group(); for (let k = 0; k < 6; k++) { const b = pbox(10, 12, W - 10, FH.floorEdge); b.position.set(-L / 2 + 40 + k * (L - 80) / 5, H0 - 12, 0); beams.add(b); } for (const zz of [-W / 2 + 6, W / 2 - 6]) { const r = pbox(L - 20, 14, 10, FH.floorEdge); r.position.set(0, H0 - 26, zz); beams.add(r); } mergeStatic(beams); m.add(beams); }
    const pl = texBox(L - 40, B, W - 40, 'concrete'); pl.position.set(at[0], 0, at[2]); g.add(pl);
    const lab = lettering([{ text: t.name.toUpperCase(), px: 13, weight: 600, col: P.terra, track: .18 }], { scale: 4.6, base: 'middle', turn: ALONG_Z });
    // (the names in one group shown close up only; inside it, the name or the name counted twice)
    const names = lod(new THREE.Group(), 7000); g.add(names);
    lab.position.set(at[0] + L / 2 + 110, 2, at[2] + W / 2 - 30); names.add(lab);
    const two = lettering([{ text: `${t.name.toUpperCase()} ×2`, px: 13, weight: 600, col: P.terra, track: .18 }], { scale: 4.6, base: 'middle', turn: ALONG_Z });
    two.position.copy(lab.position); two.visible = false; names.add(two);
    (S.types ??= []).push({ room: t.room, obj: m, lab, two });   // (close up only: too small to read on the whole sheet, as the sheet's own words)
    z -= W + ROW.gap;
  });
  const zEnd = z + ROW.gap;
  // the row's dimension line in front: a terracotta line with slashes at each module's sides, its overall length
  { const x = ROW.x + 600 + 260, ticks = [[x, 2, ROW.z0], [x, 2, zEnd]]; let zz = ROW.z0; for (const t of TYPES) { ticks.push(...slash(x, 2, zz), ...slash(x, 2, zz - t.size[2])); zz -= t.size[2] + ROW.gap; } g.add(solidLines(ticks, { col: P.terra, w: 1, opacity: .9 })); }
  A.lineup = [O[0] + ROW.x - 600, 320, O[1] + ROW.z0 - 200];
  // ---- the arrows from the row to the home: STACK and ADD, dashed arcs in the air with their words
  // (each arc in a group of its own: STACK shows only for a home with an upper floor)
  const arc = (a, b, h, word, at = .5) => {
    const grp = new THREE.Group(), outer = g; g.add(grp);
    const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(...a), new THREE.Vector3((a[0] + b[0]) / 2, h, (a[2] + b[2]) / 2), new THREE.Vector3(...b)), seg = [];
    for (let i = 0; i < 40; i++) seg.push(c.getPoint(i / 40).toArray(), c.getPoint((i + 1) / 40).toArray());
    grp.add(dotted(seg, { col: P.terra, w: 1.4, dash: 30, gap: 26, opacity: .85 }));
    const e = c.getPoint(1), d = c.getTangent(1), hd = arrowHead([e.x, e.y, e.z], [d.x, d.z], P.terra, 1.2); hd.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); grp.add(hd);
    void outer;
    const m = c.getPoint(at), lab = lettering([{ text: word, px: 13, weight: 700, col: P.terra, track: .22 }], { scale: 4.6, align: 'center', base: 'bottom' }); lab.position.set(m.x, m.y + 30, m.z); lod(lab, 7000); grp.add(lab);
    return grp;
  };
  S.stackArc = arc([ROW.x + 150, 420, ROW.z0 - 650], [HOME[0] - 420, 780, HOME[2] + 40], 3600, 'STACK');
  S.addArc = arc([ROW.x + 250, 420, zEnd + 450], [HOME[0] - 560, 460, HOME[2] - 520], 1750, 'ADD');
  // ---- the home's own marks, trees, people; the dotted lines of its explode and of the road limits (written as they change)
  // (the first tree stands at the row's far end, by the figure, on paper the step's card leaves clear; the figure by the
  // home's front corner stands off it, clear of the Hillside's front module pulled apart)
  treesAt(g, [[-2580, 1040, 640, 'round', 2], [-2600, 2300, 560, 'round', 5], [3300, -1400, 600, 'bare', 3], [3000, 1700, 520, 'round', 4], [200, -2600, 700, 'round', 6], [800, 2700, 480, 'bare', 9]]);
  peopleAt(g, [['person_d', ROW.x - 820, ROW.z0 + 250, .5], ['person_a', HOME[0] - 760, HOME[2] + 960, .9], ['person_c', HOME[0] - 690, HOME[2] + 900, 1.4], ['person_b', HOME[0] + 1250, HOME[2] + 1000, 2.2]], { min: 1700 });
  S.lines = dotted([[0, 0, 0], [0, 1, 0]], { col: P.line, w: 1, dash: 10, gap: 10, opacity: .7 }); S.lines.visible = false; g.add(S.lines);
  S.road = dotted([[0, 0, 0], [0, 1, 0]], { col: P.terra, w: 1.2, dash: 14, gap: 10, opacity: .9 }); S.road.visible = false; g.add(S.road);
  S.close = new THREE.Group(); g.add(S.close);
  root.userData.drawings = { cad: { key: () => S.cad ? `${S.cad.key}` : '', svg: () => S.cad ? cadOf(S.cad) : '' } };
  return root;
}

const KEYS = ['m-living', 'm-kitchen', 'm-bath', 'm-bedroom', 'm-bedroom2'];
// the marks of a module looked at: on its roof panel, then four things of its room (cm, in the module's frame)
const MARKS = {
  living: (L, W) => [[-L * .19 - 4, 200, W / 2], [30, 27, -150], [330, 110, W / 2], [-250, 80, -118]],
  kitchen: (L, W) => L > 900 ? [[130, 92, -160], [110, 90, 20], [330, 200, -158], [-L * .2, 150, -W / 2]] : [[-100, 92, -160], [-190, 92, 10], [130, 208, -158], [60, 178, 152]],
  bath: (L, W) => [[-130, 60, -150], [L / 2 - 80, 214, -W / 2 + 60], [L / 2 - 36, 190, W / 2 - 110], [L / 2 - 90, 70, -W / 2 + 146]],
  bedroom: (L, W, sp) => L > 900 ? [[-210, 84, -150], [330, 235, -128], [L * .02, 190, W / 2], [-440, 90, 90]] : [[-60, 84, -150], [150, 238, -128], sp.front === 'window' ? [-122, 175, W / 2] : [L / 2, 160, -80]],
};
function update(root, p, ch) {
  const S = root.userData.state, A = root.userData.anchors; if (!S) return;
  const g = S.g, pi = Math.round(stopOf(ch.preset, 4)), ci = Math.round(stopOf(ch.clad, 4)), ri = Math.round(stopOf(ch.roof, 2)), key = `${pi}|${ci}|${ri}`;
  // ---- a new choice: the home built again, its modules dropping into place one after another
  if (key !== S.key) {
    const sameHome = !!S.home && S.pi === pi;
    S.key = key; S.pi = pi;
    // a new cladding or roof washes in: the old home kept a moment over the new one, fading off it (250 ms)
    if (S.wash) { g.remove(S.wash.root); S.wash = null; }
    if (S.home) { if (sameHome) { S.wash = { root: S.home.root, t0: performance.now() }; } else g.remove(S.home.root); }
    S.at = [HOME[0] + SHIFT[Math.max(0, Math.min(3, pi))], 0, HOME[2]];
    S.home = homeOf(homeSpec(pi, ci, ri), { near: 5600 }); S.home.root.position.set(...S.at); g.add(S.home.root);
    if (!sameHome) S.drop = S.first ? performance.now() : -1e9;
    S.first = true; S.last = ''; S.lastHl = '';
  }
  if (S.wash) {
    const k = (performance.now() - S.wash.t0) / 250;
    if (k >= 1) { g.remove(S.wash.root); S.wash = null; } else { fadeTo(S.wash.root, 1 - eio(k)); S.wash.root.renderOrder = 2; }
  }
  const H = S.home, now = performance.now(), ex = Math.max(0, Math.min(1, ch.explode ?? 0)), e1 = eio(Math.min(1, ex * 2)), e2 = eio(Math.max(0, ex * 2 - 1));
  // ---- the explode: roofs up first (higher the higher the module), then the modules apart (up the upper ones, the
  // ground ones out from the middle), each settling in after a drop with a little bounce
  const top = Math.max(...H.mods.map(m => m.userData.rest[1]));
  // ---- the module looked at (kept while the view pulls back from it): the others fade, it comes to the middle
  const byKey = {}; for (const m of H.mods) { const r = m.userData.spec.room, k = r === 'bedroom' && byKey['m-bedroom'] ? 'm-bedroom2' : `m-${r}`; if (!byKey[k]) byKey[k] = m; }
  const want = Math.round(stopOf(ch.mod ?? 0, 6)), de = eio(Math.max(0, Math.min(1, ch.detail ?? 0))), metric = (ch.units ?? 0) > .5;
  if (want > 0) S.focus = KEYS[want - 1];
  const focus = S.focus ? byKey[S.focus] ?? H.mods[0] : null;
  let dropping = false;
  H.mods.forEach((m, i) => {
    const [rx, ry, rz] = m.userData.rest, up = ry > 100, k = Math.max(0, Math.min(1, (now - S.drop - i * 140) / 620)), drop = (1 - (k < 1 ? 1 - Math.pow(1 - k, 3) * (1 - 2.2 * k * (1 - k)) : 1)) * 520;
    if (k < 1) dropping = true;
    // (the bath core, behind everything, also draws out to the left, so each module of the home is seen)
    const out = up ? 0 : Math.sign(rz || 1) * e2 * 210, lift = up ? e2 * 300 : 0, aside = !up && m.userData.spec.room === 'bath' ? -e2 * 820 : 0;
    m.position.set(rx + aside, ry + lift + drop, rz + out);
    m.userData.roof.position.y = H0 + e1 * (200 + (ry === top ? 120 : 0)) + e2 * 80;
    if (m.userData.plinth) m.userData.plinth.position.z = rz + out;
    if (m === focus && de > 0) {
      const p0 = m.position.clone(), to = [HOME[0] - S.at[0], B, 0];
      m.position.set(p0.x + (to[0] - p0.x) * de, p0.y + (to[1] - p0.y) * de + Math.sin(Math.PI * de) * 60, p0.z + (to[2] - p0.z) * de);
      m.userData.roof.position.y = H0 + (m.userData.roof.position.y - H0) * (1 - de) + de * (m.userData.spec.roof === 'gable' ? 170 : 250);
      if (m.userData.plinth) m.userData.plinth.position.set(m.position.x, 0, m.position.z);
    } else if (m.userData.plinth) m.userData.plinth.position.x = rx + aside;
  });
  // (what is round it fades off; a module from upstairs gets a plinth of its own to stand on)
  const fk = `${Math.round(de * 25)}|${key}|${S.focus}|${FH.kit ? 1 : 0}`;
  if (fk !== S.fadeKey) {
    S.fadeKey = fk; const a = 1 - Math.round(de * 25) / 25;
    if (a < 1 || S.faded) { S.faded = a < 1; for (const m of H.mods) if (m !== focus) { fadeTo(m, a); if (m.userData.plinth) fadeTo(m.userData.plinth, a); } if (focus) { fadeTo(focus, 1); if (focus.userData.plinth) fadeTo(focus.userData.plinth, 1); } if (H.porch) fadeTo(H.porch, a); }
    // (the bath core's plant stands behind its solid end wall: looked at, that wall is cut down to a low one)
    if (S.cut) { S.cut.m.remove(S.cut.o); S.cut.body.visible = true; S.cut = null; }
    if (focus && de > .5 && focus.userData.spec.room === 'bath') {
      const sp = focus.userData.spec, body = focus.children.find(c => c.name === 'body'), o = moduleOf({ ...sp, right: 'none', roof: 'none', room: undefined }, {}), [L, , Wd] = sp.size, low = wall(Wd - 2 * T, 70, 'solid', sp.clad, {});
      low.position.set(L / 2 - T / 2, 24, 0); low.rotation.y = Math.PI / 2; o.add(low); focus.add(o); if (body) { body.visible = false; S.cut = { m: focus, body, o }; }
    }
    if (S.stand) { H.root.remove(S.stand); S.stand = null; }
    if (focus && !focus.userData.plinth && de > 0) { const [L, , Wd] = focus.userData.spec.size; S.stand = texBox(L - 40, B, Wd - 40, 'concrete', true); S.stand.position.set(HOME[0] - S.at[0], 0, 0); fadeTo(S.stand, 1 - a); H.root.add(S.stand); }
  }
  if (H.porch) H.porch.position.y = 0;
  // (the fading home keeps the new one's pose, so the wash is a change of colour, not of place)
  if (S.wash) { const old = S.wash.root.children.filter(o => o.userData.rest); old.forEach((m, i) => { const n = H.mods[i]; if (n) { m.position.copy(n.position); if (m.userData.roof && n.userData.roof) m.userData.roof.position.y = n.userData.roof.position.y; } }); }
  // ---- the dotted lines: from where each module sat to where it is, roofs to their modules; the road limits' boxes
  const ld = `${ex.toFixed(3)}|${dropping}|${key}|${de < .02}`;
  if (ld !== S.last) {
    S.last = ld; const seg = [], [hx, , hz] = S.at;
    if (!dropping && de < .02) for (const m of H.mods) {
      const [L, , W] = m.userData.spec.size, [rx, ry, rz] = m.userData.rest, p = m.position, r = m.userData.roof.position.y;
      for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const x = hx + p.x + sx * L / 2, z = hz + p.z + sz * W / 2;
        if (p.y - ry > 6 || Math.abs(p.z - rz) > 6 || Math.abs(p.x - rx) > 6) seg.push([hx + rx + sx * L / 2, ry, hz + rz + sz * W / 2], [x, p.y, z]);
        if (r - H0 > 8) seg.push([x, p.y + H0, z], [x, p.y + r, z]);
      }
    }
    S.lines.visible = seg.length > 0; if (seg.length) { S.lines.geometry.dispose(); S.lines.geometry = new LINES.LineSegmentsGeometry(); S.lines.geometry.setPositions(seg.flat(2)); S.lines.computeLineDistances(); }
  }
  const road = Math.max(0, Math.min(1, ch.road ?? 0)), rk = `${road > .5}|${ld}|${de < .02}`;
  if (rk !== S.lastRoad) {
    S.lastRoad = rk; const seg = [];
    if (road > .5 && !dropping && de < .02) for (const m of H.mods) {
      // a module's envelope on a low-bed: 14 ft wide, 13 ft 6 in above the road (the deck 3 ft 10 in under it)
      const [L] = m.userData.spec.size, p = m.position, x0 = S.at[0] + p.x - L / 2 - 20, x1 = S.at[0] + p.x + L / 2 + 20, z0 = S.at[2] + p.z - 213, z1 = S.at[2] + p.z + 213, y0 = p.y - 6, y1 = p.y + 411 - 116;
      const c = [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]];
      for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]]) seg.push(c[a], c[b]);
    }
    S.road.visible = seg.length > 0; if (seg.length) { S.road.geometry.dispose(); S.road.geometry = new LINES.LineSegmentsGeometry(); S.road.geometry.setPositions(seg.flat(2)); S.road.computeLineDistances(); }
  }
  // ---- anchors (world): the explode line to the home's right, the home's top, a road box's top corner. The line stands
  // the same for every home, clear of the widest pulled apart (its back module out, its roof up) and of its cast
  // shadow, and low and short
  // enough that its stop names keep under the 02 Build exit and its name over the controls below; its foot on the paper
  // a little nearer than the home's, so Whole sits at the home's base line
  const hw = [O[0] + HOME[0], 0, O[1] + HOME[2]], foot = [hw[0] + 160, 0, hw[2] + 160], a = faceAt(foot, 1490, 10), b = faceAt(foot, 1490, 665);
  A['ex-a'] = a; A['ex-b'] = b; A.home = [O[0] + S.at[0], 760, O[1] + S.at[2]];
  const m0 = H.mods[H.mods.length - 1]; A.road = [O[0] + S.at[0] + m0.position.x + m0.userData.spec.size[0] / 2, m0.position.y + 300, O[1] + S.at[2] + m0.position.z + 213];
  // ---- each module's hotspot on its roof (a little toward its front), as it stands now; the hovered one outlined
  // (on its top where nothing stands over it, nearest its middle and a little toward the camera; else its front face)
  const covered = (m, x, z) => H.mods.some(o => o !== m && o.position.y > m.position.y + 50 && Math.abs(x - o.position.x) < o.userData.spec.size[0] / 2 && Math.abs(z - o.position.z) < o.userData.spec.size[2] / 2);
  // (whether another module, its lifted roof too, stands between a point and the camera)
  const hidden = (m, q) => H.mods.some(o => { const boxes = [[o.position.y, o.position.y + H0 + 20]], ry = o.userData.roof.position.y; if (ry > H0 + 8) boxes.push([o.position.y + ry, o.position.y + ry + 24]); return boxes.some(([y0, y1], bi) => { if (o === m && (bi === 0 || q[1] > o.position.y + H0 + 8)) return false; const [lo, , wo] = o.userData.spec.size, lim = [[o.position.x - lo / 2, o.position.x + lo / 2, TOWARD.x, q[0]], [y0, y1, TOWARD.y, q[1]], [o.position.z - wo / 2, o.position.z + wo / 2, TOWARD.z, q[2]]]; let t0 = 2, t1 = 1e5; for (const [a, b, d, v] of lim) { const u = (a - v) / d, w = (b - v) / d; t0 = Math.max(t0, Math.min(u, w)); t1 = Math.min(t1, Math.max(u, w)); } return t1 - t0 > 4; }); });
  // (each mark at least ~50 px from the others on screen: the best place on its module that keeps that distance)
  const scr = (x, y, z) => [(x - z) * .7071, (x + z) * .3536 - y * .866], placed = [];
  if (S.stackArc) S.stackArc.visible = de < .3 && H.mods.some(m => m.userData.rest[1] > 100);
  if (S.addArc) S.addArc.visible = de < .3;
  // the kit row: the types this home uses at full strength, the others faded back; a type used twice counted
  { const n = {}; for (const m of H.mods) n[m.userData.spec.room] = (n[m.userData.spec.room] ?? 0) + 1;
    const fk = `${pi}|${FH.kit ? 1 : 0}`;
    if (fk !== S.typeKey) { S.typeKey = fk; for (const t of S.types ?? []) { const used = t.room === 'porch' || (n[t.room] ?? 0) > 0; fadeTo(t.obj, used ? 1 : .28); const twice = (n[t.room] ?? 0) > 1; fadeTo(t.lab, used ? 1 : .4); t.lab.visible = !twice; t.two.visible = twice; } } }
  for (const k of KEYS) {
    const m = byKey[k]; if (!m) { A[k] = null; continue; }
    const [L, , Wm] = m.userData.spec.size, up = m.userData.roof.position.y > H0 + 8 ? 0 : 24, cands = [];
    for (let i = 0; i <= 8; i++) for (let j = 0; j <= 4; j++) { const u = -.4 + i * .1, v = -.36 + j * .18, x = m.position.x + u * L, z = m.position.z + v * Wm; if (covered(m, x, z)) continue; cands.push({ p: [x, m.position.y + H0 + up, z], sc: -(Math.abs(u) * 1.6 + Math.abs(v)) + (u + v) * .1 }); }
    for (const fu of [.25, -.25, 0]) cands.push({ p: [m.position.x + L * fu, m.position.y + H0 * .55, m.position.z + Wm / 2], sc: -3 - Math.abs(fu) });
    for (const fw of [0, .25, -.25]) cands.push({ p: [m.position.x + L / 2, m.position.y + H0 * .55, m.position.z + Wm * fw], sc: -3.2 - Math.abs(fw) });
    cands.sort((a, b) => b.sc - a.sc);
    // (only where the camera sees the module itself; none while the others hide it, as the bath core of a home that stands whole)
    const seen = cands.filter(c => !hidden(m, c.p)), ok = seen.find(c => { const s = scr(...c.p); return placed.every(q => Math.hypot(q[0] - s[0], q[1] - s[1]) > 240); }) ?? seen[0];
    if (!ok) { A[k] = null; continue; }
    placed.push(scr(...ok.p));
    A[k] = [O[0] + S.at[0] + ok.p[0], ok.p[1], O[1] + S.at[2] + ok.p[2]];
  }
  const hl = Math.round(ch.hl ?? 0), hm = hl >= 1 && hl <= 5 ? byKey[KEYS[hl - 1]] : null, hk = `${hl}|${ld}|${metric}|${hm ? hm.position.toArray().map(v => v.toFixed(0)).join(',') : ''}`;
  if (hk !== S.lastHl) {
    S.lastHl = hk;
    if (S.hlG) { g.remove(S.hlG); S.hlG = null; }
    if (hm && !dropping && de < .02) S.hlG = outlineOf(hm, S.at, H, metric), g.add(S.hlG);
  }
  // ---- looked at close: its three dimensions round it, its marks, its drawing
  const cadOn = (ch.view ?? 0) > .5, dk = focus && de > .9 && !cadOn ? `${key}|${S.focus}|${metric}` : '';
  // (its drawing open over the picture: the model under it is put away)
  if (focus) focus.visible = !(cadOn && de > .9); if (S.stand) S.stand.visible = !(cadOn && de > .9); if (focus?.userData.plinth) focus.userData.plinth.visible = !(cadOn && de > .9);
  if (dk !== S.closeKey) { S.closeKey = dk; S.close.clear(); if (dk) S.close.add(closeDims(focus.userData.spec, metric)); }
  for (let k = 1; k <= 5; k++) A[`d-${k}`] = null;
  if (focus) {
    const sp = focus.userData.spec, [L, , Wm] = sp.size, n = H.mods.indexOf(focus), spec = homeSpec(pi, ci, ri);
    if (de > .9) {
      const W = (q) => [O[0] + S.at[0] + focus.position.x + q[0], focus.position.y + q[1], O[1] + S.at[2] + focus.position.z + q[2]];
      A['d-1'] = W([L * .5, focus.userData.roof.position.y + 10, -Wm * .25]);
      (MARKS[sp.room]?.(L, Wm, sp) ?? []).forEach((q, k) => { A[`d-${k + 2}`] = W(q); });
    }
    S.cad = { key: `${key}|${S.focus}|${metric}`, spec: sp, metric, home: spec.label, n: H.mods.length, i: n, clad: { birch: 'birch boards', sage: 'sage board and batten', charcoal: 'charcoal standing seam', concrete: 'concrete panel' }[sp.clad] ?? sp.clad };
  } else S.cad = null;
}

/** A module looked at: its length, width and height, dimension lines on the ground in front of it and up its near corner. */
function closeDims(sp, metric) {
  const G = new THREE.Group(), [L, , W] = sp.size, x0 = HOME[0] - L / 2, x1 = HOME[0] + L / 2, z0 = HOME[2] - W / 2, z1 = HOME[2] + W / 2, y = 3, fz = z1 + 120, rx = x1 + 120, dims = [], col = P.terra;
  dims.push([x0, y, fz], [x1, y, fz], ...slash(x0, y, fz), ...slash(x1, y, fz), [x0, y, z1 + 20], [x0, y, fz + 34], [x1, y, z1 + 20], [x1, y, fz + 34]);
  dims.push([rx, y, z0], [rx, y, z1], ...slash(rx, y, z0), ...slash(rx, y, z1), [x1 + 20, y, z0], [rx + 34, y, z0], [x1 + 20, y, z1], [rx + 34, y, z1]);
  const hx = x0 - 70; dims.push([hx, B, z1], [hx, B + H0 + 20, z1], [hx - 22, B, z1], [x0 - 12, B, z1], [hx - 22, B + H0 + 20, z1], [x0 - 12, B + H0 + 20, z1]);
  const dl = solidLines(dims, { col, w: 1.3, opacity: 1 }); G.add(dl);
  const word = (t, p, turn, o) => { const l = lettering([{ text: t, px: 13, weight: 700, col, track: .1 }], { scale: L > 900 ? 2.5 : 1.9, align: o?.align ?? 'center', base: o?.base ?? 'top', turn }); l.position.set(...p); return l; };
  G.add(word(lengthOf(L, metric), [(x0 + x1) / 2, y, fz + 46], -ALONG_Z), word(lengthOf(411.4, metric), [rx + 46, y, (z0 + z1) / 2], ALONG_Z), word(lengthOf(H0 + 20, metric), [hx - 14, B + H0 / 2, z1], 0, { align: 'right', base: 'middle' }));
  return G;
}

/** A module's outline in terracotta and its two dimensions, as a drawing marks the piece it is talking about: the
 * length along its front edge, the width along its right end, each a dimension line with slashes and its figure. */
function outlineOf(m, at, home, metric) {
  const G = new THREE.Group(), [L, , W] = m.userData.spec.size, H = H0 + 22, p = m.position, x0 = at[0] + p.x - L / 2, x1 = x0 + L, z0 = at[2] + p.z - W / 2, z1 = z0 + W, y0 = p.y - 2, y1 = p.y + H;
  const c = [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], seg = [];
  for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]]) seg.push(c[a], c[b]);
  const box = solidLines(seg, { col: P.terra, w: 2.2, opacity: 1 }); box.renderOrder = 40; box.material.depthTest = false; G.add(box);
  // the dimensions on the ground, out in front of the whole house and beyond its right end (clear of the other modules,
  // the rails and the porch), dotted plumb lines down from the module's corners to them
  // (the width at the house's left end: the right end runs toward the title block's corner)
  let hz = z1, hx = x0; for (const o of home?.mods ?? []) { const [lo, , wo] = o.userData.spec.size; hz = Math.max(hz, at[2] + o.position.z + wo / 2); hx = Math.min(hx, at[0] + o.position.x - lo / 2); }
  const yl = 3, fz = hz + 140, rx = hx - 140, dims = [];
  dims.push([x0, yl, fz], [x1, yl, fz], [x0, yl, fz - 40], [x0, yl, fz + 30], [x1, yl, fz - 40], [x1, yl, fz + 30], ...slash(x0, yl, fz), ...slash(x1, yl, fz));
  // (the width only for a module at the house's front-left corner: further back, its line would fall over the modules in front)
  const corner = Math.abs(z1 - hz) < 5 && Math.abs(x0 - hx) < 5;
  if (corner) dims.push([rx, yl, z0], [rx, yl, z1], [rx + 40, yl, z0], [rx - 30, yl, z0], [rx + 40, yl, z1], [rx - 30, yl, z1], ...slash(rx, yl, z0), ...slash(rx, yl, z1));
  const plumb = [[x0, y0, z1], [x0, yl, z1], [x0, yl, z1], [x0, yl, fz - 40], [x1, y0, z1], [x1, yl, z1], [x1, yl, z1], [x1, yl, fz - 40], ...(corner ? [[x0, yl, z0], [rx + 40, yl, z0], [x0, y0, z0], [x0, yl, z0]] : [])];
  const pl = dotted(plumb, { col: P.terra, w: 1.1, dash: 10, gap: 8, opacity: .9 }); pl.renderOrder = 40; G.add(pl);   // (hidden where the house stands in front of it)
  const dl = solidLines(dims, { col: P.terra, w: 1.3, opacity: 1 }); dl.renderOrder = 40; dl.material.depthTest = false; G.add(dl);
  const word = (text, x, z, turn) => { const l = lettering([{ text, px: 13, weight: 700, col: P.terra, track: .12 }], { scale: 4.6, align: 'center', base: 'top', turn }); l.position.set(x, yl + 4, z); l.renderOrder = 41; l.traverse(o => { if (o.material) o.material.depthTest = false; }); return l; };
  G.add(word(lengthOf(L, metric), (x0 + x1) / 2, fz + 50, -ALONG_Z));
  if (corner) G.add(word(lengthOf(W === 420 ? 411.4 : W, metric), rx - 70, (z0 + z1) / 2, ALONG_Z));   // (a module's nominal width, as the road limits have it: 13′-6″)
  return G;
}

// ---- the CAD of a module: its plan, front elevation, end elevation and a section, dimensioned in the sheet's units, with
// its schedule of openings; drawn from what the model is built from (its size, walls, cladding, roof, furniture), so it
// follows every choice. SVG, in the player's own line weights (.cut a wall cut through, .ln, .thin, .hair, .dim, .axis).
const PLAN = {
  sofa: 'R-137 -46 274 92 14;R-137 -46 274 26 8;R-137 -46 24 92 8;R113 -46 24 92 8;L0 -20 0 44', coffee_table: 'R-30 -60 60 120 6', lounge: 'R-38 -42 76 84 20;R-38 -42 76 22 10', ottoman: 'R-40 -30 80 60 24', side_table: 'C0 0 26',
  dining_table: 'R-100 -47 200 94 8', dining_chair: 'R-22 -22 44 44 8;L-22 -22 22 -22;L-20 -27 20 -27', pendant: 'C0 0 22;L-30 0 30 0;L0 -30 0 30', plant_small: 'C0 0 18;L-12 -12 12 12;L-12 12 12 -12', plant_tall: 'C0 0 46;C0 0 17;L-32 -32 32 32;L-32 32 32 -32;L-45 0 45 0;L0 -45 0 45',
  rug_living: 'D-150 -100 300 200', rug_bed: 'D-130 -120 260 240', kitchen: 'R-151 -32 302 64 0;R-100 -20 50 40 6;C-75 -14 4;R40 -26 60 52 4;C56 -11 9;C84 -11 9;C56 13 9;C84 13 9;L-151 22 151 22', fridge: 'R-35 -34 70 68 0;L-35 -34 35 34;L-35 34 35 -34', island: 'R-100 -47 200 94 4;D-90 -37 180 74', bar_stool: 'C0 0 19',
  bath: 'R-42 -24 84 48 2;R-23 -14 46 28 12;R81 -28 38 18 4;E100 4 18 24;R155 -45 90 90 0;L155 -45 245 45;L155 45 245 -45;L155 -45 155 45', bed: 'R-92 -104 184 208 6;R-82 -98 74 40 8;R8 -98 74 40 8;L-92 -38 92 -38', wardrobe: 'R-90 -32 180 64 0;L-90 0 90 0;L-70 -14 -62 14;L-42 -14 -34 14;L-10 -14 -2 14;L24 -14 32 14;L58 -14 66 14', desk: 'R-65 -30 130 60 2', shelves: 'R-19 -54 38 108 0;L-19 -18 19 -18;L-19 18 19 18',
  stair: 'R-182 -50 364 100 0;L-156 -50 -156 50;L-130 -50 -130 50;L-104 -50 -104 50;L-78 -50 -78 50;L-52 -50 -52 50;L-26 -50 -26 50;L0 -50 0 50;L26 -50 26 50;L52 -50 52 50;L78 -50 78 50;L104 -50 104 50;L130 -50 130 50;L156 -50 156 50;L-170 0 160 0;L160 0 144 -8;L160 0 144 8',
};
const r1 = (v) => Math.round(v * 10) / 10;
/** A plan symbol at (X, Y) px, turned, s px a cm. */
function symbolOf(name, X, Y, turn, s) {
  const p = PLAN[name]; if (!p) return '';
  const el = p.split(';').map(q => { const k = q[0], n = q.slice(1).split(' ').map(v => r1(+v * s)); return k === 'R' || k === 'D' ? `<rect class="${k === 'D' ? 'hair' : 'thin'}" x="${n[0]}" y="${n[1]}" width="${n[2]}" height="${n[3]}" rx="${n[4] ?? 0}"${k === 'D' ? ' stroke-dasharray="3 2"' : ''}/>` : k === 'C' ? `<circle class="thin" cx="${n[0]}" cy="${n[1]}" r="${n[2]}"/>` : k === 'E' ? `<ellipse class="thin" cx="${n[0]}" cy="${n[1]}" rx="${n[2]}" ry="${n[3]}"/>` : `<path class="thin" d="M${n[0]} ${n[1]}L${n[2]} ${n[3]}"/>`; }).join('');
  return `<g transform="translate(${r1(X)} ${r1(Y)}) rotate(${r1(-turn * 180 / Math.PI)})">${el}</g>`;
}
function cadOf(o) {
  const { spec: m, metric, home, n, i, clad } = o, [L, , W] = m.size, VW = 964, VH = 712, len = (cm) => lengthOf(cm, metric), T = 18;
  const gable = m.roof === 'gable', rise = W * .42, hTop = gable ? 300 + rise + 26 : 322, wNom = 411.4;
  const GAP = 96, s = Math.min((VW - 78 - GAP - 66) / (L + W), (VH - 60 - 98 - 178) / (W + hTop)), w1 = L * s, w2 = W * s;
  const x0 = (VW - (w1 + GAP + w2)) / 2 + 12, yPlan = 58, yEl = yPlan + W * s + 98, base = yEl + hTop * s, x2 = x0 + w1 + GAP;
  let out = '', k = 0;
  const G = (inner, id) => { out += `<g data-k="${id ?? ''}" style="--k:${k * 110}ms">${inner}</g>`; k++; };
  const ln = (d, c = 'ln') => `<path class="${c}"${c === 'ln' ? ' pathLength="1"' : ''} d="${d}"/>`, rect = (x, y, w, h, c) => w > .05 && h > .05 ? `<rect class="${c}"${c === 'ln' ? ' pathLength="1"' : ''} x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}"/>` : '', tx = (t, x, y, c = '', a = 'middle', turn) => `<text class="${c}" x="${r1(x)}" y="${r1(y)}" text-anchor="${a}"${turn ? ` transform="rotate(${turn} ${r1(x)} ${r1(y)})"` : ''}>${t}</text>`;
  const tick = (x, y) => `M${r1(x - 3)} ${r1(y + 3)}L${r1(x + 3)} ${r1(y - 3)}`;
  /** A string of dimensions along y (xs: the points, px), each its length in cm; the figure left out where there is no room. */
  const dimH = (xs, cms, y, up = true) => { let d = `M${r1(xs[0] - 5)} ${r1(y)}H${r1(xs.at(-1) + 5)}`, t = ''; xs.forEach(x => { d += tick(x, y) + `M${r1(x)} ${r1(y + (up ? 4 : -4))}V${r1(y + (up ? 9 : -9))}`; }); cms.forEach((c, q) => { const w = xs[q + 1] - xs[q], f = len(c); if (w > f.length * 4.7) t += tx(f, (xs[q] + xs[q + 1]) / 2, y - 3, 'd'); }); return ln(d, 'dim') + t; };
  const dimV = (ys, cms, x, left = true) => { let d = `M${r1(x)} ${r1(Math.min(...ys) - 5)}V${r1(Math.max(...ys) + 5)}`, t = ''; ys.forEach(y => { d += tick(x, y) + `M${r1(x + (left ? 4 : -4))} ${r1(y)}H${r1(x + (left ? 9 : -9))}`; }); cms.forEach((c, q) => { const h = Math.abs(ys[q + 1] - ys[q]), f = len(c); if (h > f.length * 4.7) t += tx(f, x - 3, (ys[q] + ys[q + 1]) / 2, 'd', 'middle', -90); }); return ln(d, 'dim') + t; };
  const bubble = (t, x, y) => `<circle class="bub" cx="${r1(x)}" cy="${r1(y)}" r="7.5"/>${tx(t, x, y + 3.2, 'g')}`;
  const head = (t, x, y, sub) => `${ln(`M${r1(x)} ${r1(y + 4)}h${r1(Math.max(60, t.length * 8.2))}`, 'thin')}${tx(t, x, y, 'h', 'start')}${sub ? tx(sub, x, y + 14, 's', 'start') : ''}`;

  // ---- the openings, a side at a time, marked and counted for the schedule
  const open = (len0, kind) => kind === 'glass' ? [[-len0 / 2 + 30, len0 / 2 - 30, 20, 246]] : kind === 'bays' ? (len0 > 900 ? [[-len0 * .43, -len0 * .19, 0, 240], [-len0 * .07, len0 * .1, 72, 230], [len0 * .2, len0 * .42, 0, 240]] : [[-len0 * .3, len0 * .06, 0, 240]]) : kind === 'door' ? [[-len0 * .3, len0 * .02, 0, 236], [len0 * .14, len0 * .36, 90, 226]] : kind === 'window' ? (len0 > 600 ? [[-len0 * .32, -len0 * .08, 80, 226], [len0 * .12, len0 * .36, 80, 226]] : [[-len0 * .22, len0 * .22, 90, 226]]) : [];
  const iL = L - 32, iW = W - 32, sides = { front: [m.front, iL], back: [m.back, iL], left: [m.left, iW], right: [m.right, iW] }, SCH = [], marks = {};
  let nw = 0, nd = 0;
  for (const [id, [kind, ln0]] of Object.entries(sides)) marks[id] = open(ln0, kind).map(([a, b, y0, y1]) => { const mk = y0 < 5 ? `D${++nd}` : `W${++nw}`; SCH.push([mk, y0 < 5 ? (b - a > 170 ? 'Sliding glass door' : 'Glazed door') : 'Window, triple glazed', b - a, y1 - y0]); return { a, b, y0, y1, mk }; });

  // ---- 1 the plan
  const X = (x) => x0 + (x + L / 2) * s, Z = (z) => yPlan + (z + W / 2) * s, t = T * s;
  const px = { front: (u) => [u, W / 2], back: (u) => [-u, -W / 2], left: (u) => [-L / 2, u], right: (u) => [L / 2, -u] };
  let cut = '', glass = '', notes = '';
  for (const [id, [kind]] of Object.entries(sides)) {
    const ends = id === 'front' || id === 'back', half = (ends ? L : W) / 2;
    if (!kind || kind === 'none') { const a = px[id](-half), b = px[id](half); notes += `<path class="dash" d="M${r1(X(a[0]))} ${r1(Z(a[1]))}L${r1(X(b[0]))} ${r1(Z(b[1]))}"/>`; continue; }
    let u = -half; const seg = (a, b) => { const p = px[id](a), q = px[id](b), xa = Math.min(X(p[0]), X(q[0])), za = Math.min(Z(p[1]), Z(q[1])), w = ends ? Math.abs(X(q[0]) - X(p[0])) : t, h = ends ? t : Math.abs(Z(q[1]) - Z(p[1])); return [id === 'right' ? xa - t : xa, id === 'front' ? za - t : za, w, h]; };
    for (const q of marks[id]) {
      cut += rect(...seg(u, q.a), 'cut'); u = q.b;
      const [gx, gy, gw, gh] = seg(q.a, q.b), mid = [gx + gw / 2, gy + gh / 2];
      glass += rect(gx, gy, gw, gh, 'paper');
      if (q.y0 >= 5) glass += rect(gx, gy, gw, gh, 'thin') + (ends ? ln(`M${r1(gx)} ${r1(mid[1])}h${r1(gw)}`, 'ln') : ln(`M${r1(mid[0])} ${r1(gy)}v${r1(gh)}`, 'ln'));
      else if (q.b - q.a > 170) glass += ends ? ln(`M${r1(gx)} ${r1(mid[1] - 1.6)}h${r1(gw * .54)}M${r1(gx + gw * .46)} ${r1(mid[1] + 1.6)}h${r1(gw * .54)}`, 'ln') + rect(gx, gy, gw, gh, 'hair') : ln(`M${r1(mid[0] - 1.6)} ${r1(gy)}v${r1(gh * .54)}M${r1(mid[0] + 1.6)} ${r1(gy + gh * .46)}v${r1(gh * .54)}`, 'ln') + rect(gx, gy, gw, gh, 'hair');
      else { const dw = (q.b - q.a) * s, out2 = id === 'front' ? [gx, gy + gh, `M${r1(gx)} ${r1(gy + gh)}v${r1(dw)}A${r1(dw)} ${r1(dw)} 0 0 0 ${r1(gx + dw)} ${r1(gy + gh)}`] : id === 'left' ? [0, 0, `M${r1(gx)} ${r1(gy)}h${r1(-dw)}A${r1(dw)} ${r1(dw)} 0 0 0 ${r1(gx)} ${r1(gy + dw)}`] : [0, 0, `M${r1(gx + gw)} ${r1(gy)}h${r1(dw)}A${r1(dw)} ${r1(dw)} 0 0 1 ${r1(gx + gw)} ${r1(gy + dw)}`]; glass += ln(out2[2], 'thin') + rect(gx, gy, gw, gh, 'hair'); }
      const off = 12, quarter = -gw * .3, inn = id === 'front' ? [quarter, -off] : id === 'back' ? [quarter, off + 5] : id === 'left' ? [off + 3, 3] : [-off - 3, 3];
      notes += tx(q.mk, mid[0] + inn[0], mid[1] + inn[1] + (id === 'front' ? -4 : id === 'back' ? 4 : 0), 's');
    }
    cut += rect(...seg(u, half), 'cut');
  }
  G(bubble('1', X(-L / 2), yPlan - 34) + bubble('2', X(L / 2), yPlan - 34) + ln([X(-L / 2), X(L / 2)].map(q => `M${r1(q)} ${r1(yPlan - 26)}V${r1(Z(W / 2) + 12)}M${r1(q)} ${r1(yEl - 10)}V${r1(base + 8)}`).join(''), 'axis') + bubble('A', x0 - 58, Z(-W / 2)) + bubble('B', x0 - 58, Z(W / 2)) + ln(`M${r1(x0 - 50)} ${r1(Z(-W / 2))}H${r1(X(L / 2) + 8)}M${r1(x0 - 50)} ${r1(Z(W / 2))}H${r1(X(L / 2) + 8)}`, 'axis'));
  G(rect(X(-L / 2), Z(-W / 2), w1, W * s, 'paper') + cut + rect(X(-L / 2), Z(-W / 2), w1, W * s, 'ln') + glass);
  // (the furniture the model has; the bath core's plant)
  const list = (L < 900 && FURNISH[m.room + '_s']) || FURNISH[m.room] || [];
  let furn = ''; const dots = [];
  for (const [name, x, z, turn] of [...list, ...(m.stair && L < 900 ? [['stair', 104, 152]] : [])]) furn += symbolOf(name, X(x), Z(z), turn ?? 0, s);
  if (m.room === 'bath') { const bx = L / 2 - 150; furn += rect(X(bx - 2), Z(-W / 2 + 20), 4 * s, (W - 40) * s, 'cut') + `<circle class="thin" cx="${r1(X(bx + 70))}" cy="${r1(Z(-W / 2 + 60))}" r="${r1(30 * s)}"/>` + tx('WH', X(bx + 70), Z(-W / 2 + 60) + 3, 's') + rect(X(L / 2 - 37), Z(W / 2 - 140), 14 * s, 60 * s, 'thin') + rect(X(bx + 25), Z(-W / 2 + 135), 70 * s, 10 * s, 'thin') + tx('MANIFOLD', X(bx + 60), Z(-W / 2 + 165) + 4, 's') + ln(`M${r1(X(bx + 60))} ${r1(Z(-W / 2 + 145))}V${r1(Z(W / 2 - 60))}H${r1(X(-L / 2 + 60))}V${r1(Z(W / 2 - 110))}H${r1(X(bx - 30))}`, 'hot'); }
  G(furn);
  const area = areaOf(L, wNom, metric), lx = m.room === 'living' ? 118 : m.room === 'kitchen' ? (L < 900 ? 190 : -120) : m.room === 'bath' ? -40 : L < 900 ? -150 : 205, lz = m.room === 'living' ? -96 : m.room === 'kitchen' ? (L < 900 ? -10 : 118) : m.room === 'bath' ? 34 : L < 900 ? 130 : -20;
  G(notes + `<rect class="paper" x="${r1(X(lx) - 40)}" y="${r1(Z(lz) - 13)}" width="80" height="27" opacity=".88"/>` + tx(ROOM_NAMES[m.room] ?? '', X(lx), Z(lz) - 2, 'r') + tx(area, X(lx), Z(lz) + 10, 'n'));
  // the section's line through it
  const sx = L * (m.room === 'bath' ? -.28 : .02);
  G(ln(`M${r1(X(sx))} ${r1(yPlan - 16)}V${r1(Z(W / 2) + 20)}`, 'axis') + `<path class="dim" d="M${r1(X(sx))} ${r1(yPlan - 16)}h10l-4 -3m4 3l-4 3M${r1(X(sx))} ${r1(Z(W / 2) + 20)}h10l-4 -3m4 3l-4 3"/>` + tx('A', X(sx) - 6, yPlan - 12, 'g') + tx('A', X(sx) - 6, Z(W / 2) + 24, 'g'));
  // its dimensions: overall over it, the front's openings under it, its width at its left
  const strip = (q) => { const p = [-L / 2]; for (const o2 of q) p.push(o2.a, o2.b); p.push(L / 2); return p; };
  const fr = strip(marks.front), yD = Z(W / 2) + 42;
  G(dimH([X(-L / 2), X(L / 2)], [L], yPlan - 18) + (marks.front.length ? dimH(fr.map(X), fr.slice(1).map((v, q) => v - fr[q]), yD, false) : '') + dimV([Z(-W / 2), Z(W / 2)], [wNom], X(L / 2) + 26, false));
  G(head('1  Plan', x0, Z(W / 2) + 64, metric ? 'Scale 1:50 · dimensions in metres' : 'Scale 1:50 · dimensions in feet and inches'));

  // ---- 2, 3 the elevations
  const Y = (y) => base - y * s;
  const elev = (xL, wide, kind, mk, isEnd) => {
    const XE = (u) => xL + (u + wide / 2) * s, off = 16, none = !kind || kind === 'none';
    let g = rect(XE(-wide / 2), Y(300), wide * s, 276 * s, 'paper'), h = '';
    if (none) h += ln(`M${r1(XE(-wide / 2 + off))} ${r1(Y(296))}L${r1(XE(wide / 2 - off))} ${r1(Y(26))}M${r1(XE(-wide / 2 + off))} ${r1(Y(26))}L${r1(XE(wide / 2 - off))} ${r1(Y(296))}`, 'hair') + tx('Open to the next module', XE(0), Y(150), 's');
    else {
      const step = m.clad === 'charcoal' ? 16 : m.clad === 'sage' ? 30 : 15, insets = !isEnd && kind === 'bays' ? mk.slice(1).map((q, j) => [mk[j].b, q.a]) : [];
      for (const [a, b] of insets) g += rect(XE(a), Y(300), (b - a) * s, 276 * s, 'tone');
      let d = ''; for (let u = -wide / 2 + off + step / 2; u < wide / 2 - off; u += step) { if (insets.some(([a, b]) => u > a && u < b)) continue; const q = mk.find(o2 => u > o2.a - 5 && u < o2.b + 5); if (!q) d += `M${r1(XE(u))} ${r1(Y(300))}V${r1(Y(24))}`; else { d += `M${r1(XE(u))} ${r1(Y(300))}V${r1(Y(q.y1 + 24))}`; if (q.y0 > 5) d += `M${r1(XE(u))} ${r1(Y(q.y0 + 24))}V${r1(Y(24))}`; } }
      h += ln(d, 'hair');
      for (const q of mk) { const gx = XE(q.a), gy = Y(q.y1 + 24), gw = (q.b - q.a) * s, gh = (q.y1 - q.y0) * s; h += rect(gx, gy, gw, gh, 'glass') + rect(gx + 2, gy + 2, gw - 4, gh - 4, 'thin'); if (q.b - q.a > 170) h += ln(`M${r1(gx + gw / 2)} ${r1(gy)}v${r1(gh)}`, 'thin'); h += ln(`M${r1(gx + gw * .2)} ${r1(gy + gh * .55)}l${r1(gw * .16)} ${r1(-gh * .22)}M${r1(gx + gw * .26)} ${r1(gy + gh * .62)}l${r1(gw * .2)} ${r1(-gh * .28)}`, 'hair') + tx(q.mk, gx + gw / 2, gy - 3, 's'); }
      h += ln(`M${r1(XE(-wide / 2 + 10))} ${r1(Y(300))}V${r1(Y(24))}M${r1(XE(wide / 2 - 10))} ${r1(Y(300))}V${r1(Y(24))}`, 'ln');
    }
    h += rect(XE(-wide / 2), Y(300), wide * s, 276 * s, 'ln') + rect(XE(-wide / 2 - 1), Y(24), (wide + 2) * s, 24 * s, 'cut');
    if (gable && isEnd) h += `<path class="paper" d="M${r1(XE(-wide / 2 - 22))} ${r1(Y(300))}L${r1(XE(0))} ${r1(Y(300 + rise + 18))}L${r1(XE(wide / 2 + 22))} ${r1(Y(300))}Z"/>` + ln(`M${r1(XE(-wide / 2 - 22))} ${r1(Y(296))}L${r1(XE(0))} ${r1(Y(300 + rise + 20))}L${r1(XE(wide / 2 + 22))} ${r1(Y(296))}M${r1(XE(-wide / 2))} ${r1(Y(300))}L${r1(XE(0))} ${r1(Y(300 + rise))}L${r1(XE(wide / 2))} ${r1(Y(300))}Z`, 'ln');
    else if (gable) { let d = ''; for (let u = -wide / 2; u < wide / 2 + 20; u += 45) d += `M${r1(XE(u))} ${r1(Y(296))}V${r1(Y(300 + rise + 16))}`; h += rect(XE(-wide / 2 - 22), Y(300 + rise + 20), (wide + 44) * s, (rise + 24) * s, 'paper') + ln(d, 'hair') + rect(XE(-wide / 2 - 22), Y(300 + rise + 20), (wide + 44) * s, (rise + 24) * s, 'ln') + ln(`M${r1(XE(-wide / 2 - 22))} ${r1(Y(300 + rise + 10))}h${r1((wide + 44) * s)}`, 'thin'); }
    else h += rect(XE(-wide / 2 - 4), Y(320), (wide + 8) * s, 20 * s, 'tone') + rect(XE(-wide / 2 - 4), Y(320), (wide + 8) * s, 20 * s, 'ln');
    if (!gable && m.terrace && !isEnd) { let d = ''; for (let q = 0; q <= 4; q++) d += `M${r1(XE(-wide / 2 + 25 + q * (wide - 50) / 4))} ${r1(Y(320))}V${r1(Y(400))}`; void d; }
    return g + h;
  };
  const ground = (xa, xb) => { let d = `M${r1(xa)} ${r1(base)}H${r1(xb)}`; for (let q = xa + 4; q < xb - 4; q += 9) d += `M${r1(q + 5)} ${r1(base)}l-5 5`; return ln(d, 'thin'); };
  G(elev(x0, L, m.front, marks.front, false) + ground(x0 - 18, x0 + w1 + 18));
  const lv = (y, x, t2, dy = 0) => ln(`M${r1(x)} ${r1(Y(y))}h16M${r1(x + 4)} ${r1(Y(y) - 5)}l4 5l4 -5z${dy ? `M${r1(x + 16)} ${r1(Y(y))}l3 ${dy}` : ''}`, 'dim') + tx(t2, x + 21, Y(y) + 2.6 + dy, 'd', 'start');
  const sign = (cm) => (cm >= 0 ? '+' : '−') + len(Math.abs(cm));
  G(dimH([X(-L / 2), X(L / 2)], [L], base + 22, false) + lv(26, x0 + w1 + 8, metric ? '±0.00' : '±0′-0″') + lv(300, x0 + w1 + 8, sign(274), gable ? 0 : 6) + lv(gable ? 300 + rise + 20 : 320, x0 + w1 + 8, sign((gable ? 300 + rise + 20 : 320) - 26), gable ? 0 : -4) + dimV([Y(0), Y(26), Y(300), Y(gable ? 300 + rise + 20 : 320)], [26, 274, gable ? rise + 20 : 20], x0 - 24));
  G(head('2  Front elevation', x0, base + 46, `Cladding: ${clad}`));
  G(elev(x2, W, m.right, marks.right, true) + ground(x2 - 18, x2 + w2 + 18));
  G(dimH([x2, x2 + w2], [wNom], base + 22, false) + head('3  End elevation', x2, base + 46, 'Right-hand end'));

  // ---- 4 the section: the floor, the walls, the roof as they are made; at the plan's height, over the end elevation
  const yS = Z(W / 2) - 6, ks = Math.min(w2 / W, (W * s - 8) / (gable ? 540 : 330)), xs = x2 + (w2 - W * ks) / 2, SX = (z) => xs + (z + W / 2) * ks, SY = (y) => yS - y * ks;
  let sec = '';
  // the floor: underside board, joists (seen along), foam, pipes, deck
  sec += rect(SX(-W / 2), SY(4), W * ks, 4 * ks, 'cut') + rect(SX(-W / 2), SY(24), W * ks, 20 * ks, 'ins') + rect(SX(-W / 2), SY(28), 8 * ks, 24 * ks, 'wood') + rect(SX(W / 2 - 8), SY(28), 8 * ks, 24 * ks, 'wood') + rect(SX(-W / 2), SY(32), W * ks, 4 * ks, 'wood');
  for (let z = -W / 2 + 30; z < W / 2 - 10; z += 42) sec += `<circle class="hot" cx="${r1(SX(z))}" cy="${r1(SY(26))}" r="1.3"/>`;
  // the walls, cut (an opening where the section passes one)
  const wallCut = (zOut, dir, q) => { const z = (a, b) => [Math.min(SX(zOut + dir * a), SX(zOut + dir * b)), Math.abs(b - a) * ks]; const lay = (y0, y1) => { if (y1 - y0 < 4) return ''; const [a1, w1b] = z(0, 3), [a2, w2b] = z(5, 20), [a3, w3b] = z(20, 23); return rect(a1, SY(y1), w1b, (y1 - y0) * ks, 'cut') + rect(a2, SY(y1), w2b, (y1 - y0) * ks, 'ins') + rect(a3, SY(y1), w3b, (y1 - y0) * ks, 'thin'); }; if (!q) return lay(32, 300); const [gx, gw] = z(8, 14); return lay(32, q.y0 + 24) + lay(q.y1 + 24, 300) + rect(gx, SY(q.y1 + 24), gw, (q.y1 - q.y0) * ks, 'glass'); };
  const hit = (id) => marks[id].find(q => { const c = id === 'front' ? sx : -sx; return c > q.a && c < q.b; });
  if (m.back && m.back !== 'none') sec += wallCut(-W / 2, 1, hit('back')); else sec += ln(`M${r1(SX(-W / 2))} ${r1(SY(32))}V${r1(SY(300))}`, 'dash');
  if (m.front && m.front !== 'none') sec += wallCut(W / 2, -1, hit('front')); else sec += ln(`M${r1(SX(W / 2))} ${r1(SY(32))}V${r1(SY(300))}`, 'dash');
  // the roof: a flat panel, or the gable's two slopes
  if (gable) sec += `<path class="ins" d="M${r1(SX(-W / 2 - 20))} ${r1(SY(300))}L${r1(SX(0))} ${r1(SY(300 + rise))}L${r1(SX(W / 2 + 20))} ${r1(SY(300))}L${r1(SX(W / 2 + 20))} ${r1(SY(318))}L${r1(SX(0))} ${r1(SY(318 + rise))}L${r1(SX(-W / 2 - 20))} ${r1(SY(318))}Z"/>`;
  else sec += rect(SX(-W / 2 - 2), SY(318), (W + 4) * ks, 18 * ks, 'ins') + rect(SX(-W / 2 - 2), SY(321), (W + 4) * ks, 3 * ks, 'cut');
  sec += ln(`M${r1(SX(-W / 2 + 23))} ${r1(SY(296))}H${r1(SX(W / 2 - 23))}`, 'thin') + ln(`M${r1(SX(-W / 2 - 12))} ${r1(SY(0))}H${r1(SX(W / 2 + 12))}`, 'thin');
  // a person, for the height
  { const X0 = SX(W * .1), p = (z, y) => `${r1(X0 + z * ks)} ${r1(SY(32 + y))}`; sec += `<circle class="thin" cx="${r1(X0)}" cy="${r1(SY(32 + 164))}" r="${r1(10 * ks)}"/>` + ln(`M${p(-20, 145)}L${p(20, 145)}L${p(13, 88)}L${p(11, 0)}L${p(2, 0)}L${p(0, 80)}L${p(-2, 0)}L${p(-11, 0)}L${p(-13, 88)}Z`, 'thin'); }
  G(sec);
  const rv = (r, si) => metric ? `RSI ${si}` : `R-${r}`;
  G(dimV([SY(32), SY(296)], [264], SX(-W / 2) - 16) + tx(`Roof ${rv(60, '10.6')}`, SX(0), SY(gable ? 338 + rise : 332), 'n') + tx(`Floor ${rv(42, '7.4')}`, SX(0), SY(0) + 11, 'n') + (m.front && m.front !== 'none' ? tx(`Wall ${rv(29, '5.1')}`, SX(W / 2) + 6, SY(150), 'n', 'start') : tx(`Wall ${rv(29, '5.1')}`, SX(-W / 2) + 30 * ks, SY(170), 'n', 'start')) + head('4  Section A–A', x2, Z(W / 2) + 64, 'Ceiling height as dimensioned'));

  // ---- the foot: the schedule of openings, the notes, the title
  const yF = VH - 100, rows = SCH.slice(0, 6);
  let sch = head('Openings', 22, yF, ''); rows.forEach(([mk, name, w, h], q) => { const y = yF + 18 + q * 12.4; sch += tx(mk, 22, y, 'n', 'start') + tx(name, 46, y, 'n', 'start') + tx(`${len(w)} × ${len(h)}`, 250, y, 'd', 'end') + ln(`M22 ${r1(y + 3.6)}H250`, 'hair'); });
  if (!rows.length) sch += tx('None: this module is glazed through the ones beside it.', 22, yF + 18, 'n', 'start');
  G(sch);
  const NOTES = [`Frame: ${metric ? '38 × 140' : '2×6'} studs at ${metric ? '600 mm' : '24″'}, joists at ${metric ? '500 mm' : '20″'}.`, 'Airtight board taped at every joint; windows sealed to it.', `Cladding on battens over a ${metric ? '19 mm' : '¾″'} drained gap.`, m.room === 'bath' ? 'Water, waste and power join the site here, at one point.' : 'Water and power plug into the bath core next door.', 'Lifted at four points through the floor frame.'];
  let nt = head('Notes', 290, yF, ''); NOTES.forEach((q, j) => { nt += tx(`${j + 1}`, 290, yF + 18 + j * 12.4, 'n', 'start') + tx(q, 304, yF + 18 + j * 12.4, 'n', 'start'); });
  G(nt);
  const bx = 610, bw = VW - bx - 18, by = yF - 12, bh = 96;
  // a scale bar, its length round in the sheet's units
  const unit = metric ? 100 : 30.48, bar = metric ? [0, 1, 2, 3] : [0, 3, 6, 9];
  let sb = ''; for (let q = 0; q < 3; q++) sb += rect(bx + 14 + bar[q] * unit * s, by + 70, (bar[q + 1] - bar[q]) * unit * s, 5, q % 2 ? 'thin' : 'cut'); bar.forEach(q => { sb += tx(`${q}`, bx + 14 + q * unit * s, by + 86, 's'); }); sb += tx(metric ? 'm' : 'ft', bx + 14 + bar[3] * unit * s + 10, by + 86, 's', 'start');
  G(rect(bx, by, bw, bh, 'ln') + ln(`M${bx} ${by + 30}h${bw}M${bx} ${by + 58}h${bw}M${bx + bw - 92} ${by + 58}v${bh - 58}`, 'thin') + tx('FIELDHOUSE HOMES', bx + 14, by + 19, 'h', 'start') + tx(`The ${home} · module ${i + 1} of ${n}`, bx + bw - 12, by + 19, 'n', 'end') + tx(`${ROOM_NAMES[m.room] ?? ''} module`, bx + 14, by + 48, 'r', 'start') + tx('Plan · elevations · section', bx + bw - 12, by + 48, 'n', 'end') + sb + tx(`D-0${i + 1}`, bx + bw - 12, by + 84, 'r', 'end'));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VW} ${VH}" data-box="0 0 ${VW} ${VH}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${ROOM_NAMES[m.room] ?? ''} module: plan, elevations and section">${out}</svg>`;
}

;return { build: typeof build === 'function' ? build : null, update: typeof update === 'function' ? update : null };
})();
if (!__components["studio"].build) throw new Error("3D component \"studio\" defines no function build(p, x).");
__components["factory"] = (function () {
// generated by showcases/homes/board/make-board.ts from kit.js and factory.js: change those, not this
const LAYOUT = {"sheet":{"design":[-7000,-2500],"build":[0,-2500],"move":[7000,-2500],"set":[-7000,2650],"live":[0,2650],"block":[7000,2650]},"panel":[6600,4800],"panels":{"design":[-8485,1414],"build":[-3536,-3536],"move":[1414,-8485],"set":[-1202,8697],"live":[3748,3748],"block":[8697,-1202]}};
// ==== Fieldhouse Homes: the kit every part of the board builds from (showcases/homes/board/kit.js). make-board.ts puts
// it in front of each part's own code, after LAYOUT (where each stage's drawing lies on the sheet), so the parts share one
// way of drawing a home: textures that keep their size in cm, walls with their openings, modules, the four homes a
// client can choose, the furniture from the model kit (showcases/homes/blender/kit.py), words printed on the sheet.
// What is heavy is made once for the page (globalThis.__fieldhouse): the textures, the kit's file. Units cm, y up.
const FH = globalThis.__fieldhouse ??= { tex: {}, tmats: {}, kit: null, asked: false, waiters: [] };
const ASSETS = __MEDIA + '';
const T = 16;   // a wall's thickness
const B = 30;   // the plinth the ground modules stand on
const H0 = 300; // a module's height, floor cassette to roof cassette

// ---- the fixed camera (yaw 45, pitch 30, orthographic): the sheet's own across and down, on the paper and in the air
const SQ2 = Math.SQRT2;
/** A point on the paper from where it is on the sheet: cm across (right), cm down. */
function onSheet(sx, sy) { return [(sx + 2 * sy) / SQ2, (2 * sy - sx) / SQ2]; }
/** The sheet's right and up as world directions (what faces the camera lies in their plane). */
const RIGHT = new THREE.Vector3(Math.SQRT1_2, 0, -Math.SQRT1_2), UPV = new THREE.Vector3(-.35355, .86603, -.35355), TOWARD = new THREE.Vector3(.61237, .5, .61237);
/** A point on a plane facing the camera through p: u cm right, v cm up (as the sheet reads). */
function faceAt(p, u, v, out = []) { out[0] = p[0] + RIGHT.x * u + UPV.x * v; out[1] = p[1] + RIGHT.y * u + UPV.y * v; out[2] = p[2] + RIGHT.z * u + UPV.z * v; return out; }

// ---- textures, generated once for the page: birch ply panels, planks, the roof membrane, concrete, plaster, film
function tex(kind) {
  if (FH.tex[kind]) return FH.tex[kind];
  const N = 512, cv = document.createElement('canvas'); cv.width = cv.height = N; const c = cv.getContext('2d'), r = rng(kind.length * 97 + 3);
  const base = { birch: '#b3875b', plank: '#ab8259', membrane: '#5a5754', concrete: '#cdcac3', plaster: '#f2eee6', floor: '#e6d2b0', film: '#f4f3ef', slab: '#dad6cd', ply: '#e9dcc3' }[kind] ?? '#e8e2d6';
  c.fillStyle = base; c.fillRect(0, 0, N, N);
  const grain = (a, n, len) => { for (let i = 0; i < n; i++) { c.strokeStyle = `rgba(120,85,45,${a * (.4 + r() * .6)})`; c.lineWidth = .6 + r() * 1.2; const x = r() * N, y = r() * N; c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + len * .3, y + (r() - .5) * 6, x + len * .7, y + (r() - .5) * 6, x + len, y + (r() - .5) * 4); c.stroke(); } };
  const speck = (n, dark, light) => { for (let i = 0; i < n; i++) { c.fillStyle = r() < .5 ? dark : light; const q = .8 + r() * 1.6; c.fillRect(r() * N, r() * N, q, q); } };
  if (kind === 'birch' || kind === 'floor' || kind === 'plank' || kind === 'ply') { c.save(); if (kind === 'birch') { c.translate(N, 0); c.rotate(Math.PI / 2); } grain(kind === 'ply' ? .1 : .16, 180, 160); c.restore(); }
  // (vertical timber boards, eight to the tile: each its own tone, a dark joint between, as the reference's cladding)
  if (kind === 'birch') { for (let b = 0; b < 8; b++) { const x0 = b * N / 8; c.fillStyle = r() < .5 ? `rgba(70,36,12,${.03 + r() * .13})` : `rgba(255,226,180,${.03 + r() * .12})`; c.fillRect(x0, 0, N / 8, N); c.fillStyle = 'rgba(58,32,14,.62)'; c.fillRect(x0, 0, 2.6, N); c.fillStyle = 'rgba(255,235,200,.16)'; c.fillRect(x0 + 2.6, 0, 1.4, N); } }
  if (kind === 'floor') { c.fillStyle = 'rgba(90,62,35,.32)'; for (let i = 0; i < 4; i++) c.fillRect(0, i * N / 4, N, 2); for (let i = 0; i < 4; i++) c.fillRect(((i * 0.37) % 1) * N, i * N / 4, 2, N / 4); }
  if (kind === 'plank') { c.fillStyle = 'rgba(60,36,16,.55)'; c.fillRect(0, 0, N, 4); c.fillStyle = `rgba(70,36,12,${.05 + r() * .1})`; c.fillRect(0, 0, N, N); }
  if (kind === 'membrane') speck(7000, 'rgba(20,18,16,.25)', 'rgba(255,255,255,.07)');
  if (kind === 'concrete' || kind === 'slab') speck(kind === 'slab' ? 5000 : 9000, 'rgba(90,85,78,.2)', 'rgba(255,255,255,.25)');
  if (kind === 'slab') { c.strokeStyle = 'rgba(90,85,78,.18)'; c.lineWidth = 1.5; c.strokeRect(0, 0, N, N); }
  if (kind === 'plaster') speck(2500, 'rgba(120,110,95,.08)', 'rgba(255,255,255,.2)');
  if (kind === 'film') { for (let i = 0; i < 40; i++) { c.strokeStyle = `rgba(150,150,150,${.05 + r() * .08})`; c.lineWidth = 1 + r() * 3; c.beginPath(); const y = r() * N; c.moveTo(0, y); c.bezierCurveTo(N * .3, y + (r() - .5) * 60, N * .6, y + (r() - .5) * 60, N, y + (r() - .5) * 30); c.stroke(); } }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  t.userData = { cm: { birch: 120, floor: 240, plank: 160, membrane: 200, concrete: 200, plaster: 200, film: 300, slab: 400, ply: 200 }[kind] ?? 200 };
  return FH.tex[kind] = t;
}
function texMat(kind, own) { const make = () => new THREE.MeshStandardMaterial({ color: '#ffffff', map: tex(kind), roughness: .92, metalness: 0, envMapIntensity: .3 }); if (own) return make(); return FH.tmats[kind] ??= make(); }
/** A box standing on y 0, centred on x and z, its texture (a kind, or a textured material) keeping its size in cm on every face. */
function texBox(w, h, d, kind, own) {
  const g = new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), mt = kind.isMaterial ? kind : texMat(kind, own), cm = mt.map?.userData?.cm ?? 200, uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) { const i = f * 4 + v; uv.setXY(i, uv.getX(i) * dims[f][0] / cm, uv.getY(i) * dims[f][1] / cm); }
  const m = new THREE.Mesh(g, mt); m.castShadow = m.receiveShadow = true; return m;
}
/** A plain box standing on y 0 in a material (made fresh: it is merged later). */
function pbox(w, h, d, mt) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), mt.isMaterial ? mt : mat(mt)); m.castShadow = m.receiveShadow = true; return m; }
/** An upholstered piece: a rounded slab standing on y 0. */
function soft(w, h, d, col, r) { return slab(w, h, d, col, { r: r ?? Math.min(w, d) * .12, b: Math.min(h, 8) * .5, bb: 1.5 }); }
function slash(x, y, z) { const s = 30; return [[x - s, y, z + s], [x + s, y, z - s]]; }
/** Solid lines (pairs of points) in screen pixels' width. */
function solidLines(pts, o) {
  const g = new LINES.LineSegmentsGeometry(); g.setPositions(pts.flat());
  const m = new LINES.LineMaterial({ color: o.col, linewidth: o.w, worldUnits: false, transparent: true, opacity: o.opacity ?? 1 }); m.userData.px = o.w;
  const l = new LINES.LineSegments2(g, m); l.userData.noInk = true; l.userData.noAO = true; l.castShadow = false; return l;
}
/** A polyline's points [[x, y, z]…] as segment pairs. */
function segs(pts) { const out = []; for (let i = 1; i < pts.length; i++) out.push(pts[i - 1], pts[i]); return out; }
/** A flat arrowhead lying on the paper at p, pointing along dir (x, z). */
function arrowHead(p, dir, col, s) {
  const d = new THREE.Vector3(dir[0], 0, dir[1]).normalize(), h = new THREE.Mesh(shared(`arrowhead${s ?? 1}`, () => new THREE.ConeGeometry(22 * (s ?? 1), 70 * (s ?? 1), 3)), mat(col ?? P.terra));
  h.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); h.position.set(p[0], p[1] ?? 5, p[2]); h.scale.z = .15; h.userData.noInk = true; h.castShadow = false; return h;
}

// ---- words printed on the sheet: a canvas facing the camera, as a drawing's lettering (never inked, never shadowed)
const FONT = '"Lesson Inter", Inter, -apple-system, "Helvetica Neue", Arial, sans-serif';
/**
 * Lines of lettering [{ text, px, weight, col, track, caps }…] as a sprite h cm tall per 100 canvas px; o.align left |
 * centre | right (where p is), o.base top | middle | bottom.
 */
function lettering(lines, o) {
  o = o || {}; const pad = 8, cv = document.createElement('canvas'), c = cv.getContext('2d'), S = 2;
  const font = (l) => `${l.weight ?? 400} ${l.px * S}px ${l.serif ? '"Lesson Serif", "Source Serif 4", Georgia, serif' : FONT}`;
  let W = 0, Hh = pad * 2 * S;
  for (const l of lines) { c.font = font(l); const t = l.caps ? l.text.toUpperCase() : l.text; l._w = c.measureText(t).width + (l.track ?? 0) * l.px * S * Math.max(0, t.length - 1); W = Math.max(W, l._w); Hh += l.px * S * (l.lh ?? 1.25); }
  cv.width = Math.ceil(W + pad * 2 * S); cv.height = Math.ceil(Hh);
  let y = pad * S;
  for (const l of lines) {
    c.font = font(l); c.fillStyle = l.col ?? P.ink; c.textBaseline = 'top';
    const t = l.caps ? l.text.toUpperCase() : l.text, x0 = o.align === 'center' ? (cv.width - l._w) / 2 : o.align === 'right' ? cv.width - pad * S - l._w : pad * S;
    if (l.track) { let x = x0; for (const ch of t) { c.fillText(ch, x, y); x += c.measureText(ch).width + l.track * l.px * S; } }
    else c.fillText(t, x0, y);
    y += l.px * S * (l.lh ?? 1.25);
  }
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthWrite: false, toneMapped: false, depthTest: o.depthTest ?? false }));
  const k = (o.scale ?? 1) / S; s.scale.set(cv.width * k, cv.height * k, 1);
  s.center.set(o.align === 'center' ? .5 : o.align === 'right' ? 1 : 0, o.base === 'bottom' ? 0 : o.base === 'middle' ? .5 : 1);
  if (o.turn) s.material.rotation = o.turn;
  s.userData.noInk = true; s.userData.noAO = true; s.userData.flat = true; s.renderOrder = o.order ?? 6; s.name = 'lettering';
  return s;
}

// ---- what is still is drawn as few meshes as can be: every mesh under root baked into one per material (and per
// whether it is inked, shadowed), in root's own space; what is marked keep (or moves) is left as it is
function mergeStatic(root) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), M = new THREE.Matrix4(), N3 = new THREE.Matrix3(), v = new THREE.Vector3();
  const bins = new Map(), drop = [];
  const take = (o, geo, Mw) => {
    const key = [o.material.uuid, o.userData.noInk ? 1 : 0, o.userData.noAO ? 1 : 0, o.castShadow ? 1 : 0, o.renderOrder].join('|');
    let b = bins.get(key); if (!b) bins.set(key, b = { m: o.material, o, pos: [], nor: [], uv: [] });
    const g = geo.index ? geo.toNonIndexed() : geo, P3 = g.attributes.position, NN = g.attributes.normal, UV = g.attributes.uv;
    M.multiplyMatrices(inv, Mw); N3.getNormalMatrix(M);
    for (let i = 0; i < P3.count; i++) {
      v.fromBufferAttribute(P3, i).applyMatrix4(M); b.pos.push(v.x, v.y, v.z);
      if (NN) { v.fromBufferAttribute(NN, i).applyMatrix3(N3).normalize(); b.nor.push(v.x, v.y, v.z); } else b.nor.push(0, 1, 0);
      if (UV) b.uv.push(UV.getX(i), UV.getY(i)); else b.uv.push(0, 0);
    }
  };
  root.traverse(o => {
    if (o === root || !o.isMesh || o.userData.keep || Array.isArray(o.material) || o.isSkinnedMesh) return;
    for (let p = o.parent; p && p !== root; p = p.parent) if (p.userData.keep) return;
    if (o.isInstancedMesh) { const I = new THREE.Matrix4(), W = new THREE.Matrix4(); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, I); take(o, o.geometry, W.multiplyMatrices(o.matrixWorld, I)); } }
    else take(o, o.geometry, o.matrixWorld);
    drop.push(o);
  });
  for (const o of drop) o.parent?.remove(o);
  for (const b of bins.values()) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, b.m); m.castShadow = b.o.castShadow; m.receiveShadow = b.o.receiveShadow; m.renderOrder = b.o.renderOrder; Object.assign(m.userData, { noInk: b.o.userData.noInk, noAO: b.o.userData.noAO, merged: true });
    root.add(m);
  }
  return root;
}

// ---- claddings: the four a client chooses from (the signature mix keeps each module's own)
const CLAD = { birch: P.birch, sage: '#82906e', charcoal: '#4a4845', concrete: P.concrete };
const CLADS = ['mix', 'birch', 'sage', 'charcoal'];
function cladMat(clad) {
  if (clad === 'birch') return FH.birchMat ??= texMat('birch', true);
  return FH['clad_' + clad] ??= mat(CLAD[clad] ?? P.birch, { own: true });
}

// a wall len long and h high along x, its outside facing +z: solid, glass (a glazed front with mullions), window (two
// windows), door (a glazed door and a window), bays (a sliding glazed door, a window and a second door between panels,
// the panels between them inset in the other material: charcoal in a timber wall, timber in a charcoal or sage one),
// frame (posts only: the room seen into), clad in its module's material;
// charcoal walls carry standing seams, sage walls board-and-batten; o.lit: the glass is a warm-lit pane (evening)
function wall(len, h, kind, clad, o) {
  o = o || {}; const g = new THREE.Group(), own = cladMat(clad);
  if (kind === 'frame') { const n = Math.max(1, Math.round(len / 270)); for (let i = 0; i <= n; i++) { const ps = pbox(7, h, 9, P.birchDeep); ps.position.set(-len / 2 + 3.5 + i * (len - 7) / n, 0, 0); g.add(ps); } const tb = pbox(len, 9, 9, P.birchDeep); tb.position.y = h - 9; g.add(tb); return g; }
  const inset = kind === 'bays' ? cladMat(clad === 'birch' ? 'charcoal' : 'birch') : null, insets = [];
  const open = kind === 'glass' ? [[-len / 2 + 30, len / 2 - 30, 20, h - 30]]
    : kind === 'bays' ? (len > 900 ? [[-len * .43, -len * .19, 0, h - 36], [-len * .07, len * .1, 72, h - 46], [len * .2, len * .42, 0, h - 36]] : [[-len * .3, len * .06, 0, h - 36]])
    : kind === 'door' ? [[-len * .3, len * .02, 0, h - 40], [len * .14, len * .36, 90, h - 50]]
    : kind === 'window' ? (len > 600 ? [[-len * .32, -len * .08, 80, h - 50], [len * .12, len * .36, 80, h - 50]] : [[-len * .22, len * .22, 90, h - 50]]) : [];
  let u = -len / 2;
  const piece = (u0, u1, y0, y1, mt = own) => {
    if (u1 - u0 < 1 || y1 - y0 < 1) return;
    const b = mt.map ? texBox(u1 - u0, y1 - y0, T, mt) : pbox(u1 - u0, y1 - y0, T, mt); b.position.set((u0 + u1) / 2, y0, 0); g.add(b);
    if (!o.bare) { const pl = texBox(u1 - u0, y1 - y0, 1, 'plaster'); pl.position.set((u0 + u1) / 2, y0, -T / 2 - .6); pl.castShadow = false; g.add(pl); }
  };
  for (const [i, [a, b, y0, y1]] of open.entries()) { const ins = inset && i > 0; if (ins) insets.push([u, a]); piece(u, a, 0, h, ins ? inset : own); piece(a, b, 0, y0); piece(a, b, y1, h); u = b; glazing(g, a, b, y0, y1, kind === 'glass' || (kind === 'bays' && y0 === 0), o); }
  piece(u, len / 2, 0, h);
  const rib = clad === 'charcoal' ? [16, 4, 3, '#3b3936'] : clad === 'sage' ? [30, 5, 2.5, '#768465'] : null;
  if (rib) {
    const [step, wv, dv, col] = rib, rm = FH['rib_' + col] ??= mat(col);
    for (let i = 0, n = Math.floor(len / step); i < n; i++) { const x = -len / 2 + step / 2 + i * step; if (open.some(([a, b]) => x > a - 6 && x < b + 6) || insets.some(([a, b]) => x > a && x < b)) continue; const r = pbox(wv, h, dv, rm); r.position.set(x, 0, T / 2 + dv / 2); g.add(r); }
  }
  return g;
}
// an opening: a charcoal frame set back in a reveal, a sill that sticks out, the glass (warm-lit for the evening when
// o.lit), mullions on a glazed wall
function glazing(g, a, b, y0, y1, mullions, o) {
  const pane = new THREE.Mesh(new THREE.BoxGeometry(b - a, y1 - y0, 1).translate(0, (y1 - y0) / 2, 0), o.lit ? (FH.litPane ??= glowMat('#f6c27a', .9)) : (FH.pane ??= mat('#eef2f1', { transparent: true, opacity: .1, depthWrite: false })));
  pane.position.set((a + b) / 2, y0, o.lit ? -6 : -2); pane.userData.noAO = true; pane.userData.noInk = true; pane.castShadow = false; if (!o.lit) pane.userData.pane = true; g.add(pane);
  const fm = FH.frameMat ??= mat(P.charcoal), fr = (x, y, w, h, d, z) => { const m = pbox(w, h, d ?? 5, fm); m.position.set(x, y, z ?? -2); g.add(m); };
  fr((a + b) / 2, y1 - 6, b - a, 6, 7); fr(a + 3, y0, 6, y1 - y0, 7); fr(b - 3, y0, 6, y1 - y0, 7);
  if (y0 > 5) { fr((a + b) / 2, y0, b - a, 3.5); fr((a + b) / 2, y0 - 2.5, b - a + 8, 2.5, T + 7, 3.5); }
  else fr((a + b) / 2, 0, b - a, 2.5, T + 2, 0);
  if (mullions) { const n = Math.max(b - a > 200 ? 2 : 1, Math.round((b - a) / 280)); for (let i = 1; i < n; i++) fr(a + (b - a) * i / n, y0, 3, y1 - y0); }
  if (!o.bare) for (const x of [a, b]) { const rv = texBox(1, y1 - y0, T, 'plaster'); rv.position.set(x, y0, 0); g.add(rv); }
}

/**
 * One module from the kit: its floor cassette, corner posts, four walls by kind, its roof (a flat cassette, a gable, or
 * none), the room inside (furnished when the kit's file lands). spec: { size [L, H, W], clad, front, back, left, right,
 * room, roof: 'flat' | 'gable' | 'none', skylight, terrace }; o.lit: lit windows; o.bare: no plaster or room (a far house).
 * The module's own pieces are merged; its roof and room stay apart (they move, and the room may be hidden far out).
 */
function moduleOf(spec, o) {
  o = o || {}; const g = new THREE.Group(), [L, H, W] = spec.size, clad = spec.clad ?? 'birch';
  g.name = spec.id ?? 'module'; g.userData.spec = spec;
  const body = new THREE.Group(); body.name = 'body';
  const fascia = FH.fasciaMat ??= mat('#4a4845');
  FH.floorEdge ??= mat(P.birchDeep);   // (the timber edge other pieces still use: beams, joists)
  const floor = pbox(L + 3, 24, W + 3, fascia); body.add(floor);
  if (!o.bare) { const top = texBox(L - 2 * T, 2, W - 2 * T, 'floor'); top.position.y = 24; body.add(top); }
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const post = pbox(T + 2, H - 24, T + 2, fascia); post.position.set(x * (L - T) / 2, 24, z * (W - T) / 2); body.add(post); }
  const sides = { front: [0, W / 2 - T / 2, 0, L], back: [0, -W / 2 + T / 2, Math.PI, L], left: [-L / 2 + T / 2, 0, -Math.PI / 2, W], right: [L / 2 - T / 2, 0, Math.PI / 2, W] };
  for (const [side, [x, z, ry, len]] of Object.entries(sides)) {
    const kind = spec[side]; if (!kind || kind === 'none' || kind === 'layers') continue;
    const w = wall(len - 2 * T, H - 24, kind, clad, o); w.position.set(x, 24, z); w.rotation.y = ry; body.add(w);
  }
  // a downpipe down the back corner
  const dp = pbox(8, H + 10, 8, FH.frameMat ??= mat(P.charcoal)); dp.position.set(L / 2 - 14, 0, -W / 2 - 6); body.add(dp);
  g.add(mergeStatic(body));
  // the roof: a flat cassette (a concrete-grey membrane inside a charcoal rim), or a gable over the module
  const roof = new THREE.Group(); roof.name = 'roof'; roof.position.y = H;
  if (spec.roof === 'gable') roof.add(gable(L, W, clad));
  else if (spec.roof !== 'none') {
    const rim = pbox(L + 8, 20, W + 8, FH.rimMat ??= mat(P.charcoal)); roof.add(rim);
    const deck = texBox(L - 22, 2, W - 22, 'membrane'); deck.position.y = 20; roof.add(deck);
    if (spec.skylight) { const sk = pbox(120, 14, 90, FH.rimMat); sk.position.set(-L * .2, 20, 0); roof.add(sk); const gl = pbox(104, 2, 74, FH.skyGlass ??= mat('#c9d4d4')); gl.position.set(-L * .2, 34, 0); roof.add(gl); }
    roof.add(Object.assign(rod([L * .3, 20, -W * .25], [L * .3, 50, -W * .25], 5, P.charcoal), {}));
    if (spec.terrace) {
      const tz = W / 2 - 100;
      for (let i = 0; i < 8; i++) { const b = texBox(L - 60, 4, 19, 'plank'); b.position.set(0, 22, tz - 76 + i * 21.5); roof.add(b); }
      const rail = new THREE.Mesh(new THREE.BoxGeometry(L - 50, 95, 1.5).translate(0, 47.5, 0), FH.pane ??= mat('#eef2f1', { transparent: true, opacity: .1, depthWrite: false })); rail.position.set(0, 26, W / 2 - 8); rail.userData.noAO = true; rail.userData.noInk = true; rail.castShadow = false; roof.add(rail);
      const cap = pbox(L - 50, 3, 4, FH.rimMat); cap.position.set(0, 121, W / 2 - 8); roof.add(cap); for (let i = 0; i <= 4; i++) { const ps = pbox(3, 95, 3, FH.rimMat); ps.position.set(-(L - 50) / 2 + i * (L - 50) / 4, 26, W / 2 - 8); roof.add(ps); }
      roof.userData.terrace = true;
    }
    mergeStatic(roof);
    if (spec.terrace && o.lived) withKit(() => { const tz = W / 2 - 100; for (const [name, x, z, turn, sc] of [['lounge', -L * .3, tz - 20, .5, .85], ['lounge', -L * .16, tz + 10, -.5, .85], ['side_table', -L * .23, tz + 40, 0, .7], ['plant_small', L * .4, tz, 0, .8]]) { const k = kitPiece(name, sc); if (!k) continue; k.position.set(x, 26, z); k.rotation.y = turn; roof.add(k); } });
  }
  g.add(roof); g.userData.roof = roof;
  // the room: what is built in here; the furniture placed when the kit's file lands (and shown only close up)
  if (spec.room && !o.bare) {
    const room = new THREE.Group(); room.name = 'room'; room.userData.room = spec.room; room.userData.L = L; room.userData.W = W;
    if (spec.room === 'bath') {
      // the wet-wall utility hub: a partition between the wet room and the plant, the heat-pump water heater, the 200 A
      // panel, the radiant floor's manifold with its loops' copper tails
      const px = L / 2 - 150, pw = texBox(4, 240, W - 40, 'plaster'); pw.position.set(px, 26, 0); room.add(pw);
      const tank = new THREE.Mesh(shared('wh-tank', () => new THREE.CylinderGeometry(30, 30, 175, 24).translate(0, 87.5, 0)), FH.whMat ??= mat('#f4f2ec')); tank.position.set(px + 70, 26, -W / 2 + 60); tank.castShadow = tank.receiveShadow = true; room.add(tank);
      const cap = new THREE.Mesh(shared('wh-cap', () => new THREE.CylinderGeometry(31, 31, 14, 24).translate(0, 7, 0)), FH.rimMat ??= mat(P.charcoal)); cap.position.set(px + 70, 201, -W / 2 + 60); room.add(cap);
      const panel = pbox(60, 90, 14, FH.panelMat ??= mat('#8f8b84')); panel.position.set(L / 2 - 30, 120, W / 2 - 110); panel.rotation.y = -Math.PI / 2; room.add(panel);
      const mani = pbox(70, 10, 10, FH.copper ??= mat('#b5734a')); mani.position.set(px + 60, 70, -W / 2 + 140); room.add(mani);
      for (let k = 0; k < 5; k++) { const tl = pbox(3, 44, 3, FH.copper); tl.position.set(px + 32 + k * 14, 26, -W / 2 + 140); room.add(tl); }
    }
    if (spec.room === 'kitchen' && L > 900) { const bx = L / 2 - 210; for (const [w, d, x, z] of [[4, W - 40, bx, 0], [100, 4, bx + 160, -30]]) { const pw = texBox(w, 240, d, 'plaster'); pw.position.set(x, 26, z); room.add(pw); } }
    g.add(room); g.userData.room = room;
    lod(room, o.near ?? 5200);
    room.userData.short = L < 900; room.userData.stair = !!spec.stair;
    withKit(() => furnish(room));
  }
  return g;
}
/** A gable roof over a module L by W: two sloped cassettes with their thickness (in the cladding's tone), charcoal fascia
 * boards along the eaves and a ridge cap, ply gable ends under the slopes, its ridge along x. */
function gable(L, W, clad) {
  const g = new THREE.Group(), rise = W * .42, eave = 22, th = 18, len = L + 2 * eave;
  // (a standing-seam roof: charcoal over timber and charcoal homes, sage green over sage ones)
  const mt = clad === 'sage' ? (FH.gableSage3 ??= mat('#8c957a')) : clad === 'concrete' ? (FH.gableCo ??= mat(P.concreteDeep)) : (FH.gableCh2 ??= mat('#4b4946')), seamM = clad === 'sage' ? (FH.seamSage2 ??= mat('#6f7a5e')) : clad === 'concrete' ? (FH.seamCo ??= mat('#a5a199')) : (FH.seamCh ??= mat('#3a3836'));
  const half = W / 2 + eave, slope = Math.hypot(half, rise), ang = Math.atan2(rise, half);
  for (const sz of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(len, th, slope), mt); p.castShadow = p.receiveShadow = true;
    p.rotation.x = sz * ang; p.position.set(0, rise / 2 + th / 2, sz * half / 2); g.add(p);
    // its seams, every 45 cm up the slope
    for (let x = -len / 2 + 22; x < len / 2 - 10; x += 45) { const sm = new THREE.Mesh(shared(`seam${Math.round(slope)}`, () => new THREE.BoxGeometry(6, 6, slope - 6)), seamM); sm.castShadow = false; sm.receiveShadow = true; sm.rotation.x = sz * ang; sm.position.set(x, rise / 2 + th / 2 + Math.cos(ang) * (th / 2 + 2), sz * half / 2 - sz * Math.sin(ang) * (th / 2 + 2)); g.add(sm); }
    const fascia = pbox(len + 4, 16, 5, FH.rimMat ??= mat(P.charcoal)); fascia.position.set(0, -4, sz * (half + 1)); g.add(fascia);
  }
  const ridge = pbox(len + 6, 12, 22, FH.rimMat); ridge.position.y = rise + th - 4; g.add(ridge);
  const endMat = FH.gableEnd ??= texMat('ply');
  for (const sx of [-1, 1]) { const tri = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-W / 2, 0), new THREE.Vector2(W / 2, 0), new THREE.Vector2(0, rise - 6)]), { depth: 4, bevelEnabled: false }), endMat); tri.rotation.y = Math.PI / 2; tri.position.set(sx * (L / 2 - 2) - 2, 0, 0); tri.castShadow = tri.receiveShadow = true; g.add(tri); }
  const rim = pbox(L + 8, 8, W + 8, FH.rimMat); rim.position.y = -8; g.add(rim);
  return mergeStatic(g);
}
// ---- the homes a client can choose: modules (where each stands, its walls, its room), a porch; cm, the home's front +z.
// Every home has its bath core (the wet-wall utility hub: the one point its water, power and waste connect at); the
// Cabin is two modules, the Standard three, the Family four (one up), the Compound five (two up, one cantilevered).
const PRESETS = {
  cabin: { label: 'Cabin', modules: [
    { id: 'a', at: [0, 0, 210], size: [1200, H0, 420], clad: 'birch', front: 'bays', back: 'window', left: 'door', right: 'window', room: 'living', skylight: true },
    { id: 'b', at: [-300, 0, -210], size: [600, H0, 420], clad: 'charcoal', front: 'none', back: 'window', left: 'window', right: 'solid', room: 'bath' }],
    porch: { at: [-230, 572], size: [720, 290] } },
  standard: { label: 'Standard', modules: [
    { id: 'a', at: [0, 0, 210], size: [1200, H0, 420], clad: 'birch', front: 'bays', back: 'none', left: 'door', right: 'window', room: 'living', skylight: true },
    { id: 'b', at: [-300, 0, -210], size: [600, H0, 420], clad: 'charcoal', front: 'none', back: 'window', left: 'window', right: 'solid', room: 'bath' },
    { id: 'c', at: [300, 0, -210], size: [600, H0, 420], clad: 'sage', front: 'none', back: 'window', left: 'none', right: 'window', room: 'bedroom' }],
    porch: { at: [-230, 572], size: [720, 290] } },
  family: { label: 'Family', modules: [
    { id: 'a', at: [0, 0, 210], size: [1200, H0, 420], clad: 'birch', front: 'bays', back: 'none', left: 'door', right: 'window', room: 'living', terrace: true },
    { id: 'b', at: [-300, 0, -210], size: [600, H0, 420], clad: 'charcoal', front: 'none', back: 'window', left: 'window', right: 'solid', room: 'bath' },
    { id: 'c', at: [300, 0, -210], size: [600, H0, 420], clad: 'birch', front: 'none', back: 'window', left: 'none', right: 'window', room: 'kitchen', stair: true },
    { id: 'd', at: [170, H0 + B, 0], size: [1080, H0, 420], clad: 'charcoal', front: 'bays', back: 'window', left: 'solid', right: 'window', room: 'bedroom', skylight: true }],
    porch: { at: [-230, 572], size: [720, 290] } },
  compound: { label: 'Compound', modules: [
    { id: 'a', at: [0, 0, 210], size: [1200, H0, 420], clad: 'birch', front: 'bays', back: 'none', left: 'door', right: 'window', room: 'living' },
    { id: 'b', at: [-300, 0, -210], size: [600, H0, 420], clad: 'charcoal', front: 'none', back: 'window', left: 'window', right: 'solid', room: 'bath' },
    { id: 'c', at: [300, 0, -210], size: [600, H0, 420], clad: 'birch', front: 'none', back: 'window', left: 'none', right: 'window', room: 'kitchen', stair: true },
    { id: 'd', at: [360, H0 + B, 210], size: [1200, H0, 420], clad: 'charcoal', front: 'bays', back: 'window', left: 'solid', right: 'window', room: 'bedroom', skylight: true },
    { id: 'e', at: [-300, H0 + B, -210], size: [600, H0, 420], clad: 'sage', front: 'window', back: 'window', left: 'window', right: 'solid', room: 'bedroom' }],
    porch: { at: [-230, 572], size: [720, 290] } },
};
// a module's room by name, as the drawings letter it; a module's size in feet and inches
const ROOM_NAMES = { living: 'Living', kitchen: 'Kitchen', bath: 'Bath core', bedroom: 'Bedroom', study: 'Study', porch: 'Porch' };
function feet(cm) { const inch = Math.round(cm / 2.54), f = Math.floor(inch / 12), i = inch - f * 12; return `${f}′-${i}″`; }
/** The same in the sheet's units (the title block's switch): metric, in metres to the centimetre. */
function lengthOf(cm, metric) { return metric ? `${(cm / 100).toFixed(2)} m` : feet(cm); }
/** A floor's area in the sheet's units, from its sides in cm. */
function areaOf(a, b, metric) { return metric ? `${Math.round(a * b / 1e4)} m²` : `${Math.floor(a * b / 929.03)} sq ft`; }
const PRESET_IDS = ['cabin', 'standard', 'family', 'compound'];
/** What a choice of knobs builds: the preset's modules in the chosen cladding (mix: each its own) and roof (gable on the top modules). */
function homeSpec(pi, ci, ri) {
  const pr = PRESETS[PRESET_IDS[Math.max(0, Math.min(3, pi))]], clad = CLADS[Math.max(0, Math.min(3, ci))], gableOn = ri > 0;
  const top = Math.max(...pr.modules.map(m => m.at[1]));
  return { ...pr, key: `${pi}|${ci}|${ri}`, modules: pr.modules.map(m => ({ ...m, clad: clad === 'mix' ? m.clad : clad, roof: gableOn && m.at[1] === top ? 'gable' : 'flat', terrace: gableOn ? false : m.terrace })) };
}
/**
 * A home: its modules (each a group in the home, its rest place in userData.rest), the plinths under its ground modules,
 * its porch. o as moduleOf's. Returns { root, mods: [group…], plinths, porch }.
 */
function homeOf(spec, o) {
  o = o || {}; const root = new THREE.Group(), mods = [], plinths = [];
  root.name = 'home';
  for (const m of spec.modules) {
    const g = moduleOf(m, o); const rest = [m.at[0], m.at[1] + B, m.at[2]]; g.position.set(...rest); g.userData.rest = rest; root.add(g); mods.push(g);
    if (m.at[1] === 0) { const [L, , W] = m.size, pl = texBox(L - 40, B, W - 40, 'concrete'); pl.position.set(m.at[0], 0, m.at[2]); root.add(pl); plinths.push(pl); g.userData.plinth = pl; }
  }
  let porch = null;
  if (spec.porch && !o.noPorch) {
    porch = new THREE.Group(); const [px, pz] = spec.porch.at, [plw, pld] = spec.porch.size;
    for (let i = 0; i < 9; i++) { const b = texBox(plw, 6, pld / 9 - 2, 'plank'); b.position.set(0, 48, -pld / 2 + (i + .5) * pld / 9); porch.add(b); }
    porch.add(pbox(plw - 30, 48, pld - 30, P.charcoalDeep));
    for (let s = 0; s < 3; s++) { const st = texBox(170, 6, 32, 'plank'); st.position.set(-plw / 2 + 120, 12 + s * 15, pld / 2 + 70 - s * 30); porch.add(st); const rs = pbox(170, 12 + s * 15, 4, P.charcoalDeep); rs.position.set(-plw / 2 + 120, 0, pld / 2 + 56 - s * 30); porch.add(rs); }
    const bench = texBox(150, 5, 40, 'plank'); bench.position.set(plw / 2 - 110, 92, -pld / 2 + 40); porch.add(bench); for (const dx of [-60, 60]) { const lg = pbox(5, 40, 34, P.charcoal); lg.position.set(plw / 2 - 110 + dx, 54, -pld / 2 + 40); porch.add(lg); }
    mergeStatic(porch); porch.position.set(px, 0, pz); root.add(porch);
    if (o.lived) withKit(() => { for (const [name, x, z, turn, sc] of [['lounge', -plw * .1, 20, 2.7, .9], ['lounge', plw * .12, 40, -2.5, .9], ['side_table', plw * .01, 70, 0, .75], ['planter', plw * .4, pld * .3, 0, .8], ['plant_tall', -plw * .42, -pld * .28, 0, .7]]) { const k = kitPiece(name, sc); if (!k) continue; k.position.set(x, 54, z); k.rotation.y = turn; porch.add(k); } });
  }
  return { root, mods, plinths, porch };
}

// ---- the furniture: each room's pieces [piece, x, z, turn (rad), y above the floor, scale]; cm in the module's frame
const FURNISH = {
  living: [['rug_living', -250, 30], ['sofa', -250, -118], ['coffee_table', -250, 30, Math.PI / 2], ['lounge', -60, 70, -2.3], ['ottoman', -450, 60, .3], ['side_table', -420, -130], ['vase', -420, -130, 0, 55],
    ['plant_tall', -545, -140], ['pillows', -250, -110, 0, 44, .8], ['dining_table', 300, -10], ['dining_chair', 240, -85], ['dining_chair', 300, -85], ['dining_chair', 360, -85],
    ['dining_chair', 240, 65, Math.PI], ['dining_chair', 300, 65, Math.PI], ['dining_chair', 360, 65, Math.PI], ['pendant', 300, -10, 0, 150], ['vase', 300, -10, 0, 75, .7], ['plant_small', 535, 150]],
  kitchen: [['kitchen', 130, -160], ['fridge', 330, -158], ['island', 110, 20], ['bar_stool', 50, 95], ['bar_stool', 110, 95], ['bar_stool', 170, 95], ['bath', 560, -140, -Math.PI / 2], ['plant_small', -20, -165, 0, 90, .6]],
  bedroom: [['rug_bed', -210, 10], ['bed', -210, -85], ['side_table', -340, -160, 0, 0, .8], ['side_table', -80, -160, 0, 0, .8], ['vase', -340, -160, 0, 44, .6], ['wardrobe', 340, -160], ['desk', 80, 150, Math.PI], ['dining_chair', 80, 95],
    ['lounge', -440, 90, 2.2], ['plant_tall', 480, 120, 0, 0, .9], ['shelves', -500, -100], ['books', -500, -100, 0, 100, .6]],
  study: [['rug_bed', -150, 0], ['desk', -250, -150], ['dining_chair', -250, -100, Math.PI], ['shelves', -540, 0, Math.PI / 2], ['books', -540, 0, Math.PI / 2, 100, .6], ['lounge', 200, 60, -2.4], ['ottoman', 300, -40], ['plant_tall', 520, -150], ['bed', 330, -80, 0, 0, .9]],
  bath: [['bath', 0, -60], ['plant_small', 220, 120]],
  bath_s: [['bath', -230, -150], ['plant_small', -260, 120, 0, 0, .8]],
  kitchen_s: [['kitchen', -100, -160], ['fridge', 130, -158], ['island', -190, 10, 0, 0, .8], ['bar_stool', -245, 85], ['bar_stool', -175, 85], ['plant_small', 240, -150, 0, 90, .6]],
  bedroom_s: [['rug_bed', -60, 10], ['bed', -60, -85], ['side_table', -190, -160, 0, 0, .8], ['side_table', 70, -160, 0, 0, .8], ['vase', -190, -160, 0, 44, .6], ['wardrobe', 200, -160], ['plant_tall', 230, 120, 0, 0, .9]],
  porch: [['lounge', -120, 0, 2.6], ['side_table', 0, 30, 0, 0, .8], ['planter', 160, -100], ['plant_tall', -230, -110, 0, 0, .8]],
};
const KIT_COL = { skin_a: '#e0b899', skin_b: '#96694d', skin_c: '#c7946f', hair_a: '#564438', hair_b: '#96683f', hair_c: '#3a332e', vest: '#d99553', band: '#f6efdf', helmet: '#f9f5ea', shirt_a: '#98a0a5', shirt_b: '#c4bdad', work: '#666b72', denim: '#6d7d92', chino: '#c4b294', top_cream: '#efe6d4', top_rust: '#b97250', top_sage: '#9aa68c', foliage_l: '#84975c', foliage_m: '#687d47', foliage_d: '#4b6238', conifer: '#5d7550', conifer_d: '#465d3d', trunk: '#75604a', carpaint: '#bdbbb5', carpaint2: '#8f9499', grass: '#a6a86c', blade: '#7c8e6e', stone: '#d2ccbf', cab: '#f7f5f0', chassis: '#8f8b84', tank: '#dedbd4', tyre: '#6b6761', rim: '#e9e6df', trailer: '#b9b5ad', deck: '#e0ceaf', tint: '#a9b4b5', board: '#f1ece1', beacon: '#d9a658', linen: '#e6dfd2', sand: P.sand, white: P.white, birch: P.birch, oak: '#b99670', walnut: '#8a6a4c', charcoal: P.charcoal, steel: '#a3a29d', concrete: P.concrete, sage: P.sage, foliage: P.foliageDeep, terra: P.terra, rubber: '#33312f', black: '#2f2e2c', cream: '#ebe5d8', mast: '#efece6', jib: '#efece6', cable: '#5d5a56' };
function kitMat(name) {
  const n = String(name || '').replace(/\.\d+$/, '');
  if (n === 'glass') return FH.kitGlass ??= mat('#d4dcdc', { transparent: true, opacity: .3, depthWrite: false });
  if (n === 'lamp') return FH.kitLamp ??= glowMat('#fff0d2', .55);
  return mat(KIT_COL[n] ?? P.clay, { rough: .95 });
}
/** The kit's pieces by name, once its file has landed (cb at once when it has). */
function withKit(cb) {
  if (FH.kit) { cb(FH.kit); return; }
  FH.waiters.push(cb);
  if (FH.asked) return;
  FH.asked = true;
  MODELS.track(new Promise(done => {
    MODELS.load(ASSETS + 'models/kit.glb', m => {
      m.traverse(o => { if (o.isMesh) { o.userData.kitName = String(o.material?.name || '').replace(/\.\d+$/, ''); o.material = kitMat(o.userData.kitName); o.castShadow = true; o.receiveShadow = true; if (o.material.transparent) { o.castShadow = false; o.userData.noAO = true; } } });
      FH.kit = {}; for (const c of [...m.children]) { FH.kit[c.name] = c; c.visible = false; }
      const w = FH.waiters.splice(0); for (const f of w) { try { f(FH.kit); } catch (e) { console.warn('Fieldhouse kit:', e); } }
      done();
    });
  }));
}
/** A piece of the kit as a fresh copy (its meshes shared), in cm. */
function kitPiece(name, scale) {
  const src = FH.kit?.[name]; if (!src) return null;
  const o = src.clone(true); o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(100 * (scale ?? 1)); o.visible = true; return o;
}
function furnish(room) {
  const r = room.userData.room, list = (room.userData.short && FURNISH[r + '_s']) || FURNISH[r] || [];
  for (const [name, x, z, turn, yy, sc] of [...list, ...(room.userData.stair && room.userData.short ? [['stair', 104, 152]] : [])]) { const o = kitPiece(name, sc); if (!o) continue; o.position.set(x, 26 + (yy ?? 0), z); o.rotation.y = turn ?? 0; room.add(o); }
}
/**
 * Planted things from the kit, placed when its file lands: list of [piece, x, z, scale, turn, y]. Each is kept in
 * S.plants (with a phase) so a part may sway them a little on its clock; o.sway false leaves a kind still (shrubs, cars).
 */
function plantAt(g, list, S) {
  withKit(() => { for (const [name, x, z, sc, turn, y] of list) { const o = kitPiece(name, sc ?? 1); if (!o) continue; o.position.set(x, y ?? 0, z); o.rotation.y = turn ?? 0; if (/^(tree|conifer)/.test(name)) { const hold = lod(new THREE.Group(), 1e9, 1300); hold.add(o); g.add(hold); if (S) (S.plants ??= []).push({ o, ph: x * .013 + z * .007 }); } else g.add(o); } });   // (trees stay out of the close-ups: a crown would fill a detail's frame)
}
/** The plants' sway at time t (s): a slow lean of a degree, each at its own phase. */
function sway(S, t) { for (const pl of S.plants ?? []) { pl.o.rotation.z = .011 * Math.sin(t * .9 + pl.ph); pl.o.rotation.x = .008 * Math.sin(t * .7 + pl.ph * 1.7); } }
/** A piece drawn pale (a crane, a machine beside the house): its own tones lifted toward the paper. */
const GHOST = { glass: '#e3e8e7', rubber: '#8d8982', charcoal: '#bdb8ae', steel: '#f1eee7', concrete: '#e9e5dc', terra: P.terra, oak: '#e6d9c2', lamp: '#f6f1e6', white: '#f8f6f1', mast: '#ddd8cd', jib: '#ddd8cd', cable: '#8d8982' };
function ghost(o, cast) { o.traverse(m => { if (m.isMesh) { m.material = mat(GHOST[m.userData.kitName] ?? '#f4f1ea', { rough: 1 }); m.castShadow = !!cast; } }); return o; }

// ---- the ground of a drawing: contour lines over its panel of the sheet (turned 45° so its edges run with the
// sheet's, fading out toward them), pads cut out of them (world-square rectangles [x, z, w, d] in the drawing's own
// cm), gravel on each pad
function groundOf(o) {
  o = o || {}; const g = new THREE.Group(), [W, Hs] = LAYOUT.panel, w = W, d = Hs * 2, c = Math.SQRT1_2;
  // a point of the drawing (x, z) in the turned decal's own (u along the sheet's right, v along its down)
  const uv = (x, z) => [(x - z) * c, (x + z) * c];
  const polys = (o.pads ?? []).map(([x, z, pw, pd]) => { const a = pw / 2 + 20, b = pd / 2 + 20; return [[x - a, z - b], [x + a, z - b], [x + a, z + b], [x - a, z + b]].map(([X, Z]) => uv(X, Z)); });
  const ct = contours(w, d, { hills: o.hills, step: o.step ?? .22, polys, tilt: o.tilt ?? 1.1, ppu: o.ppu });
  ct.rotation.y = Math.PI / 4; g.add(lod(ct, 1e9, 1500));
  for (const [x, z, pw, pd, seed] of o.pads ?? []) { const s = o.lawn ? lawn(pw, pd, seed ?? 5) : stipple(pw, pd, { y: .4, dots: 520, seed: seed ?? 5 }); s.position.x += x; s.position.z += z; g.add(s); }
  return g;
}
/** A lawn: a soft rounded patch of pale green, flecked, lying on the paper (refs/1-neighbourhood, sheet-a's Live). */
function lawn(w, d, seed) {
  const r = rng(seed * 13 + 1);
  // (no slope offset on the print: seen at 30° it would draw the lawn over anything under ~11 cm on it, a bed, a stone)
  const lw = decal(w + 260, d + 260, (c, W, D) => {
    const cx = W / 2, cy = D / 2, n = 28, pts = [];
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, k = .86 + r() * .14; pts.push([cx + Math.cos(a) * W / 2 * k, cy + Math.sin(a) * D / 2 * k]); }
    c.beginPath(); pts.forEach(([x, y], i) => { const [px, py] = pts[(i + n - 1) % n]; i ? c.quadraticCurveTo(px, py, (x + px) / 2, (y + py) / 2) : c.moveTo(x, y); }); c.closePath();
    c.fillStyle = 'rgba(170, 182, 132, .86)'; c.fill(); c.lineWidth = 2.2; c.strokeStyle = 'rgba(104, 122, 78, .5)'; c.stroke();
    c.fillStyle = 'rgba(96, 120, 70, .26)'; for (let i = 0; i < W * D / 900; i++) { const x = r() * W, y = r() * D; c.fillRect(x, y, 2, 2); }
  }, { ppu: .9, y: .3, order: 1, lit: false });
  lw.material.polygonOffset = false; return lw;
}
/** Paper-white ink trees and white figures at [x, z, h, kind, seed] / [x, z, turn, pose]. */
// (modelled trees from the Blender kit since the opening's reference: round and bare kinds a broadleaf, pines a conifer,
// each by its seed; hAt: the ground's height under one, on a slope)
function treesAt(g, list, S, hAt) { plantAt(g, list.map(([x, z, h, kind, seed]) => { const sd = Math.abs(Math.round(seed ?? x + z)), pine = kind === 'pine'; return [pine ? ['conifer_a', 'conifer_b'][sd % 2] : ['tree_a', 'tree_b', 'tree_c'][sd % 3], x, z, h / (pine ? 760 : 700) * (kind === 'bare' ? .85 : 1), sd * 1.7, hAt ? hAt(x, z) : 0]; }), S ?? (g.userData.plantS ??= {})); }
/** People from the Blender kit (2026-12-01, in place of the look's white pins), standing where they are put: a list of
 * [piece, x, z, turn (0 looks along +x), y]; kept out of the close-ups. Returns their holders, in order. */
function peopleAt(g, list, o) {
  return list.map(([name, x, z, turn, y]) => { const h = new THREE.Group(); h.name = 'person'; h.position.set(x, y ?? 0, z); h.rotation.y = turn ?? 0; g.add(o?.near ? h : lod(h, 1e9, o?.min ?? 1400)); withKit(() => { const q = kitPiece(name, 1); if (q) h.add(q); }); return h; });
}
/** An underdamped spring's answer to a step, 0 → 1 with its overshoot (z damping, w rad/s). */
const stepR = (t, z, w) => t <= 0 ? 0 : 1 - Math.exp(-z * t) * (Math.cos(w * t) + z / w * Math.sin(w * t));
/** The angle on the sheet of a way along the ground (dx, dz), turned so words along it read left to right. */
function wayAngle(dx, dz) { const sx = (dx - dz) / SQ2, sy = (dx + dz) / (2 * SQ2); return sx >= 0 ? Math.atan2(-sy, sx) : Math.atan2(sy, -sx); }
/** The angle on the sheet of the drawing's -z (a row of modules, a line of stations): lettering turned to run along it. */
const ALONG_Z = Math.atan2(.35355, .70711);
/** The player eases a move between its keys by a smoothstep: its inverse, so a loop's value runs in true time. */
const unsmooth = (u) => .5 - Math.sin(Math.asin(1 - 2 * Math.max(0, Math.min(1, u))) / 3);
/** A channel's stop index from a knob's value (0 → 1 over n stops), and how far it is between two. */
const stopOf = (v, n) => Math.max(0, Math.min(n - 1, (v ?? 0) * (n - 1)));
// ==== the part's own code follows
// ==== 02 BUILD (showcases/homes/PLAN.md; refs/sheet-a's second panel): the factory, its hall drawn as a cutaway
// (columns, walls and clerestory in hairline, no roof: nothing of it casts a shadow), five stations along the floor.
// A module is five lots of five pieces (piecesOf): 01 floor (underside, joists, insulation, heating pipes, deck), 02 walls
// (back, ends, front, airtight board, windows), 03 services (water, power, fresh air, insulation, wall lining), 04 cladding
// (roof, weather wrap, battens, the client's cladding, trim), 05 wrapped (cradle, edge guards, film, straps, load tag).
// The whole line (bay 0) runs on the clock: every 15 s each module travels to its next station as it stands and that
// station's five pieces go on one after another (the gantry carries the walls at 02), so nothing ever changes in place.
// A station's view (bay k) holds the line and puts one module, the client's longest, in that bay: its station's five
// pieces come apart and go together again (asm, or the step's idle move asmAuto), each with its mark (balloons). Walking
// from station to station, the same module travels with the camera.
// A sample wall stands at the hall's end for the close-up: frame, services, insulation, cladding, pulled apart (layers).
// In cm; the drawing lies at LAYOUT.build on the sheet.
// Channels: preset, clad, roof (the client's home), bay (0 the whole line, k/5 station k), asm (its pieces: 0 apart, k/5
// the first k in), asmAuto (≥ 1: the step's idle move plays them), layers (the sample wall: whole → apart), hl (11-14 a
// layer), clock.
// Anchors: st-1 … st-5 (each station's mark), pc-1 … pc-5 (a bay's pieces while out), asm-a, asm-b, asm-now (the assembly
// line under a bay's view), frame, utilities, insulation, cladding, wall-pin, wl-a, wl-b (the wall's handle).
const O = LAYOUT.panels.build;
const LINE = { x: 0, z0: 1350, step: 660 };              // station 1 at z0, the next ones along -z
const WALL = [2350, 0, -350];                             // the sample wall: where it stands, apart from the line (its face toward +x)
const ML = 1200, MW = 420, Y0 = 14;                       // a module's longest and its width; the hall floor's top
const CYCLE = 15, SLIDE = 2.6;                            // the line: seconds a cycle, of them travelling to the next station
// a station's view (lesson-v2.ts BAY, the same numbers): the middle of its picture from its bay, across and up the sheet
// (cm), and how tall the picture is
const BAY = [[470, 240, 1900], [330, 20, 2250], [400, 230, 2050], [430, 10, 2400], [430, 40, 2150]];

// ---- a module in pieces --------------------------------------------------------------------------------------------
const WT = { stud: 15.5, lin: 29 };                        // from a wall's outer face in: its studs' middle, its lining
/** The openings in a wall len long and h high, as the kit's walls have them: [from, to, sill, head] along it. */
function openingsOf(len, h, kind) {
  return kind === 'glass' ? [[-len / 2 + 30, len / 2 - 30, 20, h - 30]]
    : kind === 'bays' ? (len > 900 ? [[-len * .43, -len * .19, 0, h - 36], [-len * .07, len * .1, 72, h - 46], [len * .2, len * .42, 0, h - 36]] : [[-len * .3, len * .06, 0, h - 36]])
    : kind === 'door' ? [[-len * .3, len * .02, 0, h - 40], [len * .14, len * .36, 90, h - 50]]
    : kind === 'window' ? (len > 600 ? [[-len * .32, -len * .08, 80, h - 50], [len * .12, len * .36, 80, h - 50]] : [[-len * .22, len * .22, 90, h - 50]]) : [];
}
/** A board over a whole wall, cut round its openings: th thick, its middle at z in the wall's own frame. */
function boardOf(g, len, h, open, th, mt, z, y = 0) {
  const put = (a, b, y0, y1, m) => { if (b - a < 1 || y1 - y0 < 1) return; const q = m.map ? texBox(b - a, y1 - y0, th, m) : pbox(b - a, y1 - y0, th, m); q.position.set((a + b) / 2, y + y0, z); g.add(q); };
  const mat0 = Array.isArray(mt) ? mt[0] : mt, mat1 = Array.isArray(mt) ? mt[1] : mt;
  let u = -len / 2;
  open.forEach(([a, b, y0, y1], i) => { put(u, a, 0, h, i > 0 ? mat1 : mat0); put(a, b, 0, y0, mat0); put(a, b, y1, h, mat0); u = b; });
  put(u, len / 2, 0, h, mat0);
}
/** A stud wall: studs every 60 cm, plates, headers and sills round its openings. */
function studsOf(g, len, h, open) {
  const m = FH.studMat ??= mat(P.birch), e = FH.floorEdge ??= mat(P.birchDeep), put = (w, hh, d, x, y, mt) => { const q = pbox(w, hh, d, mt ?? m); q.position.set(x, y, 0); g.add(q); };
  for (const y of [0, h - 5]) put(len, 5, 12, 0, y);
  for (let u = -len / 2 + 3; u <= len / 2 - 2; u += 60) { const o = open.find(([a, b]) => u > a && u < b); if (!o) put(5, h - 10, 12, u, 5); else { if (o[2] > 12) put(5, o[2] - 5, 12, u, 5); if (h - o[3] > 16) put(5, h - 15 - o[3], 12, u, o[3] + 10); } }
  for (const [a, b, y0, y1] of open) { for (const x of [a - 2.5, b + 2.5]) put(5, h - 10, 12, x, 5); put(b - a, 10, 12, (a + b) / 2, y1, e); if (y0 > 5) put(b - a, 6, 12, (a + b) / 2, y0 - 6, e); }
}
/**
 * A module's twenty-five pieces: five stations of five, each { subs: [{ o, out, side }], at }: groups standing where they
 * belong (in the module's own frame, its floor's middle at the hall floor), how far each goes out when the module comes
 * apart, and where its mark points. spec: the client's module.
 */
function piecesOf(spec) {
  const [L, , W] = spec.size, clad = spec.clad ?? 'birch', FT = Y0 + 35, h = H0 - 35, top = Y0 + H0;
  const birch = FH.studMat ??= mat(P.birch), edge = FH.floorEdge ??= mat(P.birchDeep), char = FH.rimMat ??= mat(P.charcoal);
  const kinds = { front: spec.front && spec.front !== 'none' ? spec.front : 'window', back: 'window', left: spec.left && !['none', 'solid'].includes(spec.left) ? spec.left : 'solid', right: 'window' };
  // each side's own frame: its middle, its turn, its length, which way is out
  const SIDES = { back: [0, -W / 2, Math.PI, L, [0, 0, -1]], left: [-L / 2, 0, -Math.PI / 2, W - 2 * WT.lin, [-1, 0, 0]], right: [L / 2, 0, Math.PI / 2, W - 2 * WT.lin, [1, 0, 0]], front: [0, W / 2, 0, L, [0, 0, 1]] };
  const grp = (make) => { const g = new THREE.Group(); make(g); return mergeStatic(g); };
  /** A group on one side: make(g, len, openings) builds it in the side's frame (z 0 its outer face, +z out). */
  const side = (id, out, make, lift = 0) => { const [x, z, ry, len, n] = SIDES[id], o = new THREE.Group(), q = new THREE.Group(); q.position.set(x, FT, z); q.rotation.y = ry; make(q, len, openingsOf(len, h, kinds[id]), id); o.add(q); mergeStatic(o); return { o, out: [n[0] * out, lift, n[2] * out], side: id }; };
  const all = (out, make, ids = ['back', 'left', 'right', 'front']) => ids.map(id => side(id, out, make));
  const one = (out, make) => [{ o: grp(make), out, side: null }];
  const at = (x, y, z) => [x, y, z];
  // ---- 01 floor: from the underside up
  const loops = (g) => { const m = FH.loopMat ??= mat('#b9583f'), n = 9, x0 = -L / 2 + 34, x1 = L / 2 - 34; for (let k = 0; k < n; k++) { const z = -W / 2 + 34 + k * (W - 68) / (n - 1); g.add(rod([x0, Y0 + 30, z], [x1, Y0 + 30, z], 3, m)); if (k < n - 1) { const z2 = -W / 2 + 34 + (k + 1) * (W - 68) / (n - 1), xe = k % 2 ? x0 : x1; g.add(rod([xe, Y0 + 30, z], [xe, Y0 + 30, z2], 3, m)); } } };
  const floor = [
    { subs: one([0, 0, 0], g => { const b = pbox(L, 3, W, FH.underMat ??= mat('#7c766c')); b.position.y = Y0; g.add(b); }), at: at(L / 2, Y0 + 3, -W * .3) },
    { subs: one([0, 190, 0], g => { for (const z of [-W / 2 + 5, W / 2 - 5]) { const b = pbox(L, 24, 10, edge); b.position.set(0, Y0 + 3, z); g.add(b); } for (const x of [-L / 2 + 5, L / 2 - 5]) { const b = pbox(10, 24, W - 20, edge); b.position.set(x, Y0 + 3, 0); g.add(b); } for (let x = -L / 2 + 50; x < L / 2 - 20; x += 50) { const j = pbox(5, 24, W - 20, birch); j.position.set(x, Y0 + 3, 0); g.add(j); } }), at: at(L / 2, Y0 + 27, -W * .3) },
    { subs: one([0, 370, 0], g => { const ins = FH.insMat ??= mat(P.insulation); for (let x = -L / 2 + 25; x < L / 2 - 20; x += 50) { const b = pbox(43, 20, W - 24, ins); b.position.set(x, Y0 + 4, 0); g.add(b); } }), at: at(L / 2, Y0 + 22, -W * .3) },
    { subs: one([0, 545, 0], loops), at: at(L / 2 - 34, Y0 + 30, -W * .3) },
    { subs: one([0, 690, 0], g => { const d = texBox(L, 3, W, 'ply'); d.position.y = Y0 + 32; g.add(d); const seam = FH.deckSeam ??= mat('#c9b48c'); for (let x = -L / 2 + 200; x < L / 2; x += 200) { const s = pbox(1.6, .6, W, seam); s.position.set(x, Y0 + 35, 0); g.add(s); } const s2 = pbox(L, .6, 1.6, seam); s2.position.set(0, Y0 + 35, 0); g.add(s2); }), at: at(L / 2, Y0 + 35, -W * .3) },
  ];
  // ---- 02 walls
  const frame = (g, len, open) => { const q = new THREE.Group(); q.position.z = -WT.stud; studsOf(q, len, h, open); g.add(q); };
  const sheath = FH.sheathMat2 ??= mat('#a7b096'), tape = FH.sheathTape ??= mat('#5d5a56');
  const walls = [
    { subs: [side('back', 210, frame)], at: at(L / 2, top, -W / 2) },
    { subs: [side('left', 210, frame), side('right', 210, frame)], at: at(L / 2 - WT.stud, top, -W * .1) },
    { subs: [side('front', 210, frame)], at: at(-L * .5, top, W / 2 - WT.stud) },
    { subs: all(430, (g, len, open) => { boardOf(g, len, h, open, 2, sheath, -7.5); for (let u = -len / 2 + 120; u < len / 2 - 20; u += 120) { if (open.some(([a, b]) => u > a - 5 && u < b + 5)) continue; const t = pbox(5, h, .5, tape); t.position.set(u, 0, -6.2); g.add(t); } }), at: at(-L * .5, top, W / 2 - 7) },
    { subs: all(660, (g, len, open) => { for (const [a, b, y0, y1] of open) { const q = new THREE.Group(); q.position.z = -8; glazing(q, a, b, y0, y1, y0 === 0, { bare: true }); g.add(q); } }, ['back', 'left', 'right', 'front'].filter(id => openingsOf(500, h, kinds[id]).length)), at: at(-L * .43, FT + h - 36, W / 2) },
  ];
  // ---- 03 services: on the inner faces of the back and left walls, where the open room shows them
  const zb = -W / 2 + WT.stud + 9, xl = -L / 2 + WT.stud + 9, hot = FH.copper ??= mat('#b5734a'), cold = FH.coldPipe ??= mat('#7d97a6'), pw = FH.conduit ??= mat('#3f3c39'), duct = FH.ductMat ??= mat('#f4f2ec');
  const run = (g, pts, r, m) => { for (let i = 1; i < pts.length; i++) g.add(rod(pts[i - 1], pts[i], r, m)); for (const q of pts.slice(1, -1)) { const b = ball(r * 1.25, m.color ? `#${m.color.getHexString()}` : '#3f3c39'); b.position.set(...q); g.add(b); } };
  const batts = (g, len, open) => { const ins = FH.insMat ??= mat(P.insulation); for (let u = -len / 2 + 33; u < len / 2 - 10; u += 60) { const o = open.find(([a, b]) => u > a - 24 && u < b + 24); const put = (y0, y1) => { if (y1 - y0 < 14) return; const b = pbox(53, y1 - y0, 11, ins); b.position.set(u, y0, -WT.stud); g.add(b); }; if (!o) put(6, h - 6); else { put(6, o[2] - 8); put(o[3] + 12, h - 6); } } };
  const services = [
    { subs: one([0, 0, 120], g => { run(g, [[-L * .34, FT, zb], [-L * .34, FT + 66, zb], [L * .22, FT + 66, zb], [L * .22, FT, zb]], 3.2, hot); run(g, [[-L * .37, FT, zb], [-L * .37, FT + 48, zb], [L * .26, FT + 48, zb], [L * .26, FT, zb]], 3.2, cold); run(g, [[-L * .02, FT + 66, zb], [-L * .02, FT + 150, zb]], 3.2, hot); run(g, [[L * .01, FT + 48, zb], [L * .01, FT + 150, zb]], 3.2, cold); const mf = pbox(90, 44, 9, FH.maniMat ??= mat('#d9d4c8')); mf.position.set(-L * .355, FT + 20, zb); g.add(mf); }), at: at(-L * .37, FT + 48, zb) },
    { subs: one([0, 0, 250], g => { run(g, [[L * .42, FT + 60, zb], [L * .42, FT + 238, zb], [-L * .42, FT + 238, zb], [-L * .42, FT + 110, zb]], 2.2, pw); for (const x of [-L * .38, L * .05, L * .385]) { run(g, [[x, FT + 238, zb], [x, FT + 34, zb]], 1.8, pw); const b = pbox(12, 12, 6, pw); b.position.set(x, FT + 28, zb + 1); g.add(b); } const pn = pbox(62, 92, 13, FH.panelMat ??= mat('#8f8b84')); pn.position.set(L * .42, FT + 62, zb + 2); g.add(pn); }), at: at(L * .42 + 30, FT + 120, zb) },
    { subs: one([0, 110, 400], g => { const y = FT + h - 26, z = zb + 22; g.add(rod([-L * .44, y, z], [L * .44, y, z], 11, duct)); for (const x of [-L * .2, L * .05, L * .3]) { g.add(rod([x, y, z], [x, y, z + 36], 8, duct)); const gr = pbox(44, 18, 4, char); gr.position.set(x, y - 9, z + 38); g.add(gr); } const u = pbox(110, 46, 62, duct); u.position.set(-L * .36, y - 30, z + 8); g.add(u); const f = pbox(40, 30, 1.5, char); f.position.set(-L * .36, y - 22, z + 40); g.add(f); }), at: at(-L * .36 - 54, FT + h - 30, zb + 40) },
    { subs: [side('back', 0, batts, 305), side('left', 0, batts, 305), side('right', 0, batts, 305), side('front', 0, batts, 305)], at: at(L / 2, top, -W / 2 + WT.stud) },
    // (the lining's box along the back wall closes the duct in, its grilles in the box's face)
    { subs: [...one([0, 590, 0], g => { const y = FT + h - 72, z = zb + 22, lm = FH.liningMat ??= mat('#f4f0e7'); const f = pbox(L - 2 * WT.lin, 68, 2.4, lm); f.position.set(0, y, z + 41); g.add(f); const u = pbox(L - 2 * WT.lin, 2.4, z + 41 + W / 2 - WT.lin, lm); u.position.set(0, y, (z + 41 - W / 2 + WT.lin) / 2); g.add(u); for (const x of [-L * .2, L * .05, L * .3]) { const gr = pbox(46, 20, 1.6, char); gr.position.set(x, y + 36, z + 43); g.add(gr); } }), ...['back', 'left', 'right', 'front'].map(id => side(id, 0, (g, len, open) => boardOf(g, id === 'back' || id === 'front' ? len - 2 * WT.lin : len, h - 8, open, 2.4, FH.liningMat ??= mat('#f4f0e7'), -WT.lin), 590))], at: at(L / 2 - WT.lin, top - 10, -W / 2 + WT.lin) },
  ];
  // ---- 04 cladding
  const cm = cladMat(clad), ins2 = kinds.front === 'bays' ? cladMat(clad === 'birch' ? 'charcoal' : 'birch') : cm;
  const rib = clad === 'charcoal' ? [16, 4, 3, '#3b3936'] : clad === 'sage' ? [30, 5, 2.5, '#768465'] : null;
  const skin = (g, len, open, id) => {
    boardOf(g, len, h + 24, open.map(([a, b, y0, y1]) => [a, b, y0 ? y0 + 24 : 0, y1 + 24]), 3, id === 'front' ? [cm, ins2] : cm, -1.5, -24);
    if (rib) { const [step, wv, dv, col] = rib, rm = FH['rib_' + col] ??= mat(col); for (let i = 0, n = Math.floor(len / step); i < n; i++) { const x = -len / 2 + step / 2 + i * step; if (open.some(([a, b]) => x > a - 6 && x < b + 6)) continue; if (id === 'front' && open.some(([a], k) => k > 0 && x < a && x > open[k - 1][1])) continue; const r = pbox(wv, h + 24, dv, rm); r.position.set(x, -24, dv / 2); g.add(r); } }
  };
  const full = (make) => (g, len, open, id) => make(g, id === 'left' || id === 'right' ? len + 2 * WT.lin - 6 : len, open, id);
  const clads = [
    { subs: one([0, 330, 0], g => { const deckI = pbox(L - 20, 12, W - 20, FH.insMat ??= mat(P.insulation)); deckI.position.y = top - 2; g.add(deckI); const rim = pbox(L + 8, 20, W + 8, char); rim.position.y = top; g.add(rim); const d = texBox(L - 22, 2, W - 22, 'membrane'); d.position.y = top + 20; g.add(d); }), at: at(L / 2, top + 20, -W * .2) },
    { subs: all(230, full((g, len, open) => { boardOf(g, len, h, open, .8, FH.wrapMat ??= mat('#e9e6de'), -5.8); for (const y of [88, 176]) { const b = pbox(len, 1.2, .5, FH.wrapLine ??= mat('#c2bcae')); b.position.set(0, y, -5.2); if (!open.some(([, , y0, y1]) => y > y0 && y < y1)) g.add(b); } })), at: at(-L * .5, top - 20, W / 2) },
    { subs: all(450, full((g, len, open) => { for (let u = -len / 2 + 10; u <= len / 2 - 8; u += 60) { const o = open.find(([a, b]) => u > a - 4 && u < b + 4), put = (y0, y1) => { if (y1 - y0 < 10) return; const b = pbox(5, y1 - y0, 2.2, edge); b.position.set(u, y0, -4); g.add(b); }; if (!o) put(0, h); else { put(0, o[2]); put(o[3], h); } } })), at: at(-L * .5, top - 20, W / 2) },
    { subs: all(680, full(skin)), at: at(-L * .5, top - 20, W / 2) },
    { subs: [...[[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([sx, sz]) => ({ o: grp(g => { const c = pbox(14, H0, 14, FH.frameMat ??= mat(P.charcoal)); c.position.set(sx * (L / 2 - 4), Y0, sz * (W / 2 - 4)); g.add(c); }), out: [sx * 560, 0, sz * 560], side: null })), ...all(880, (g, len, open, id) => { const fm = FH.frameMat ??= mat(P.charcoal); for (const [a, b, y0, y1] of open) { for (const x of [a - 2.5, b + 2.5]) { const j = pbox(5, y1 - y0, 4, fm); j.position.set(x, y0, 1.5); g.add(j); } const hd = pbox(b - a + 10, 5, 6, fm); hd.position.set((a + b) / 2, y1, 2); g.add(hd); if (y0 > 5) { const sl = pbox(b - a + 14, 3, 9, fm); sl.position.set((a + b) / 2, y0 - 3, 3); g.add(sl); } } const f = pbox(id === 'left' || id === 'right' ? W : len, 24, 2, FH.fasciaMat ??= mat('#4a4845')); f.position.set(0, -35, .6); g.add(f); })], at: at(-L * .43, FT + h - 30, W / 2) },
  ];
  // ---- 05 wrapped for the road (once the cradle is under it, the module stands 20 cm higher: LIFT)
  const steel = FH.cradleMat ??= mat('#8f8b84'), foam = FH.guardMat ??= mat('#f1ecdf'), st = FH.strap ??= mat(P.terra);
  const U = Y0 + 20;
  const wrap = [
    { subs: one([0, 0, 430], g => { for (const z of [-W * .34, W * .34]) { const b = pbox(L + 30, 18, 20, steel); b.position.set(0, Y0 + 1, z); g.add(b); } for (let x = -L * .42; x <= L * .43; x += L * .21) { const c = pbox(16, 14, W + 34, steel); c.position.set(x, Y0 + 2, 0); g.add(c); for (const z of [-W / 2 - 14, W / 2 + 14]) { const lug = pbox(22, 24, 8, char); lug.position.set(x, Y0, z); g.add(lug); } } }), at: at(-L * .5, Y0 + 14, W / 2) },
    { subs: [...[[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([sx, sz]) => ({ o: grp(g => { const a = pbox(26, H0 + 18, 4, foam), b = pbox(4, H0 + 18, 26, foam); a.position.set(sx * (L / 2 - 8), U, sz * (W / 2 + 4)); b.position.set(sx * (L / 2 + 4), U, sz * (W / 2 - 8)); g.add(a); g.add(b); }), out: [sx * 170, 0, sz * 170], side: null })), ...[[1], [-1]].map(([sz]) => ({ o: grp(g => { const a = pbox(L + 10, 22, 4, foam); a.position.set(0, U + H0 - 2, sz * (W / 2 + 6)); g.add(a); }), out: [0, 70, sz * 170], side: null }))], at: at(-L * .5, U + H0, W / 2) },
    { subs: one([0, 480, 0], g => { const film = texBox(L + 26, H0 + 34, W + 26, 'film'); film.position.y = U - 6; film.material = FH.filmMat ??= new THREE.MeshStandardMaterial({ color: '#ffffff', map: tex('film'), roughness: .5, transparent: true, opacity: .62, depthWrite: false }); film.castShadow = false; film.userData.noInk = true; film.renderOrder = 3; g.add(film);
      // (its edges drawn, so it reads lifted off the module too)
      { const a = (L + 26) / 2, b = (W + 26) / 2, y0 = U - 6, y1 = U + H0 + 28, c = [[-a, y0, -b], [a, y0, -b], [a, y0, b], [-a, y0, b], [-a, y1, -b], [a, y1, -b], [a, y1, b], [-a, y1, b]], seg = []; for (const [i, j] of [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]]) seg.push(c[i], c[j]); const ed = solidLines(seg, { col: '#8d8982', w: 1, opacity: .75 }); ed.userData.keep = true; g.add(ed); } }), at: at(L / 2, U + H0 + 28, -W * .2) },
    { subs: one([0, 0, 640], g => { for (const f of [-.36, 0, .36]) { for (const [w, hh, d, y, z] of [[7, 4, W + 34, U + H0 + 29, 0], [7, H0 + 34, 4, U - 5, W / 2 + 16], [7, H0 + 34, 4, U - 5, -W / 2 - 16]]) { const b = pbox(w, hh, d, st); b.position.set(L * f, y, z); g.add(b); } } }), at: at(-L * .36, U + H0 + 30, W / 2) },
    { subs: [{ o: (() => { const g = new THREE.Group(); const mark = decalFront(380, 54, (c) => { c.fillStyle = 'rgba(47,43,39,.9)'; c.font = `600 33px ${FONT}`; let x = 8; for (const ch of 'FIELDHOUSE') { c.fillText(ch, x, 40); x += c.measureText(ch).width + 9; } }, { ppu: 2.6, lit: false }); mark.scale.setScalar(Math.min(1, L / 1150)); mark.position.set(-L * .18, 176, W / 2 + 17); mark.renderOrder = 6; g.add(mark);
      const tag = decalFront(88, 70, (c, w, hh) => { c.fillStyle = '#fbf8f0'; c.fillRect(0, 0, w, hh); c.strokeStyle = P.terra; c.lineWidth = 3; c.strokeRect(2, 2, w - 4, hh - 4); c.fillStyle = P.terra; c.font = `700 13px ${FONT}`; c.fillText('LOAD', 12, 25); c.font = `700 27px ${FONT}`; c.fillText('1 / 4', 12, 55); }, { ppu: 4, lit: false }); tag.position.set(L * .5 - 56, 170, W / 2 + 18); tag.renderOrder = 6; g.add(tag); return g; })(), out: [230, -30, 0], side: null }], at: at(L * .5 - 12, 170, W / 2 + 18) },
  ];
  return [floor, walls, services, clads, wrap];
}
/** What stands when a bay's work begins: every piece of the stations before it, in place, as few meshes (cut: without the front and right walls). */
function soFar(P5, s, cut) {
  const g = new THREE.Group();
  for (let k = 0; k < s; k++) for (const pc of P5[k]) for (const { o, side } of pc.subs) { if (cut && (side === 'front' || side === 'right')) continue; const c = o.clone(true); c.position.set(0, 0, 0); g.add(c); }
  return mergeStatic(g);
}
/** A bay's copy of a module: what stands already, and the five pieces that go on here. */
function benchOf(P5, s, snap, cut) {
  const g = new THREE.Group(), base = new THREE.Group(); base.add(snap.clone(true)); g.add(base);
  const pcs = P5[s].map(pc => ({ at: pc.at, subs: pc.subs.filter(x => !(cut && (x.side === 'front' || x.side === 'right'))).map(x => { const o = x.o.clone(true); g.add(o); return { o, out: x.out, a: 1 }; }) }));
  return { g, base, pcs, s };
}
/** A piece k of the way in (0 out, 1 in place), its whole path scaled, shown at a. */
function putPiece(pc, k, a, scale) {
  const e = 1 - eio(k);
  for (const x of pc.subs) {
    const m = scale ? Math.min(1, scale / (Math.hypot(...x.out) || 1)) : 1;
    x.o.position.set(x.out[0] * m * e, x.out[1] * m * e, x.out[2] * m * e);
    if (Math.abs(a - x.a) > .004 || (a >= 1 && x.a < 1)) { if (a < .999) fadeTo(x.o, a); else { fadeTo(x.o, 1); } x.a = a; }
    x.o.visible = a > .01;
  }
}

function build(p) {
  const root = new THREE.Group(), g = new THREE.Group(), A = {}, S = { key: '', last: '', bay: 0, off: 0, tBay: -1e9, held: null, knob: -1, mode: 0, heroZ: LINE.z0 };
  root.userData.anchors = A; root.userData.state = S; g.position.set(O[0], 0, O[1]); root.add(g); S.g = g; stageOf(g, O[0], O[1]);
  const zOf = (u) => LINE.z0 - u * LINE.step;
  g.add(groundOf({ pads: [[WALL[0] + 145, WALL[2], 610, 460, 4]], hills: [[-2400, -2900, 2000, 4], [2800, 2800, 2200, 4.5], [-800, 3600, 1400, 3]], step: .22 }));
  // ---- the floor: a polished slab under the hall, a painted lane along the line, a lit bay's square on it
  const slab = texBox(2600, 14, 4700, 'slab'); slab.position.set(-50, 0, -650); slab.castShadow = false; g.add(slab);
  const lane = []; for (const x of [-ML / 2 - 70, ML / 2 + 70]) lane.push([x, 15, LINE.z0 + 420], [x, 15, zOf(4) - 420]);
  g.add(solidLines(lane, { col: P.terra, w: 1, opacity: .55 }));
  // (each bay's edges across the lane, as a floor's painted lines)
  { const seg = []; for (let i = 0; i <= 5; i++) { const z = zOf(i - .5); seg.push([-ML / 2 - 70, 15, z], [ML / 2 + 70, 15, z]); } g.add(solidLines(seg, { col: P.terra, w: .8, opacity: .3 })); }
  S.bayMark = new THREE.Group(); g.add(S.bayMark);
  { const e = solidLines([[-ML / 2 - 70, 16, -LINE.step / 2 + 10], [ML / 2 + 70, 16, -LINE.step / 2 + 10], [ML / 2 + 70, 16, LINE.step / 2 - 10], [-ML / 2 - 70, 16, LINE.step / 2 - 10], [-ML / 2 - 70, 16, -LINE.step / 2 + 10], [-ML / 2 - 70, 16, LINE.step / 2 - 10], [ML / 2 + 70, 16, -LINE.step / 2 + 10], [ML / 2 + 70, 16, LINE.step / 2 - 10]], { col: P.terra, w: 1.6, opacity: 1 }); S.bayMark.add(e); }
  S.bayMark.visible = false;
  // the line's arrow along the floor, out of the hall's end
  { const a = [ML / 2 + 90, 16, LINE.z0 + 300], b = [ML / 2 + 90, 16, zOf(4) - 500]; g.add(solidLines([a, b], { col: P.terra, w: 1.4, opacity: .9 })); g.add(arrowHead([b[0], 17, b[2]], [0, -1], P.terra, 1.2)); }
  // ---- the hall as a cutaway, all in hairline: the back wall (along the line's far side) and the end wall, columns, a
  // clerestory (no roof lines: overhead, they would cross what stands under them; no filled wall: it would throw a shadow no wireframe throws)
  {
    const x0 = -1350, x1 = 1250, z0 = 2050, z1 = -3000, hgt = 900, ink = [];
    for (let z = z0; z >= z1 - 1; z -= 1260) ink.push([x0, 14, z], [x0, hgt, z]);
    for (let x = x0; x <= x1 + 1; x += 650) ink.push([x, 14, z1], [x, hgt, z1]);
    ink.push([x0, hgt, z0], [x0, hgt, z1], [x0, hgt, z1], [x1, hgt, z1], [x0, 14, z0], [x0, 14, z1], [x0, 14, z1], [x1, 14, z1]);
    for (let z = z0 - 160; z > z1 + 200; z -= 630) { const y0 = hgt - 260, y1 = hgt - 90; ink.push([x0, y0, z], [x0, y0, z - 420], [x0, y1, z], [x0, y1, z - 420], [x0, y0, z], [x0, y1, z], [x0, y0, z - 420], [x0, y1, z - 420]); }
    S.hall = new THREE.Group(); S.hall.add(solidLines(ink, { col: P.line, w: .9, opacity: .5 })); g.add(S.hall);
  }
  S.line = new THREE.Group(); g.add(S.line); S.hero = new THREE.Group(); g.add(S.hero);
  // ---- the gantry over the walls station: two portals, a bridge that runs along them, its trolley, the rope to the wall it carries
  {
    const gm = FH.gantry ??= mat('#e8e4dc'), gz = zOf(1), gw = new THREE.Group(); S.gantry = new THREE.Group();
    for (const dz of [-400, 400]) { for (const x of [-960, 960]) { const lg = pbox(20, 760, 20, gm); lg.position.set(x, 14, gz + dz); gw.add(lg); } const bm = pbox(1950, 30, 22, gm); bm.position.set(0, 760, gz + dz); gw.add(bm); }
    mergeStatic(gw); S.gantry.add(gw);
    S.bridge = new THREE.Group(); const br = pbox(26, 30, 830, gm); br.position.y = 790; S.bridge.add(br);
    S.trolley = new THREE.Group(); const tr = pbox(58, 24, 58, FH.rimMat ??= mat(P.charcoal)); tr.position.y = 768; S.trolley.add(tr); S.bridge.add(S.trolley); S.bridge.position.z = gz; S.gantry.add(S.bridge);
    S.rope = solidLines([[0, 0, 0], [0, 1, 0]], { col: '#5d5a56', w: 1.2, opacity: .95 }); S.gantry.add(S.rope); g.add(S.gantry);
  }
  // ---- what each station works from, along the hall's far aisle: timber, wall boards, pipe and ducts, cladding, film
  { const st = new THREE.Group(), X = -1080, put = (o, x, y, z) => { o.position.set(x, y, z); st.add(o); };
    for (let i = 0; i < 5; i++) put(texBox(420, 9, 60, 'plank'), X, 14 + i * 10, zOf(0) + 120 + (i % 2) * 6);
    for (let i = 0; i < 7; i++) put(texBox(250, 3, 125, 'ply'), X, 14 + i * 3.2, zOf(1) + 60);
    for (let i = 0; i < 6; i++) st.add(rod([X - 150, 20 + (i > 2 ? 12 : 0), zOf(2) + 40 + (i % 3) * 13], [X + 150, 20 + (i > 2 ? 12 : 0), zOf(2) + 40 + (i % 3) * 13], 5, i % 2 ? '#b5734a' : '#7d97a6'));
    for (let i = 0; i < 2; i++) st.add(rod([X - 140, 27, zOf(2) - 60 - i * 32], [X + 120, 27, zOf(2) - 60 - i * 32], 13, '#f4f2ec'));
    for (let i = 0; i < 6; i++) put(texBox(330, 4, 80, 'birch'), X, 14 + i * 4.4, zOf(3) + 30 + (i % 2) * 5);
    for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(shared('filmroll', () => new THREE.CylinderGeometry(24, 24, 120, 24).rotateZ(Math.PI / 2)), FH.filmRoll ??= mat('#f4f3ef')); r.castShadow = r.receiveShadow = true; put(r, X + 40, 38, zOf(4) + 70 - i * 56); }
    mergeStatic(st); g.add(st); S.stock = st; }
  // ---- the people at work, one a station, each clear of where its module's pieces go when it comes apart (spot 2)
  // (at the walls and the cladding the pieces fill the bay: nobody stands in those views)
  const crew = [['worker_c', -330, zOf(0) + 295, 1.2], ['worker_b', 730, zOf(1) - 190, 2.7], ['worker_e', 700, zOf(2) + 60, Math.PI], ['worker_d', -760, zOf(3) + 60, -.2], ['worker_a', 740, zOf(4) - 170, 2.6]];
  S.crew = peopleAt(g, crew.map(([n, x, z, t]) => [n, x, z, t, 14]), { near: true });
  S.crewAt = crew.map(([, x, z, t], i) => ({ line: [x, z, t], bay: [[-760, zOf(0) + 250, .5], null, [-420, zOf(2) + 420, 1.3], null, [1080, zOf(4) + 330, 2.9]][i] }));
  treesAt(g, [[-2800, 1650, 620, 'round', 2], [2900, 1800, 520, 'round', 7], [3300, -300, 640, 'round', 5]]);
  // ---- the sample wall: four layers on a low stand
  S.layers = {}; S.hl = {};
  { const w = sampleWall(S); w.position.set(...WALL); w.rotation.y = Math.PI / 2; g.add(w); const base = pbox(300, 16, 80, FH.rimMat); base.position.set(WALL[0] - 20, 0, WALL[2]); base.rotation.y = Math.PI / 2; g.add(base); S.lines = dotted([[0, 0, 0], [0, 1, 0]], { col: P.line, w: 1, dash: 10, gap: 10, opacity: .7 }); S.lines.visible = false; g.add(S.lines); }
  S.yardWord = null; S.yardHold = lod(new THREE.Group(), 7000, 2600); g.add(S.yardHold);
  return root;
}

// ---- the sample wall: frame, services on a pale board, insulation, cladding (each its own group, apart along +z)
function sampleWall(S) {
  const len = 280, h = 290, g = new THREE.Group();
  const frame = new THREE.Group(); frame.name = 'frame';
  for (let i = 0; i <= 4; i++) { const s = pbox(5, h, 12, P.birch); s.position.set(-len / 2 + 2.5 + i * (len - 5) / 4, 16, 0); frame.add(s); }
  for (const y of [16, 16 + h - 5]) { const r = pbox(len, 5, 12, P.birch); r.position.y = y; frame.add(r); }
  const util = new THREE.Group(); util.name = 'utilities';
  const bmat = mat('#ebe4d6', { own: true }), board = new THREE.Mesh(new THREE.BoxGeometry(len, h, 2).translate(0, h / 2 + 16, 0), bmat); board.castShadow = board.receiveShadow = true; util.add(board);
  const pipe = (pts, r, col) => { for (let i = 1; i < pts.length; i++) util.add(rod([pts[i - 1][0], pts[i - 1][1] + 16, 2 + r], [pts[i][0], pts[i][1] + 16, 2 + r], r, col)); for (const [x, y] of pts.slice(1, -1)) { const j = ball(r * 1.35, col); j.position.set(x, y + 16, 2 + r); util.add(j); } };
  pipe([[-len * .38, 12], [-len * .38, h * .62], [-len * .05, h * .62], [-len * .05, h - 30]], 3.4, '#b5734a');
  pipe([[-len * .28, 12], [-len * .28, h * .5], [len * .05, h * .5], [len * .05, h * .7]], 3.4, '#b5734a');
  pipe([[len * .4, h - 12], [len * .4, h * .36], [len * .16, h * .36]], 2.2, '#3f3c39');
  for (const [x, y] of [[len * .16, h * .36], [len * .4, h * .78]]) { const bx = pbox(9, 9, 5, '#3f3c39'); bx.position.set(x, y + 11.5, 4.5); util.add(bx); }
  const duct = pbox(len * .44, 16, 10, P.white); duct.position.set(-len * .12, h - 34 + 16, 6); util.add(duct);
  const ins = new THREE.Group(); ins.name = 'insulation';
  const speck = FH.speck ??= (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 256; const x = cv.getContext('2d'), r = rng(5); x.fillStyle = P.insulation; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 2200; i++) { x.fillStyle = r() < .5 ? 'rgba(150,120,50,.35)' : 'rgba(255,245,200,.45)'; x.fillRect(r() * 256, r() * 256, 1.6, 1.6); } const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const wool = pbox(len, h, 12, new THREE.MeshStandardMaterial({ color: '#ffffff', map: speck, roughness: 1 })); wool.position.y = 16; ins.add(wool);
  const clad = new THREE.Group(); clad.name = 'cladding'; const cm = mat(P.sage, { own: true });
  for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(len / 9 - 1.2, h, 3).translate(0, h / 2 + 16, 0), cm); b.castShadow = b.receiveShadow = true; b.position.x = -len / 2 + (i + .5) * len / 9; clad.add(b); }
  for (let i = 0; i <= 9; i++) { const b = pbox(4, h, 2.5, FH.battenMat ??= mat(P.sageDeep)); b.position.set(-len / 2 + i * len / 9, 16, 3); clad.add(b); }
  S.hl = { 11: [cm], 12: [wool.material], 13: [bmat], 14: [] };
  const fm = mat(P.birch, { own: true }); frame.traverse(o => { if (o.isMesh) o.material = fm; }); S.hl[14] = [fm];
  const z0 = { frame: -10, utilities: 3, insulation: 11, cladding: 19 };
  for (const [k, o] of Object.entries({ frame, utilities: util, insulation: ins, cladding: clad })) { o.position.z = z0[k]; o.userData.z0 = z0[k]; g.add(o); S.layers[k] = o; }
  return g;
}

/** The client's home on the line: its modules in turn, each taken to pieces the first time it is shown. */
function lay(S, ch) {
  const pi = Math.round(stopOf(ch.preset, 4)), ci = Math.round(stopOf(ch.clad, 4)), key = `${pi}|${ci}`;
  if (key === S.key) return;
  S.key = key;
  S.mods = homeSpec(pi, ci, 0).modules; S.types = []; S.bays = []; S.heroBays = []; S.line.clear(); S.hero.clear(); S.heroAt = -1;
  // the count of the client's home along the hall's front edge: its modules on this line, its loads out
  if (S.yardWord) S.yardHold.remove(S.yardWord);
  S.yardWord = lettering([{ text: `YOUR HOME · ${S.mods.length} MODULES · ${S.mods.length} LOADS`, px: 12, weight: 700, col: P.terra, track: .18 }], { scale: 4.6, base: 'top', turn: -ALONG_Z });
  S.yardWord.position.set(-1400, 2, 1820); S.yardHold.add(S.yardWord);
}
/** A module's pieces (kept by what it is made as: its size, cladding, walls) and what stands of it before each station. */
function typeOf(S, t) {
  if (S.types[t]) return S.types[t];
  const m = S.mods[t], sig = [m.size, m.clad, m.front, m.left].join('|'), all = S.cut ??= new Map();
  if (!all.has(sig)) { if (S.busy) return null; S.busy = true; all.set(sig, { P5: piecesOf(m), snaps: {} }); }
  return S.types[t] = all.get(sig);
}
function snapOf(S, T, s, cut) { const k = `${s}${cut ? 'c' : ''}`; return T.snaps[k] ??= soFar(T.P5, s, cut); }
/** Bay s's copy of module t (made the first time it is needed, one a frame). */
function bayOf(S, s, t) {
  const row = S.bays[s] ??= []; if (row[t]) return row[t];
  const T = typeOf(S, t); if (!T || S.busy) return null;
  S.busy = true; const b = row[t] = benchOf(T.P5, s, snapOf(S, T, s, false), false); S.line.add(b.g); return b;
}
function heroOf(S, s) {
  if (S.heroBays[s]) return S.heroBays[s];
  const T = typeOf(S, 0); if (!T) return null;
  const cut = s === 2, b = S.heroBays[s] = benchOf(T.P5, s, snapOf(S, T, s, cut), cut); S.hero.add(b.g); return b;
}
const LIFT = 20;

function update(root, p, ch) {
  const S = root.userData.state, A = root.userData.anchors; if (!S) return;
  lay(S, ch); S.busy = false;
  const zOf = (u) => LINE.z0 - u * LINE.step, W = (x, y, z) => [O[0] + x, y, O[1] + z], now = performance.now();
  const t = unsmooth(ch.clock ?? 0) * 600, bay = Math.round(stopOf(ch.bay ?? 0, 6)), n = S.mods.length;
  // ---- the whole line or one bay: the line stands still while a bay is looked at, and goes on from there
  if (bay !== S.bay) {
    const was = S.bay; S.bay = bay;
    if (bay && !was) S.frozen = t - S.off;
    if (!bay && was) S.off = t - S.frozen;
    S.tBay = now; S.z0 = was ? S.heroZ : zOf(bay - 1); S.from = was;
    // (on to the next station: what is still out goes in first, so nothing jumps together)
    S.leave = was && bay > was ? { s: was - 1, v0: S.vNow ?? 5 } : null;
  }
  // (the line and the bay's module change over during the flight between their views)
  const dt = Math.min(.1, Math.max(0, (now - (S.t1 ?? now)) / 1000)); S.t1 = now;
  const want = bay ? 1 : 0; if (S.mode === undefined) S.mode = want;
  if (S.mode !== want) S.mode = want > S.mode ? Math.min(1, S.mode + dt / .4) : Math.max(0, S.mode - dt / .4);
  const mk = Math.round(S.mode * 50) / 50;
  if (mk !== S.modeK) { S.modeK = mk; for (const o of [S.line, S.gantry, S.stock]) { fadeTo(o, 1 - mk); } fadeTo(S.hero, mk); if (mk === 0) for (const row of S.bays) for (const b of row ?? []) if (b) for (const pc of b.pcs) for (const x of pc.subs) x.a = -1; }
  // ---- the line: every cycle each module travels one station on, as it stands; then the station's pieces go on
  if (S.mode < 1) {
    const T = (bay ? S.frozen : t - S.off), c = Math.floor(T / CYCLE), u = T - c * CYCLE, sl = eio(Math.min(1, u / SLIDE)), mod = (v) => ((v % n) + n) % n, shown = new Set();
    for (let s = 0; s < 6; s++) {
      const st = Math.min(4, s), ty = mod(c - s);
      // (the module that leaves station 5 is drawn by the same copy as the one that follows it there, when they are alike:
      // a second copy of that bay then)
      const b = s === 5 ? bayOf(S, 4, n === 1 ? 0 : ty) : bayOf(S, st, ty);
      if (!b) continue;
      if (s === 5 && mod(c - 4) === ty) continue;
      shown.add(b);
      const z = s === 0 ? zOf(0) : zOf(s - 1 + sl); b.g.position.set(0, 0, z);
      const away = s === 5 ? 1 - Math.max(0, Math.min(1, (u - SLIDE * .5) / (SLIDE * .5))) : 1;
      b.g.visible = away > .02;
      b.pcs.forEach((pc, k) => {
        const kk = s === 5 ? 1 : Math.max(0, Math.min(1, (u - SLIDE - .4 - k * 2.1) / 1.7)), a = kk <= 0 ? 0 : Math.min(1, kk / .25);
        putPieceUp(pc, kk, a, s <= 2 || (s === 3 && k === 0) ? (s === 1 ? 330 : 240) : 0, s === 4 ? 190 : 165);
        if (s === 4 && k === 0) b.lift = eio(kk); if (s === 5) b.lift = 1;
      });
      b.base.position.y = st === 4 ? LIFT * (b.lift ?? 0) : 0;
      const fa = Math.round(away * 20) / 20; if ((b.fa ?? 1) !== fa) { b.fa = fa; fadeTo(b.g, fa); for (const pc of b.pcs) for (const x of pc.subs) x.a = -1; }
      // the gantry carries station 2's walls: the bridge over the wall, the rope down to it
      if (s === 1) {
        const k = b.pcs.findIndex((pc, i) => { const q = (u - SLIDE - .4 - i * 2.1) / 1.7; return q > -.2 && q < 1; }), q = k < 0 || k > 3 ? 1 : Math.max(0, Math.min(1, (u - SLIDE - .4 - k * 2.1) / 1.7));
        const goal = k === 0 ? -MW / 2 + 16 : k === 2 || k === 3 ? MW / 2 - 16 : 0, f = Math.min(1, dt * 3.2);
        S.trolley.position.z += (goal - S.trolley.position.z) * f;
        const y = k < 0 || k > 3 ? 620 : 316 + 330 * (1 - eio(q));
        S.ropeY = (S.ropeY ?? 620) + (y - (S.ropeY ?? 620)) * Math.min(1, dt * 9);
        const gz = zOf(1) + S.trolley.position.z; S.rope.geometry.setPositions([0, 768, gz, 0, S.ropeY, gz]);
      }
    }
    for (const row of S.bays) for (const b of row ?? []) if (b && !shown.has(b)) b.g.visible = false;
  }
  // ---- a bay: the client's longest module in it, its station's pieces apart and together
  S.bayMark.visible = S.mode > .02; if (bay) { const k = Math.min(1, (now - S.tBay) / 800), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; S.heroZ = (S.z0 ?? zOf(bay - 1)) + (zOf(bay - 1) - (S.z0 ?? zOf(bay - 1))) * e; S.bayMark.position.set(0, 0, zOf(bay - 1)); }
  const auto = ch.asmAuto ?? 0, kn = ch.asm ?? 0;
  if (S.knob !== kn) { S.knob = kn; S.held = null; }
  let v; if (auto >= 1) { v = Math.min(1, auto - 1) * 5; S.held = v; } else v = S.held ?? kn * 5;
  for (let k = 1; k <= 5; k++) A[`pc-${k}`] = null;
  const go = S.leave ? (now - S.tBay) / 420 : 1; if (go >= 1) S.leave = null; if (S.leave) v = S.leave.v0 + (5 - S.leave.v0) * go; else S.vNow = v;
  if (S.mode > 0 && (bay || S.heroAt >= 0)) {
    const s = S.leave ? S.leave.s : bay ? bay - 1 : S.heroAt, b = heroOf(S, s); S.heroAt = s;
    for (const [i, h] of S.heroBays.entries()) if (h) h.g.visible = i === s;
    if (b) {
      b.g.position.set(0, 0, S.heroZ);
      // (the module travels in; then its station's pieces come up round it)
      const here = S.leave ? 1 : bay ? Math.max(0, Math.min(1, (now - S.tBay - (S.from ? 700 : 450)) / 450)) : 1;
      b.pcs.forEach((pc, k) => {
        const kk = Math.max(0, Math.min(1, v - k)), a = here;
        putPiece(pc, S.leave ? Math.max(kk, go) : kk, Math.round(a * 20) / 20);
        if (s === 4 && k === 0) b.lift = eio(kk);
        // (its mark stays on a piece while it is out, and on the last one put in)
        if (bay && !S.leave && here > .5 && (kk < .97 || Math.abs(v - k - 1) < .04)) {
          const SU = pieceSub(S, s, k), e = 1 - eio(kk);
          A[`pc-${k + 1}`] = W(pc.at[0] + SU[0] * e, pc.at[1] + SU[1] * e, pc.at[2] + SU[2] * e + S.heroZ);
        }
      });
      b.base.position.y = s === 4 ? LIFT * (b.lift ?? 0) : 0;
    }
  }
  // the crew: each at their station on the line; in a bay's view only its own, standing clear of the pieces
  S.crew.forEach((h, i) => { const at = S.crewAt[i], q = (bay === i + 1 && at.bay) || at.line; h.position.set(q[0], Y0, q[1]); h.rotation.y = q[2]; h.visible = !bay || (bay === i + 1 && !!at.bay); });
  // the assembly line under a bay's view: where its handle runs (the same place of the picture at every station)
  if (bay) {
    const [dx, dy, oh] = BAY[bay - 1], [rx, rz] = onSheet(dx, 0), c = [O[0] + rx, dy, O[1] + zOf(bay - 1) + rz], a = faceAt(c, -.69 * oh, -.418 * oh), b = faceAt(c, -.02 * oh, -.418 * oh), f = v / 5;
    A['asm-a'] = a; A['asm-b'] = b; A['asm-now'] = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
  } else { A['asm-a'] = A['asm-b'] = A['asm-now'] = null; }
  for (let i = 0; i < 5; i++) A[`st-${i + 1}`] = W(ML / 2 + 400, 15, zOf(i) + 40);
  // ---- the sample wall's layers apart along its face (+x of the drawing), the hovered layer warmed, dotted lines back;
  // the widest gap in front of the services board, so its pipes and conduit show past the insulation
  const kL = eio(Math.max(0, Math.min(1, ch.layers ?? 0))), out = { frame: 0, utilities: 100, insulation: 260, cladding: 350 }, hl = Math.round(ch.hl ?? 0);
  for (const [name, o] of Object.entries(S.layers)) o.position.z = o.userData.z0 + kL * out[name];
  for (const [nn, list] of Object.entries(S.hl)) for (const m of list) { if (!m?.emissive) continue; m.emissive.set(+nn === hl ? P.terra : '#000000'); m.emissiveIntensity = +nn === hl ? .35 : 0; }
  const lk = kL.toFixed(3);
  if (lk !== S.last) {
    S.last = lk; const seg = [];
    if (kL > .01) for (const [y, z] of [[16, -140], [306, -140], [306, 140]]) seg.push([WALL[0], y, WALL[2] - z], [WALL[0] + kL * out.cladding + 22, y, WALL[2] - z]);
    for (const [name, o] of Object.entries(S.layers)) { const x0 = WALL[0] + o.position.z - 8, x1 = x0 + (name === 'insulation' ? 12 : name === 'frame' ? 12 : 4), z0 = WALL[2] - 142, z1 = WALL[2] + 142; seg.push([x0, 2, z0], [x1, 2, z0], [x1, 2, z0], [x1, 2, z1], [x1, 2, z1], [x0, 2, z1], [x0, 2, z1], [x0, 2, z0]); }
    S.lines.visible = seg.length > 0; if (seg.length) { S.lines.geometry.dispose(); S.lines.geometry = new LINES.LineSegmentsGeometry(); S.lines.geometry.setPositions(seg.flat(2)); S.lines.computeLineDistances(); }
  }
  for (const name of Object.keys(out)) A[name] = W(WALL[0] + S.layers[name].position.z - S.layers[name].userData.z0 + 20, 306, WALL[2] - 130);
  A['wall-pin'] = W(WALL[0] + 20, 450, WALL[2] - 150);
  A['wl-a'] = W(WALL[0], 2, WALL[2] + 250); A['wl-b'] = W(WALL[0] + 375, 2, WALL[2] + 250);
}
/** Where piece k of station s's mark goes as it comes out: the way of the part of it the mark is on. */
function pieceSub(S, s, k) { const subs = S.types[0].P5[s][k].subs; return (subs.find(q => q.side === 'front' && q.out[1] === subs[0].out[1] && s !== 2) ?? subs.find(q => q.side === 'right' && s === 1 && k === 1) ?? subs[0]).out; }
/** A piece on the line: let down from h cm above (or, h 0, in along its own way, `most` cm of it). */
function putPieceUp(pc, k, a, h, most) {
  const e = 1 - eio(k);
  for (const x of pc.subs) {
    const m = Math.min(1, most / (Math.hypot(...x.out) || 1));
    x.o.position.set(h ? 0 : x.out[0] * m * e, h ? h * e : x.out[1] * m * e, h ? 0 : x.out[2] * m * e);
    if (Math.abs(a - x.a) > .004) { fadeTo(x.o, a); x.a = a; }
    x.o.visible = a > .01;
  }
}

;return { build: typeof build === 'function' ? build : null, update: typeof update === 'function' ? update : null };
})();
if (!__components["factory"].build) throw new Error("3D component \"factory\" defines no function build(p, x).");
__components["access"] = (function () {
// generated by showcases/homes/board/make-board.ts from kit.js and access.js: change those, not this
const LAYOUT = {"sheet":{"design":[-7000,-2500],"build":[0,-2500],"move":[7000,-2500],"set":[-7000,2650],"live":[0,2650],"block":[7000,2650]},"panel":[6600,4800],"panels":{"design":[-8485,1414],"build":[-3536,-3536],"move":[1414,-8485],"set":[-1202,8697],"live":[3748,3748],"block":[8697,-1202]}};
// ==== Fieldhouse Homes: the kit every part of the board builds from (showcases/homes/board/kit.js). make-board.ts puts
// it in front of each part's own code, after LAYOUT (where each stage's drawing lies on the sheet), so the parts share one
// way of drawing a home: textures that keep their size in cm, walls with their openings, modules, the four homes a
// client can choose, the furniture from the model kit (showcases/homes/blender/kit.py), words printed on the sheet.
// What is heavy is made once for the page (globalThis.__fieldhouse): the textures, the kit's file. Units cm, y up.
const FH = globalThis.__fieldhouse ??= { tex: {}, tmats: {}, kit: null, asked: false, waiters: [] };
const ASSETS = __MEDIA + '';
const T = 16;   // a wall's thickness
const B = 30;   // the plinth the ground modules stand on
const H0 = 300; // a module's height, floor cassette to roof cassette

// ---- the fixed camera (yaw 45, pitch 30, orthographic): the sheet's own across and down, on the paper and in the air
const SQ2 = Math.SQRT2;
/** A point on the paper from where it is on the sheet: cm across (right), cm down. */
function onSheet(sx, sy) { return [(sx + 2 * sy) / SQ2, (2 * sy - sx) / SQ2]; }
/** The sheet's right and up as world directions (what faces the camera lies in their plane). */
const RIGHT = new THREE.Vector3(Math.SQRT1_2, 0, -Math.SQRT1_2), UPV = new THREE.Vector3(-.35355, .86603, -.35355), TOWARD = new THREE.Vector3(.61237, .5, .61237);
/** A point on a plane facing the camera through p: u cm right, v cm up (as the sheet reads). */
function faceAt(p, u, v, out = []) { out[0] = p[0] + RIGHT.x * u + UPV.x * v; out[1] = p[1] + RIGHT.y * u + UPV.y * v; out[2] = p[2] + RIGHT.z * u + UPV.z * v; return out; }

// ---- textures, generated once for the page: birch ply panels, planks, the roof membrane, concrete, plaster, film
function tex(kind) {
  if (FH.tex[kind]) return FH.tex[kind];
  const N = 512, cv = document.createElement('canvas'); cv.width = cv.height = N; const c = cv.getContext('2d'), r = rng(kind.length * 97 + 3);
  const base = { birch: '#b3875b', plank: '#ab8259', membrane: '#5a5754', concrete: '#cdcac3', plaster: '#f2eee6', floor: '#e6d2b0', film: '#f4f3ef', slab: '#dad6cd', ply: '#e9dcc3' }[kind] ?? '#e8e2d6';
  c.fillStyle = base; c.fillRect(0, 0, N, N);
  const grain = (a, n, len) => { for (let i = 0; i < n; i++) { c.strokeStyle = `rgba(120,85,45,${a * (.4 + r() * .6)})`; c.lineWidth = .6 + r() * 1.2; const x = r() * N, y = r() * N; c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + len * .3, y + (r() - .5) * 6, x + len * .7, y + (r() - .5) * 6, x + len, y + (r() - .5) * 4); c.stroke(); } };
  const speck = (n, dark, light) => { for (let i = 0; i < n; i++) { c.fillStyle = r() < .5 ? dark : light; const q = .8 + r() * 1.6; c.fillRect(r() * N, r() * N, q, q); } };
  if (kind === 'birch' || kind === 'floor' || kind === 'plank' || kind === 'ply') { c.save(); if (kind === 'birch') { c.translate(N, 0); c.rotate(Math.PI / 2); } grain(kind === 'ply' ? .1 : .16, 180, 160); c.restore(); }
  // (vertical timber boards, eight to the tile: each its own tone, a dark joint between, as the reference's cladding)
  if (kind === 'birch') { for (let b = 0; b < 8; b++) { const x0 = b * N / 8; c.fillStyle = r() < .5 ? `rgba(70,36,12,${.03 + r() * .13})` : `rgba(255,226,180,${.03 + r() * .12})`; c.fillRect(x0, 0, N / 8, N); c.fillStyle = 'rgba(58,32,14,.62)'; c.fillRect(x0, 0, 2.6, N); c.fillStyle = 'rgba(255,235,200,.16)'; c.fillRect(x0 + 2.6, 0, 1.4, N); } }
  if (kind === 'floor') { c.fillStyle = 'rgba(90,62,35,.32)'; for (let i = 0; i < 4; i++) c.fillRect(0, i * N / 4, N, 2); for (let i = 0; i < 4; i++) c.fillRect(((i * 0.37) % 1) * N, i * N / 4, 2, N / 4); }
  if (kind === 'plank') { c.fillStyle = 'rgba(60,36,16,.55)'; c.fillRect(0, 0, N, 4); c.fillStyle = `rgba(70,36,12,${.05 + r() * .1})`; c.fillRect(0, 0, N, N); }
  if (kind === 'membrane') speck(7000, 'rgba(20,18,16,.25)', 'rgba(255,255,255,.07)');
  if (kind === 'concrete' || kind === 'slab') speck(kind === 'slab' ? 5000 : 9000, 'rgba(90,85,78,.2)', 'rgba(255,255,255,.25)');
  if (kind === 'slab') { c.strokeStyle = 'rgba(90,85,78,.18)'; c.lineWidth = 1.5; c.strokeRect(0, 0, N, N); }
  if (kind === 'plaster') speck(2500, 'rgba(120,110,95,.08)', 'rgba(255,255,255,.2)');
  if (kind === 'film') { for (let i = 0; i < 40; i++) { c.strokeStyle = `rgba(150,150,150,${.05 + r() * .08})`; c.lineWidth = 1 + r() * 3; c.beginPath(); const y = r() * N; c.moveTo(0, y); c.bezierCurveTo(N * .3, y + (r() - .5) * 60, N * .6, y + (r() - .5) * 60, N, y + (r() - .5) * 30); c.stroke(); } }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  t.userData = { cm: { birch: 120, floor: 240, plank: 160, membrane: 200, concrete: 200, plaster: 200, film: 300, slab: 400, ply: 200 }[kind] ?? 200 };
  return FH.tex[kind] = t;
}
function texMat(kind, own) { const make = () => new THREE.MeshStandardMaterial({ color: '#ffffff', map: tex(kind), roughness: .92, metalness: 0, envMapIntensity: .3 }); if (own) return make(); return FH.tmats[kind] ??= make(); }
/** A box standing on y 0, centred on x and z, its texture (a kind, or a textured material) keeping its size in cm on every face. */
function texBox(w, h, d, kind, own) {
  const g = new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), mt = kind.isMaterial ? kind : texMat(kind, own), cm = mt.map?.userData?.cm ?? 200, uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) { const i = f * 4 + v; uv.setXY(i, uv.getX(i) * dims[f][0] / cm, uv.getY(i) * dims[f][1] / cm); }
  const m = new THREE.Mesh(g, mt); m.castShadow = m.receiveShadow = true; return m;
}
/** A plain box standing on y 0 in a material (made fresh: it is merged later). */
function pbox(w, h, d, mt) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), mt.isMaterial ? mt : mat(mt)); m.castShadow = m.receiveShadow = true; return m; }
/** An upholstered piece: a rounded slab standing on y 0. */
function soft(w, h, d, col, r) { return slab(w, h, d, col, { r: r ?? Math.min(w, d) * .12, b: Math.min(h, 8) * .5, bb: 1.5 }); }
function slash(x, y, z) { const s = 30; return [[x - s, y, z + s], [x + s, y, z - s]]; }
/** Solid lines (pairs of points) in screen pixels' width. */
function solidLines(pts, o) {
  const g = new LINES.LineSegmentsGeometry(); g.setPositions(pts.flat());
  const m = new LINES.LineMaterial({ color: o.col, linewidth: o.w, worldUnits: false, transparent: true, opacity: o.opacity ?? 1 }); m.userData.px = o.w;
  const l = new LINES.LineSegments2(g, m); l.userData.noInk = true; l.userData.noAO = true; l.castShadow = false; return l;
}
/** A polyline's points [[x, y, z]…] as segment pairs. */
function segs(pts) { const out = []; for (let i = 1; i < pts.length; i++) out.push(pts[i - 1], pts[i]); return out; }
/** A flat arrowhead lying on the paper at p, pointing along dir (x, z). */
function arrowHead(p, dir, col, s) {
  const d = new THREE.Vector3(dir[0], 0, dir[1]).normalize(), h = new THREE.Mesh(shared(`arrowhead${s ?? 1}`, () => new THREE.ConeGeometry(22 * (s ?? 1), 70 * (s ?? 1), 3)), mat(col ?? P.terra));
  h.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); h.position.set(p[0], p[1] ?? 5, p[2]); h.scale.z = .15; h.userData.noInk = true; h.castShadow = false; return h;
}

// ---- words printed on the sheet: a canvas facing the camera, as a drawing's lettering (never inked, never shadowed)
const FONT = '"Lesson Inter", Inter, -apple-system, "Helvetica Neue", Arial, sans-serif';
/**
 * Lines of lettering [{ text, px, weight, col, track, caps }…] as a sprite h cm tall per 100 canvas px; o.align left |
 * centre | right (where p is), o.base top | middle | bottom.
 */
function lettering(lines, o) {
  o = o || {}; const pad = 8, cv = document.createElement('canvas'), c = cv.getContext('2d'), S = 2;
  const font = (l) => `${l.weight ?? 400} ${l.px * S}px ${l.serif ? '"Lesson Serif", "Source Serif 4", Georgia, serif' : FONT}`;
  let W = 0, Hh = pad * 2 * S;
  for (const l of lines) { c.font = font(l); const t = l.caps ? l.text.toUpperCase() : l.text; l._w = c.measureText(t).width + (l.track ?? 0) * l.px * S * Math.max(0, t.length - 1); W = Math.max(W, l._w); Hh += l.px * S * (l.lh ?? 1.25); }
  cv.width = Math.ceil(W + pad * 2 * S); cv.height = Math.ceil(Hh);
  let y = pad * S;
  for (const l of lines) {
    c.font = font(l); c.fillStyle = l.col ?? P.ink; c.textBaseline = 'top';
    const t = l.caps ? l.text.toUpperCase() : l.text, x0 = o.align === 'center' ? (cv.width - l._w) / 2 : o.align === 'right' ? cv.width - pad * S - l._w : pad * S;
    if (l.track) { let x = x0; for (const ch of t) { c.fillText(ch, x, y); x += c.measureText(ch).width + l.track * l.px * S; } }
    else c.fillText(t, x0, y);
    y += l.px * S * (l.lh ?? 1.25);
  }
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthWrite: false, toneMapped: false, depthTest: o.depthTest ?? false }));
  const k = (o.scale ?? 1) / S; s.scale.set(cv.width * k, cv.height * k, 1);
  s.center.set(o.align === 'center' ? .5 : o.align === 'right' ? 1 : 0, o.base === 'bottom' ? 0 : o.base === 'middle' ? .5 : 1);
  if (o.turn) s.material.rotation = o.turn;
  s.userData.noInk = true; s.userData.noAO = true; s.userData.flat = true; s.renderOrder = o.order ?? 6; s.name = 'lettering';
  return s;
}

// ---- what is still is drawn as few meshes as can be: every mesh under root baked into one per material (and per
// whether it is inked, shadowed), in root's own space; what is marked keep (or moves) is left as it is
function mergeStatic(root) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), M = new THREE.Matrix4(), N3 = new THREE.Matrix3(), v = new THREE.Vector3();
  const bins = new Map(), drop = [];
  const take = (o, geo, Mw) => {
    const key = [o.material.uuid, o.userData.noInk ? 1 : 0, o.userData.noAO ? 1 : 0, o.castShadow ? 1 : 0, o.renderOrder].join('|');
    let b = bins.get(key); if (!b) bins.set(key, b = { m: o.material, o, pos: [], nor: [], uv: [] });
    const g = geo.index ? geo.toNonIndexed() : geo, P3 = g.attributes.position, NN = g.attributes.normal, UV = g.attributes.uv;
    M.multiplyMatrices(inv, Mw); N3.getNormalMatrix(M);
    for (let i = 0; i < P3.count; i++) {
      v.fromBufferAttribute(P3, i).applyMatrix4(M); b.pos.push(v.x, v.y, v.z);
      if (NN) { v.fromBufferAttribute(NN, i).applyMatrix3(N3).normalize(); b.nor.push(v.x, v.y, v.z); } else b.nor.push(0, 1, 0);
      if (UV) b.uv.push(UV.getX(i), UV.getY(i)); else b.uv.push(0, 0);
    }
  };
  root.traverse(o => {
    if (o === root || !o.isMesh || o.userData.keep || Array.isArray(o.material) || o.isSkinnedMesh) return;
    for (let p = o.parent; p && p !== root; p = p.parent) if (p.userData.keep) return;
    if (o.isInstancedMesh) { const I = new THREE.Matrix4(), W = new THREE.Matrix4(); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, I); take(o, o.geometry, W.multiplyMatrices(o.matrixWorld, I)); } }
    else take(o, o.geometry, o.matrixWorld);
    drop.push(o);
  });
  for (const o of drop) o.parent?.remove(o);
  for (const b of bins.values()) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, b.m); m.castShadow = b.o.castShadow; m.receiveShadow = b.o.receiveShadow; m.renderOrder = b.o.renderOrder; Object.assign(m.userData, { noInk: b.o.userData.noInk, noAO: b.o.userData.noAO, merged: true });
    root.add(m);
  }
  return root;
}

// ---- claddings: the four a client chooses from (the signature mix keeps each module's own)
const CLAD = { birch: P.birch, sage: '#82906e', charcoal: '#4a4845', concrete: P.concrete };
const CLADS = ['mix', 'birch', 'sage', 'charcoal'];
function cladMat(clad) {
  if (clad === 'birch') return FH.birchMat ??= texMat('birch', true);
  return FH['clad_' + clad] ??= mat(CLAD[clad] ?? P.birch, { own: true });
}

// a wall len long and h high along x, its outside facing +z: solid, glass (a glazed front with mullions), window (two
// windows), door (a glazed door and a window), bays (a sliding glazed door, a window and a second door between panels,
// the panels between them inset in the other material: charcoal in a timber wall, timber in a charcoal or sage one),
// frame (posts only: the room seen into), clad in its module's material;
// charcoal walls carry standing seams, sage walls board-and-batten; o.lit: the glass is a warm-lit pane (evening)
function wall(len, h, kind, clad, o) {
  o = o || {}; const g = new THREE.Group(), own = cladMat(clad);
  if (kind === 'frame') { const n = Math.max(1, Math.round(len / 270)); for (let i = 0; i <= n; i++) { const ps = pbox(7, h, 9, P.birchDeep); ps.position.set(-len / 2 + 3.5 + i * (len - 7) / n, 0, 0); g.add(ps); } const tb = pbox(len, 9, 9, P.birchDeep); tb.position.y = h - 9; g.add(tb); return g; }
  const inset = kind === 'bays' ? cladMat(clad === 'birch' ? 'charcoal' : 'birch') : null, insets = [];
  const open = kind === 'glass' ? [[-len / 2 + 30, len / 2 - 30, 20, h - 30]]
    : kind === 'bays' ? (len > 900 ? [[-len * .43, -len * .19, 0, h - 36], [-len * .07, len * .1, 72, h - 46], [len * .2, len * .42, 0, h - 36]] : [[-len * .3, len * .06, 0, h - 36]])
    : kind === 'door' ? [[-len * .3, len * .02, 0, h - 40], [len * .14, len * .36, 90, h - 50]]
    : kind === 'window' ? (len > 600 ? [[-len * .32, -len * .08, 80, h - 50], [len * .12, len * .36, 80, h - 50]] : [[-len * .22, len * .22, 90, h - 50]]) : [];
  let u = -len / 2;
  const piece = (u0, u1, y0, y1, mt = own) => {
    if (u1 - u0 < 1 || y1 - y0 < 1) return;
    const b = mt.map ? texBox(u1 - u0, y1 - y0, T, mt) : pbox(u1 - u0, y1 - y0, T, mt); b.position.set((u0 + u1) / 2, y0, 0); g.add(b);
    if (!o.bare) { const pl = texBox(u1 - u0, y1 - y0, 1, 'plaster'); pl.position.set((u0 + u1) / 2, y0, -T / 2 - .6); pl.castShadow = false; g.add(pl); }
  };
  for (const [i, [a, b, y0, y1]] of open.entries()) { const ins = inset && i > 0; if (ins) insets.push([u, a]); piece(u, a, 0, h, ins ? inset : own); piece(a, b, 0, y0); piece(a, b, y1, h); u = b; glazing(g, a, b, y0, y1, kind === 'glass' || (kind === 'bays' && y0 === 0), o); }
  piece(u, len / 2, 0, h);
  const rib = clad === 'charcoal' ? [16, 4, 3, '#3b3936'] : clad === 'sage' ? [30, 5, 2.5, '#768465'] : null;
  if (rib) {
    const [step, wv, dv, col] = rib, rm = FH['rib_' + col] ??= mat(col);
    for (let i = 0, n = Math.floor(len / step); i < n; i++) { const x = -len / 2 + step / 2 + i * step; if (open.some(([a, b]) => x > a - 6 && x < b + 6) || insets.some(([a, b]) => x > a && x < b)) continue; const r = pbox(wv, h, dv, rm); r.position.set(x, 0, T / 2 + dv / 2); g.add(r); }
  }
  return g;
}
// an opening: a charcoal frame set back in a reveal, a sill that sticks out, the glass (warm-lit for the evening when
// o.lit), mullions on a glazed wall
function glazing(g, a, b, y0, y1, mullions, o) {
  const pane = new THREE.Mesh(new THREE.BoxGeometry(b - a, y1 - y0, 1).translate(0, (y1 - y0) / 2, 0), o.lit ? (FH.litPane ??= glowMat('#f6c27a', .9)) : (FH.pane ??= mat('#eef2f1', { transparent: true, opacity: .1, depthWrite: false })));
  pane.position.set((a + b) / 2, y0, o.lit ? -6 : -2); pane.userData.noAO = true; pane.userData.noInk = true; pane.castShadow = false; if (!o.lit) pane.userData.pane = true; g.add(pane);
  const fm = FH.frameMat ??= mat(P.charcoal), fr = (x, y, w, h, d, z) => { const m = pbox(w, h, d ?? 5, fm); m.position.set(x, y, z ?? -2); g.add(m); };
  fr((a + b) / 2, y1 - 6, b - a, 6, 7); fr(a + 3, y0, 6, y1 - y0, 7); fr(b - 3, y0, 6, y1 - y0, 7);
  if (y0 > 5) { fr((a + b) / 2, y0, b - a, 3.5); fr((a + b) / 2, y0 - 2.5, b - a + 8, 2.5, T + 7, 3.5); }
  else fr((a + b) / 2, 0, b - a, 2.5, T + 2, 0);
  if (mullions) { const n = Math.max(b - a > 200 ? 2 : 1, Math.round((b - a) / 280)); for (let i = 1; i < n; i++) fr(a + (b - a) * i / n, y0, 3, y1 - y0); }
  if (!o.bare) for (const x of [a, b]) { const rv = texBox(1, y1 - y0, T, 'plaster'); rv.position.set(x, y0, 0); g.add(rv); }
}

/**
 * One module from the kit: its floor cassette, corner posts, four walls by kind, its roof (a flat cassette, a gable, or
 * none), the room inside (furnished when the kit's file lands). spec: { size [L, H, W], clad, front, back, left, right,
 * room, roof: 'flat' | 'gable' | 'none', skylight, terrace }; o.lit: lit windows; o.bare: no plaster or room (a far house).
 * The module's own pieces are merged; its roof and room stay apart (they move, and the room may be hidden far out).
 */
function moduleOf(spec, o) {
  o = o || {}; const g = new THREE.Group(), [L, H, W] = spec.size, clad = spec.clad ?? 'birch';
  g.name = spec.id ?? 'module'; g.userData.spec = spec;
  const body = new THREE.Group(); body.name = 'body';
  const fascia = FH.fasciaMat ??= mat('#4a4845');
  FH.floorEdge ??= mat(P.birchDeep);   // (the timber edge other pieces still use: beams, joists)
  const floor = pbox(L + 3, 24, W + 3, fascia); body.add(floor);
  if (!o.bare) { const top = texBox(L - 2 * T, 2, W - 2 * T, 'floor'); top.position.y = 24; body.add(top); }
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const post = pbox(T + 2, H - 24, T + 2, fascia); post.position.set(x * (L - T) / 2, 24, z * (W - T) / 2); body.add(post); }
  const sides = { front: [0, W / 2 - T / 2, 0, L], back: [0, -W / 2 + T / 2, Math.PI, L], left: [-L / 2 + T / 2, 0, -Math.PI / 2, W], right: [L / 2 - T / 2, 0, Math.PI / 2, W] };
  for (const [side, [x, z, ry, len]] of Object.entries(sides)) {
    const kind = spec[side]; if (!kind || kind === 'none' || kind === 'layers') continue;
    const w = wall(len - 2 * T, H - 24, kind, clad, o); w.position.set(x, 24, z); w.rotation.y = ry; body.add(w);
  }
  // a downpipe down the back corner
  const dp = pbox(8, H + 10, 8, FH.frameMat ??= mat(P.charcoal)); dp.position.set(L / 2 - 14, 0, -W / 2 - 6); body.add(dp);
  g.add(mergeStatic(body));
  // the roof: a flat cassette (a concrete-grey membrane inside a charcoal rim), or a gable over the module
  const roof = new THREE.Group(); roof.name = 'roof'; roof.position.y = H;
  if (spec.roof === 'gable') roof.add(gable(L, W, clad));
  else if (spec.roof !== 'none') {
    const rim = pbox(L + 8, 20, W + 8, FH.rimMat ??= mat(P.charcoal)); roof.add(rim);
    const deck = texBox(L - 22, 2, W - 22, 'membrane'); deck.position.y = 20; roof.add(deck);
    if (spec.skylight) { const sk = pbox(120, 14, 90, FH.rimMat); sk.position.set(-L * .2, 20, 0); roof.add(sk); const gl = pbox(104, 2, 74, FH.skyGlass ??= mat('#c9d4d4')); gl.position.set(-L * .2, 34, 0); roof.add(gl); }
    roof.add(Object.assign(rod([L * .3, 20, -W * .25], [L * .3, 50, -W * .25], 5, P.charcoal), {}));
    if (spec.terrace) {
      const tz = W / 2 - 100;
      for (let i = 0; i < 8; i++) { const b = texBox(L - 60, 4, 19, 'plank'); b.position.set(0, 22, tz - 76 + i * 21.5); roof.add(b); }
      const rail = new THREE.Mesh(new THREE.BoxGeometry(L - 50, 95, 1.5).translate(0, 47.5, 0), FH.pane ??= mat('#eef2f1', { transparent: true, opacity: .1, depthWrite: false })); rail.position.set(0, 26, W / 2 - 8); rail.userData.noAO = true; rail.userData.noInk = true; rail.castShadow = false; roof.add(rail);
      const cap = pbox(L - 50, 3, 4, FH.rimMat); cap.position.set(0, 121, W / 2 - 8); roof.add(cap); for (let i = 0; i <= 4; i++) { const ps = pbox(3, 95, 3, FH.rimMat); ps.position.set(-(L - 50) / 2 + i * (L - 50) / 4, 26, W / 2 - 8); roof.add(ps); }
      roof.userData.terrace = true;
    }
    mergeStatic(roof);
    if (spec.terrace && o.lived) withKit(() => { const tz = W / 2 - 100; for (const [name, x, z, turn, sc] of [['lounge', -L * .3, tz - 20, .5, .85], ['lounge', -L * .16, tz + 10, -.5, .85], ['side_table', -L * .23, tz + 40, 0, .7], ['plant_small', L * .4, tz, 0, .8]]) { const k = kitPiece(name, sc); if (!k) continue; k.position.set(x, 26, z); k.rotation.y = turn; roof.add(k); } });
  }
  g.add(roof); g.userData.roof = roof;
  // the room: what is built in here; the furniture placed when the kit's file lands (and shown only close up)
  if (spec.room && !o.bare) {
    const room = new THREE.Group(); room.name = 'room'; room.userData.room = spec.room; room.userData.L = L; room.userData.W = W;
    if (spec.room === 'bath') {
      // the wet-wall utility hub: a partition between the wet room and the plant, the heat-pump water heater, the 200 A
      // panel, the radiant floor's manifold with its loops' copper tails
      const px = L / 2 - 150, pw = texBox(4, 240, W - 40, 'plaster'); pw.position.set(px, 26, 0); room.add(pw);
      const tank = new THREE.Mesh(shared('wh-tank', () => new THREE.CylinderGeometry(30, 30, 175, 24).translate(0, 87.5, 0)), FH.whMat ??= mat('#f4f2ec')); tank.position.set(px + 70, 26, -W / 2 + 60); tank.castShadow = tank.receiveShadow = true; room.add(tank);
      const cap = new THREE.Mesh(shared('wh-cap', () => new THREE.CylinderGeometry(31, 31, 14, 24).translate(0, 7, 0)), FH.rimMat ??= mat(P.charcoal)); cap.position.set(px + 70, 201, -W / 2 + 60); room.add(cap);
      const panel = pbox(60, 90, 14, FH.panelMat ??= mat('#8f8b84')); panel.position.set(L / 2 - 30, 120, W / 2 - 110); panel.rotation.y = -Math.PI / 2; room.add(panel);
      const mani = pbox(70, 10, 10, FH.copper ??= mat('#b5734a')); mani.position.set(px + 60, 70, -W / 2 + 140); room.add(mani);
      for (let k = 0; k < 5; k++) { const tl = pbox(3, 44, 3, FH.copper); tl.position.set(px + 32 + k * 14, 26, -W / 2 + 140); room.add(tl); }
    }
    if (spec.room === 'kitchen' && L > 900) { const bx = L / 2 - 210; for (const [w, d, x, z] of [[4, W - 40, bx, 0], [100, 4, bx + 160, -30]]) { const pw = texBox(w, 240, d, 'plaster'); pw.position.set(x, 26, z); room.add(pw); } }
    g.add(room); g.userData.room = room;
    lod(room, o.near ?? 5200);
    room.userData.short = L < 900; room.userData.stair = !!spec.stair;
    withKit(() => furnish(room));
  }
  return g;
}
/** A gable roof over a module L by W: two sloped cassettes with their thickness (in the cladding's tone), charcoal fascia
 * boards along the eaves and a ridge cap, ply gable ends under the slopes, its ridge along x. */
function gable(L, W, clad) {
  const g = new THREE.Group(), rise = W * .42, eave = 22, th = 18, len = L + 2 * eave;
  // (a standing-seam roof: charcoal over timber and charcoal homes, sage green over sage ones)
  const mt = clad === 'sage' ? (FH.gableSage3 ??= mat('#8c957a')) : clad === 'concrete' ? (FH.gableCo ??= mat(P.concreteDeep)) : (FH.gableCh2 ??= mat('#4b4946')), seamM = clad === 'sage' ? (FH.seamSage2 ??= mat('#6f7a5e')) : clad === 'concrete' ? (FH.seamCo ??= mat('#a5a199')) : (FH.seamCh ??= mat('#3a3836'));
  const half = W / 2 + eave, slope = Math.hypot(half, rise), ang = Math.atan2(rise, half);
  for (const sz of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(len, th, slope), mt); p.castShadow = p.receiveShadow = true;
    p.rotation.x = sz * ang; p.position.set(0, rise / 2 + th / 2, sz * half / 2); g.add(p);
    // its seams, every 45 cm up the slope
    for (let x = -len / 2 + 22; x < len / 2 - 10; x += 45) { const sm = new THREE.Mesh(shared(`seam${Math.round(slope)}`, () => new THREE.BoxGeometry(6, 6, slope - 6)), seamM); sm.castShadow = false; sm.receiveShadow = true; sm.rotation.x = sz * ang; sm.position.set(x, rise / 2 + th / 2 + Math.cos(ang) * (th / 2 + 2), sz * half / 2 - sz * Math.sin(ang) * (th / 2 + 2)); g.add(sm); }
    const fascia = pbox(len + 4, 16, 5, FH.rimMat ??= mat(P.charcoal)); fascia.position.set(0, -4, sz * (half + 1)); g.add(fascia);
  }
  const ridge = pbox(len + 6, 12, 22, FH.rimMat); ridge.position.y = rise + th - 4; g.add(ridge);
  const endMat = FH.gableEnd ??= texMat('ply');
  for (const sx of [-1, 1]) { const tri = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-W / 2, 0), new THREE.Vector2(W / 2, 0), new THREE.Vector2(0, rise - 6)]), { depth: 4, bevelEnabled: false }), endMat); tri.rotation.y = Math.PI / 2; tri.position.set(sx * (L / 2 - 2) - 2, 0, 0); tri.castShadow = tri.receiveShadow = true; g.add(tri); }
  const rim = pbox(L + 8, 8, W + 8, FH.rimMat); rim.position.y = -8; g.add(rim);
  return mergeStatic(g);
}
// ---- the homes a client can choose: modules (where each stands, its walls, its room), a porch; cm, the home's front +z.
// Every home has its bath core (the wet-wall utility hub: the one point its water, power and waste connect at); the
// Cabin is two modules, the Standard three, the Family four (one up), the Compound five (two up, one cantilevered).
const PRESETS = {
  cabin: { label: 'Cabin', modules: [
    { id: 'a', at: [0, 0, 210], size: [1200, H0, 420], clad: 'birch', front: 'bays', back: 'window', left: 'door', right: 'window', room: 'living', skylight: true },
    { id: 'b', at: [-300, 0, -210], size: [600, H0, 420], clad: 'charcoal', front: 'none', back: 'window', left: 'window', right: 'solid', room: 'bath' }],
    porch: { at: [-230, 572], size: [720, 290] } },
  standard: { label: 'Standard', modules: [
    { id: 'a', at: [0, 0, 210], size: [1200, H0, 420], clad: 'birch', front: 'bays', back: 'none', left: 'door', right: 'window', room: 'living', skylight: true },
    { id: 'b', at: [-300, 0, -210], size: [600, H0, 420], clad: 'charcoal', front: 'none', back: 'window', left: 'window', right: 'solid', room: 'bath' },
    { id: 'c', at: [300, 0, -210], size: [600, H0, 420], clad: 'sage', front: 'none', back: 'window', left: 'none', right: 'window', room: 'bedroom' }],
    porch: { at: [-230, 572], size: [720, 290] } },
  family: { label: 'Family', modules: [
    { id: 'a', at: [0, 0, 210], size: [1200, H0, 420], clad: 'birch', front: 'bays', back: 'none', left: 'door', right: 'window', room: 'living', terrace: true },
    { id: 'b', at: [-300, 0, -210], size: [600, H0, 420], clad: 'charcoal', front: 'none', back: 'window', left: 'window', right: 'solid', room: 'bath' },
    { id: 'c', at: [300, 0, -210], size: [600, H0, 420], clad: 'birch', front: 'none', back: 'window', left: 'none', right: 'window', room: 'kitchen', stair: true },
    { id: 'd', at: [170, H0 + B, 0], size: [1080, H0, 420], clad: 'charcoal', front: 'bays', back: 'window', left: 'solid', right: 'window', room: 'bedroom', skylight: true }],
    porch: { at: [-230, 572], size: [720, 290] } },
  compound: { label: 'Compound', modules: [
    { id: 'a', at: [0, 0, 210], size: [1200, H0, 420], clad: 'birch', front: 'bays', back: 'none', left: 'door', right: 'window', room: 'living' },
    { id: 'b', at: [-300, 0, -210], size: [600, H0, 420], clad: 'charcoal', front: 'none', back: 'window', left: 'window', right: 'solid', room: 'bath' },
    { id: 'c', at: [300, 0, -210], size: [600, H0, 420], clad: 'birch', front: 'none', back: 'window', left: 'none', right: 'window', room: 'kitchen', stair: true },
    { id: 'd', at: [360, H0 + B, 210], size: [1200, H0, 420], clad: 'charcoal', front: 'bays', back: 'window', left: 'solid', right: 'window', room: 'bedroom', skylight: true },
    { id: 'e', at: [-300, H0 + B, -210], size: [600, H0, 420], clad: 'sage', front: 'window', back: 'window', left: 'window', right: 'solid', room: 'bedroom' }],
    porch: { at: [-230, 572], size: [720, 290] } },
};
// a module's room by name, as the drawings letter it; a module's size in feet and inches
const ROOM_NAMES = { living: 'Living', kitchen: 'Kitchen', bath: 'Bath core', bedroom: 'Bedroom', study: 'Study', porch: 'Porch' };
function feet(cm) { const inch = Math.round(cm / 2.54), f = Math.floor(inch / 12), i = inch - f * 12; return `${f}′-${i}″`; }
/** The same in the sheet's units (the title block's switch): metric, in metres to the centimetre. */
function lengthOf(cm, metric) { return metric ? `${(cm / 100).toFixed(2)} m` : feet(cm); }
/** A floor's area in the sheet's units, from its sides in cm. */
function areaOf(a, b, metric) { return metric ? `${Math.round(a * b / 1e4)} m²` : `${Math.floor(a * b / 929.03)} sq ft`; }
const PRESET_IDS = ['cabin', 'standard', 'family', 'compound'];
/** What a choice of knobs builds: the preset's modules in the chosen cladding (mix: each its own) and roof (gable on the top modules). */
function homeSpec(pi, ci, ri) {
  const pr = PRESETS[PRESET_IDS[Math.max(0, Math.min(3, pi))]], clad = CLADS[Math.max(0, Math.min(3, ci))], gableOn = ri > 0;
  const top = Math.max(...pr.modules.map(m => m.at[1]));
  return { ...pr, key: `${pi}|${ci}|${ri}`, modules: pr.modules.map(m => ({ ...m, clad: clad === 'mix' ? m.clad : clad, roof: gableOn && m.at[1] === top ? 'gable' : 'flat', terrace: gableOn ? false : m.terrace })) };
}
/**
 * A home: its modules (each a group in the home, its rest place in userData.rest), the plinths under its ground modules,
 * its porch. o as moduleOf's. Returns { root, mods: [group…], plinths, porch }.
 */
function homeOf(spec, o) {
  o = o || {}; const root = new THREE.Group(), mods = [], plinths = [];
  root.name = 'home';
  for (const m of spec.modules) {
    const g = moduleOf(m, o); const rest = [m.at[0], m.at[1] + B, m.at[2]]; g.position.set(...rest); g.userData.rest = rest; root.add(g); mods.push(g);
    if (m.at[1] === 0) { const [L, , W] = m.size, pl = texBox(L - 40, B, W - 40, 'concrete'); pl.position.set(m.at[0], 0, m.at[2]); root.add(pl); plinths.push(pl); g.userData.plinth = pl; }
  }
  let porch = null;
  if (spec.porch && !o.noPorch) {
    porch = new THREE.Group(); const [px, pz] = spec.porch.at, [plw, pld] = spec.porch.size;
    for (let i = 0; i < 9; i++) { const b = texBox(plw, 6, pld / 9 - 2, 'plank'); b.position.set(0, 48, -pld / 2 + (i + .5) * pld / 9); porch.add(b); }
    porch.add(pbox(plw - 30, 48, pld - 30, P.charcoalDeep));
    for (let s = 0; s < 3; s++) { const st = texBox(170, 6, 32, 'plank'); st.position.set(-plw / 2 + 120, 12 + s * 15, pld / 2 + 70 - s * 30); porch.add(st); const rs = pbox(170, 12 + s * 15, 4, P.charcoalDeep); rs.position.set(-plw / 2 + 120, 0, pld / 2 + 56 - s * 30); porch.add(rs); }
    const bench = texBox(150, 5, 40, 'plank'); bench.position.set(plw / 2 - 110, 92, -pld / 2 + 40); porch.add(bench); for (const dx of [-60, 60]) { const lg = pbox(5, 40, 34, P.charcoal); lg.position.set(plw / 2 - 110 + dx, 54, -pld / 2 + 40); porch.add(lg); }
    mergeStatic(porch); porch.position.set(px, 0, pz); root.add(porch);
    if (o.lived) withKit(() => { for (const [name, x, z, turn, sc] of [['lounge', -plw * .1, 20, 2.7, .9], ['lounge', plw * .12, 40, -2.5, .9], ['side_table', plw * .01, 70, 0, .75], ['planter', plw * .4, pld * .3, 0, .8], ['plant_tall', -plw * .42, -pld * .28, 0, .7]]) { const k = kitPiece(name, sc); if (!k) continue; k.position.set(x, 54, z); k.rotation.y = turn; porch.add(k); } });
  }
  return { root, mods, plinths, porch };
}

// ---- the furniture: each room's pieces [piece, x, z, turn (rad), y above the floor, scale]; cm in the module's frame
const FURNISH = {
  living: [['rug_living', -250, 30], ['sofa', -250, -118], ['coffee_table', -250, 30, Math.PI / 2], ['lounge', -60, 70, -2.3], ['ottoman', -450, 60, .3], ['side_table', -420, -130], ['vase', -420, -130, 0, 55],
    ['plant_tall', -545, -140], ['pillows', -250, -110, 0, 44, .8], ['dining_table', 300, -10], ['dining_chair', 240, -85], ['dining_chair', 300, -85], ['dining_chair', 360, -85],
    ['dining_chair', 240, 65, Math.PI], ['dining_chair', 300, 65, Math.PI], ['dining_chair', 360, 65, Math.PI], ['pendant', 300, -10, 0, 150], ['vase', 300, -10, 0, 75, .7], ['plant_small', 535, 150]],
  kitchen: [['kitchen', 130, -160], ['fridge', 330, -158], ['island', 110, 20], ['bar_stool', 50, 95], ['bar_stool', 110, 95], ['bar_stool', 170, 95], ['bath', 560, -140, -Math.PI / 2], ['plant_small', -20, -165, 0, 90, .6]],
  bedroom: [['rug_bed', -210, 10], ['bed', -210, -85], ['side_table', -340, -160, 0, 0, .8], ['side_table', -80, -160, 0, 0, .8], ['vase', -340, -160, 0, 44, .6], ['wardrobe', 340, -160], ['desk', 80, 150, Math.PI], ['dining_chair', 80, 95],
    ['lounge', -440, 90, 2.2], ['plant_tall', 480, 120, 0, 0, .9], ['shelves', -500, -100], ['books', -500, -100, 0, 100, .6]],
  study: [['rug_bed', -150, 0], ['desk', -250, -150], ['dining_chair', -250, -100, Math.PI], ['shelves', -540, 0, Math.PI / 2], ['books', -540, 0, Math.PI / 2, 100, .6], ['lounge', 200, 60, -2.4], ['ottoman', 300, -40], ['plant_tall', 520, -150], ['bed', 330, -80, 0, 0, .9]],
  bath: [['bath', 0, -60], ['plant_small', 220, 120]],
  bath_s: [['bath', -230, -150], ['plant_small', -260, 120, 0, 0, .8]],
  kitchen_s: [['kitchen', -100, -160], ['fridge', 130, -158], ['island', -190, 10, 0, 0, .8], ['bar_stool', -245, 85], ['bar_stool', -175, 85], ['plant_small', 240, -150, 0, 90, .6]],
  bedroom_s: [['rug_bed', -60, 10], ['bed', -60, -85], ['side_table', -190, -160, 0, 0, .8], ['side_table', 70, -160, 0, 0, .8], ['vase', -190, -160, 0, 44, .6], ['wardrobe', 200, -160], ['plant_tall', 230, 120, 0, 0, .9]],
  porch: [['lounge', -120, 0, 2.6], ['side_table', 0, 30, 0, 0, .8], ['planter', 160, -100], ['plant_tall', -230, -110, 0, 0, .8]],
};
const KIT_COL = { skin_a: '#e0b899', skin_b: '#96694d', skin_c: '#c7946f', hair_a: '#564438', hair_b: '#96683f', hair_c: '#3a332e', vest: '#d99553', band: '#f6efdf', helmet: '#f9f5ea', shirt_a: '#98a0a5', shirt_b: '#c4bdad', work: '#666b72', denim: '#6d7d92', chino: '#c4b294', top_cream: '#efe6d4', top_rust: '#b97250', top_sage: '#9aa68c', foliage_l: '#84975c', foliage_m: '#687d47', foliage_d: '#4b6238', conifer: '#5d7550', conifer_d: '#465d3d', trunk: '#75604a', carpaint: '#bdbbb5', carpaint2: '#8f9499', grass: '#a6a86c', blade: '#7c8e6e', stone: '#d2ccbf', cab: '#f7f5f0', chassis: '#8f8b84', tank: '#dedbd4', tyre: '#6b6761', rim: '#e9e6df', trailer: '#b9b5ad', deck: '#e0ceaf', tint: '#a9b4b5', board: '#f1ece1', beacon: '#d9a658', linen: '#e6dfd2', sand: P.sand, white: P.white, birch: P.birch, oak: '#b99670', walnut: '#8a6a4c', charcoal: P.charcoal, steel: '#a3a29d', concrete: P.concrete, sage: P.sage, foliage: P.foliageDeep, terra: P.terra, rubber: '#33312f', black: '#2f2e2c', cream: '#ebe5d8', mast: '#efece6', jib: '#efece6', cable: '#5d5a56' };
function kitMat(name) {
  const n = String(name || '').replace(/\.\d+$/, '');
  if (n === 'glass') return FH.kitGlass ??= mat('#d4dcdc', { transparent: true, opacity: .3, depthWrite: false });
  if (n === 'lamp') return FH.kitLamp ??= glowMat('#fff0d2', .55);
  return mat(KIT_COL[n] ?? P.clay, { rough: .95 });
}
/** The kit's pieces by name, once its file has landed (cb at once when it has). */
function withKit(cb) {
  if (FH.kit) { cb(FH.kit); return; }
  FH.waiters.push(cb);
  if (FH.asked) return;
  FH.asked = true;
  MODELS.track(new Promise(done => {
    MODELS.load(ASSETS + 'models/kit.glb', m => {
      m.traverse(o => { if (o.isMesh) { o.userData.kitName = String(o.material?.name || '').replace(/\.\d+$/, ''); o.material = kitMat(o.userData.kitName); o.castShadow = true; o.receiveShadow = true; if (o.material.transparent) { o.castShadow = false; o.userData.noAO = true; } } });
      FH.kit = {}; for (const c of [...m.children]) { FH.kit[c.name] = c; c.visible = false; }
      const w = FH.waiters.splice(0); for (const f of w) { try { f(FH.kit); } catch (e) { console.warn('Fieldhouse kit:', e); } }
      done();
    });
  }));
}
/** A piece of the kit as a fresh copy (its meshes shared), in cm. */
function kitPiece(name, scale) {
  const src = FH.kit?.[name]; if (!src) return null;
  const o = src.clone(true); o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(100 * (scale ?? 1)); o.visible = true; return o;
}
function furnish(room) {
  const r = room.userData.room, list = (room.userData.short && FURNISH[r + '_s']) || FURNISH[r] || [];
  for (const [name, x, z, turn, yy, sc] of [...list, ...(room.userData.stair && room.userData.short ? [['stair', 104, 152]] : [])]) { const o = kitPiece(name, sc); if (!o) continue; o.position.set(x, 26 + (yy ?? 0), z); o.rotation.y = turn ?? 0; room.add(o); }
}
/**
 * Planted things from the kit, placed when its file lands: list of [piece, x, z, scale, turn, y]. Each is kept in
 * S.plants (with a phase) so a part may sway them a little on its clock; o.sway false leaves a kind still (shrubs, cars).
 */
function plantAt(g, list, S) {
  withKit(() => { for (const [name, x, z, sc, turn, y] of list) { const o = kitPiece(name, sc ?? 1); if (!o) continue; o.position.set(x, y ?? 0, z); o.rotation.y = turn ?? 0; if (/^(tree|conifer)/.test(name)) { const hold = lod(new THREE.Group(), 1e9, 1300); hold.add(o); g.add(hold); if (S) (S.plants ??= []).push({ o, ph: x * .013 + z * .007 }); } else g.add(o); } });   // (trees stay out of the close-ups: a crown would fill a detail's frame)
}
/** The plants' sway at time t (s): a slow lean of a degree, each at its own phase. */
function sway(S, t) { for (const pl of S.plants ?? []) { pl.o.rotation.z = .011 * Math.sin(t * .9 + pl.ph); pl.o.rotation.x = .008 * Math.sin(t * .7 + pl.ph * 1.7); } }
/** A piece drawn pale (a crane, a machine beside the house): its own tones lifted toward the paper. */
const GHOST = { glass: '#e3e8e7', rubber: '#8d8982', charcoal: '#bdb8ae', steel: '#f1eee7', concrete: '#e9e5dc', terra: P.terra, oak: '#e6d9c2', lamp: '#f6f1e6', white: '#f8f6f1', mast: '#ddd8cd', jib: '#ddd8cd', cable: '#8d8982' };
function ghost(o, cast) { o.traverse(m => { if (m.isMesh) { m.material = mat(GHOST[m.userData.kitName] ?? '#f4f1ea', { rough: 1 }); m.castShadow = !!cast; } }); return o; }

// ---- the ground of a drawing: contour lines over its panel of the sheet (turned 45° so its edges run with the
// sheet's, fading out toward them), pads cut out of them (world-square rectangles [x, z, w, d] in the drawing's own
// cm), gravel on each pad
function groundOf(o) {
  o = o || {}; const g = new THREE.Group(), [W, Hs] = LAYOUT.panel, w = W, d = Hs * 2, c = Math.SQRT1_2;
  // a point of the drawing (x, z) in the turned decal's own (u along the sheet's right, v along its down)
  const uv = (x, z) => [(x - z) * c, (x + z) * c];
  const polys = (o.pads ?? []).map(([x, z, pw, pd]) => { const a = pw / 2 + 20, b = pd / 2 + 20; return [[x - a, z - b], [x + a, z - b], [x + a, z + b], [x - a, z + b]].map(([X, Z]) => uv(X, Z)); });
  const ct = contours(w, d, { hills: o.hills, step: o.step ?? .22, polys, tilt: o.tilt ?? 1.1, ppu: o.ppu });
  ct.rotation.y = Math.PI / 4; g.add(lod(ct, 1e9, 1500));
  for (const [x, z, pw, pd, seed] of o.pads ?? []) { const s = o.lawn ? lawn(pw, pd, seed ?? 5) : stipple(pw, pd, { y: .4, dots: 520, seed: seed ?? 5 }); s.position.x += x; s.position.z += z; g.add(s); }
  return g;
}
/** A lawn: a soft rounded patch of pale green, flecked, lying on the paper (refs/1-neighbourhood, sheet-a's Live). */
function lawn(w, d, seed) {
  const r = rng(seed * 13 + 1);
  // (no slope offset on the print: seen at 30° it would draw the lawn over anything under ~11 cm on it, a bed, a stone)
  const lw = decal(w + 260, d + 260, (c, W, D) => {
    const cx = W / 2, cy = D / 2, n = 28, pts = [];
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, k = .86 + r() * .14; pts.push([cx + Math.cos(a) * W / 2 * k, cy + Math.sin(a) * D / 2 * k]); }
    c.beginPath(); pts.forEach(([x, y], i) => { const [px, py] = pts[(i + n - 1) % n]; i ? c.quadraticCurveTo(px, py, (x + px) / 2, (y + py) / 2) : c.moveTo(x, y); }); c.closePath();
    c.fillStyle = 'rgba(170, 182, 132, .86)'; c.fill(); c.lineWidth = 2.2; c.strokeStyle = 'rgba(104, 122, 78, .5)'; c.stroke();
    c.fillStyle = 'rgba(96, 120, 70, .26)'; for (let i = 0; i < W * D / 900; i++) { const x = r() * W, y = r() * D; c.fillRect(x, y, 2, 2); }
  }, { ppu: .9, y: .3, order: 1, lit: false });
  lw.material.polygonOffset = false; return lw;
}
/** Paper-white ink trees and white figures at [x, z, h, kind, seed] / [x, z, turn, pose]. */
// (modelled trees from the Blender kit since the opening's reference: round and bare kinds a broadleaf, pines a conifer,
// each by its seed; hAt: the ground's height under one, on a slope)
function treesAt(g, list, S, hAt) { plantAt(g, list.map(([x, z, h, kind, seed]) => { const sd = Math.abs(Math.round(seed ?? x + z)), pine = kind === 'pine'; return [pine ? ['conifer_a', 'conifer_b'][sd % 2] : ['tree_a', 'tree_b', 'tree_c'][sd % 3], x, z, h / (pine ? 760 : 700) * (kind === 'bare' ? .85 : 1), sd * 1.7, hAt ? hAt(x, z) : 0]; }), S ?? (g.userData.plantS ??= {})); }
/** People from the Blender kit (2026-12-01, in place of the look's white pins), standing where they are put: a list of
 * [piece, x, z, turn (0 looks along +x), y]; kept out of the close-ups. Returns their holders, in order. */
function peopleAt(g, list, o) {
  return list.map(([name, x, z, turn, y]) => { const h = new THREE.Group(); h.name = 'person'; h.position.set(x, y ?? 0, z); h.rotation.y = turn ?? 0; g.add(o?.near ? h : lod(h, 1e9, o?.min ?? 1400)); withKit(() => { const q = kitPiece(name, 1); if (q) h.add(q); }); return h; });
}
/** An underdamped spring's answer to a step, 0 → 1 with its overshoot (z damping, w rad/s). */
const stepR = (t, z, w) => t <= 0 ? 0 : 1 - Math.exp(-z * t) * (Math.cos(w * t) + z / w * Math.sin(w * t));
/** The angle on the sheet of a way along the ground (dx, dz), turned so words along it read left to right. */
function wayAngle(dx, dz) { const sx = (dx - dz) / SQ2, sy = (dx + dz) / (2 * SQ2); return sx >= 0 ? Math.atan2(-sy, sx) : Math.atan2(sy, -sx); }
/** The angle on the sheet of the drawing's -z (a row of modules, a line of stations): lettering turned to run along it. */
const ALONG_Z = Math.atan2(.35355, .70711);
/** The player eases a move between its keys by a smoothstep: its inverse, so a loop's value runs in true time. */
const unsmooth = (u) => .5 - Math.sin(Math.asin(1 - 2 * Math.max(0, Math.min(1, u))) / 3);
/** A channel's stop index from a knob's value (0 → 1 over n stops), and how far it is between two. */
const stopOf = (v, n) => Math.max(0, Math.min(n - 1, (v ?? 0) * (n - 1)));
// ==== the part's own code follows

// ==== 03 MOVE: the site access simulator (2026-11-29, in place of the route map). How a Fieldhouse reaches four kinds of
// land, drawn as the sheet draws everything (axonometric, ink, paper): an open lot (the highway straight to the pad), a
// wooded lane (an S-curve between pines, a dashed clearance envelope round the load), a steep site (the low-bed stops at
// a paved pullout, the module crosses onto a tracked crawler that walks it up a 12 % grade), a low bridge (a truss over
// the road, a gauge on its abutment, the load passing under with its clearance). Each loops on the clock: the escort and
// the low-bed with the client's wrapped module (one load a module, in set order; a gable roof rides hinged flat).
// In cm; the drawing lies at LAYOUT.move on the sheet.
// Every road runs on past where the truck stops: the escort stays on it ahead of the truck, draws in to the side as they
// stop, steered as a car is (its front axle leads, its rear follows, its wheels turn), never slid across the paper.
// Words are lettered along their road, off its edge (roadWords); figures in the sheet's units.
// Channels: site (0 → 1 over four kinds of site), preset, clad, roof (the client's home), units (0 imperial, 1 metric), clock.
// Anchors: truck, load, escort, crawler, gauge, pad.
const O = LAYOUT.panels.move;
// the truck: where its wheels stand (cm, from showcases/homes/blender/kit.py's TRUCK)
const TD = { steer: { x: 375, z: 102, r: 52 }, drive: { x: [30, -105], z: 92, r: 52 }, trail: { x: [-1220, -1350, -1480], z: 98, r: 40 }, cabPivot: [505, 110], bogie: -1350, deck: 116, load: -975 };
const SITES = ['open', 'wooded', 'steep', 'bridge'];
// each scene's road (sheet cm across and down from the drawing's middle), where the truck stops on it (a fraction), the
// loop's length (s), where the pad lies [across, down, w, d] (sheet cm)
const SCENE = {
  open: { road: [[-3400, -650], [-2300, -480], [-1200, -250], [0, 60], [700, 330], [1500, 540], [2400, 620], [3400, 560], [4300, 420]], stopAt: [1250, 490], loop: 15, pad: [980, -320, 1500, 700] },
  wooded: { road: [[-3400, -300], [-2500, -700], [-1600, -350], [-900, 300], [-100, 470], [700, 430], [1500, 520], [2300, 660], [3100, 640], [4100, 480]], stopAt: [1350, 500], loop: 15, pad: [1850, -250, 1200, 600] },
  steep: { road: [[-3400, 1560], [-2300, 1420], [-1300, 1280], [-450, 1200], [500, 1160], [1500, 1200], [2400, 1300], [3600, 1420]], stopAt: [-450, 1200], loop: 24, pad: [1150, -720, 1300, 600], climb: [[-330, 1090], [110, 680], [520, 260], [860, -180], [1020, -520]] },
  bridge: { road: [[-3300, 800], [-2000, 550], [-700, 300], [600, 50], [1900, -200], [3200, -450], [4300, -660]], stopAt: [1500, -120], loop: 15, pad: null },
};
const RISE = 380;   // the steep site's pad above the pullout (a 12 % grade over the climb)

function build(p) {
  const root = new THREE.Group(), g = new THREE.Group(), A = {}, S = { scenes: {}, key: '', at: -1, t0: 0 };
  root.userData.anchors = A; root.userData.state = S; g.position.set(O[0], 0, O[1]); root.add(g); S.g = g; stageOf(g, O[0], O[1]);
  const W = (sx, sy) => onSheet(sx, sy);
  for (const id of SITES) {
    const sc = SCENE[id], G = new THREE.Group(); G.visible = false; g.add(G);
    const pts = sc.road.map(([a, b]) => { const [x, z] = W(a, b); return new THREE.Vector3(x, 0, z); });
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', .5), len = curve.getLength();
    const st = S.scenes[id] = { G, curve, len, stopS: len * .5, words: [] };
    // (what drives keeps to its own lane: the right-hand one on the two-lane roads)
    const laneOf = id === 'wooded' ? 0 : 190, wayPts = []; for (let i = 0; i <= 90; i++) { const q = curve.getPointAt(i / 90), d = curve.getTangentAt(i / 90); wayPts.push(new THREE.Vector3(q.x - d.z * laneOf, 0, q.z + d.x * laneOf)); }
    st.way = new THREE.CatmullRomCurve3(wayPts, false, 'centripetal', .5); st.len = st.way.getLength(); st.lane = laneOf;
    // (a stop given as a point of the sheet: the road's nearest point to it)
    if (sc.stopAt) { const [ax, az] = W(...sc.stopAt); let best = 0, bd = 1e12; for (let i = 0; i <= 600; i++) { const q = st.way.getPointAt(i / 600), d = Math.hypot(q.x - ax, q.z - az); if (d < bd) { bd = d; best = i / 600; } } st.stopS = best * st.len - 120; }
    // the ground: contours and the pad cut out of them (the steep site draws its own hill)
    const padW = sc.pad ? (() => { const [cx, cz] = W(sc.pad[0], sc.pad[1]); return [cx, cz]; })() : null;
    G.add(groundOf({ pads: padW ? [[padW[0], padW[1], sc.pad[2] * 1.1, sc.pad[3] * 1.6, 5]] : [], hills: [[-2600, -2400, 2200, 4], [2600, 2600, 2400, 4], [2800, -2600, 1600, 3]], step: .22 }));
    // the road: a pale band with its edge lines (a lane's width: 7 m, the wooded lane 4.6 m)
    const half = id === 'wooded' ? 260 : id === 'bridge' || id === 'open' ? 420 : 380;
    // (close, the roads run off the picture; on the whole sheet they end at their panel's edge)
    const endAt = (() => { for (let i = 300; i > 0; i--) { const q = curve.getPointAt(i / 300); if ((q.x - q.z) * Math.SQRT1_2 < 3250) return i / 300; } return 1; })(), road2 = () => { G.add(lod(roadOf(curve, half, 0), 6500)); G.add(lod(roadOf(curve, half, 0, null, endAt), 1e9, 6500)); };
    if (id !== 'steep') road2();
    st.half = half;
    if (padW) { const pad = sitePad(id === 'open' ? 3 : 2); pad.position.set(padW[0], id === 'steep' ? RISE : 0, padW[1]); G.add(pad); st.pad = [padW[0], id === 'steep' ? RISE : 0, padW[1]]; }
    if (id === 'open') {
      treesAt(G, [[-1485, 2334, 600, 'round', 3], [2600, -1600, 560, 'round', 6], [-200, -2700, 640, 'bare', 2], [3100, 1600, 520, 'round', 9]]);
      peopleAt(G, [['worker_d', st.pad[0] - 240, st.pad[2] + 660, -.9], ['worker_a', st.pad[0] + 640, st.pad[2] + 200, 2.2]]);
      roadWords(st, 'HIGHWAY → PAD · NO TRANSFER', 'HIGHWAY → PAD · NO TRANSFER', curve, W(-1250, 0), half);
    }
    if (id === 'wooded') {
      // pines along both sides of the lane, their canopies meeting over it at 14 ft; the clearance envelope rides on the load
      const r = rng(17), list = [];
      // (the camera's side of the lane, +x +z, keeps a wider corridor, so no pine stands in front of the rig; none over the caption)
      for (let u = .02; u < .99; u += .045) { const q = curve.getPointAt(u), d = curve.getTangentAt(u), n = [-d.z, d.x]; for (const side of [-1, 1]) { if (r() < .2) continue; const front = (n[0] + n[1]) * side > 0, off = half + (front ? 900 : 260) + r() * 520; list.push([q.x + n[0] * off * side, q.z + n[1] * off * side, 600 + r() * 260, 'pine', Math.round(r() * 99)]); if (r() < .35) { const o2 = off + 520 + r() * 700; list.push([q.x + n[0] * o2 * side, q.z + n[1] * o2 * side, 560 + r() * 300, 'pine', Math.round(r() * 99)]); } } }
      const [pdx, pdz] = W(sc.pad[0], sc.pad[1]);
      const sheetOf = (x, z) => [(x - z) * Math.SQRT1_2, (x + z) * Math.SQRT1_2 / 2];
      // (nor on the words along the lane, under the next stage's mark, or where the road runs out past the pad)
      // (none where it would stand in front of the rig: nearer the camera than the lane, within a tree's height of it)
      const way = []; for (let i = 0; i <= 120; i++) { const q = curve.getPointAt(i / 120); way.push(sheetOf(q.x, q.z)); }
      // (and a belt of them placed by hand: in front of the lane far enough down, and beyond the pad)
      for (const [a, b, h] of [[-1750, 1290, 720], [-950, 1380, 800], [-380, 1480, 690], [260, 1570, 780], [820, 1490, 720], [1180, 1620, 640], [2980, -260, 760], [3260, 20, 680], [3120, -620, 820], [700, -1230, 740], [1150, -1330, 800], [1560, -1240, 700], [-420, -1150, 780], [160, -1180, 720]]) list.push([...onSheet(a, b), h, 'pine', Math.round(a + b)]);
      const hides = (sx, sy) => way.some(([a, b]) => Math.abs(a - sx) < 330 && sy > b - 60 && sy - b < 900);
      treesAt(G, list.filter(([x, z]) => { const [sx, sy] = sheetOf(x, z); return !hides(sx, sy) && !(sx > 850 && sx < 2900 && sy > -450) && !(sx > -300 && sx < 1900 && sy > 560) && sx < 2500 && (Math.abs(x - pdx) > 1100 || Math.abs(z - pdz) > 950) && !(sx < -1100 && sy < 100) && sy > -1700; }));
      st.env = dotted([[0, 0, 0], [0, 1, 0]], { col: P.terra, w: 1.6, dash: 22, gap: 16, opacity: 1 }); G.add(st.env);
      roadWords(st, 'TIGHT LANE · 14′-0″ CANOPY · NO TREES CLEARED', 'TIGHT LANE · 4.27 M CANOPY · NO TREES CLEARED', curve, W(560, 440), half + 70);
    }
    if (id === 'steep') {
      // the hill as a drafting model: a slope from the highway's pullout up to the pad, contour lines every 2 ft, the road
      // up it a band at a 12 % grade, the highway along its foot
      const cp = sc.climb.map(([a, b]) => { const [x, z] = W(a, b); return new THREE.Vector3(x, 0, z); });
      const climb = st.climb = new THREE.CatmullRomCurve3(cp, false, 'centripetal', .5); st.climbLen = climb.getLength();
      const a0 = climb.getPointAt(0), a1 = climb.getPointAt(1), dir = new THREE.Vector2(a1.x - a0.x, a1.z - a0.z), dl = dir.length(); dir.normalize();
      // the land rises from the highway to a plateau under the pad: a mound (its edge fading into the paper), a 12 % grade
      // up the climb, its contour rings a little uneven, as land is
      const [pcx, pcz] = W(sc.pad[0], sc.pad[1]), R0 = 1050, R1 = 4100;
      // (level along the highway: the hill begins past its edge)
      const flat = []; for (let i = 0; i <= 80; i++) flat.push(curve.getPointAt(i / 80));
      st.hAt = (x, z) => { const dx = x - pcx, dz = z - pcz, a = Math.atan2(dz, dx), d = Math.hypot(dx, dz) + 160 * Math.sin(a * 3 + .8) + 90 * Math.sin(a * 5 - .4); const k = Math.max(0, Math.min(1, (d - R0) / (R1 - R0))); let near = 1e9; for (const q of flat) near = Math.min(near, Math.hypot(x - q.x, z - q.z)); const f = Math.max(0, Math.min(1, (near - 520) / 900)); return RISE * (1 - k * k * (3 - 2 * k)) * f * f * (3 - 2 * f); };
      G.add(hillOf(st.hAt, [pcx, pcz], R1 + 500));
      road2();
      // (from the highway's edge to the pad's: it neither hovers over the one nor runs under the other)
      G.add(roadOf(climb, 300, 0, st.hAt, .86));
      // (the two up the hill stand clear of the route bar over the sheet's top left)
      for (const [sx, sy, h, sd] of [[-2900, 450, 640, 4], [-2300, 650, 720, 8], [-700, -820, 600, 11], [2250, 260, 600, 3], [-2600, 150, 560, 6], [-240, -715, 660, 9]]) treesAt(G, [[...W(sx, sy), h, 'pine', sd]], null, st.hAt);
      { const q = climb.getPointAt(.42); roadWords(st, '12% GRADE · TRACKED TRANSPORTER', '12% GRADE · TRACKED TRANSPORTER', climb, [q.x, q.z], 300, st.hAt); }
      roadWords(st, 'PAVED PULLOUT · TRANSFER', 'PAVED PULLOUT · TRANSFER', curve, W(-2640, 1470), 380);
    }
    if (id === 'bridge') {
      // a steel truss over the road on two abutments, a clearance gauge on the near one, the posted height on the girder
      roadWords(st, 'POSTED CLEARANCE 13′-6″', 'POSTED CLEARANCE 4.11 M', curve, W(1650, -160), half);
      const u = .52, q = curve.getPointAt(u), d = curve.getTangentAt(u), n = new THREE.Vector3(-d.z, 0, d.x), yaw = Math.atan2(-n.z, n.x);
      // (its gauge on the abutment nearer the camera: the one whose end lies further toward +x +z)
      const near = (Math.cos(yaw) - Math.sin(yaw)) >= 0 ? 1 : -1;
      const br = trussOf(1900, 560, near); br.position.set(q.x, 0, q.z); br.rotation.y = yaw; G.add(br);
      st.bridge = { at: [q.x, q.z], n: [n.x, n.z], d: [d.x, d.z], u, near };
      treesAt(G, [[...W(-2900, -400), 600, 'round', 2], [...W(2500, 1200), 560, 'round', 5], [...W(-500, -1500), 640, 'bare', 6]].map(x => x));
      st.okWord = null; st.gaugeLine = solidLines([[0, 0, 0], [0, 1, 0]], { col: P.terra, w: 1.4, opacity: 1 }); st.gaugeLine.renderOrder = 30; st.gaugeLine.material.depthTest = false; G.add(st.gaugeLine);
    }
    // the escort, the truck, the load (laid when the kit lands and when the home changes)
  }
  withKit(() => {
    for (const id of SITES) {
      const st = S.scenes[id];
      st.rig = truckRig(); if (st.rig) st.G.add(st.rig.root);
      st.escort = kitPiece('escort') ? new THREE.Group() : null; if (st.escort) { st.escort.add(kitPiece('escort')); st.wheels = [[175, 86], [175, -86], [-175, 86], [-175, -86]].map(([x, z]) => { const hold = new THREE.Group(), spin = kitPiece('wheel_escort'); hold.position.set(x, 38, z); if (spin) hold.add(spin); st.escort.add(hold); return { hold, spin, front: x > 0 }; }); st.escort.traverse(m => { if (m.isMesh && m.userData.kitName === 'beacon') (st.beacons ??= []).push(m); }); st.G.add(st.escort); const b = decalFront(190, 42, (c, w, h) => { c.fillStyle = '#2f2b27'; c.font = `700 22px ${FONT}`; c.textAlign = 'center'; c.fillText('OVERSIZE LOAD', w / 2, 29); }, { ppu: 2, lit: false }); b.rotation.y = -Math.PI / 2; b.position.set(-33.5, 199, 0); st.escort.add(b); }
      if (id === 'steep') { st.crawler = kitPiece('crawler'); if (st.crawler) { st.crawlerHold = new THREE.Group(); st.crawlerTilt = new THREE.Group(); st.crawlerHold.add(st.crawlerTilt); st.crawlerTilt.add(st.crawler); st.G.add(st.crawlerHold); } }
    }
    S.key = '';
  });
  return root;
}

// ---- a road: a pale band along a curve with its two edge lines (h: its height along the way, else flat)
function roadOf(curve, half, y, h, to = 1) {
  const n = 160, pos = [], idx = [], edge = [[], []];
  for (let i = 0; i <= n; i++) {
    const q = curve.getPointAt(i / n * to), d = curve.getTangentAt(i / n * to), nx = -d.z, nz = d.x;
    for (const s of [-1, 1]) { const x = q.x + nx * half * s, z = q.z + nz * half * s, yy = (h ? h(x, z) + 4 + 26 * Math.min(1, i / n * 5) : 0) + y + 5; pos.push(x, yy, z); edge[s < 0 ? 0 : 1].push([x, yy + .5, z]); }
    if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, FH.roadMat ??= new THREE.MeshStandardMaterial({ color: '#e3ded3', roughness: 1, side: THREE.DoubleSide })); m.receiveShadow = true; m.userData.noInk = true; m.userData.flat = true; m.userData.aoKeep = true;
  const G = new THREE.Group(); G.add(m);
  for (const e of edge) G.add(solidLines(segs(e), { col: P.line, w: 1, opacity: .7 }));
  // the centre line, dashed
  const c = []; for (let i = 0; i < n; i++) { const a = curve.getPointAt(i / n * to), b = curve.getPointAt((i + 1) / n * to); const up = h ? 4 + 26 * Math.min(1, i / n * 5) : 0; c.push([a.x, (h ? h(a.x, a.z) + up : 0) + y + 6, a.z], [b.x, (h ? h(b.x, b.z) + up : 0) + y + 6, b.z]); }
  G.add(dotted(c, { col: P.line, w: .9, dash: 40, gap: 40, opacity: .45 }));
  return G;
}

/**
 * Words along a road, off its edge on the camera's side: at the road's nearest point to p, turned along it there. Both
 * systems' words, the one in use shown. h: the road's height along the way (a hill); side -1: the far side.
 */
function roadWords(st, imperial, metric, curve, p, half, h, side = 1) {
  let best = 0, bd = 1e12; for (let i = 0; i <= 400; i++) { const q = curve.getPointAt(i / 400), d = Math.hypot(q.x - p[0], q.z - p[1]); if (d < bd) { bd = d; best = i / 400; } }
  const q = curve.getPointAt(best), d = curve.getTangentAt(best), sg = (d.x - d.z) >= 0 ? 1 : -1, n = [-d.z * sg * side, d.x * sg * side], off = half + 250, x = q.x + n[0] * off, z = q.z + n[1] * off;
  const make = (text) => { const l = lettering([{ text, px: 12, weight: 700, col: P.terra, track: .18 }], { scale: 4.4, align: 'center', base: 'middle', turn: wayAngle(d.x, d.z) }); l.position.set(x, (h ? h(x, z) + 30 : 0) + 4, z); const hold = lod(new THREE.Group(), 7000), tog = new THREE.Group(); tog.add(l); hold.add(tog); st.G.add(hold); return tog; };
  const imp = make(imperial), met = imperial === metric ? imp : make(metric);
  if (met !== imp) { met.visible = false; st.words.push({ imp, met }); }
}

// ---- the pad at the road's end: gravel cut into the ground, rows of helical piers with their steel saddles, crane mats
function sitePad(rows) {
  const G = new THREE.Group(), r = rng(9);
  const gravel = texBox(1500, 6, 1100, 'concrete'); gravel.material = FH.gravelMat ??= mat(P.gravel); G.add(gravel);
  const pier = FH.pierMat ??= mat('#8f8b84'), sad = FH.saddleMat ??= mat('#5d5a56');
  for (let i = 0; i < rows; i++) for (let k = 0; k < 5; k++) { const x = -560 + k * 280, z = -300 + i * 300; const pc = rod([x, 0, z], [x, 60, z], 7, pier); G.add(pc); const s = pbox(40, 8, 40, sad); s.position.set(x, 60, z); G.add(s); }
  for (let i = 0; i < 3; i++) { const m = pbox(240, 10, 120, FH.matMat ??= mat('#b8a58a')); m.position.set(-900 + r() * 20, 0, 420 - i * 130); G.add(m); }
  return G;
}

// ---- the steep site's hill: a mound about c (its reach r) raised by h, paper-coloured and lit so its slope shows, its
// edge fading into the paper where it meets it; contour lines every foot
function hillOf(h, c, r) {
  const G = new THREE.Group(); G.name = 'hill';
  const N = 84, pos = [], col = [], idx = [], H = [], step = 2 * r / N;
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = c[0] - r + i * step, z = c[1] - r + j * step, y = h(x, z); pos.push(x, y + 1.5, z); H.push(y); col.push(1, 1, 1, Math.min(1, y / 45)); }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, q = [a, a + 1, a + N + 1, a + N + 2]; if (q.every(k => H[k] < .5)) continue; idx.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); geo.setIndex(idx); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, FH.hillMat2 ??= new THREE.MeshStandardMaterial({ color: '#f6f2e9', roughness: 1, vertexColors: true, transparent: true })); m.receiveShadow = true; m.castShadow = true; m.userData.noInk = true; m.userData.aoKeep = true; m.renderOrder = -1; G.add(m);
  // the contours: marching squares on the grid at each foot of rise
  const seg = [], P3 = (i, j) => { const k = (j * (N + 1) + i) * 3; return [pos[k], pos[k + 2]]; };
  for (let lv = 30.5; lv < RISE - 2; lv += 30.5) {
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const cc = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], hs = cc.map(([a, b]) => H[b * (N + 1) + a]), cut = [];
      for (let e = 0; e < 4; e++) { const h0 = hs[e], h1 = hs[(e + 1) % 4]; if ((h0 < lv) !== (h1 < lv)) { const t = (lv - h0) / (h1 - h0), p0 = P3(...cc[e]), p1 = P3(...cc[(e + 1) % 4]); cut.push([p0[0] + (p1[0] - p0[0]) * t, lv + 3, p0[1] + (p1[1] - p0[1]) * t]); } }
      if (cut.length >= 2) seg.push(cut[0], cut[1]);
    }
  }
  G.add(solidLines(seg, { col: '#8f897e', w: .9, opacity: .6 }));
  return G;
}

// ---- a steel Warren truss over the road (its span across x, centred), on two concrete abutments; a gauge on the near one
function trussOf(span, clear, near) {
  const G = new THREE.Group(), steel = FH.trussMat ??= mat('#c9c4ba'), conc = FH.abutMat ??= mat(P.concrete), h = 320, d = 560;
  for (const sx of [-1, 1]) { const ab = texBox(220, clear, d + 120, 'concrete'); ab.position.set(sx * (span / 2 + 110), 0, 0); G.add(ab); }
  const bars = (a, b, r) => G.add(rod(a, b, r, steel));
  for (const z of [-d / 2, d / 2]) {
    bars([-span / 2, clear, z], [span / 2, clear, z], 9); bars([-span / 2 + 160, clear + h, z], [span / 2 - 160, clear + h, z], 9);
    const n = 8; for (let i = 0; i <= n; i++) { const x = -span / 2 + 160 + i * (span - 320) / n, x0 = -span / 2 + i * span / (n + 1) * 0; void x0; }
    for (let i = 0; i < 9; i++) { const x0 = -span / 2 + i * span / 9, x1 = -span / 2 + (i + 1) * span / 9, top = (x) => Math.max(-span / 2 + 160, Math.min(span / 2 - 160, x)); bars([x0, clear, z], [top((x0 + x1) / 2), clear + h, z], 6); bars([top((x0 + x1) / 2), clear + h, z], [x1, clear, z], 6); }
  }
  for (let i = 0; i <= 9; i++) { const x = -span / 2 + i * span / 9; bars([x, clear, -d / 2], [x, clear, d / 2], 5); }
  const deck = pbox(span, 14, d, FH.trussDeck ??= mat('#d8d3c9')); deck.position.y = clear + 10; G.add(deck);
  void conc;
  const out = mergeStatic(G);
  // the clearance gauge on the far abutment's face to the road (the face the camera sees under the girder): a scale every
  // foot; the posted height lettered on the paper beside the near abutment, clear of the truss's lines
  const seg = [];
  for (const sx of [-1, 1]) { const gx = sx * (span / 2 + 3), gz = 0; seg.push([gx, 0, gz], [gx, clear, gz]); for (let f = 1; f * 30.48 < clear; f++) { const y = f * 30.48, w = f % 5 ? 16 : 34; seg.push([gx, y, gz], [gx - sx * w, y, gz]); } }
  const gl = solidLines(seg, { col: P.terra, w: 1.6, opacity: 1 }); out.add(gl);
  return out;
}

// ---- the truck: tractor and trailer coupled at the kingpin, every wheel its own, the sprung bodies apart from the axles
function truckRig() {
  if (!FH.kit?.truck_chassis) return null;
  const root = new THREE.Group(); root.name = 'truck';
  const tractor = new THREE.Group(), body = new THREE.Group(), cab = new THREE.Group(), trailer = new THREE.Group(), tbody = new THREE.Group(), wheels = [], beacons = [];
  const piece = (name) => { const o = kitPiece(name); o.traverse(m => { if (m.isMesh && m.userData.kitName === 'beacon') beacons.push(m); }); return o; };
  const wheel = (parent, name, x, track, r, steer) => { for (const sz of [1, -1]) { const hold = new THREE.Group(), spin = piece(name); hold.position.set(x, r, sz * track); hold.rotation.y = sz > 0 ? 0 : Math.PI; hold.add(spin); parent.add(hold); wheels.push({ hold, spin, r, sz, steer: !!steer }); } };
  body.add(piece('truck_chassis'));
  const cp = new THREE.Group(); cp.position.set(TD.cabPivot[0], TD.cabPivot[1], 0); cab.position.set(-TD.cabPivot[0], -TD.cabPivot[1], 0); cab.add(piece('truck_cab')); cp.add(cab); body.add(cp);
  tractor.add(body); wheel(tractor, 'wheel_steer', TD.steer.x, TD.steer.z, TD.steer.r, true); for (const x of TD.drive.x) wheel(tractor, 'wheel_drive', x, TD.drive.z, TD.drive.r);
  const bp = new THREE.Group(); bp.position.set(TD.bogie, 0, 0); tbody.position.set(-TD.bogie, 0, 0); tbody.add(piece('truck_trailer'));
  bp.add(tbody); trailer.add(bp); for (const x of TD.trail.x) wheel(trailer, 'wheel_trailer', x, TD.trail.z, TD.trail.r);
  root.add(tractor, trailer);
  return { root, tractor, body, cp, trailer, bp, wheels, beacons };
}
/** The rig with its kingpin at s along a curve, going v cm/s: the tractor's nose on the way ahead, the trailer behind on its bogie's point. */
function rigAt(R, curve, len, s, v, t) {
  const at = (d) => curve.getPointAt(Math.max(0, Math.min(1, (s + d) / len))), k = at(0), ahead = at(TD.steer.x), tail = at(TD.bogie);
  const head = Math.atan2(-(ahead.z - k.z), ahead.x - k.x), tHead = Math.atan2(-(k.z - tail.z), k.x - tail.x);
  R.tractor.position.set(k.x, 0, k.z); R.tractor.rotation.y = head; R.trailer.position.set(k.x, 0, k.z); R.trailer.rotation.y = tHead;
  const far = at(TD.steer.x * 2), steer = Math.atan2(-(far.z - ahead.z), far.x - ahead.x) - head;
  for (const w of R.wheels) { w.spin.rotation.z = -w.sz * s / w.r; if (w.steer) w.hold.rotation.y = (w.sz > 0 ? 0 : Math.PI) + Math.max(-.6, Math.min(.6, steer)); }
  R.cp.position.y = TD.cabPivot[1] + (v < 1 ? .1 * Math.sin(t * 58) : 0);
  for (const b of R.beacons) b.material = v > 5 && Math.sin(t * 9) > 0 ? (FH.beaconOn ??= glowMat('#f2a23a', 1.6)) : (FH.beaconOff ??= mat('#d9a658'));
  const c = Math.cos(tHead), sn = Math.sin(tHead);
  return { deck: [k.x + TD.load * c, TD.deck, k.z - TD.load * sn], yaw: tHead, cab: [k.x + 350 * Math.cos(head), 470, k.z - 350 * Math.sin(head)] };
}
/** A module as it travels: wrapped in film, strapped, its maker's name on its side; a gable roof hinged flat on top. */
function loadOf(m, gable) {
  const G = new THREE.Group(), [L, , W] = m.size;
  const body = moduleOf({ id: 'load', size: [L, H0, W], clad: m.clad, front: 'solid', back: 'solid', left: 'solid', right: 'solid', roof: 'flat' }, { bare: true }); G.add(body);
  let top = H0 + 20;
  if (gable) {
    // the gable's two cassettes folded flat on their ridge hinge, one on the other, wrapped with the module
    for (let i = 0; i < 2; i++) { const c = pbox(L + 20, 16, W * .55, FH.gableFold ??= mat(P.charcoalDeep)); c.position.set(0, H0 + 20 + i * 18, (i ? 1 : -1) * W * .2); G.add(c); }
    const hinge = rod([-L / 2 - 10, H0 + 46, 0], [L / 2 + 10, H0 + 46, 0], 4, FH.rimMat ??= mat(P.charcoal)); G.add(hinge); top = H0 + 56;
  }
  const film = texBox(L + 24, top + 14, W + 24, 'film'); film.position.y = -6; film.material = FH.filmLoad ??= new THREE.MeshStandardMaterial({ color: '#ffffff', map: tex('film'), roughness: .5, transparent: true, opacity: .62, depthWrite: true }); film.castShadow = false; film.userData.noInk = true; G.add(film);
  const mark = decalFront(380, 54, (c) => { c.fillStyle = 'rgba(47,43,39,.85)'; c.font = `600 33px ${FONT}`; let x = 8; for (const ch of 'FIELDHOUSE') { c.fillText(ch, x, 40); x += c.measureText(ch).width + 9; } }, { ppu: 2.6, lit: false }); mark.scale.setScalar(Math.min(1, L / 1150)); mark.position.set(-L * .18, 165, W / 2 + 14); mark.renderOrder = 6; G.add(mark);
  const st = new THREE.Group(); for (const f of [-.36, 0, .36]) { const b = pbox(6, top + 20, W + 30, FH.strap ??= mat(P.terra)); b.position.set(L * f, -4, 0); st.add(b); } mergeStatic(st); G.add(st);
  G.userData.top = top + 8; G.userData.size = [L, top, W];
  return G;
}

/** The loads again for a home: each scene's, its module by turn (set from the clock). */
function lay(S, ch) {
  const pi = Math.round(stopOf(ch.preset, 4)), ci = Math.round(stopOf(ch.clad, 4)), ri = Math.round(stopOf(ch.roof, 2)), key = `${pi}|${ci}|${ri}|${S.scenes.open.rig ? 1 : 0}`;
  if (key === S.key) return;
  S.key = key;
  const spec = homeSpec(pi, ci, ri); S.mods = spec.modules; S.gable = ri > 0;
  for (const id of SITES) {
    const st = S.scenes[id];
    for (const l of st.loads ?? []) l.parent?.remove(l);
    st.loads = S.mods.map(m => { const l = loadOf(m, S.gable); l.visible = false; st.G.add(l); return l; });
  }
}

function update(root, p, ch) {
  const S = root.userData.state, A = root.userData.anchors; if (!S) return;
  lay(S, ch);
  const g = S.g, W = (x, y, z) => [g.position.x + x, y, g.position.z + z];
 const metric = (ch.units ?? 0) > .5;
  if (S.metric !== metric) { S.metric = metric; for (const id of SITES) for (const w of S.scenes[id].words) { w.imp.visible = !metric; w.met.visible = metric; } }
  const at = Math.round(stopOf(ch.site ?? 0, 4)), t = unsmooth(ch.clock ?? 0) * 600;
  if (at !== S.at) { S.at = at; S.t0 = t; for (const [i, id] of SITES.entries()) S.scenes[id].G.visible = i === at; }
  const id = SITES[at], sc = SCENE[id], st = S.scenes[id], R = st.rig;
  // the loop: drive in (eased to its stop), stand, [the steep site: cross onto the crawler and climb], then begin again
  const span = sc.loop, lt = ((t - S.t0) % span + span) % span, n = Math.max(1, S.mods?.length ?? 1), load = Math.floor((t - S.t0) / span) % n;
  st.loads?.forEach((l, i) => { l.visible = i === load; });
  const L = st.loads?.[load], drive = id === 'steep' ? 9 : 10, ease = (k) => k < 1 ? 1 - Math.pow(1 - k, 2.2) : 1;
  let sTr = st.stopS * ease(Math.min(1, lt / drive)), vTr = lt < drive ? 400 : 0;
  // (the steep site's emptied truck pulls away once the module is across, gathering speed, and fades as it goes)
  const away = id === 'steep' ? Math.max(0, lt - 13.3) : 0, goneK = id === 'steep' ? Math.max(0, Math.min(1, (lt - 14.2) / 1.6)) : 0;
  if (away > 0) { sTr = Math.min(st.len - 20, st.stopS + 260 * away * away); vTr = 520 * away; }
  // the escort: ahead of the truck on the same road (22 m, closing to 15 m as they stop), drawing in to the right-hand side over
  // its last 14 m; as a car steers: its rear axle follows, its front one leads, its wheels turned along the way ahead
  if (st.escort) {
    const E = (d) => Math.max(0, Math.min(st.len - 2, d)), end = st.stopS + 1500;
    const lane = (d) => { const u = Math.max(0, Math.min(1, (d - (end - 1400)) / 1300)); return (st.lane ? 110 : 120) * u * u * (3 - 2 * u); };
    const path = (d) => { const u = E(d) / st.len, q = st.way.getPointAt(u), t2 = st.way.getTangentAt(u), o = lane(d); return [q.x - t2.z * o, q.z + t2.x * o]; };
    const s0 = Math.max(0, sTr + 2200 - 700 * Math.min(1, sTr / Math.max(1, st.stopS))) + (away > 0 ? 0 : 0), ax = path(s0 - 175), bx = path(s0 + 175), cx2 = path(s0 + 240), head = Math.atan2(-(bx[1] - ax[1]), bx[0] - ax[0]);
    let st2 = Math.atan2(-(cx2[1] - bx[1]), cx2[0] - bx[0]) - head; while (st2 > Math.PI) st2 -= 2 * Math.PI; while (st2 < -Math.PI) st2 += 2 * Math.PI;
    st.escort.position.set((ax[0] + bx[0]) / 2, 0, (ax[1] + bx[1]) / 2); st.escort.rotation.y = head;
    for (const w of st.wheels ?? []) { if (w.spin) w.spin.rotation.z = -s0 / 38; w.hold.rotation.y = w.front ? Math.max(-.5, Math.min(.5, st2)) : 0; }
    for (const b of st.beacons ?? []) b.material = Math.sin(t * 9) > 0 ? (FH.beaconOn ??= glowMat('#f2a23a', 1.6)) : (FH.beaconOff ??= mat('#d9a658'));
    A.escort = W((ax[0] + bx[0]) / 2, 300, (ax[1] + bx[1]) / 2);
  }
  let pose = null;
  if (R) { pose = rigAt(R, st.way, st.len, sTr, vTr, t); A.truck = W(...pose.cab); }
  // the load on the deck, on the crawler, or carried across between them
  if (L && pose) {
    let lp = [...pose.deck], yaw = pose.yaw;
    if (id === 'steep' && st.crawler) {
      // the crawler waits beside the pullout; at 11 s the module slides across onto it (2 s), at 14 s it climbs
      // (it waits beside where the truck's deck stops: worked out from the stop, not from the truck on its way in)
      const side = 600, kp = st.way.getPointAt(st.stopS / st.len), tl = st.way.getPointAt(Math.max(0, (st.stopS + TD.bogie) / st.len)), sh = Math.atan2(-(kp.z - tl.z), kp.x - tl.x);
      // (on the camera's side of the trailer, so it is seen waiting; the module comes across toward the camera onto it)
      const dk = [kp.x + TD.load * Math.cos(sh), kp.z - TD.load * Math.sin(sh)], bn = [Math.sin(sh), Math.cos(sh)];
      const c0 = [dk[0] + bn[0] * side, 0, dk[1] + bn[1] * side], cyaw = sh;
      const cl = st.climb, k = Math.max(0, Math.min(1, (lt - 17.3) / 5.7)), kk = k * k * (3 - 2 * k);
      let cx = c0[0], cz = c0[2], cy = 0, chead = cyaw, pitch = 0;
      const q0 = cl.getPointAt(0);
      if (lt >= 15.8 && lt < 17.3) {
        // the truck gone, straight across the road where the trailer stood to the climb's foot, turning as it goes
        const f = (lt - 15.8) / 1.5, e = f * f * (3 - 2 * f);
        cx = c0[0] + (q0.x - c0[0]) * e; cz = c0[2] + (q0.z - c0[2]) * e; cy = st.hAt(cx, cz);
        const h1 = Math.atan2(-(q0.z - c0[2]), q0.x - c0[0]), d0 = cl.getTangentAt(0), h2 = Math.atan2(-d0.z, d0.x);
        let da = h1 - cyaw, db = h2 - h1; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; while (db > Math.PI) db -= 2 * Math.PI; while (db < -Math.PI) db += 2 * Math.PI;
        chead = e < .3 ? cyaw + da * (e / .3) : h1 + db * Math.max(0, (e - .7) / .3);
      } else if (lt >= 17.3) {
        // then up it, pitched with the grade
        const s = kk * st.climbLen, q = cl.getPointAt(Math.min(1, s / st.climbLen)), d = cl.getTangentAt(Math.min(1, s / st.climbLen));
        cx = q.x; cz = q.z; cy = st.hAt(q.x, q.z); chead = Math.atan2(-d.z, d.x);
        const q2 = cl.getPointAt(Math.min(1, s / st.climbLen + .02)); pitch = Math.atan2(st.hAt(q2.x, q2.z) - cy, Math.hypot(q2.x - q.x, q2.z - q.z) || 1);
      }
      st.crawlerHold.position.set(cx, cy, cz); st.crawlerHold.rotation.y = chead; st.crawlerTilt.rotation.z = pitch;
      const onC = [cx, cy + 147, cz];
      if (lt < 11) { /* on the truck */ }
      else if (lt < 13) { const f = (lt - 11) / 2, e = f * f * (3 - 2 * f); lp = [pose.deck[0] + (onC[0] - pose.deck[0]) * e, pose.deck[1] + (onC[1] - pose.deck[1]) * e + Math.sin(Math.PI * e) * 30, pose.deck[2] + (onC[2] - pose.deck[2]) * e]; }
      else { lp = onC; yaw = chead; }
      L.rotation.order = 'YXZ'; L.rotation.set(0, yaw, 0); L.position.set(...lp);
      L.rotation.order = 'YXZ'; if (lt >= 13) { L.rotation.set(0, chead, pitch); }
      A.crawler = W(cx, cy + 520, cz);
    } else { L.position.set(...lp); L.rotation.set(0, yaw, 0); }
    A.load = W(L.position.x, L.position.y + L.userData.top + 60, L.position.z);
    // the wooded lane: the clearance envelope (14 ft wide, 14 ft over the road) round the load, as it rides
    if (st.env) {
      // (two boxes, the trailer's and the tractor's, each on its own heading: the whole rig inside 14 ft by 14 ft)
      const hw = 213, y1 = 427, seg = [], boxAt = (cx, cz, yw, u0, u1) => { const c = Math.cos(yw), s = Math.sin(yw), P2 = (u, v, y) => [cx + u * c + v * s, y, cz - u * s + v * c]; const q = [P2(u0, -hw, 2), P2(u1, -hw, 2), P2(u1, hw, 2), P2(u0, hw, 2), P2(u0, -hw, y1), P2(u1, -hw, y1), P2(u1, hw, y1), P2(u0, hw, y1)]; for (const [i, j] of [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]]) seg.push(q[i], q[j]); };
      const kp = R.trailer.position, tr = R.tractor;
      boxAt(kp.x, kp.z, R.trailer.rotation.y, -1640, -360); boxAt(tr.position.x, tr.position.z, tr.rotation.y, -340, 560);
      st.env.geometry.setPositions(seg.flat()); st.env.computeLineDistances();
    }
    // the low bridge: the load's top carried across to the gauge as a terracotta line, its clearance said while under
    if (st.bridge) {
      const B = st.bridge, top = L.position.y + L.userData.top, under = Math.abs((L.position.x - B.at[0]) * B.d[0] + (L.position.z - B.at[1]) * B.d[1]) < 1400;
      const gx = B.at[0] - B.n[0] * (950 + 2) * B.near, gz = B.at[1] - B.n[1] * (950 + 2) * B.near;
      st.gaugeLine.visible = under; if (under) st.gaugeLine.geometry.setPositions([L.position.x, top, L.position.z, gx, top, gz]);
      const word = `${metric ? (S.gable ? '3.99 M' : '3.84 M') : S.gable ? '13′-1″' : '12′-7″'} HIGH · CLEARANCE OK`, wk = `${word}|${under}`;
      if (wk !== st.okKey) { st.okKey = wk; if (st.okWord) st.G.remove(st.okWord); st.okWord = null; if (under) { st.okWord = lettering([{ text: word, px: 14, weight: 700, col: P.terra, track: .14 }, { text: `UNDER THE ${metric ? '4.11 M' : '13′-6″'} POSTED TRUSS`, px: 10.5, weight: 600, col: '#6b645a', track: .14 }], { scale: 4.8, align: 'center', base: 'middle', turn: wayAngle(...(() => { const d = st.curve.getTangentAt(.3); return [d.x, d.z]; })()) }); st.G.add(st.okWord); } }
      // (along the road before the bridge, off its near edge)
      if (st.okWord) { const [wx, wz] = onSheet(-1700, 985); st.okWord.position.set(wx, 4, wz); }
      A.gauge = W(gx, top + 40, gz);
    } else A.gauge = null;
  } else { A.load = null; A.gauge = null; }
  if (id !== 'steep') A.crawler = null;
  A.pad = st.pad ? W(st.pad[0], st.pad[1] + 200, st.pad[2]) : null;
  // ---- the loop's seam: everything that moves fades out over its last 0.8 s and in over its first 0.6 s, so the next
  // load never jumps back into place
  const a = Math.max(0, Math.min(1, lt / .6, (span - lt) / .8));
  for (const o of [R?.root, st.escort, L, st.crawlerHold]) { if (!o) continue; const ao = (o === R?.root || o === st.escort) ? a * (1 - goneK) : a, was = o.userData.fa ?? 1; if (Math.abs(ao - was) > .005 || (ao >= 1 && was < 1)) { fadeTo(o, ao); o.userData.fa = ao; } }
  if (goneK > .98) { A.truck = null; A.escort = null; }
  if (a < .02) { A.truck = null; A.load = null; A.escort = null; A.crawler = null; }
}

;return { build: typeof build === 'function' ? build : null, update: typeof update === 'function' ? update : null };
})();
if (!__components["access"].build) throw new Error("3D component \"access\" defines no function build(p, x).");
__components["site"] = (function () {
// generated by showcases/homes/board/make-board.ts from kit.js and site.js: change those, not this
const LAYOUT = {"sheet":{"design":[-7000,-2500],"build":[0,-2500],"move":[7000,-2500],"set":[-7000,2650],"live":[0,2650],"block":[7000,2650]},"panel":[6600,4800],"panels":{"design":[-8485,1414],"build":[-3536,-3536],"move":[1414,-8485],"set":[-1202,8697],"live":[3748,3748],"block":[8697,-1202]}};
// ==== Fieldhouse Homes: the kit every part of the board builds from (showcases/homes/board/kit.js). make-board.ts puts
// it in front of each part's own code, after LAYOUT (where each stage's drawing lies on the sheet), so the parts share one
// way of drawing a home: textures that keep their size in cm, walls with their openings, modules, the four homes a
// client can choose, the furniture from the model kit (showcases/homes/blender/kit.py), words printed on the sheet.
// What is heavy is made once for the page (globalThis.__fieldhouse): the textures, the kit's file. Units cm, y up.
const FH = globalThis.__fieldhouse ??= { tex: {}, tmats: {}, kit: null, asked: false, waiters: [] };
const ASSETS = __MEDIA + '';
const T = 16;   // a wall's thickness
const B = 30;   // the plinth the ground modules stand on
const H0 = 300; // a module's height, floor cassette to roof cassette

// ---- the fixed camera (yaw 45, pitch 30, orthographic): the sheet's own across and down, on the paper and in the air
const SQ2 = Math.SQRT2;
/** A point on the paper from where it is on the sheet: cm across (right), cm down. */
function onSheet(sx, sy) { return [(sx + 2 * sy) / SQ2, (2 * sy - sx) / SQ2]; }
/** The sheet's right and up as world directions (what faces the camera lies in their plane). */
const RIGHT = new THREE.Vector3(Math.SQRT1_2, 0, -Math.SQRT1_2), UPV = new THREE.Vector3(-.35355, .86603, -.35355), TOWARD = new THREE.Vector3(.61237, .5, .61237);
/** A point on a plane facing the camera through p: u cm right, v cm up (as the sheet reads). */
function faceAt(p, u, v, out = []) { out[0] = p[0] + RIGHT.x * u + UPV.x * v; out[1] = p[1] + RIGHT.y * u + UPV.y * v; out[2] = p[2] + RIGHT.z * u + UPV.z * v; return out; }

// ---- textures, generated once for the page: birch ply panels, planks, the roof membrane, concrete, plaster, film
function tex(kind) {
  if (FH.tex[kind]) return FH.tex[kind];
  const N = 512, cv = document.createElement('canvas'); cv.width = cv.height = N; const c = cv.getContext('2d'), r = rng(kind.length * 97 + 3);
  const base = { birch: '#b3875b', plank: '#ab8259', membrane: '#5a5754', concrete: '#cdcac3', plaster: '#f2eee6', floor: '#e6d2b0', film: '#f4f3ef', slab: '#dad6cd', ply: '#e9dcc3' }[kind] ?? '#e8e2d6';
  c.fillStyle = base; c.fillRect(0, 0, N, N);
  const grain = (a, n, len) => { for (let i = 0; i < n; i++) { c.strokeStyle = `rgba(120,85,45,${a * (.4 + r() * .6)})`; c.lineWidth = .6 + r() * 1.2; const x = r() * N, y = r() * N; c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + len * .3, y + (r() - .5) * 6, x + len * .7, y + (r() - .5) * 6, x + len, y + (r() - .5) * 4); c.stroke(); } };
  const speck = (n, dark, light) => { for (let i = 0; i < n; i++) { c.fillStyle = r() < .5 ? dark : light; const q = .8 + r() * 1.6; c.fillRect(r() * N, r() * N, q, q); } };
  if (kind === 'birch' || kind === 'floor' || kind === 'plank' || kind === 'ply') { c.save(); if (kind === 'birch') { c.translate(N, 0); c.rotate(Math.PI / 2); } grain(kind === 'ply' ? .1 : .16, 180, 160); c.restore(); }
  // (vertical timber boards, eight to the tile: each its own tone, a dark joint between, as the reference's cladding)
  if (kind === 'birch') { for (let b = 0; b < 8; b++) { const x0 = b * N / 8; c.fillStyle = r() < .5 ? `rgba(70,36,12,${.03 + r() * .13})` : `rgba(255,226,180,${.03 + r() * .12})`; c.fillRect(x0, 0, N / 8, N); c.fillStyle = 'rgba(58,32,14,.62)'; c.fillRect(x0, 0, 2.6, N); c.fillStyle = 'rgba(255,235,200,.16)'; c.fillRect(x0 + 2.6, 0, 1.4, N); } }
  if (kind === 'floor') { c.fillStyle = 'rgba(90,62,35,.32)'; for (let i = 0; i < 4; i++) c.fillRect(0, i * N / 4, N, 2); for (let i = 0; i < 4; i++) c.fillRect(((i * 0.37) % 1) * N, i * N / 4, 2, N / 4); }
  if (kind === 'plank') { c.fillStyle = 'rgba(60,36,16,.55)'; c.fillRect(0, 0, N, 4); c.fillStyle = `rgba(70,36,12,${.05 + r() * .1})`; c.fillRect(0, 0, N, N); }
  if (kind === 'membrane') speck(7000, 'rgba(20,18,16,.25)', 'rgba(255,255,255,.07)');
  if (kind === 'concrete' || kind === 'slab') speck(kind === 'slab' ? 5000 : 9000, 'rgba(90,85,78,.2)', 'rgba(255,255,255,.25)');
  if (kind === 'slab') { c.strokeStyle = 'rgba(90,85,78,.18)'; c.lineWidth = 1.5; c.strokeRect(0, 0, N, N); }
  if (kind === 'plaster') speck(2500, 'rgba(120,110,95,.08)', 'rgba(255,255,255,.2)');
  if (kind === 'film') { for (let i = 0; i < 40; i++) { c.strokeStyle = `rgba(150,150,150,${.05 + r() * .08})`; c.lineWidth = 1 + r() * 3; c.beginPath(); const y = r() * N; c.moveTo(0, y); c.bezierCurveTo(N * .3, y + (r() - .5) * 60, N * .6, y + (r() - .5) * 60, N, y + (r() - .5) * 30); c.stroke(); } }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  t.userData = { cm: { birch: 120, floor: 240, plank: 160, membrane: 200, concrete: 200, plaster: 200, film: 300, slab: 400, ply: 200 }[kind] ?? 200 };
  return FH.tex[kind] = t;
}
function texMat(kind, own) { const make = () => new THREE.MeshStandardMaterial({ color: '#ffffff', map: tex(kind), roughness: .92, metalness: 0, envMapIntensity: .3 }); if (own) return make(); return FH.tmats[kind] ??= make(); }
/** A box standing on y 0, centred on x and z, its texture (a kind, or a textured material) keeping its size in cm on every face. */
function texBox(w, h, d, kind, own) {
  const g = new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), mt = kind.isMaterial ? kind : texMat(kind, own), cm = mt.map?.userData?.cm ?? 200, uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) { const i = f * 4 + v; uv.setXY(i, uv.getX(i) * dims[f][0] / cm, uv.getY(i) * dims[f][1] / cm); }
  const m = new THREE.Mesh(g, mt); m.castShadow = m.receiveShadow = true; return m;
}
/** A plain box standing on y 0 in a material (made fresh: it is merged later). */
function pbox(w, h, d, mt) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), mt.isMaterial ? mt : mat(mt)); m.castShadow = m.receiveShadow = true; return m; }
/** An upholstered piece: a rounded slab standing on y 0. */
function soft(w, h, d, col, r) { return slab(w, h, d, col, { r: r ?? Math.min(w, d) * .12, b: Math.min(h, 8) * .5, bb: 1.5 }); }
function slash(x, y, z) { const s = 30; return [[x - s, y, z + s], [x + s, y, z - s]]; }
/** Solid lines (pairs of points) in screen pixels' width. */
function solidLines(pts, o) {
  const g = new LINES.LineSegmentsGeometry(); g.setPositions(pts.flat());
  const m = new LINES.LineMaterial({ color: o.col, linewidth: o.w, worldUnits: false, transparent: true, opacity: o.opacity ?? 1 }); m.userData.px = o.w;
  const l = new LINES.LineSegments2(g, m); l.userData.noInk = true; l.userData.noAO = true; l.castShadow = false; return l;
}
/** A polyline's points [[x, y, z]…] as segment pairs. */
function segs(pts) { const out = []; for (let i = 1; i < pts.length; i++) out.push(pts[i - 1], pts[i]); return out; }
/** A flat arrowhead lying on the paper at p, pointing along dir (x, z). */
function arrowHead(p, dir, col, s) {
  const d = new THREE.Vector3(dir[0], 0, dir[1]).normalize(), h = new THREE.Mesh(shared(`arrowhead${s ?? 1}`, () => new THREE.ConeGeometry(22 * (s ?? 1), 70 * (s ?? 1), 3)), mat(col ?? P.terra));
  h.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); h.position.set(p[0], p[1] ?? 5, p[2]); h.scale.z = .15; h.userData.noInk = true; h.castShadow = false; return h;
}

// ---- words printed on the sheet: a canvas facing the camera, as a drawing's lettering (never inked, never shadowed)
const FONT = '"Lesson Inter", Inter, -apple-system, "Helvetica Neue", Arial, sans-serif';
/**
 * Lines of lettering [{ text, px, weight, col, track, caps }…] as a sprite h cm tall per 100 canvas px; o.align left |
 * centre | right (where p is), o.base top | middle | bottom.
 */
function lettering(lines, o) {
  o = o || {}; const pad = 8, cv = document.createElement('canvas'), c = cv.getContext('2d'), S = 2;
  const font = (l) => `${l.weight ?? 400} ${l.px * S}px ${l.serif ? '"Lesson Serif", "Source Serif 4", Georgia, serif' : FONT}`;
  let W = 0, Hh = pad * 2 * S;
  for (const l of lines) { c.font = font(l); const t = l.caps ? l.text.toUpperCase() : l.text; l._w = c.measureText(t).width + (l.track ?? 0) * l.px * S * Math.max(0, t.length - 1); W = Math.max(W, l._w); Hh += l.px * S * (l.lh ?? 1.25); }
  cv.width = Math.ceil(W + pad * 2 * S); cv.height = Math.ceil(Hh);
  let y = pad * S;
  for (const l of lines) {
    c.font = font(l); c.fillStyle = l.col ?? P.ink; c.textBaseline = 'top';
    const t = l.caps ? l.text.toUpperCase() : l.text, x0 = o.align === 'center' ? (cv.width - l._w) / 2 : o.align === 'right' ? cv.width - pad * S - l._w : pad * S;
    if (l.track) { let x = x0; for (const ch of t) { c.fillText(ch, x, y); x += c.measureText(ch).width + l.track * l.px * S; } }
    else c.fillText(t, x0, y);
    y += l.px * S * (l.lh ?? 1.25);
  }
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthWrite: false, toneMapped: false, depthTest: o.depthTest ?? false }));
  const k = (o.scale ?? 1) / S; s.scale.set(cv.width * k, cv.height * k, 1);
  s.center.set(o.align === 'center' ? .5 : o.align === 'right' ? 1 : 0, o.base === 'bottom' ? 0 : o.base === 'middle' ? .5 : 1);
  if (o.turn) s.material.rotation = o.turn;
  s.userData.noInk = true; s.userData.noAO = true; s.userData.flat = true; s.renderOrder = o.order ?? 6; s.name = 'lettering';
  return s;
}

// ---- what is still is drawn as few meshes as can be: every mesh under root baked into one per material (and per
// whether it is inked, shadowed), in root's own space; what is marked keep (or moves) is left as it is
function mergeStatic(root) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), M = new THREE.Matrix4(), N3 = new THREE.Matrix3(), v = new THREE.Vector3();
  const bins = new Map(), drop = [];
  const take = (o, geo, Mw) => {
    const key = [o.material.uuid, o.userData.noInk ? 1 : 0, o.userData.noAO ? 1 : 0, o.castShadow ? 1 : 0, o.renderOrder].join('|');
    let b = bins.get(key); if (!b) bins.set(key, b = { m: o.material, o, pos: [], nor: [], uv: [] });
    const g = geo.index ? geo.toNonIndexed() : geo, P3 = g.attributes.position, NN = g.attributes.normal, UV = g.attributes.uv;
    M.multiplyMatrices(inv, Mw); N3.getNormalMatrix(M);
    for (let i = 0; i < P3.count; i++) {
      v.fromBufferAttribute(P3, i).applyMatrix4(M); b.pos.push(v.x, v.y, v.z);
      if (NN) { v.fromBufferAttribute(NN, i).applyMatrix3(N3).normalize(); b.nor.push(v.x, v.y, v.z); } else b.nor.push(0, 1, 0);
      if (UV) b.uv.push(UV.getX(i), UV.getY(i)); else b.uv.push(0, 0);
    }
  };
  root.traverse(o => {
    if (o === root || !o.isMesh || o.userData.keep || Array.isArray(o.material) || o.isSkinnedMesh) return;
    for (let p = o.parent; p && p !== root; p = p.parent) if (p.userData.keep) return;
    if (o.isInstancedMesh) { const I = new THREE.Matrix4(), W = new THREE.Matrix4(); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, I); take(o, o.geometry, W.multiplyMatrices(o.matrixWorld, I)); } }
    else take(o, o.geometry, o.matrixWorld);
    drop.push(o);
  });
  for (const o of drop) o.parent?.remove(o);
  for (const b of bins.values()) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, b.m); m.castShadow = b.o.castShadow; m.receiveShadow = b.o.receiveShadow; m.renderOrder = b.o.renderOrder; Object.assign(m.userData, { noInk: b.o.userData.noInk, noAO: b.o.userData.noAO, merged: true });
    root.add(m);
  }
  return root;
}

// ---- claddings: the four a client chooses from (the signature mix keeps each module's own)
const CLAD = { birch: P.birch, sage: '#82906e', charcoal: '#4a4845', concrete: P.concrete };
const CLADS = ['mix', 'birch', 'sage', 'charcoal'];
function cladMat(clad) {
  if (clad === 'birch') return FH.birchMat ??= texMat('birch', true);
  return FH['clad_' + clad] ??= mat(CLAD[clad] ?? P.birch, { own: true });
}

// a wall len long and h high along x, its outside facing +z: solid, glass (a glazed front with mullions), window (two
// windows), door (a glazed door and a window), bays (a sliding glazed door, a window and a second door between panels,
// the panels between them inset in the other material: charcoal in a timber wall, timber in a charcoal or sage one),
// frame (posts only: the room seen into), clad in its module's material;
// charcoal walls carry standing seams, sage walls board-and-batten; o.lit: the glass is a warm-lit pane (evening)
function wall(len, h, kind, clad, o) {
  o = o || {}; const g = new THREE.Group(), own = cladMat(clad);
  if (kind === 'frame') { const n = Math.max(1, Math.round(len / 270)); for (let i = 0; i <= n; i++) { const ps = pbox(7, h, 9, P.birchDeep); ps.position.set(-len / 2 + 3.5 + i * (len - 7) / n, 0, 0); g.add(ps); } const tb = pbox(len, 9, 9, P.birchDeep); tb.position.y = h - 9; g.add(tb); return g; }
  const inset = kind === 'bays' ? cladMat(clad === 'birch' ? 'charcoal' : 'birch') : null, insets = [];
  const open = kind === 'glass' ? [[-len / 2 + 30, len / 2 - 30, 20, h - 30]]
    : kind === 'bays' ? (len > 900 ? [[-len * .43, -len * .19, 0, h - 36], [-len * .07, len * .1, 72, h - 46], [len * .2, len * .42, 0, h - 36]] : [[-len * .3, len * .06, 0, h - 36]])
    : kind === 'door' ? [[-len * .3, len * .02, 0, h - 40], [len * .14, len * .36, 90, h - 50]]
    : kind === 'window' ? (len > 600 ? [[-len * .32, -len * .08, 80, h - 50], [len * .12, len * .36, 80, h - 50]] : [[-len * .22, len * .22, 90, h - 50]]) : [];
  let u = -len / 2;
  const piece = (u0, u1, y0, y1, mt = own) => {
    if (u1 - u0 < 1 || y1 - y0 < 1) return;
    const b = mt.map ? texBox(u1 - u0, y1 - y0, T, mt) : pbox(u1 - u0, y1 - y0, T, mt); b.position.set((u0 + u1) / 2, y0, 0); g.add(b);
    if (!o.bare) { const pl = texBox(u1 - u0, y1 - y0, 1, 'plaster'); pl.position.set((u0 + u1) / 2, y0, -T / 2 - .6); pl.castShadow = false; g.add(pl); }
  };
  for (const [i, [a, b, y0, y1]] of open.entries()) { const ins = inset && i > 0; if (ins) insets.push([u, a]); piece(u, a, 0, h, ins ? inset : own); piece(a, b, 0, y0); piece(a, b, y1, h); u = b; glazing(g, a, b, y0, y1, kind === 'glass' || (kind === 'bays' && y0 === 0), o); }
  piece(u, len / 2, 0, h);
  const rib = clad === 'charcoal' ? [16, 4, 3, '#3b3936'] : clad === 'sage' ? [30, 5, 2.5, '#768465'] : null;
  if (rib) {
    const [step, wv, dv, col] = rib, rm = FH['rib_' + col] ??= mat(col);
    for (let i = 0, n = Math.floor(len / step); i < n; i++) { const x = -len / 2 + step / 2 + i * step; if (open.some(([a, b]) => x > a - 6 && x < b + 6) || insets.some(([a, b]) => x > a && x < b)) continue; const r = pbox(wv, h, dv, rm); r.position.set(x, 0, T / 2 + dv / 2); g.add(r); }
  }
  return g;
}
// an opening: a charcoal frame set back in a reveal, a sill that sticks out, the glass (warm-lit for the evening when
// o.lit), mullions on a glazed wall
function glazing(g, a, b, y0, y1, mullions, o) {
  const pane = new THREE.Mesh(new THREE.BoxGeometry(b - a, y1 - y0, 1).translate(0, (y1 - y0) / 2, 0), o.lit ? (FH.litPane ??= glowMat('#f6c27a', .9)) : (FH.pane ??= mat('#eef2f1', { transparent: true, opacity: .1, depthWrite: false })));
  pane.position.set((a + b) / 2, y0, o.lit ? -6 : -2); pane.userData.noAO = true; pane.userData.noInk = true; pane.castShadow = false; if (!o.lit) pane.userData.pane = true; g.add(pane);
  const fm = FH.frameMat ??= mat(P.charcoal), fr = (x, y, w, h, d, z) => { const m = pbox(w, h, d ?? 5, fm); m.position.set(x, y, z ?? -2); g.add(m); };
  fr((a + b) / 2, y1 - 6, b - a, 6, 7); fr(a + 3, y0, 6, y1 - y0, 7); fr(b - 3, y0, 6, y1 - y0, 7);
  if (y0 > 5) { fr((a + b) / 2, y0, b - a, 3.5); fr((a + b) / 2, y0 - 2.5, b - a + 8, 2.5, T + 7, 3.5); }
  else fr((a + b) / 2, 0, b - a, 2.5, T + 2, 0);
  if (mullions) { const n = Math.max(b - a > 200 ? 2 : 1, Math.round((b - a) / 280)); for (let i = 1; i < n; i++) fr(a + (b - a) * i / n, y0, 3, y1 - y0); }
  if (!o.bare) for (const x of [a, b]) { const rv = texBox(1, y1 - y0, T, 'plaster'); rv.position.set(x, y0, 0); g.add(rv); }
}

/**
 * One module from the kit: its floor cassette, corner posts, four walls by kind, its roof (a flat cassette, a gable, or
 * none), the room inside (furnished when the kit's file lands). spec: { size [L, H, W], clad, front, back, left, right,
 * room, roof: 'flat' | 'gable' | 'none', skylight, terrace }; o.lit: lit windows; o.bare: no plaster or room (a far house).
 * The module's own pieces are merged; its roof and room stay apart (they move, and the room may be hidden far out).
 */
function moduleOf(spec, o) {
  o = o || {}; const g = new THREE.Group(), [L, H, W] = spec.size, clad = spec.clad ?? 'birch';
  g.name = spec.id ?? 'module'; g.userData.spec = spec;
  const body = new THREE.Group(); body.name = 'body';
  const fascia = FH.fasciaMat ??= mat('#4a4845');
  FH.floorEdge ??= mat(P.birchDeep);   // (the timber edge other pieces still use: beams, joists)
  const floor = pbox(L + 3, 24, W + 3, fascia); body.add(floor);
  if (!o.bare) { const top = texBox(L - 2 * T, 2, W - 2 * T, 'floor'); top.position.y = 24; body.add(top); }
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const post = pbox(T + 2, H - 24, T + 2, fascia); post.position.set(x * (L - T) / 2, 24, z * (W - T) / 2); body.add(post); }
  const sides = { front: [0, W / 2 - T / 2, 0, L], back: [0, -W / 2 + T / 2, Math.PI, L], left: [-L / 2 + T / 2, 0, -Math.PI / 2, W], right: [L / 2 - T / 2, 0, Math.PI / 2, W] };
  for (const [side, [x, z, ry, len]] of Object.entries(sides)) {
    const kind = spec[side]; if (!kind || kind === 'none' || kind === 'layers') continue;
    const w = wall(len - 2 * T, H - 24, kind, clad, o); w.position.set(x, 24, z); w.rotation.y = ry; body.add(w);
  }
  // a downpipe down the back corner
  const dp = pbox(8, H + 10, 8, FH.frameMat ??= mat(P.charcoal)); dp.position.set(L / 2 - 14, 0, -W / 2 - 6); body.add(dp);
  g.add(mergeStatic(body));
  // the roof: a flat cassette (a concrete-grey membrane inside a charcoal rim), or a gable over the module
  const roof = new THREE.Group(); roof.name = 'roof'; roof.position.y = H;
  if (spec.roof === 'gable') roof.add(gable(L, W, clad));
  else if (spec.roof !== 'none') {
    const rim = pbox(L + 8, 20, W + 8, FH.rimMat ??= mat(P.charcoal)); roof.add(rim);
    const deck = texBox(L - 22, 2, W - 22, 'membrane'); deck.position.y = 20; roof.add(deck);
    if (spec.skylight) { const sk = pbox(120, 14, 90, FH.rimMat); sk.position.set(-L * .2, 20, 0); roof.add(sk); const gl = pbox(104, 2, 74, FH.skyGlass ??= mat('#c9d4d4')); gl.position.set(-L * .2, 34, 0); roof.add(gl); }
    roof.add(Object.assign(rod([L * .3, 20, -W * .25], [L * .3, 50, -W * .25], 5, P.charcoal), {}));
    if (spec.terrace) {
      const tz = W / 2 - 100;
      for (let i = 0; i < 8; i++) { const b = texBox(L - 60, 4, 19, 'plank'); b.position.set(0, 22, tz - 76 + i * 21.5); roof.add(b); }
      const rail = new THREE.Mesh(new THREE.BoxGeometry(L - 50, 95, 1.5).translate(0, 47.5, 0), FH.pane ??= mat('#eef2f1', { transparent: true, opacity: .1, depthWrite: false })); rail.position.set(0, 26, W / 2 - 8); rail.userData.noAO = true; rail.userData.noInk = true; rail.castShadow = false; roof.add(rail);
      const cap = pbox(L - 50, 3, 4, FH.rimMat); cap.position.set(0, 121, W / 2 - 8); roof.add(cap); for (let i = 0; i <= 4; i++) { const ps = pbox(3, 95, 3, FH.rimMat); ps.position.set(-(L - 50) / 2 + i * (L - 50) / 4, 26, W / 2 - 8); roof.add(ps); }
      roof.userData.terrace = true;
    }
    mergeStatic(roof);
    if (spec.terrace && o.lived) withKit(() => { const tz = W / 2 - 100; for (const [name, x, z, turn, sc] of [['lounge', -L * .3, tz - 20, .5, .85], ['lounge', -L * .16, tz + 10, -.5, .85], ['side_table', -L * .23, tz + 40, 0, .7], ['plant_small', L * .4, tz, 0, .8]]) { const k = kitPiece(name, sc); if (!k) continue; k.position.set(x, 26, z); k.rotation.y = turn; roof.add(k); } });
  }
  g.add(roof); g.userData.roof = roof;
  // the room: what is built in here; the furniture placed when the kit's file lands (and shown only close up)
  if (spec.room && !o.bare) {
    const room = new THREE.Group(); room.name = 'room'; room.userData.room = spec.room; room.userData.L = L; room.userData.W = W;
    if (spec.room === 'bath') {
      // the wet-wall utility hub: a partition between the wet room and the plant, the heat-pump water heater, the 200 A
      // panel, the radiant floor's manifold with its loops' copper tails
      const px = L / 2 - 150, pw = texBox(4, 240, W - 40, 'plaster'); pw.position.set(px, 26, 0); room.add(pw);
      const tank = new THREE.Mesh(shared('wh-tank', () => new THREE.CylinderGeometry(30, 30, 175, 24).translate(0, 87.5, 0)), FH.whMat ??= mat('#f4f2ec')); tank.position.set(px + 70, 26, -W / 2 + 60); tank.castShadow = tank.receiveShadow = true; room.add(tank);
      const cap = new THREE.Mesh(shared('wh-cap', () => new THREE.CylinderGeometry(31, 31, 14, 24).translate(0, 7, 0)), FH.rimMat ??= mat(P.charcoal)); cap.position.set(px + 70, 201, -W / 2 + 60); room.add(cap);
      const panel = pbox(60, 90, 14, FH.panelMat ??= mat('#8f8b84')); panel.position.set(L / 2 - 30, 120, W / 2 - 110); panel.rotation.y = -Math.PI / 2; room.add(panel);
      const mani = pbox(70, 10, 10, FH.copper ??= mat('#b5734a')); mani.position.set(px + 60, 70, -W / 2 + 140); room.add(mani);
      for (let k = 0; k < 5; k++) { const tl = pbox(3, 44, 3, FH.copper); tl.position.set(px + 32 + k * 14, 26, -W / 2 + 140); room.add(tl); }
    }
    if (spec.room === 'kitchen' && L > 900) { const bx = L / 2 - 210; for (const [w, d, x, z] of [[4, W - 40, bx, 0], [100, 4, bx + 160, -30]]) { const pw = texBox(w, 240, d, 'plaster'); pw.position.set(x, 26, z); room.add(pw); } }
    g.add(room); g.userData.room = room;
    lod(room, o.near ?? 5200);
    room.userData.short = L < 900; room.userData.stair = !!spec.stair;
    withKit(() => furnish(room));
  }
  return g;
}
/** A gable roof over a module L by W: two sloped cassettes with their thickness (in the cladding's tone), charcoal fascia
 * boards along the eaves and a ridge cap, ply gable ends under the slopes, its ridge along x. */
function gable(L, W, clad) {
  const g = new THREE.Group(), rise = W * .42, eave = 22, th = 18, len = L + 2 * eave;
  // (a standing-seam roof: charcoal over timber and charcoal homes, sage green over sage ones)
  const mt = clad === 'sage' ? (FH.gableSage3 ??= mat('#8c957a')) : clad === 'concrete' ? (FH.gableCo ??= mat(P.concreteDeep)) : (FH.gableCh2 ??= mat('#4b4946')), seamM = clad === 'sage' ? (FH.seamSage2 ??= mat('#6f7a5e')) : clad === 'concrete' ? (FH.seamCo ??= mat('#a5a199')) : (FH.seamCh ??= mat('#3a3836'));
  const half = W / 2 + eave, slope = Math.hypot(half, rise), ang = Math.atan2(rise, half);
  for (const sz of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(len, th, slope), mt); p.castShadow = p.receiveShadow = true;
    p.rotation.x = sz * ang; p.position.set(0, rise / 2 + th / 2, sz * half / 2); g.add(p);
    // its seams, every 45 cm up the slope
    for (let x = -len / 2 + 22; x < len / 2 - 10; x += 45) { const sm = new THREE.Mesh(shared(`seam${Math.round(slope)}`, () => new THREE.BoxGeometry(6, 6, slope - 6)), seamM); sm.castShadow = false; sm.receiveShadow = true; sm.rotation.x = sz * ang; sm.position.set(x, rise / 2 + th / 2 + Math.cos(ang) * (th / 2 + 2), sz * half / 2 - sz * Math.sin(ang) * (th / 2 + 2)); g.add(sm); }
    const fascia = pbox(len + 4, 16, 5, FH.rimMat ??= mat(P.charcoal)); fascia.position.set(0, -4, sz * (half + 1)); g.add(fascia);
  }
  const ridge = pbox(len + 6, 12, 22, FH.rimMat); ridge.position.y = rise + th - 4; g.add(ridge);
  const endMat = FH.gableEnd ??= texMat('ply');
  for (const sx of [-1, 1]) { const tri = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-W / 2, 0), new THREE.Vector2(W / 2, 0), new THREE.Vector2(0, rise - 6)]), { depth: 4, bevelEnabled: false }), endMat); tri.rotation.y = Math.PI / 2; tri.position.set(sx * (L / 2 - 2) - 2, 0, 0); tri.castShadow = tri.receiveShadow = true; g.add(tri); }
  const rim = pbox(L + 8, 8, W + 8, FH.rimMat); rim.position.y = -8; g.add(rim);
  return mergeStatic(g);
}
// ---- the homes a client can choose: modules (where each stands, its walls, its room), a porch; cm, the home's front +z.
// Every home has its bath core (the wet-wall utility hub: the one point its water, power and waste connect at); the
// Cabin is two modules, the Standard three, the Family four (one up), the Compound five (two up, one cantilevered).
const PRESETS = {
  cabin: { label: 'Cabin', modules: [
    { id: 'a', at: [0, 0, 210], size: [1200, H0, 420], clad: 'birch', front: 'bays', back: 'window', left: 'door', right: 'window', room: 'living', skylight: true },
    { id: 'b', at: [-300, 0, -210], size: [600, H0, 420], clad: 'charcoal', front: 'none', back: 'window', left: 'window', right: 'solid', room: 'bath' }],
    porch: { at: [-230, 572], size: [720, 290] } },
  standard: { label: 'Standard', modules: [
    { id: 'a', at: [0, 0, 210], size: [1200, H0, 420], clad: 'birch', front: 'bays', back: 'none', left: 'door', right: 'window', room: 'living', skylight: true },
    { id: 'b', at: [-300, 0, -210], size: [600, H0, 420], clad: 'charcoal', front: 'none', back: 'window', left: 'window', right: 'solid', room: 'bath' },
    { id: 'c', at: [300, 0, -210], size: [600, H0, 420], clad: 'sage', front: 'none', back: 'window', left: 'none', right: 'window', room: 'bedroom' }],
    porch: { at: [-230, 572], size: [720, 290] } },
  family: { label: 'Family', modules: [
    { id: 'a', at: [0, 0, 210], size: [1200, H0, 420], clad: 'birch', front: 'bays', back: 'none', left: 'door', right: 'window', room: 'living', terrace: true },
    { id: 'b', at: [-300, 0, -210], size: [600, H0, 420], clad: 'charcoal', front: 'none', back: 'window', left: 'window', right: 'solid', room: 'bath' },
    { id: 'c', at: [300, 0, -210], size: [600, H0, 420], clad: 'birch', front: 'none', back: 'window', left: 'none', right: 'window', room: 'kitchen', stair: true },
    { id: 'd', at: [170, H0 + B, 0], size: [1080, H0, 420], clad: 'charcoal', front: 'bays', back: 'window', left: 'solid', right: 'window', room: 'bedroom', skylight: true }],
    porch: { at: [-230, 572], size: [720, 290] } },
  compound: { label: 'Compound', modules: [
    { id: 'a', at: [0, 0, 210], size: [1200, H0, 420], clad: 'birch', front: 'bays', back: 'none', left: 'door', right: 'window', room: 'living' },
    { id: 'b', at: [-300, 0, -210], size: [600, H0, 420], clad: 'charcoal', front: 'none', back: 'window', left: 'window', right: 'solid', room: 'bath' },
    { id: 'c', at: [300, 0, -210], size: [600, H0, 420], clad: 'birch', front: 'none', back: 'window', left: 'none', right: 'window', room: 'kitchen', stair: true },
    { id: 'd', at: [360, H0 + B, 210], size: [1200, H0, 420], clad: 'charcoal', front: 'bays', back: 'window', left: 'solid', right: 'window', room: 'bedroom', skylight: true },
    { id: 'e', at: [-300, H0 + B, -210], size: [600, H0, 420], clad: 'sage', front: 'window', back: 'window', left: 'window', right: 'solid', room: 'bedroom' }],
    porch: { at: [-230, 572], size: [720, 290] } },
};
// a module's room by name, as the drawings letter it; a module's size in feet and inches
const ROOM_NAMES = { living: 'Living', kitchen: 'Kitchen', bath: 'Bath core', bedroom: 'Bedroom', study: 'Study', porch: 'Porch' };
function feet(cm) { const inch = Math.round(cm / 2.54), f = Math.floor(inch / 12), i = inch - f * 12; return `${f}′-${i}″`; }
/** The same in the sheet's units (the title block's switch): metric, in metres to the centimetre. */
function lengthOf(cm, metric) { return metric ? `${(cm / 100).toFixed(2)} m` : feet(cm); }
/** A floor's area in the sheet's units, from its sides in cm. */
function areaOf(a, b, metric) { return metric ? `${Math.round(a * b / 1e4)} m²` : `${Math.floor(a * b / 929.03)} sq ft`; }
const PRESET_IDS = ['cabin', 'standard', 'family', 'compound'];
/** What a choice of knobs builds: the preset's modules in the chosen cladding (mix: each its own) and roof (gable on the top modules). */
function homeSpec(pi, ci, ri) {
  const pr = PRESETS[PRESET_IDS[Math.max(0, Math.min(3, pi))]], clad = CLADS[Math.max(0, Math.min(3, ci))], gableOn = ri > 0;
  const top = Math.max(...pr.modules.map(m => m.at[1]));
  return { ...pr, key: `${pi}|${ci}|${ri}`, modules: pr.modules.map(m => ({ ...m, clad: clad === 'mix' ? m.clad : clad, roof: gableOn && m.at[1] === top ? 'gable' : 'flat', terrace: gableOn ? false : m.terrace })) };
}
/**
 * A home: its modules (each a group in the home, its rest place in userData.rest), the plinths under its ground modules,
 * its porch. o as moduleOf's. Returns { root, mods: [group…], plinths, porch }.
 */
function homeOf(spec, o) {
  o = o || {}; const root = new THREE.Group(), mods = [], plinths = [];
  root.name = 'home';
  for (const m of spec.modules) {
    const g = moduleOf(m, o); const rest = [m.at[0], m.at[1] + B, m.at[2]]; g.position.set(...rest); g.userData.rest = rest; root.add(g); mods.push(g);
    if (m.at[1] === 0) { const [L, , W] = m.size, pl = texBox(L - 40, B, W - 40, 'concrete'); pl.position.set(m.at[0], 0, m.at[2]); root.add(pl); plinths.push(pl); g.userData.plinth = pl; }
  }
  let porch = null;
  if (spec.porch && !o.noPorch) {
    porch = new THREE.Group(); const [px, pz] = spec.porch.at, [plw, pld] = spec.porch.size;
    for (let i = 0; i < 9; i++) { const b = texBox(plw, 6, pld / 9 - 2, 'plank'); b.position.set(0, 48, -pld / 2 + (i + .5) * pld / 9); porch.add(b); }
    porch.add(pbox(plw - 30, 48, pld - 30, P.charcoalDeep));
    for (let s = 0; s < 3; s++) { const st = texBox(170, 6, 32, 'plank'); st.position.set(-plw / 2 + 120, 12 + s * 15, pld / 2 + 70 - s * 30); porch.add(st); const rs = pbox(170, 12 + s * 15, 4, P.charcoalDeep); rs.position.set(-plw / 2 + 120, 0, pld / 2 + 56 - s * 30); porch.add(rs); }
    const bench = texBox(150, 5, 40, 'plank'); bench.position.set(plw / 2 - 110, 92, -pld / 2 + 40); porch.add(bench); for (const dx of [-60, 60]) { const lg = pbox(5, 40, 34, P.charcoal); lg.position.set(plw / 2 - 110 + dx, 54, -pld / 2 + 40); porch.add(lg); }
    mergeStatic(porch); porch.position.set(px, 0, pz); root.add(porch);
    if (o.lived) withKit(() => { for (const [name, x, z, turn, sc] of [['lounge', -plw * .1, 20, 2.7, .9], ['lounge', plw * .12, 40, -2.5, .9], ['side_table', plw * .01, 70, 0, .75], ['planter', plw * .4, pld * .3, 0, .8], ['plant_tall', -plw * .42, -pld * .28, 0, .7]]) { const k = kitPiece(name, sc); if (!k) continue; k.position.set(x, 54, z); k.rotation.y = turn; porch.add(k); } });
  }
  return { root, mods, plinths, porch };
}

// ---- the furniture: each room's pieces [piece, x, z, turn (rad), y above the floor, scale]; cm in the module's frame
const FURNISH = {
  living: [['rug_living', -250, 30], ['sofa', -250, -118], ['coffee_table', -250, 30, Math.PI / 2], ['lounge', -60, 70, -2.3], ['ottoman', -450, 60, .3], ['side_table', -420, -130], ['vase', -420, -130, 0, 55],
    ['plant_tall', -545, -140], ['pillows', -250, -110, 0, 44, .8], ['dining_table', 300, -10], ['dining_chair', 240, -85], ['dining_chair', 300, -85], ['dining_chair', 360, -85],
    ['dining_chair', 240, 65, Math.PI], ['dining_chair', 300, 65, Math.PI], ['dining_chair', 360, 65, Math.PI], ['pendant', 300, -10, 0, 150], ['vase', 300, -10, 0, 75, .7], ['plant_small', 535, 150]],
  kitchen: [['kitchen', 130, -160], ['fridge', 330, -158], ['island', 110, 20], ['bar_stool', 50, 95], ['bar_stool', 110, 95], ['bar_stool', 170, 95], ['bath', 560, -140, -Math.PI / 2], ['plant_small', -20, -165, 0, 90, .6]],
  bedroom: [['rug_bed', -210, 10], ['bed', -210, -85], ['side_table', -340, -160, 0, 0, .8], ['side_table', -80, -160, 0, 0, .8], ['vase', -340, -160, 0, 44, .6], ['wardrobe', 340, -160], ['desk', 80, 150, Math.PI], ['dining_chair', 80, 95],
    ['lounge', -440, 90, 2.2], ['plant_tall', 480, 120, 0, 0, .9], ['shelves', -500, -100], ['books', -500, -100, 0, 100, .6]],
  study: [['rug_bed', -150, 0], ['desk', -250, -150], ['dining_chair', -250, -100, Math.PI], ['shelves', -540, 0, Math.PI / 2], ['books', -540, 0, Math.PI / 2, 100, .6], ['lounge', 200, 60, -2.4], ['ottoman', 300, -40], ['plant_tall', 520, -150], ['bed', 330, -80, 0, 0, .9]],
  bath: [['bath', 0, -60], ['plant_small', 220, 120]],
  bath_s: [['bath', -230, -150], ['plant_small', -260, 120, 0, 0, .8]],
  kitchen_s: [['kitchen', -100, -160], ['fridge', 130, -158], ['island', -190, 10, 0, 0, .8], ['bar_stool', -245, 85], ['bar_stool', -175, 85], ['plant_small', 240, -150, 0, 90, .6]],
  bedroom_s: [['rug_bed', -60, 10], ['bed', -60, -85], ['side_table', -190, -160, 0, 0, .8], ['side_table', 70, -160, 0, 0, .8], ['vase', -190, -160, 0, 44, .6], ['wardrobe', 200, -160], ['plant_tall', 230, 120, 0, 0, .9]],
  porch: [['lounge', -120, 0, 2.6], ['side_table', 0, 30, 0, 0, .8], ['planter', 160, -100], ['plant_tall', -230, -110, 0, 0, .8]],
};
const KIT_COL = { skin_a: '#e0b899', skin_b: '#96694d', skin_c: '#c7946f', hair_a: '#564438', hair_b: '#96683f', hair_c: '#3a332e', vest: '#d99553', band: '#f6efdf', helmet: '#f9f5ea', shirt_a: '#98a0a5', shirt_b: '#c4bdad', work: '#666b72', denim: '#6d7d92', chino: '#c4b294', top_cream: '#efe6d4', top_rust: '#b97250', top_sage: '#9aa68c', foliage_l: '#84975c', foliage_m: '#687d47', foliage_d: '#4b6238', conifer: '#5d7550', conifer_d: '#465d3d', trunk: '#75604a', carpaint: '#bdbbb5', carpaint2: '#8f9499', grass: '#a6a86c', blade: '#7c8e6e', stone: '#d2ccbf', cab: '#f7f5f0', chassis: '#8f8b84', tank: '#dedbd4', tyre: '#6b6761', rim: '#e9e6df', trailer: '#b9b5ad', deck: '#e0ceaf', tint: '#a9b4b5', board: '#f1ece1', beacon: '#d9a658', linen: '#e6dfd2', sand: P.sand, white: P.white, birch: P.birch, oak: '#b99670', walnut: '#8a6a4c', charcoal: P.charcoal, steel: '#a3a29d', concrete: P.concrete, sage: P.sage, foliage: P.foliageDeep, terra: P.terra, rubber: '#33312f', black: '#2f2e2c', cream: '#ebe5d8', mast: '#efece6', jib: '#efece6', cable: '#5d5a56' };
function kitMat(name) {
  const n = String(name || '').replace(/\.\d+$/, '');
  if (n === 'glass') return FH.kitGlass ??= mat('#d4dcdc', { transparent: true, opacity: .3, depthWrite: false });
  if (n === 'lamp') return FH.kitLamp ??= glowMat('#fff0d2', .55);
  return mat(KIT_COL[n] ?? P.clay, { rough: .95 });
}
/** The kit's pieces by name, once its file has landed (cb at once when it has). */
function withKit(cb) {
  if (FH.kit) { cb(FH.kit); return; }
  FH.waiters.push(cb);
  if (FH.asked) return;
  FH.asked = true;
  MODELS.track(new Promise(done => {
    MODELS.load(ASSETS + 'models/kit.glb', m => {
      m.traverse(o => { if (o.isMesh) { o.userData.kitName = String(o.material?.name || '').replace(/\.\d+$/, ''); o.material = kitMat(o.userData.kitName); o.castShadow = true; o.receiveShadow = true; if (o.material.transparent) { o.castShadow = false; o.userData.noAO = true; } } });
      FH.kit = {}; for (const c of [...m.children]) { FH.kit[c.name] = c; c.visible = false; }
      const w = FH.waiters.splice(0); for (const f of w) { try { f(FH.kit); } catch (e) { console.warn('Fieldhouse kit:', e); } }
      done();
    });
  }));
}
/** A piece of the kit as a fresh copy (its meshes shared), in cm. */
function kitPiece(name, scale) {
  const src = FH.kit?.[name]; if (!src) return null;
  const o = src.clone(true); o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(100 * (scale ?? 1)); o.visible = true; return o;
}
function furnish(room) {
  const r = room.userData.room, list = (room.userData.short && FURNISH[r + '_s']) || FURNISH[r] || [];
  for (const [name, x, z, turn, yy, sc] of [...list, ...(room.userData.stair && room.userData.short ? [['stair', 104, 152]] : [])]) { const o = kitPiece(name, sc); if (!o) continue; o.position.set(x, 26 + (yy ?? 0), z); o.rotation.y = turn ?? 0; room.add(o); }
}
/**
 * Planted things from the kit, placed when its file lands: list of [piece, x, z, scale, turn, y]. Each is kept in
 * S.plants (with a phase) so a part may sway them a little on its clock; o.sway false leaves a kind still (shrubs, cars).
 */
function plantAt(g, list, S) {
  withKit(() => { for (const [name, x, z, sc, turn, y] of list) { const o = kitPiece(name, sc ?? 1); if (!o) continue; o.position.set(x, y ?? 0, z); o.rotation.y = turn ?? 0; if (/^(tree|conifer)/.test(name)) { const hold = lod(new THREE.Group(), 1e9, 1300); hold.add(o); g.add(hold); if (S) (S.plants ??= []).push({ o, ph: x * .013 + z * .007 }); } else g.add(o); } });   // (trees stay out of the close-ups: a crown would fill a detail's frame)
}
/** The plants' sway at time t (s): a slow lean of a degree, each at its own phase. */
function sway(S, t) { for (const pl of S.plants ?? []) { pl.o.rotation.z = .011 * Math.sin(t * .9 + pl.ph); pl.o.rotation.x = .008 * Math.sin(t * .7 + pl.ph * 1.7); } }
/** A piece drawn pale (a crane, a machine beside the house): its own tones lifted toward the paper. */
const GHOST = { glass: '#e3e8e7', rubber: '#8d8982', charcoal: '#bdb8ae', steel: '#f1eee7', concrete: '#e9e5dc', terra: P.terra, oak: '#e6d9c2', lamp: '#f6f1e6', white: '#f8f6f1', mast: '#ddd8cd', jib: '#ddd8cd', cable: '#8d8982' };
function ghost(o, cast) { o.traverse(m => { if (m.isMesh) { m.material = mat(GHOST[m.userData.kitName] ?? '#f4f1ea', { rough: 1 }); m.castShadow = !!cast; } }); return o; }

// ---- the ground of a drawing: contour lines over its panel of the sheet (turned 45° so its edges run with the
// sheet's, fading out toward them), pads cut out of them (world-square rectangles [x, z, w, d] in the drawing's own
// cm), gravel on each pad
function groundOf(o) {
  o = o || {}; const g = new THREE.Group(), [W, Hs] = LAYOUT.panel, w = W, d = Hs * 2, c = Math.SQRT1_2;
  // a point of the drawing (x, z) in the turned decal's own (u along the sheet's right, v along its down)
  const uv = (x, z) => [(x - z) * c, (x + z) * c];
  const polys = (o.pads ?? []).map(([x, z, pw, pd]) => { const a = pw / 2 + 20, b = pd / 2 + 20; return [[x - a, z - b], [x + a, z - b], [x + a, z + b], [x - a, z + b]].map(([X, Z]) => uv(X, Z)); });
  const ct = contours(w, d, { hills: o.hills, step: o.step ?? .22, polys, tilt: o.tilt ?? 1.1, ppu: o.ppu });
  ct.rotation.y = Math.PI / 4; g.add(lod(ct, 1e9, 1500));
  for (const [x, z, pw, pd, seed] of o.pads ?? []) { const s = o.lawn ? lawn(pw, pd, seed ?? 5) : stipple(pw, pd, { y: .4, dots: 520, seed: seed ?? 5 }); s.position.x += x; s.position.z += z; g.add(s); }
  return g;
}
/** A lawn: a soft rounded patch of pale green, flecked, lying on the paper (refs/1-neighbourhood, sheet-a's Live). */
function lawn(w, d, seed) {
  const r = rng(seed * 13 + 1);
  // (no slope offset on the print: seen at 30° it would draw the lawn over anything under ~11 cm on it, a bed, a stone)
  const lw = decal(w + 260, d + 260, (c, W, D) => {
    const cx = W / 2, cy = D / 2, n = 28, pts = [];
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, k = .86 + r() * .14; pts.push([cx + Math.cos(a) * W / 2 * k, cy + Math.sin(a) * D / 2 * k]); }
    c.beginPath(); pts.forEach(([x, y], i) => { const [px, py] = pts[(i + n - 1) % n]; i ? c.quadraticCurveTo(px, py, (x + px) / 2, (y + py) / 2) : c.moveTo(x, y); }); c.closePath();
    c.fillStyle = 'rgba(170, 182, 132, .86)'; c.fill(); c.lineWidth = 2.2; c.strokeStyle = 'rgba(104, 122, 78, .5)'; c.stroke();
    c.fillStyle = 'rgba(96, 120, 70, .26)'; for (let i = 0; i < W * D / 900; i++) { const x = r() * W, y = r() * D; c.fillRect(x, y, 2, 2); }
  }, { ppu: .9, y: .3, order: 1, lit: false });
  lw.material.polygonOffset = false; return lw;
}
/** Paper-white ink trees and white figures at [x, z, h, kind, seed] / [x, z, turn, pose]. */
// (modelled trees from the Blender kit since the opening's reference: round and bare kinds a broadleaf, pines a conifer,
// each by its seed; hAt: the ground's height under one, on a slope)
function treesAt(g, list, S, hAt) { plantAt(g, list.map(([x, z, h, kind, seed]) => { const sd = Math.abs(Math.round(seed ?? x + z)), pine = kind === 'pine'; return [pine ? ['conifer_a', 'conifer_b'][sd % 2] : ['tree_a', 'tree_b', 'tree_c'][sd % 3], x, z, h / (pine ? 760 : 700) * (kind === 'bare' ? .85 : 1), sd * 1.7, hAt ? hAt(x, z) : 0]; }), S ?? (g.userData.plantS ??= {})); }
/** People from the Blender kit (2026-12-01, in place of the look's white pins), standing where they are put: a list of
 * [piece, x, z, turn (0 looks along +x), y]; kept out of the close-ups. Returns their holders, in order. */
function peopleAt(g, list, o) {
  return list.map(([name, x, z, turn, y]) => { const h = new THREE.Group(); h.name = 'person'; h.position.set(x, y ?? 0, z); h.rotation.y = turn ?? 0; g.add(o?.near ? h : lod(h, 1e9, o?.min ?? 1400)); withKit(() => { const q = kitPiece(name, 1); if (q) h.add(q); }); return h; });
}
/** An underdamped spring's answer to a step, 0 → 1 with its overshoot (z damping, w rad/s). */
const stepR = (t, z, w) => t <= 0 ? 0 : 1 - Math.exp(-z * t) * (Math.cos(w * t) + z / w * Math.sin(w * t));
/** The angle on the sheet of a way along the ground (dx, dz), turned so words along it read left to right. */
function wayAngle(dx, dz) { const sx = (dx - dz) / SQ2, sy = (dx + dz) / (2 * SQ2); return sx >= 0 ? Math.atan2(-sy, sx) : Math.atan2(sy, -sx); }
/** The angle on the sheet of the drawing's -z (a row of modules, a line of stations): lettering turned to run along it. */
const ALONG_Z = Math.atan2(.35355, .70711);
/** The player eases a move between its keys by a smoothstep: its inverse, so a loop's value runs in true time. */
const unsmooth = (u) => .5 - Math.sin(Math.asin(1 - 2 * Math.max(0, Math.min(1, u))) / 3);
/** A channel's stop index from a knob's value (0 → 1 over n stops), and how far it is between two. */
const stopOf = (v, n) => Math.max(0, Math.min(n - 1, (v ?? 0) * (n - 1)));
// ==== the part's own code follows

// ==== 04 SET: crane day on the site (showcases/homes/PLAN.md). The client's home (preset, cladding, roof: the Design
// knobs) is set in one day by a 120-ton all-terrain mobile crane standing on its outriggers on steel mats: each module
// arrives on its low-bed (on a tracked crawler at a steep site), the crane picks it (18 minutes a pick), slews, luffs and
// telescopes its boom out and lowers it onto its saddles on helical piers; the truck pulls away and the next one comes.
// Then the crew bolts the modules together (tie plates every 24 in along each marriage wall), the roof is locked (a gable
// that rode hinged flat is raised on its hinges; a flat roof's seams are welded), and the utilities meet at one manifold
// under the bath core. Everything is a function of the hour (08:00 → 16:00), so dragging the day line scrubs the whole
// site, and the sun swings with it (TUNE.keyYaw). In cm; the drawing lies at LAYOUT.set on the sheet.
// Channels: preset, clad, roof (the home), access (the kind of site: 0 open lot, 1/3 wooded, 2/3 steep, 1 low bridge),
// hour (the day line, 08:00 → 16:00), auto (the step's idle move: ≥ 1 the day plays itself), gap (the joint opened), hl
// (a hotspot's piece: 1 the piers, 2 the marriage wall's seam, 3 the utility umbilical).
// Anchors: crane, hook, truck, home, joint, day-a, day-b, day-now, next, pin-pier, pin-seam, pin-umb, joint-pin, j-*, gap-a, gap-b.
const O = LAYOUT.panels.set;
const MC = { at: [-1750, 0, -250], yaw: Math.PI / 2, slew: [-220, 200], pivot: [-170, 245], ramFoot: [70, 95], ramTop: 460, boom: [[1150, 105], [1100, 88], [1060, 74], [1020, 62]], outX: [455, -560], lap: 140 };
// the truck: where its wheels stand (cm, from showcases/homes/blender/kit.py's TRUCK)
const TD = { steer: { x: 375, z: 102, r: 52 }, drive: { x: [30, -105], z: 92, r: 52 }, trail: { x: [-1220, -1350, -1480], z: 98, r: 40 }, cabPivot: [505, 110], bogie: -1350, deck: 116, load: -975 };
// its route (the kingpin's path, x and z), where it stops
const ROUTE = [[-4600, 1720], [-3300, 1560], [-2000, 1380], [-600, 1200], [600, 1150], [1600, 900], [2400, 100], [3000, -1100], [3500, -2600]], STOP = [-600, 1200];
// a visit in hours about its lift: comes in from L − .35, parked from L − .2 to L + .15, gone by L + .35
const VISIT = [.35, .2, .15, .35];
const T_IN = 9, T_BRAKE = 3.2, T_OUT = 7, T_ACC = 4.5;        // seconds of the truck's own time: in (cruise, brake), out (pull away, cruise)
const DAY = [8, 16];
// the day's milestones (hours): the picks from 08:30 every 45 min (18 min each); bolt-up; the roof; the utilities
const PICK0 = 8.25, PICK_GAP = .75, PICK = .3, BOLT = [11.75, 12.5], ROOF = [12.75, 13.5], UTIL = [15.5, 15.9];
const JD = { at: [1750, 0, -700] };                         // DETAIL A, the module joint: where it stands
const JS = { at: [699, 0, -1268], end: [317, 0, -887] };    // the joint's station on clear ground right of the house; where its leader ends (by its circle)

function build(p) {
  const root = new THREE.Group(), g = new THREE.Group(), anchors = {}, S = { key: '', lifts: [], last: '', seated: -1, prevH: 0 };
  root.userData.anchors = anchors; root.userData.state = S; g.position.set(O[0], 0, O[1]); root.add(g); S.g = g; stageOf(g, O[0], O[1]);
  // ---- the ground: contours with the pads cut out (the home's, the crane's), gravel on them
  g.add(groundOf({ pads: [[0, 0, 2000, 1700, 5], [MC.at[0], MC.at[2], 900, 1800, 6]], hills: [[-2400, -2600, 2400, 6], [2800, 1600, 2200, 4.5], [800, -3900, 1500, 3], [-2600, 3600, 1300, 2.5]], step: .2, tilt: 1.2 }));
  treesAt(g, [[-200, -2100, 700, 'round', 2], [-3600, 1100, 640, 'round', 3], [-2900, 2500, 520, 'bare', 4], [2000, 100, 480, 'bare', 8]]);
  peopleAt(g, [['worker_d', -700, 640, .6], ['worker_b', 640, 640, 2.4], ['worker_a', -1050, 1000, .9]]);
  // the wooded site's pines round the pad (shown for that site): behind and beside it, never over the day line or the
  // next stage's mark
  S.woods = new THREE.Group(); { const list = [[-2000, -1400, 760], [-1930, -1100, 680], [-2040, -850, 820], [3050, -800, 780], [3250, -650, 660], [2900, -1000, 720], [2600, -1250, 600]].map(([sx, sy, h], i) => [...onSheet(sx, sy), h, 'pine', i + 3]); treesAt(S.woods, list); } g.add(S.woods); S.woods.visible = false;
  // ---- the drafting marks: the home's length along its front, its height up the side
  const terra = { col: P.terra, w: 1.1, opacity: .95 }, L = 1200, zf = 950;
  g.add(solidLines([[-L / 2, 2, zf], [L / 2, 2, zf], [-L / 2, 2, 470], [-L / 2, 2, zf + 60], [L / 2, 2, 470], [L / 2, 2, zf + 60], ...slash(-L / 2, 2, zf), ...slash(L / 2, 2, zf)], terra));
  // ---- the route, as the sheets draw movement: dashes and arrowheads
  S.route = new THREE.CatmullRomCurve3(ROUTE.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal', .5); S.routeLen = S.route.getLength();
  { let best = 0, bd = 1e9; for (let i = 0; i <= 800; i++) { const q = S.route.getPointAt(i / 800), d = Math.hypot(q.x - STOP[0], q.z - STOP[1]); if (d < bd) { bd = d; best = i / 800; } } S.s1 = best * S.routeLen; }
  { const seg = []; for (let i = 0; i < 260; i++) { const a = S.route.getPointAt(.1 + i / 260 * .8), b = S.route.getPointAt(.1 + (i + 1) / 260 * .8); seg.push([a.x, 3, a.z], [b.x, 3, b.z]); }
    g.add(dotted(seg, { col: P.terra, w: 1.1, dash: 34, gap: 30, opacity: .5 }));
    for (const u of [.25, .75]) { const q = S.route.getPointAt(u), d = S.route.getTangentAt(u); g.add(arrowHead([q.x, 5, q.z], [d.x, d.z])); } }
  // ---- the day line: a dimension line printed along the foot of the drawing (the handle runs on it)
  const dayA = onSheet(-3200, 1180), dayB = onSheet(900, 1180);
  S.day = [[dayA[0], 0, dayA[1]], [dayB[0], 0, dayB[1]]];
  // ---- the crane's steel mats under its outriggers, laid before 08:00
  { const mats = new THREE.Group(), mm = FH.craneMat ??= mat('#9a958c'); const c = Math.cos(MC.yaw), s = Math.sin(MC.yaw);
    for (const x of MC.outX) for (const sy of [-1, 1]) { const lx = x, lz = sy * 650, m = pbox(240, 12, 240, mm); m.position.set(MC.at[0] + lx * c + lz * s, 0, MC.at[2] - lx * s + lz * c); m.rotation.y = MC.yaw; mats.add(m); }
    mergeStatic(mats); g.add(mats); }
  // ---- DETAIL A, the module joint, drawn full size on its own stand beside the site: the corner of a module below (its
  // wall, the roof's rim and membrane on it) and of the module that sits on it (its floor cassette, its cladding); between
  // them the steel plate and its bolts across the seam, the gasket along it, a service pipe coupled through. The close-up
  // opens it (gap): the upper corner lifts off the plate.
  {
    const J = JD.at, d = new THREE.Group(), up = new THREE.Group(), steel = FH.jointSteel ??= mat('#6d6a66'), rubber = FH.jointRubber ??= mat('#34312e'), copper = FH.jointCopper ??= mat('#b5734a');
    const stand = texBox(230, 12, 230, 'concrete'); stand.position.set(J[0], 0, J[2]); d.add(stand);
    const low = new THREE.Group();
    low.add(Object.assign(texBox(160, 104, 160, 'birch'), {}));                                   // the lower wall's cladding (outside)
    const pl = texBox(150, 104, 150, 'plaster'); pl.position.set(-6, 0, -6); low.add(pl);
    const rim = pbox(164, 20, 164, FH.rimMat); rim.position.y = 104; low.add(rim);
    const mem = texBox(140, 2, 140, 'membrane'); mem.position.set(-8, 124, -8); low.add(mem);
    low.position.set(J[0], 16, J[2]); mergeStatic(low); d.add(low);
    const fl = pbox(164, 24, 164, FH.floorEdge ??= mat(P.birchDeep)); fl.position.y = 0; up.add(fl);
    const cl = pbox(160, 90, 160, FH.sageWall ??= mat(P.sage)); cl.position.y = 24; up.add(cl);
    for (let i = 0; i < 6; i++) { const b = pbox(4, 90, 2.5, FH.battenMat ??= mat(P.sageDeep)); b.position.set(-80 + 14 + i * 28, 24, 81); up.add(b); }
    const pipeUp = rod([84, -2, -30], [84, 80, -30], 4, copper); up.add(pipeUp);
    up.position.set(J[0], 140, J[2]); mergeStatic(up); d.add(up); S.jUp = up;
    // the plate, its bolts and washers; the gasket; the lower pipe and its coupling (they stay on the module below)
    const plate = pbox(70, 60, 3, steel); plate.position.set(J[0] + 60, 120, J[2] + 82); d.add(plate);
    for (const [bx, by] of [[-22, 10], [22, 10], [-22, 46], [22, 46]]) { const w = new THREE.Mesh(shared('washer', () => new THREE.CylinderGeometry(6, 6, 1.5, 16).rotateX(Math.PI / 2)), steel); w.position.set(J[0] + 60 + bx, 120 + by, J[2] + 84.5); d.add(w); const b = new THREE.Mesh(shared('bolt', () => new THREE.CylinderGeometry(4, 4, 5, 6).rotateX(Math.PI / 2)), steel); b.position.set(J[0] + 60 + bx, 120 + by, J[2] + 87); d.add(b); }
    // the gasket: a strip along the lower module's top rim, proud of its two faces in view (so a line of it shows at the
    // seam once closed), in a colour that reads against the charcoal rim and the steel; on the front it stops at the plate
    const gasket = FH.jointGasket ??= mat(P.mustardDeep);
    const gf = pbox(104, 8, 12, gasket); gf.position.set(J[0] - 30, 136, J[2] + 82); d.add(gf);
    const gr = pbox(12, 8, 156, gasket); gr.position.set(J[0] + 82, 136, J[2] - 2); d.add(gr);
    void rubber;
    d.add(rod([J[0] + 84, 40, J[2] - 30], [J[0] + 84, 138, J[2] - 30], 4, copper)); const ring = pbox(14, 9, 14, steel); ring.position.set(J[0] + 84, 133, J[2] - 30); d.add(ring);
    g.add(lod(d, 2300));
    const title = lettering([{ text: 'DETAIL A', px: 13, weight: 700, col: P.terra, track: .24 }, { text: 'MODULE JOINT · SCALE 1:5', px: 11, weight: 600, col: '#6b645a', track: .16 }], { scale: 1.25, align: 'center' });
    const tq = faceAt([J[0], 0, J[2]], 0, -95); title.position.set(tq[0], tq[1], tq[2]); g.add(title); lod(title, 2600);
  }
  // ---- the home's joint station stands on clear ground right of the house (JS.at), with a short leader from the seam
  // between its modules (a ring on the seam, dashes to the station's circle); drawn over the house, shown while the
  // station is (once an upper module is set), on the stage close up only
  { const ld = S.jLead = new THREE.Group(), near = new THREE.Group(), lineCol = P.terra;
    const line = dotted([[0, 0, 0], [0, 1, 0]], { col: lineCol, w: 1.6, dash: 30, gap: 16, opacity: 1 });
    const ringPts = []; for (let i = 0; i <= 28; i++) { const a = i / 28 * Math.PI * 2; ringPts.push(faceAt([0, 0, 0], Math.cos(a) * 30, Math.sin(a) * 30)); }
    const ring = solidLines(segs(ringPts), { col: lineCol, w: 1.6, opacity: 1 });
    const dot = new THREE.Mesh(shared('jlead-dot', () => new THREE.CircleGeometry(30, 28)), new THREE.MeshBasicMaterial({ color: P.paper, depthTest: false, transparent: true, opacity: .95 }));
    dot.lookAt(TOWARD); dot.userData.noInk = true;
    // (the line, then the paper dot over its end, then the ring round the dot)
    [line, dot, ring].forEach((o, i) => { o.renderOrder = 30 + i; o.material.depthTest = false; ld.add(o); });
    // (lod shows and hides the outer group by the view's span; the leader's own showing is the inner one's)
    ld.userData = { line, mark: [ring, dot] }; ld.visible = false; near.add(ld); g.add(lod(near, 9000)); }
  // ---- the crane (its parts from the kit) and the truck, when the kit's file lands; the home now
  S.hook = new THREE.Group(); g.add(S.hook);
  S.cables = solidLines([[0, 0, 0], [0, 1, 0]], { col: '#4a4744', w: 1.4, opacity: .95 }); g.add(S.cables);
  S.extras = new THREE.Group(); g.add(S.extras);
  // a steep site's transfer apron at the pad's edge, where the tracked transporter brings each module
  S.apron = new THREE.Group(); { const ap = texBox(1500, 6, 700, 'concrete'); ap.material = FH.apronMat ??= mat('#d6cdbd'); ap.position.set(-1500, 0, 1050); S.apron.add(ap); const seg = []; for (let i = 0; i <= 10; i++) seg.push([-2250 + i * 150, 7, 700], [-2250 + i * 150 + 60, 7, 1400]); S.apron.add(solidLines(seg, { col: P.terra, w: 1, opacity: .5 })); } S.apron.visible = false; g.add(S.apron);
  // the staging the kind of site asks for, lettered by the crane's mats; a steep site's transfer apron at the pad's edge
  withKit(() => {
    const k = (n) => { const o = kitPiece(n); o.traverse(m => { if (m.isMesh) m.castShadow = true; }); return o; };
    const c = S.crane = { root: new THREE.Group(), turret: new THREE.Group(), boom: new THREE.Group(), secs: [], ram: null, rod: null, hook: null };
    c.root.position.set(...MC.at); c.root.rotation.y = MC.yaw;
    c.root.add(k('mc_carrier'));
    for (const x of MC.outX) for (const sy of [-1, 1]) { const o = k('mc_out'); o.position.set(x, 0, -sy * 100); o.rotation.y = sy > 0 ? 0 : Math.PI; const hold = new THREE.Group(); hold.add(o); o.position.set(0, 0, 0); hold.position.set(x, 0, -sy * 100); hold.rotation.y = sy > 0 ? 0 : Math.PI; o.position.z = -220; c.root.add(hold); }
    c.turret.position.set(MC.slew[0], MC.slew[1], 0); c.turret.add(k('mc_turret')); c.root.add(c.turret);
    c.boom.position.set(MC.pivot[0], MC.pivot[1], 0); c.turret.add(c.boom);
    for (let i = 0; i < MC.boom.length; i++) { const sct = k(`mc_boom${i}`); c.boom.add(sct); c.secs.push(sct); }
    c.ram = k('mc_ram'); c.rod = k('mc_rod'); c.turret.add(c.ram, c.rod);
    c.hook = k('mc_hook'); S.hook.add(c.hook);
    g.add(c.root);
    S.truck = truckRig(); if (S.truck) g.add(S.truck.root);
    const cr = kitPiece('crawler'); if (cr) { S.crawler = new THREE.Group(); S.crawler.add(cr); S.crawler.visible = false; g.add(S.crawler); }
    S.key = '';   // the home's lifts are laid again with the truck there
  });
  return root;
}

// ---- the home and its lifts: the modules (ground first, then up, each in its letter's order), the piers they set on
function lay(S, ch) {
  const pi = Math.round(stopOf(ch.preset, 4)), ci = Math.round(stopOf(ch.clad, 4)), ri = Math.round(stopOf(ch.roof, 2)), key = `${pi}|${ci}|${ri}|${S.truck ? 1 : 0}`;
  if (key === S.key) return;
  S.key = key; S.seated = -1;
  for (const it of S.lifts) it.obj.parent?.remove(it.obj);
  S.home?.root.parent?.remove(S.home.root);
  S.extras.clear();
  const spec = homeSpec(pi, ci, ri), home = S.home = homeOf(spec, { near: 5600 });
  S.g.add(home.root);
  // the plinths give way to helical piers: a steel post on each, a saddle on top with its locating pin
  S.piers = new THREE.Group(); S.pierMats = [];
  const pm = FH.pierSteel ??= mat('#8f8b84', { own: true }), sm = FH.pierSaddle ??= mat('#5d5a56', { own: true }); S.pierMats = [pm, sm];
  for (const pl of home.plinths) pl.visible = false;
  for (const m of home.mods) if (m.userData.rest[1] < 100) {
    const [Lm, , Wm] = m.userData.spec.size, [rx, , rz] = m.userData.rest;
    for (const sz of [-1, 1]) for (let i = 0; i <= Math.round(Lm / 300); i++) {
      const x = rx - Lm / 2 + 40 + i * (Lm - 80) / Math.round(Lm / 300), z = rz + sz * (Wm / 2 - 30);
      const post = pbox(16, B - 6, 16, pm); post.position.set(x, 0, z); S.piers.add(post);
      const sd = pbox(44, 6, 36, sm); sd.position.set(x, B - 6, z); S.piers.add(sd);
    }
  }
  S.extras.add(S.piers);
  const lifts = [];
  for (const m of [...home.mods].sort((a, b) => a.userData.rest[1] - b.userData.rest[1] || (a.userData.spec.id < b.userData.spec.id ? -1 : 1))) {
    const [Lm, Hm, Wm] = m.userData.spec.size;
    m.parent.remove(m); S.g.add(m);
    lifts.push({ obj: m, rest: m.userData.rest, size: [Lm, Hm + 20, Wm], kind: 'module', name: m.userData.spec.room });
  }
  // straps round each load (shown while it is on the truck); a gable rides folded flat on its module until the roof is locked
  for (const it of lifts) {
    // the road's wrap (open sides and all) and three straps over it, round the outside only
    const st = new THREE.Group(); st.name = 'straps'; const [Lm, Hh, Wm] = it.size, sm = FH.strap ??= mat(P.terra);
    const film = texBox(Lm + 20, Hh + 16, Wm + 20, 'film'); film.position.y = -6; film.material = FH.filmMat ??= new THREE.MeshStandardMaterial({ color: '#ffffff', map: tex('film'), roughness: .5, transparent: true, opacity: .62, depthWrite: false }); film.castShadow = false; film.userData.noInk = true; st.add(film);
    for (const f of [-.35, 0, .35]) { const x = Lm * f; for (const z of [-Wm / 2 - 12, Wm / 2 + 12]) { const s = pbox(6, Hh + 14, 3, sm); s.position.set(x, -6, z); st.add(s); } const t = pbox(6, 3, Wm + 26, sm); t.position.set(x, Hh + 8, 0); st.add(t); }
    st.visible = false; it.obj.add(st); it.straps = st;
  }
  lifts.forEach((it, i) => { it.L = PICK0 + i * PICK_GAP; });
  S.lifts = lifts; S.gable = ri > 0;
  // the bolt-up's tie plates along every marriage wall (where two modules meet), shown one after another
  S.ties = []; const tieM = FH.tieMat ??= mat('#4a4744');
  for (let i = 0; i < lifts.length; i++) for (let j = i + 1; j < lifts.length; j++) {
    const a = lifts[i], b = lifts[j]; if (Math.abs(a.rest[1] - b.rest[1]) > 10) continue;
    const za = a.rest[2], zb = b.rest[2], xa0 = a.rest[0] - a.size[0] / 2, xa1 = a.rest[0] + a.size[0] / 2, xb0 = b.rest[0] - b.size[0] / 2, xb1 = b.rest[0] + b.size[0] / 2;
    if (Math.abs(Math.abs(za - zb) - 420) < 5) { const z = (za + zb) / 2, x0 = Math.max(xa0, xb0), x1 = Math.min(xa1, xb1); if (x1 - x0 < 100) continue; for (let x = x0 + 30; x < x1 - 20; x += 61) { const t = pbox(22, 8, 4, tieM); t.position.set(x, a.rest[1] + Hm(a.obj) + 22, z); t.visible = false; S.extras.add(t); S.ties.push(t); } }
    if (Math.abs(za - zb) < 5) { const x = Math.abs(xa1 - xb0) < 5 ? xa1 : Math.abs(xb1 - xa0) < 5 ? xb1 : null; if (x === null) continue; for (let z = za - a.size[2] / 2 + 30; z < za + a.size[2] / 2 - 20; z += 61) { const t = pbox(4, 8, 22, tieM); t.position.set(x, a.rest[1] + Hm(a.obj) + 22, z); t.visible = false; S.extras.add(t); S.ties.push(t); } }
  }
  // the roof's seams on a flat home, welded across the top modules' joints; the gable's hinge
  const top = Math.max(...lifts.map(it => it.rest[1])), tops = lifts.filter(it => it.rest[1] === top);
  S.seams = []; for (const it of tops) { const [x, y, z] = it.rest, [Lm, , Wm] = it.size, yy = y + H0 + 23; S.seams.push([[x - Lm / 2 + 10, yy, z - Wm / 2 + 8], [x + Lm / 2 - 10, yy, z - Wm / 2 + 8]], [[x - Lm / 2 + 10, yy, z + Wm / 2 - 8], [x + Lm / 2 - 10, yy, z + Wm / 2 - 8]]); }
  S.seamLine = solidLines([[0, 0, 0], [0, 1, 0]], { col: P.terra, w: 3.6, opacity: 1 }); S.extras.add(S.seamLine);
  // the umbilical: a trench from the pad's edge to the manifold under the bath core, and its junction box
  const bath = lifts.find(it => it.name === 'bath') ?? lifts[0], [bx, , bz] = bath.rest;
  S.umbAt = [bx + 120, 14, bz + 60];
  S.trench = dotted([[bx + 120, 3, bz + 60], [-1250, 3, bz + 60], [-1250, 3, bz + 60], [-1250, 3, 1100]], { col: P.terra, w: 1.6, dash: 26, gap: 14, opacity: 1 }); S.trench.visible = false; S.extras.add(S.trench);
  S.umbBox = new THREE.Mesh(shared('umb-box', () => new THREE.BoxGeometry(70, 26, 50).translate(0, 13, 0)), FH.umbMat ??= glowMat('#f2a23a', 0)); S.umbBox.position.set(...S.umbAt); S.extras.add(S.umbBox);
  S.umbGlow = glow('#ffb860', 520, 0); S.umbGlow.position.set(bx + 120, 30, bz + 60); S.extras.add(S.umbGlow);
}
function Hm(m) { return m.userData.spec.size[1]; }

// ---- the truck: tractor and trailer coupled at the kingpin, every wheel its own, the sprung bodies apart from the axles
function truckRig() {
  if (!FH.kit?.truck_chassis) return null;
  const root = new THREE.Group(); root.name = 'truck';
  const tractor = new THREE.Group(), body = new THREE.Group(), cab = new THREE.Group(), trailer = new THREE.Group(), tbody = new THREE.Group(), wheels = [], beacons = [];
  const piece = (name) => { const o = kitPiece(name); o.traverse(m => { if (m.isMesh && m.userData.kitName === 'beacon') beacons.push(m); }); return o; };
  const wheel = (parent, name, x, track, r, steer) => { for (const sz of [1, -1]) { const hold = new THREE.Group(), spin = piece(name); hold.position.set(x, r, sz * track); hold.rotation.y = sz > 0 ? 0 : Math.PI; hold.add(spin); parent.add(hold); wheels.push({ hold, spin, r, sz, steer: !!steer }); } };
  body.add(piece('truck_chassis'));
  const cp = new THREE.Group(); cp.position.set(TD.cabPivot[0], TD.cabPivot[1], 0); cab.position.set(-TD.cabPivot[0], -TD.cabPivot[1], 0); cab.add(piece('truck_cab')); cp.add(cab); body.add(cp);
  tractor.add(body); wheel(tractor, 'wheel_steer', TD.steer.x, TD.steer.z, TD.steer.r, true); for (const x of TD.drive.x) wheel(tractor, 'wheel_drive', x, TD.drive.z, TD.drive.r);
  const bp = new THREE.Group(); bp.position.set(TD.bogie, 0, 0); tbody.position.set(-TD.bogie, 0, 0); tbody.add(piece('truck_trailer'));
  bp.add(tbody); trailer.add(bp); for (const x of TD.trail.x) wheel(trailer, 'wheel_trailer', x, TD.trail.z, TD.trail.r);
  root.add(tractor, trailer);
  return { root, tractor, body, cp, trailer, bp, wheels, beacons };
}
const bump = (s) => .7 * Math.sin(s / 170) + .45 * Math.sin(s / 61 + 1.3);
/** The truck at its own time t (s) of a visit: in (cruise, brake), standing, out (pull away, cruise); where it is, how fast. */
function truckAt(S, t) {
  const R = S.truck, S1 = S.s1, S2 = S.routeLen - S1, tb = T_IN - T_BRAKE, v0 = S1 / (tb + T_BRAKE / 2), dec = v0 / T_BRAKE, acc = S2 / (T_ACC * T_ACC / 2 + T_ACC * (T_OUT - T_ACC));
  let s, v;
  if (t < tb) { s = v0 * t; v = v0; }
  else if (t < T_IN) { const q = t - tb; s = v0 * tb + v0 * q - dec * q * q / 2; v = v0 - dec * q; }
  else if (t < T_IN + .001) { s = S1; v = 0; }
  else { const q = t - T_IN - .001; if (q < T_ACC) { s = S1 + acc * q * q / 2; v = acc * q; } else { s = S1 + acc * T_ACC * T_ACC / 2 + acc * T_ACC * (q - T_ACC); v = acc * T_ACC; } }
  let aCh = 0, aCab = 0;
  for (const [t0, da] of [[tb, -dec], [T_IN, dec], [T_IN + .001, acc], [T_IN + .001 + T_ACC, -acc]]) { aCh += da * stepR(t - t0, 3.4, 9); aCab += da * stepR(t - t0, 2.1, 6.2); }
  const Lr = S.routeLen, at = (d) => S.route.getPointAt(Math.max(0, Math.min(1, (s + d) / Lr))), k = at(0), ahead = at(TD.steer.x), tail = at(TD.bogie);
  const head = Math.atan2(-(ahead.z - k.z), ahead.x - k.x), tHead = Math.atan2(-(k.z - tail.z), k.x - tail.x);
  // a steep site's loads come up on the crawler instead (one body along the way, its deck at 147 cm)
  if (S.useCrawler && S.crawler) {
    S.crawler.visible = true; S.crawler.position.set(k.x, 0, k.z); S.crawler.rotation.y = head; R.root.visible = false;
    return { deck: [k.x - 30 * Math.cos(head), 147, k.z + 30 * Math.sin(head)], yaw: head, v };
  }
  if (S.crawler) S.crawler.visible = false;
  R.tractor.position.set(k.x, 0, k.z); R.tractor.rotation.y = head; R.trailer.position.set(k.x, 0, k.z); R.trailer.rotation.y = tHead;
  const far = at(TD.steer.x * 2), steer = Math.atan2(-(far.z - ahead.z), far.x - ahead.x) - head;
  const live = Math.min(1, v / 300), hF = bump(s + TD.steer.x) * live, hR = bump(s - 40) * live, hT = bump(s + TD.bogie) * live;
  const kCh = .5 / 240 * Math.PI / 180, kCab = 1.5 / 240 * Math.PI / 180;
  R.body.position.y = (hF + hR) / 2; R.body.rotation.z = (hF - hR) / (TD.steer.x + 40) + kCh * aCh;
  R.cp.rotation.z = kCab * (aCab - aCh * .3); R.cp.position.y = TD.cabPivot[1] + (v < 1 ? .1 * Math.sin(t * 58) : 0);
  const lat = v * v * Math.sin(steer) / TD.steer.x, roll = Math.max(0, Math.min(1, Math.abs(lat) / 400)) * Math.sign(lat) * .02;
  R.cp.rotation.x = roll; R.bp.rotation.x = roll * .5;
  R.bp.position.y = hT; R.bp.rotation.z = (R.body.position.y + kCh * aCh * -30 - hT) / -TD.bogie;
  for (const w of R.wheels) { w.spin.rotation.z = -w.sz * s / w.r; if (w.steer) w.hold.rotation.y = (w.sz > 0 ? 0 : Math.PI) + steer; }
  for (const b of R.beacons) b.material = v > 5 && Math.sin(t * 9) > 0 ? (FH.beaconOn ??= glowMat('#f2a23a', 1.6)) : (FH.beaconOff ??= mat('#d9a658'));
  const c = Math.cos(tHead), sn = Math.sin(tHead);
  return { deck: [k.x + TD.load * c, TD.deck + hT, k.z - TD.load * sn], yaw: tHead, v };
}

/** A smooth 0 → 1 over [a, b]. */
const span = (h, a, b) => eio(Math.max(0, Math.min(1, (h - a) / (b - a))));

/** The crane posed to hold its hook over (x, z) at height hy: slewed, luffed and telescoped (the boom's head above the hook). */
function poseCrane(S, x, z, hy) {
  const c = S.crane; if (!c) return null;
  const cy = Math.cos(MC.yaw), sy = Math.sin(MC.yaw);
  // the slew axis in the drawing's frame
  const ax = MC.at[0] + MC.slew[0] * cy, az = MC.at[2] - MC.slew[0] * sy;
  const slew = Math.atan2(-(z - az), x - ax) - MC.yaw, r = Math.max(400, Math.hypot(x - ax, z - az));
  const headY = Math.max(hy + 380, 900), dx = r - MC.pivot[0] - 60, dy = headY - (MC.slew[1] + MC.pivot[1]);
  const Lb = Math.hypot(dx, dy), th = Math.atan2(dy, dx);
  c.turret.rotation.y = slew; c.boom.rotation.z = th;
  // the sections run out evenly from the base one's length to the whole boom's
  const secs = MC.boom, Lmin = secs[0][0] + 40, ext = Math.max(0, Lb - Lmin) / (secs.length - 1);
  // (each section's root where the one below lets it out)
  let o2 = 0; c.secs.forEach((sct, i) => { sct.position.set(o2, 0, 0); if (i < secs.length - 1) o2 += 30 + Math.min(Math.max(0, ext), secs[i][0] - MC.lap); });
  // the ram from its foot on the turret to its lug under the base section
  const foot = new THREE.Vector3(MC.ramFoot[0], MC.ramFoot[1], 0), lug = new THREE.Vector3(MC.pivot[0] + Math.cos(th) * MC.ramTop + Math.sin(th) * (secs[0][1] + 20), MC.pivot[1] + Math.sin(th) * MC.ramTop - Math.cos(th) * (secs[0][1] + 20), 0);
  const d = lug.clone().sub(foot), ang = Math.atan2(d.y, d.x), len = d.length();
  c.ram.position.copy(foot); c.ram.rotation.set(0, 0, ang); c.rod.position.set(foot.x + Math.cos(ang) * (len - 360), foot.y + Math.sin(ang) * (len - 360), 0); c.rod.rotation.set(0, 0, ang);
  // the head's sheave, in the drawing's frame
  const tipL = o2 + secs[secs.length - 1][0] + 55, hx = MC.pivot[0] + Math.cos(th) * tipL, hyy = MC.slew[1] + MC.pivot[1] + Math.sin(th) * tipL - 30;
  const wa = MC.yaw + slew; return [ax + Math.cos(wa) * hx, hyy, az - Math.sin(wa) * hx, slew];
}

function update(root, p, ch) {
  const S = root.userData.state, A = root.userData.anchors; if (!S) return;
  lay(S, ch);
  // the hour: the step's idle move plays the day (auto ≥ 1); else the day line's own, kept where the play left it
  const knobH = DAY[0] + (DAY[1] - DAY[0]) * (ch.hour ?? .5), auto = ch.auto ?? 0;
  if (S.prevKnob !== knobH) { S.prevKnob = knobH; S.held = null; }
  let h;
  if (auto >= 1) { h = DAY[0] + (DAY[1] - DAY[0]) * Math.min(1, auto - 1); S.held = h; } else h = S.held ?? knobH;
  const gapK = eio(Math.max(0, Math.min(1, ch.gap ?? 0))), access = Math.round(stopOf(ch.access ?? 0, 4)), hl = Math.round(ch.hl ?? 0);
  S.woods.visible = access === 1; S.useCrawler = access === 2; S.apron.visible = access === 2;
  // the sun crosses the sky with the day (at 12:30, the look's own light)
  TUNE.keyYaw = 95 - (h - 7) * 23.5; TUNE.keyPitch = 22 + 38 * Math.sin(Math.PI * Math.max(0, Math.min(1, (h - 7) / 9.5)));
  const g = S.g, lifts = S.lifts;
  // ---- each lift's state at this hour: ahead (not here yet), on its truck, on the hook (up, across, down), set
  const pick = (() => { const u = S.s1 / S.routeLen, q = S.route.getPointAt(u), d = S.route.getTangentAt(u), yaw = Math.atan2(-d.z, d.x); return { at: [q.x + TD.load * Math.cos(yaw), S.useCrawler ? 147 : TD.deck, q.z - TD.load * Math.sin(yaw)], yaw }; })();
  let hookLoad = null, onTruck = null, seated = 0;
  for (const it of lifts) {
    const o = it.obj, L0 = it.L, [rx, ry, rz] = it.rest;
    it.on = h < L0 - VISIT[0] + 1e-4 ? 'ahead' : h < L0 ? 'truck' : h < L0 + PICK ? 'hook' : 'set';
    o.visible = it.on !== 'ahead'; it.straps.visible = it.on === 'truck';
    if (it.on === 'truck') onTruck = it;
    if (it.on === 'set') { o.position.set(rx, ry, rz); o.rotation.set(0, 0, 0); seated++; }
    if (it.on !== 'hook') continue;
    const up = span(h, L0, L0 + PICK * .3), across = span(h, L0 + PICK * .3, L0 + PICK * .75), down = span(h, L0 + PICK * .75, L0 + PICK);
    const liftY = 900, y = down > 0 ? liftY + (ry - liftY) * (1 - Math.pow(1 - down, 2)) : pick.at[1] + (liftY - pick.at[1]) * up;
    const x = pick.at[0] + (rx - pick.at[0]) * across, z = pick.at[2] + (rz - pick.at[2]) * across;
    o.position.set(x, y, z); o.rotation.set(0, pick.yaw + (0 - pick.yaw) * across, 0);
    hookLoad = { it, x, z, y: y + it.size[1] + 200 };
  }
  // a module seating on its saddles, as the day goes forward by hand or by itself: a low pneumatic thud
  if (S.seated >= 0 && seated === S.seated + 1 && h > S.prevH && h - S.prevH < .5) globalThis.__lessonSound?.('thud');
  S.seated = seated; S.prevH = h;
  // ---- the crane: on a lift, its hook over the load; between lifts, back toward the next pick (or parked over the pad)
  let hx, hz, hy;
  const prev = [...lifts].reverse().find(it => it.on === 'set'), next = lifts.find(it => it.on !== 'set');
  if (hookLoad) { hx = hookLoad.x; hz = hookLoad.z; hy = hookLoad.y; }
  else {
    // between lifts the hook swings round the crane's axis (its angle and reach eased, never across the crane itself)
    const cy = Math.cos(MC.yaw), sy = Math.sin(MC.yaw), ax = MC.at[0] + MC.slew[0] * cy, az = MC.at[2] - MC.slew[0] * sy;
    const polar = ([x, z]) => [Math.atan2(-(z - az), x - ax), Math.hypot(x - ax, z - az)];
    const from = prev ? [prev.rest[0], prev.rest[2], prev.rest[1] + prev.size[1] + 200] : [pick.at[0], pick.at[2], 900];
    const to = next ? [pick.at[0], pick.at[2], 900] : [0, 0, 1100], k = next ? span(h, prev ? prev.L + PICK + .05 : DAY[0], next.L - .1) : span(h, (prev?.L ?? DAY[0]) + PICK + .05, (prev?.L ?? DAY[0]) + PICK + .6);
    const [a0, r0] = polar(from), [a1, r1] = polar(to); let da = a1 - a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
    const a = a0 + da * k, r = r0 + (r1 - r0) * k; hx = ax + Math.cos(a) * r; hz = az - Math.sin(a) * r; hy = from[2] + (to[2] - from[2]) * k;
    if (onTruck && h > onTruck.L - .1) { const low = pick.at[1] + onTruck.size[1] + 200; hy = hy + (low - hy) * span(h, onTruck.L - .1, onTruck.L); hx = pick.at[0]; hz = pick.at[2]; }
  }
  const head = poseCrane(S, hx, hz, hy);
  if (head && S.crane) {
    S.hook.position.set(hx, hy, hz); S.crane.hook.scale.setScalar(100); S.crane.hook.rotation.y = MC.yaw + head[3];
    const pts = [[head[0] - 15, head[1], head[2]], [hx - 15, hy, hz], [head[0] + 15, head[1], head[2]], [hx + 15, hy, hz]];
    if (hookLoad) { const o = hookLoad.it.obj, [Lm, Hh, Wm] = hookLoad.it.size, cy = Math.cos(o.rotation.y), sy = Math.sin(o.rotation.y); for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const lx = sx * Lm * .42, lz = sz * Wm * .42; pts.push([hx, hy - 160, hz], [o.position.x + lx * cy + lz * sy, o.position.y + Hh, o.position.z - lx * sy + lz * cy]); } }
    S.cables.geometry.setPositions(pts.flat());
    A.crane = [g.position.x + MC.at[0], 700, g.position.z + MC.at[2]];
    A.hook = [g.position.x + hx, hy - 60, g.position.z + hz];
  }
  // ---- the truck: its visit (in, standing, out) by the hour, its load on its deck
  if (S.truck) {
    const R = S.truck;
    let vis = null;
    for (const it of lifts) { const a0 = it.L - VISIT[0], a1 = it.L - VISIT[1], d0 = it.L + VISIT[2], d1 = it.L + VISIT[3]; if (h > a0 + 1e-4 && h < d1 - 1e-4) { vis = { it, t: h < a1 ? (h - a0) / (a1 - a0) * T_IN : h < d0 ? T_IN : T_IN + .001 + (h - d0) / (d1 - d0) * T_OUT }; break; } }
    R.root.visible = !!vis && !S.useCrawler; if (S.crawler && !vis) S.crawler.visible = false;
    if (vis) {
      const q = truckAt(S, vis.t);
      // (past the house on its way out it fades: the route leaves the drawing under the title block)
      { const kx = R.tractor.position.x, kz = R.tractor.position.z, sx = .7071 * (kx - kz), fa = S.useCrawler ? 1 : 1 - Math.max(0, Math.min(1, (sx - 300) / 700)), was = R.root.userData.fa ?? 1; if (Math.abs(fa - was) > .01 || (fa >= 1 && was < 1)) { fadeTo(R.root, fa); if (vis.it.on === 'truck') fadeTo(vis.it.obj, fa); R.root.userData.fa = fa; } }
      if (vis.it.on === 'truck') { const o = vis.it.obj; o.position.set(q.deck[0], q.deck[1], q.deck[2]); o.rotation.set(0, q.yaw, 0); }
      A.truck = [g.position.x + q.deck[0], 460, g.position.z + q.deck[2]];
    } else A.truck = null;
  }
  // ---- after the picks: the tie plates bolted along the seams, the roof locked (gables raised; flat seams welded), the
  // utilities connected (the trench, the manifold's box lit)
  const nt = S.ties.length, tk = span(h, BOLT[0], BOLT[1]); S.ties.forEach((t, i) => { t.visible = tk * nt > i + .5; });
  const rk = span(h, ROOF[0], ROOF[1]);
  for (const it of lifts) { const r = it.obj.userData.roof; if (!r) continue; if (it.obj.userData.spec.roof === 'gable') { r.scale.y = .12 + .88 * (it.on === 'set' ? rk : 0); } }
  { const seg = []; if (!S.gable && rk > 0) for (const [a, b] of S.seams) seg.push(a, [a[0] + (b[0] - a[0]) * rk, a[1], a[2] + (b[2] - a[2]) * rk]); S.seamLine.visible = seg.length > 0; if (seg.length) S.seamLine.geometry.setPositions(seg.flat()); }
  const uk = span(h, UTIL[0], UTIL[1]), lit = Math.max(uk, hl === 3 ? 1 : 0);
  S.trench.visible = uk > .01 || hl === 3; S.umbBox.material.emissiveIntensity = 1.6 * lit; S.umbGlow.material.opacity = .9 * lit; S.umbGlow.visible = lit > .02;
  for (const m of S.pierMats) { m.emissive?.set(hl === 1 ? P.terra : '#000000'); if (m.emissive) m.emissiveIntensity = hl === 1 ? .55 : 0; }
  // ---- anchors (world): the day line and where the hour is on it, the home, a joint, the three hotspots
  const W = (x, y, z) => [g.position.x + x, y, g.position.z + z];
  A['day-a'] = W(...S.day[0]); A['day-b'] = W(...S.day[1]);
  const k = (h - DAY[0]) / (DAY[1] - DAY[0]); A['day-now'] = W(S.day[0][0] + (S.day[1][0] - S.day[0][0]) * k, 0, S.day[0][2] + (S.day[1][2] - S.day[0][2]) * k);
  const nx = onSheet(2700, 300); A.home = W(0, 760, 0); A.next = W(nx[0], 0, nx[1]);
  const first = lifts[0], second = lifts[1], bath = lifts.find(it => it.name === 'bath') ?? first;
  if (first) A['pin-pier'] = W(first.rest[0] - first.size[0] / 2 + 40, 20, first.rest[2] + first.size[2] / 2 + 40);
  A['pin-seam'] = second ? W(first.rest[0] - first.size[0] / 2 + 40, 200, (first.rest[2] + second.rest[2]) / 2) : null;
  A['pin-umb'] = bath ? W(S.umbAt[0], 30, S.umbAt[2] + bath.size[2] / 2) : null;
  const top = S.lifts.find(it => it.kind === 'module' && it.rest[1] > 100);
  A.joint = top ? W(top.rest[0] - top.size[0] / 2 + 60, top.rest[1], top.rest[2] + top.size[2] / 2) : W(0, 330, 420);
  // the joint's detail: its parts, the line that opens it, the mark that leads to it
  { const J = JD.at, gy = gapK * 70; S.jUp.position.y = 140 + gy;
    // each callout's dot on its own part, at the side the labels are on (right): the plate's right edge, the gasket's
    // end at the right corner, the coupling where the pipe's two runs meet (it stays on the lower run)
    A['j-plate'] = W(J[0] + 90, 150, J[2] + 85); A['j-gasket'] = W(J[0] + 88, 140, J[2] - 70); A['j-services'] = W(J[0] + 86, 137, J[2] - 30);
    A['gap-a'] = W(...faceAt([J[0], 0, J[2]], -235, 30)); A['gap-b'] = W(...faceAt([J[0], 0, J[2]], -235, 230));
    // the mark that opens it: on clear ground right of the house, once its first upper module is set; its leader from the
    // seam that module sits on, on its front face just inside the module below's right end
    const upSet = S.lifts.find(it => it.kind === 'module' && it.rest[1] > 100 && it.on === 'set');
    A['joint-pin'] = upSet ? W(...JS.at) : null;
    S.jLead.visible = !!upSet;
    if (upSet && S.jLeadKey !== S.key) {
      S.jLeadKey = S.key;
      const zf = upSet.rest[2] + upSet.size[2] / 2, below = S.lifts.filter(it => it.kind === 'module' && it.rest[1] < 100 && Math.abs(it.rest[2] - zf + 1) <= it.size[2] / 2);
      // (an upper module overhanging the one below by a little: its corner reads as the joint; by a lot, a cantilever:
      // the seam just inside the end of the module below)
      const xu = upSet.rest[0] + upSet.size[0] / 2, xl = Math.max(...below.map(it => it.rest[0] + it.size[0] / 2), -1e9);
      const xr = xl < -1e8 ? xu - 60 : xu - xl <= 150 ? xu - 20 : xl - 60, seam = [xr, upSet.rest[1], zf];
      const { line, mark } = S.jLead.userData;
      line.geometry.setPositions([...seam, ...JS.end]); line.computeLineDistances();
      for (const m of mark) m.position.set(...seam);
    } }
}
const fmt = (h) => { const hh = Math.floor(h + 1e-6), mm = Math.round((h - hh) * 60 / 15) * 15; return `${String(mm === 60 ? hh + 1 : hh).padStart(2, '0')}:${String(mm === 60 ? 0 : mm).padStart(2, '0')}`; };
void fmt;

;return { build: typeof build === 'function' ? build : null, update: typeof update === 'function' ? update : null };
})();
if (!__components["site"].build) throw new Error("3D component \"site\" defines no function build(p, x).");
__components["village"] = (function () {
// generated by showcases/homes/board/make-board.ts from kit.js and village.js: change those, not this
const LAYOUT = {"sheet":{"design":[-7000,-2500],"build":[0,-2500],"move":[7000,-2500],"set":[-7000,2650],"live":[0,2650],"block":[7000,2650]},"panel":[6600,4800],"panels":{"design":[-8485,1414],"build":[-3536,-3536],"move":[1414,-8485],"set":[-1202,8697],"live":[3748,3748],"block":[8697,-1202]}};
// ==== Fieldhouse Homes: the kit every part of the board builds from (showcases/homes/board/kit.js). make-board.ts puts
// it in front of each part's own code, after LAYOUT (where each stage's drawing lies on the sheet), so the parts share one
// way of drawing a home: textures that keep their size in cm, walls with their openings, modules, the four homes a
// client can choose, the furniture from the model kit (showcases/homes/blender/kit.py), words printed on the sheet.
// What is heavy is made once for the page (globalThis.__fieldhouse): the textures, the kit's file. Units cm, y up.
const FH = globalThis.__fieldhouse ??= { tex: {}, tmats: {}, kit: null, asked: false, waiters: [] };
const ASSETS = __MEDIA + '';
const T = 16;   // a wall's thickness
const B = 30;   // the plinth the ground modules stand on
const H0 = 300; // a module's height, floor cassette to roof cassette

// ---- the fixed camera (yaw 45, pitch 30, orthographic): the sheet's own across and down, on the paper and in the air
const SQ2 = Math.SQRT2;
/** A point on the paper from where it is on the sheet: cm across (right), cm down. */
function onSheet(sx, sy) { return [(sx + 2 * sy) / SQ2, (2 * sy - sx) / SQ2]; }
/** The sheet's right and up as world directions (what faces the camera lies in their plane). */
const RIGHT = new THREE.Vector3(Math.SQRT1_2, 0, -Math.SQRT1_2), UPV = new THREE.Vector3(-.35355, .86603, -.35355), TOWARD = new THREE.Vector3(.61237, .5, .61237);
/** A point on a plane facing the camera through p: u cm right, v cm up (as the sheet reads). */
function faceAt(p, u, v, out = []) { out[0] = p[0] + RIGHT.x * u + UPV.x * v; out[1] = p[1] + RIGHT.y * u + UPV.y * v; out[2] = p[2] + RIGHT.z * u + UPV.z * v; return out; }

// ---- textures, generated once for the page: birch ply panels, planks, the roof membrane, concrete, plaster, film
function tex(kind) {
  if (FH.tex[kind]) return FH.tex[kind];
  const N = 512, cv = document.createElement('canvas'); cv.width = cv.height = N; const c = cv.getContext('2d'), r = rng(kind.length * 97 + 3);
  const base = { birch: '#b3875b', plank: '#ab8259', membrane: '#5a5754', concrete: '#cdcac3', plaster: '#f2eee6', floor: '#e6d2b0', film: '#f4f3ef', slab: '#dad6cd', ply: '#e9dcc3' }[kind] ?? '#e8e2d6';
  c.fillStyle = base; c.fillRect(0, 0, N, N);
  const grain = (a, n, len) => { for (let i = 0; i < n; i++) { c.strokeStyle = `rgba(120,85,45,${a * (.4 + r() * .6)})`; c.lineWidth = .6 + r() * 1.2; const x = r() * N, y = r() * N; c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + len * .3, y + (r() - .5) * 6, x + len * .7, y + (r() - .5) * 6, x + len, y + (r() - .5) * 4); c.stroke(); } };
  const speck = (n, dark, light) => { for (let i = 0; i < n; i++) { c.fillStyle = r() < .5 ? dark : light; const q = .8 + r() * 1.6; c.fillRect(r() * N, r() * N, q, q); } };
  if (kind === 'birch' || kind === 'floor' || kind === 'plank' || kind === 'ply') { c.save(); if (kind === 'birch') { c.translate(N, 0); c.rotate(Math.PI / 2); } grain(kind === 'ply' ? .1 : .16, 180, 160); c.restore(); }
  // (vertical timber boards, eight to the tile: each its own tone, a dark joint between, as the reference's cladding)
  if (kind === 'birch') { for (let b = 0; b < 8; b++) { const x0 = b * N / 8; c.fillStyle = r() < .5 ? `rgba(70,36,12,${.03 + r() * .13})` : `rgba(255,226,180,${.03 + r() * .12})`; c.fillRect(x0, 0, N / 8, N); c.fillStyle = 'rgba(58,32,14,.62)'; c.fillRect(x0, 0, 2.6, N); c.fillStyle = 'rgba(255,235,200,.16)'; c.fillRect(x0 + 2.6, 0, 1.4, N); } }
  if (kind === 'floor') { c.fillStyle = 'rgba(90,62,35,.32)'; for (let i = 0; i < 4; i++) c.fillRect(0, i * N / 4, N, 2); for (let i = 0; i < 4; i++) c.fillRect(((i * 0.37) % 1) * N, i * N / 4, 2, N / 4); }
  if (kind === 'plank') { c.fillStyle = 'rgba(60,36,16,.55)'; c.fillRect(0, 0, N, 4); c.fillStyle = `rgba(70,36,12,${.05 + r() * .1})`; c.fillRect(0, 0, N, N); }
  if (kind === 'membrane') speck(7000, 'rgba(20,18,16,.25)', 'rgba(255,255,255,.07)');
  if (kind === 'concrete' || kind === 'slab') speck(kind === 'slab' ? 5000 : 9000, 'rgba(90,85,78,.2)', 'rgba(255,255,255,.25)');
  if (kind === 'slab') { c.strokeStyle = 'rgba(90,85,78,.18)'; c.lineWidth = 1.5; c.strokeRect(0, 0, N, N); }
  if (kind === 'plaster') speck(2500, 'rgba(120,110,95,.08)', 'rgba(255,255,255,.2)');
  if (kind === 'film') { for (let i = 0; i < 40; i++) { c.strokeStyle = `rgba(150,150,150,${.05 + r() * .08})`; c.lineWidth = 1 + r() * 3; c.beginPath(); const y = r() * N; c.moveTo(0, y); c.bezierCurveTo(N * .3, y + (r() - .5) * 60, N * .6, y + (r() - .5) * 60, N, y + (r() - .5) * 30); c.stroke(); } }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  t.userData = { cm: { birch: 120, floor: 240, plank: 160, membrane: 200, concrete: 200, plaster: 200, film: 300, slab: 400, ply: 200 }[kind] ?? 200 };
  return FH.tex[kind] = t;
}
function texMat(kind, own) { const make = () => new THREE.MeshStandardMaterial({ color: '#ffffff', map: tex(kind), roughness: .92, metalness: 0, envMapIntensity: .3 }); if (own) return make(); return FH.tmats[kind] ??= make(); }
/** A box standing on y 0, centred on x and z, its texture (a kind, or a textured material) keeping its size in cm on every face. */
function texBox(w, h, d, kind, own) {
  const g = new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), mt = kind.isMaterial ? kind : texMat(kind, own), cm = mt.map?.userData?.cm ?? 200, uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) { const i = f * 4 + v; uv.setXY(i, uv.getX(i) * dims[f][0] / cm, uv.getY(i) * dims[f][1] / cm); }
  const m = new THREE.Mesh(g, mt); m.castShadow = m.receiveShadow = true; return m;
}
/** A plain box standing on y 0 in a material (made fresh: it is merged later). */
function pbox(w, h, d, mt) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), mt.isMaterial ? mt : mat(mt)); m.castShadow = m.receiveShadow = true; return m; }
/** An upholstered piece: a rounded slab standing on y 0. */
function soft(w, h, d, col, r) { return slab(w, h, d, col, { r: r ?? Math.min(w, d) * .12, b: Math.min(h, 8) * .5, bb: 1.5 }); }
function slash(x, y, z) { const s = 30; return [[x - s, y, z + s], [x + s, y, z - s]]; }
/** Solid lines (pairs of points) in screen pixels' width. */
function solidLines(pts, o) {
  const g = new LINES.LineSegmentsGeometry(); g.setPositions(pts.flat());
  const m = new LINES.LineMaterial({ color: o.col, linewidth: o.w, worldUnits: false, transparent: true, opacity: o.opacity ?? 1 }); m.userData.px = o.w;
  const l = new LINES.LineSegments2(g, m); l.userData.noInk = true; l.userData.noAO = true; l.castShadow = false; return l;
}
/** A polyline's points [[x, y, z]…] as segment pairs. */
function segs(pts) { const out = []; for (let i = 1; i < pts.length; i++) out.push(pts[i - 1], pts[i]); return out; }
/** A flat arrowhead lying on the paper at p, pointing along dir (x, z). */
function arrowHead(p, dir, col, s) {
  const d = new THREE.Vector3(dir[0], 0, dir[1]).normalize(), h = new THREE.Mesh(shared(`arrowhead${s ?? 1}`, () => new THREE.ConeGeometry(22 * (s ?? 1), 70 * (s ?? 1), 3)), mat(col ?? P.terra));
  h.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); h.position.set(p[0], p[1] ?? 5, p[2]); h.scale.z = .15; h.userData.noInk = true; h.castShadow = false; return h;
}

// ---- words printed on the sheet: a canvas facing the camera, as a drawing's lettering (never inked, never shadowed)
const FONT = '"Lesson Inter", Inter, -apple-system, "Helvetica Neue", Arial, sans-serif';
/**
 * Lines of lettering [{ text, px, weight, col, track, caps }…] as a sprite h cm tall per 100 canvas px; o.align left |
 * centre | right (where p is), o.base top | middle | bottom.
 */
function lettering(lines, o) {
  o = o || {}; const pad = 8, cv = document.createElement('canvas'), c = cv.getContext('2d'), S = 2;
  const font = (l) => `${l.weight ?? 400} ${l.px * S}px ${l.serif ? '"Lesson Serif", "Source Serif 4", Georgia, serif' : FONT}`;
  let W = 0, Hh = pad * 2 * S;
  for (const l of lines) { c.font = font(l); const t = l.caps ? l.text.toUpperCase() : l.text; l._w = c.measureText(t).width + (l.track ?? 0) * l.px * S * Math.max(0, t.length - 1); W = Math.max(W, l._w); Hh += l.px * S * (l.lh ?? 1.25); }
  cv.width = Math.ceil(W + pad * 2 * S); cv.height = Math.ceil(Hh);
  let y = pad * S;
  for (const l of lines) {
    c.font = font(l); c.fillStyle = l.col ?? P.ink; c.textBaseline = 'top';
    const t = l.caps ? l.text.toUpperCase() : l.text, x0 = o.align === 'center' ? (cv.width - l._w) / 2 : o.align === 'right' ? cv.width - pad * S - l._w : pad * S;
    if (l.track) { let x = x0; for (const ch of t) { c.fillText(ch, x, y); x += c.measureText(ch).width + l.track * l.px * S; } }
    else c.fillText(t, x0, y);
    y += l.px * S * (l.lh ?? 1.25);
  }
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthWrite: false, toneMapped: false, depthTest: o.depthTest ?? false }));
  const k = (o.scale ?? 1) / S; s.scale.set(cv.width * k, cv.height * k, 1);
  s.center.set(o.align === 'center' ? .5 : o.align === 'right' ? 1 : 0, o.base === 'bottom' ? 0 : o.base === 'middle' ? .5 : 1);
  if (o.turn) s.material.rotation = o.turn;
  s.userData.noInk = true; s.userData.noAO = true; s.userData.flat = true; s.renderOrder = o.order ?? 6; s.name = 'lettering';
  return s;
}

// ---- what is still is drawn as few meshes as can be: every mesh under root baked into one per material (and per
// whether it is inked, shadowed), in root's own space; what is marked keep (or moves) is left as it is
function mergeStatic(root) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), M = new THREE.Matrix4(), N3 = new THREE.Matrix3(), v = new THREE.Vector3();
  const bins = new Map(), drop = [];
  const take = (o, geo, Mw) => {
    const key = [o.material.uuid, o.userData.noInk ? 1 : 0, o.userData.noAO ? 1 : 0, o.castShadow ? 1 : 0, o.renderOrder].join('|');
    let b = bins.get(key); if (!b) bins.set(key, b = { m: o.material, o, pos: [], nor: [], uv: [] });
    const g = geo.index ? geo.toNonIndexed() : geo, P3 = g.attributes.position, NN = g.attributes.normal, UV = g.attributes.uv;
    M.multiplyMatrices(inv, Mw); N3.getNormalMatrix(M);
    for (let i = 0; i < P3.count; i++) {
      v.fromBufferAttribute(P3, i).applyMatrix4(M); b.pos.push(v.x, v.y, v.z);
      if (NN) { v.fromBufferAttribute(NN, i).applyMatrix3(N3).normalize(); b.nor.push(v.x, v.y, v.z); } else b.nor.push(0, 1, 0);
      if (UV) b.uv.push(UV.getX(i), UV.getY(i)); else b.uv.push(0, 0);
    }
  };
  root.traverse(o => {
    if (o === root || !o.isMesh || o.userData.keep || Array.isArray(o.material) || o.isSkinnedMesh) return;
    for (let p = o.parent; p && p !== root; p = p.parent) if (p.userData.keep) return;
    if (o.isInstancedMesh) { const I = new THREE.Matrix4(), W = new THREE.Matrix4(); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, I); take(o, o.geometry, W.multiplyMatrices(o.matrixWorld, I)); } }
    else take(o, o.geometry, o.matrixWorld);
    drop.push(o);
  });
  for (const o of drop) o.parent?.remove(o);
  for (const b of bins.values()) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, b.m); m.castShadow = b.o.castShadow; m.receiveShadow = b.o.receiveShadow; m.renderOrder = b.o.renderOrder; Object.assign(m.userData, { noInk: b.o.userData.noInk, noAO: b.o.userData.noAO, merged: true });
    root.add(m);
  }
  return root;
}

// ---- claddings: the four a client chooses from (the signature mix keeps each module's own)
const CLAD = { birch: P.birch, sage: '#82906e', charcoal: '#4a4845', concrete: P.concrete };
const CLADS = ['mix', 'birch', 'sage', 'charcoal'];
function cladMat(clad) {
  if (clad === 'birch') return FH.birchMat ??= texMat('birch', true);
  return FH['clad_' + clad] ??= mat(CLAD[clad] ?? P.birch, { own: true });
}

// a wall len long and h high along x, its outside facing +z: solid, glass (a glazed front with mullions), window (two
// windows), door (a glazed door and a window), bays (a sliding glazed door, a window and a second door between panels,
// the panels between them inset in the other material: charcoal in a timber wall, timber in a charcoal or sage one),
// frame (posts only: the room seen into), clad in its module's material;
// charcoal walls carry standing seams, sage walls board-and-batten; o.lit: the glass is a warm-lit pane (evening)
function wall(len, h, kind, clad, o) {
  o = o || {}; const g = new THREE.Group(), own = cladMat(clad);
  if (kind === 'frame') { const n = Math.max(1, Math.round(len / 270)); for (let i = 0; i <= n; i++) { const ps = pbox(7, h, 9, P.birchDeep); ps.position.set(-len / 2 + 3.5 + i * (len - 7) / n, 0, 0); g.add(ps); } const tb = pbox(len, 9, 9, P.birchDeep); tb.position.y = h - 9; g.add(tb); return g; }
  const inset = kind === 'bays' ? cladMat(clad === 'birch' ? 'charcoal' : 'birch') : null, insets = [];
  const open = kind === 'glass' ? [[-len / 2 + 30, len / 2 - 30, 20, h - 30]]
    : kind === 'bays' ? (len > 900 ? [[-len * .43, -len * .19, 0, h - 36], [-len * .07, len * .1, 72, h - 46], [len * .2, len * .42, 0, h - 36]] : [[-len * .3, len * .06, 0, h - 36]])
    : kind === 'door' ? [[-len * .3, len * .02, 0, h - 40], [len * .14, len * .36, 90, h - 50]]
    : kind === 'window' ? (len > 600 ? [[-len * .32, -len * .08, 80, h - 50], [len * .12, len * .36, 80, h - 50]] : [[-len * .22, len * .22, 90, h - 50]]) : [];
  let u = -len / 2;
  const piece = (u0, u1, y0, y1, mt = own) => {
    if (u1 - u0 < 1 || y1 - y0 < 1) return;
    const b = mt.map ? texBox(u1 - u0, y1 - y0, T, mt) : pbox(u1 - u0, y1 - y0, T, mt); b.position.set((u0 + u1) / 2, y0, 0); g.add(b);
    if (!o.bare) { const pl = texBox(u1 - u0, y1 - y0, 1, 'plaster'); pl.position.set((u0 + u1) / 2, y0, -T / 2 - .6); pl.castShadow = false; g.add(pl); }
  };
  for (const [i, [a, b, y0, y1]] of open.entries()) { const ins = inset && i > 0; if (ins) insets.push([u, a]); piece(u, a, 0, h, ins ? inset : own); piece(a, b, 0, y0); piece(a, b, y1, h); u = b; glazing(g, a, b, y0, y1, kind === 'glass' || (kind === 'bays' && y0 === 0), o); }
  piece(u, len / 2, 0, h);
  const rib = clad === 'charcoal' ? [16, 4, 3, '#3b3936'] : clad === 'sage' ? [30, 5, 2.5, '#768465'] : null;
  if (rib) {
    const [step, wv, dv, col] = rib, rm = FH['rib_' + col] ??= mat(col);
    for (let i = 0, n = Math.floor(len / step); i < n; i++) { const x = -len / 2 + step / 2 + i * step; if (open.some(([a, b]) => x > a - 6 && x < b + 6) || insets.some(([a, b]) => x > a && x < b)) continue; const r = pbox(wv, h, dv, rm); r.position.set(x, 0, T / 2 + dv / 2); g.add(r); }
  }
  return g;
}
// an opening: a charcoal frame set back in a reveal, a sill that sticks out, the glass (warm-lit for the evening when
// o.lit), mullions on a glazed wall
function glazing(g, a, b, y0, y1, mullions, o) {
  const pane = new THREE.Mesh(new THREE.BoxGeometry(b - a, y1 - y0, 1).translate(0, (y1 - y0) / 2, 0), o.lit ? (FH.litPane ??= glowMat('#f6c27a', .9)) : (FH.pane ??= mat('#eef2f1', { transparent: true, opacity: .1, depthWrite: false })));
  pane.position.set((a + b) / 2, y0, o.lit ? -6 : -2); pane.userData.noAO = true; pane.userData.noInk = true; pane.castShadow = false; if (!o.lit) pane.userData.pane = true; g.add(pane);
  const fm = FH.frameMat ??= mat(P.charcoal), fr = (x, y, w, h, d, z) => { const m = pbox(w, h, d ?? 5, fm); m.position.set(x, y, z ?? -2); g.add(m); };
  fr((a + b) / 2, y1 - 6, b - a, 6, 7); fr(a + 3, y0, 6, y1 - y0, 7); fr(b - 3, y0, 6, y1 - y0, 7);
  if (y0 > 5) { fr((a + b) / 2, y0, b - a, 3.5); fr((a + b) / 2, y0 - 2.5, b - a + 8, 2.5, T + 7, 3.5); }
  else fr((a + b) / 2, 0, b - a, 2.5, T + 2, 0);
  if (mullions) { const n = Math.max(b - a > 200 ? 2 : 1, Math.round((b - a) / 280)); for (let i = 1; i < n; i++) fr(a + (b - a) * i / n, y0, 3, y1 - y0); }
  if (!o.bare) for (const x of [a, b]) { const rv = texBox(1, y1 - y0, T, 'plaster'); rv.position.set(x, y0, 0); g.add(rv); }
}

/**
 * One module from the kit: its floor cassette, corner posts, four walls by kind, its roof (a flat cassette, a gable, or
 * none), the room inside (furnished when the kit's file lands). spec: { size [L, H, W], clad, front, back, left, right,
 * room, roof: 'flat' | 'gable' | 'none', skylight, terrace }; o.lit: lit windows; o.bare: no plaster or room (a far house).
 * The module's own pieces are merged; its roof and room stay apart (they move, and the room may be hidden far out).
 */
function moduleOf(spec, o) {
  o = o || {}; const g = new THREE.Group(), [L, H, W] = spec.size, clad = spec.clad ?? 'birch';
  g.name = spec.id ?? 'module'; g.userData.spec = spec;
  const body = new THREE.Group(); body.name = 'body';
  const fascia = FH.fasciaMat ??= mat('#4a4845');
  FH.floorEdge ??= mat(P.birchDeep);   // (the timber edge other pieces still use: beams, joists)
  const floor = pbox(L + 3, 24, W + 3, fascia); body.add(floor);
  if (!o.bare) { const top = texBox(L - 2 * T, 2, W - 2 * T, 'floor'); top.position.y = 24; body.add(top); }
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const post = pbox(T + 2, H - 24, T + 2, fascia); post.position.set(x * (L - T) / 2, 24, z * (W - T) / 2); body.add(post); }
  const sides = { front: [0, W / 2 - T / 2, 0, L], back: [0, -W / 2 + T / 2, Math.PI, L], left: [-L / 2 + T / 2, 0, -Math.PI / 2, W], right: [L / 2 - T / 2, 0, Math.PI / 2, W] };
  for (const [side, [x, z, ry, len]] of Object.entries(sides)) {
    const kind = spec[side]; if (!kind || kind === 'none' || kind === 'layers') continue;
    const w = wall(len - 2 * T, H - 24, kind, clad, o); w.position.set(x, 24, z); w.rotation.y = ry; body.add(w);
  }
  // a downpipe down the back corner
  const dp = pbox(8, H + 10, 8, FH.frameMat ??= mat(P.charcoal)); dp.position.set(L / 2 - 14, 0, -W / 2 - 6); body.add(dp);
  g.add(mergeStatic(body));
  // the roof: a flat cassette (a concrete-grey membrane inside a charcoal rim), or a gable over the module
  const roof = new THREE.Group(); roof.name = 'roof'; roof.position.y = H;
  if (spec.roof === 'gable') roof.add(gable(L, W, clad));
  else if (spec.roof !== 'none') {
    const rim = pbox(L + 8, 20, W + 8, FH.rimMat ??= mat(P.charcoal)); roof.add(rim);
    const deck = texBox(L - 22, 2, W - 22, 'membrane'); deck.position.y = 20; roof.add(deck);
    if (spec.skylight) { const sk = pbox(120, 14, 90, FH.rimMat); sk.position.set(-L * .2, 20, 0); roof.add(sk); const gl = pbox(104, 2, 74, FH.skyGlass ??= mat('#c9d4d4')); gl.position.set(-L * .2, 34, 0); roof.add(gl); }
    roof.add(Object.assign(rod([L * .3, 20, -W * .25], [L * .3, 50, -W * .25], 5, P.charcoal), {}));
    if (spec.terrace) {
      const tz = W / 2 - 100;
      for (let i = 0; i < 8; i++) { const b = texBox(L - 60, 4, 19, 'plank'); b.position.set(0, 22, tz - 76 + i * 21.5); roof.add(b); }
      const rail = new THREE.Mesh(new THREE.BoxGeometry(L - 50, 95, 1.5).translate(0, 47.5, 0), FH.pane ??= mat('#eef2f1', { transparent: true, opacity: .1, depthWrite: false })); rail.position.set(0, 26, W / 2 - 8); rail.userData.noAO = true; rail.userData.noInk = true; rail.castShadow = false; roof.add(rail);
      const cap = pbox(L - 50, 3, 4, FH.rimMat); cap.position.set(0, 121, W / 2 - 8); roof.add(cap); for (let i = 0; i <= 4; i++) { const ps = pbox(3, 95, 3, FH.rimMat); ps.position.set(-(L - 50) / 2 + i * (L - 50) / 4, 26, W / 2 - 8); roof.add(ps); }
      roof.userData.terrace = true;
    }
    mergeStatic(roof);
    if (spec.terrace && o.lived) withKit(() => { const tz = W / 2 - 100; for (const [name, x, z, turn, sc] of [['lounge', -L * .3, tz - 20, .5, .85], ['lounge', -L * .16, tz + 10, -.5, .85], ['side_table', -L * .23, tz + 40, 0, .7], ['plant_small', L * .4, tz, 0, .8]]) { const k = kitPiece(name, sc); if (!k) continue; k.position.set(x, 26, z); k.rotation.y = turn; roof.add(k); } });
  }
  g.add(roof); g.userData.roof = roof;
  // the room: what is built in here; the furniture placed when the kit's file lands (and shown only close up)
  if (spec.room && !o.bare) {
    const room = new THREE.Group(); room.name = 'room'; room.userData.room = spec.room; room.userData.L = L; room.userData.W = W;
    if (spec.room === 'bath') {
      // the wet-wall utility hub: a partition between the wet room and the plant, the heat-pump water heater, the 200 A
      // panel, the radiant floor's manifold with its loops' copper tails
      const px = L / 2 - 150, pw = texBox(4, 240, W - 40, 'plaster'); pw.position.set(px, 26, 0); room.add(pw);
      const tank = new THREE.Mesh(shared('wh-tank', () => new THREE.CylinderGeometry(30, 30, 175, 24).translate(0, 87.5, 0)), FH.whMat ??= mat('#f4f2ec')); tank.position.set(px + 70, 26, -W / 2 + 60); tank.castShadow = tank.receiveShadow = true; room.add(tank);
      const cap = new THREE.Mesh(shared('wh-cap', () => new THREE.CylinderGeometry(31, 31, 14, 24).translate(0, 7, 0)), FH.rimMat ??= mat(P.charcoal)); cap.position.set(px + 70, 201, -W / 2 + 60); room.add(cap);
      const panel = pbox(60, 90, 14, FH.panelMat ??= mat('#8f8b84')); panel.position.set(L / 2 - 30, 120, W / 2 - 110); panel.rotation.y = -Math.PI / 2; room.add(panel);
      const mani = pbox(70, 10, 10, FH.copper ??= mat('#b5734a')); mani.position.set(px + 60, 70, -W / 2 + 140); room.add(mani);
      for (let k = 0; k < 5; k++) { const tl = pbox(3, 44, 3, FH.copper); tl.position.set(px + 32 + k * 14, 26, -W / 2 + 140); room.add(tl); }
    }
    if (spec.room === 'kitchen' && L > 900) { const bx = L / 2 - 210; for (const [w, d, x, z] of [[4, W - 40, bx, 0], [100, 4, bx + 160, -30]]) { const pw = texBox(w, 240, d, 'plaster'); pw.position.set(x, 26, z); room.add(pw); } }
    g.add(room); g.userData.room = room;
    lod(room, o.near ?? 5200);
    room.userData.short = L < 900; room.userData.stair = !!spec.stair;
    withKit(() => furnish(room));
  }
  return g;
}
/** A gable roof over a module L by W: two sloped cassettes with their thickness (in the cladding's tone), charcoal fascia
 * boards along the eaves and a ridge cap, ply gable ends under the slopes, its ridge along x. */
function gable(L, W, clad) {
  const g = new THREE.Group(), rise = W * .42, eave = 22, th = 18, len = L + 2 * eave;
  // (a standing-seam roof: charcoal over timber and charcoal homes, sage green over sage ones)
  const mt = clad === 'sage' ? (FH.gableSage3 ??= mat('#8c957a')) : clad === 'concrete' ? (FH.gableCo ??= mat(P.concreteDeep)) : (FH.gableCh2 ??= mat('#4b4946')), seamM = clad === 'sage' ? (FH.seamSage2 ??= mat('#6f7a5e')) : clad === 'concrete' ? (FH.seamCo ??= mat('#a5a199')) : (FH.seamCh ??= mat('#3a3836'));
  const half = W / 2 + eave, slope = Math.hypot(half, rise), ang = Math.atan2(rise, half);
  for (const sz of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(len, th, slope), mt); p.castShadow = p.receiveShadow = true;
    p.rotation.x = sz * ang; p.position.set(0, rise / 2 + th / 2, sz * half / 2); g.add(p);
    // its seams, every 45 cm up the slope
    for (let x = -len / 2 + 22; x < len / 2 - 10; x += 45) { const sm = new THREE.Mesh(shared(`seam${Math.round(slope)}`, () => new THREE.BoxGeometry(6, 6, slope - 6)), seamM); sm.castShadow = false; sm.receiveShadow = true; sm.rotation.x = sz * ang; sm.position.set(x, rise / 2 + th / 2 + Math.cos(ang) * (th / 2 + 2), sz * half / 2 - sz * Math.sin(ang) * (th / 2 + 2)); g.add(sm); }
    const fascia = pbox(len + 4, 16, 5, FH.rimMat ??= mat(P.charcoal)); fascia.position.set(0, -4, sz * (half + 1)); g.add(fascia);
  }
  const ridge = pbox(len + 6, 12, 22, FH.rimMat); ridge.position.y = rise + th - 4; g.add(ridge);
  const endMat = FH.gableEnd ??= texMat('ply');
  for (const sx of [-1, 1]) { const tri = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-W / 2, 0), new THREE.Vector2(W / 2, 0), new THREE.Vector2(0, rise - 6)]), { depth: 4, bevelEnabled: false }), endMat); tri.rotation.y = Math.PI / 2; tri.position.set(sx * (L / 2 - 2) - 2, 0, 0); tri.castShadow = tri.receiveShadow = true; g.add(tri); }
  const rim = pbox(L + 8, 8, W + 8, FH.rimMat); rim.position.y = -8; g.add(rim);
  return mergeStatic(g);
}
// ---- the homes a client can choose: modules (where each stands, its walls, its room), a porch; cm, the home's front +z.
// Every home has its bath core (the wet-wall utility hub: the one point its water, power and waste connect at); the
// Cabin is two modules, the Standard three, the Family four (one up), the Compound five (two up, one cantilevered).
const PRESETS = {
  cabin: { label: 'Cabin', modules: [
    { id: 'a', at: [0, 0, 210], size: [1200, H0, 420], clad: 'birch', front: 'bays', back: 'window', left: 'door', right: 'window', room: 'living', skylight: true },
    { id: 'b', at: [-300, 0, -210], size: [600, H0, 420], clad: 'charcoal', front: 'none', back: 'window', left: 'window', right: 'solid', room: 'bath' }],
    porch: { at: [-230, 572], size: [720, 290] } },
  standard: { label: 'Standard', modules: [
    { id: 'a', at: [0, 0, 210], size: [1200, H0, 420], clad: 'birch', front: 'bays', back: 'none', left: 'door', right: 'window', room: 'living', skylight: true },
    { id: 'b', at: [-300, 0, -210], size: [600, H0, 420], clad: 'charcoal', front: 'none', back: 'window', left: 'window', right: 'solid', room: 'bath' },
    { id: 'c', at: [300, 0, -210], size: [600, H0, 420], clad: 'sage', front: 'none', back: 'window', left: 'none', right: 'window', room: 'bedroom' }],
    porch: { at: [-230, 572], size: [720, 290] } },
  family: { label: 'Family', modules: [
    { id: 'a', at: [0, 0, 210], size: [1200, H0, 420], clad: 'birch', front: 'bays', back: 'none', left: 'door', right: 'window', room: 'living', terrace: true },
    { id: 'b', at: [-300, 0, -210], size: [600, H0, 420], clad: 'charcoal', front: 'none', back: 'window', left: 'window', right: 'solid', room: 'bath' },
    { id: 'c', at: [300, 0, -210], size: [600, H0, 420], clad: 'birch', front: 'none', back: 'window', left: 'none', right: 'window', room: 'kitchen', stair: true },
    { id: 'd', at: [170, H0 + B, 0], size: [1080, H0, 420], clad: 'charcoal', front: 'bays', back: 'window', left: 'solid', right: 'window', room: 'bedroom', skylight: true }],
    porch: { at: [-230, 572], size: [720, 290] } },
  compound: { label: 'Compound', modules: [
    { id: 'a', at: [0, 0, 210], size: [1200, H0, 420], clad: 'birch', front: 'bays', back: 'none', left: 'door', right: 'window', room: 'living' },
    { id: 'b', at: [-300, 0, -210], size: [600, H0, 420], clad: 'charcoal', front: 'none', back: 'window', left: 'window', right: 'solid', room: 'bath' },
    { id: 'c', at: [300, 0, -210], size: [600, H0, 420], clad: 'birch', front: 'none', back: 'window', left: 'none', right: 'window', room: 'kitchen', stair: true },
    { id: 'd', at: [360, H0 + B, 210], size: [1200, H0, 420], clad: 'charcoal', front: 'bays', back: 'window', left: 'solid', right: 'window', room: 'bedroom', skylight: true },
    { id: 'e', at: [-300, H0 + B, -210], size: [600, H0, 420], clad: 'sage', front: 'window', back: 'window', left: 'window', right: 'solid', room: 'bedroom' }],
    porch: { at: [-230, 572], size: [720, 290] } },
};
// a module's room by name, as the drawings letter it; a module's size in feet and inches
const ROOM_NAMES = { living: 'Living', kitchen: 'Kitchen', bath: 'Bath core', bedroom: 'Bedroom', study: 'Study', porch: 'Porch' };
function feet(cm) { const inch = Math.round(cm / 2.54), f = Math.floor(inch / 12), i = inch - f * 12; return `${f}′-${i}″`; }
/** The same in the sheet's units (the title block's switch): metric, in metres to the centimetre. */
function lengthOf(cm, metric) { return metric ? `${(cm / 100).toFixed(2)} m` : feet(cm); }
/** A floor's area in the sheet's units, from its sides in cm. */
function areaOf(a, b, metric) { return metric ? `${Math.round(a * b / 1e4)} m²` : `${Math.floor(a * b / 929.03)} sq ft`; }
const PRESET_IDS = ['cabin', 'standard', 'family', 'compound'];
/** What a choice of knobs builds: the preset's modules in the chosen cladding (mix: each its own) and roof (gable on the top modules). */
function homeSpec(pi, ci, ri) {
  const pr = PRESETS[PRESET_IDS[Math.max(0, Math.min(3, pi))]], clad = CLADS[Math.max(0, Math.min(3, ci))], gableOn = ri > 0;
  const top = Math.max(...pr.modules.map(m => m.at[1]));
  return { ...pr, key: `${pi}|${ci}|${ri}`, modules: pr.modules.map(m => ({ ...m, clad: clad === 'mix' ? m.clad : clad, roof: gableOn && m.at[1] === top ? 'gable' : 'flat', terrace: gableOn ? false : m.terrace })) };
}
/**
 * A home: its modules (each a group in the home, its rest place in userData.rest), the plinths under its ground modules,
 * its porch. o as moduleOf's. Returns { root, mods: [group…], plinths, porch }.
 */
function homeOf(spec, o) {
  o = o || {}; const root = new THREE.Group(), mods = [], plinths = [];
  root.name = 'home';
  for (const m of spec.modules) {
    const g = moduleOf(m, o); const rest = [m.at[0], m.at[1] + B, m.at[2]]; g.position.set(...rest); g.userData.rest = rest; root.add(g); mods.push(g);
    if (m.at[1] === 0) { const [L, , W] = m.size, pl = texBox(L - 40, B, W - 40, 'concrete'); pl.position.set(m.at[0], 0, m.at[2]); root.add(pl); plinths.push(pl); g.userData.plinth = pl; }
  }
  let porch = null;
  if (spec.porch && !o.noPorch) {
    porch = new THREE.Group(); const [px, pz] = spec.porch.at, [plw, pld] = spec.porch.size;
    for (let i = 0; i < 9; i++) { const b = texBox(plw, 6, pld / 9 - 2, 'plank'); b.position.set(0, 48, -pld / 2 + (i + .5) * pld / 9); porch.add(b); }
    porch.add(pbox(plw - 30, 48, pld - 30, P.charcoalDeep));
    for (let s = 0; s < 3; s++) { const st = texBox(170, 6, 32, 'plank'); st.position.set(-plw / 2 + 120, 12 + s * 15, pld / 2 + 70 - s * 30); porch.add(st); const rs = pbox(170, 12 + s * 15, 4, P.charcoalDeep); rs.position.set(-plw / 2 + 120, 0, pld / 2 + 56 - s * 30); porch.add(rs); }
    const bench = texBox(150, 5, 40, 'plank'); bench.position.set(plw / 2 - 110, 92, -pld / 2 + 40); porch.add(bench); for (const dx of [-60, 60]) { const lg = pbox(5, 40, 34, P.charcoal); lg.position.set(plw / 2 - 110 + dx, 54, -pld / 2 + 40); porch.add(lg); }
    mergeStatic(porch); porch.position.set(px, 0, pz); root.add(porch);
    if (o.lived) withKit(() => { for (const [name, x, z, turn, sc] of [['lounge', -plw * .1, 20, 2.7, .9], ['lounge', plw * .12, 40, -2.5, .9], ['side_table', plw * .01, 70, 0, .75], ['planter', plw * .4, pld * .3, 0, .8], ['plant_tall', -plw * .42, -pld * .28, 0, .7]]) { const k = kitPiece(name, sc); if (!k) continue; k.position.set(x, 54, z); k.rotation.y = turn; porch.add(k); } });
  }
  return { root, mods, plinths, porch };
}

// ---- the furniture: each room's pieces [piece, x, z, turn (rad), y above the floor, scale]; cm in the module's frame
const FURNISH = {
  living: [['rug_living', -250, 30], ['sofa', -250, -118], ['coffee_table', -250, 30, Math.PI / 2], ['lounge', -60, 70, -2.3], ['ottoman', -450, 60, .3], ['side_table', -420, -130], ['vase', -420, -130, 0, 55],
    ['plant_tall', -545, -140], ['pillows', -250, -110, 0, 44, .8], ['dining_table', 300, -10], ['dining_chair', 240, -85], ['dining_chair', 300, -85], ['dining_chair', 360, -85],
    ['dining_chair', 240, 65, Math.PI], ['dining_chair', 300, 65, Math.PI], ['dining_chair', 360, 65, Math.PI], ['pendant', 300, -10, 0, 150], ['vase', 300, -10, 0, 75, .7], ['plant_small', 535, 150]],
  kitchen: [['kitchen', 130, -160], ['fridge', 330, -158], ['island', 110, 20], ['bar_stool', 50, 95], ['bar_stool', 110, 95], ['bar_stool', 170, 95], ['bath', 560, -140, -Math.PI / 2], ['plant_small', -20, -165, 0, 90, .6]],
  bedroom: [['rug_bed', -210, 10], ['bed', -210, -85], ['side_table', -340, -160, 0, 0, .8], ['side_table', -80, -160, 0, 0, .8], ['vase', -340, -160, 0, 44, .6], ['wardrobe', 340, -160], ['desk', 80, 150, Math.PI], ['dining_chair', 80, 95],
    ['lounge', -440, 90, 2.2], ['plant_tall', 480, 120, 0, 0, .9], ['shelves', -500, -100], ['books', -500, -100, 0, 100, .6]],
  study: [['rug_bed', -150, 0], ['desk', -250, -150], ['dining_chair', -250, -100, Math.PI], ['shelves', -540, 0, Math.PI / 2], ['books', -540, 0, Math.PI / 2, 100, .6], ['lounge', 200, 60, -2.4], ['ottoman', 300, -40], ['plant_tall', 520, -150], ['bed', 330, -80, 0, 0, .9]],
  bath: [['bath', 0, -60], ['plant_small', 220, 120]],
  bath_s: [['bath', -230, -150], ['plant_small', -260, 120, 0, 0, .8]],
  kitchen_s: [['kitchen', -100, -160], ['fridge', 130, -158], ['island', -190, 10, 0, 0, .8], ['bar_stool', -245, 85], ['bar_stool', -175, 85], ['plant_small', 240, -150, 0, 90, .6]],
  bedroom_s: [['rug_bed', -60, 10], ['bed', -60, -85], ['side_table', -190, -160, 0, 0, .8], ['side_table', 70, -160, 0, 0, .8], ['vase', -190, -160, 0, 44, .6], ['wardrobe', 200, -160], ['plant_tall', 230, 120, 0, 0, .9]],
  porch: [['lounge', -120, 0, 2.6], ['side_table', 0, 30, 0, 0, .8], ['planter', 160, -100], ['plant_tall', -230, -110, 0, 0, .8]],
};
const KIT_COL = { skin_a: '#e0b899', skin_b: '#96694d', skin_c: '#c7946f', hair_a: '#564438', hair_b: '#96683f', hair_c: '#3a332e', vest: '#d99553', band: '#f6efdf', helmet: '#f9f5ea', shirt_a: '#98a0a5', shirt_b: '#c4bdad', work: '#666b72', denim: '#6d7d92', chino: '#c4b294', top_cream: '#efe6d4', top_rust: '#b97250', top_sage: '#9aa68c', foliage_l: '#84975c', foliage_m: '#687d47', foliage_d: '#4b6238', conifer: '#5d7550', conifer_d: '#465d3d', trunk: '#75604a', carpaint: '#bdbbb5', carpaint2: '#8f9499', grass: '#a6a86c', blade: '#7c8e6e', stone: '#d2ccbf', cab: '#f7f5f0', chassis: '#8f8b84', tank: '#dedbd4', tyre: '#6b6761', rim: '#e9e6df', trailer: '#b9b5ad', deck: '#e0ceaf', tint: '#a9b4b5', board: '#f1ece1', beacon: '#d9a658', linen: '#e6dfd2', sand: P.sand, white: P.white, birch: P.birch, oak: '#b99670', walnut: '#8a6a4c', charcoal: P.charcoal, steel: '#a3a29d', concrete: P.concrete, sage: P.sage, foliage: P.foliageDeep, terra: P.terra, rubber: '#33312f', black: '#2f2e2c', cream: '#ebe5d8', mast: '#efece6', jib: '#efece6', cable: '#5d5a56' };
function kitMat(name) {
  const n = String(name || '').replace(/\.\d+$/, '');
  if (n === 'glass') return FH.kitGlass ??= mat('#d4dcdc', { transparent: true, opacity: .3, depthWrite: false });
  if (n === 'lamp') return FH.kitLamp ??= glowMat('#fff0d2', .55);
  return mat(KIT_COL[n] ?? P.clay, { rough: .95 });
}
/** The kit's pieces by name, once its file has landed (cb at once when it has). */
function withKit(cb) {
  if (FH.kit) { cb(FH.kit); return; }
  FH.waiters.push(cb);
  if (FH.asked) return;
  FH.asked = true;
  MODELS.track(new Promise(done => {
    MODELS.load(ASSETS + 'models/kit.glb', m => {
      m.traverse(o => { if (o.isMesh) { o.userData.kitName = String(o.material?.name || '').replace(/\.\d+$/, ''); o.material = kitMat(o.userData.kitName); o.castShadow = true; o.receiveShadow = true; if (o.material.transparent) { o.castShadow = false; o.userData.noAO = true; } } });
      FH.kit = {}; for (const c of [...m.children]) { FH.kit[c.name] = c; c.visible = false; }
      const w = FH.waiters.splice(0); for (const f of w) { try { f(FH.kit); } catch (e) { console.warn('Fieldhouse kit:', e); } }
      done();
    });
  }));
}
/** A piece of the kit as a fresh copy (its meshes shared), in cm. */
function kitPiece(name, scale) {
  const src = FH.kit?.[name]; if (!src) return null;
  const o = src.clone(true); o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(100 * (scale ?? 1)); o.visible = true; return o;
}
function furnish(room) {
  const r = room.userData.room, list = (room.userData.short && FURNISH[r + '_s']) || FURNISH[r] || [];
  for (const [name, x, z, turn, yy, sc] of [...list, ...(room.userData.stair && room.userData.short ? [['stair', 104, 152]] : [])]) { const o = kitPiece(name, sc); if (!o) continue; o.position.set(x, 26 + (yy ?? 0), z); o.rotation.y = turn ?? 0; room.add(o); }
}
/**
 * Planted things from the kit, placed when its file lands: list of [piece, x, z, scale, turn, y]. Each is kept in
 * S.plants (with a phase) so a part may sway them a little on its clock; o.sway false leaves a kind still (shrubs, cars).
 */
function plantAt(g, list, S) {
  withKit(() => { for (const [name, x, z, sc, turn, y] of list) { const o = kitPiece(name, sc ?? 1); if (!o) continue; o.position.set(x, y ?? 0, z); o.rotation.y = turn ?? 0; if (/^(tree|conifer)/.test(name)) { const hold = lod(new THREE.Group(), 1e9, 1300); hold.add(o); g.add(hold); if (S) (S.plants ??= []).push({ o, ph: x * .013 + z * .007 }); } else g.add(o); } });   // (trees stay out of the close-ups: a crown would fill a detail's frame)
}
/** The plants' sway at time t (s): a slow lean of a degree, each at its own phase. */
function sway(S, t) { for (const pl of S.plants ?? []) { pl.o.rotation.z = .011 * Math.sin(t * .9 + pl.ph); pl.o.rotation.x = .008 * Math.sin(t * .7 + pl.ph * 1.7); } }
/** A piece drawn pale (a crane, a machine beside the house): its own tones lifted toward the paper. */
const GHOST = { glass: '#e3e8e7', rubber: '#8d8982', charcoal: '#bdb8ae', steel: '#f1eee7', concrete: '#e9e5dc', terra: P.terra, oak: '#e6d9c2', lamp: '#f6f1e6', white: '#f8f6f1', mast: '#ddd8cd', jib: '#ddd8cd', cable: '#8d8982' };
function ghost(o, cast) { o.traverse(m => { if (m.isMesh) { m.material = mat(GHOST[m.userData.kitName] ?? '#f4f1ea', { rough: 1 }); m.castShadow = !!cast; } }); return o; }

// ---- the ground of a drawing: contour lines over its panel of the sheet (turned 45° so its edges run with the
// sheet's, fading out toward them), pads cut out of them (world-square rectangles [x, z, w, d] in the drawing's own
// cm), gravel on each pad
function groundOf(o) {
  o = o || {}; const g = new THREE.Group(), [W, Hs] = LAYOUT.panel, w = W, d = Hs * 2, c = Math.SQRT1_2;
  // a point of the drawing (x, z) in the turned decal's own (u along the sheet's right, v along its down)
  const uv = (x, z) => [(x - z) * c, (x + z) * c];
  const polys = (o.pads ?? []).map(([x, z, pw, pd]) => { const a = pw / 2 + 20, b = pd / 2 + 20; return [[x - a, z - b], [x + a, z - b], [x + a, z + b], [x - a, z + b]].map(([X, Z]) => uv(X, Z)); });
  const ct = contours(w, d, { hills: o.hills, step: o.step ?? .22, polys, tilt: o.tilt ?? 1.1, ppu: o.ppu });
  ct.rotation.y = Math.PI / 4; g.add(lod(ct, 1e9, 1500));
  for (const [x, z, pw, pd, seed] of o.pads ?? []) { const s = o.lawn ? lawn(pw, pd, seed ?? 5) : stipple(pw, pd, { y: .4, dots: 520, seed: seed ?? 5 }); s.position.x += x; s.position.z += z; g.add(s); }
  return g;
}
/** A lawn: a soft rounded patch of pale green, flecked, lying on the paper (refs/1-neighbourhood, sheet-a's Live). */
function lawn(w, d, seed) {
  const r = rng(seed * 13 + 1);
  // (no slope offset on the print: seen at 30° it would draw the lawn over anything under ~11 cm on it, a bed, a stone)
  const lw = decal(w + 260, d + 260, (c, W, D) => {
    const cx = W / 2, cy = D / 2, n = 28, pts = [];
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, k = .86 + r() * .14; pts.push([cx + Math.cos(a) * W / 2 * k, cy + Math.sin(a) * D / 2 * k]); }
    c.beginPath(); pts.forEach(([x, y], i) => { const [px, py] = pts[(i + n - 1) % n]; i ? c.quadraticCurveTo(px, py, (x + px) / 2, (y + py) / 2) : c.moveTo(x, y); }); c.closePath();
    c.fillStyle = 'rgba(170, 182, 132, .86)'; c.fill(); c.lineWidth = 2.2; c.strokeStyle = 'rgba(104, 122, 78, .5)'; c.stroke();
    c.fillStyle = 'rgba(96, 120, 70, .26)'; for (let i = 0; i < W * D / 900; i++) { const x = r() * W, y = r() * D; c.fillRect(x, y, 2, 2); }
  }, { ppu: .9, y: .3, order: 1, lit: false });
  lw.material.polygonOffset = false; return lw;
}
/** Paper-white ink trees and white figures at [x, z, h, kind, seed] / [x, z, turn, pose]. */
// (modelled trees from the Blender kit since the opening's reference: round and bare kinds a broadleaf, pines a conifer,
// each by its seed; hAt: the ground's height under one, on a slope)
function treesAt(g, list, S, hAt) { plantAt(g, list.map(([x, z, h, kind, seed]) => { const sd = Math.abs(Math.round(seed ?? x + z)), pine = kind === 'pine'; return [pine ? ['conifer_a', 'conifer_b'][sd % 2] : ['tree_a', 'tree_b', 'tree_c'][sd % 3], x, z, h / (pine ? 760 : 700) * (kind === 'bare' ? .85 : 1), sd * 1.7, hAt ? hAt(x, z) : 0]; }), S ?? (g.userData.plantS ??= {})); }
/** People from the Blender kit (2026-12-01, in place of the look's white pins), standing where they are put: a list of
 * [piece, x, z, turn (0 looks along +x), y]; kept out of the close-ups. Returns their holders, in order. */
function peopleAt(g, list, o) {
  return list.map(([name, x, z, turn, y]) => { const h = new THREE.Group(); h.name = 'person'; h.position.set(x, y ?? 0, z); h.rotation.y = turn ?? 0; g.add(o?.near ? h : lod(h, 1e9, o?.min ?? 1400)); withKit(() => { const q = kitPiece(name, 1); if (q) h.add(q); }); return h; });
}
/** An underdamped spring's answer to a step, 0 → 1 with its overshoot (z damping, w rad/s). */
const stepR = (t, z, w) => t <= 0 ? 0 : 1 - Math.exp(-z * t) * (Math.cos(w * t) + z / w * Math.sin(w * t));
/** The angle on the sheet of a way along the ground (dx, dz), turned so words along it read left to right. */
function wayAngle(dx, dz) { const sx = (dx - dz) / SQ2, sy = (dx + dz) / (2 * SQ2); return sx >= 0 ? Math.atan2(-sy, sx) : Math.atan2(sy, -sx); }
/** The angle on the sheet of the drawing's -z (a row of modules, a line of stations): lettering turned to run along it. */
const ALONG_Z = Math.atan2(.35355, .70711);
/** The player eases a move between its keys by a smoothstep: its inverse, so a loop's value runs in true time. */
const unsmooth = (u) => .5 - Math.sin(Math.asin(1 - 2 * Math.max(0, Math.min(1, u))) / 3);
/** A channel's stop index from a knob's value (0 → 1 over n stops), and how far it is between two. */
const stopOf = (v, n) => Math.max(0, Math.min(n - 1, (v ?? 0) * (n - 1)));
// ==== the part's own code follows

// ==== 05 LIVE (showcases/homes/PLAN.md; refs/1-neighbourhood, sheet-a's last panel): a small neighbourhood of finished
// homes, each from the same five modules in its own cladding and roof, matte canopy trees, dashed paths with people on
// them; the client's home (the Design knobs) among them, its roofs lifted so its rooms show. The evening (the light's
// chips) dims the sun and the paper, lights the windows warm, and lamps glow by the doors. In cm; the drawing lies at
// LAYOUT.live on the sheet.
// Channels: preset, clad, roof (the client's home), dusk (0 day → 1 evening), hl (a hotspot's piece: 1 your roof's
// solar array, 2 your glazing, 3 your deck; 11-16 a neighbour, ringed), clock (trees swaying, cloud shadows drifting).
// Anchors: yours, y-roof, y-glass, y-deck, plus one for each neighbour (n-1 … n-6).
// The evening (2026-11-29): the paper a deep slate-blue wash (the look's dusk), long warm pools of light out of every
// window, soffit and path lights, the neighbours dimmed so the client's home leads; by day, faint cloud shadows drift
// across the site, one every 12 s.
const O = LAYOUT.panels.live;
/** A piece of a module's roof (its terrace's glass rail): not a window, so never lit by the evening. */
const underRoof = (o) => { for (let p = o.parent; p; p = p.parent) if (p.name === 'roof') return true; return false; };
const YOURS = [-100, 0, 250];
// the neighbours: [x, z, turn, preset, cladding, roof], round the client's home and inside the drawing's frame
// (each a configuration a visitor can load: the lesson's pins name them)
const HOUSES = [
  [-2350, -450, 0, 2, 1, 0], [-650, -2050, Math.PI / 2, 1, 2, 1], [1450, -1350, 0, 3, 0, 0],
  [1900, 1000, -Math.PI / 2, 0, 2, 1], [-2050, 1650, Math.PI, 0, 3, 1], [450, 2450, Math.PI / 2, 1, 0, 0],
];

function build(p) {
  const root = new THREE.Group(), g = new THREE.Group(), A = {}, S = { key: '', halos: [], pools: [] };
  root.userData.anchors = A; root.userData.state = S; g.position.set(O[0], 0, O[1]); root.add(g); S.g = g; stageOf(g, O[0], O[1]);
  const pads = [[YOURS[0], YOURS[2], 1900, 1600, 5], ...HOUSES.map(([x, z, t], i) => { const w = Math.abs(Math.sin(t)) > .5 ? [1500, 1800] : [1800, 1500]; return [x, z, w[0], w[1], i + 11]; })];
  // ---- the gravel road: a stippled band round the client's lot and out to the drawing's edges, under the lawns
  { const road = decal(8400, 8400, (c, W, D) => {
      const k = W / 8400, P2 = (x, z) => [(x + 4200) * k, (z + 4200) * k], rr = rng(5);
      const draw = () => { c.beginPath(); c.ellipse(...P2(YOURS[0] + 80, YOURS[2] + 60), 1560 * k, 1330 * k, 0, 0, Math.PI * 2); c.stroke(); for (const pts of [[[1500, 300], [2500, 250], [4200, -300]], [[-600, 1500], [-900, 2700], [-700, 4200]], [[-1500, -300], [-2700, 350], [-4200, 900]], [[300, -1200], [200, -2600], [-300, -4200]]]) { c.beginPath(); c.moveTo(...P2(...pts[0])); c.quadraticCurveTo(...P2(...pts[1]), ...P2(...pts[2])); c.stroke(); } };
      c.lineCap = 'round'; c.strokeStyle = 'rgba(138, 128, 110, .5)'; c.lineWidth = 470 * k; draw();
      c.strokeStyle = '#e9e3d6'; c.lineWidth = 452 * k; draw();
      c.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 170000; i++) { c.fillStyle = rr() < .62 ? 'rgba(96,86,70,.5)' : 'rgba(255,255,255,.75)'; const q = 4 + rr() * 5; c.fillRect(rr() * W, rr() * D, q, q); }
    }, { ppu: .42, y: .2, order: 0, lit: false }); road.material.userData.nightK = .82; road.material.polygonOffset = false; g.add(road); }
  g.add(groundOf({ pads, lawn: true, hills: [[-2200, -3200, 2200, 4], [2600, 3000, 2000, 4], [-200, 3900, 1400, 2.5]], step: .24 }));
  // ---- the client's home set apart: its lot tinted warm over its lawn (the accent's soft tone), inside its ring
  { const r = rng(77), mine = decal(2300, 1900, (c, W, D) => {
      const cx = W / 2, cy = D / 2, n = 28, pts = [];
      for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, k = .9 + r() * .1; pts.push([cx + Math.cos(a) * W / 2 * k, cy + Math.sin(a) * D / 2 * k]); }
      c.beginPath(); pts.forEach(([x, y], i) => { const [px, py] = pts[(i + n - 1) % n]; i ? c.quadraticCurveTo(px, py, (x + px) / 2, (y + py) / 2) : c.moveTo(x, y); }); c.closePath();
      c.fillStyle = 'rgba(176, 190, 134, .0)'; c.fill();
    }, { ppu: .9, y: .5, order: 2, lit: false });
    mine.position.x += YOURS[0]; mine.position.z += YOURS[2]; g.add(mine); }
  // ---- the neighbours: their homes far from the camera's close look (no rooms), their glass shared so evening lights it
  S.glass = new THREE.MeshStandardMaterial({ color: '#6f675b', transparent: true, opacity: .72, depthWrite: false, emissive: '#f6c27a', emissiveIntensity: 0, roughness: .4 });
  S.mine = new THREE.MeshStandardMaterial({ color: '#5d574d', transparent: true, opacity: .7, depthWrite: false, emissive: '#ffb04a', emissiveIntensity: 0, roughness: .4 });
  S.myLamp = glow('#ffb860', 300, 0); g.add(S.myLamp);   // (by its porch steps: placed with the home)
  S.mySpill = pool('#ffc070', 1300, 0); S.mySpill.scale.set(1900, 1, 1100); S.mySpill.position.set(YOURS[0], .6, YOURS[2] + 640); g.add(S.mySpill);
  S.dimMats = []; S.rings = [];
  HOUSES.forEach(([x, z, turn, pi, ci, ri], i) => {
    const spec = homeSpec(pi, ci, ri), h = homeOf(spec, { bare: true });
    h.root.position.set(x, 0, z); h.root.rotation.y = turn; g.add(h.root);
    h.root.traverse(o => { if (o.isMesh && o.material === FH.pane && !underRoof(o)) o.material = S.glass; else if (o.isMesh && o.material && !o.material.transparent && o.material.color) { const own = o.material.clone(); own.userData = { base: own.color.clone() }; o.material = own; S.dimMats.push(own); } });
    // the evening's long pools of window light out of each glazed side, toward the front
    const c = Math.cos(turn), sn = Math.sin(turn);
    for (const m of spec.modules) { if (m.at[1] > 100 && m.front !== 'glass') continue; const [L, , Wd] = m.size, out = Wd / 2 + (m.at[1] > 100 ? 420 : 300), lx = m.at[0], lz = m.at[2] + out;
      const pl = pool('#ffb257', 1, 0); pl.scale.set(L * 1.05, 1, m.at[1] > 100 ? 760 : 620); pl.rotation.y = turn; pl.position.set(x + lx * c + lz * sn, .5, z - lx * sn + lz * c); g.add(pl); S.pools.push(pl); }
    // its ring when its hotspot is open
    { const seg = []; for (let k = 0; k < 48; k++) { const a0 = k / 48 * Math.PI * 2, a1 = (k + 1) / 48 * Math.PI * 2; seg.push([x + Math.cos(a0) * 1000, 3, z + Math.sin(a0) * 850], [x + Math.cos(a1) * 1000, 3, z + Math.sin(a1) * 850]); } const ring = dotted(seg, { col: P.terra, w: 2.2, dash: 26, gap: 14, opacity: 1 }); ring.visible = false; g.add(ring); S.rings.push(ring); }
    const top = Math.max(...h.mods.map(m => m.userData.rest[1])) + 340;
    A[`n-${i + 1}`] = [O[0] + x, top, O[1] + z];
    const lamp = glow('#ffc070', 260, 0); lamp.position.set(x + Math.cos(turn) * 700, 120, z - Math.sin(turn) * 700); g.add(lamp); S.halos.push(lamp);
  });
  // ---- the paths: dashed curves from home to home, people walking them on the clock
  // (the lanes are the gravel road's own lines: in from the west, round the client's lot and out east; up from the south,
  // round its west side and out north)
  const lanes = [
    [[-4200, 900], [-2700, 350], [-1560, -250], [-900, -820], [-20, -1020], [1100, -640], [1540, 310], [2500, 250], [4200, -300]],
    [[-700, 4200], [-900, 2700], [-680, 1520], [-1300, 1080], [-1580, 310], [-1100, -640], [-20, -1020], [200, -2600], [-300, -4200]],
  ];
  S.lanes = lanes.map(pts => new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 2, z)), false, 'centripetal', .5));
  for (const c of S.lanes) { const seg = []; for (let i = 0; i < 120; i++) seg.push(c.getPointAt(i / 120).toArray(), c.getPointAt((i + 1) / 120).toArray()); g.add(dotted(seg, { col: P.line, w: 1.1, dash: 26, gap: 22, opacity: .55 })); const e = c.getPointAt(.97), d = c.getTangentAt(.97); g.add(arrowHead([e.x, 3, e.z], [d.x, d.z], P.line, .9)); }
  // people by the road and in the gardens, standing (none through the opening's title, none walking on the spot)
  peopleAt(g, [['person_c', 2300, 420, 2.6], ['person_a', 2230, 480, .4], ['person_b', 260, -1000, 1.2], ['person_e', 480, 1060, .9], ['person_d', 405, 1110, .5]]);
  // path lights: a low bollard every 7 m along each lane, its glow and its pool at evening
  S.paths = [];
  for (const c of S.lanes) for (let u = .06; u < .96; u += .085) { const q = c.getPointAt(u), d = c.getTangentAt(u), x = q.x - d.z * 265, z = q.z + d.x * 265; const post = pbox(10, 70, 10, FH.bollard ??= mat('#5d5a56')); post.position.set(x, 0, z); g.add(post); const gl = glow('#ffc070', 180, 0); gl.position.set(x, 72, z); g.add(gl); const pl = pool('#ffc070', 360, 0); pl.position.set(x, .6, z); g.add(pl); S.paths.push(gl, pl); }
  // cloud shadows: soft dark blots drifting across the drawing by day, one passing every 12 s
  S.clouds = []; for (let i = 0; i < 3; i++) { const cl = pool('#4e4636', 1, .09); cl.scale.set(3200 + i * 500, 1, 2100 + i * 300); cl.renderOrder = 3; g.add(cl); S.clouds.push(cl); }
  // ---- trees: matte canopies round the homes (the neighbourhood's own), ink trees at its edge
  const r = rng(41);
  // (none stands before a home's corner or on the drawing's dimension lines)
  // (each placed where, on Live's view, its trunk and canopy cover no home, keep off the client's ring and lot, the
  // dimension lines, the callout, the paths and one another)
  // (modelled broadleaf trees from the Blender kit, three kinds, each turned and scaled its own way; those by the client's
  // home stand to its left and behind it as the opening frames it, none in front of its glass)
  { const kinds = ['tree_a', 'tree_b', 'tree_c'], list = [];
    for (const [x, z, h] of [[-1660, -1090, 700], [-150, -2860, 760], [2390, -1730, 700], [3250, 1700, 640], [1560, 2100, 720], [-140, 2850, 760], [2450, 140, 600], [-1900, -2200, 740], [-2900, -1880, 620], [2900, -1650, 560], [2700, 2500, 600],
      [-1330, -260, 760], [-1380, 520, 640], [-1050, -900, 700], [1350, 1950, 560]]) list.push([kinds[Math.floor(r() * 3)], x, z, h / 760 * (1.1 + r() * .22), r() * 6.28]);
    plantAt(g, list, S); }
  // ---- cars on the gravel (a saloon and an estate from the Blender kit); a few plants by each neighbour's front
  plantAt(g, [['car', -400, -1150, 1, .2], ['car_b', 240, -1840, 1, 1.42], ['car', 1560, 620, 1, 1.75], ['car_b', -1650, 1250, 1, 2.6]], S);
  { const list = [], rr = rng(31);
    for (const [x, z, turn] of HOUSES) { const c = Math.cos(turn), sn = Math.sin(turn);
      for (const [name, lx, lz, sc] of [['grass_a', 660, 330, 1.1], ['shrub_b', 670, 130, 1.1], ['spiky_a', -650, 450, 1], ['ground_b', 640, -120, 1.2], ['grass_b', -660, 250, 1.1]]) list.push([name, x + lx * c + lz * sn, z - lx * sn + lz * c, sc * (.9 + rr() * .3), rr() * 6]); }
    plantAt(g, list, S); }
  // ---- the drawing's own words, as the sheet letters them: two dimension lines along the cluster's front edges, COMPLETED
  // HOMES along them; SET IN ONE DAY along the client's home; a dashed ring round its lawn
  S.dayInk = []; S.nightInk = [];
  const dim = (a, b, text, f = .5) => { for (const night of [false, true]) dimOne(a, b, text, f, night); };
  const dimOne = (a, b, text, f, night) => {
    const col = night ? '#f2b49c' : P.terra, d = [b[0] - a[0], b[2] - a[2]], L = Math.hypot(...d), n = [-d[1] / L * 60, d[0] / L * 60];
    const ln = solidLines([a, b, ...slash(a[0], 2, a[2]), ...slash(b[0], 2, b[2]), [a[0] - n[0], 2, a[2] - n[1]], [a[0] + n[0], 2, a[2] + n[1]], [b[0] - n[0], 2, b[2] - n[1]], [b[0] + n[0], 2, b[2] + n[1]]], { col, w: 1.1, opacity: .9 });
    const hold = new THREE.Group(), near = lod(new THREE.Group(), 7000); hold.add(ln); near.add(hold); g.add(near); (night ? S.nightInk : S.dayInk).push(hold);
    const ang = Math.atan2(-(d[0] - d[1]) * .5 / SQ2, (d[0] + d[1]) / SQ2 * 0 + (d[0] - d[1]) / SQ2) ;
    const sx = (d[0] - d[1]) / SQ2, sy = (d[0] + d[1]) / (2 * SQ2), turn = Math.atan2(-sy, sx);
    const m = [a[0] + (b[0] - a[0]) * f, 0, a[2] + (b[2] - a[2]) * f], l = lettering([{ text, px: 12, weight: 700, col, track: .22 }], { scale: 4.8, align: 'center', base: 'bottom', turn: turn > Math.PI / 2 || turn < -Math.PI / 2 ? turn + Math.PI : turn });
    l.position.set(m[0] + n[0] * .8, 2, m[2] + n[1] * .8); hold.add(l); void ang;   // (close up only: too small to read on the whole sheet, as the sheet's own words)
  };
  dim([-3700, 2, 2000], [-3700, 2, -1000], 'COMPLETED HOMES', .3);
  dim([-2100, 2, 3700], [1700, 2, 3700], 'EACH SET IN ONE DAY', .3);
  { const seg = []; for (let i = 0; i < 64; i++) { const a0 = i / 64 * Math.PI * 2, a1 = (i + 1) / 64 * Math.PI * 2; seg.push([YOURS[0] + Math.cos(a0) * 1200, 3, YOURS[2] + Math.sin(a0) * 1000], [YOURS[0] + Math.cos(a1) * 1200, 3, YOURS[2] + Math.sin(a1) * 1000]); } g.add(dotted(seg, { col: P.line, w: 1.1, dash: 22, gap: 16, opacity: .7 })); }
  return root;
}

/**
 * The client's lot planted for the home that stands on it (in the home's own cm): a mulch bed hugging its front, right
 * of the deck, and round its right end; in it shrubs, grasses, spiky plants and groundcover, the tall ones by the wall;
 * tufts by its left end; stepping stones from the deck's steps toward the road; stools and a low table on the lawn.
 */
function lotOf(spec, S) {
  const G = new THREE.Group(), rr = rng(19 + spec.modules.length), ground = spec.modules.filter(m => m.at[1] === 0);
  const zb = ground.some(m => m.at[0] > 0 && m.at[2] < 0) ? -430 : -10, dx = spec.porch ? spec.porch.at[0] + spec.porch.size[0] / 2 + 20 : -200;
  const outline = rounded([[dx, 424], [dx, 620], [420, 670], [670, 660], [800, 540], [820, 180], [800, zb - 60], [604, zb - 60], [604, 424]], [0, 70, 120, 110, 110, 120, 70, 0, 0], 6);
  const bed = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape(outline.map(([x, z]) => new THREE.Vector2(x, -z))), { depth: 5, bevelEnabled: false }).rotateX(-Math.PI / 2), FH.mulchMat ??= mat('#6f5a47', { rough: 1 }));
  bed.receiveShadow = true; bed.castShadow = false; G.add(bed);
  // (spaced so the mulch shows between them: grasses and spiky plants as many as shrubs)
  const tall = ['grass_a', 'shrub_a', 'spiky_a', 'grass_a', 'shrub_b', 'spiky_a'], low = ['ground_b', 'spiky_b', 'grass_b', 'ground_b', 'grass_b', 'spiky_b'], list = [];
  // the right end: a tall row by the wall, a low one outside it
  for (let z = zb, i = 0; z < 560; z += 128, i++) { list.push([tall[i % 6], 655 + rr() * 20, z + rr() * 30, .8 + rr() * .3, rr() * 6]); list.push([low[(i + 2) % 6], 748 + rr() * 24, z + 64 + rr() * 30, .8 + rr() * .3, rr() * 6]); }
  // the front, right of the deck
  for (let x = dx + 50, i = 0; x < 600; x += 124, i++) { list.push([tall[(i + 3) % 6], x + rr() * 20, 470 + rr() * 20, .75 + rr() * .3, rr() * 6]); list.push([low[i % 6], x + 62 + rr() * 24, 585 + rr() * 24, .8 + rr() * .3, rr() * 6]); }
  // tufts by the left end and the deck's far corner
  for (const [x, z, k] of [[-690, 200, 'grass_a'], [-700, 60, 'spiky_a'], [-680, 330, 'ground_b'], [-650, 480, 'grass_b']]) list.push([k, x, z, .9 + rr() * .3, rr() * 6]);
  plantAt(G, list, S);
  // stepping stones from the foot of the deck's steps toward the road
  const stone = FH.stoneMat2 ??= mat('#b3ad9f'), sx = spec.porch ? spec.porch.at[0] - spec.porch.size[0] / 2 + 120 : -470, sz = spec.porch ? spec.porch.at[1] + spec.porch.size[1] / 2 + 130 : 800;
  for (let i = 0; i < 5; i++) { const st = new THREE.Mesh(shared('stepstone2', () => new THREE.CylinderGeometry(33, 36, 6, 9)), stone); st.position.set(sx - i * 8 - (i % 2) * 30, 3, sz + i * 74); st.rotation.y = i * 1.3; st.scale.set(1.1, 1, .8); st.receiveShadow = true; G.add(st); }
  // two stools and a low table on the lawn in front of the bed
  const wood = FH.stoolMat2 ??= mat('#9c7b5a'); for (const [x, z, r, h] of [[330, 770, 30, 44], [255, 800, 17, 40], [395, 815, 17, 40], [330, 850, 17, 40]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r * .85, h, 14).translate(0, h / 2, 0), wood); c.position.set(x, 0, z); c.castShadow = c.receiveShadow = true; G.add(c); }
  return G;
}

function update(root, p, ch) {
  const S = root.userData.state, A = root.userData.anchors; if (!S) return;
  const g = S.g, pi = Math.round(stopOf(ch.preset, 4)), ci = Math.round(stopOf(ch.clad, 4)), ri = Math.round(stopOf(ch.roof, 2)), key = `${pi}|${ci}|${ri}`;
  // ---- the client's home: built again when its choice changes, its roofs lifted so its rooms show
  if (key !== S.key) {
    S.key = key; if (S.home) g.remove(S.home.root);
    const spec = homeSpec(pi, ci, ri); S.home = homeOf(spec, { near: 5600, lived: true }); S.home.root.position.set(...YOURS); g.add(S.home.root);
    const pc = spec.porch ? [spec.porch.at[0] - spec.porch.size[0] / 2 + 120, spec.porch.at[1] + spec.porch.size[1] / 2 + 90] : [-450, 700];
    S.myLamp.position.set(YOURS[0] + pc[0], 110, YOURS[2] + pc[1]);
    S.home.root.traverse(o => { if (o.isMesh && (o.material === FH.pane || o.material === S.glass) && !underRoof(o)) o.material = S.mine; });
    if (S.lot) g.remove(S.lot); S.lot = lotOf(spec, S); S.lot.position.set(...YOURS); g.add(S.lot);
    // the solar-ready roof: an 8.4 kW array on the top modules (racked on a flat roof, flush on a gable's front slope)
    // the solar-ready roof: an 8.4 kW array on the largest top module, mounted in its roof (flush on a gable's front
    // slope, racked in two rows on a flat deck), so it lies on the roof whatever the roof does
    for (const gl of S.soffit ?? []) g.remove(gl);
    const top = Math.max(...spec.modules.map(m => m.at[1])), pv = S.pvMat = mat('#2c313a', { own: true, rough: .4 }), frameM = FH.pvFrame ??= mat('#c9c6bf');
    const tmod = S.home.mods.filter(m => m.userData.rest[1] === top + B).sort((a, b) => b.userData.spec.size[0] - a.userData.spec.size[0] || b.userData.rest[2] - a.userData.rest[2])[0];
    S.solar = new THREE.Group();
    { const [L, , Wd] = tmod.userData.spec.size, n = Math.floor((L - 160) / 110);
      if (ri > 0) { const rise = Wd * .42, half = Wd / 2 + 22, ang = Math.atan2(rise, half), slope = Math.hypot(half, rise), fr = new THREE.Group(); fr.position.set(0, rise / 2 + 9, half / 2); fr.rotation.x = ang; for (let k = 0; k < n; k++) { const pnl = pbox(100, 4, slope * .6, pv); pnl.position.set(-L / 2 + 135 + k * 110, 9, -slope * .05); fr.add(pnl); } S.solar.add(fr); }
      // (a flat roof: two rows of large panels lying flush, clear of the skylight, inside the rim)
      else { const m = L >= 1150 ? 4 : 3, c = L * .2; for (let r = 0; r < 2; r++) for (let k = 0; k < m; k++) { const pnl = pbox(168, 5, 104, pv); pnl.position.set(c + (k - (m - 1) / 2) * 176, 22, -56 + r * 112); S.solar.add(pnl); } void frameM; }
      tmod.userData.roof.add(S.solar); }
    S.soffit = []; for (const m of spec.modules.filter(m => m.front === 'glass')) { const gl = glow('#ffd28a', 220, 0); gl.position.set(YOURS[0] + m.at[0], m.at[1] + B + m.size[1] - 20, YOURS[2] + m.at[2] + m.size[2] / 2 + 30); g.add(gl); S.soffit.push(gl); }
    const liv = spec.modules.find(m => m.room === 'living') ?? spec.modules[0], tm = tmod.userData.spec;
    S.yAnch = { roof: [YOURS[0] + tm.at[0] - tm.size[0] * .2, tm.at[1] + B + H0 + 90, YOURS[2] + tm.at[2]], glass: [YOURS[0] + liv.at[0] + liv.size[0] * .34, 150, YOURS[2] + liv.at[2] + liv.size[2] / 2 + 10], deck: spec.porch ? [YOURS[0] + spec.porch.at[0] - 150, 55, YOURS[2] + spec.porch.at[1] + 60] : null };
  }
  // ---- the evening: the look's dusk, the glass lit, the lamps on
  const dk = eio(Math.max(0, Math.min(1, ch.dusk ?? 0))), hl = Math.round(ch.hl ?? 0);
  TUNE.dusk = dk;
  // the neighbours dimmed toward their silhouettes in the evening, so the client's lit home leads
  if (S.dimK !== dk) {
    S.dimK = dk; for (const m of S.dimMats) m.color.copy(m.userData.base).multiplyScalar(1 - .42 * dk);
    // the lawns and the lots printed on the paper (unlit prints) go down with it toward the slate wash
    if (!S.prints) { S.prints = []; g.traverse(o => { if (o.isMesh && o.userData.print && o.material?.isMeshBasicMaterial) { o.material.userData.base ??= o.material.color.clone(); S.prints.push(o.material); } }); }
    for (const m of S.prints) m.color.copy(m.userData.base).lerp(new THREE.Color('#5d6a80'), (m.userData.nightK ?? .55) * dk);
    for (const n of ['foliage_l', 'foliage_m', 'foliage_d', 'trunk', 'carpaint', 'carpaint2', 'grass', 'blade']) { const m = kitMat(n); m.userData.day ??= m.color.clone(); m.color.copy(m.userData.day).lerp(new THREE.Color('#3f4a58'), .5 * dk); }
  }
  for (const h of S.dayInk) h.visible = dk < .5; for (const h of S.nightInk) h.visible = dk >= .5;
  for (const gl of S.paths) { gl.material.opacity = (gl.isSprite ? .8 : .55) * dk; gl.visible = dk > .02; }
  for (const gl of S.soffit ?? []) { gl.material.opacity = .9 * dk; gl.visible = dk > .02; }
  // the hotspots: the array, the glass, the deck lit when theirs is open; a neighbour ringed
  if (S.pvMat) { S.pvMat.emissive.set(hl === 1 ? P.terra : '#000000'); S.pvMat.emissiveIntensity = hl === 1 ? .6 : 0; }
  S.rings.forEach((r, i) => { r.visible = hl === 11 + i; });
  // (the neighbours' windows lit low, so the client's home leads the evening)
  S.glass.opacity = .72; S.glass.emissiveIntensity = .5 * dk; S.glass.color.set('#6f675b').lerp(new THREE.Color('#b8a88c'), dk);
  // the client's home lit warmer and brighter than its neighbours (its rooms still seen through its glass)
  S.mine.opacity = .7 + .06 * dk; S.mine.emissiveIntensity = 1.7 * dk; S.mine.color.set('#5d574d').lerp(new THREE.Color('#ffd089'), dk);
  S.myLamp.material.opacity = .85 * dk; S.myLamp.visible = dk > .02; S.mySpill.material.opacity = .7 * dk; S.mySpill.visible = dk > .02;
  for (const h of S.halos) { h.material.opacity = .55 * dk; h.visible = dk > .02; }
  for (const p of S.pools) { p.material.opacity = .26 * dk; p.visible = dk > .02; }
  // ---- people on the paths
  const t = unsmooth(ch.clock ?? 0) * 600;
  sway(S, t);
  A.yours = [O[0] + YOURS[0], Math.max(...S.home.mods.map(m => m.userData.rest[1])) + 560, O[1] + YOURS[2]];
  const ya = S.yAnch ?? {}; A['y-roof'] = ya.roof ? [O[0] + ya.roof[0], ya.roof[1], O[1] + ya.roof[2]] : null; A['y-glass'] = ya.glass ? [O[0] + ya.glass[0], ya.glass[1], O[1] + ya.glass[2]] : null; A['y-deck'] = ya.deck ? [O[0] + ya.deck[0], ya.deck[1], O[1] + ya.deck[2]] : null;
  S.mine.emissiveIntensity = Math.max(S.mine.emissiveIntensity, hl === 2 ? 1.2 : 0); if (hl === 2 && dk < .02) { S.mine.opacity = .6; S.mine.color.set('#ffd089'); }
  // the cloud shadows by day: across the drawing from its top left, staggered so one passes every 12 s
  for (const [i, cl] of S.clouds.entries()) { const u = ((t / 36 + i / 3) % 1 + 1) % 1, [sx, sy] = [-4200 + u * 8400, -1400 + i * 1100 + u * 600], [x, z] = onSheet(sx, sy); cl.position.set(x, .9, z); cl.material.opacity = .085 * (1 - dk) * Math.sin(Math.PI * u); cl.visible = dk < .98; }
}

;return { build: typeof build === 'function' ? build : null, update: typeof update === 'function' ? update : null };
})();
if (!__components["village"].build) throw new Error("3D component \"village\" defines no function build(p, x).");
const __drawOver = null;
return { components: __components, setup: typeof setup === 'function' ? setup : null, render: typeof render === 'function' ? render : null, overlay: __overlay, drawOver: __drawOver ? (c, s) => __drawOver(c, s, 0, __x) : null };
}
