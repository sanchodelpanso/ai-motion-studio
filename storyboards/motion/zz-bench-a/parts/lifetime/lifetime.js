// Why a stale note is refused: two bars on a time line, the block's life and the note's; the note's runs past the end
// of its block, that part red, and the compiler's words under it. grow 0 → 1: the bars draw; refuse over 0.5: the
// overrun turns red and the message shows.
function build(p) {
  const W = 200, D = 62, g = new THREE.Group();
  const draw = (c, cw, cd, s) => {
    c.fillStyle = P.card; rr(c, 0, 0, cw, cd, 3); c.fill();
    const x0 = 46, end = x0 + 90 * Math.min(1, s.grow * 1.6), nEnd = x0 + 130 * s.grow;
    txt(c, 'BLOCK', 6, 15, 6.4, { font: 'cond', weight: 800, col: P.inkSoft }); txt(c, 'NOTE', 6, 31, 6.4, { font: 'cond', weight: 800, col: P.inkSoft });
    c.fillStyle = P.ink; c.fillRect(x0, 9, end - x0, 7);
    c.fillStyle = P.ink; c.fillRect(x0, 25, Math.min(nEnd, x0 + 90) - x0, 7);
    if (nEnd > x0 + 90) { c.fillStyle = s.refuse ? P.wrong : P.inkSoft; c.fillRect(x0 + 90, 25, nEnd - x0 - 90, 7); }
    c.strokeStyle = P.inkFaint; c.setLineDash([2, 2]); c.beginPath(); c.moveTo(x0 + 90, 4); c.lineTo(x0 + 90, 38); c.stroke(); c.setLineDash([]);
    if (s.refuse) txt(c, 'borrowed value does not live long enough', 6, 52, 8, { font: 'mono', weight: 600, col: P.wrong, max: cw - 12 });
  };
  const m = card(W, D, draw, { ppu: 16, state: {} }); g.add(m); g.userData = { print: m.userData.print };
  return g;
}
function update(g, p, ch) { reink(g.userData.print, { grow: Math.round(Math.max(0, Math.min(1, ch.grow ?? 1)) * 30) / 30, refuse: (ch.refuse ?? 0) > .5 }); }
