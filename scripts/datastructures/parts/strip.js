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
