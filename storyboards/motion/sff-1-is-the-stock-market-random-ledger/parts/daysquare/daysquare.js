// Days stacked into a square: the swing grows as its side.
function draw(c, p, ch, x) {
  const a = clamp(chv(ch.in, 1)); if (a <= 0) return;
  const S = p.side || 440, n = Math.max(1, chv(ch.n, 252)), N = Math.round(n), cols = Math.ceil(Math.sqrt(n) - 1e-6), cell = S / cols, x0 = -S / 2, y0 = -S / 2, rows = Math.ceil(N / cols), g = Math.max(1, cell * .08);
  c.save(); c.globalAlpha *= clamp(a * 2);
  for (let i = 0; i < Math.ceil(n - 1e-6); i++) { const cx = i % cols, cy = Math.floor(i / cols), f = eout(clamp(n - i)), s = (cell - g) * f; c.fillStyle = cy === 0 ? P.cobalt : P.slate; c.fillRect(x0 + cx * cell + (cell - g - s) / 2, y0 + cy * cell + (cell - g - s) / 2, s, s); }
  caps(c, N.toLocaleString('en-US') + (N === 1 ? ' day' : ' days'), x0, y0 + rows * cell + 30, { size: 28, w: 700, col: P.slateDeep });
  const sd = Math.sqrt(N), txt = Math.abs(sd - Math.round(sd)) < 1e-6 ? String(Math.round(sd)) : '≈' + Math.round(sd);
  c.fillStyle = P.cobalt; c.fillRect(x0, y0 - 22, cols * cell - g, 8);
  put(c, txt, x0 + (cols * cell - g) / 2, y0 - 78, GROT(p.size || 92, 700), { col: P.cobalt, align: 'center' });
  if (p.sideName) caps(c, p.sideName, x0 + (cols * cell - g) / 2 + textW(c, txt, GROT(p.size || 92, 700)) / 2 + 18, y0 - 66, { size: 22, w: 700, col: P.cobalt });
  c.restore();
}

// ink: its drawing is printed on the page of Ledger's world (scripts/ledger/world3d.js)
function build(p, x) { return ldStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { ldPlay(o, p, ch, x); }
