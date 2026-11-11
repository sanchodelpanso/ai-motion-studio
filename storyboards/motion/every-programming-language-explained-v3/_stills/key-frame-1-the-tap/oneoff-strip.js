// The frame strip: time as evenly spaced ticks printed on the paper, one per picture drawn; a missing tick is a dropped
// frame. n ticks across w; shown: how many are drawn so far (from the left); drop: [index, …] of ticks missing (red
// gaps) when drops over 0.5; ok over 0.5: every tick drawn green. A small label FRAMES at its left.
function build(p) {
  const n = Number(p.n) || 24, w = Number(p.w) || 140, d = 16, g = new THREE.Group();
  const m = ink(w, d, (c, cw, cd, s) => {
    txt(c, 'FRAMES', 0, cd * .62, 4.2, { font: 'cond', weight: 800, col: P.inkSoft, track: .08 });
    const x0 = 22, step = (cw - x0 - 2) / n;
    c.fillStyle = P.inkFaint; c.fillRect(x0, cd * .5 - .2, cw - x0 - 2, .4);
    for (let i = 0; i < n; i++) {
      const x = x0 + i * step + step / 2, dropped = s.drops && (p.drop || []).includes(i);
      if (i >= s.shown) continue;
      if (dropped) { c.strokeStyle = P.wrong; c.lineWidth = .6; c.strokeRect(x - step * .3, cd * .2, step * .6, cd * .6); continue; }
      c.fillStyle = s.ok ? P.right : P.ink; c.fillRect(x - step * .18, cd * .2, step * .36, cd * .6);
    }
  }, { ppu: 16, state: {} });
  m.position.y = .05; g.add(m); g.userData = { m };
  return g;
}
function update(g, p, ch) { reink(g.userData.m, { shown: Math.round(ch.shown ?? (Number(p.n) || 24)), drops: (ch.drops ?? 0) > .5, ok: (ch.ok ?? 0) > .5 }); }
