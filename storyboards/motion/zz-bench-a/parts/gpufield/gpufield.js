// The data centre full of chips like this one: the GPU block repeated as a tiled field in flat ink, tagged × 10,000.
// fill 0 → 1: the tiles drawn; fire over 0.5: every tile's cells lit at once.
function build(p) {
  const W = 200, D = 110, g = new THREE.Group();
  const draw = (c, cw, cd, s) => {
    c.fillStyle = P.card; rr(c, 0, 0, cw, cd, 3); c.fill(); c.strokeStyle = P.ink; c.lineWidth = .6; rr(c, .3, .3, cw - .6, cd - .6, 3); c.stroke();
    txt(c, 'GPUS IN THE DATA CENTRE', 6, 10, 5.6, { font: 'cond', weight: 800, col: P.inkSoft, track: .06 });
    txt(c, '× 10,000', cw - 6, 11, 9, { font: 'sans', weight: 800, col: P.ink, align: 'right' });
    const cols = 8, rows = 4, tw = (cw - 12) / cols, th = (cd - 20) / rows;
    for (let i = 0; i < cols; i++) for (let k = 0; k < rows; k++) {
      if ((i + k * cols) / (cols * rows) > s.fill) continue;
      const x = 6 + i * tw, y = 16 + k * th;
      c.fillStyle = '#7d8693'; c.fillRect(x + 1, y + 1, tw - 2, th - 2);
      for (let a = 0; a < 5; a++) for (let b = 0; b < 3; b++) { c.fillStyle = s.fire ? P.signal : '#5d6571'; c.fillRect(x + 2.6 + a * (tw - 4) / 5, y + 2.6 + b * (th - 4) / 3, (tw - 4) / 5 - 1, (th - 4) / 3 - 1); }
    }
  };
  const m = ink(W, D, draw, { ppu: 14, state: {} }); m.position.y = .05; g.add(m); g.userData = { m };
  return g;
}
function update(g, p, ch) { reink(g.userData.m, { fill: Math.round(Math.max(0, Math.min(1, ch.fill ?? 1)) * 32) / 32, fire: (ch.fire ?? 0) > .5 }); }
