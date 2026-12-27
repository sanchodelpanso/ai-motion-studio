// Counted days as solid bars on a baseline.
function draw(c, p, ch, x) {
  const a = clamp(chv(ch.in, 1)); if (a <= 0) return;
  const w = p.w || 640, h = p.h || 360, span = p.span || 3.3, n = Math.max(3, Math.round(p.bins || 11)), sx = w / 2 / span, base = h / 2 - 44, top = -h / 2 + 12, H0 = base - top;
  const bw = 2 * span * sx * .91 / n, g = clamp(chv(ch.grow, 1)), back = clamp(chv(ch.back, 0)), tails = Math.round(p.tails || 0), col = tone(p.tone || 'slate'), mid = (n - 1) / 2;
  c.save(); c.globalAlpha *= clamp(a * 2); const B = slabs(c, 9);
  for (let i = 0; i < n; i++) {
    const z = (i - mid) * bw / sx, tail = i < tails || i >= n - tails;
    let v = p.shape === 'tail' ? Math.exp(-i / n * 3.4) * (.45 + hash(p.seed || 5, i) * .75) * (i === 2 ? 1.5 : 1) : gauss(z) * (1 + (hash(p.seed || 5, i) - .5) * 2 * (p.rough === undefined ? .12 : p.rough));
    if (tail && p.fat) v += p.fat * (.5 + hash(p.seed || 5, i + 40) * .5);
    const r = eout(p.shape === 'tail' ? seq(g, i, n, .3) : seq(g, Math.abs(i - mid), mid + 1, .45)), bh = Math.max(0, H0 * Math.min(1.02, v) * r);
    if (bh <= 0) continue;
    B.rect((i - mid) * bw - bw * TUNE.bar / 2, base - bh, bw * TUNE.bar, bh, tail ? P.crimson : back > 0 ? mixc(col, pale(p.tone || 'slate'), back) : col);
  }
  c.restore(); c = above(c);
  hrule(c, -w / 2 + 16, w / 2 - 16, base, { col: P.ink, lw: 2.5, p: eout(a) });
  if (p.ticks !== 'none') for (let k = -3; k <= 3; k++) if (Math.abs(k) * sx < w / 2 - 20) mono(c, (k < 0 ? '−' : '') + Math.abs(k), k * sx, base + 26, { size: 22, w: 500, align: 'center', a: seq(a, k + 3, 7, .5) });
}

// ink: its drawing is printed on the page of Ledger's world (scripts/ledger/world3d.js)
function build(p, x) { return ldStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { ldPlay(o, p, ch, x); }
