// The match: two rows of eight cells, one tagged FROM C and one FROM C++, set apart on a paper strip, that slide
// together and meet cell for cell in the middle (the same single add, whichever language wrote it). slide 0 → 1;
// ok over 0.5: the rows green and a tick where they meet. bits: the pattern both carry.
function build(p) {
  const bits = String(p.bits || '10001011'), W = 170, D = 70, g = new THREE.Group();
  const draw = (c, cw, cd, s) => {
    c.fillStyle = P.card; rr(c, 0, 0, cw, cd, 3); c.fill();
    // FROM C enters from the left on the upper line, FROM C++ from the right on the lower; they stop one above the other
    const k = eio(s.slide), col = s.ok ? P.right : P.ink, cell = 8, gap = 2, rw = 8 * cell + 7 * gap, x0 = (cw - rw) / 2 - 4;
    [['FROM C', 0], ['FROM C++', 1]].forEach(([tag, i]) => {
      const x = x0 + (i ? 1 : -1) * (1 - k) * 46, y = 16 + i * 28;
      txt(c, tag, x - 4, y + 7, 6.4, { font: 'cond', weight: 800, col: P.inkSoft, align: 'right', track: .08 });
      for (let b = 0; b < 8; b++) { c.fillStyle = bits[b] === '1' ? col : '#dcd9d1'; rr(c, x + b * (cell + gap), y, cell, cell, 1); c.fill(); }
    });
    // you think in objects: a small VIDEO card in the right of the strip, a leader to FROM C++; the chip never finds out: it goes to a dashed outline
    if (s.obj > 0) { c.globalAlpha = s.obj; const gx = cw - 34, gy = 12; c.setLineDash(s.ghost ? [2, 1.6] : []); c.strokeStyle = s.ghost ? P.inkFaint : P.ink; c.lineWidth = .7; rr(c, gx, gy, 28, 34, 2); c.stroke(); c.setLineDash([]);
      if (!s.ghost) { c.fillStyle = P.ink; c.fillRect(gx, gy, 28, 7); txt(c, 'VIDEO', gx + 14, gy + 5.6, 4.6, { font: 'cond', weight: 800, col: P.card, align: 'center' }); ['title', 'channel', 'likes'].forEach((f, i) => txt(c, f, gx + 3, gy + 14 + i * 6.5, 4, { font: 'mono', col: P.ink })); }
      else txt(c, 'VIDEO', gx + 14, gy + 20, 5, { font: 'cond', weight: 800, col: P.inkFaint, align: 'center' });
      c.strokeStyle = P.inkSoft; c.lineWidth = .5; c.beginPath(); c.moveTo(gx, gy + 30); c.lineTo(cw - 50, 48); c.stroke(); c.globalAlpha = 1; }
    if (k > .97) for (let b = 0; b < 8; b++) txt(c, '=', x0 + b * (cell + gap) + cell / 2, 37, 7, { font: 'sans', weight: 800, col: s.ok ? P.right : P.inkSoft, align: 'center' });
  };
  const W2 = W;
  const m = card(W2, D, draw, { ppu: 18, state: {} }); g.add(m);
  g.userData = { print: m.userData.print };
  return g;
}
function update(g, p, ch) { reink(g.userData.print, { obj: Math.round(Math.max(0, Math.min(1, ch.obj ?? 0)) * 10) / 10, ghost: (ch.ghost ?? 0) > .5, slide: Math.round(Math.max(0, Math.min(1, ch.slide ?? 0)) * 30) / 30, ok: (ch.ok ?? 0) > .5 }); }
