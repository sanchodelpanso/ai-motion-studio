// A crowd of traders: slate dots that turn to crimson down-arrows, the selling spreading from one corner.
function draw(c, p, ch, x) {
  const a = clamp(chv(ch.in, 1)); if (a <= 0) return;
  const nx = Math.round(p.cols || 16), ny = Math.round(p.rows || 8), g = p.pitch || 64, r = g * .27, s = clamp(chv(ch.sell, 0)), si = chv(p.seedCol, 0), sj = chv(p.seedRow, 0), you = chv(p.you, -1);
  const maxd = Math.max(Math.hypot(si, sj), Math.hypot(nx - 1 - si, sj), Math.hypot(si, ny - 1 - sj), Math.hypot(nx - 1 - si, ny - 1 - sj));
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i, q = over(seq(a, i + j, nx + ny - 1, .3)); if (q <= 0) continue;
    const xx = (i - (nx - 1) / 2) * g, yy = (j - (ny - 1) / 2) * g, d = Math.hypot(i - si, j - sj) / maxd * .8 + hash(9, k) * .12, t = clamp((s * 1.06 - d) / .1);
    if (k === you) ring(c, xx, yy, r * 1.75, P.ink, 3);
    if (t <= 0) disc(c, xx, yy, r * q, P.slate);
    else { const e = eout(t), R2 = r * (1 + .25 * e), dy = g * .1 * e; c.save(); c.fillStyle = P.crimson; c.beginPath(); c.moveTo(xx - R2, yy - R2 * lerp(1, .7, e) + dy); c.quadraticCurveTo(xx, yy - R2 * lerp(2, .7, e) + dy, xx + R2, yy - R2 * lerp(1, .7, e) + dy); c.lineTo(xx + R2 * lerp(1, .05, e), yy + R2 + dy); c.lineTo(xx - R2 * lerp(1, .05, e), yy + R2 + dy); c.closePath(); c.fill(); c.restore(); }
  }
}

// ink: its drawing is printed on the page of Ledger's world (scripts/ledger/world3d.js)
function build(p, x) { return ldStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { ldPlay(o, p, ch, x); }
