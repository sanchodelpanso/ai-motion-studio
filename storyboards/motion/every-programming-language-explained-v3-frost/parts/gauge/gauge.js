// A two-bar gauge printed beside the memory table: PROGRAM, and PROGRAM + RUNTIME at about twice its height (the
// runtime's memory hatched). grow 0 → 1: the bars rise.
function build(p) {
  const W = 70, D = 110, g = new THREE.Group();
  const draw = (c, cw, cd, s) => {
    c.fillStyle = P.card; rr(c, 0, 0, cw, cd, 3); c.fill();
    txt(c, 'MEMORY USED', cw / 2, 10, 7.4, { font: 'cond', weight: 800, col: P.inkSoft, align: 'center', track: .08 });
    const base = cd - 16, unit = 36 * s.grow;
    c.fillStyle = P.ink; c.fillRect(10, base - unit, 20, unit);
    c.fillStyle = P.ink; c.fillRect(40, base - unit, 20, unit);
    c.save(); c.beginPath(); c.rect(40, base - unit * 2, 20, unit); c.clip(); c.fillStyle = P.signalSoft; c.fillRect(40, base - unit * 2, 20, unit); c.strokeStyle = P.signal; c.lineWidth = .8; for (let x = 20; x < 90; x += 4) { c.beginPath(); c.moveTo(x, base - unit * 2 - 10); c.lineTo(x - 20, base - unit + 10); c.stroke(); } c.restore();
    c.fillStyle = P.ink; c.fillRect(6, base, cw - 12, .7);
    txt(c, 'PROGRAM', 20, base + 8, 5.8, { font: 'cond', weight: 800, col: P.ink, align: 'center' });
    txt(c, 'PROGRAM', 50, base + 8, 5.8, { font: 'cond', weight: 800, col: P.ink, align: 'center' });
    txt(c, '+ RUNTIME', 50, base + 14.4, 5.8, { font: 'cond', weight: 800, col: P.signal, align: 'center' });
    if (s.grow > .9) txt(c, '×2', 50, base - unit * 2 - 3, 9, { font: 'sans', weight: 800, col: P.ink, align: 'center' });
  };
  const m = card(W, D, draw, { ppu: 18, state: {} }); g.add(m); g.userData = { print: m.userData.print };
  return g;
}
function update(g, p, ch) { reink(g.userData.print, { grow: Math.round(Math.max(0, Math.min(1, ch.grow ?? 1)) * 30) / 30 }); }
