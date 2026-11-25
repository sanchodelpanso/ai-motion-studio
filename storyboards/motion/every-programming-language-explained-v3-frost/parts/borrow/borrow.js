// Rust's rule drawn on the memory row: lines that borrow it, arriving from the left at the row's edge (the node's
// origin). readers 0 → 1: three thin blue lines (many readers at once), a green tick; writer 0 → 1: one thick orange line
// (exactly one writer), a green tick; blocked over 0.5: while the writer holds, a blue line reaching for the row stops
// short with a red cross; owner over 0.5: an OWNER tag on the row in Core 1's colour.
function build(p) {
  const L = Number(p.len) || 90, g = new THREE.Group();
  const m = ink(L + 40, 70, (c, w, d, s) => {
    const ex = L + 2, ey = d / 2;
    const line = (y0, col, wd, k, stop) => { c.strokeStyle = col; c.lineWidth = wd; c.beginPath(); c.moveTo(2, y0); const x1 = 2 + (stop ? ex * .62 : ex - 2) * k; c.bezierCurveTo(ex * .35, y0, ex * .5, ey + (y0 - ey) * .3, x1, stop ? y0 + (ey - y0) * .55 : ey); c.stroke(); };
    if (s.readers > 0) { [10, ey, d - 10].forEach(y => line(y, P.blue, 1, s.readers)); if (s.readers > .95) txt(c, '✓', ex - 8, 12, 12, { font: 'sans', weight: 800, col: P.right }); }
    if (s.writer > 0) { line(ey + 4, P.signal, 3.2, s.writer); if (s.writer > .95 && !s.blocked) txt(c, '✓', ex - 8, 12, 12, { font: 'sans', weight: 800, col: P.right }); }
    if (s.blocked) { line(8, P.blue, 1, 1, true); const bx = 2 + ex * .62, by = 8 + (ey - 8) * .55; c.strokeStyle = P.wrong; c.lineWidth = 1.6; c.beginPath(); c.moveTo(bx - 4, by - 4); c.lineTo(bx + 4, by + 4); c.moveTo(bx + 4, by - 4); c.lineTo(bx - 4, by + 4); c.stroke(); }
  }, { ppu: 14, state: {} });
  m.position.set(-(L + 40) / 2 + 38, 6.5, 0); g.add(m);
  const tag = card(36, 12, (c, w, d) => { c.fillStyle = P.signal; rr(c, 0, 0, w, d, 2); c.fill(); txt(c, 'OWNER', w / 2, d * .74, 7, { font: 'cond', weight: 800, col: P.crease, align: 'center', track: .1 }); }, { ppu: 20, col: P.signal, side: P.heroSide });
  tag.position.set(110, .2, 13); g.add(tag);
  g.userData = { m, tag };
  return g;
}
function update(g, p, ch) {
  const u = g.userData; u.tag.visible = (ch.owner ?? 0) > .5;
  reink(u.m, { readers: Math.round(Math.max(0, Math.min(1, ch.readers ?? 0)) * 20) / 20, writer: Math.round(Math.max(0, Math.min(1, ch.writer ?? 0)) * 20) / 20, blocked: (ch.blocked ?? 0) > .5 });
}
