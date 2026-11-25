// A podium card: the most used languages on its steps, Python on the first, with one small line under it (the index
// and month). on 0 → 1: the steps rise.
function build(p) {
  const W = 120, D = 86, g = new THREE.Group();
  const draw = (c, cw, cd, s) => {
    c.fillStyle = P.card; rr(c, 0, 0, cw, cd, 3); c.fill();
    const base = cd - 16, steps = [[44, 32, 'python-logo', '1'], [6, 22, 'c-logo', '2'], [82, 14, 'c-logo-2', '3']];
    for (const [x, h, lg, n] of steps) { const hh = h * s.on; c.fillStyle = n === '1' ? P.signal : P.inkSoft; c.fillRect(x, base - hh, 32, hh); if (s.on > .9) { logo(c, lg, x + 4, base - hh - 26, 24, 24); txt(c, n, x + 16, base - 4, 10, { font: 'sans', weight: 800, col: P.crease, align: 'center' }); } }
    txt(c, 'TIOBE INDEX · NOVEMBER 2026', cw / 2, cd - 4, 5.4, { font: 'cond', weight: 800, col: P.inkSoft, align: 'center', track: .06 });
  };
  const m = card(W, D, draw, { ppu: 16, state: {} }); g.add(m); g.userData = { print: m.userData.print };
  return g;
}
function update(g, p, ch) { reink(g.userData.print, { on: Math.round(Math.max(0, Math.min(1, ch.on ?? 1)) * 30) / 30 }); }
