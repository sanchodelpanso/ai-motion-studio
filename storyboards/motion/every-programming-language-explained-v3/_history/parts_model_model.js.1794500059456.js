// The recommendation model, a flat drawing: a grid of small weights (squares in shades), a stream of like dots flowing
// into it from the left; as the dots pass, a few weights shift tint. flow 0 → 1: the stream; learn 0 → 1: how many
// weights have shifted; fire over 0.5: every weight lit at once (the field of GPU blocks working).
function build(p) {
  const cols = 14, rows = 9, W = 170, D = 96, g = new THREE.Group();
  const draw = (c, cw, cd, s) => {
    c.fillStyle = P.card; rr(c, 0, 0, cw, cd, 3); c.fill(); c.strokeStyle = P.ink; c.lineWidth = .6; rr(c, .3, .3, cw - .6, cd - .6, 3); c.stroke();
    txt(c, 'RECOMMENDATION MODEL', 6, 9, 5.4, { font: 'cond', weight: 800, col: P.inkSoft, track: .06 });
    const r = rng(9), gx = 34, gy = 16, cs = (cw - gx - 8) / cols, rs = (cd - gy - 6) / rows;
    for (let i = 0; i < cols; i++) for (let k = 0; k < rows; k++) {
      const v = r(), shifted = r() < s.learn * .35;
      c.fillStyle = s.fire ? P.signal : shifted ? P.signalSoft : `rgba(44,46,51,${.12 + v * .5})`;
      c.fillRect(gx + i * cs + .5, gy + k * rs + .5, cs - 1.2, rs - 1.2);
    }
    // the stream of likes
    for (let i = 0; i < 9; i++) { const t = (s.flow * 3 + i / 9) % 1, x = 4 + t * (gx - 6), y = gy + 6 + (i * 7) % (cd - gy - 14); if (s.flow > 0) { c.fillStyle = P.signal; c.beginPath(); c.arc(x, y, 1.6, 0, 7); c.fill(); } }
  };
  const m = card(W, D, draw, { ppu: 16, state: {} }); g.add(m); g.userData = { print: m.userData.print };
  return g;
}
function update(g, p, ch) { reink(g.userData.print, { flow: Math.round(Math.max(0, ch.flow ?? 0) * 30) / 30, learn: Math.round(Math.max(0, Math.min(1, ch.learn ?? 0)) * 20) / 20, fire: (ch.fire ?? 0) > .5 }); }
