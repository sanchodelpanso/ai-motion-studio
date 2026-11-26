// Go at the data centre: a stream of like dots arriving at a field of tiny runners (goroutines), each dot picked up by
// its own runner, hundreds at once, printed on the paper. go 0 → 1: the dots arrive in a wave and each runner takes one
// (orange while it carries it, ink once it is done); the Go logo at its corner.
function build(p) {
  const cols = 20, rows = 9, W = 140, D = 78, g = new THREE.Group();
  const draw = (c, cw, cd, s) => {
    c.fillStyle = P.card; rr(c, 0, 0, cw, cd, 3); c.fill(); c.strokeStyle = P.ink; c.lineWidth = .6; rr(c, .3, .3, cw - .6, cd - .6, 3); c.stroke();
    logo(c, 'go-logo', 5, 3, 26, 11); txt(c, 'A RUNNER FOR EVERY LIKE', cw - 5, 11, 5.2, { font: 'cond', weight: 800, col: P.inkSoft, align: 'right', track: .06 });
    const r = rng(11);
    for (let i = 0; i < cols; i++) for (let k = 0; k < rows; k++) {
      const x = 8 + i * ((cw - 16) / (cols - 1)), y = 22 + k * ((cd - 28) / (rows - 1)), at = (i + r() * 6) / (cols + 6);
      const t = s.go - at;
      c.fillStyle = t > .18 ? P.ink : t > 0 ? P.signal : '#cbced3'; c.beginPath(); c.arc(x, y, 1.9, 0, 7); c.fill();
      if (t > -.12 && t <= 0) { c.fillStyle = P.signal; c.beginPath(); c.arc(x - 5 - t * 40, y, 1.1, 0, 7); c.fill(); }
    }
  };
  const m = ink(W, D, draw, { ppu: 16, state: { go: 0 } }); m.position.y = .05; g.add(m); g.userData = { m };
  return g;
}
function update(g, p, ch) { reink(g.userData.m, { go: Math.round(Math.max(0, Math.min(1.3, ch.go ?? 0)) * 40) / 40 }); }
