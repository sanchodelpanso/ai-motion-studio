// The frame strip: time as evenly spaced ticks printed on the paper, one per picture drawn; a missing tick is a dropped
// frame. n ticks across w; shown: how many are drawn so far (from the left); drop: [index, …] of ticks missing (red
// gaps) when drops over 0.5; ok over 0.5: every tick drawn green. A small label FRAMES at its left.
function build(p) {
  const n = Number(p.n) || 24, w = Number(p.w) || 140, d = 18, g = new THREE.Group();
  const m = ink(w, d, (c, cw, cd, s) => {
    const right = p.label === 'right', lx = right ? cw - 24 : 0;
    txt(c, '60 FRAMES', lx, cd * .44, 4.6, { font: 'cond', weight: 800, col: P.inkSoft, track: .06 }); txt(c, 'A SECOND', lx, cd * .82, 4.6, { font: 'cond', weight: 800, col: P.inkSoft, track: .06 });
    const x0 = right ? 2 : 26, step = (cw - 28) / n;
    c.fillStyle = P.inkFaint; c.fillRect(x0, cd * .5 - .2, cw - 28, .4);
    for (let i = 0; i < n; i++) {
      const x = x0 + i * step + step / 2, dropped = s.drops && (p.drop || []).includes(i);
      if (i >= s.shown) continue;
      if (s.crawl && i >= (s.crawl >= 2 ? s.crawl : 2)) { c.strokeStyle = P.wrong; c.lineWidth = .5; c.beginPath(); c.arc(x, cd * .5, step * .32, 0, 7); c.stroke(); continue; }
      if (dropped) { c.strokeStyle = P.wrong; c.lineWidth = .7; c.beginPath(); c.ellipse(x + step * .5 * ((p.drop || []).indexOf(i) === 0 ? 1 : -1), cd * .5, step * 1.1, cd * .42, 0, 0, 7); c.stroke(); continue; }
      c.fillStyle = s.ok ? P.right : P.ink; c.fillRect(x - step * .18, cd * .2, step * .36, cd * .6);
    }
    // the collector's walk, a bar over the ticks it holds up
    if (s.bar > 0) { const bx = x0 + (Number(p.barAt) || 10) * step; c.fillStyle = 'rgba(110,113,120,.35)'; c.fillRect(bx, cd * .1, step * 2.2 * s.bar, cd * .8); const gx = bx + step * 1.1 * s.bar; c.fillStyle = P.card; rr(c, gx - 6.5, cd * .5 - 4.2, 13, 8.4, 1.5); c.fill(); txt(c, 'GC', gx, cd * .5 + 2.3, 6.4, { font: 'cond', weight: 800, col: s.drops ? P.wrong : P.ink, align: 'center' }); }
  }, { ppu: 16, state: {} });
  m.position.y = .05; g.add(m); g.userData = { m };
  return g;
}
function update(g, p, ch) { reink(g.userData.m, { crawl: (ch.crawl ?? 0) > .5 ? Math.max(1, Math.round(ch.crawl)) : 0, bar: Math.round(Math.max(0, Math.min(1, ch.bar ?? 0)) * 20) / 20, shown: Math.round(ch.shown ?? (Number(p.n) || 24)), drops: (ch.drops ?? 0) > .5, ok: (ch.ok ?? 0) > .5 }); }
