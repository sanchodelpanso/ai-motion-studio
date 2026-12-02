const __MEDIA = new URL('./media/', import.meta.url).href;
// demystifying-aperture: the stage's look and parts as one module (src/lesson/build.ts)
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
/* RECIPE — Golden Hour Diorama (3D): the aperture lesson's v2 look (showcases/photography/v2/README.md).
   A toy diorama at golden hour, lit and baked in Blender (showcases/photography/v2/diorama.py) and drawn here with no
   live lights: its surfaces carry baked light maps (MeshLambertMaterial: their own texture × the light, plus a window's
   glow), the glossy toys add live reflections of the sunset sky (golden(), a specular-only environment), a warm haze
   thickens toward the mountains, and the sunset sky stands behind (setSky). The lens, built in code, is lit only by its
   environment: a dark studio with a soft top box, a cool fill and a warm sun streak from the sun's side.
   Units: 1 unit = 1 mm; y is up, the floor is y = 0.
   FX, set by a part from its channels (lensfx): blur 0 (sharp) … 1 (the most); focus, mm from the camera to what is
   sharp; exposure, a multiplier; coc, the largest circle of confusion (at blur 1, far behind the focus) as a fraction of
   the picture's width; blades, the iris's turn (radians) and round, how round it is (wide open, 0 … 1); lights, the
   point lights ([x, y, z] world mm, and their colour), drawn as real bokeh: nine-sided orbs as large as their circles
   of confusion, dimmer as they grow, hidden behind what stands in front of them. zebra 0 … 1: what is clipped striped,
   as a camera's highlight warning; plane 0 … 1: the slice in focus tinted amber, its near and far edges drawn; dusk
   0 … 1: the golden hour fallen to a blue hour, the lamps left warm.
   Three.js add-ons come as ADD; models, textures and HDR pictures as MODELS (load, texture, hdr). */
const P = {
  // the interface's tokens, for the rare world part that shows one (the lens's index mark and its glow are amber)
  canvas: '#0E1013', surface: '#14171B', subtle: '#1C2025', border: '#2A2F36', ink: '#EDEAE4', inkSoft: '#A3A9B0',
  teal: '#F8A933', mint: '#F8A933', amber: '#F8A933', coral: '#E5604F', blue: '#7E97BF',
  // optical hardware: satin black anodizing, gunmetal, warm engraving, a warm glint off the coating
  charcoal: '#1E2227', slate: '#353B43', glint: '#FFB45A', black: '#08090B', rubber: '#131619', chrome: '#C9CED4',
  engrave: '#E9E3D6', light: '#FFF3DC',
};
// TUNE: exposure; env (the studio's strength on the lens); sky (the sky's brightness); fog (its density per mm) and
// fogColor; sat and warm (the grade); vignette; bokeh (the orbs' brightness).
// clip: the scene light (after exposure) from which a highlight counts as clipped, for the zebra; lamp: the scene light
// above which a thing is a light itself (a bulb, a lit window: always clipped, never striped); duskTint and duskKeep:
// the blue hour's colour over the sunlit world, and the light (from, to) above which a lamp keeps its own.
// studio…: the lens's own room (its backdrop, its light on the lens, its grade, its floor's grey, how much the floor mirrors).
const TUNE = { studioBg: '#232427', studioFog: .008, studioEnv: 2.3, studioVignette: .12, studioSat: 1.06, studioWarm: 0, studioFloor: '#4A4B4E', mirror: 1, lamp: 3.4, exposure: .9, env: 1.35, sky: .8, fog: .00015, fogColor: '#3E2818', sat: 1.24, warm: .045, con: 1.22, vignette: .4, bokeh: 1.6, clip: 3.5, duskTint: [.3, .4, .74], duskKeep: [1.6, 5] };
const FX = { on: false, blur: 0, focus: 0, band: .09, exposure: 1, coc: .024, blades: 0, round: .5, lights: [], lightColor: [1, .55, .2], zebra: 0, plane: 0, dusk: 0 };

// ---- materials, each made once ----
const __mats = new Map();
function mat(col, o) {
  o = o || {};
  const key = col + JSON.stringify(o);
  if (!__mats.has(key)) __mats.set(key, new THREE.MeshStandardMaterial({ color: col, roughness: o.rough ?? .6, metalness: o.metal ?? 0, envMapIntensity: o.env ?? .7, side: o.side ?? THREE.FrontSide, ...(o.transparent && { transparent: true, opacity: o.opacity ?? 1, depthWrite: o.depthWrite ?? true }) }));
  return __mats.get(key);
}
const metal = (col, rough) => mat(col, { metal: .85, rough: rough ?? .3, env: 1.1 });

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
// a soft dark ellipse lying on what a thing stands on: its contact shadow (w across x, d along z)
function contact(w, d, strength) {
  const t = canvasTexture(256, 256, (x) => {
    const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, `rgba(6, 5, 4, ${strength ?? .3})`); g.addColorStop(.55, `rgba(6, 5, 4, ${(strength ?? .3) * .45})`); g.addColorStop(1, 'rgba(6, 5, 4, 0)');
    x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = .2; m.userData.flat = true; m.renderOrder = -1;
  return m;
}

// ---- the world's light: baked, the sky's reflections, the haze ----
const __S = { scene: null, renderer: null, pm: null, golden: null, goldenWait: [], skyUrl: null };
/** The sunset sky behind everything, and the environment the glossy toys reflect (an equirectangular HDR picture). */
function setSky(url) {
  if (__S.skyUrl === url) return;
  __S.skyUrl = url;
  MODELS.hdr(url).then(t => {
    const s = __S.scene;
    if (s) { if (s.background && s.background === __S.studioBg) __S.sky = t; else s.background = t; s.backgroundIntensity = TUNE.sky; }
    if (__S.pm) { __S.golden = __S.pm.fromEquirectangular(t).texture; __S.goldenWait.splice(0).forEach(f => f(__S.golden)); }
  }, e => console.warn('The sky did not load:', e));
}
/** The sunset sky as an environment for a material's reflections, when it has loaded. */
function golden(cb) { if (__S.golden) cb(__S.golden); else __S.goldenWait.push(cb); }
/**
 * A material for what was baked: its own texture times its light map (TEXCOORD_1), with an optional glow (a window's,
 * an emissive map) in HDR. `intensity` is the bake's (light map value × intensity = the irradiance it stands for).
 */
function baked(map, lightMap, intensity, o) {
  o = o || {};
  const m = new THREE.MeshLambertMaterial({ map: map || null, color: o.color ?? '#FFFFFF', lightMap, lightMapIntensity: intensity, vertexColors: !!o.vertexAlpha, transparent: !!o.vertexAlpha, alphaTest: o.alphaTest ?? 0, side: o.side ?? THREE.FrontSide, depthWrite: !o.vertexAlpha });
  if (lightMap) lightMap.channel = 1;
  if (o.glow || o.glowMap) { m.emissive = new THREE.Color(o.glow ?? '#FFB066'); m.emissiveMap = o.glowMap ?? null; m.emissiveIntensity = o.glowStrength ?? 6; }
  return m;
}
/**
 * A glossy toy's material: its colour lit by its light map (no sky light on top: the bake has it), and the sunset's
 * reflections, live, as the camera moves (golden()).
 */
function glossy(map, lightMap, intensity, o) {
  o = o || {};
  const m = new THREE.MeshStandardMaterial({ map: map || null, color: o.color ?? '#FFFFFF', roughness: o.rough ?? .3, metalness: o.metal ?? 0, roughnessMap: o.roughnessMap ?? null, metalnessMap: o.metalnessMap ?? null, normalMap: o.normalMap ?? null, lightMap, lightMapIntensity: intensity, envMapIntensity: o.env ?? 1 });
  if (lightMap) lightMap.channel = 1;
  if (o.glow || o.glowMap) { m.emissive = new THREE.Color(o.glow ?? '#FFB066'); m.emissiveMap = o.glowMap ?? null; m.emissiveIntensity = o.glowStrength ?? 6; }
  // a pane of clear glass (a toy's windscreen): see-through, its reflections kept
  if (o.glass != null) { m.transparent = true; m.opacity = o.glass; m.depthWrite = false; m.side = THREE.DoubleSide; m.roughness = .08; }
  // the environment's diffuse light left out: the light map is it already
  m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_maps>', THREE.ShaderChunk.lights_fragment_maps.replace('iblIrradiance += getIBLIrradiance( geometry.normal );', '')); };
  m.customProgramCacheKey = () => 'glossy-baked';
  golden(env => { m.envMap = env; m.needsUpdate = true; });
  return m;
}

// ---- the studio's floor: satin grey, lighter towards the camera, melting into the backdrop behind; it mirrors one part (`of`) softly ----
// (drawn in the studio only, as anything marked userData.indoors; the mirror is the part alone, drawn from under the
// floor into a picture of its own each studio frame)
function studioFloor(of) {
  const m = new THREE.ShaderMaterial({
    uniforms: { tMirror: { value: null }, toMirror: { value: new THREE.Matrix4() }, bg: { value: new THREE.Color() }, floorCol: { value: new THREE.Color() }, k: { value: .5 }, eye: { value: new THREE.Vector3() }, px: { value: new THREE.Vector2(1, 1) } },
    vertexShader: 'uniform mat4 toMirror; varying vec4 vM; varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vM = toMirror * w; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform sampler2D tMirror; uniform vec3 bg; uniform vec3 floorCol; uniform float k; uniform vec3 eye; varying vec4 vM; varying vec3 vW;
      void main() {
        vec3 d = eye - vW; float l = length(d), up = d.y / l;
        // the light pools on the near floor and dies away behind
        vec3 col = mix(floorCol, bg, smoothstep(90.0, 560.0, l - 40.0));
        vec2 uv = vM.xy / vM.w;
        float spin = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831853;
        vec4 acc = vec4(0.0);
        // satin: the mirrored part spread, a little wider along the view than across it
        for (int i = 0; i < 20; i++) { float r = sqrt((float(i) + .5) / 20.0) * .022, a = float(i) * 2.39996323 + spin; acc += textureLod(tMirror, uv + vec2(cos(a) * .8, sin(a) * 1.5) * r, 1.5); }
        acc /= 20.0;
        float f = k * mix(.55, 1.0, pow(1.0 - clamp(up, 0.0, 1.0), 2.0));
        gl_FragColor = vec4(col * (1.0 - .82 * f * acc.a) + acc.rgb * f, 1.0);
      }`,
    depthWrite: false, fog: false, toneMapped: true,
  });
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(2600, 96), m);
  mesh.rotation.x = -Math.PI / 2; mesh.position.y = .05; mesh.renderOrder = -3; mesh.frustumCulled = false;
  mesh.userData.indoors = true; mesh.userData.noPick = true; mesh.userData.mirrorOf = of;
  __S.mirror = mesh;
  return mesh;
}
const __M = { rt: null, cam: new THREE.PerspectiveCamera(), eye: new THREE.Vector3(), at: new THREE.Vector3(), up: new THREE.Vector3(), q: new THREE.Quaternion() };
function __mirror(renderer, scene, camera, size) {
  const floor = __S.mirror, of = floor?.userData.mirrorOf;
  if (!floor?.parent || !of?.parent) return;
  const w = Math.max(2, size.x >> 1), h = Math.max(2, size.y >> 1);
  if (!__M.rt || __M.rt.width !== w || __M.rt.height !== h) { __M.rt?.dispose(); __M.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); }
  // the camera under the floor, looking up as the real one looks down
  const c = __M.cam;
  camera.updateMatrixWorld();
  camera.getWorldPosition(__M.eye); camera.getWorldQuaternion(__M.q);
  __M.at.set(0, 0, -1).applyQuaternion(__M.q).add(__M.eye); __M.up.set(0, 1, 0).applyQuaternion(__M.q);
  __M.eye.y *= -1; __M.at.y *= -1; __M.up.y *= -1;
  c.position.copy(__M.eye); c.up.copy(__M.up).multiplyScalar(-1); c.lookAt(__M.at);
  c.near = camera.near; c.far = camera.far; c.projectionMatrix.copy(camera.projectionMatrix); c.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
  c.updateMatrixWorld(); c.matrixWorldInverse.copy(c.matrixWorld).invert();
  const u = floor.material.uniforms;
  u.toMirror.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
  // only the part itself: everything that does not hold it, and what lies flat under it, out of the mirror
  const off = [], hide = o => { if (o.visible) { o.visible = false; off.push(o); } };
  const keep = new Set(); for (let o = of; o; o = o.parent) keep.add(o);
  for (let o = of; o.parent; o = o.parent) for (const s of o.parent.children) if (!keep.has(s)) hide(s);
  const bg = scene.background, alpha = renderer.getClearAlpha();
  scene.background = null; renderer.setClearAlpha(0);
  renderer.setRenderTarget(__M.rt); renderer.render(scene, c);
  scene.background = bg; renderer.setClearAlpha(alpha);
  for (const o of off) o.visible = true;
  u.tMirror.value = __M.rt.texture; u.bg.value.set(TUNE.studioBg); u.floorCol.value.set(TUNE.studioFloor); u.k.value = TUNE.mirror; camera.getWorldPosition(u.eye.value);
}

// ---- a spinning thing as a photo has it: smeared over the angle it turns while the shutter is open ----
/**
 * `rotor` (a group whose meshes turn together round its own z, all of one material) drawn as an exposure of `o.sweep`
 * radians that ends at its present angle: many copies along the sweep, averaged in HDR with their coverage, laid into the
 * scene where the rotor stands (depth and all, so the lens's blur and what stands before it work as ever). At a sweep of
 * nothing it is one crisp copy. Returns the group to add at the rotor's place; set userData.sweep and userData.angle.
 */
function exposure(rotor, radius, o) {
  o = o || {};
  const g = new THREE.Group(), sc = new THREE.Scene(), hold = new THREE.Group(), cam = new THREE.PerspectiveCamera(), E = { rt: null, box: [0, 0, 1, 1], on: false };
  sc.matrixAutoUpdate = false; hold.matrixAutoUpdate = false; hold.add(rotor); sc.add(hold);
  const mats = []; rotor.traverse(m => { if (m.isMesh && !mats.includes(m.material)) mats.push(m.material); });
  // (one pass for both sides: two passes flip which side the shader takes for the front)
  for (const m of mats) { m.transparent = true; m.forceSinglePass = true; m.fog = false; m.blending = THREE.CustomBlending; m.blendEquation = THREE.AddEquation; m.blendSrc = THREE.SrcAlphaFactor; m.blendDst = THREE.OneFactor; m.blendSrcAlpha = THREE.OneFactor; m.blendDstAlpha = THREE.OneFactor; }
  const quad = (depth) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      uniforms: { t: { value: null }, at: { value: new THREE.Vector4() }, size: { value: new THREE.Vector2(1, 1) }, z: { value: new THREE.Vector3() } },
      // the copies' picture over its own part of the frame, at the rotor's middle's depth
      vertexShader: 'uniform vec4 at; uniform vec2 size; varying vec2 vUv; void main() { vUv = uv; vec4 c = projectionMatrix * modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); vec2 px = at.xy + uv * at.zw; gl_Position = vec4((px / size * 2.0 - 1.0) * c.w, c.z, c.w); }',
      fragmentShader: depth ? 'uniform sampler2D t; varying vec2 vUv; void main() { if (texture2D(t, vUv).a < .35) discard; gl_FragColor = vec4(0.0); }'
        : 'uniform sampler2D t; varying vec2 vUv; void main() { vec4 c = texture2D(t, vUv); if (c.a < .002) discard; gl_FragColor = c; }',
      transparent: !depth, depthWrite: depth, colorWrite: !depth, fog: false, toneMapped: false, side: THREE.DoubleSide,
      ...(!depth && { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor }),
    }));
    m.frustumCulled = false; m.userData.noPick = true; m.renderOrder = depth ? 1 : 2; m.visible = false; g.add(m);
    return m;
  };
  const quads = [quad(false), quad(true)], mid = new THREE.Vector3(), v = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3();
  quads[0].renderOrder = 1; quads[1].renderOrder = 2;
  // (the picture's depth after its colour: the colour is tested against the scene, not against itself)
  quads[1].material.transparent = true;
  g.userData.sweep = 0; g.userData.angle = 0;
  g.userData.before = (renderer, camera, size) => {
    g.updateWorldMatrix(true, false); camera.updateMatrixWorld();
    mid.setFromMatrixPosition(g.matrixWorld);
    v.copy(mid).applyMatrix4(camera.matrixWorldInverse);
    const r = radius * g.matrixWorld.getMaxScaleOnAxis(), ok = -v.z > r * 1.2;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    if (ok) {
      const k = size.y / 2 / Math.tan(camera.fov * Math.PI / 360) / -v.z / Math.cos(Math.atan2(r, -v.z)), cx = size.x / 2 + v.x * (size.y / 2 / Math.tan(camera.fov * Math.PI / 360)) / -v.z, cy = size.y / 2 + v.y * (size.y / 2 / Math.tan(camera.fov * Math.PI / 360)) / -v.z;
      x0 = Math.max(0, Math.floor(cx - r * k) - 3); x1 = Math.min(size.x, Math.ceil(cx + r * k) + 3); y0 = Math.max(0, Math.floor(cy - r * k) - 3); y1 = Math.min(size.y, Math.ceil(cy + r * k) + 3);
    }
    const w = x1 - x0, h = y1 - y0, show = ok && w > 4 && h > 4;
    for (const q of quads) q.visible = show;
    if (!show) return;
    if (!E.rt || E.rt.width !== w || E.rt.height !== h) { E.rt?.dispose(); E.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 }); }
    cam.fov = camera.fov; cam.aspect = size.x / size.y; cam.near = camera.near; cam.far = camera.far;
    cam.setViewOffset(size.x, size.y, x0, size.y - y1, w, h);
    camera.matrixWorld.decompose(cam.position, cam.quaternion, cam.scale); cam.updateMatrixWorld(true);
    hold.matrix.copy(g.matrixWorld); hold.matrixWorldNeedsUpdate = true;
    const sweep = Math.abs(g.userData.sweep), px = sweep * radius * (size.y / 2 / Math.tan(camera.fov * Math.PI / 360) / -v.z), n = Math.max(1, Math.min(96, Math.ceil(px / 2.5)));
    const auto = renderer.autoClear, alpha = renderer.getClearAlpha();
    renderer.setClearAlpha(0); renderer.setRenderTarget(E.rt); renderer.clear(); renderer.autoClear = false;
    for (let i = 0; i < n; i++) {
      rotor.rotation.z = g.userData.angle - (n === 1 ? 0 : (i + .5) / n * g.userData.sweep);
      renderer.clearDepth();
      for (const m of mats) { m.colorWrite = false; m.depthWrite = true; m.depthFunc = THREE.LessEqualDepth; }
      renderer.render(sc, cam);
      for (const m of mats) { m.colorWrite = true; m.depthWrite = false; m.opacity = 1 / n; }
      renderer.render(sc, cam);
    }
    renderer.autoClear = auto; renderer.setClearAlpha(alpha);
    for (const q of quads) { const u = q.material.uniforms; u.t.value = E.rt.texture; u.at.value.set(x0, y0, w, h); u.size.value.copy(size); }
  };
  return g;
}

// ---- the studio the lens is lit by: charcoal, a broad soft top box, a cool fill, a soft key from the sun's side ----
function __studio() {
  const s = new THREE.Scene(), box = (w, h, col, k, pos, look) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(...look); s.add(m);
  };
  s.add(new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), new THREE.MeshBasicMaterial({ color: '#16181B', side: THREE.BackSide })));
  box(110, 80, '#FFFFFF', 3.4, [0, 80, -10], [0, 0, 0]);         // the soft top box
  box(64, 22, '#FFE9CF', 3.2, [66, 22, 44], [0, 0, 0]);           // a soft key, low on the sun's side
  box(40, 60, '#C3D0E4', 1.0, [-80, 20, -10], [0, 0, 0]);         // a cool fill from the far side
  box(160, 60, '#4A4D52', .5, [0, -60, 0], [0, 0, 0]);            // the floor's bounce
  box(26, 26, '#FFFFFF', 2.0, [-34, 34, 66], [0, 0, 0]);          // a soft square for the glass's highlight
  box(60, 20, '#FFF0DC', 1.8, [0, 25, -90], [0, 0, 0]);           // a rim from behind
  return s;
}
function setup(scene, renderer) {
  __S.scene = scene; __S.renderer = renderer;
  renderer.toneMapping = THREE.AgXToneMapping; renderer.toneMappingExposure = TUNE.exposure;
  // (a part may cut itself open with clipping planes of its own: the lens's cutaway)
  renderer.localClippingEnabled = true;
  renderer.shadowMap.enabled = false;
  scene.background = new THREE.Color('#0A0B0E');
  const pm = __S.pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(__studio(), .02).texture; scene.environmentIntensity = TUNE.env;
  scene.fog = new THREE.FogExp2(TUNE.fogColor, TUNE.fog);
}

// ---- the picture: rendered in HDR, its depth of field gathered, the bokeh scattered, then tone mapped and graded ----
// A circle grows with the opening (FX.blur) and with how far a pixel is from the focus (|1 - focus / distance|). A sample
// behind a pixel spreads over it no more than the pixel's own blur, so a sharp subject keeps its edge. The kernel is the
// iris's own nine-sided shape, turned as the blades are, rounder wide open.
const __D = { a: null, b: null, size: new THREE.Vector2(), at: [0, 0], gather: null, finish: null, sprites: null, quad: null, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), hidden: [] };
const __QUAD_VS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const __POLY = `
  float polyK(float a, float rot, float round) {
    // the distance to a nine-sided edge as a fraction of the corner's, at angle a; 1 everywhere when round
    float sector = 6.2831853 / 9.0, x = mod(a - rot, sector) - sector * 0.5;
    return mix(cos(sector * 0.5) / cos(x), 1.0, round);
  }`;
function __gather() {
  return new THREE.ShaderMaterial({
    uniforms: { tColor: { value: null }, tDepth: { value: null }, near: { value: 1 }, far: { value: 1000 }, focus: { value: 300 }, band: { value: .09 }, cocMax: { value: 20 }, blur: { value: 0 }, texel: { value: new THREE.Vector2() }, rot: { value: 0 }, round: { value: .5 } },
    vertexShader: __QUAD_VS,
    fragmentShader: `#include <packing>
      uniform sampler2D tColor; uniform sampler2D tDepth;
      uniform float near; uniform float far; uniform float focus; uniform float band; uniform float cocMax; uniform float blur; uniform vec2 texel; uniform float rot; uniform float round;
      varying vec2 vUv;
      ${__POLY}
      float dist(vec2 uv) { return -perspectiveDepthToViewZ(texture2D(tDepth, uv).x, near, far); }
      // a thin band round the focus stays sharp (a toy keeps its ends crisp at f/1.4), the blur growing beyond it
      float coc(float z) { float c = cocMax * blur * max(abs(1.0 - focus / max(z, 1.0)) - band, 0.0); return c < 1.5 ? 0.0 : min(cocMax, c); }
      void main() {
        float zc = dist(vUv);
        for (int dy = -1; dy <= 1; dy++) for (int dx = -1; dx <= 1; dx++) zc = min(zc, dist(vUv + vec2(float(dx), float(dy)) * texel));
        float cc = coc(zc);
        vec3 c0 = texture2D(tColor, vUv).rgb;
        if (cc <= 0.0 && cocMax * blur < 1.5) { gl_FragColor = vec4(c0, 1.0); return; }
        float w0 = 1.0 / max(cc * cc, 1.0);
        vec3 acc = c0 * w0; float wsum = w0;
        float R = cocMax * blur, r0 = min(4.0, R);
        // interleaved gradient noise turns the pattern pixel to pixel: an even grain the eye reads as smooth
        float spin = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831853;
        for (int i = 0; i < 96; i++) {
          float fi = float(i);
          bool inner = i < 16;
          float r = inner ? sqrt((fi + 0.5) / 16.0) * r0 : sqrt(r0 * r0 + (R * R - r0 * r0) * (fi - 15.5) / 80.0);
          float area = inner ? r0 * r0 / 16.0 : (R * R - r0 * r0) / 80.0, a = fi * 2.39996323 + spin;
          float k = polyK(a, rot, round);
          vec2 uv = vUv + vec2(cos(a), sin(a)) * r * k * texel;
          float zs = dist(uv), cs = coc(zs);
          float ce = zs > zc ? min(cs, cc) : cs;
          float w = area * smoothstep(r * k - 1.0, r * k + 0.5, ce) / max(ce * ce, 1.0);
          acc += min(texture2D(tColor, uv).rgb, vec3(6.0)) * w; wsum += w;
        }
        gl_FragColor = vec4(acc / wsum, 1.0);
      }`,
    depthTest: false, depthWrite: false, toneMapped: false,
  });
}
function __finish() {
  return new THREE.ShaderMaterial({
    uniforms: { tColor: { value: null }, tDepth: { value: null }, near: { value: 1 }, far: { value: 1000 }, focus: { value: 300 }, band: { value: .09 }, cocMax: { value: 20 }, blur: { value: 0 },
      sat: { value: 1 }, warm: { value: 0 }, con: { value: 1 }, vignette: { value: 0 }, aspect: { value: 1.8 }, expo: { value: 1 }, clip: { value: 3 }, lamp: { value: 3.4 }, zebra: { value: 0 }, plane: { value: 0 }, dusk: { value: 0 }, stripe: { value: 14 },
      duskTint: { value: new THREE.Vector3(.3, .4, .74) }, duskKeep: { value: new THREE.Vector2(1.6, 5) } },
    vertexShader: __QUAD_VS,
    fragmentShader: `#include <packing>
      uniform sampler2D tColor; uniform sampler2D tDepth; uniform float near; uniform float far; uniform float focus; uniform float band; uniform float cocMax; uniform float blur;
      uniform float sat; uniform float warm; uniform float con; uniform float vignette; uniform float aspect; uniform float expo; uniform float clip; uniform float lamp; uniform float zebra; uniform float plane; uniform float dusk; uniform float stripe;
      uniform vec3 duskTint; uniform vec2 duskKeep; varying vec2 vUv;
      void main() {
        vec3 hdr = texture2D(tColor, vUv).rgb;
        float raw = max(hdr.r, max(hdr.g, hdr.b));
        // the blue hour: what the sun lit falls blue and dim; a lamp, a lit window and their bokeh keep their own light
        if (dusk > 0.0) { float mx = max(hdr.r, max(hdr.g, hdr.b)); hdr *= mix(vec3(1.0), mix(duskTint, vec3(1.0), smoothstep(duskKeep.x, duskKeep.y, mx)), dusk); }
        float peak = max(hdr.r, max(hdr.g, hdr.b)) * expo;
        gl_FragColor = vec4(hdr, 1.0);
        #include <tonemapping_fragment>
        float l = dot(gl_FragColor.rgb, vec3(.2126, .7152, .0722));
        gl_FragColor.rgb = max(mix(vec3(l), gl_FragColor.rgb, sat), 0.0) * vec3(1.0 + warm, 1.0, 1.0 - warm);
        // contrast round the mid tone, as a print's S-curve: AgX alone is soft for a golden hour
        vec3 x = clamp(gl_FragColor.rgb, 0.0, 1.0);
        gl_FragColor.rgb = mix(x, x * x * (3.0 - 2.0 * x), clamp(con - 1.0, 0.0, 1.0) * 2.0);
        vec2 q = (vUv - .5) * vec2(aspect, 1.0);
        gl_FragColor.rgb *= 1.0 - vignette * smoothstep(.35, 1.05, length(q));
        // the slice in focus: tinted where a circle of confusion stays under a pixel and a half, a line where it leaves
        if (plane > 0.0) {
          float z = -perspectiveDepthToViewZ(texture2D(tDepth, vUv).x, near, far);
          float s = cocMax * blur * max(abs(1.0 - focus / max(z, 1.0)) - band, 0.0);
          float inF = 1.0 - smoothstep(1.2, 1.8, s), edge = smoothstep(.7, 1.5, s) * (1.0 - smoothstep(1.5, 2.6, s));
          gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.0, .62, .14), plane * min(1.0, .2 * inF + .8 * edge));
        }
        // the zebra: what is clipped, striped amber and black
        if (zebra > 0.0 && peak > clip && raw < lamp) {
          float st = step(.5, fract((gl_FragCoord.x + gl_FragCoord.y) / stripe));
          gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(vec3(.05, .05, .06), vec3(.97, .64, .16), st), zebra * .94);
        }
        #include <colorspace_fragment>
      }`,
    depthTest: false, depthWrite: false,
  });
}
// the bokeh: one quad a light, as large as its circle of confusion, its shape the iris's, its light spread over it
function __sprites() {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const m = new THREE.ShaderMaterial({
    uniforms: { tDepth: { value: null }, near: { value: 1 }, far: { value: 1000 }, focus: { value: 300 }, band: { value: .09 }, cocMax: { value: 20 }, blur: { value: 0 }, res: { value: new THREE.Vector2(1, 1) }, rot: { value: 0 }, round: { value: .5 }, gain: { value: 1 }, dotR: { value: 2.4 } },
    vertexShader: `#include <packing>
      attribute vec3 iPos; attribute vec3 iColor;
      uniform sampler2D tDepth; uniform float near; uniform float far; uniform float focus; uniform float band; uniform float cocMax; uniform float blur; uniform vec2 res; uniform float dotR;
      varying vec2 vP; varying float vR; varying vec3 vC;
      void main() {
        vec4 view = viewMatrix * vec4(iPos, 1.0), clip = projectionMatrix * view;
        float z = -view.z;
        vec2 ndc = clip.xy / clip.w;
        // hidden behind what stands in front of it (the light's own mesh is not drawn into the depth)
        float zs = -perspectiveDepthToViewZ(texture2D(tDepth, ndc * .5 + .5).x, near, far);
        float r = max(dotR, cocMax * blur * max(abs(1.0 - focus / max(z, 1.0)) - band, 0.0));
        if (clip.w <= 0.0 || zs < z - max(6.0, z * .01)) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
        vR = r; vP = position.xy * (r * 1.6 + 2.0); vC = iColor * pow(dotR / r, 1.6);
        gl_Position = vec4(ndc + position.xy * (r * 1.6 + 2.0) * 2.0 / res, 0.0, 1.0);
      }`,
    fragmentShader: `uniform float rot; uniform float round; uniform float gain; varying vec2 vP; varying float vR; varying vec3 vC;
      ${__POLY}
      void main() {
        float d = length(vP), a = atan(vP.y, vP.x), e = vR * polyK(a, rot, round);
        float edge = 1.0 - smoothstep(e - 1.2, e + .3, d);
        // a real orb: a little brighter at its rim, softer at its heart, and a faint glow beyond it
        float rim = mix(.82, 1.12, smoothstep(.35, .95, d / max(e, 1.0)));
        float halo = exp(-pow(max(d - e, 0.0) / max(e * .35, 1.5), 2.0)) * .16;
        if (edge <= 0.0 && halo < .004) discard;
        gl_FragColor = vec4(vC * gain * (edge * rim + halo * (1.0 - edge)), 1.0);
      }`,
    blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, transparent: true, toneMapped: false,
  });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false;
  const sc = new THREE.Scene(); sc.add(mesh);
  return { g, m, mesh, sc, n: -1 };
}
function __targets(renderer) {
  const size = renderer.getDrawingBufferSize(__D.size);
  if (!__D.a || __D.at[0] !== size.x || __D.at[1] !== size.y) {
    __D.a?.dispose(); __D.b?.dispose();
    __D.a = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(size.x, size.y) });
    __D.b = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType });
    __D.at = [size.x, size.y];
  }
  if (!__D.quad) { __D.gather = __gather(); __D.finish = __finish(); __D.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), __D.gather); __D.quad.frustumCulled = false; __D.qs = new THREE.Scene(); __D.qs.add(__D.quad); __D.sprites = __sprites(); }
  return size;
}
function __pass(renderer, material, target) { __D.quad.material = material; renderer.setRenderTarget(target); renderer.render(__D.qs, __D.cam); }
const __v = new THREE.Vector3();
function render(renderer, scene, camera) {
  const size = __targets(renderer), dof = FX.on && FX.blur > .002, lights = FX.lights;
  camera.getWorldDirection(__v);
  const studio = !FX.on && __v.z < -.25;
  // what belongs outdoors only (a part marks it: the meadow's grass) is put away in the studio, where it stood as black twigs
  // (within: a thing of one view only, put away when the camera is farther than that; what a part draws into a picture of its own before the frame, userData.before: a thing smeared by the shutter)
  const pre = [];
  const look = (o, n) => { const u = o.userData; if (u.outdoors) o.visible = !studio; if (u.indoors) o.visible = studio; if (u.within) { o.updateWorldMatrix(true, false); o.visible = !studio && FX.on && __v.setFromMatrixPosition(o.matrixWorld).distanceTo(camera.position) < u.within; } if (u.before) pre.push(o); if (n < 5 && o.visible) for (const c of o.children) look(c, n + 1); };
  look(scene, 0);
  if (scene.fog) { scene.fog.density = studio ? TUNE.studioFog : TUNE.fog; scene.fog.color.set(studio ? TUNE.studioBg : TUNE.fogColor); }
  if (studio) { if (!__S.studioBg) __S.studioBg = new THREE.Color(); __S.studioBg.set(TUNE.studioBg); if (scene.background !== __S.studioBg) { __S.sky = scene.background; scene.background = __S.studioBg; } }
  else if (__S.sky && scene.background === __S.studioBg) scene.background = __S.sky;
  scene.backgroundIntensity = studio ? 1 : TUNE.sky; scene.environmentIntensity = studio ? TUNE.studioEnv : TUNE.env;
  if (studio) __mirror(renderer, scene, camera, size);
  for (const o of pre) o.userData.before(renderer, camera, size);
  renderer.toneMappingExposure = TUNE.exposure * FX.exposure;
  // the point lights' own meshes stay out of a photo with a depth of field: their bokeh stands for them
  if (dof) for (const l of lights) if (l.mesh) l.mesh.visible = false;
  renderer.setRenderTarget(__D.a); renderer.render(scene, camera);
  if (dof) for (const l of lights) if (l.mesh) l.mesh.visible = true;
  let src = __D.a;
  if (dof) {
    const u = __D.gather.uniforms, focus = FX.focus > 0 ? FX.focus : camera.position.distanceTo(__v.set(...(camera.userData.target || [0, 0, 0])));
    u.tColor.value = __D.a.texture; u.tDepth.value = __D.a.depthTexture; u.near.value = camera.near; u.far.value = camera.far;
    u.focus.value = focus; u.blur.value = FX.blur; u.cocMax.value = FX.coc * size.x; u.texel.value.set(1 / size.x, 1 / size.y);
    u.rot.value = FX.blades; u.round.value = FX.round; u.band.value = FX.band;
    __pass(renderer, __D.gather, __D.b);
    // the bokeh, added over the gathered picture in HDR
    const sp = __D.sprites;
    if (lights.length) {
      if (sp.n !== lights.length) {
        sp.g.setAttribute('iPos', new THREE.InstancedBufferAttribute(new Float32Array(lights.length * 3), 3));
        sp.g.setAttribute('iColor', new THREE.InstancedBufferAttribute(new Float32Array(lights.length * 3), 3));
        sp.g.instanceCount = lights.length; sp.n = lights.length;
      }
      // where each light is now (a mesh's, or a point of the world's) and its colour
      const pos = sp.g.attributes.iPos, col = sp.g.attributes.iColor;
      lights.forEach((l, i) => {
        if (l.mesh) { l.mesh.getWorldPosition(__v); pos.setXYZ(i, __v.x, __v.y, __v.z); } else pos.setXYZ(i, ...l.at);
        const c = l.color ?? FX.lightColor; col.setXYZ(i, c[0], c[1], c[2]);
      });
      pos.needsUpdate = true; col.needsUpdate = true;
      const m = sp.m.uniforms;
      m.tDepth.value = __D.a.depthTexture; m.near.value = camera.near; m.far.value = camera.far; m.focus.value = focus; m.cocMax.value = FX.coc * size.x;
      m.blur.value = FX.blur; m.band.value = FX.band; m.res.value.set(size.x, size.y); m.rot.value = FX.blades; m.round.value = FX.round; m.gain.value = TUNE.bokeh; m.dotR.value = Math.max(1.6, size.x / 760);
      renderer.autoClear = false; renderer.setRenderTarget(__D.b); renderer.render(sp.sc, camera); renderer.autoClear = true;
    }
    src = __D.b;
  }
  const f = __D.finish.uniforms;
  f.tColor.value = src.texture; f.sat.value = studio ? TUNE.studioSat : TUNE.sat; f.warm.value = studio ? TUNE.studioWarm : TUNE.warm; f.con.value = TUNE.con ?? 1; f.vignette.value = studio ? TUNE.studioVignette : TUNE.vignette; f.aspect.value = size.x / size.y;
  // a camera's aids over a photo, and the hour
  f.zebra.value = FX.on ? FX.zebra : 0; f.plane.value = FX.on ? FX.plane : 0; f.dusk.value = FX.on ? FX.dusk : 0;
  f.expo.value = TUNE.exposure * FX.exposure; f.clip.value = TUNE.clip; f.lamp.value = TUNE.lamp; f.stripe.value = Math.max(14, size.x / 52);
  f.duskTint.value.set(...TUNE.duskTint); f.duskKeep.value.set(...TUNE.duskKeep);
  f.tDepth.value = __D.a.depthTexture; f.near.value = camera.near; f.far.value = camera.far; f.band.value = FX.band; f.blur.value = FX.blur; f.cocMax.value = FX.coc * size.x;
  f.focus.value = FX.focus > 0 ? FX.focus : camera.position.distanceTo(__v.set(...(camera.userData.target || [0, 0, 0])));
  __pass(renderer, __D.finish, null);
}

;const __components = { group: { build: function () { return new THREE.Group(); }, update: null } };
__components["lens"] = (function () {
// The lens (the aperture lesson): a 50 mm prime lying on its side on the studio floor, its front towards +z, built as a
// real one is: a chrome mount, a slate barrel, the aperture ring with its f-numbers (it turns so the number set sits under
// the amber index mark), a ribbed rubber focus ring, the front with its engraving. Inside: two glass groups in their
// cells, the iris between them (nine satin diaphragm blades, the opening they leave a nine-sided hole), baffles, and
// behind the mount the camera's sensor.
// aperture 0 → 1: the blades close from f/1.4 (wide open) to f/22, an eighth of the way per full stop. The opening's
// area halves each stop (its radius × 1/√2) and its polygon turns a little as it closes, as a real iris does. A spring
// may carry it a little past either end; it is drawn there as it is.
// breathe −1 → 1: added to the aperture, a quarter of the scale either way (the blades breathing, a move of the
// lesson's own, so the learner's knob keeps the aperture channel). glow 0 → 1: the aperture ring lit amber round its
// edges (a task done on it). beam 0 → 1: the light the lens takes in as a beam from the low sun into its glass.
// cut 0 → 1: the barrel opened as a cutaway: a wedge of every shell taken away on the camera's side (two clipping planes
// through the axis, the cut faces closed with caps), the light behind the iris gone and the real path shown instead:
// light in through the front glass, narrowed by the opening, spread over the sensor, which glows as much as the opening
// lets through. caliper 0 → 1: a glowing measure across the opening, as wide as it is.
// Anchors (userData.anchors, mm in its own frame) for what the lesson pins to it: frontGlass, blades (on a blade at
// every stop), ring and ringTop (the aperture ring, on the sides the cutaway leaves), sensor, axis (the middle of the aperture ring,
// on the lens's axis: what the ring turns round), caliper (the measure's right end, moving with the opening).
const R_OUT = 36, CY = R_OUT + .6;          // the barrel's radius; its axis this high above the floor
const R_OPEN = 24.8, R_BLADE = 28.6;        // the opening wide open (a thin edge of blade still shows); how far the blades reach (under the iris's rim)
const Z_IRIS = 9, TILT = .045;              // the blades' plane; how much each leans along its edge
const Z_SENSOR = -45.5, R_SENSOR = 12.5;    // the sensor's face behind the mount; how wide the light lands on it
const CUT_MID = 46 * Math.PI / 180, CUT_HALF = 58 * Math.PI / 180;   // the cutaway's wedge: its middle (towards the camera, up and to +x), half its width
const NUMBERS = ['1.4', '2', '2.8', '4', '5.6', '8', '11', '16', '22'], STEP = 15 * Math.PI / 180;

// one blade: the part of a disc beyond a straight edge r from the middle, leaning along that edge (z = x × TILT) so
// that wherever blades overlap, the one that starts last going round lies on top: the iris's pinwheel
function __bladeGeometry(r) {
  const w = Math.sqrt(Math.max(0, R_BLADE * R_BLADE - r * r)), a0 = Math.atan2(r, w);
  const s = new THREE.Shape(); s.moveTo(w, r); s.absarc(0, 0, R_BLADE, a0, Math.PI - a0, false); s.lineTo(w, r);
  const g = new THREE.ShapeGeometry(s, 28), pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setZ(i, pos.getX(i) * TILT);
  g.computeVertexNormals();
  return g;
}
// text round a circle on a canvas: centred on angle `at` (radians, CCW from +x), on the top (reading outward) or the
// bottom (reading inward), so both read upright from the front
function __arcText(x, text, cx, cy, r, at, top) {
  const widths = [...text].map(ch => x.measureText(ch).width), total = widths.reduce((a, b) => a + b, 0) / r;
  let a = top ? at + total / 2 : at - total / 2;
  [...text].forEach((ch, i) => {
    const half = widths[i] / 2 / r;
    a += top ? -half : half;
    x.save(); x.translate(cx + r * Math.cos(a), cy - r * Math.sin(a)); x.rotate(top ? Math.PI / 2 - a : -Math.PI / 2 - a);
    x.fillText(ch, 0, 0); x.restore();
    a += top ? -half : half;
  });
}
function __ribs(count, r, z, w, h, d, material) {
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(w, h, d), material, count), m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < count; i++) {
    const a = i / count * Math.PI * 2;
    q.setFromAxisAngle(new THREE.Vector3(0, 0, 1), a - Math.PI / 2);
    im.setMatrixAt(i, m.compose(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, z), q, s));
  }
  im.castShadow = true; im.receiveShadow = true;
  return im;
}
// a band's profile ([r, z] round the axis), as band() turns it
const __bandProfile = (r0, r1, z0, z1, b) => [[r0, z0], [r1 - b, z0], [r1, z0 + b], [r1, z1 - b], [r1 - b, z1], [r0, z1]];
// a glass element: flat-edged, its faces bulging sf towards the front and sb towards the back (negative: hollowed)
function __element(R, z0, z1, sf, sb, material) {
  const pts = [], N = 18;
  for (let i = 0; i <= N; i++) { const t = i / N; pts.push([R * t, z0 - sb * (1 - t * t)]); }
  for (let i = N; i >= 0; i--) { const t = i / N; pts.push([R * t, z1 + sf * (1 - t * t)]); }
  const m = turned(pts, material, 96); m.castShadow = false; m.receiveShadow = false; m.renderOrder = 2; m.userData.noPick = true;
  return m;
}
// a strip between two rings round the axis (a piece of the light's path), written again as the opening changes
function __cone() {
  const N = 56, g = new THREE.BufferGeometry(), pos = new Float32Array((N + 1) * 6), nor = new Float32Array((N + 1) * 6), uv = new Float32Array((N + 1) * 4), idx = [];
  for (let i = 0; i <= N; i++) { uv[i * 4] = i / N; uv[i * 4 + 1] = 0; uv[i * 4 + 2] = i / N; uv[i * 4 + 3] = 1; if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
  g.userData.N = N;
  return g;
}
function __setCone(g, z0, r0, z1, r1) {
  const N = g.userData.N, pos = g.attributes.position.array, nor = g.attributes.normal.array;
  for (let i = 0; i <= N; i++) {
    const a = i / N * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), o = i * 6;
    pos[o] = c * r0; pos[o + 1] = s * r0; pos[o + 2] = z0; pos[o + 3] = c * r1; pos[o + 4] = s * r1; pos[o + 5] = z1;
    nor[o] = nor[o + 3] = c; nor[o + 1] = nor[o + 4] = s; nor[o + 2] = nor[o + 5] = 0;
  }
  g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true;
  g.computeBoundingSphere();
}

function build() {
  const g = new THREE.Group(), body = named(new THREE.Group(), 'lens'); body.position.y = CY; g.add(body);
  // the cutaway: every shell's material is clipped where both planes clip (a wedge through the axis); closed, the
  // planes clip nowhere
  const planes = [new THREE.Plane(new THREE.Vector3(0, 1, 0), 1e6), new THREE.Plane(new THREE.Vector3(0, 1, 0), 1e6)];
  // (the lens is lit by the studio alone and stays clear of its haze, which drops the meadow round it into the dark)
  // (both sides drawn: cut open, a shell is seen from inside, where its walls face away)
  const cl = m => { const c = m.clone(); c.clippingPlanes = planes; c.clipIntersection = true; c.fog = false; c.side = THREE.DoubleSide; return c; };
  const nofog = m => { m.fog = false; return m; };
  const slate = cl(mat(P.slate, { rough: .5, metal: .35, env: .9 })), char = cl(mat(P.charcoal, { rough: .55, metal: .3, env: .8 }));
  const rubber = cl(mat(P.rubber, { rough: .92, env: .3 })), black = cl(mat('#16181C', { rough: .9, env: .3, side: THREE.DoubleSide }));
  const chrome = cl(metal(P.chrome, .28)), matte = cl(mat('#23262B', { rough: .8, env: .5 })), cell = cl(mat('#3A4048', { rough: .55, metal: .45, env: .9 }));
  // what lines the barrel inside takes a little of the light that passes through it once it is cut open (else the
  // inside of a black lens in a dark studio is black on black)
  const walls = [[matte, .16], [cell, .2], [black, .12]];
  // (and its outside takes more of the studio's light, so what is left of the barrel round the cut stays in the picture)
  const outer = [slate, char, rubber, chrome].map(m => [m, m.envMapIntensity]);
  walls.forEach(([m]) => { m.emissive = new THREE.Color(P.glint); m.emissiveIntensity = 0; });
  // the cut faces: each shell's profile as a flat cap on either side of the wedge, a little lighter than the shell (a
  // section through metal), an amber line round it
  const capA = new THREE.Group(), capB = new THREE.Group(); capA.visible = capB.visible = false; capA.userData.noPick = capB.userData.noPick = true; body.add(capA, capB);
  const edge = new THREE.LineBasicMaterial({ color: new THREE.Color(P.amber).multiplyScalar(1.3), transparent: true, opacity: .4, toneMapped: false, fog: false });
  const capMats = new Map();
  const section = (profile, col) => {
    if (!capMats.has(col)) capMats.set(col, new THREE.MeshStandardMaterial({ color: new THREE.Color(col).lerp(new THREE.Color('#8D949D'), .13), roughness: .75, metalness: .2, envMapIntensity: .2, side: THREE.DoubleSide, fog: false }));
    const s = new THREE.Shape(profile.map(([r, z]) => new THREE.Vector2(r, z))), geo = new THREE.ShapeGeometry(s);
    const line = new THREE.BufferGeometry().setFromPoints([...profile, profile[0]].map(([r, z]) => new THREE.Vector3(r, z, 0)));
    for (const cap of [capA, capB]) {
      const m = new THREE.Mesh(geo, capMats.get(col)); m.rotation.x = Math.PI / 2; cap.add(m);
      const l = new THREE.Line(line, edge); l.rotation.x = Math.PI / 2; l.position.z = 0; cap.add(l);
    }
  };
  const shell = (r0, r1, z0, z1, material, col, b, name) => {
    const m = band(r0, r1, z0, z1, material, b);
    section(__bandProfile(r0, r1, z0, z1, b ?? .8), col);
    return name ? named(m, name) : m;
  };
  // the mount and the back
  body.add(shell(21, 29.5, -33, -27, chrome, P.chrome, .6, 'mount'));
  const cap = new THREE.Mesh(new THREE.CircleGeometry(21.2, 64), black); cap.position.z = -32.6; cap.rotation.y = Math.PI; body.add(cap);
  body.add(shell(27, 33.6, -27, -8.2, slate, P.slate, 1, 'barrel'));
  // the index mark the aperture ring's numbers turn to
  const mark = rbox(2.4, 1.2, 6, new THREE.MeshBasicMaterial({ color: new THREE.Color(P.teal).multiplyScalar(2.2), clippingPlanes: planes, clipIntersection: true, fog: false }), .4); mark.position.set(0, 33.9, -10.6); body.add(named(mark, 'index'));
  // the aperture ring: its numbers (one turn of a canvas round it, read from above the front) and a ribbed grip
  const ring = named(new THREE.Group(), 'aperture-ring'); body.add(ring);
  ring.add(shell(30, 34.8, -7.6, 3.6, char, P.charcoal, .8));
  const nums = canvasTexture(4096, 128, (x, W, H) => {
    x.fillStyle = P.charcoal; x.fillRect(0, 0, W, H);
    x.font = '600 78px "Lesson Jakarta", system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = P.engrave;
    NUMBERS.forEach((n, k) => x.fillText(n, (.5 - k * STEP / (Math.PI * 2)) * W, H / 2 + 4));
  });
  nums.center.set(.5, .5); nums.rotation = Math.PI;
  const band2 = new THREE.CylinderGeometry(34.86, 34.86, 5.6, 192, 1, true); band2.rotateX(Math.PI / 2);
  const numbers = new THREE.Mesh(band2, new THREE.MeshStandardMaterial({ map: nums, roughness: .55, metalness: .25, envMapIntensity: .8, clippingPlanes: planes, clipIntersection: true, fog: false })); numbers.position.z = -3.9; ring.add(numbers);
  ring.add(__ribs(72, 35, 1.9, 1.1, .7, 2.6, char));
  // its glow: a bright band round the ring's front edge and round the lens's front rim (what shows from the front), and a
  // soft halo round the rim, shown only while lit
  const glowMat = new THREE.MeshBasicMaterial({ color: P.mint, transparent: true, opacity: 0, toneMapped: false, depthWrite: false, fog: false });
  const haloMat = new THREE.MeshBasicMaterial({ color: P.mint, transparent: true, opacity: 0, toneMapped: false, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const glow = new THREE.Group(); glow.visible = false; glow.userData.noPick = true;
  for (const [r, z, w] of [[34.9, 3.9, .55], [35.4, 31.2, .7]]) { const t = new THREE.Mesh(new THREE.TorusGeometry(r, w, 8, 160), glowMat); t.position.z = z; glow.add(t); }
  const halo = new THREE.Mesh(new THREE.RingGeometry(35.6, 41, 160), haloMat); halo.position.z = 31.3; glow.add(halo);
  body.add(glow);
  // the focus ring, ribbed rubber
  body.add(shell(30, 35.2, 4.2, 21, rubber, '#2A2E33', .9, 'focus-ring'));
  body.add(__ribs(96, 35.4, 12.6, 1.5, .9, 14.6, rubber));
  // the front: its barrel, the engraved face, the black tube inside, the iris's rim, the glass
  body.add(shell(31, 35.2, 21.6, 31, char, P.charcoal, 1.2, 'front'));
  const face = canvasTexture(1024, 1024, (x, W) => {
    x.fillStyle = P.charcoal; x.fillRect(0, 0, W, W);
    const k = W / 2 / 34.7; x.fillStyle = 'rgba(232, 238, 242, .86)'; x.textBaseline = 'middle'; x.textAlign = 'center';
    x.font = '600 25px "Lesson Jakarta", system-ui, sans-serif'; __arcText(x, 'ASPHERICAL  ·  50 mm  1:1.4', W / 2, W / 2, 33.1 * k, Math.PI / 2, true);
    x.font = '500 22px "Lesson Jakarta", system-ui, sans-serif'; __arcText(x, 'Ø58 mm  ·  LENS FOR LEARNING', W / 2, W / 2, 33.1 * k, -Math.PI / 2, false);
  });
  const faceRing = new THREE.Mesh(new THREE.RingGeometry(31.4, 34.7, 160), new THREE.MeshStandardMaterial({ map: face, roughness: .5, metalness: .3, envMapIntensity: .7, clippingPlanes: planes, clipIntersection: true, fog: false }));
  faceRing.position.z = 31.02; body.add(faceRing);
  const tube = new THREE.CylinderGeometry(30.8, 30.8, 21, 96, 1, true); tube.rotateX(Math.PI / 2);
  const inside = new THREE.Mesh(tube, black); inside.position.z = 20.5; body.add(inside);
  // what the shells hold, seen once the barrel is cut: the sleeve under the rings, the two groups' cells, baffles
  body.add(shell(27.2, 30, -8, 10.2, matte, '#1A1D21', .3));
  body.add(shell(22, 27, -25.4, -5, cell, '#2B3037', .5, 'rear-cell'));
  body.add(shell(26.6, 30.8, 12.4, 20.4, cell, '#2B3037', .4, 'front-cell'));
  body.add(shell(23.6, 27.2, .2, 1.6, matte, '#1A1D21', .2));
  // the iris's housing: a rim before the blades, a plate behind them (the blades slide between the two)
  const rimMat = nofog(mat(P.black, { rough: .8, env: .2 }).clone());
  const rim = new THREE.Mesh(new THREE.RingGeometry(26.3, 30.9, 128), rimMat); rim.position.z = 10.6; body.add(named(rim, 'iris-rim'));
  const plate = new THREE.Mesh(new THREE.RingGeometry(26.6, 30.9, 128), nofog(mat(P.black, { rough: .8, env: .2, side: THREE.DoubleSide }).clone())); plate.position.z = 7.3; plate.userData.part = 'iris-rim'; body.add(plate);
  // the glass: the front element (its coating a green-gold sheen), one behind it, the rear group's two
  // (the coating's green: the glass's depth a dark emerald, its rim and the softboxes' mirror in it brighter, one white highlight)
  const green = new THREE.ShaderMaterial({
    vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec3 vP; void main() { vP = position; vec4 w = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main() {
        vec3 n = normalize(vN), v = normalize(vV); if (dot(n, v) < 0.0) n = -n;
        vec3 r = reflect(-v, n); float f = pow(1.0 - abs(dot(n, v)), 2.2), rim = smoothstep(16.0, 30.6, length(vP.xy));
        // the top box mirrored green down one side of the bulge, and the small box's white highlight
        float box = smoothstep(.28, .85, r.y), low = smoothstep(.1, .9, -r.y);
        float hi = smoothstep(.985, .996, dot(r, normalize(vec3(.28, .62, .72))));
        vec3 col = vec3(.010, .075, .052) + vec3(.02, .34, .23) * (.75 * box + .28 * low + .5 * rim * f) + vec3(.9, 1.0, .96) * hi * .9;
        gl_FragColor = vec4(col, clamp(.12 + .3 * box + .22 * rim + .3 * f + hi, 0.0, .9));
      }`,
    transparent: true, depthWrite: false, side: THREE.FrontSide, fog: false, toneMapped: true,
  });
  const coat = (col, op) => new THREE.MeshPhysicalMaterial({ color: col, roughness: .02, metalness: 0, transparent: true, opacity: op, envMapIntensity: 2.4, clearcoat: 1, clearcoatRoughness: .02, iridescence: .7, iridescenceIOR: 1.6, iridescenceThicknessRange: [380, 640], depthWrite: false, side: THREE.DoubleSide, fog: false });
  const glassFront = coat('#141A1E', .3), glassIn = coat('#2A8478', .0);
  body.add(named(__element(30.6, 22.4, 24.6, 3.4, 1.2, glassFront), 'glass'));
  const sheen = __element(30.5, 24.2, 24.8, 3.6, 0, green); sheen.renderOrder = 3; body.add(sheen);
  const inner = [__element(26.4, 14.2, 16.6, 1.4, -1.6, glassIn), __element(21.8, -13.4, -8.6, 2.6, 2.2, glassIn), __element(21.8, -23.6, -19.4, -1.2, 2.4, glassIn)];
  inner.forEach(e => { e.visible = false; body.add(e); });
  const glint = new THREE.Mesh(new THREE.TorusGeometry(30.55, .32, 8, 128), new THREE.MeshBasicMaterial({ color: P.glint, transparent: true, opacity: .6, clippingPlanes: planes, clipIntersection: true, fog: false })); glint.position.z = 26.5; body.add(glint);
  // the light behind the iris (the lens whole), and the blades over it
  const light = new THREE.Mesh(new THREE.CircleGeometry(27.6, 96), new THREE.MeshBasicMaterial({ color: P.light, toneMapped: false, transparent: true, fog: false })); light.position.z = 4.4; body.add(named(light, 'light'));
  const blades = named(new THREE.Group(), 'blades'); blades.position.z = Z_IRIS; body.add(blades);
  // satin blades whose edges catch the softboxes, so nine of them read sliding over each other
  // (cut open, the blades take the light that reaches them: an iris seen as a lit disc with its hole)
  const bladeMat = new THREE.MeshStandardMaterial({ color: '#5A5F67', roughness: .3, metalness: .75, envMapIntensity: 1.7, side: THREE.DoubleSide, fog: false, emissive: new THREE.Color(P.glint), emissiveIntensity: 0 });
  const list = [];
  for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(__bladeGeometry(R_OPEN), bladeMat); b.name = `blade-${i + 1}`; b.userData.part = 'blades'; b.castShadow = false; blades.add(b); list.push(b); }
  // the sensor behind the mount: the camera's plate, and the light-sensitive face that glows with what reaches it
  const sensor = named(new THREE.Group(), 'sensor'); sensor.position.z = Z_SENSOR; sensor.visible = false; body.add(sensor);
  const board = rbox(46, 34, 2.4, nofog(mat('#15181C', { rough: .7, metal: .3, env: .6 }).clone()), 1.2); board.position.z = -1.5; sensor.add(board);
  const frame = rbox(33, 23, 1.2, nofog(mat('#2C3138', { rough: .45, metal: .6, env: .9 }).clone()), .5); frame.position.z = -.3; sensor.add(frame);
  const faceMat = new THREE.MeshBasicMaterial({ color: P.light, toneMapped: false, fog: false });
  const sface = new THREE.Mesh(new THREE.PlaneGeometry(30, 20), faceMat); sface.position.z = .36; sensor.add(sface);
  const haloS = new THREE.Mesh(new THREE.PlaneGeometry(52, 40), new THREE.MeshBasicMaterial({ map: canvasTexture(128, 128, (x) => { const gr = x.createRadialGradient(64, 64, 6, 64, 64, 64); gr.addColorStop(0, 'rgba(255, 190, 90, .7)'); gr.addColorStop(1, 'rgba(255, 190, 90, 0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); }), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }));
  haloS.position.z = .5; haloS.userData.noPick = true; sensor.add(haloS);
  // the light: a beam (step 2) from the low sun into the glass, as wide there as the opening; and, the barrel cut, its
  // path along the axis: in through the front glass, narrowed to the opening, spread over the sensor
  // (the sun's beam is brightest through its middle, a shaft of light; the path inside the barrel is brightest along its
  // edges, a sleeve of light, so the glass, the blades and the barrel it passes show through it)
  const beamMat = (sleeve) => new THREE.ShaderMaterial({
    uniforms: { k: { value: 0 }, col: { value: new THREE.Color('#FFAE50') }, lo: { value: .55 }, hi: { value: .92 }, sleeve: { value: sleeve ? 1 : 0 } },
    vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main() { vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform float k; uniform vec3 col; uniform float lo; uniform float hi; uniform float sleeve; varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main() { float f = abs(dot(normalize(vN), normalize(vV))); float edge = mix(pow(f, 1.6), .16 + .84 * pow(1.0 - f, 2.2), sleeve); float along = smoothstep(0.0, lo, vUv.y) * (1.0 - smoothstep(hi, 1.0, vUv.y)); gl_FragColor = vec4(col * k * edge * along, 1.0); }',
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: true,
  });
  const sunMat = beamMat();
  const beamGeo = new THREE.CylinderGeometry(1, 1, 1, 64, 1, true); beamGeo.translate(0, .5, 0); beamGeo.rotateX(Math.PI / 2);
  // (low and from the camera's side of the axis, as the last sun comes in over the table: seen from the side, not end on)
  const beam = new THREE.Mesh(beamGeo, sunMat); beam.position.z = Z_IRIS; beam.rotation.set(.12, -.5, 0); beam.visible = false; beam.userData.noPick = true; beam.renderOrder = 3; body.add(beam);
  const path = new THREE.Group(); path.visible = false; path.userData.noPick = true; body.add(path);
  const rays = [0, 1, 2].map(i => { const m = beamMat(true); m.uniforms.lo.value = i === 0 ? .5 : .001; m.uniforms.hi.value = .999; const c = new THREE.Mesh(__cone(), m); c.renderOrder = 3; c.frustumCulled = false; path.add(c); return c; });
  // the caliper: a glowing measure across the opening, just before the blades
  const calMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(P.amber).multiplyScalar(1.5), transparent: true, opacity: 0, toneMapped: false, depthWrite: false, fog: false });
  const caliper = new THREE.Group(); caliper.position.z = Z_IRIS + 1.1; caliper.visible = false; caliper.userData.noPick = true; caliper.renderOrder = 4; body.add(caliper);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(1, .46, .1), calMat); caliper.add(bar);
  const tri = new THREE.Shape(); tri.moveTo(0, 0); tri.lineTo(2.6, 1.3); tri.lineTo(2.6, -1.3); tri.lineTo(0, 0);
  const ends = [-1, 1].map(s => { const e = new THREE.Group(); const tick = new THREE.Mesh(new THREE.BoxGeometry(.46, 6.4, .1), calMat); const head = new THREE.Mesh(new THREE.ShapeGeometry(tri), calMat); head.scale.x = -s; e.add(tick, head); caliper.add(e); return e; });
  // the studio's table under it: dark satin that takes the softboxes' sheen and melts into the dark at its edge
  const tableMat = new THREE.MeshStandardMaterial({ color: '#111214', roughness: .4, metalness: .3, envMapIntensity: .6, transparent: true, fog: false, depthWrite: false,
    alphaMap: canvasTexture(256, 256, (x) => { const gr = x.createRadialGradient(128, 128, 20, 128, 128, 128); gr.addColorStop(0, '#fff'); gr.addColorStop(.3, '#fff'); gr.addColorStop(1, '#000'); x.fillStyle = gr; x.fillRect(0, 0, 256, 256); }) });
  g.add(studioFloor(body));
  const table = new THREE.Mesh(new THREE.CircleGeometry(170, 96), tableMat); table.rotation.x = -Math.PI / 2; table.position.y = .12; table.userData.noPick = true; table.userData.flat = true; table.renderOrder = -2; table.userData.outdoors = true; g.add(table);
  const shadow = contact(96, 132, .62); shadow.material.fog = false; g.add(shadow);
  const anchors = { frontGlass: [-12, CY + 13, 27.4], blades: [-7, CY - 5, 9.6], ring: [26.4, CY - 23, -2], ringTop: [-12.4, CY + 32.8, -2], sensor: [0, CY, Z_SENSOR + .4], axis: [0, CY, -2], caliper: [R_OPEN, CY, Z_IRIS + 1.1] };
  g.userData = { bladeMat, walls, outer, body, ring, blades: list, glow, glowMat, haloMat, beam, sunMat, light, planes, capA, capB, edge, cap, inner, glassIn, sensor, faceMat, haloS, path, rays, caliper, calMat, bar, ends, a: null, lit: -1, cutAt: -1, anchors };
  update(g, {}, { aperture: 0 });
  return g;
}

const __n = new THREE.Vector3(), __p = new THREE.Vector3(), __m3 = new THREE.Matrix3();
function update(g, p, ch) {
  const u = g.userData, lit = Math.max(0, Math.min(1, ch.glow ?? 0));
  if (Math.abs(u.lit - lit) > 1e-3) { u.lit = lit; u.glow.visible = lit > .005; u.glowMat.opacity = .95 * lit; u.haloMat.opacity = .35 * lit; }
  const a = Math.max(-.08, Math.min(1.08, (ch.aperture ?? 0) + .25 * (ch.breathe ?? 0))), beam = Math.max(0, Math.min(1, ch.beam ?? 0));
  const s = a * 8, r = R_OPEN * Math.pow(2, -s / 2), open = r / R_OPEN;
  const cut = Math.max(0, Math.min(1, ch.cut ?? 0)), cal = Math.max(0, Math.min(1, ch.caliper ?? 0));
  // the beam: as wide at the glass as the opening, flaring out toward the scene; its light all through the opening, so
  // a narrow one is brighter per area but carries less (each stop halves what reaches the sensor)
  u.beam.visible = beam > .01 && cut < .5;
  if (u.beam.visible) { u.beam.scale.set(r * 1.02, r * 1.02, 230); u.sunMat.uniforms.k.value = beam * (1 - cut * 2) * (.55 + .45 * (1 - open)); }
  u.light.visible = cut < .98;
  u.light.material.opacity = 1 - cut;
  u.light.material.color.set('#FFE2A6').multiplyScalar(.55 + 1.1 * open * open * (1 + beam * .8));
  // the cutaway: the wedge opens from its middle; the planes are the world's, so they follow the lens where it lies
  if (Math.abs(u.cutAt - cut) > 1e-4) {
    u.cutAt = cut;
    const e = cut * cut * (3 - 2 * cut), half = CUT_HALF * e, t0 = CUT_MID - half, t1 = CUT_MID + half, on = cut > .004;
    u.body.updateWorldMatrix(true, false);
    __m3.getNormalMatrix(u.body.matrixWorld); __p.setFromMatrixPosition(u.body.matrixWorld);
    if (on) {
      u.planes[0].setFromNormalAndCoplanarPoint(__n.set(Math.sin(t0), -Math.cos(t0), 0).applyMatrix3(__m3).normalize(), __p);
      u.planes[1].setFromNormalAndCoplanarPoint(__n.set(-Math.sin(t1), Math.cos(t1), 0).applyMatrix3(__m3).normalize(), __p);
    } else { u.planes[0].set(__n.set(0, 1, 0), 1e6); u.planes[1].set(__n.set(0, 1, 0), 1e6); }
    u.capA.visible = u.capB.visible = on; u.capA.rotation.z = t0; u.capB.rotation.z = t1;
    u.edge.opacity = .4 * e;
    u.cap.visible = !on;
    u.inner.forEach(el => { el.visible = on; }); u.glassIn.opacity = .24 * e;
    u.sensor.visible = on; u.sensor.scale.setScalar(.6 + .4 * e);
    u.path.visible = cut > .35;
  }
  // the light's path through the cut barrel: as wide as the opening lets it be, as bright as what gets through
  if (u.path.visible) {
    const k = Math.min(1, (cut - .35) / .5), rin = Math.min(27.5, r * 1.12 + 1.5);
    __setCone(u.rays[0].geometry, 170, rin, 23.5, rin); __setCone(u.rays[1].geometry, 23.5, rin, Z_IRIS, r); __setCone(u.rays[2].geometry, Z_IRIS, r, Z_SENSOR + .6, R_SENSOR);
    // (dimmer per width as it widens: a wide beam is seen through more of itself, and must not hide what it passes)
    u.rays[0].material.uniforms.k.value = u.rays[1].material.uniforms.k.value = k * (.38 - .27 * open);
    u.rays[2].material.uniforms.k.value = k * (.26 - .08 * open);
  }
  u.walls.forEach(([m, k]) => { m.emissiveIntensity = k * cut * (.4 + .6 * open); });
  u.outer.forEach(([m, k]) => { m.envMapIntensity = k * (1 + .8 * cut); });
  u.bladeMat.emissiveIntensity = .2 * cut;
  u.faceMat.color.set('#FFD089').multiplyScalar(cut * (.3 + 1.7 * open * open));
  u.haloS.material.opacity = cut * Math.min(1, .15 + open * open);
  // the caliper across the opening
  u.caliper.visible = cal > .01;
  if (u.caliper.visible) { u.calMat.opacity = cal; u.bar.scale.x = Math.max(.01, 2 * r - 4.4); u.ends[0].position.x = -r; u.ends[1].position.x = r; }
  u.anchors.caliper[0] = r;
  if (u.a !== null && Math.abs(u.a - a) < 1e-4) return;
  u.a = a;
  const twist = s * 2.2 * Math.PI / 180, geo = __bladeGeometry(r);
  u.blades.forEach((b, i) => { if (b.geometry !== geo) b.geometry.dispose(); b.geometry = geo; b.rotation.z = i * Math.PI * 2 / 9 + twist; });
  u.ring.rotation.z = -s * STEP;
}

;return { build: typeof build === 'function' ? build : null, update: typeof update === 'function' ? update : null };
})();
if (!__components["lens"].build) throw new Error("3D component \"lens\" defines no function build(p, x).");
__components["lensfx"] = (function () {
// The camera's optics over the whole picture (the look's FX), when the picture is a photo taken through the lens: it
// draws nothing of its own. aperture 0 → 1 is f/1.4 → f/22, the same f-stop the lens shows (the learner's knob drives
// both). photo 0 → 1: how much the picture is a photo through the lens (0 in the views of the lens itself, eased in as
// the camera takes the lens's place). focus: mm from the camera to what is sharp. light 0 → 1: how much the brightness
// follows the stops (1 where the camera's other settings are locked, as in the light step; 0 where it corrects them).
// Blur follows the opening's diameter (1.4 / N), as a lens's circles of confusion do: f/1.4 the most, f/5.6 a quarter of
// it, f/22 a sixteenth (the look draws circles under a pixel and a half sharp, so what is far from the focus is crisp
// there and only just soft at f/16). Exposure follows the f-stop either
// side of f/5.6 (the light meter's 0 EV), half a stop of picture per stop: the meter says the physics (±4 EV at the
// ends), the picture stays readable at both (a full stop each would leave f/1.4 white and f/22 black).
const PICTURE_STOP = .5;
function build() { const g = new THREE.Group(); g.userData.noShadow = true; return g; }
function update(g, p, ch) {
  const s = Math.max(0, Math.min(8, (ch.aperture ?? 0) * 8)), N = 1.4 * Math.pow(2, s / 2), photo = Math.max(0, Math.min(1, ch.photo ?? 0));
  FX.on = photo > .01;
  FX.blur = photo * 1.4 / N;
  FX.focus = Math.max(0, ch.focus ?? 0);
  FX.exposure = Math.pow(2, (4 - s) * PICTURE_STOP * Math.max(0, Math.min(1, ch.light ?? 0)) * photo);
  // the bokeh's shape, the iris's: round wide open (the blades pulled back), the blades' nine-sided hole from f/2.8 on,
  // turned as the blades turn when they close
  FX.round = Math.max(0, Math.min(1, 1 - s / 2)) * .9;
  FX.blades = s * 2.2 * Math.PI / 180 + Math.PI / 18;
  // a camera's aids over the photo: zebra stripes on what is clipped, the slice in focus tinted; and the hour (dusk)
  FX.zebra = Math.max(0, Math.min(1, ch.zebra ?? 0)) * photo;
  FX.plane = Math.max(0, Math.min(1, ch.plane ?? 0)) * photo;
  FX.dusk = Math.max(0, Math.min(1, ch.dusk ?? 0)) * photo;
}

;return { build: typeof build === 'function' ? build : null, update: typeof update === 'function' ? update : null };
})();
if (!__components["lensfx"].build) throw new Error("3D component \"lensfx\" defines no function build(p, x).");
__components["toytown"] = (function () {
// The toy town the lens looks at (showcases/photography/v2/README.md): a toy diorama at golden hour, built and
// light-baked in Blender (showcases/photography/v2/diorama.py) from found models (Poly Haven, CC0: rocks, wildflowers, a
// fern, stumps; Sketchfab, CC-BY: the log cabins, the pines) and generated toys (version 3, from the creator's
// reference pictures: the red and cream convertible, the black steam engine with its tender and orange coach), loaded
// here as one GLB with its light maps (the look's baked() and glossy()). A road curves past with the red car close
// to the lens and a teal one farther; the train stands on its loop of track; cabins glow; string lights hang on poles
// (their bulbs are the look's point lights: real bokeh); snowy mountains stand in a warm haze under a sunset sky.
// Grass grows over the meadow near where the camera looks, each blade lit by the ground's own bake under it.
// Its own frame: mm, the floor at y 0, +z away from the lens (the lens lies at z -220). Pieces are named for picks and
// comments: car, car2, train (engine, tender, coach), houses (cabins), pines, track, road, mountains, lights, nature.
// Anchors (userData.anchors, from the layout the bake writes): car, car2, train, house, houseTeal, pineNear, peak.
const DIORAMA = __MEDIA + 'diorama/';
// what each baked piece is, by its name's start: the part named for picks, and how it is drawn
const __KINDS = [
  [/^car2/, 'car2'], [/^car$/, 'car'], [/^(engine|tender|coach)/, 'train'], [/^cabin/, 'houses'], [/^pine/, 'pines'],
  [/^(sleepers|rail|ballast)/, 'track'], [/^road/, 'road'], [/^peak/, 'mountains'], [/^(bulb|wire|pole)/, 'lights'], [/^ground/, 'ground'],
];
function __kind(name) { for (const [re, k] of __KINDS) if (re.test(name)) return k; return 'nature'; }

function __loadLayout(g) {
  // (the layout's own anchors, and each peak's upper slope as peak1 … peakN, left to right: a view names the one it shows)
  return fetch(DIORAMA + 'layout.json').then(r => r.json()).then(l => {
    const peaks = Object.fromEntries((l.peaks || []).slice().sort((a, b) => a[0] - b[0]).map((p, i) => [`peak${i + 1}`, [p[0], p[3] * 1.12, p[1]]]));
    g.userData.anchors = { ...l.anchors, ...peaks, pinwheel: [WHEEL.x, WHEEL.y, WHEEL.z], cabinFar: [430, 40, 1240] };
    return l;
  });
}

// a texture's pixels (for the light under each blade of grass)
function __pixels(tex) {
  const img = tex.image, c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0);
  return { w: c.width, h: c.height, d: x.getImageData(0, 0, c.width, c.height).data };
}
const __lin = v => { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); };

/**
 * Grass: thin curved blades over the meadow where the camera looks (round the lens's stone, along the road's verges,
 * by the cars, round the train, the landscape's foreground), kept off the road and the track, as one instanced mesh.
 * Each blade's colour is its green times the ground's baked light under its root (as the ground's own Lambert has it).
 */
function __grass(g, layout, heights, lm, intensity) {
  const grid = layout.grid, R = (s => () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; })(29);
  const hAt = (x, z) => {
    const fx = (Math.min(Math.max(x, grid.x0), grid.x1) - grid.x0) / (grid.x1 - grid.x0) * (grid.nx - 1), fz = (Math.min(Math.max(z, grid.z0), grid.z1) - grid.z0) / (grid.z1 - grid.z0) * (grid.nz - 1);
    const i = Math.min(grid.nx - 2, fx | 0), j = Math.min(grid.nz - 2, fz | 0), u = fx - i, v = fz - j, H = (a, b) => heights[b * grid.nx + a] / 10;
    return H(i, j) * (1 - u) * (1 - v) + H(i + 1, j) * u * (1 - v) + H(i, j + 1) * (1 - u) * v + H(i + 1, j + 1) * u * v;
  };
  const road = layout.road, loop = layout.loop;
  const dRoad = (x, z) => { let d = 1e9; for (let i = 0; i < road.length - 1; i++) { const [ax, az] = road[i], [bx, bz] = road[i + 1], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(x - ax - t * dx, z - az - t * dz)); } return d; };
  const dLoop = (x, z) => { const nx = (x - loop.x) / loop.rx, nz = (z - loop.z) / loop.rz, r = Math.hypot(nx, nz); return Math.abs(r - 1) * Math.min(loop.rx, loop.rz); };
  // where grass grows thick: patches round the views' near ground
  const patches = [[0, -240, 330], [60, 260, 420], [-260, 520, 300], [290, 420, 380], [-430, 760, 360], [-120, 840, 300], [520, 760, 320], [300, 1100, 380], [-700, 1000, 300]];
  const N = 90000, pts = [];
  for (let n = 0; n < N * 3 && pts.length < N; n++) {
    const p = patches[(R() * patches.length) | 0], a = R() * Math.PI * 2, r = Math.sqrt(R()) * p[2], x = p[0] + Math.cos(a) * r, z = p[1] + Math.sin(a) * r;
    if (dRoad(x, z) < 62 || dLoop(x, z) < 50 || (Math.abs(x - 6) < 165 && Math.abs(z + 226) < 112)) continue;
    pts.push([x, z]);
  }
  // one blade: a curved strip of four segments, its root at 0, 1 mm wide, 1 tall (scaled per blade)
  const geo = new THREE.BufferGeometry(), pos = [], col = [], idx = [];
  for (let s = 0; s <= 4; s++) {
    const t = s / 4, w = .5 * (1 - t * .85), bend = t * t * .35;
    pos.push(-w, t, bend, w, t, bend);
    const k = .3 + .7 * t, wr = 1 + .35 * t * t; col.push(k * wr, k, k * (1 - .25 * t), k * wr, k, k * (1 - .25 * t));
    if (s < 4) { const a = s * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx);
  const im = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), pts.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  const greens = [[.2, .25, .06], [.25, .27, .07], [.16, .2, .05], [.34, .29, .09], [.42, .31, .1], [.3, .24, .07]];
  pts.forEach(([x, z], i) => {
    const near = dRoad(x, z), h = (5 + R() * 10) * (near < 150 ? .45 + .55 * Math.max(0, (near - 62) / 88) : 1), w = 1 + R() * .8;
    e.set((R() - .5) * .5, R() * Math.PI * 2, (R() - .5) * .5); q.setFromEuler(e);
    m4.compose(new THREE.Vector3(x, hAt(x, z) - .5, z), q, new THREE.Vector3(w, h, h));
    im.setMatrixAt(i, m4);
    // the baked light at the root (the ground's map is laid over its extent, x and z)
    const u = (x - grid.x0) / (grid.x1 - grid.x0), v = (z - grid.z0) / (grid.z1 - grid.z0);
    const px = Math.min(lm.w - 1, Math.max(0, Math.round(u * (lm.w - 1)))), py = Math.min(lm.h - 1, Math.max(0, Math.round((1 - v) * (lm.h - 1)))), o = (py * lm.w + px) * 4;
    const k = intensity / Math.PI, gr = greens[(R() * greens.length) | 0], b = .8 + R() * .4;
    c.setRGB(gr[0] * b * __lin(lm.d[o]) * k, gr[1] * b * __lin(lm.d[o + 1]) * k, gr[2] * b * __lin(lm.d[o + 2]) * k);
    im.setColorAt(i, c);
  });
  im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true;
  im.frustumCulled = false; im.userData.noPick = true;
  g.userData.out.add(named(im, 'grass'));
}

/** The baked diorama's pieces given the look's materials: light maps, the toys' reflections, the windows' glow, the bulbs. */
function __dress(root, g, manifest, layout) {
  const lms = {}, tex = (k) => lms[k] ??= MODELS.texture(DIORAMA + manifest.lightmaps[k].file).then(t => { t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.channel = 1; return t; });
  const lights = [];
  root.traverse(o => {
    if (!o.isMesh) return;
    // a piece of several materials comes as a group of meshes: its node (the group) has the name and the extras
    const node = o.userData.lightmap || !o.parent?.userData?.lightmap ? o : o.parent;
    const name = node.name, kind = __kind(name), ud = node.userData, old = o.material, group = ud.lightmap;
    o.userData.part = kind; o.castShadow = false; o.receiveShadow = false;
    if (/^bulb/.test(name)) {
      o.material = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .55, .2).multiplyScalar(18), fog: false });
      lights.push({ mesh: o, color: [1, .5, .16].map(v => v * 16) });
      return;
    }
    if (/^wire/.test(name)) { o.material = new THREE.MeshBasicMaterial({ color: '#050403' }); return; }
    const entry = group && manifest.lightmaps[group];
    if (!entry) return;
    if (entry.color) {
      // the mountains: their whole colour baked
      tex(group).then(t => { t.channel = 0; o.material = new THREE.MeshBasicMaterial({ map: t }); });
      return;
    }
    const em0 = old?.emissive, glowing = !!em0 && em0.r + em0.g + em0.b > .01;
    const alpha = /^(road|ballast)/.test(name), plant = old && (old.alphaTest > 0 || old.transparent) && !alpha && !glowing;
    tex(group).then(t => {
      // a lit window (the cabin's glass, the coach's and the cab's windows, the headlamps): its emissive colour, a map's or flat, kept in HDR
      const em = old?.emissive, lit = !!em && em.r + em.g + em.b > .01;
      const opts = { color: old?.map ? '#FFFFFF' : old?.color?.clone?.() ?? '#FFFFFF', vertexAlpha: alpha, alphaTest: plant ? Math.max(.4, old.alphaTest) : 0, side: plant ? THREE.DoubleSide : THREE.FrontSide,
        ...(lit && { glow: em.clone(), glowMap: old.emissiveMap ?? null, glowStrength: Math.min(9, old.emissiveIntensity || 1) }) };
      // a toy keeps its own roughness and metal (chrome lamps, hubs), lacquered: its roughness halved; and its normal
      // map (the fine detail of a retopologised toy)
      const rm = old?.roughnessMap ?? null, mm = old?.metalnessMap ?? null;
      // the toys get a photographer's reflector: their light a third up on the bake's
      o.material = group === 'toys' ? glossy(old?.map, t, entry.intensity * 1.35, { rough: rm ? .55 : ud.gloss ?? .32, roughnessMap: rm, metalnessMap: mm, normalMap: old?.normalMap ?? null, glass: old?.transparent && !lit && !old.map ? old.opacity : null, metal: mm ? 1 : /^rail/.test(name) ? .9 : 0, ...opts }) : baked(old?.map, t, entry.intensity, opts);
      if (ud.recolor === 'teal' && old?.map) o.material.map = __recolor(old.map);
    });
  });
  FX.lights = lights;
  g.userData.ready = true;
}
// the second car in another paint: its red turned to teal
function __recolor(map) {
  const img = map.image, c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const x = c.getContext('2d'); x.filter = 'hue-rotate(168deg) saturate(.8)'; x.drawImage(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.flipY = map.flipY; t.colorSpace = THREE.SRGBColorSpace; t.channel = map.channel;
  return t;
}

// ---- the garden pinwheel by the road: four folded sails on a pin, spinning in the wind ----
// spin 0 → 1: one turn (what is shown: slowed down, for the eye). Its smear is the real thing's: TURNS a second over the
// camera's shutter time, which in A follows the aperture (1/4000 s at f/1.4 … 1/15 s at f/22) and in M stays 1/250 s.
const WHEEL = { x: 257, y: 74, z: 672, ground: .4, R: 31, turn: .42, tip: -.05, TURNS: 4 };
// one sail: the triangle between two half-diagonals of a paper square, the corner at one's end rolled over to the middle
function __sail(L, n) {
  const r = .12 * L, x0 = (L - Math.PI * r) / 2, pos = [], idx = [], id = (i, j) => i * (n + 1) - i * (i - 1) / 2 + j;
  for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) {
    const x = i / n * L, y = j / n * L;
    if (x < x0) pos.push(x, y, 0);
    else if (x < x0 + Math.PI * r) { const a = (x - x0) / r; pos.push(x0 + r * Math.sin(a), y, r * (1 - Math.cos(a))); }
    else pos.push(x0 - (x - x0 - Math.PI * r), y, 2 * r);
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < n - i; j++) {
    idx.push(id(i, j), id(i + 1, j), id(i, j + 1));
    if (j < n - i - 1) idx.push(id(i + 1, j), id(i + 1, j + 1), id(i, j + 1));
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return { g, top: 2 * r };
}
function __pinwheel() {
  const all = named(new THREE.Group(), 'pinwheel'); all.position.set(WHEEL.x, 0, WHEEL.z);
  // (it is its own step's: in the car's views it would stand cut by the picture's edge)
  all.userData.within = 420;
  const toy = (col, rough, metal) => { const m = new THREE.MeshStandardMaterial({ color: col, roughness: rough, metalness: metal ?? 0, envMapIntensity: .8 }); golden(e => { m.envMap = e; m.needsUpdate = true; }); return m; };
  const wood = toy('#E0B070', .55), brass = toy('#F5A524', .3);
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.7, WHEEL.y + 2 - WHEEL.ground, 20), wood); stick.position.y = (WHEEL.y + 2 + WHEEL.ground) / 2 - 1; all.add(stick);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(2.4, 24, 16), wood); knob.position.y = WHEEL.y + 2.4; all.add(knob);
  const head = new THREE.Group(); head.position.y = WHEEL.y; head.rotation.set(WHEEL.tip, Math.PI + WHEEL.turn, 0, 'YXZ'); all.add(head);
  // the sails: glossy paper, two of each colour, light showing through them as it does through paper
  const paper = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: .42, envMapIntensity: .8, side: THREE.DoubleSide });
  golden(e => { paper.envMap = e; paper.needsUpdate = true; });
  paper.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aFront; attribute vec3 aBack; varying vec3 vFront; varying vec3 vBack;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFront = aFront; vBack = aBack;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vFront; varying vec3 vBack;').replace('#include <color_fragment>', 'diffuseColor.rgb = gl_FrontFacing ? vFront : vBack;')
      .replace('#include <lights_fragment_maps>', THREE.ShaderChunk.lights_fragment_maps.replace('iblIrradiance += getIBLIrradiance( geometryNormal );', 'iblIrradiance += .9 * getIBLIrradiance( geometryNormal ) + .75 * getIBLIrradiance( -geometryNormal );'));
  };
  paper.customProgramCacheKey = () => 'pinwheel-paper';
  const rotor = new THREE.Group(), { g: sail, top } = __sail(WHEEL.R, 26), col = h => new THREE.Color(h), n = sail.attributes.position.count;
  const CORAL = col('#E2432B'), CREAM = col('#F6E9CC'), AMBER = col('#F5A524'), TEAL = col('#1F8F87');
  for (let i = 0; i < 4; i++) {
    const s = sail.clone(), [f, b] = i % 2 ? [CREAM, TEAL] : [CORAL, AMBER], A = c => { const a = new Float32Array(n * 3); for (let k = 0; k < n; k++) a.set([c.r, c.g, c.b], k * 3); return new THREE.BufferAttribute(a, 3); };
    s.setAttribute('aFront', A(f)); s.setAttribute('aBack', A(b));
    const m = new THREE.Mesh(s, paper); m.rotation.z = i * Math.PI / 2; rotor.add(m);
  }
  const shot = exposure(rotor, WHEEL.R * 1.16); shot.position.z = 3.2; head.add(shot);
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(.9, .9, 5, 16), brass); pin.rotation.x = Math.PI / 2; pin.position.z = 1.6; head.add(pin);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(2.6, 28, 18), brass); cap.scale.z = .62; cap.position.z = 3.2 + top + .8; head.add(cap);
  // what a tap on it meets (the sails are drawn as an exposure, not as meshes of the scene)
  const hit = new THREE.Mesh(new THREE.CircleGeometry(WHEEL.R, 40), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide })); hit.position.z = 3.2; head.add(hit);
  all.traverse(o => { o.userData.part = 'pinwheel'; });
  all.userData.shot = shot;
  return all;
}

function update(g, p, ch) {
  const w = g.userData.wheel?.userData.shot;
  if (!w) return;
  const s = Math.max(0, Math.min(8, (ch.aperture ?? 0) * 8)), shutter = 1 / 250 * ((ch.mode ?? 0) > .5 ? 1 : Math.pow(2, s - 4));
  w.userData.angle = (ch.spin ?? 0) * Math.PI * 2;
  w.userData.sweep = WHEEL.TURNS * Math.PI * 2 * shutter;
}

function build() {
  const g = new THREE.Group();
  setSky(DIORAMA + 'sky.hdr');
  g.userData.anchors = {};
  // (out of the lens's own studio altogether: nothing of it shows there)
  const out = g.userData.out = new THREE.Group(); out.userData.outdoors = true; g.add(out);
  const holder = new THREE.Group(); holder.scale.setScalar(1000); out.add(holder);
  out.add(g.userData.wheel = __pinwheel());
  // low far hills over the foot of the mountains as the pinwheel's view sees them (they stand past the meadow's edge)
  // (lit from above by their slope, as the meadow's bake is)
  const hill = new THREE.MeshBasicMaterial({ vertexColors: true }), dome = new THREE.SphereGeometry(1, 64, 32), lo = new THREE.Color('#857650'), hi = new THREE.Color('#B7A67C'), c = new THREE.Color(), cols = [];
  for (let i = 0; i < dome.attributes.position.count; i++) { c.copy(lo).lerp(hi, Math.pow(Math.max(0, dome.attributes.position.getY(i)), 1.4)); cols.push(c.r, c.g, c.b); }
  dome.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  for (const [x, z, w, h] of [[540, 2400, 400, 150], [840, 2470, 380, 168], [280, 2420, 330, 128]]) { const m = new THREE.Mesh(dome, hill); m.scale.set(w, h, 110); m.position.set(x, 12, z); out.add(named(m, 'hills')); }
  Promise.all([fetch(DIORAMA + 'manifest.json').then(r => r.json()), __loadLayout(g), fetch(DIORAMA + 'height.bin').then(r => r.arrayBuffer())]).then(([manifest, layout, hb]) => {
    holder.add(MODELS.load(DIORAMA + manifest.glb, root => __dress(root, g, manifest, layout)));
    MODELS.texture(DIORAMA + manifest.lightmaps.ground.file).then(t => __grass(g, layout, new Int16Array(hb), __pixels(t), manifest.lightmaps.ground.intensity));
  }, e => console.warn('The diorama did not load:', e));
  return g;
}

;return { build: typeof build === 'function' ? build : null, update: typeof update === 'function' ? update : null };
})();
if (!__components["toytown"].build) throw new Error("3D component \"toytown\" defines no function build(p, x).");
const __drawOver = null;
return { components: __components, setup: typeof setup === 'function' ? setup : null, render: typeof render === 'function' ? render : null, overlay: __overlay, drawOver: __drawOver ? (c, s) => __drawOver(c, s, 0, __x) : null };
}
