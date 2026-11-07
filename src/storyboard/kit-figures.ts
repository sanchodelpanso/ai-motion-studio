// The kit's figures: solid parts shaded as rounded forms in the look's light, and characters as jointed figures (rigs)
// that every scene poses instead of drawing again. Appended to the motion kit (ANIMATIC_KIT), so scenes, a look's style
// and the motion graph's components all have them. Pure: the caches only remember what a colour or a path works out
// to, never anything a frame draws.

export const FIGURE_KIT = `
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
  const r = /^rgba?\\(([^)]+)\\)$/i.exec(s);
  if (!r) return null;
  const v = r[1].split(/[\\s,\\/]+/).filter(Boolean).map(parseFloat);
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
  const t = d.match(/[a-df-z]|[-+]?(?:\\d*\\.\\d+|\\d+\\.?)(?:e[-+]?\\d+)?/gi) || [];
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
`;

/** The figures as the kit's documentation gives them (THE KIT, and the components' prompt). */
export const FIGURE_KIT_DOCS = `Figures (solid parts shaded as rounded forms, and characters as jointed figures)
- shaded(c, path, col, {light = LOOK.light || [-.6, -.8], k = LOOK.shade || 1, hi = true, rim = false, line, lw = LOOK.line.lw, weight = .5, soft = 1, flat = false, a = 1}): a solid part filled in col (a P key or a colour) and shaded as a rounded form in the look's light: a soft shade on the side away from the light that follows its outline, a deeper core at its far edge, a soft highlight on the lit side (rim adds a bright edge there; hi: false or a number scales the highlight; soft widens the shade), and its outline in a dark tone of its own colour, heavier on the shade side (line: false for none, or a colour; lw in the part's own units). The light stays where it is on screen however the part turns. path is an SVG path string in the part's own units ('M0 -40 C22 -40 30 -18 30 0 …Z'), a Path2D, or a function building one: p => { p.ellipse(0, 0, 30, 40); } (moveTo, lineTo, bezierCurveTo, quadraticCurveTo, arc, arcTo, ellipse, rect, roundRect). Draw a body part by part with it, back to front, each its own curved path (a head, a mass of curls, a sleeve, a forearm, a hand with its thumb), never a stack of plain circles and boxes. LOOK.flat: true makes it draw fill and line only, for a flat look.
- tonesOf(col, k): {base, shade, deep, hi, rim, line}, the colour's tones in the look's light (the shade deeper and cooler, the highlight lighter and warmer), for what you draw yourself: a crease or a fold in shade, a cheek, a far-side limb in shade.
- rig(c, x, y, sc, bones, pose, {flip}): a jointed figure (a character, a creature, a lamp) drawn at x, y and scaled by sc; flip mirrors it. bones: {name: {parent, at: [x, y] (its joint, on its parent, in the parent's units), rot (its rest angle: 0 hangs straight down, + turns clockwise), len (its length down +y, to its tip), z (draw order: the far limbs low, the near ones high), far (a far-side limb), draw(c, k) (the part in its own units: its joint at 0, 0, hanging down +y; k = {name, far, len, pose, flip})}}. pose: {<bone>: an angle added to its rest, or {rot, x, y, sx, sy}; reach: {<bone>: [x, y, bend?] in the figure's units: the bone's tip goes there, it and its parent bending to it (bend -1 bends the other way)}; any other keys (face: 'laugh', blink: .6) for the parts to read from k.pose}. It returns where each bone is drawn, in c's units: j.handL = {x, y (its tip), jx, jy (its joint), a (its angle)}: put a prop in a hand with it. A character that comes back is one rig with a few named poses (sit, wave, point), so every scene poses the same figure instead of drawing it again; turn its head toward what it looks at.
- vec(c, name, x, y, h, {pose, flip, anchor, hide, only, fill, a, w}): one of the board's traced things (its vectors: a character or a prop traced from the creator's picture, in that picture's own shapes and colours), h px tall (or w px wide) centred on x, y (anchor 'bottom': standing on y). pose turns its parts about their joints, as rig's pose does ({head: .12, armR: -.5}; poseMix blends two); hide or only names parts to leave out or to draw alone; fill draws its shapes in one colour (a silhouette, a shadow, a patch where a hidden part was). It returns {w, h, parts: {name: {x, y, a}}}, each joint where it is drawn. A thing the board has traced is drawn with vec(), never again by hand.
- thru(c, pts, {open, k = 1, begin = true}): a smooth path of curves through points [[x, y], …] (closed unless open; k how round, 0 straight lines; a point [x, y, 1] is a sharp corner): then fill or stroke it. How a part drawn from a measure turns each region's points into its shape.
- skel({bone: {from: [x, y], to: [x, y], parent?}}) → skelPose(K, {bone: angle}, {reach: {bone: [x, y]}, bend: {bone: ±1}}) → skin(S, pts, {soft = 14, only}) and skelAt(S, bone, [x, y]): bones under a part's own points, so a limb bends at its joints rather than breaking there. Angles turn each bone about its joint (carrying the bones hung from it); reach turns a bone and its parent so its end lands on the point (two-bone IK). skin moves points (each follows its nearest bone, blended where two meet): thru(c, skin(S, ARM)) draws the arm bent; skelAt places a hand or a cuff on a bone.
- poseMix(a, b, k): pose a turning into pose b as k goes 0→1 (angles, places and reaches blend): drive a gesture with a channel, poseMix(POSES.sit, POSES.wave, ch.wave).`;
