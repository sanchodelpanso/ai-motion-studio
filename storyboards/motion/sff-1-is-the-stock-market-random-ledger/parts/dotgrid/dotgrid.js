// A population as a grid of dots, some marked.
function draw(c, p, ch, x) {
  const a = clamp(chv(ch.in, 1)); if (a <= 0) return;
  const nx = Math.round(p.cols || 10), ny = Math.round(p.rows || 10), g = p.pitch || 60, r = g * .3, col = tone(p.tone || 'cobalt'), m = clamp(chv(ch.mark, 1));
  const S = new Set(Array.isArray(p.solid) ? p.solid : []), Hh = new Set(Array.isArray(p.hollow) ? p.hollow : []);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i, q = over(seq(a, i + j, nx + ny - 1, .3)); if (q <= 0) continue;
    const xx = (i - (nx - 1) / 2) * g, yy = (j - (ny - 1) / 2) * g, mq = seq(m, (i + (ny - j)) % 7, 7, .5);
    if (S.has(k) && mq > 0) disc(c, xx, yy, r * q, mixc(col, P.crimson, mq));
    else if (Hh.has(k) && mq > 0) { if (mq < 1) disc(c, xx, yy, r * q * (1 - mq), col); ring(c, xx, yy, r * q * .86, mixc(col, P.crimson, mq), 4.5); }
    else disc(c, xx, yy, r * q, col);
  }
}

// ink: its drawing is printed on the page of Ledger's world (scripts/ledger/world3d.js)
function build(p, x) { return ldStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { ldPlay(o, p, ch, x); }
