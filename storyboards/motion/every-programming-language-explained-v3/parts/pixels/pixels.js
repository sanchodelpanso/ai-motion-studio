// The display's pixel grid as a flat ink detail: n × n square pixels, the like's thumb drawn in them, filling from the
// bottom as the like animation plays (fill 0 → 1); stamp over 0.5: every pixel of the frame set in one frame (the
// GPU's way), the filled ones orange, a thin green frame round it (ok over 0.5); paint 0 → 1: one core's way, a single
// dot painting the pixels one by one in scan order, far behind.
function build(p) {
  const n = Number(p.n) || 20, cell = Number(p.cell) || 4, w = n * cell + 8, g = new THREE.Group();
  // the thumb as a mask of cells: drawn once into a small grid with the page's own thumb shape
  const mask = [];
  const T = [[0,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0,0,1,1,1,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0,1,1,1,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,1,0,0,0],[0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,0,0],[1,1,1,1,0,0,1,1,1,1,1,1,1,1,1,1,1,1,0,0],[1,1,1,1,0,0,1,1,1,1,1,1,1,1,1,1,1,1,0,0],[1,1,1,1,0,0,1,1,1,1,1,1,1,1,1,1,1,0,0,0],[1,1,1,1,0,0,1,1,1,1,1,1,1,1,1,1,1,0,0,0],[1,1,1,1,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0],[1,1,1,1,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0],[1,1,1,1,0,0,1,1,1,1,1,1,1,1,1,0,0,0,0,0],[1,1,1,1,0,0,1,1,1,1,1,1,1,1,1,0,0,0,0,0],[1,1,1,1,0,0,0,1,1,1,1,1,1,1,0,0,0,0,0,0]];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const ty = y - 2, tx = x; mask.push(ty >= 0 && ty < T.length && T[ty][tx] ? 1 : 0); }
  const draw = (c, cw, cd, s) => {
    c.fillStyle = P.boardSide; rr(c, 0, 0, cw, cd, 2); c.fill();
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const idx = y * n + x, painted = s.paint > 0 && idx < s.paint * n * n, on = mask[idx], filled = (on && (s.stamp || (n - y) / n <= s.fill)) || (painted && on);
      c.fillStyle = filled ? P.signal : on ? '#5a5d63' : P.ink;
      c.fillRect(4 + x * cell + .35, 4 + y * cell + .35, cell - .7, cell - .7);
    }
    if (s.paint > 0 && !s.stamp) { const h = Math.floor(s.paint * n * n), hx = h % n, hy = Math.floor(h / n); c.fillStyle = P.signal; c.beginPath(); c.arc(4 + hx * cell + cell / 2, 4 + hy * cell + cell / 2, cell * .7, 0, 7); c.fill(); }
    if (s.ok) { c.strokeStyle = P.right; c.lineWidth = 1.2; rr(c, .6, .6, cw - 1.2, cd - 1.2, 2); c.stroke(); }
  };
  const m = card(w, w, draw, { ppu: 16, state: {}, col: P.boardSide, side: P.boardSide }); g.add(m);
  g.userData = { print: m.userData.print };
  return g;
}
function update(g, p, ch) { reink(g.userData.print, { paint: Math.round(Math.max(0, Math.min(1, ch.paint ?? 0)) * 400) / 400, fill: Math.round(Math.max(0, Math.min(1, ch.fill ?? 0)) * 20) / 20, stamp: (ch.stamp ?? 0) > .5, ok: (ch.ok ?? 0) > .5 }); }
