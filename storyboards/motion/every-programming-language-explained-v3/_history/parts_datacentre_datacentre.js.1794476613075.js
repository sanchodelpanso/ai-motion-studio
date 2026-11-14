// The data centre, far away: a flat ink inset on the paper (never an object): a framed panel headed DATA CENTRE with a
// row of server racks drawn in ink, their lights small dots; the antenna's dotted line arrives at its left edge. lit
// 0 → 1: its racks' lights wake (orange where the like is, the rest ink).
function build(p) {
  const w = Number(p.w) || 120, d = Number(p.d) || 80, g = new THREE.Group();
  const draw = (c, cw, cd, s) => {
    c.fillStyle = P.card; rr(c, 0, 0, cw, cd, 3); c.fill();
    c.strokeStyle = P.ink; c.lineWidth = .7; rr(c, .5, .5, cw - 1, cd - 1, 3); c.stroke();
    txt(c, 'DATA CENTRE', 6, 13, 9, { font: 'cond', weight: 700, col: P.ink, track: .06 });
    c.fillStyle = P.ink; c.fillRect(6, 17, cw - 12, .5);
    const n = 5, rw = (cw - 12 - (n - 1) * 4) / n, top = 24, rh = cd - top - 8;
    for (let i = 0; i < n; i++) {
      const x = 6 + i * (rw + 4);
      c.fillStyle = '#e9e5db'; c.fillRect(x, top, rw, rh); c.strokeStyle = P.ink; c.lineWidth = .6; c.strokeRect(x, top, rw, rh);
      for (let k = 0; k < 7; k++) {
        const y = top + 3 + k * (rh - 6) / 7;
        c.strokeStyle = P.inkSoft; c.lineWidth = .35; c.strokeRect(x + 2, y, rw - 4, (rh - 6) / 7 - 1.4);
        c.fillStyle = s.lit && i === 1 && k === 2 ? P.signal : P.inkSoft;
        c.beginPath(); c.arc(x + rw - 4, y + ((rh - 6) / 7 - 1.4) / 2, .8, 0, Math.PI * 2); c.fill();
      }
    }
  };
  const m = ink(w, d, draw, { ppu: 16, state: { lit: false } }); m.position.y = .04; g.add(m);
  g.userData = { m };
  return g;
}
function update(g, p, ch) { reink(g.userData.m, { lit: (ch.lit ?? 0) > .5 }); }
