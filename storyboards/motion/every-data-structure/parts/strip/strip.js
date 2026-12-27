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

// The strip: one line of numbered cells, each a block standing on a line, with what it holds printed on it and the
// marks drawn over it (leaps, stored arrows, a bracket of cells fetched together, flags). spec (JSON):
//   gy the line's y (px, 620), x0 the first cell's left edge (centred by default), cw / h a cell's size, label
//   cells [{ t text, f fill role (cream | rest | hero | chip | gap = a break in the strip), n its number (its index
//     by default; '' none), p the address it stores (a second half), page: lines of a page drawn in it }]
//   arcs [{ a, b cells (fractions allowed), lift, col, t a note over it, dash }]   brackets [{ a, b, t, below }]
//   drops [{ x, y, i }] a line from the picture down to a cell
//   flags [{ i, t, col }] under a cell     notes [{ x, y, t, s, col, align, face }]     rule: a line under the cells
function build(p, x) {
  const S = P.spec(p), g = new THREE.Group();
  const gy = S.gy ?? GY, cells = S.cells ?? [], cw = S.cw ?? Math.min(100, Math.floor(1240 / Math.max(1, cells.length))), h = S.h ?? 78, x0 = S.x0 ?? (FW - cells.length * cw) / 2, D = 56;
  const X = (i) => x0 + i * cw, top = gy - h;
  cells.forEach((cl, i) => { if (cl.f === 'gap') return; const b = DS.block(cw - (cw < 50 ? 4 : 8), h, D, { fill: cl.f ?? 'cream', r: 's', seed: 7 + i * 3 }); b.position.set(X(i) + cw / 2 - FW / 2, GY - gy, 0); g.add(b); });
  if (gy === GY && S.rule !== false) g.add(DS.ground({ x0: X(0) - 46 - FW / 2, x1: X(cells.length) + 46 - FW / 2, z: D / 2 + 2 }));
  const card = P.card((c) => {
    const big = cw >= 90 ? 22 : cw >= 70 ? 19 : cw >= 50 ? 16 : 14;
    if (gy !== GY && S.rule !== false) P.line(c, X(0) - 46, gy + 1, X(cells.length) + 46, gy + 1, { lw: 2.6 });
    cells.forEach((cl, i) => {
      const cx = X(i) + cw / 2, cy = gy - h / 2, col = cl.f === 'chip' ? 'cream' : cl.dim ? 'muted' : 'ink';
      if (cl.f === 'gap') { for (const k of [-1, 0, 1]) P.dot(c, cx + k * 12, cy, 2.6, { fill: 'muted', col: false }); return; }
      if (cl.page) { for (let k = 0; k < 5; k++) P.line(c, X(i) + 14, top + 13 + k * 11, X(i) + cw - 14 - (k % 2) * 16, top + 13 + k * 11, { col: cl.f === 'hero' ? 'ink' : 'muted', lw: 1.6 }); }
      else if (cl.q != null) { const s1 = X(i) + cw * 0.5, s2 = X(i) + cw * 0.74; P.line(c, s1, top + 7, s1, gy - 7, { lw: 1.6, col: cl.f === 'chip' ? 'cream' : 'line' }); P.line(c, s2, top + 7, s2, gy - 7, { lw: 1.6, col: cl.f === 'chip' ? 'cream' : 'line' }); P.txt(c, cl.t ?? '', (X(i) + s1) / 2 + 3, cy, 18, { col, face: 'strong' }); P.txt(c, cl.q, (s1 + s2) / 2, cy, 15, { col, face: 'numeral' }); P.txt(c, cl.p, (s2 + X(i) + cw) / 2 - 3, cy, 15, { col, face: 'numeral' }); }
      else if (cl.p != null) { const sx = X(i) + cw * 0.62; P.line(c, sx, top + 7, sx, gy - 7, { lw: 1.6, col: cl.f === 'chip' ? 'cream' : 'line' }); P.txt(c, cl.t ?? '', (X(i) + sx) / 2 + 2, cy, big - 2, { col, face: 'strong' }); P.txt(c, cl.p, (sx + X(i) + cw) / 2 - 2, cy, 16, { col, face: 'numeral' }); }
      else if (cl.t != null) P.txt(c, cl.t, cx, cy, cl.s ?? big, { col, face: cl.face ?? 'strong' });
      const n = cl.n ?? (S.numbers === false ? '' : String((S.a0 ?? 0) + i));
      if (n !== '') P.txt(c, n, cx, gy + 19, cw < 50 ? 11 : 15, { col: 'muted', face: 'numeral' });
    });
    if (S.label) DS.captionDraw(c, S.label, X(0) - 18, gy - h / 2, { size: 17, align: 'right' });
    for (const b of S.brackets ?? []) { const xa = X(b.a) + 3, xb = X(b.b + 1) - 3, y = b.below ? gy + 40 : top - 12, t = b.below ? -8 : 8, o = { col: b.col ?? 'ink', lw: 2.4 }; P.line(c, xa, y, xb, y, o); P.line(c, xa, y, xa, y + t, o); P.line(c, xb, y, xb, y + t, o); if (b.t) P.txt(c, b.t, (xa + xb) / 2, y - (b.below ? -18 : 17), 19, { face: 'strong', col: b.col ?? 'ink' }); }
    for (const a of S.arcs ?? []) { const xa = X(a.a) + cw / 2, xb = X(a.b) + cw / 2, lift = a.lift ?? Math.min(60, 14 + Math.abs(xb - xa) * 0.09), y = a.under ? gy + 32 : top - 5; P.arc(c, xa, y, xb, y, a.under ? -lift : lift, { col: a.col ?? 'ink', lw: a.lw ?? 2.6, dash: a.dash, a: a.al ?? 1 }); if (a.t) P.txt(c, a.t, (xa + xb) / 2, y - (a.under ? -lift - 20 : lift + 18), a.s ?? 20, { face: 'strong', col: a.col ?? 'ink' }); }
    for (const f of S.flags ?? []) { const fx = X(f.i) + cw / 2, y = gy + 36; P.line(c, fx, y, fx, y + 14, { col: f.col ?? 'ink', lw: 2.4 }); P.head(c, fx, y, -Math.PI / 2, { col: f.col ?? 'ink', lw: 2.4, hs: 8 }); P.txt(c, f.t, fx, y + 30, 18, { face: 'strong', col: f.col ?? 'ink' }); }
    for (const d of S.drops ?? []) P.arrow(c, d.x, d.y, X(d.i) + cw / 2, top - 6, { col: d.col ?? 'ink', lw: 2.2, dash: d.dash, a: d.al ?? 1 });
    for (const n of S.notes ?? []) P.txt(c, n.t, n.x, n.y, n.s ?? 18, { col: n.col ?? 'ink', align: n.align ?? 'center', face: n.face ?? 'label' });
  }, D / 2 + 1);
  g.add(card); g.userData.sc = { card };
  return g;
}
function update(o, p, ch, x) { DS.reprint(o.userData.sc.card, { k: 1 }); }
