// Sigma, built: each day's gap from the average as a bar, each bar squared, and the root of their average.
function draw(c, p, ch, x) {
  const a = clamp(chv(ch.in, 1)); if (a <= 0) return;
  const G = Array.isArray(p.gaps) ? p.gaps : [.3, -.5, .8, -.2, 2.4, -1.1], U = p.unit || 90, gap = p.gap || 40, base = (p.h || 330) / 2 - 50;
  const bar = clamp(chv(ch.bar, 1)), sq = clamp(chv(ch.sq, 0)), root = clamp(chv(ch.root, 0)), sides = G.map(g => Math.abs(g) * U), sig = Math.sqrt(G.reduce((s, g) => s + g * g, 0) / G.length);
  const total = sides.reduce((s, v) => s + v, 0) + gap * (G.length - 1) + gap * 2.4 + sig * U;
  let xx = -total / 2;
  c.save(); c.globalAlpha *= clamp(a * 2);
  hrule(c, -total / 2 - 14, total / 2 + 14, base, { col: P.ink, lw: 2.5, p: eout(a) });
  G.forEach((g, i) => {
    const s = sides[i], q = eout(seq(bar, i, G.length, .4)), e = eio(seq(sq, i, G.length, .5)), big = Math.abs(g) >= 2, col = big ? P.crimson : P.slate, bwid = lerp(Math.min(s, 12), s, e);
    if (q > 0) {
      c.fillStyle = big ? col : mixc(col, P.slatePale, e * .8); c.fillRect(xx, base - s * q, bwid, s * q);
      if (e > 0) { c.strokeStyle = col; c.lineWidth = 3; c.strokeRect(xx, base - s * q, bwid, s * q); }
      c.fillStyle = col; c.fillRect(xx - 3, base - s * q, 6, s * q);
      mono(c, e > .5 ? (g * g).toFixed(2) : (g > 0 ? '+' : '−') + Math.abs(g).toFixed(1) + '%', xx + (e > .5 ? s / 2 : 0), base + 30, { size: 26, w: 700, align: 'center', col: big ? P.crimson : P.ink, a: q });
    }
    xx += s + gap;
  });
  if (root > 0) { const s = sig * U * eout(root), rx = xx + gap * 1.4; c.fillStyle = P.cobaltPale; c.fillRect(rx, base - s, s, s); c.strokeStyle = P.cobalt; c.lineWidth = 3; c.strokeRect(rx, base - s, s, s); c.fillStyle = P.cobalt; c.fillRect(rx, base - 5, s, 10);
    put(c, '√', rx - gap * .9, base - sig * U * .5, GROT(54, 700), { col: P.ink, align: 'center', a: root }); mono(c, 'σ = ' + sig.toFixed(2) + '%', rx + s / 2, base + 44, { size: 30, w: 700, align: 'center', col: P.cobalt, a: root }); }
  c.restore();
}

// ink: its drawing is printed on the page of Ledger's world (scripts/ledger/world3d.js)
function build(p, x) { return ldStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { ldPlay(o, p, ch, x); }
