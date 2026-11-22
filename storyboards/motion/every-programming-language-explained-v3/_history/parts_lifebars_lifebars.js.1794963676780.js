// Lifetimes as bars (2026-11-16 rebuild, chapter 6, scene 26): on a time line, the locker's life and the note's as two
// bars; the note's runs on past the locker's end (a dashed line: freed), and that part turns red when it is refused.
// channels: on 0 → 1; grow 0 → 1 the bars draw left to right; refuse 0 → 1 the overrun turns red, OUTLIVES under it.
const __lbK = { INK: '#26282c', SOFT: '#6f695d', BAR: '#3a3d42', RED: '#e0343f', LANE: '#ece7dc' };
function build(p) {
  const g = new THREE.Group(), U = {};
  U.print = ink(560, 170, (c, W, D, s) => {
    s = s || {}; const a = s.a ?? 1; if (a <= .01) return; c.save(); c.globalAlpha = a;
    const x0 = 130, end = 380, x1 = 520, grow = s.grow || 0, rows = [['LOCKER', 40, end], ['NOTE', 98, x1 - 20]];
    rows.forEach(([nm, y, xe], i) => { txt(c, nm, x0 - 14, y + 13, 17, { font: 'cond', weight: 800, col: __lbK.SOFT, align: 'right', base: 'middle', track: .14 });
      c.fillStyle = __lbK.LANE; rr(c, x0, y, x1 - x0, 26, 6); c.fill();
      const reach = x0 + (xe - x0) * __lbW(grow, i * .15, .85 + i * .15), xs = i ? x0 + 60 : x0;
      if (reach > xs) { c.fillStyle = __lbK.BAR; rr(c, xs, y + 3, Math.min(reach, end) - xs, 20, 5); c.fill(); if (i && reach > end) { c.fillStyle = (s.refuse || 0) > .5 ? __lbK.RED : '#8f8a80'; rr(c, end, y + 3, reach - end, 20, 5); c.fill(); } } });
    c.strokeStyle = __lbK.INK; c.lineWidth = 1.6; c.setLineDash([5, 4]); c.beginPath(); c.moveTo(end, 26); c.lineTo(end, 136); c.stroke(); c.setLineDash([]);
    txt(c, 'FREED', end, 148, 13, { font: 'cond', weight: 800, col: __lbK.SOFT, align: 'center', base: 'middle', track: .2 });
    if ((s.refuse || 0) > .01) { c.globalAlpha = a * s.refuse; txt(c, 'OUTLIVES', (end + x1 - 20) / 2, 140, 15, { font: 'cond', weight: 800, col: __lbK.RED, align: 'center', base: 'middle', track: .14 }); }
    c.restore();
  }, { ppu: 6, state: {} }); U.print.position.y = .06; U.print.material.depthWrite = false; g.add(U.print);
  g.userData = U; return g;
}
function __lbW(v, a, b) { return Math.max(0, Math.min(1, (v - a) / (b - a))); }
function update(g, p, ch) { const on = Math.max(0, Math.min(1, ch.on ?? 1)); g.visible = on > .002; reink(g.userData.print, { a: Math.round(on * 20) / 20, grow: Math.round(Math.max(0, Math.min(1, ch.grow ?? 1)) * 40) / 40, refuse: Math.round(Math.max(0, Math.min(1, ch.refuse ?? 0)) * 20) / 20 }); }
