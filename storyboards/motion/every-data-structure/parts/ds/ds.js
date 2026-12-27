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
function build(p, x) {
  const S = P.spec(p), g = new THREE.Group(), blocks = new Map();
  S.states = S.states ?? [[]];
  for (const st of S.states) for (const e of st) if (e.k === 'cell' && !blocks.has(e.id)) {
    const b = DS.block(e.w - 6, e.h, e.d ?? 52, { fill: 'cream', r: 's', seed: 5 + blocks.size * 3 });
    b.userData.w0 = e.w - 6; b.userData.h0 = e.h; b.visible = false; g.add(b); blocks.set(e.id, b);
  }
  let cur = [];
  const card = P.card((c, st) => { for (const e of cur) { if (e.k === 'cell' || (e._a ?? 1) <= 0.004) continue; const f = DRAW[e.k]; if (!f) continue; c.save(); c.globalAlpha *= Math.min(1, e._a ?? 1); f(c, e); c.restore(); }
    for (const e of cur) { if (e.k !== 'cell' || (e._a ?? 1) <= 0.004) continue; c.save(); c.globalAlpha *= Math.min(1, e._a ?? 1); DRAW.cell(c, e); c.restore(); } }, 30);
  g.add(card); g.userData.sc = { card, blocks, S, set: (v) => { cur = v; } };
  return g;
}
function update(o, p, ch, x) {
  const U = o.userData.sc, b = Math.max(0, ch.b ?? 0), els = stateAt(U.S, b), seen = new Set();
  for (const e of els) {
    if (e.k !== 'cell') continue; const m = U.blocks.get(e.id); if (!m) continue; seen.add(e.id);
    const a = Math.max(0, Math.min(1, e._a ?? 1)), gr = e._new ? EZ(Math.min(1, e._p * 1.4)) : e._old ? a : 1;
    m.visible = gr > 0.02;
    m.scale.set((e.w - 6) / m.userData.w0, Math.max(0.02, gr) * e.h / m.userData.h0, 1);
    m.position.set(e.x + e.w / 2 - FW / 2, GY - (e.y + e.h), 0);
    DS.wash(m, Math.max(0, Math.min(1, e.hot ?? 0)));
  }
  for (const [id, m] of U.blocks) if (!seen.has(id)) m.visible = false;
  U.set(els); DS.reprint(U.card, { b: +b.toFixed(4) });
}
