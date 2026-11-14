// The recommendation model, a flat drawing: a grid of small weights (squares in shades), a stream of like dots flowing
// into it from the left; as the dots pass, a few weights shift tint. flow 0 → 1: the stream; learn 0 → 1: how many
// weights have shifted; fire over 0.5: every weight lit at once (the field of GPU blocks working).
function build(p) {
  const cols = 14, rows = 9, W = 170, D = 96, g = new THREE.Group();
  const draw = (c, cw, cd, s) => {
    c.fillStyle = P.card; rr(c, 0, 0, cw, cd, 3); c.fill(); c.strokeStyle = P.ink; c.lineWidth = .6; rr(c, .3, .3, cw - .6, cd - .6, 3); c.stroke();
    txt(c, 'RECOMMENDATION MODEL', 6, 9, 5.4, { font: 'cond', weight: 800, col: P.inkSoft, track: .06 });
    const r = rng(9), gx = 8, gy = 16, cs = (cw - gx - 14) / cols, rs = (cd - gy - 6) / rows;
    // the likes: each enters at the right edge where the line from the table arrives (yours first, larger), runs to a
    // cell of the grid and stays there; the cell it lands on turns orange (the model learning from it)
    const N = 26, T = Math.min(1, s.flow / 3), ex = cw - 2, ey = 25, hit = new Map(), dots = [];
    const rp = rng(31);
    for (let i = 0; i < N; i++) {
      const ci = i === 0 ? 9 : Math.floor(rp() * cols), ki = i === 0 ? 3 : Math.floor(rp() * rows), t0 = i === 0 ? 0 : .06 + (i / N) * .7, dur = .12;
      const u = (T - t0) / dur; if (s.flow <= 0 || u < 0) continue;
      const tx = gx + ci * cs + cs / 2, ty = gy + ki * rs + rs / 2;
      if (u >= 1) { hit.set(ci + ',' + ki, i === 0 ? 2 : 1); continue; }
      const e = u * u * (3 - 2 * u); dots.push([ex + (tx - ex) * e, ey + (ty - ey) * e, i === 0]);
    }
    for (let i = 0; i < cols; i++) for (let k = 0; k < rows; k++) {
      const v = r(), shifted = r() < s.learn * .25, h = hit.get(i + ',' + k);
      c.fillStyle = s.fire ? P.signal : h === 2 ? P.signal : (h || shifted) ? P.signalSoft : `rgba(44,46,51,${.12 + v * .5})`;
      c.fillRect(gx + i * cs + .5, gy + k * rs + .5, cs - 1.2, rs - 1.2);
    }
    for (const [x, y, mine] of dots) { c.fillStyle = P.signal; c.beginPath(); c.arc(x, y, mine ? 2.6 : 1.6, 0, 7); c.fill(); }
  };
  const m = card(W, D, draw, { ppu: 16, state: {} }); g.add(m); g.userData = { print: m.userData.print };
  return g;
}
function update(g, p, ch) { reink(g.userData.print, { flow: Math.round(Math.max(0, ch.flow ?? 0) * 120) / 120, learn: Math.round(Math.max(0, Math.min(1, ch.learn ?? 0)) * 20) / 20, fire: (ch.fire ?? 0) > .5 }); }
