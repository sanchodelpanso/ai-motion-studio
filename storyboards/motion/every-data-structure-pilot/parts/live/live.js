// Shared by the data-structures parts: one frame of 1600 × 900 px (1 px = 1 unit at the home shot), the ground line
// at y = 690 (the camera looks at y = 240). Every part draws on a card of the whole frame, so all of them share these coordinates.
const FW = 1600, FH = 900, GY = 690;
const P = {
  txt: (c, t, x, y, s, o = {}) => DS.textEm(c, String(t), x, y, s, { face: o.face ?? 'label', align: o.align ?? 'center', base: o.base ?? 'middle', col: o.col ?? 'ink' }),
  path: (c, o = {}) => { c.strokeStyle = DS.color(o.col ?? 'line'); c.lineWidth = o.lw ?? 2.2; c.lineCap = 'round'; c.lineJoin = 'round'; c.setLineDash(o.dash ?? []); },
  box: (c, x, y, w, h, o = {}) => { c.save(); c.globalAlpha *= o.a ?? 1; c.beginPath(); KIT2D.rr(c, x, y, w, h, o.r ?? 6); if (o.fill) { c.fillStyle = DS.color(o.fill); c.fill(); } if (o.col !== false) { P.path(c, o); c.stroke(); } c.restore(); },
  line: (c, x0, y0, x1, y1, o = {}) => { c.save(); c.globalAlpha *= o.a ?? 1; P.path(c, o); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.restore(); },
  head: (c, x, y, an, o = {}) => { const s = o.hs ?? 10; c.save(); c.globalAlpha *= o.a ?? 1; P.path(c, { ...o, dash: [] }); c.beginPath(); c.moveTo(x - s * Math.cos(an - 0.45), y - s * Math.sin(an - 0.45)); c.lineTo(x, y); c.lineTo(x - s * Math.cos(an + 0.45), y - s * Math.sin(an + 0.45)); c.stroke(); c.restore(); },
  arrow: (c, x0, y0, x1, y1, o = {}) => { P.line(c, x0, y0, x1, y1, o); P.head(c, x1, y1, Math.atan2(y1 - y0, x1 - x0), o); },
  // a leap from (x0, y0) to (x1, y1) rising by lift (falling when negative), an arrow head where it lands
  arc: (c, x0, y0, x1, y1, lift, o = {}) => { const mx = (x0 + x1) / 2, my = Math.min(y0, y1) - lift * 2; c.save(); c.globalAlpha *= o.a ?? 1; P.path(c, o); c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(mx, my, x1, y1); c.stroke(); c.restore(); if (o.head !== false) P.head(c, x1, y1, Math.atan2(y1 - my, x1 - mx), o); },
  dot: (c, x, y, r, o = {}) => { c.save(); c.globalAlpha *= o.a ?? 1; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); if (o.fill) { c.fillStyle = DS.color(o.fill); c.fill(); } if (o.col !== false) { P.path(c, o); c.stroke(); } c.restore(); },
  hatch: (c, x, y, w, h, o = {}) => { c.save(); c.globalAlpha *= o.a ?? 0.55; c.beginPath(); c.rect(x, y, w, h); c.clip(); P.path(c, { col: o.col ?? 'muted', lw: 1.2 }); const g = o.gap ?? 9; c.beginPath(); for (let k = -h; k < w; k += g) { c.moveTo(x + k, y + h); c.lineTo(x + k + h, y); } c.stroke(); c.restore(); },
  // the ≈ sign, the jump mark (a small leaping arc) and the arrow mark, drawn (the type has no such glyphs)
  approx: (c, x, y, s, o = {}) => { c.save(); P.path(c, { lw: s * 0.13, ...o }); for (const dy of [-s * 0.18, s * 0.18]) { c.beginPath(); c.moveTo(x - s * 0.42, y + dy); c.bezierCurveTo(x - s * 0.2, y + dy - s * 0.24, x + s * 0.2, y + dy + s * 0.24, x + s * 0.42, y + dy); c.stroke(); } c.restore(); },
  jump: (c, x, y, s, o = {}) => { P.arc(c, x - s * 0.45, y + s * 0.3, x + s * 0.45, y + s * 0.3, s * 0.34, { lw: s * 0.12, hs: s * 0.3, ...o }); },
  point: (c, x, y, s, o = {}) => { P.arrow(c, x - s * 0.45, y, x + s * 0.45, y, { lw: s * 0.12, hs: s * 0.3, ...o }); },
  marks: (c, m, x, y, s, o = {}) => { let px = x; for (const k of m) { if (k === 'j') P.jump(c, px + s * 0.5, y, s, o); else if (k === 'a') P.point(c, px + s * 0.5, y, s, o); else if (k === 'x') { P.point(c, px + s * 0.5, y, s, { ...o, col: 'muted' }); P.line(c, px, y + s * 0.3, px + s, y - s * 0.3, { col: 'ink', lw: s * 0.12 }); } else P.approx(c, px + s * 0.5, y, s, o); px += s * 1.25; } return px - x; },
  card: (draw, z) => { const m = DS.printFront(FW, FH, (c, w, h, st) => { if (st) draw(c, st); }, { ppu: 2, state: null }); m.position.set(0, GY - FH / 2, z ?? 0); m.userData.face = 'camera'; return m; },
  spec: (p) => { try { return JSON.parse(p.spec || '{}'); } catch (e) { return {}; } },
};

// The data-structures stage: everything on screen, from its spec, a list of states (each a list of elements with ids).
// The channel b is where the take is: at a whole number, that state; between two, the move from one to the next:
// an element in both moves and changes (numbers glide, words cross-fade), one only in the next draws on (lines and
// leaps are drawn along their length), one only in the last fades. Cells are 3D blocks (one per id, made in build);
// the rest is drawn on one card of the whole frame (1600 × 900 px = the frame at the home shot) in front of them.
// Element kinds: cell, box, node, txt, cap, line, arc, bracket, chip, tag, dial, meter, bar, icon, grind, hatch, ptr.
// Text may hold µ, → and ≈: the type has no such glyphs, so they are drawn.
const EZ = (f) => f < 0.5 ? 4 * f * f * f : 1 - Math.pow(-2 * f + 2, 3) / 2;
const NUMF = (v, fmt) => fmt === 'int' ? Math.round(v).toLocaleString('en-US') : fmt === 'f1' ? v.toFixed(1) : fmt === 'f2' ? v.toFixed(2) : String(Math.round(v));
function mixEls(A, B, f) {
  const mA = new Map(A.map(e => [e.id, e])), mB = new Map(B.map(e => [e.id, e])), out = [];
  for (const b of B) {
    const a = mA.get(b.id);
    if (!a) { out.push({ ...b, _a: (b.a ?? 1) * Math.min(1, f * 1.6), _p: f, _new: 1 }); continue; }
    const e = { ...b, _p: 1 };
    for (const k of Object.keys(b)) if (typeof b[k] === 'number' && typeof a[k] === 'number') e[k] = a[k] + (b[k] - a[k]) * f;
    for (const k of Object.keys(b)) if (typeof b[k] === 'string' && a[k] !== b[k]) { e['_0' + k] = a[k]; e._tf = f; }
    e._a = (a.a ?? 1) + ((b.a ?? 1) - (a.a ?? 1)) * f;
    out.push(e);
  }
  for (const a of A) if (!mB.has(a.id)) out.push({ ...a, _a: (a.a ?? 1) * Math.max(0, 1 - f * 1.6), _p: 1, _old: 1 });
  return out;
}
function stateAt(S, b) {
  const n = S.states.length, i = Math.max(0, Math.min(n - 1, Math.floor(b))), f = Math.max(0, Math.min(1, b - i));
  if (i >= n - 1 || f <= 0) return S.states[i].map(e => ({ ...e, _a: e.a ?? 1, _p: 1 }));
  return mixEls(S.states[i], S.states[i + 1], f);
}
// text with drawn µ, → and ≈
const SPEC = /[µ→≈]/;
function tw(t, s, face) { t = String(t).replace(/…/g, '...'); let w = 0; for (const part of String(t).split(/([µ→≈])/)) { if (!part) continue; w += SPEC.test(part) ? s * (part === 'µ' ? 0.62 : 0.95) : DS.textEmWidth(part, s, { face }); } return w; }
function TX(c, t, x, y, s, o = {}) {
  t = String(t).replace(/…/g, '...');
  const face = o.face ?? 'label', col = o.col ?? 'ink', W = tw(t, s, face), al = o.align ?? 'center';
  let px = al === 'left' ? x : al === 'right' ? x - W : x - W / 2;
  for (const part of String(t).split(/([µ→≈])/)) {
    if (!part) continue;
    if (part === 'µ') { c.save(); c.strokeStyle = DS.color(col); c.lineWidth = s * (face === 'label' ? 0.09 : 0.12); c.lineCap = 'round'; c.beginPath(); const h = s * 0.36; c.moveTo(px + s * 0.1, y + h * 1.25); c.lineTo(px + s * 0.1, y - h); c.moveTo(px + s * 0.1, y + h * 0.2); c.quadraticCurveTo(px + s * 0.28, y + h * 0.95, px + s * 0.48, y + h * 0.2); c.lineTo(px + s * 0.48, y - h); c.stroke(); c.restore(); px += s * 0.62; }
    else if (part === '→') { P.arrow(c, px + s * 0.12, y, px + s * 0.82, y, { col, lw: s * 0.1, hs: s * 0.28 }); px += s * 0.95; }
    else if (part === '≈') { P.approx(c, px + s * 0.47, y, s * 0.9, { col }); px += s * 0.95; }
    else { DS.textEm(c, part, px, y, s, { face, align: 'left', base: 'middle', col }); px += DS.textEmWidth(part, s, { face }); }
  }
  return W;
}
function TXf(c, e, x, y, s, o) { // a text that may be cross-fading from e._t0
  const t = e.num != null ? NUMF(e.num, e.fmt) + (e.unit ?? '') : e.t;
  if (e._0t != null && e.num == null) { c.save(); c.globalAlpha *= 1 - e._tf; TX(c, e._0t, x, y, s, o); c.restore(); c.save(); c.globalAlpha *= e._tf; const w = TX(c, t, x, y, s, o); c.restore(); return w; }
  return TX(c, t, x, y, s, o);
}
// a leap drawn along its length to p; its head once it has landed
function ARC(c, x0, y0, x1, y1, lift, p, o = {}) {
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2 - lift * 2, N = 36, q = Math.max(0, Math.min(1, p));
  if (q <= 0) return;
  P.path(c, o); c.beginPath();
  let lx = x0, ly = y0; c.moveTo(x0, y0);
  for (let k = 1; k <= N * q; k++) { const t = k / N; lx = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * mx + t * t * x1; ly = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * my + t * t * y1; c.lineTo(lx, ly); }
  c.stroke(); c.setLineDash([]);
  if (o.head !== false && q > 0.92) { const t = 0.97, hx = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * mx + t * t * x1, hy = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * my + t * t * y1; P.head(c, x1, y1, Math.atan2(y1 - hy, x1 - hx), { col: o.col, lw: o.lw, hs: o.hs ?? 11 }); }
}
function LINE(c, x0, y0, x1, y1, p, o = {}) { const q = Math.max(0, Math.min(1, p)); if (q <= 0) return; const x = x0 + (x1 - x0) * q, y = y0 + (y1 - y0) * q; P.line(c, x0, y0, x, y, o); if (o.head && q > 0.92) P.head(c, x1, y1, Math.atan2(y1 - y0, x1 - x0), { col: o.col, lw: o.lw, hs: o.hs ?? 11 }); }
const HOTC = (e) => (e.hot ?? 0) > 0.5;
const DRAW = {
  // a cell: its block is 3D (update); here what it holds, its number under it, its stored addresses, page lines
  cell(c, e) {
    const { x, y, w, h } = e, hot = HOTC(e), col = hot ? 'cream' : e.dim ? 'muted' : 'ink', cy = y + h / 2, s = e.s ?? (w >= 86 ? 26 : w >= 66 ? 22 : w >= 44 ? 18 : 14);
    if ((e.hot ?? 0) > 0.01) { c.save(); c.globalAlpha *= Math.min(1, e.hot); P.box(c, x + 3, y + 1, w - 6, h - 2, { fill: 'hero', col: 'hero', lw: 2, r: 8 }); c.restore(); }
    if (e.ghost) { c.save(); c.globalAlpha *= 0.55; P.box(c, x + 3, y + 1, w - 6, h - 2, { fill: 'paper', col: false, r: 8 }); c.restore(); }
    if (e.page) { for (let k = 0; k < 4; k++) P.line(c, x + 12, y + 14 + k * (h - 26) / 3, x + w - 14 - (k % 2) * 14, y + 14 + k * (h - 26) / 3, { col: hot ? 'cream' : 'muted', lw: 1.8 }); }
    else if (e.ptr) {   // a value and one or two stored addresses: [t | p] or [t | q | p]
      const two = e.ptr === 2, s1 = x + w * (two ? 0.46 : 0.58), s2 = x + w * 0.73;
      P.line(c, s1, y + 8, s1, y + h - 8, { lw: 1.8, col: hot ? 'cream' : 'line' }); if (two) P.line(c, s2, y + 8, s2, y + h - 8, { lw: 1.8, col: hot ? 'cream' : 'line' });
      if (e.t) TXf(c, e, (x + s1) / 2, cy, s * (two ? 0.7 : 0.86), { face: 'strong', col });
      const slots = two ? [[(s1 + s2) / 2, e.q], [(s2 + x + w) / 2, e.p]] : [[(s1 + x + w) / 2, e.p]];
      for (const [sx, v] of slots) { if (v === '•') P.dot(c, sx, cy, 4.5, { fill: hot ? 'cream' : 'hero', col: false }); else if (v != null) TX(c, v, sx, cy, s * 0.62, { face: 'strong', col }); }
    } else if (e.t != null || e.num != null) TXf(c, e, x + w / 2, cy, s, { face: e.face ?? 'strong', col });
    if (e.n != null && e.n !== '') TX(c, e.n, x + w / 2, y + h + (e.ns ?? 16) + 6, e.ns ?? 16, { face: 'label', col: e.ncol ?? 'muted' });
  },
  box(c, e) { const hot = HOTC(e); P.box(c, e.x, e.y, e.w, e.h, { fill: hot ? 'hero' : e.fill === 'none' ? undefined : e.fill ?? 'cream', r: e.r ?? 8, lw: e.lw ?? 2.2, col: hot ? 'hero' : e.col ?? 'line', dash: e.dash }); if (e.t != null || e.num != null) TXf(c, e, e.x + e.w / 2, e.y + e.h / 2, e.s ?? 20, { face: e.face ?? 'strong', col: hot ? 'cream' : e.tc ?? 'ink' }); },
  node(c, e) { const hot = HOTC(e); P.dot(c, e.x, e.y, e.r ?? 26, { fill: hot ? 'hero' : 'cream', lw: 2.2, col: hot ? 'hero' : 'line' }); if (e.t != null) TXf(c, e, e.x, e.y + 1, e.s ?? 20, { face: e.face ?? 'strong', col: hot ? 'cream' : 'ink' }); },
  txt(c, e) { TXf(c, e, e.x, e.y, e.s ?? 20, { face: e.face ?? 'label', col: e.col ?? 'ink', align: e.align }); },
  cap(c, e) { const t = String(e.t).toUpperCase(); DS.captionDraw(c, t, e.x, e.y, { size: e.s ?? 17, align: e.align ?? 'left', col: e.col }); },
  line(c, e) { LINE(c, e.x0, e.y0, e.x1, e.y1, e._new ? e._p : 1, { col: e.col ?? 'line', lw: e.lw ?? 2.4, dash: e.dash, head: e.head, hs: e.hs }); },
  arc(c, e) { ARC(c, e.x0, e.y0, e.x1, e.y1, e.lift ?? 30, e._new ? e._p : 1, { col: e.col ?? 'line', lw: e.lw ?? 2.6, dash: e.dash, head: e.head, hs: e.hs }); if (e.t) TX(c, e.t, (e.x0 + e.x1) / 2 + (e.tx ?? 0), Math.min(e.y0, e.y1) - (e.lift ?? 30) - 18, e.s ?? 20, { face: 'strong', col: e.tcol ?? e.col ?? 'ink' }); },
  bracket(c, e) { const d = e.below ? -9 : 9, o = { col: e.col ?? 'line', lw: 2.2 }; P.line(c, e.x0, e.y, e.x1, e.y, o); P.line(c, e.x0, e.y, e.x0, e.y + d, o); P.line(c, e.x1, e.y, e.x1, e.y + d, o); if (e.t) TX(c, e.t, (e.x0 + e.x1) / 2, e.y + (e.below ? 22 : -19), e.s ?? 19, { face: 'strong', col: e.tcol ?? e.col ?? 'ink' }); },
  // the chapter's chip (near-black, cream caps)
  chip(c, e) { DS.chipDraw(c, e.t, e.x, e.y, { size: e.s ?? 24, align: 'left' }); },
  // an outlined tag; hot: orange with cream type
  tag(c, e) { const s = e.s ?? 24, w = tw(e.t, s, 'label') + s * 1.0, h = s * 1.7, hot = HOTC(e); P.box(c, e.x, e.y - h / 2, w, h, { fill: hot ? 'hero' : 'cream', col: hot ? 'hero' : 'line', lw: 2, r: 7 }); TX(c, e.t, e.x + w / 2, e.y + 1, s, { face: 'label', col: hot ? 'cream' : 'ink' }); },
  dial(c, e) {
    const cx = e.x ?? 1416, cy = e.y ?? 132, R = e.R ?? 72, L = ['10', '10K', '1M', '100M', '1B', '10B'];
    c.save(); P.path(c, { lw: 2.4 }); c.beginPath(); c.arc(cx, cy, R, Math.PI * 1.02, Math.PI * 1.98); c.stroke(); c.restore();
    const pos = (i) => Math.PI * 1.04 + i * (Math.PI * 0.92) / 5;
    L.forEach((t, i) => { const an = pos(i), on = Math.abs(i - e.i) < 0.5; P.line(c, cx + Math.cos(an) * (R - 8), cy + Math.sin(an) * (R - 8), cx + Math.cos(an) * R, cy + Math.sin(an) * R, { lw: 2, col: 'line' }); TX(c, t, cx + Math.cos(an) * (R + 22), cy + Math.sin(an) * (R + 15), 14, { face: on ? 'strong' : 'label', col: on ? (e.hot ? 'hero' : 'ink') : 'muted' }); });
    const an = pos(e.i); P.line(c, cx, cy, cx + Math.cos(an) * (R - 14), cy + Math.sin(an) * (R - 14), { lw: 4, col: 'hero' }); P.dot(c, cx, cy, 6, { fill: 'ink', col: false });
    TXf(c, e, cx, cy + 38, 34, { face: 'strong', col: 'ink' });
    if (e.place) { const pe = { t: e.place, _0t: e._0place, _tf: e._tf }; c.save(); TXf(c, pe, cx, cy + 72, 17, { face: 'label', col: 'muted' }); c.restore(); }
  },
  // the latency meter: log scale from 1 ns to 1 s, a line at 1 ms
  meter(c, e) {
    const x0 = e.x ?? 1262, x1 = x0 + 290, y = e.y ?? 292, pos = (lv) => x0 + (x1 - x0) * Math.max(0, Math.min(1, (lv + 9) / 9)), hot = e.lv > -3.0001;
    TX(c, (e.label ?? 'latency').toUpperCase(), x0, y - 32, 17, { face: 'label', col: 'ink', align: 'left' });
    TXf(c, e, x1, y - 32, 26, { face: 'strong', col: hot ? 'hero' : 'ink', align: 'right' });
    P.line(c, x0, y, x1, y, { lw: 1.8, col: 'line' });
    [['ns', -9], ['µs', -6], ['ms', -3], ['s', 0]].forEach(([t, lv]) => { const px = pos(lv); P.line(c, px, y - 5, px, y + 5, { lw: 1.6, col: 'muted' }); if (lv !== -3) TX(c, t, px, y + 19, 14, { col: 'muted' }); });
    const lx = pos(-3); P.line(c, lx, y - 14, lx, y + 9, { lw: 2.2, col: 'hero', dash: [4, 3] }); TX(c, '1 ms', lx, y + 20, 14, { face: 'strong', col: 'hero' });
    P.line(c, x0, y, pos(e.lv), y, { lw: 7, col: hot ? 'hero' : 'ink' }); P.dot(c, pos(e.lv), y, 6.5, { fill: hot ? 'hero' : 'ink', col: false });
  },
  // a labelled bar: v of the way along (0…1)
  bar(c, e) { const hot = HOTC(e); TX(c, String(e.label).toUpperCase(), e.x, e.y - 20, e.s ?? 16, { face: 'label', align: 'left' }); if (e.val != null) TXf(c, { t: e.val, _0t: e._0val, _tf: e._tf }, e.x + e.w, e.y - 20, e.s ?? 16, { face: 'strong', align: 'right', col: hot ? 'hero' : 'ink' }); P.box(c, e.x, e.y - 6, e.w, 12, { fill: 'cream', lw: 1.6, r: 3 }); if (e.v > 0) P.box(c, e.x + 1.5, e.y - 4.5, Math.max(4, (e.w - 3) * Math.min(1, e.v)), 9, { fill: hot ? 'hero' : 'ink', col: false, r: 2 }); if (e.over) { P.line(c, e.x + e.w * e.over, e.y - 12, e.x + e.w * e.over, e.y + 12, { lw: 2.2, col: 'ink', dash: [3, 3] }); if (e.overT) TX(c, e.overT, e.x + e.w * e.over, e.y + 24, 13, { col: 'muted' }); } },
  grind(c, e) { const s = e.s ?? 56; P.box(c, e.x - s / 2, e.y - s / 2, s, s, { fill: 'cream', lw: 2.2, r: s * 0.18 }); TX(c, 'H(x)', e.x, e.y + 1, s * 0.32, { face: 'strong' }); if (e.key) TX(c, e.key, e.x, e.y + s / 2 + 13, 12, { col: 'muted' }); },
  hatch(c, e) { P.hatch(c, e.x, e.y, e.w, e.h, { gap: e.gap ?? 9 }); },
  icon(c, e) { const f = ICONS[e.name]; if (!f) return; c.save(); f(c, e.x, e.y, e.s ?? 120, { col: e.col ?? 'ink', lw: e.lw ?? 2 }); c.restore(); if (e.strike) P.line(c, e.x - (e.s ?? 120) * 0.42, e.y + (e.s ?? 120) * 0.3, e.x + (e.s ?? 120) * 0.42, e.y - (e.s ?? 120) * 0.3, { col: 'hero', lw: 3 }); },
};
const ICONS = {
  tree: (c, x, y, s, o) => { const L = [[0, -0.36], [-0.26, -0.02], [0.26, -0.02], [-0.4, 0.32], [-0.13, 0.32], [0.13, 0.32], [0.4, 0.32]]; [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6]].forEach(([a, b]) => P.line(c, x + L[a][0] * s, y + L[a][1] * s, x + L[b][0] * s, y + L[b][1] * s, o)); L.forEach(([dx, dy]) => P.dot(c, x + dx * s, y + dy * s, s * 0.075, { ...o, fill: 'cream' })); },
  ring: (c, x, y, s, o) => { for (let i = 0; i < 10; i++) { const an = i * Math.PI / 5; c.save(); c.translate(x + Math.cos(an) * s * 0.34, y + Math.sin(an) * s * 0.34); c.rotate(an + Math.PI / 2); P.box(c, -s * 0.09, -s * 0.06, s * 0.18, s * 0.12, { ...o, fill: 'cream', r: 3 }); c.restore(); } },
  web: (c, x, y, s, o) => { const L = [[-0.38, -0.2], [-0.05, -0.38], [0.36, -0.24], [0.4, 0.2], [0.02, 0.36], [-0.36, 0.22], [0, 0]]; [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [6, 0], [6, 2], [6, 4], [1, 6], [3, 6], [0, 4]].forEach(([a, b]) => P.line(c, x + L[a][0] * s, y + L[a][1] * s, x + L[b][0] * s, y + L[b][1] * s, { ...o, lw: (o.lw ?? 2) * 0.8 })); L.forEach(([dx, dy]) => P.dot(c, x + dx * s, y + dy * s, s * 0.06, { ...o, fill: 'cream' })); },
  row: (c, x, y, s, o) => { for (let i = 0; i < 5; i++) P.box(c, x - s * 0.45 + i * s * 0.18, y - s * 0.09, s * 0.17, s * 0.18, { ...o, fill: 'cream', r: 2 }); },
  stack: (c, x, y, s, o) => { for (let i = 0; i < 4; i++) P.box(c, x - s * 0.18, y - s * 0.36 + i * s * 0.19, s * 0.36, s * 0.16, { ...o, fill: 'cream', r: 2 }); },
  chain: (c, x, y, s, o) => { for (let i = 0; i < 3; i++) { P.box(c, x - s * 0.47 + i * s * 0.34, y - s * 0.09, s * 0.2, s * 0.18, { ...o, fill: 'cream', r: 2 }); if (i < 2) P.arrow(c, x - s * 0.26 + i * s * 0.34, y, x - s * 0.14 + i * s * 0.34, y, { ...o, hs: s * 0.05 }); } },
  table: (c, x, y, s, o) => { for (let i = 0; i < 12; i++) { const bx = x - s * 0.36 + (i % 4) * s * 0.18, by = y - s * 0.27 + Math.floor(i / 4) * s * 0.18; P.box(c, bx, by, s * 0.18, s * 0.18, { ...o, fill: 'cream', r: 1 }); if (i === 2 || i === 9) P.hatch(c, bx, by, s * 0.18, s * 0.18, { gap: 5 }); } },
  trie: (c, x, y, s, o) => { const top = [0, -0.36], mid = [[-0.3, 0], [0, 0], [0.3, 0]], bot = [[-0.4, 0.34], [-0.2, 0.34], [0, 0.34], [0.2, 0.34], [0.4, 0.34]]; mid.forEach(m => P.line(c, x, y + top[1] * s, x + m[0] * s, y, o)); [[0, 0], [0, 1], [1, 2], [2, 3], [2, 4]].forEach(([a, b]) => P.line(c, x + mid[a][0] * s, y, x + bot[b][0] * s, y + bot[b][1] * s, o)); [top, ...mid, ...bot].forEach(([dx, dy]) => P.dot(c, x + dx * s, y + dy * s, s * 0.06, { ...o, fill: 'cream' })); },
  pages: (c, x, y, s, o) => { P.box(c, x - s * 0.2, y - s * 0.32, s * 0.4, s * 0.15, { ...o, fill: 'cream', r: 2 }); for (let i = 0; i < 3; i++) { P.line(c, x + (i - 1) * s * 0.12, y - s * 0.17, x + (i - 1) * s * 0.3, y + s * 0.12, o); P.box(c, x + (i - 1) * s * 0.3 - s * 0.13, y + s * 0.12, s * 0.26, s * 0.15, { ...o, fill: 'cream', r: 2 }); } },
  files: (c, x, y, s, o) => { [0.3, 0.55, 0.9].forEach((w, i) => P.box(c, x - s * 0.45, y - s * 0.3 + i * s * 0.22, s * w, s * 0.15, { ...o, fill: 'cream', r: 2 })); },
  bits: (c, x, y, s, o) => { '0110100'.split('').forEach((b, i) => { P.box(c, x - s * 0.45 + i * s * 0.13, y - s * 0.09, s * 0.12, s * 0.18, { ...o, fill: b === '1' ? 'rest' : 'cream', r: 1 }); TX(c, b, x - s * 0.39 + i * s * 0.13, y + 1, s * 0.12, { face: 'strong' }); }); },
  disk: (c, x, y, s, o) => { c.save(); P.path(c, o); for (const k of [0.42, 0.3, 0.12]) { c.beginPath(); c.ellipse(x, y, s * k, s * k * 0.45, 0, 0, Math.PI * 2); c.stroke(); } c.restore(); P.line(c, x + s * 0.46, y - s * 0.22, x + s * 0.1, y - s * 0.03, { ...o, lw: (o.lw ?? 2) * 1.6 }); P.dot(c, x + s * 0.46, y - s * 0.22, s * 0.04, { ...o, fill: 'cream' }); },
};
// The restaged stage ("One app, breaking"): states of elements as in ds.js (its drawing core is put in front of this
// file), with a world that pulls back and machines that run.
//   view   {fx, fy, ox, oy, lz}: the world point (fx, fy) sits at the screen point (ox, oy): screen = (world − f) × e^lz + o. Elements with wd: 1 are in it.
//   slot   an empty place (outline, its number); tok: a name block (3D) that hops when it moves (dl: how late it starts)
//   phone  the app's screen: screen 'signup' | 'wait' | 'app', with its values (users, name, typed, ans, waiting, ins, spin)
//   flood  a hash table being filled: kn ordinary words landed, k chosen words landed (all on slot tgt, each climbing the tower)
//   field  a wall of N cells (cols a row): filled from s0 to s1 (counted on, wrapping), wave: shifts done (its fraction sweeps)
//   ring   n slots in a circle, filled from s0 to s1;  num: a counter (num, fmt int | clock | pct);  doc: a request card
//   dial2  the dial at any size, with the structures at its marks struck out as the needle passes
const CL = (v) => Math.max(0, Math.min(1, v));
let NOW = 0;   // the take's time in seconds (channel t): counters with a rate and the spinner run on it
const FMT = (v, fmt) => fmt === 'clock' ? `${Math.floor(v / 60)}:${String(Math.floor(v % 60)).padStart(2, '0')}` : fmt === 'pct' ? `${Math.round(v)} %` : Math.round(v).toLocaleString('en-US');
function mix3(A, B, f) {
  const mA = new Map(A.map(e => [e.id, e])), mB = new Map(B.map(e => [e.id, e])), out = [];
  for (const b of B) {
    const a = mA.get(b.id);
    if (!a) { out.push({ ...b, _a: (b.a ?? 1) * Math.min(1, f * 1.6), _p: f, _new: 1, _f: f }); continue; }
    const fe = b.dl ? CL((f - b.dl) / 0.4) : f;     // a late starter: its move takes 0.4 of the change
    const e = { ...b, _p: 1, _f: fe };
    for (const k of Object.keys(b)) if (typeof b[k] === 'number' && typeof a[k] === 'number') e[k] = a[k] + (b[k] - a[k]) * fe;
    for (const k of Object.keys(b)) if (typeof b[k] === 'string' && a[k] !== b[k]) { e['_0' + k] = a[k]; e._tf = fe; }
    e._a = (a.a ?? 1) + ((b.a ?? 1) - (a.a ?? 1)) * fe;
    if (b.k === 'tok' && (a.x !== b.x || a.y !== b.y)) { e._hop = Math.sin(Math.PI * fe); e._mv = fe > 0.001 && fe < 0.999 ? 1 : 0; }
    out.push(e);
  }
  for (const a of A) if (!mB.has(a.id)) out.push({ ...a, _a: (a.a ?? 1) * Math.max(0, 1 - f * 1.6), _p: 1, _old: 1, _f: f });
  return out;
}
function stateAt3(S, b) {
  const n = S.states.length, i = Math.max(0, Math.min(n - 1, Math.floor(b))), f = CL(b - i);
  if (i >= n - 1 || f <= 0) return S.states[i].map(e => ({ ...e, _a: e.a ?? 1, _p: 1, _f: 1 }));
  return mix3(S.states[i], S.states[i + 1], f);
}
const HOTK = (e) => Math.max(e.hot ?? 0, e.mvhot && e._mv ? 1 : 0);

DRAW.slot = (c, e, z = 1) => {
  const hot = HOTC(e);
  P.box(c, e.x, e.y, e.w, e.h, { col: hot ? 'hero' : 'muted', lw: (hot ? 3.2 : 2) / Math.max(z, 0.35), r: 10, dash: e.dash ? [9, 8] : undefined });
  if (e.n != null && e.w * z > 44) TX(c, e.n, e.x + e.w / 2, e.y + e.h + 26, 18, { face: 'label', col: hot ? 'hero' : 'muted' });
};
DRAW.tok = (c, e, z = 1) => {
  const hy = (e._hop ?? 0) * (e.hop ?? 34), x = e.x + 5, y = e.y + 5 - hy, w = e.w - 10, h = e.h - 10, hot = HOTK(e);
  if (hot > 0.01) { c.save(); c.globalAlpha *= Math.min(1, hot); P.box(c, x + 3, y + 1, w - 6, h - 2, { fill: 'hero', col: 'hero', lw: 2, r: 8 }); c.restore(); }
  if (e.t != null && w * z > 40) TXf(c, e, x + w / 2, y + h / 2 + 1, e.s ?? 30, { face: 'strong', col: hot > 0.5 ? 'cream' : 'ink' });
};
DRAW.num = (c, e) => {
  const col = e.col ?? (HOTC(e) ? 'hero' : 'ink'), al = e.align ?? 'left', s = e.s ?? 44;
  let v = e.num + (e.rate ?? 0) * Math.max(0, NOW - (e.t0 ?? 0));
  if (e.fmt === 'tri') v = Math.round(v) * (Math.round(v) - 1) / 2; else if (e.fmt === 'drain') v = v * (2 * e.n0 - v - 1) / 2;
  const txt = (e.pre ?? '') + FMT(Math.max(0, v), e.fmt) + (e.unit ?? '');
  if (e.plate) { const lt = e.label ? String(e.label).toUpperCase() : '', l0 = lt ? tw(lt, s * 0.42, 'label') + s * 0.45 : 0, W = l0 + tw(txt, s, 'numeral') + s * 0.9, H = s * 1.5;
    P.box(c, e.x, e.y - H / 2, W, H, { fill: 'chip', col: false, r: 10 }); if (lt) TX(c, lt, e.x + s * 0.45, e.y + 2, s * 0.42, { face: 'label', col: 'cream', align: 'left' });
    TX(c, txt, e.x + s * 0.45 + l0, e.y + 2, s, { face: 'numeral', col: HOTC(e) ? 'hero' : 'cream', align: 'left' }); return; }
  if (e.label) TX(c, String(e.label).toUpperCase(), e.x, e.y - s * 0.62 - 16, e.ls ?? 19, { face: 'label', col: 'muted', align: al === 'center' ? undefined : al });
  TX(c, txt, e.x, e.y, s, { face: e.face ?? 'numeral', col, align: al === 'center' ? undefined : al });
};
// paper laid over the frame (v of it), with one clear opening: what matters stays lit, the rest dims
DRAW.veil = (c, e) => { c.save(); c.globalAlpha *= e.v ?? 0.8; c.fillStyle = DS.color('paper'); c.beginPath(); c.rect(-40, -40, 1680, 980); if (e.w > 0 && e.h > 0) c.rect(e.x, e.y, e.w, e.h); c.fill('evenodd'); c.restore(); };
// a textbook picture that can be pressed flat (sy) and stretched (sx)
DRAW.pic = (c, e) => { const f = ICONS[e.name]; if (!f) return; c.save(); c.translate(e.x, e.y); c.scale(e.sx ?? 1, e.sy ?? 1); f(c, 0, 0, e.s ?? 220, { col: e.col ?? 'ink', lw: e.lw ?? 2.8 }); c.restore(); };
DRAW.gauge = (c, e) => {
  const hot = HOTC(e), h = e.h ?? 30;
  TX(c, String(e.label).toUpperCase(), e.x, e.y - 26, 19, { face: 'label', col: 'muted', align: 'left' });
  TXf(c, { t: e.val, _0t: e._0val, _tf: e._tf }, e.x + e.w, e.y - 30, 34, { face: 'numeral', align: 'right', col: hot ? 'hero' : 'ink' });
  P.box(c, e.x, e.y, e.w, h, { fill: 'cream', lw: 2.2, r: 7 });
  if (e.v > 0) P.box(c, e.x + 3, e.y + 3, Math.max(6, (e.w - 6) * Math.min(1, e.v)), h - 6, { fill: hot ? 'hero' : 'ink', col: false, r: 5 });
};
DRAW.lat = (c, e) => {
  const x0 = e.x, x1 = e.x + e.w, y = e.y, pos = (lv) => x0 + (x1 - x0) * CL((lv + 9) / 9);
  TX(c, 'LATENCY', x0, y - 46, 20, { col: 'muted', align: 'left' }); TXf(c, e, x1, y - 50, 42, { face: 'numeral', col: 'ink', align: 'right' });
  P.line(c, x0, y, x1, y, { lw: 2.4, col: 'line' });
  [['1 ns', -9], ['1 µs', -6], ['1 ms', -3], ['1 s', 0]].forEach(([t, lv]) => { const px = pos(lv), h = lv === -3; P.line(c, px, y - 9, px, y + 9, { lw: 2.2, col: h ? 'hero' : 'muted' }); TX(c, t, px, y + 32, 19, { col: h ? 'hero' : 'muted', face: h ? 'strong' : 'label' }); });
  P.line(c, x0, y, pos(e.lv), y, { lw: 10, col: 'ink' }); P.dot(c, pos(e.lv), y, 10, { fill: 'ink', col: false });
};
DRAW.doc = (c, e) => {
  P.box(c, e.x, e.y, e.w, e.h, { fill: e.grey ? 'paper' : 'cream', col: e.grey ? 'muted' : 'line', lw: 2.2, r: 8 });
  TX(c, e.head ?? 'POST /login', e.x + 20, e.y + 34, 24, { face: 'strong', align: 'left' });
  P.line(c, e.x + 14, e.y + 60, e.x + e.w - 14, e.y + 60, { col: 'muted', lw: 1.6 });
  if (e.roll) { const n0 = (e.r0 ?? 0) + (e.rate ?? 0) * Math.max(0, NOW - (e.t0 ?? 0)), i0 = Math.floor(n0), fr = n0 - i0, top = e.y + 68, lh = 38, rows = Math.floor((e.h - 68 - 48) / lh);
    c.save(); c.beginPath(); c.rect(e.x, top, e.w, rows * lh); c.clip();
    for (let i = 0; i <= rows; i++) { const k = i0 + i, yy = top + 22 + (i - fr) * lh; TX(c, AW(k % 8) + AW((k >> 3) % 8).slice(0, 2) + '=1', e.x + 20, yy, 24, { face: 'label', align: 'left', col: e.odd ? 'hero' : 'ink' }); TX(c, FMT(k + 1), e.x + e.w - 18, yy, 17, { face: 'label', align: 'right', col: 'muted' }); }
    c.restore(); }
  else (e.lines ?? []).forEach((t, i) => TX(c, t, e.x + 20, e.y + 94 + i * 38, 24, { face: 'label', align: 'left', col: e.odd ? 'hero' : 'ink' }));
  if (e.foot) TX(c, e.foot, e.x + 20, e.y + e.h - 26, 21 + 5 * (e.fhot ?? 0), { face: 'strong', align: 'left', col: (e.fhot ?? 0) > 0.5 ? 'hero' : 'muted' });
};
const NM = ['ora', 'pia', 'raj', 'sam', 'tia', 'uma', 'val', 'wes', 'yan', 'zed', 'abe', 'bea', 'cal', 'dee', 'eve', 'fay', 'gus', 'hal', 'ivy', 'jon', 'kit', 'lou', 'meg', 'ned', 'oto', 'pam'];
DRAW.stream = (c, e) => { const n = e.n ?? 26, sp = e.sp ?? 0.5;
  for (let i = 0; i < n; i++) { const p = ((NOW * sp + i * 0.618) % 1 + 1) % 1, q = p * p * (3 - 2 * p), y0 = e.y0 + (((i * 0.37) % 1) - 0.5) * (e.spread ?? 600), x = e.x0 + (e.x1 - e.x0) * q, y = y0 + (e.y1 - y0) * q, sc = 1 - 0.5 * q, al = Math.min(1, p * 6) * Math.min(1, (1 - p) * 6) * CL(e.v ?? 1);
    if (al < 0.02) continue; c.save(); c.globalAlpha *= al; c.translate(x, y); c.scale(sc, sc); P.box(c, -46, -25, 92, 50, { fill: 'cream', col: 'line', lw: 2.2, r: 8 }); TX(c, NM[i % NM.length], 0, 1, 26, { face: 'strong' }); c.restore(); } };
// ── the phone ──
const SCREENS = {
  signup(c, e, x, y, w, h) {
    TX(c, 'CREATE ACCOUNT', x + w / 2, y + 26, 15, { col: 'muted' });
    { const us = FMT(e.users ?? 10); TX(c, us, x + w / 2, y + 96, Math.min(58, 400 / us.length), { face: 'numeral' }); } TX(c, 'users', x + w / 2, y + 140, 17, { col: 'muted' });
    const fy = y + 196; TX(c, 'USERNAME', x + 16, fy - 16, 13, { col: 'muted', align: 'left' });
    P.box(c, x + 12, fy, w - 24, 56, { fill: 'paper', col: 'line', lw: 2, r: 9 });
    const t = String(e.name ?? '').slice(0, Math.round(e.typed ?? 0)), tw0 = t ? tw(t, 26, 'strong') : 0;
    if (t) TX(c, t, x + 26, fy + 29, 26, { face: 'strong', align: 'left' });
    P.line(c, x + 30 + tw0, fy + 14, x + 30 + tw0, fy + 42, { col: 'hero', lw: 2.4 });
    if (e.ans) { c.save(); c.globalAlpha *= e._0ans !== undefined ? e._tf : 1; const hot = e.ans === 'taken', bw = tw(e.ans, 24, 'strong') + 30; P.box(c, x + w / 2 - bw / 2, fy + 76, bw, 42, { fill: hot ? 'hero' : 'cream', col: hot ? 'hero' : 'line', lw: 2, r: 8 }); TX(c, e.ans, x + w / 2, fy + 98, 24, { face: 'strong', col: hot ? 'cream' : 'ink' }); c.restore(); }
  },
  wait(c, e, x, y, w, h) {
    TX(c, 'WAITING ROOM', x + w / 2, y + 26, 15, { col: 'muted' });
    const stuck = (e.stuck ?? 0) > 0.5;
    TX(c, FMT(e.waiting ?? 0), x + w / 2, y + 100, 60, { face: 'numeral', col: stuck ? 'hero' : 'ink' }); TX(c, 'waiting', x + w / 2, y + 146, 17, { col: 'muted' });
    // the spinner: an arc that turns
    const cx = x + w / 2, cy = y + 214, an = ((e.spin ?? 0) + NOW * (e.spinr ?? 0)) * Math.PI * 2;
    c.save(); P.path(c, { col: 'muted', lw: 5 }); c.globalAlpha *= 0.35; c.beginPath(); c.arc(cx, cy, 24, 0, Math.PI * 2); c.stroke(); c.restore();
    c.save(); P.path(c, { col: stuck ? 'hero' : 'ink', lw: 5 }); c.beginPath(); c.arc(cx, cy, 24, an, an + Math.PI * 0.6); c.stroke(); c.restore();
    P.line(c, x + 16, y + 268, x + w - 16, y + 268, { col: 'muted', lw: 1.6 });
    TX(c, 'IN', x + 22, y + 306, 15, { col: 'muted', align: 'left' }); TX(c, FMT(e.ins ?? 0), x + w - 22, y + 306, 34, { face: 'numeral', align: 'right' });
    if (e.last) { c.save(); c.globalAlpha *= e._0last !== undefined ? e._tf : 1; TX(c, e.last, x + 22, y + 352, 22, { face: 'strong', align: 'left' }); P.line(c, x + w - 46, y + 352, x + w - 38, y + 360, { col: 'hero', lw: 3 }); P.line(c, x + w - 38, y + 360, x + w - 22, y + 342, { col: 'hero', lw: 3 }); c.restore(); }
  },
  app(c, e, x, y, w, h) {
    TX(c, 'HOME', x + w / 2, y + 26, 15, { col: 'muted' });
    TX(c, FMT(e.users ?? 10000), x + w / 2, y + 86, 46, { face: 'numeral' }); TX(c, 'users', x + w / 2, y + 122, 17, { col: 'muted' });
    for (let i = 0; i < 4; i++) { const ry = y + 160 + i * 62, hot = i === 0 && (e.flash ?? 0) > 0.5; P.box(c, x + 12, ry, w - 24, 50, { fill: hot ? 'hero' : 'paper', col: hot ? 'hero' : 'muted', lw: 1.8, r: 9 }); P.dot(c, x + 38, ry + 25, 13, { fill: 'cream', col: hot ? 'cream' : 'line', lw: 1.8 }); P.line(c, x + 62, ry + 18, x + w - 60 - i * 12, ry + 18, { col: hot ? 'cream' : 'line', lw: 3 }); P.line(c, x + 62, ry + 33, x + w - 96 + i * 8, ry + 33, { col: hot ? 'cream' : 'muted', lw: 2.4 }); }
  },
};
DRAW.phone = (c, e) => {
  const { x, y, w, h } = e, q = e.sc ?? 1; c.translate(x + w / 2, y + h / 2); c.scale(q, q); c.translate(-(x + w / 2), -(y + h / 2));
  const sx = x + 14, sy = y + 20, sw = w - 28, sh = h - 40;
  P.box(c, sx, sy, sw, sh, { fill: 'cream', col: 'line', lw: 2.2, r: 16 });
  P.box(c, x + w / 2 - 30, sy + 9, 60, 9, { fill: 'line', col: false, r: 4.5 });
  const scr = (name, al) => { if (al <= 0.01 || !SCREENS[name]) return; c.save(); c.globalAlpha *= al; SCREENS[name](c, e, sx, sy + 26, sw, sh - 26); c.restore(); };
  if (e._0screen != null) { scr(e._0screen, 1 - e._tf); scr(e.screen, e._tf); } else scr(e.screen, 1);
};
// ── the flood: words filed in a hash table ──
const NS = [3, 10, 5, 1], NW = ['name', 'email', 'city', 'age'];
const AW = (i) => { let s = ''; for (let b = 2; b >= 0; b--) s += (i >> b) & 1 ? 'BB' : 'Aa'; return s; };
function floodUnits(e) {
  const bw = e.bw ?? 100, bh = e.bh ?? 40, st = bh + 4, out = [], kn = e.kn ?? 0, k = e.ka ?? 0, K = e.K ?? 40;
  const rest = (slot, lvl) => [e.x0 + slot * e.pw + (e.pw - bw) / 2, e.y + (e.sh - bh) / 2 - lvl * st];
  const path = (fr, slot, lvl, sx = e.cx, sy = e.cy) => {
    const [tx, ty] = rest(slot, lvl), [bx, by] = rest(slot, 0), hx = e.hx - bw / 2, hy = e.hy - bh / 2;
    if (fr < 0.3) { const f = EZ(fr / 0.3); return [sx + (hx - sx) * f, sy + (hy - sy) * f - Math.sin(Math.PI * f) * 46, 0]; }
    if (fr < 0.42) return [hx, hy, 1];
    if (lvl === 0) { const f = EZ((fr - 0.42) / 0.58); return [hx + (tx - hx) * f, hy + (ty - hy) * f - Math.sin(Math.PI * f) * 60, 1]; }
    const side = bx + bw + 10;
    if (fr < 0.56) { const f = EZ((fr - 0.42) / 0.14); return [hx + (side - hx) * f, hy + (by - hy) * f - Math.sin(Math.PI * f) * 60, 1]; }
    if (fr < 0.92) { const f = (fr - 0.56) / 0.36; return [side, by + (ty - by) * f, 2, f * lvl]; }
    const f = EZ((fr - 0.92) / 0.08); return [side + (tx - side) * f, ty, 1];
  };
  let cmp = -1, give = null;
  for (let j = 0; j < Math.min(4, Math.floor(kn)); j++) { const [x, y] = rest(NS[j], 0); out.push({ x, y, t: NW[j], hot: 0 }); }
  if (kn < 4 && kn - Math.floor(kn) > 0.001) { const j = Math.floor(kn), [x, y, ph] = path(kn - j, NS[j], 0, e.ncx ?? e.cx, e.ncy ?? e.cy); out.push({ x, y, t: NW[j], hot: 1 }); if (ph) give = NS[j]; }
  const n = Math.min(K, Math.floor(k));
  if (k < K && k - Math.floor(k) > 0.001) { const [x, y, ph, at] = path(k - n, e.tgt, n); if (ph === 2) cmp = Math.min(n - 1, Math.floor(at)); if (ph) give = e.tgt; out.push({ x, y, t: AW(n % 8), hot: 1 }); }
  for (let i = 0; i < n; i++) { const [x, y] = rest(e.tgt, i); out.push({ x, y, t: AW(i % 8), hot: i === cmp ? 1 : 0 }); }
  return { units: out, give, bw, bh };
}
DRAW.flood = (c, e, z = 1) => {
  const F = floodUnits(e), s = e.hs ?? 104;
  P.box(c, e.hx - s / 2, e.hy - s / 2, s, s, { fill: 'cream', lw: 2.4, r: s * 0.16, col: F.give != null ? 'hero' : 'line' }); TX(c, 'H(x)', e.hx, e.hy + 1, s * 0.3, { face: 'strong' });
  if (F.give != null) TX(c, '→ ' + F.give, e.hx + s / 2 + 74, e.hy + 1, 46, { face: 'strong', col: 'hero' });
  if (e.rule) { const st = F.bh + 4, n = Math.floor(e.ka ?? 0), bx = e.x0 + e.tgt * e.pw - 26, step = e.rstep ?? 20;
    for (let l = step / 2; l <= n; l += step) { const yy = e.y + e.sh / 2 - l * st; P.line(c, bx - 22, yy, bx, yy, { col: 'muted', lw: 2 }); }
    for (let l = step; l <= n; l += step) { const yy = e.y + e.sh / 2 - l * st; P.line(c, bx - 46, yy, bx, yy, { col: 'muted', lw: 2.4 }); TX(c, FMT(l / (e.K ?? 40) * (e.total ?? 65536)), bx - 60, yy + 1, 30, { face: 'numeral', col: 'muted', align: 'right' }); } }
  for (const u of F.units) {
    if (u.hot) P.box(c, u.x + 3, u.y + 1, F.bw - 6, F.bh - 2, { fill: 'hero', col: 'hero', lw: 2, r: 6 });
    if (F.bh * z > 17) TX(c, u.t, u.x + F.bw / 2, u.y + F.bh / 2 + 1, e.ts ?? 20, { face: 'strong', col: u.hot ? 'cream' : 'ink' });
  }
};
// ── the wall: N cells, one line wrapped like text ──
DRAW.field = (c, e, z = 1) => {
  const { x, y, cols, N, pw, ph } = e, g = pw * 0.1, gy = ph * 0.1, len = Math.max(0, Math.min(N, e.s1 - e.s0)), s0 = ((Math.floor(e.s0) % N) + N) % N;
  const fr = e.wave - Math.floor(e.wave), band = e.band ?? 0.07, lw = 1.1 / z, sweeping = (e.wave ?? 0) > 0.0005 && fr > 0.0005;
  if (z * pw < 2.6) { const rows = Math.ceil(N / cols), W = cols * pw;
    c.save(); c.globalAlpha *= 0.22; c.fillStyle = DS.color('muted'); c.fillRect(x, y, W, rows * ph); c.restore();
    for (let r = 0; r < rows; r++) { const a = Math.max(r * cols, s0), b = Math.min((r + 1) * cols, s0 + len); if (b <= a) continue; const u = (a - s0) / Math.max(1, len), h = sweeping && u <= fr && u > fr - band * 2.4;
      c.save(); c.globalAlpha *= h ? 1 : 0.8; c.fillStyle = DS.color(h ? 'hero' : 'muted'); c.fillRect(x + (a - r * cols) * pw, y + r * ph, (b - a) * pw, ph * 0.86); c.restore(); }
    return; }
  const R = (i) => c.rect(x + (i % cols) * pw + g, y + Math.floor(i / cols) * ph + gy, pw - 2 * g, ph - 2 * gy);
  c.save(); c.strokeStyle = DS.color('muted'); c.globalAlpha *= z * pw >= 9 ? 0.28 : 0.4; c.lineWidth = lw; c.beginPath();
  for (let i = 0; i < N; i++) if ((i - s0 + N) % N >= len) R(i);
  c.stroke(); c.restore();
  const big = z * pw >= 9, hot = [[], [], []];
  c.save(); if (big) { c.fillStyle = DS.color('cream'); c.strokeStyle = DS.color('muted'); c.lineWidth = 0.9 / z; } else { c.globalAlpha *= 0.8; c.fillStyle = DS.color('muted'); } c.beginPath();
  for (let i = 0; i < N; i++) { const rel = (i - s0 + N) % N; if (rel >= len) continue; const u = rel / Math.max(1, len); if (sweeping && u <= fr && u > fr - band) hot[Math.min(2, Math.floor((fr - u) / band * 3))].push(i); R(i); }
  c.fill(); if (big) c.stroke(); c.restore();
  if (z * pw >= 30) { c.save(); c.globalAlpha *= 0.5; c.fillStyle = DS.color('line'); c.beginPath(); for (let i = 0; i < N; i++) { if ((i - s0 + N) % N >= len) continue; c.rect(x + (i % cols) * pw + pw * 0.26, y + Math.floor(i / cols) * ph + ph * 0.41, pw * 0.48, ph * 0.18); } c.fill(); c.restore(); }
  hot.forEach((h, k) => { if (!h.length) return; c.save(); c.globalAlpha *= [1, 0.62, 0.3][k]; c.fillStyle = DS.color('hero'); c.beginPath(); for (const i of h) R(i); c.fill(); c.restore(); });
  if ((e.h0 ?? 0) > 0.01 && len > 0) { c.save(); c.globalAlpha *= CL(e.h0); c.fillStyle = DS.color('hero'); c.beginPath(); R(s0); c.fill(); c.restore(); }   // the first one waiting, marked
  // the wrap: one leap from the last cell over the wall to cell 0
  if ((e.leap ?? 0) > 0.001) {
    const rows = Math.ceil(N / cols), W = cols * pw, H = rows * ph, a = [x + W - pw * 0.5, y + H - ph * 0.5], b = [x + pw * 0.5, y + ph * 0.5], m = [x + W * 1.07, y - H * 0.16], q = CL(e.leap), n = 40;
    const at = (t) => [(1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * m[0] + t * t * b[0], (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * m[1] + t * t * b[1]];
    c.save(); P.path(c, { col: 'hero', lw: 8 / z }); c.beginPath(); c.moveTo(a[0], a[1]); for (let k = 1; k <= n * q; k++) { const p = at(k / n); c.lineTo(p[0], p[1]); } c.stroke(); c.restore();
    if (q > 0.95) { const p = at(0.96); P.head(c, b[0], b[1], Math.atan2(b[1] - p[1], b[0] - p[0]), { col: 'hero', lw: 8 / z, hs: 26 / z }); }
  }
  // the two signs: a flag planted on its cell (front on the first one waiting, back on the next free one)
  const mark = (al, idx, t, up) => { if (al <= 0.01) return; const i = ((Math.floor(idx) % N) + N) % N, cx = x + (i % cols + 0.5) * pw, cy = y + (Math.floor(i / cols) + 0.5) * ph, rows = Math.ceil(N / cols);
    const w0 = tw(t, 34, 'strong') + 32, right = (i % cols) < cols * 0.8, above = up ? cy > y + rows * ph * 0.12 : cy > y + rows * ph * 0.88, dx = right ? 1 : -1, dy = above ? -1 : 1;
    c.save(); c.globalAlpha *= CL(al);
    P.line(c, cx, cy, cx + dx * 26 / z, cy + dy * 44 / z, { col: 'hero', lw: 5 / z });
    P.box(c, cx - pw * 1.3, cy - ph * 1.3, pw * 2.6, ph * 2.6, { fill: 'hero', col: 'cream', lw: 2.4 / z, r: 4 / z });
    c.save(); c.translate(cx + dx * 26 / z, cy + dy * 44 / z); c.scale(1 / z, 1 / z); P.box(c, right ? -10 : -w0 + 10, above ? -56 : 0, w0, 56, { fill: 'cream', col: 'hero', lw: 3.4, r: 9 }); TX(c, t, (right ? -10 : -w0 + 10) + w0 / 2, (above ? -56 : 0) + 29, 34, { face: 'strong', col: 'hero' }); c.restore();
    c.restore(); };
  mark(e.mb ?? 0, e.mbi ?? e.s1, 'back', false); mark(e.mf ?? 0, e.s0, 'front', true);
};
DRAW.ring = (c, e) => {
  const n = e.n ?? 40, R = e.R ?? 250, len = Math.max(0, e.s1 - e.s0), sw = (2 * Math.PI * R / n) * 0.8, sh = e.sh ?? 58;
  const an = (v) => -Math.PI / 2 + v * 2 * Math.PI / n;
  for (let i = 0; i < n; i++) { const rel = ((i - Math.floor(e.s0)) % n + n) % n, on = rel < Math.round(len); c.save(); c.translate(e.x + Math.cos(an(i)) * R, e.y + Math.sin(an(i)) * R); c.rotate(an(i) + Math.PI / 2); P.box(c, -sw / 2, -sh / 2, sw, sh, { fill: on ? 'cream' : undefined, col: on ? 'line' : 'muted', lw: on ? 2.4 : 1.6, r: 6, a: on ? 1 : 0.7 }); c.restore(); }
  const mark = (v, t) => { const a = an(v), r1 = R + sh / 2 + 10, r2 = R + sh / 2 + 52; P.arrow(c, e.x + Math.cos(a) * r2, e.y + Math.sin(a) * r2, e.x + Math.cos(a) * r1, e.y + Math.sin(a) * r1, { col: 'hero', lw: 3.4, hs: 12 }); TX(c, t, e.x + Math.cos(a) * (r2 + 46), e.y + Math.sin(a) * (r2 + 22), 24, { face: 'strong', col: 'hero' }); };
  mark(Math.floor(e.s0), 'front'); if (Math.round(len) > 0) mark(Math.floor(e.s0) + Math.round(len), 'back');
};
// the dial at any size; e.icons: the structures at its marks, struck out as the needle passes
DRAW.dial2 = (c, e) => {
  const cx = e.x ?? 1416, cy = e.y ?? 132, R = e.R ?? 72, q = R / 72, L = ['10', '10K', '1M', '100M', '1B', '10B'], IC = ['row', 'ring', 'table', 'tree', 'web', 'pages'];
  c.save(); P.path(c, { lw: 2.4 * Math.sqrt(q) }); c.beginPath(); c.arc(cx, cy, R, Math.PI * 1.02, Math.PI * 1.98); c.stroke(); c.restore();
  const pos = (i) => Math.PI * 1.04 + i * (Math.PI * 0.92) / 5;
  L.forEach((t, i) => { const a = pos(i), on = Math.abs(i - e.i) < 0.5; if (e.tk === i && (e.tka ?? 0) > 0.01) { c.save(); c.globalAlpha *= CL(e.tka); ICONS[IC[i]](c, cx + Math.cos(a) * (R + 205), cy + Math.sin(a) * (R + 150) + 20, 170, { col: 'hero', lw: 3 }); P.line(c, cx + Math.cos(a) * (R - 16 * q), cy + Math.sin(a) * (R - 16 * q), cx + Math.cos(a) * (R + 4 * q), cy + Math.sin(a) * (R + 4 * q), { lw: 5 * Math.sqrt(q), col: 'hero' }); c.restore(); } P.line(c, cx + Math.cos(a) * (R - 8 * q), cy + Math.sin(a) * (R - 8 * q), cx + Math.cos(a) * R, cy + Math.sin(a) * R, { lw: 2 * Math.sqrt(q), col: 'line' }); TX(c, t, cx + Math.cos(a) * (R + 22 * Math.sqrt(q) + 6 * q), cy + Math.sin(a) * (R + 15 * Math.sqrt(q) + 4 * q), 14 * Math.sqrt(q) * (q > 1.5 ? 1.25 : 1), { face: on ? 'strong' : 'label', col: on ? 'ink' : 'muted' });
    if ((e.icons ?? 0) > 0.01) { const TH = i === 5 ? 4.7 : i + 0.25, al = CL((e.i - i + 0.7) * 2.2) * CL(e.icons); if (al > 0.01 && !(e.tk === i && (e.tka ?? 0) > 0.5)) { const ix = cx + Math.cos(a) * (R + 205), iy = cy + Math.sin(a) * (R + 150) + 20; c.save(); c.globalAlpha *= al; ICONS[IC[i]](c, ix, iy, 170, { col: 'ink', lw: 2.6 }); if (e.i >= TH) P.line(c, ix - 80, iy + 54, ix - 80 + 160 * CL((e.i - TH) * 3), iy + 54 - 108 * CL((e.i - TH) * 3), { col: 'hero', lw: 6 }); c.restore(); } } });
  const a = pos(e.i); P.line(c, cx, cy, cx + Math.cos(a) * (R - 14 * q), cy + Math.sin(a) * (R - 14 * q), { lw: 4 * Math.sqrt(q), col: 'hero' }); P.dot(c, cx, cy, 6 * Math.sqrt(q), { fill: 'ink', col: false });
  const ix = Math.round(CL(e.i / 5) * 5), big = ['10', '10,000', '1,000,000', '100,000,000', '1,000,000,000', '10,000,000,000'];
  TX(c, e.t ?? big[ix], cx, cy + 38 * q, (q > 1.5 ? 30 : 34) * q, { face: q > 1.5 ? 'numeral' : 'strong', col: 'ink' });
  if (e.place) { const pe = { t: e.place, _0t: e._0place, _tf: e._tf }; TXf(c, pe, cx, cy + 38 * q + 34 * Math.sqrt(q) + 4 * q, 17 * Math.sqrt(q), { face: 'label', col: 'muted' }); }
};

// The machines of scenes 4–14 ("One app, breaking"): one kind a scene, drawn whole. Put into the `live` part after its
// own kinds (stage.mjs). For now each draws its scene's still: the machine at the moment of the flip.
//   hashwall  a million names as a hundred tiles; the scrambler and its one jump
//   ntree     a balanced tree of names (tags, then dots) with one path lit; under it the same hops on the line of memory
//   heap      a pyramid of clocks over the one flat row it really is
//   ltrie     a rail map of letters, left to right; the typed line lit; a board of five at the last stop
//   web       people as dots with their follows; under it the two flat rows it is stored as
//   shelf     answer cards threaded by a chain in order of use; one cut out and sent to the front, the last one falling
//   btree     four levels of pages, the top two in memory, the rest on the disk's shelves
//   lsm       a sorted block in memory, a log, and files in levels, two of them zipping into one
//   bloom     one strip of bits asked seven times, and eleven more that already said no
//   hll       twenty coins, a number's leading zeros, a grid of small counters
//   links     thin lines from the pictures down to the line of cells (the last scene)
const RN = (i) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const TAG = (c, t, cx, cy, s, o = {}) => { const w = o.w ?? tw(t, s, 'strong') + s * 0.9, h = o.h ?? s * 1.6; P.box(c, cx - w / 2, cy - h / 2, w, h, { fill: o.hot ? 'hero' : (o.fill ?? 'cream'), col: o.hot ? 'hero' : (o.col ?? 'line'), lw: o.lw ?? 2, r: o.r ?? 7, a: o.a ?? 1 }); TX(c, t, cx, cy + 1, s, { face: 'strong', col: o.hot ? 'cream' : (o.tc ?? 'ink') }); return w; };
const PLATE = (c, label, val, x, y, s = 40, hot = true) => { const lt = String(label).toUpperCase(), l0 = tw(lt, s * 0.42, 'label') + s * 0.45, W = l0 + tw(val, s, 'numeral') + s * 0.9, H = s * 1.5; P.box(c, x, y - H / 2, W, H, { fill: 'chip', col: false, r: 10 }); TX(c, lt, x + s * 0.45, y + 2, s * 0.42, { face: 'label', col: 'cream', align: 'left' }); TX(c, val, x + s * 0.45 + l0, y + 2, s, { face: 'numeral', col: hot ? 'hero' : 'cream', align: 'left' }); return W; };
const HBOX = (c, cx, cy, s, o = {}) => { P.box(c, cx - s / 2, cy - s / 2, s, s, { fill: 'cream', col: o.hot ? 'hero' : 'line', lw: 2.8, r: s * 0.18 }); TX(c, o.t ?? 'H(x)', cx, cy + 1, s * 0.3, { face: 'strong', col: o.hot ? 'hero' : 'ink' }); };
const CLOCK = (c, cx, cy, r, secs, hot) => { P.dot(c, cx, cy, r, { fill: hot ? 'hero' : 'cream', col: hot ? 'hero' : 'line', lw: Math.max(1.2, r * 0.09) }); const an = -Math.PI / 2 + (secs % 600) / 600 * Math.PI * 2, k = hot ? 'cream' : 'ink'; P.line(c, cx, cy, cx + Math.cos(an) * r * 0.68, cy + Math.sin(an) * r * 0.68, { col: k, lw: Math.max(1.4, r * 0.11) }); P.line(c, cx, cy - r * 0.92, cx, cy - r * 0.72, { col: k, lw: Math.max(1, r * 0.07) }); };
const MMSS = (v) => `${Math.floor(v / 60)}:${String(Math.floor(v % 60)).padStart(2, '0')}`;
const BRK = (c, x0, x1, y, t, o = {}) => { const up = o.up ?? true, d = up ? 12 : -12, col = o.col ?? 'hero'; P.line(c, x0, y + d, x0, y, { col, lw: 2.6 }); P.line(c, x0, y, x1, y, { col, lw: 2.6 }); P.line(c, x1, y, x1, y + d, { col, lw: 2.6 }); if (t) TX(c, t, (x0 + x1) / 2, y + (up ? -22 : 24), o.s ?? 26, { face: 'strong', col }); };

DRAW.hashwall = (c, e) => {
  const { x, y, w, h } = e, n = 10, tw0 = w / n, th = h / n, g = 6;
  for (let r = 0; r < n; r++) for (let q = 0; q < n; q++) { const tx = x + q * tw0 + g / 2, ty = y + r * th + g / 2, ww = tw0 - g, hh = th - g;
    c.save(); c.globalAlpha *= 0.42; c.fillStyle = DS.color('muted'); c.fillRect(tx, ty, ww, hh); c.restore();
    c.save(); c.globalAlpha *= 0.6; c.strokeStyle = DS.color('paper'); c.lineWidth = 1; c.beginPath(); for (let k = 1; k < 14; k++) { c.moveTo(tx + k * ww / 14, ty); c.lineTo(tx + k * ww / 14, ty + hh); } for (let k = 1; k < 10; k++) { c.moveTo(tx, ty + k * hh / 10); c.lineTo(tx + ww, ty + k * hh / 10); } c.stroke(); c.restore(); }
  TX(c, '1,000,000 NAMES', x + w, y - 22, 19, { col: 'muted', align: 'right' });
  const hx = e.hx, hy = e.hy, tx = x + (e.tq + 0.62) * tw0, ty = y + (e.tr + 0.4) * th;
  TAG(c, e.name, hx, hy - 150, 34); P.arrow(c, hx, hy - 118, hx, hy - 78, { col: 'line', lw: 3, hs: 12 });
  HBOX(c, hx, hy, 136, { hot: 1 }); P.arrow(c, hx, hy + 76, hx, hy + 116, { col: 'hero', lw: 3, hs: 12 });
  TX(c, e.slot, hx, hy + 152, 46, { face: 'numeral', col: 'hero' }); TX(c, 'SLOT', hx, hy + 192, 17, { col: 'muted' });
  P.arc(c, hx + 92, hy + 150, tx, ty, 150, { col: 'hero', lw: 5, hs: 20 });
  P.box(c, tx - 13, ty - 4, 26, 22, { fill: 'hero', col: 'cream', lw: 2, r: 3 }); TAG(c, e.name, tx + 62, ty - 34, 26, { col: 'hero', tc: 'hero', lw: 3 });
  PLATE(c, 'looks', '1', e.px, e.py, 44);
};

const NAMES31 = 'abe ada ben cal dee eli fay gus hal ida ivy jon kai kim lea liv max mia ned noa ora pia raj sam tia uma val wes yan zed zoe'.split(' ');
DRAW.ntree = (c, e) => {
  const { x, y, w } = e, dy = e.dy ?? 68, LV = 8, leaf = e.leaf ?? 53;
  const pos = (L, i) => [x + (i + 0.5) * w / (1 << L), y + L * dy - (L > 4 ? (L - 4) * 16 : 0)], on = (L, i) => (leaf >> (LV - 1 - L)) === i;
  for (let L = 0; L < LV - 1; L++) for (let i = 0; i < (1 << L); i++) { const a = pos(L, i); for (const k of [2 * i, 2 * i + 1]) { const b = pos(L + 1, k), hot = on(L, i) && on(L + 1, k); P.line(c, a[0], a[1], b[0], b[1], { col: hot ? 'hero' : L < 4 ? 'line' : 'muted', lw: hot ? 4.5 : L < 4 ? 1.8 : 1, a: hot ? 1 : L < 4 ? 0.85 : 0.6 }); } }
  for (let L = 0; L < LV; L++) for (let i = 0; i < (1 << L); i++) { const p = pos(L, i), hot = on(L, i);
    if (L <= 4) TAG(c, NAMES31[(2 * i + 1) * (1 << (4 - L)) - 1], p[0], p[1], [30, 27, 24, 21, 18][L], { hot, w: L === 4 ? 62 : undefined });
    else P.dot(c, p[0], p[1], [7.5, 4.6, 2.7][L - 5], { fill: hot ? 'hero' : 'cream', col: hot ? 'hero' : 'line', lw: 1.3 }); }
  if (e.find) { const p = pos(LV - 1, leaf); TAG(c, e.find, p[0], p[1] + 30, 21, { hot: 1 }); }
  // the same hops, where they land on the one line of memory
  const my = e.my, n = 59, cw = w / n, hit = [3, 41, 17, 55, 9, 30, 50, 23];
  for (let i = 0; i < n; i++) { const h = hit.includes(i); P.box(c, x + i * cw + 2, my, cw - 4, 42, { fill: h ? 'hero' : 'cream', col: h ? 'hero' : 'muted', lw: 1.6, r: 4 }); }
  for (let k = 0; k + 1 < hit.length; k++) { const a = x + (hit[k] + 0.5) * cw, b = x + (hit[k + 1] + 0.5) * cw; P.arc(c, a, my - 5, b, my - 5, 16 + Math.abs(b - a) * 0.055, { col: 'hero', lw: 2.6, hs: 11 }); }
  BRK(c, x + 2 * cw, x + 6 * cw, my + 58, '64 B', { up: false, col: 'ink', s: 24 });
  TX(c, 'MEMORY', x + w, my + 66, 17, { col: 'muted', align: 'right' });
  PLATE(c, 'hops', 'under 30', e.px, e.py, 40);
};

DRAW.heap = (c, e) => {
  const { x, y, w } = e, dy = e.dy ?? 118, N = 15, T = [12]; for (let i = 1; i < N; i++) T[i] = T[(i - 1) >> 1] + 14 + Math.floor(RN(i) * 190);
  const pos = (i) => { const L = Math.floor(Math.log2(i + 1)), k = i + 1 - (1 << L); return [x + (k + 0.5) * w / (1 << L), y + L * dy, L]; };
  for (let i = 1; i < N; i++) { const a = pos((i - 1) >> 1), b = pos(i); P.line(c, a[0], a[1], b[0], b[1], { col: 'muted', lw: 1.6, a: 0.8, dash: [5, 7] }); }
  for (let i = 0; i < N; i++) { const [px, py, L] = pos(i), r = [56, 47, 39, 31][L]; CLOCK(c, px, py, r, T[i], i === 0); TX(c, MMSS(T[i]), px + r + 12, py - r * 0.45, [32, 27, 23, 20][L], { face: 'numeral', col: i === 0 ? 'hero' : 'ink', align: 'left' }); }
  // the row it really is: the same clocks, slot by slot
  const ry = e.ry, cw = w / N, ch = 92, cx = (i) => x + (i + 0.5) * cw;
  for (let i = 0; i < N; i++) { const hot = i === 0; P.box(c, x + i * cw + 3, ry, cw - 6, ch, { fill: hot ? 'hero' : 'cream', col: hot ? 'hero' : 'line', lw: 2, r: 7 }); CLOCK(c, cx(i), ry + 31, 18, T[i], hot); TX(c, MMSS(T[i]), cx(i), ry + 70, 21, { face: 'numeral', col: hot ? 'cream' : 'ink' }); TX(c, i, cx(i), ry + ch + 22, 19, { face: 'numeral', col: i < 5 ? 'ink' : 'muted' }); }
  P.arc(c, cx(0), ry - 6, cx(1), ry - 6, 16, { col: 'hero', lw: 3.2, hs: 11 }); P.arc(c, cx(0), ry - 6, cx(2), ry - 6, 30, { col: 'hero', lw: 3.2, hs: 11 });
  P.arc(c, cx(1), ry - 6, cx(3), ry - 6, 24, { col: 'line', lw: 2.4, hs: 10 }); P.arc(c, cx(1), ry - 6, cx(4), ry - 6, 38, { col: 'line', lw: 2.4, hs: 10 });
  TX(c, 'STORED AS ONE FLAT ROW: SLOT i POINTS TO 2i+1 AND 2i+2', x + w, ry - 22, 17, { col: 'muted', align: 'right' });
  PLATE(c, 'looks', '1', e.px, e.py, 40);
};

DRAW.ltrie = (c, e) => {
  const x0 = e.x, yc = e.y;
  const stop = (ch, cx, cy, s, hot, dim) => { P.box(c, cx - s / 2, cy - s / 2, s, s, { fill: hot ? 'hero' : 'cream', col: hot ? 'hero' : dim ? 'muted' : 'line', lw: hot ? 3 : 2.2, r: s * 0.5, a: dim ? 0.8 : 1 }); TX(c, ch, cx, cy + 1, s * 0.52, { face: 'strong', col: hot ? 'cream' : dim ? 'muted' : 'ink' }); };
  const fan = (cx, cy, s) => { for (const d of [-1, 0, 1]) { P.line(c, cx + s / 2, cy, cx + s / 2 + 46, cy + d * 17, { col: 'muted', lw: 1.3, a: 0.7 }); P.dot(c, cx + s / 2 + 50, cy + d * 17, 3.4, { fill: 'cream', col: 'muted', lw: 1.1 }); } };
  // columns of stops: the letters after "", "m", "mi", "mia"
  const cols = [['a', 'b', 'd', 'j', 'k', 'm', 'n', 'r', 's', 't', 'z'], ['a', 'e', 'i', 'o', 'u', 'y'], ['a', 'c', 'k', 'l', 'n', 'r'], ['h', 'm', '_', '.']], on = [5, 2, 0, -1], sp = [66, 104, 80, 76], sz = [50, 62, 62, 46], xs = [x0 + 90, x0 + 300, x0 + 510, x0 + 700];
  let px = x0, py = yc; P.dot(c, px, py, 15, { fill: 'line', col: 'line' });
  cols.forEach((R, L) => { const n = R.length, ys = R.map((_, j) => L === 0 || L === 3 ? py + (j - (n - 1) / 2) * sp[L] : py + (j - on[L]) * sp[L]);
    R.forEach((ch, j) => { const hot = j === on[L]; P.line(c, px + (L ? sz[L - 1] / 2 : 15), py, xs[L] - sz[L] / 2, ys[j], { col: hot ? 'hero' : L === 3 ? 'muted' : 'line', lw: hot ? 6 : 1.7, a: hot ? 1 : 0.8 }); });
    R.forEach((ch, j) => { const hot = j === on[L]; stop(ch, xs[L], ys[j], sz[L], hot, L === 3); if (!hot && L < 3) fan(xs[L], ys[j], sz[L]); });
    if (on[L] >= 0) { px = xs[L]; py = ys[on[L]]; } });
  // the board of five kept at the last stop
  const bx = e.bx, by = e.by, bw = 330, top = [['mia', '2.1M'], ['miami', '1.4M'], ['mia_k', '980K'], ['miah', '610K'], ['mia.b', '402K']];
  P.line(c, px, py - 31, px, by + 4, { col: 'hero', lw: 3, dash: [7, 7] }); P.line(c, px, by + 4, bx, by + 4, { col: 'hero', lw: 3, dash: [7, 7] });
  P.box(c, bx, by - 30, bw, 258, { fill: 'cream', col: 'hero', lw: 3, r: 12 }); TX(c, 'TOP 5 KEPT HERE', bx + 20, by - 6, 16, { col: 'muted', align: 'left' });
  top.forEach(([nm, k], i) => { const ry = by + 36 + i * 40; TX(c, nm, bx + 22, ry, 27, { face: 'strong', align: 'left' }); TX(c, k, bx + bw - 22, ry, 24, { face: 'numeral', col: 'muted', align: 'right' }); if (i < 4) P.line(c, bx + 16, ry + 20, bx + bw - 16, ry + 20, { col: 'muted', lw: 1, a: 0.6 }); });
  PLATE(c, 'hops', '3', e.px, e.py, 40);
};

let WEBC = null;
DRAW.web = (c, e) => {
  const { x, y, w, h } = e, N = 460;
  if (!WEBC) { const pts = []; for (let i = 0; i < N; i++) pts.push([RN(i * 3 + 1), RN(i * 3 + 2)]); pts[5] = [0.47, 0.5]; pts[2] = [0.39, 0.22]; pts[8] = [0.6, 0.3]; pts[9] = [0.56, 0.78];
    const ed = []; for (let i = 0; i < N; i++) { let k = 0; for (let t = 1; t < 40 && k < 3; t++) { const j = Math.floor(RN(i * 41 + t * 7) * N); if (j === i) continue; const dx = pts[i][0] - pts[j][0], dy = (pts[i][1] - pts[j][1]) * 0.45; if (dx * dx + dy * dy < 0.012) { ed.push([i, j]); k++; } } } WEBC = { pts, ed }; }
  const X = (i) => x + WEBC.pts[i][0] * w, Y = (i) => y + WEBC.pts[i][1] * h;
  c.save(); c.globalAlpha *= 0.5; P.path(c, { col: 'muted', lw: 1 }); c.beginPath(); for (const [i, j] of WEBC.ed) { c.moveTo(X(i), Y(i)); c.lineTo(X(j), Y(j)); } c.stroke(); c.restore();
  for (let i = 0; i < N; i++) if (![5, 2, 8, 9].includes(i)) P.dot(c, X(i), Y(i), 4.2, { fill: 'cream', col: 'line', lw: 1.2 });
  for (const j of [2, 8, 9]) { const an = Math.atan2(Y(j) - Y(5), X(j) - X(5)); P.arrow(c, X(5) + Math.cos(an) * 26, Y(5) + Math.sin(an) * 26, X(j) - Math.cos(an) * 22, Y(j) - Math.sin(an) * 22, { col: 'hero', lw: 4, hs: 14 }); P.dot(c, X(j), Y(j), 19, { fill: 'cream', col: 'hero', lw: 3 }); TX(c, j, X(j), Y(j) + 1, 22, { face: 'numeral', col: 'hero' }); }
  TAG(c, 'mia', X(5) - 74, Y(5) + 30, 21, { col: 'hero', tc: 'hero', lw: 2.6 });
  P.dot(c, X(5), Y(5), 24, { fill: 'hero', col: 'hero' }); TX(c, 5, X(5), Y(5) + 1, 28, { face: 'numeral', col: 'cream' });
  // the two flat rows
  const oy = e.oy, fy = e.fy, ow = 62, fw = w / 34, OFF = [0, 3, 5, 6, 11, 14, 17, 19, 22, 26, 27, 31];
  TX(c, 'WHERE EACH PERSON STARTS', x, oy - 22, 16, { col: 'muted', align: 'left' });
  OFF.forEach((v, i) => { const hot = i === 5 || i === 6; P.box(c, x + i * ow + 2, oy, ow - 4, 50, { fill: 'cream', col: hot ? 'hero' : 'line', lw: hot ? 3.4 : 1.8, r: 5 }); TX(c, v, x + (i + 0.5) * ow, oy + 26, 26, { face: 'numeral', col: hot ? 'hero' : 'ink' }); TX(c, i, x + (i + 0.5) * ow, oy + 66, 15, { col: hot ? 'hero' : 'muted' }); });
  TX(c, 'EVERYONE\'S FOLLOWS, END TO END', x, fy - 22, 16, { col: 'muted', align: 'left' });
  for (let i = 0; i < 34; i++) { const hot = i >= 14 && i < 17, v = hot ? [2, 8, 9][i - 14] : Math.floor(RN(i + 70) * 90) + 1; P.box(c, x + i * fw + 1.5, fy, fw - 3, 48, { fill: hot ? 'hero' : 'cream', col: hot ? 'hero' : 'line', lw: 1.6, r: 4 }); TX(c, v, x + (i + 0.5) * fw, fy + 25, 20, { face: 'numeral', col: hot ? 'cream' : 'ink' }); if (hot || i % 5 === 0) TX(c, i, x + (i + 0.5) * fw, fy + 64, 15, { col: hot ? 'hero' : 'muted' }); }
  P.arrow(c, x + 5.5 * ow, oy + 82, x + 14.3 * fw, fy - 8, { col: 'hero', lw: 3, hs: 12 }); P.arrow(c, x + 6.5 * ow, oy + 82, x + 17 * fw, fy - 8, { col: 'line', lw: 2.2, hs: 11, dash: [6, 6] });
  PLATE(c, 'memory', '80 GB', e.px, e.py, 38);
};

const SHELFN = 'ana ben cal dee eli fay gus hal ida ivy jon kai kim lea liv max mia ned ora pia raj sam tia uma val wes yan zed zoe abe ada kio kip'.split(' ');
DRAW.shelf = (c, e) => {
  const { x, y } = e, cols = 11, rows = 3, cw = 76, ch = 132, gx = 31.4, gy = 74, n = cols * rows, cut = e.cut ?? 6;
  const pos = (k) => { const r = Math.floor(k / cols), q = k % cols, col = r % 2 ? cols - 1 - q : q; return [x + col * (cw + gx), y + r * (ch + gy)]; };
  const card = (px, py, nm, o = {}) => { c.save(); c.translate(px + cw / 2, py + ch / 2); c.rotate(o.rot ?? 0); c.globalAlpha *= o.a ?? 1; P.box(c, -cw / 2, -ch / 2, cw, ch, { fill: o.hot ? 'hero' : 'cream', col: o.hot ? 'hero' : 'line', lw: 2, r: 8 }); const k = o.hot ? 'cream' : 'line';
    P.dot(c, 0, -36, 14, { fill: o.hot ? 'hero' : 'paper', col: k, lw: 1.8 }); TX(c, nm, 0, 0, 21, { face: 'strong', col: o.hot ? 'cream' : 'ink' }); P.line(c, -20, 20, 14, 20, { col: o.hot ? 'cream' : 'muted', lw: 2.4 }); CLOCK(c, 0, 44, 10, o.t ?? 0, false); c.restore(); };
  const two = (xa, ya, xb, yb, o) => { const an = Math.atan2(yb - ya, xb - xa); P.line(c, xa, ya, xb, yb, o); P.head(c, xb, yb, an, { ...o, hs: 8 }); P.head(c, xa, ya, an + Math.PI, { ...o, hs: 8 }); };
  // the chain, in order of use
  for (let k = 0; k + 1 < n - 1; k++) { if (k === cut || k + 1 === cut) continue; const a = pos(k), b = pos(k + 1);
    if (a[1] !== b[1]) two(a[0] + cw / 2, a[1] + ch, b[0] + cw / 2, b[1], { col: 'line', lw: 2.2 });
    else { const d = b[0] > a[0] ? 1 : -1; two(d > 0 ? a[0] + cw : a[0], a[1] + ch / 2, d > 0 ? b[0] : b[0] + cw, a[1] + ch / 2, { col: 'line', lw: 2.2 }); } }
  // the neighbours of the cut card join hands, both ways
  { const a = pos(cut - 1), b = pos(cut + 1), xa = Math.min(a[0], b[0]) + cw, xb = Math.max(a[0], b[0]), ym = a[1] + ch - 16; P.arc(c, xa, ym, xb, ym, -30, { col: 'hero', lw: 3.2, hs: 11 }); P.arc(c, xb, ym, xa, ym, -30, { col: 'hero', lw: 3.2, hs: 11 }); }
  for (let k = 0; k < n - 1; k++) { if (k === cut) continue; const p = pos(k); card(p[0], p[1], SHELFN[k % SHELFN.length], { t: 40 + k * 37 }); }
  const pc = pos(cut), pf = pos(0), pl = pos(n - 1), ps = pos(n - 2), lift = 84;
  card(pl[0] + 40, pl[1] + 58, 'kit', { rot: 0.38, a: 0.55, t: 590 });                // the least recently used, on its way out
  card(pc[0], pc[1] - lift, e.name ?? 'noa', { hot: 1, t: 0 });
  TAG(c, e.name ?? 'noa', e.hx - 150, e.hy, 28, { col: 'hero', tc: 'hero', lw: 3 }); P.arrow(c, e.hx - 108, e.hy, e.hx - 54, e.hy, { col: 'hero', lw: 3, hs: 12 });
  HBOX(c, e.hx, e.hy, 92, { hot: 1 }); P.arc(c, e.hx + 50, e.hy, pc[0] + cw / 2, pc[1] - lift - 6, 30, { col: 'hero', lw: 4.5, hs: 16 });
  P.arc(c, pc[0] - 6, pc[1] - lift + 40, pf[0] + cw / 2, pf[1] - 10, 22, { col: 'hero', lw: 3.4, hs: 13, dash: [9, 8] });
  TX(c, 'MOST RECENT', pf[0], pf[1] + ch + 24, 16, { col: 'muted', align: 'left' }); TX(c, 'LEAST RECENT', ps[0] + cw, ps[1] + ch + 24, 16, { col: 'muted', align: 'right' });
};

DRAW.btree = (c, e) => {
  const { x, w } = e, my = e.y, cxm = x + w / 2;
  P.box(c, x - 16, my, w + 32, 262, { fill: 'cream', col: 'muted', lw: 1.6, r: 14, a: 0.5 }); TX(c, 'MEMORY', x + 2, my + 22, 17, { col: 'muted', align: 'left' });
  const page = (px, py, pw, ph, st, n) => { P.box(c, px, py, pw, ph, { fill: st === 2 ? 'hero' : 'cream', col: st ? 'hero' : 'line', lw: st ? 3 : 1.5, r: 4 }); if (n) { c.save(); c.globalAlpha *= 0.7; P.path(c, { col: st === 2 ? 'cream' : 'muted', lw: 1 }); c.beginPath(); for (let k = 1; k < n; k++) { c.moveTo(px + k * pw / n, py + 4); c.lineTo(px + k * pw / n, py + ph - 4); } c.stroke(); c.restore(); } };
  // level 0: one page of sorted names; a branch leaves from every gap between two names
  const RN0 = ['ben', 'eli', 'ivy', 'kim', 'mia', 'ora', 'sam', 'uma'], rw = 720, rx = cxm - rw / 2, ry = my + 40, rh = 66, cwn = rw / RN0.length;
  const l1 = (i) => [x + (i + 0.5) * w / 9, my + 178], l2 = (i) => [x + (i + 0.5) * w / 27, my + 372], P1 = 5, P2 = 16;
  for (let i = 0; i < 9; i++) { const b = l1(i), hot = i === P1; P.line(c, rx + i * rw / 8, ry + rh, b[0], b[1], { col: hot ? 'hero' : 'line', lw: hot ? 4 : 1.5, a: hot ? 1 : 0.8 }); }
  for (let i = 0; i < 27; i++) { const a = l1(Math.floor(i / 3)), b = l2(i), hot = i === P2; P.line(c, a[0], a[1] + 44, b[0], b[1], { col: hot ? 'hero' : 'muted', lw: hot ? 4 : 1.2, a: hot ? 1 : 0.75 }); }
  page(rx, ry, rw, rh, 1, 0); RN0.forEach((nm, i) => { TX(c, nm, rx + (i + 0.5) * cwn, ry + rh / 2 + 1, 26, { face: 'strong', col: i === 4 ? 'hero' : 'ink' }); if (i) P.line(c, rx + i * cwn, ry + 6, rx + i * cwn, ry + rh - 6, { col: i === 5 ? 'hero' : 'muted', lw: i === 5 ? 3 : 1.2 }); });
  for (let i = 0; i < 9; i++) { const b = l1(i); page(b[0] - 56, b[1], 112, 44, i === P1 ? 1 : 0, 10); }
  for (let i = 0; i < 27; i++) { const b = l2(i); page(b[0] - 18, b[1], 36, 34, i === P2 ? 2 : 0, 5); }
  P.box(c, x - 14, my + 280, 62, 30, { fill: 'paper', col: false, r: 4 }); TX(c, 'DISK', x + 2, my + 296, 17, { col: 'muted', align: 'left' });
  // level 3: the leaves, one level wrapped onto shelf after shelf
  const per = 81, lw0 = w / per, shelves = 5, ly = my + 506, hl = 49, lx = x + (hl + 0.5) * lw0;
  TX(c, 'LEAF PAGES: 4,000,000 OF THEM, EVERY NAME IN ORDER', x, my + 470, 16, { col: 'muted', align: 'left' });
  for (let r = 0; r < shelves; r++) { P.line(c, x - 6, ly + r * 52 + 30, x + w + 6, ly + r * 52 + 30, { col: 'line', lw: 2 }); for (let i = 0; i < per; i++) page(x + i * lw0 + 1.5, ly + r * 52, lw0 - 3, 28, r === 0 && i === hl ? 2 : 0, 0); }
  { const b = l2(P2); P.line(c, b[0], b[1] + 34, lx, ly, { col: 'hero', lw: 4 }); }
  // the leaf, read: the name is on it
  { const bx = lx + 40, by = my + 424, names = ['mey', 'mia', 'mic', 'mid'], nw = 78; P.line(c, lx + 6, ly, bx, by + 46, { col: 'hero', lw: 2.4 }); P.box(c, bx, by, names.length * nw, 46, { fill: 'cream', col: 'hero', lw: 3, r: 6 });
    names.forEach((nm, i) => { if (i === 1) P.box(c, bx + i * nw + 4, by + 4, nw - 8, 38, { fill: 'hero', col: 'hero', r: 4 }); TX(c, nm, bx + (i + 0.5) * nw, by + 24, 23, { face: 'strong', col: i === 1 ? 'cream' : 'ink' }); }); }
  PLATE(c, 'pages read', '2', e.px, e.py, 40);
};

DRAW.lsm = (c, e) => {
  const { x, w } = e, y = e.y;
  const file = (fx, fy, fw, fh, o = {}) => { P.box(c, fx, fy, fw, fh, { fill: o.fill ?? 'cream', col: o.col ?? 'line', lw: o.lw ?? 2, r: 7, dash: o.dash }); if (!o.dash) { c.save(); c.globalAlpha *= 0.65; P.path(c, { col: o.tick ?? 'muted', lw: 1 }); c.beginPath(); const n = Math.round(fw / 11); for (let k = 1; k < n; k++) { c.moveTo(fx + k * fw / n, fy + 5); c.lineTo(fx + k * fw / n, fy + fh - 5); } c.stroke(); c.restore(); } };
  // memory: the newest changes, kept in order
  P.box(c, x - 16, y, 470, 150, { fill: 'cream', col: 'muted', lw: 1.6, r: 14, a: 0.5 }); TX(c, 'MEMORY: NEWEST, SORTED', x + 2, y + 22, 16, { col: 'muted', align: 'left' });
  ['ana', 'eli', 'kim', 'mia', 'noa', 'zoe'].forEach((nm, i) => TAG(c, nm, x + 40 + i * 71, y + 86, 21, { w: 64, hot: i === 3 }));
  // one change lands twice
  const sx = x + 640, sy = y + 60; TAG(c, 'mia: last seen now', sx + 90, sy, 22, { col: 'hero', tc: 'hero', lw: 3 });
  P.arrow(c, sx - 62, sy, x + 462, y + 86, { col: 'hero', lw: 3, hs: 12 });
  // the log: only ever longer
  const ly = y + 206, n = 44, cw = (w - 120) / n; TX(c, 'LOG', x + 62, ly - 14, 16, { col: 'muted', align: 'left' });
  for (let i = 0; i < n; i++) { const last = i === n - 1; P.box(c, x + 60 + i * cw + 1.5, ly, cw - 3, 40, { fill: last ? 'hero' : 'cream', col: last ? 'hero' : 'line', lw: 1.5, r: 4 }); }
  P.arc(c, sx + 220, sy + 20, x + 60 + (n - 0.5) * cw, ly - 6, -10, { col: 'hero', lw: 3, hs: 12 }); P.arrow(c, x + 60 + n * cw + 8, ly + 20, x + 60 + n * cw + 52, ly + 20, { col: 'muted', lw: 2.4, hs: 10 });
  // files in levels, newest on top; two zip into one
  const L = [[5, 150, y + 330], [1, 330, y + 440], [2, 520, y + 550], [1, w, y + 660]];
  P.arrow(c, x + 22, y + 156, x + 22, y + 322, { col: 'line', lw: 2.4, hs: 11, dash: [7, 7] });
  TX(c, 'DISK: SORTED FILES', x + 62, y + 304, 16, { col: 'muted', align: 'left' });
  L.forEach(([k, fw, fy], li) => { for (let i = 0; i < k; i++) { const fx = x + i * (fw + 26), zip = li === 0 && i > 2; file(fx, fy, fw, 58, zip ? { col: 'hero', lw: 3, tick: 'hero' } : {}); } });
  { const fx = x + 526, fy = y + 440; file(fx, fy, 330, 58, { col: 'hero', lw: 3, dash: [9, 8], fill: 'paper' }); for (const i of [3, 4]) P.arrow(c, x + i * 176 + 75, y + 392, fx + 110 + (i - 3) * 110, fy - 5, { col: 'hero', lw: 3.4, hs: 13 }); TX(c, 'MERGED', fx + 165, fy + 30, 18, { col: 'hero' }); }
  PLATE(c, 'writes', '1', e.px, e.py, 40);
};

DRAW.bloom = (c, e) => {
  const { x, w } = e, y = e.y, n = 26, cw = w / n, by = y + 250, bits = '01101001110100101101001110', ask = [2, 6, 9, 13, 17, 21, 24], zero = 13;
  TAG(c, e.name, x + w / 2, y + 26, 34, { col: 'hero', tc: 'hero', lw: 3 });
  ask.forEach((b, k) => { const hx = x + (k + 0.5) * w / 7, bx = x + (b + 0.5) * cw, bad = b === zero; P.line(c, x + w / 2, y + 54, hx, y + 104, { col: 'line', lw: 1.8 }); HBOX(c, hx, y + 140, 68, { t: `H${k + 1}` }); P.arrow(c, hx, y + 176, bx, by - 8, { col: bad ? 'hero' : 'line', lw: bad ? 4.5 : 2.2, hs: bad ? 15 : 11 }); });
  for (let i = 0; i < n; i++) { const b = i === zero ? '0' : ask.includes(i) ? '1' : bits[i], asked = ask.includes(i), bad = i === zero; P.box(c, x + i * cw + 2, by, cw - 4, 62, { fill: bad ? 'hero' : asked ? 'chip' : 'cream', col: bad ? 'hero' : 'line', lw: 2, r: 6 }); TX(c, b, x + (i + 0.5) * cw, by + 32, 34, { face: 'numeral', col: bad || asked ? 'cream' : b === '1' ? 'ink' : 'muted' }); }
  TX(c, 'FILE 1', x, by - 22, 16, { col: 'muted', align: 'left' }); TAG(c, 'no', x + (zero + 0.5) * cw, by + 100, 30, { hot: 1 });
  // the other eleven strips, already asked
  const sy = by + 164, m = 64, sw = (w - 120) / m;
  for (let r = 0; r < 11; r++) { const ry = sy + r * 33; TX(c, `FILE ${r + 2}`, x, ry + 11, 13, { col: 'muted', align: 'left' }); const z = Math.floor(RN(r + 9) * 50) + 7;
    for (let i = 0; i < m; i++) { const one = RN(r * 97 + i) > 0.46, bad = i === z; c.fillStyle = DS.color(bad ? 'hero' : one ? 'line' : 'muted'); c.save(); c.globalAlpha *= bad ? 1 : one ? 0.75 : 0.28; c.fillRect(x + 66 + i * sw, ry, sw - 2.5, 22); c.restore(); }
    TX(c, 'no', x + w - 22, ry + 11, 20, { face: 'strong', col: 'hero', align: 'right' }); }
  PLATE(c, 'disk reads', '0', e.px, e.py, 40);
};

DRAW.hll = (c, e) => {
  const { x, w } = e, y = e.y, n = 20, sp = w / n;
  for (let i = 0; i < n; i++) { const cx = x + (i + 0.5) * sp; P.dot(c, cx, y + 40, 24, { fill: 'cream', col: 'line', lw: 2.4 }); P.dot(c, cx, y + 40, 17, { col: 'muted', lw: 1.2 }); TX(c, 'H', cx, y + 41, 22, { face: 'strong' }); }
  BRK(c, x + 6, x + w - 6, y + 92, '20 heads in a row: 1 in 1,000,000', { up: false, col: 'ink', s: 24 });
  // one account number, scrambled: the first bits pick a counter, the zeros after them are counted
  const by = y + 250, m = 36, bx = x + 470, cw = (w - 470) / m, PK = 14, Z = 17, bits = '10001111110111' + '0'.repeat(Z) + '10110';
  TAG(c, 'account 8,412,907,113', x + 150, by + 26, 21, { w: 300 }); P.arrow(c, x + 304, by + 26, x + 330, by + 26, { col: 'line', lw: 2.6, hs: 10 }); HBOX(c, x + 380, by + 26, 84); P.arrow(c, x + 426, by + 26, bx - 8, by + 26, { col: 'line', lw: 2.6, hs: 10 });
  for (let i = 0; i < m; i++) { const pk = i < PK, z = !pk && i < PK + Z; P.box(c, bx + i * cw + 1.5, by, cw - 3, 52, { fill: z ? 'hero' : pk ? 'chip' : 'cream', col: z ? 'hero' : 'line', lw: 1.6, r: 5 }); TX(c, bits[i], bx + (i + 0.5) * cw, by + 27, 23, { face: 'numeral', col: z || pk ? 'cream' : 'ink' }); }
  BRK(c, bx + 2, bx + PK * cw - 3, by - 16, 'counter 9,207', { s: 22, col: 'ink' }); BRK(c, bx + PK * cw + 3, bx + (PK + Z) * cw - 2, by - 16, `${Z} zeros`, { s: 26 });
  // sixteen thousand small counters, each keeping its longest run
  const gy = y + 426, gc = 32, gr = 6, gw = w / gc, gh = 38, hq = 24;
  TX(c, '16,384 COUNTERS: EACH KEEPS ITS LONGEST RUN', x, gy - 20, 16, { col: 'muted', align: 'left' });
  for (let r = 0; r < gr; r++) for (let q = 0; q < gc; q++) { const hot = r === 0 && q === hq, v = hot ? Z : 14 + Math.floor(RN(r * 131 + q * 7 + 3) * 6); P.box(c, x + q * gw + 2, gy + r * gh + 2, gw - 4, gh - 4, { fill: hot ? 'hero' : 'cream', col: hot ? 'hero' : 'muted', lw: 1.4, r: 4, a: hot ? 1 : 1 - r * 0.1 }); TX(c, v, x + (q + 0.5) * gw, gy + (r + 0.5) * gh + 1, 19, { face: 'numeral', col: hot ? 'cream' : r > 2 ? 'muted' : 'ink' }); }
  P.arrow(c, bx + (PK + Z / 2) * cw, by + 58, x + (hq + 0.5) * gw, gy - 4, { col: 'hero', lw: 3.4, hs: 13 });
  TX(c, 'all of them, averaged:', x, gy + gr * gh + 46, 24, { face: 'strong', align: 'left' }); TX(c, '≈ 2,013,000,000 different people', x + tw('all of them, averaged:', 24, 'strong') + 18, gy + gr * gh + 46, 30, { face: 'strong', align: 'left', col: 'hero' });
  PLATE(c, 'memory', '12 KB', e.px, e.py, 40);
};

ICONS.heap = (c, x, y, s, o) => { const L = [[0, -0.3], [-0.26, 0.16], [0.26, 0.16]]; for (const k of [1, 2]) P.line(c, x + L[0][0] * s, y + L[0][1] * s, x + L[k][0] * s, y + L[k][1] * s, { ...o, lw: (o.lw ?? 2) * 0.7, dash: [4, 5] }); for (const [dx, dy] of L) { P.dot(c, x + dx * s, y + dy * s, s * 0.13, { fill: 'cream', col: o.col, lw: o.lw }); P.line(c, x + dx * s, y + dy * s, x + dx * s + s * 0.06, y + dy * s - s * 0.07, { col: o.col, lw: (o.lw ?? 2) * 0.8 }); } };
ICONS.rail = (c, x, y, s, o) => { const A = [-0.42, 0], B = [[-0.08, -0.3], [-0.08, 0], [-0.08, 0.3]], C = [[0.32, -0.17], [0.32, 0.17]]; for (const b of B) P.line(c, x + A[0] * s, y, x + b[0] * s, y + b[1] * s, o); for (const k of C) P.line(c, x + B[1][0] * s, y, x + k[0] * s, y + k[1] * s, o); for (const [dx, dy] of [A, ...B, ...C]) P.dot(c, x + dx * s, y + dy * s, s * 0.075, { fill: 'cream', col: o.col, lw: o.lw }); };
ICONS.coins = (c, x, y, s, o) => { for (const k of [-1, 0, 1]) { P.dot(c, x + k * s * 0.27, y, s * 0.19, { fill: 'cream', col: o.col, lw: o.lw }); TX(c, 'H', x + k * s * 0.27, y + 1, s * 0.19, { face: 'strong', col: o.col }); } };
DRAW.links = (c, e) => { for (const [x0, y0, x1, y1] of e.l) P.line(c, x0, y0, x1, y1, { col: 'muted', lw: 1.6, a: 0.7, dash: [6, 7] }); };

// the app's other screens
SCREENS.list = (c, e, x, y, w, h) => { TX(c, 'MEMBERS', x + w / 2, y + 26, 15, { col: 'muted' }); TX(c, FMT(e.users ?? 1000000), x + w / 2, y + 70, 34, { face: 'numeral' });
  ['kia', 'kim', 'kio', 'kip', 'kit', 'lea'].forEach((nm, i) => { const ry = y + 112 + i * 56, hot = i === 2; P.box(c, x + 12, ry, w - 24, 46, { fill: hot ? 'hero' : 'paper', col: hot ? 'hero' : 'muted', lw: 1.8, r: 9 }); P.dot(c, x + 36, ry + 23, 12, { fill: 'cream', col: hot ? 'cream' : 'line', lw: 1.8 }); TX(c, nm, x + 60, ry + 24, 24, { face: 'strong', align: 'left', col: hot ? 'cream' : 'ink' }); }); };
SCREENS.code = (c, e, x, y, w, h) => { TX(c, 'YOUR LOGIN CODE', x + w / 2, y + 26, 15, { col: 'muted' }); '4921'.split('').forEach((d, i) => { const bx = x + 16 + i * (w - 32) / 4; P.box(c, bx + 3, y + 74, (w - 32) / 4 - 6, 78, { fill: 'paper', col: 'line', lw: 2, r: 9 }); TX(c, d, bx + (w - 32) / 8, y + 114, 50, { face: 'numeral' }); });
  TX(c, 'expires in', x + w / 2, y + 204, 18, { col: 'muted' }); TX(c, e.left ?? '9:59', x + w / 2, y + 262, 70, { face: 'numeral', col: 'hero' }); CLOCK(c, x + w / 2, y + 370, 40, 590, false); };
SCREENS.search = (c, e, x, y, w, h) => { TX(c, 'SEARCH', x + w / 2, y + 26, 15, { col: 'muted' }); P.box(c, x + 12, y + 52, w - 24, 54, { fill: 'paper', col: 'line', lw: 2, r: 27 }); const t = e.typed2 ?? 'mia', t0 = tw(t, 28, 'strong'); TX(c, t, x + 34, y + 80, 28, { face: 'strong', align: 'left' }); P.line(c, x + 38 + t0, y + 66, x + 38 + t0, y + 94, { col: 'hero', lw: 2.4 });
  [['mia', '2.1M'], ['miami', '1.4M'], ['mia_k', '980K'], ['miah', '610K'], ['mia.b', '402K']].forEach(([nm, k], i) => { const ry = y + 128 + i * 58; P.box(c, x + 12, ry, w - 24, 48, { fill: i === 0 ? 'hero' : 'paper', col: i === 0 ? 'hero' : 'muted', lw: 1.8, r: 9 }); TX(c, nm, x + 28, ry + 25, 24, { face: 'strong', align: 'left', col: i === 0 ? 'cream' : 'ink' }); TX(c, k, x + w - 28, ry + 25, 19, { face: 'numeral', align: 'right', col: i === 0 ? 'cream' : 'muted' }); }); };
SCREENS.profile = (c, e, x, y, w, h) => { P.dot(c, x + w / 2, y + 74, 44, { fill: 'paper', col: 'line', lw: 2.4 }); TX(c, 'mia', x + w / 2, y + 150, 34, { face: 'strong' });
  TX(c, '200', x + w * 0.28, y + 216, 44, { face: 'numeral', col: 'hero' }); TX(c, 'following', x + w * 0.28, y + 252, 16, { col: 'muted' }); TX(c, '1,204', x + w * 0.73, y + 216, 36, { face: 'numeral' }); TX(c, 'followers', x + w * 0.73, y + 252, 16, { col: 'muted' });
  P.box(c, x + 30, y + 296, w - 60, 50, { fill: 'hero', col: 'hero', r: 25 }); TX(c, 'follow', x + w / 2, y + 322, 24, { face: 'strong', col: 'cream' });
  for (let i = 0; i < 2; i++) { P.line(c, x + 24, y + 386 + i * 30, x + w - 24 - i * 50, y + 386 + i * 30, { col: 'muted', lw: 3 }); } };
SCREENS.feed = (c, e, x, y, w, h) => { TX(c, 'PEOPLE YOU MAY KNOW', x + w / 2, y + 26, 14, { col: 'muted' }); const cw = (w - 36) / 2;
  for (let i = 0; i < 4; i++) { const bx = x + 12 + (i % 2) * (cw + 12), by = y + 52 + Math.floor(i / 2) * 198; P.box(c, bx, by, cw, 184, { fill: 'paper', col: i === 0 ? 'hero' : 'muted', lw: i === 0 ? 3 : 1.8, r: 10 }); P.dot(c, bx + cw / 2, by + 56, 30, { fill: 'cream', col: 'line', lw: 2 }); TX(c, ['noa', 'eli', 'zoe', 'kai'][i], bx + cw / 2, by + 114, 24, { face: 'strong' }); P.box(c, bx + 14, by + 138, cw - 28, 30, { fill: i === 0 ? 'hero' : 'cream', col: i === 0 ? 'hero' : 'line', lw: 1.6, r: 15 }); } };
SCREENS.chats = (c, e, x, y, w, h) => { TX(c, 'CHATS', x + w / 2, y + 26, 15, { col: 'muted' });
  ['mia', 'ben', 'noa', 'zoe', 'kai', 'lea'].forEach((nm, i) => { const ry = y + 52 + i * 68, hot = i === 0; P.dot(c, x + 38, ry + 28, 19, { fill: 'paper', col: 'line', lw: 2 }); TX(c, nm, x + 68, ry + 16, 24, { face: 'strong', align: 'left' }); TX(c, hot ? 'last seen just now' : `${[0, 2, 5, 9, 14, 31][i]} min ago`, x + 68, ry + 42, 15, { align: 'left', col: hot ? 'hero' : 'muted' }); P.line(c, x + 16, ry + 62, x + w - 16, ry + 62, { col: 'muted', lw: 1, a: 0.6 }); }); };
SCREENS.stats = (c, e, x, y, w, h) => { TX(c, 'TODAY', x + w / 2, y + 26, 15, { col: 'muted' }); P.box(c, x + 12, y + 56, w - 24, 170, { fill: 'paper', col: 'hero', lw: 3, r: 12 }); TX(c, 'different people here', x + w / 2, y + 86, 16, { col: 'muted' }); TX(c, '2,013,000,000', x + w / 2, y + 140, 31, { face: 'numeral', col: 'hero' }); TX(c, 'within 1 %', x + w / 2, y + 188, 22, { face: 'numeral' });
  for (let i = 0; i < 2; i++) { P.box(c, x + 12, y + 244 + i * 100, w - 24, 86, { fill: 'paper', col: 'muted', lw: 1.8, r: 12 }); P.line(c, x + 30, y + 272 + i * 100, x + w - 80, y + 272 + i * 100, { col: 'muted', lw: 3 }); P.line(c, x + 30, y + 300 + i * 100, x + w - 130, y + 300 + i * 100, { col: 'line', lw: 4 }); } };

function build(p, x) {
  const S = P.spec(p), g = new THREE.Group(), blocks = new Map(); let pool = null, pn = 0;
  S.states = S.states ?? [[]];
  for (const st of S.states) for (const e of st) {
    if ((e.k === 'tok' || e.k === 'phone') && !blocks.has(e.id)) {
      const ph = e.k === 'phone', w = ph ? e.w : e.w - 10, h = ph ? e.h : e.h - 10;
      const b = DS.block(w, h, ph ? 30 : 52, { fill: ph ? 'rest' : 'cream', r: ph ? 'l' : 's', seed: 5 + blocks.size * 3, smudge: false });
      b.userData.w0 = w; b.userData.h0 = h; b.visible = false; g.add(b); blocks.set(e.id, b);
    }
    if (e.k === 'flood' && !pool) { pn = (e.K ?? 40) + 6; pool = DS.many({ w: e.bw ?? 100, h: e.bh ?? 40, d: 40, r: 's' }, pn, (i) => ({ x: 0, y: -20000, z: 0, k: 0, seed: 3 + i * 7 }), { fill: 'cream', smudge: false }); pool.traverse(m => { m.frustumCulled = false; }); g.add(pool); }
  }
  let cur = [], view = {};
  const card = P.card((c) => {
    const z = Math.exp(view.lz ?? 0);
    const pass = (wd) => { for (const e of cur) { if (!!e.wd !== wd || e.k === 'view' || (e._a ?? 1) <= 0.004) continue; const f = DRAW[e.k]; if (!f) continue; c.save(); c.globalAlpha *= Math.min(1, e._a ?? 1); f(c, e, wd ? z : 1); c.restore(); } };
    c.save(); c.translate((view.ox ?? 0) - (view.fx ?? 0) * z, (view.oy ?? 0) - (view.fy ?? 0) * z); c.scale(z, z); pass(true); c.restore();
    pass(false);
  }, 34);
  g.add(card); g.userData.sc = { card, blocks, pool, pn, pk: [], S, set: (v, vw) => { cur = v; view = vw; } };
  return g;
}
function update(o, p, ch, x) {
  const U = o.userData.sc, b = Math.max(0, ch.b ?? 0), els = stateAt3(U.S, b), seen = new Set();
  const V = els.find(e => e.k === 'view') ?? {}, z = Math.exp(V.lz ?? 0), ox = (V.ox ?? 0) - (V.fx ?? 0) * z, oy = (V.oy ?? 0) - (V.fy ?? 0) * z;
  for (const e of els) {
    if (e.k !== 'tok' && e.k !== 'phone') continue; const m = U.blocks.get(e.id); if (!m) continue; seen.add(e.id);
    const a = CL(e._a ?? 1), gr = e._new ? EZ(Math.min(1, e._p * 1.4)) : a, zz = e.wd ? z : 1, inn = e.k === 'tok' ? 5 : 0;
    const q = e.k === 'phone' ? e.sc ?? 1 : 1, hy = (e._hop ?? 0) * (e.hop ?? 34), w = (e.w - 2 * inn) * q, h = (e.h - 2 * inn) * q, X = e.x + e.w / 2 - w / 2, Y = e.y + e.h / 2 - h / 2 - hy;
    const sx = e.wd ? X * z + ox : X, sy = e.wd ? Y * z + oy : Y;
    m.visible = gr > 0.03 && w * zz > 5;
    m.scale.set(zz * w / m.userData.w0, Math.max(0.02, gr) * zz * h / m.userData.h0, Math.max(0.2, Math.min(1, zz)));
    m.position.set(sx + w * zz / 2 - FW / 2, GY - (sy + h * zz), 0);
    DS.wash(m, CL(HOTK(e)));
  }
  for (const [id, m] of U.blocks) if (!seen.has(id)) m.visible = false;
  if (U.pool) {
    const fl = els.find(e => e.k === 'flood'), on = !!fl && (fl._a ?? 1) > 0.3;
    U.pool.visible = on;
    if (on) {
      const F = floodUnits(fl), zz = fl.wd ? z : 1;
      U.pool.position.set((fl.wd ? ox : 0) - FW / 2, GY - (fl.wd ? oy : 0), 0); U.pool.scale.set(zz, zz, Math.max(0.2, Math.min(1, zz)));
      for (let i = 0; i < U.pn; i++) { const u = F.units[i], key = u ? `${u.x.toFixed(1)}|${u.y.toFixed(1)}|${u.hot}` : '-'; if (U.pk[i] === key) continue; U.pk[i] = key; U.pool.userData.set(i, u ? { x: u.x + F.bw / 2, y: -(u.y + F.bh), z: 0, k: u.hot ? 1 : 0 } : { x: 0, y: -20000, z: 0, k: 0 }); }
    }
  }
  NOW = ch.t ?? 0; U.set(els, V);
  DS.reprint(U.card, { b: +b.toFixed(4), ...(els.some(e => e.rate || e.spinr || e.k === 'stream') && { t: +NOW.toFixed(3) }) });
}
