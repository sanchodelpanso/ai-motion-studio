// Crimson spikes hanging from a line, in bunches.
function draw(c, p, ch, x) {
  const a = clamp(chv(ch.in, 1)); if (a <= 0) return;
  const w = p.w || 700, h = p.h || 380, x0 = -w / 2, top = -h / 2 + 62, bot = h / 2 - 46, at = Array.isArray(p.at) ? p.at : [], d = clamp(chv(ch.draw, 1)), lvl = top + (bot - top) * .58;
  if (p.title) caps(c, p.title, 0, -h / 2 + 22, { size: 26, w: 500, align: 'center', a });
  at.forEach((u, i) => {
    const q = eout(seq(d, i, at.length, .3)); if (q <= 0) return;
    const depth = (bot - top) * (.38 + hash(p.seed || 2, i) * .6) * q, bw = 9 + hash(p.seed || 2, i + 20) * 12, xx = x0 + 30 + (w - 60) * u;
    c.save(); c.fillStyle = P.crimson; c.beginPath(); c.moveTo(xx - bw, top); c.lineTo(xx + bw, top); c.lineTo(xx + bw * .12, top + depth); c.lineTo(xx - bw * .12, top + depth); c.closePath(); c.fill(); c.restore();
  });
  hrule(c, x0 + 30, x0 + w - 30, top, { col: P.ink, lw: 3.5, p: eout(a) });
  hrule(c, x0 + 30, x0 + w - 30, lvl, { col: P.ink, lw: 2.5, dash: [10, 8], p: eout(a) });
  if (p.level) mono(c, p.level, x0 + 22, lvl, { size: 24, align: 'right', a });
  if (p.from) mono(c, p.from, x0 + 30, bot + 26, { size: 24, a });
  if (p.to) mono(c, p.to, x0 + w - 30, bot + 26, { size: 24, align: 'right', a });
}

// ink: its drawing is printed on the page of Ledger's world (scripts/ledger/world3d.js)
function build(p, x) { return ldStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { ldPlay(o, p, ch, x); }
