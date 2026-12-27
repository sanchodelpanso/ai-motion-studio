// A stack of flat coins that grows as coins land.
function draw(c, p, ch, x) {
  const a = clamp(chv(ch.in, 1)); if (a <= 0) return;
  const r = p.r || 74, tn = p.tone || 'cobalt', col = tone(tn), deep = P[tn + 'Deep'] || P.inkSoft, lite = pale(tn), ky = .32, th = r * .26, n = Math.max(0, Math.min(p.max || 8, chv(ch.n, p.max || 8))) * a;
  const full = Math.floor(n + 1e-6), part = n - full;
  c.save(); c.translate(0, 150);
  for (let i = 0; i <= full; i++) {
    const falling = i === full; if (falling && part <= 0) break;
    const drop = falling ? -420 * (1 - part) * (1 - part) : 0, sx = (hash(i, 3) - .5) * r * .12, y = -i * th + drop;
    c.save(); c.translate(sx, y); if (falling) c.globalAlpha *= clamp(part * 4);
    c.fillStyle = deep; c.beginPath(); c.ellipse(0, 0, r, r * ky, 0, 0, Math.PI * 2); c.fill(); c.fillRect(-r, -th, 2 * r, th);
    c.strokeStyle = lite; c.lineWidth = 2; c.beginPath(); c.ellipse(0, -th * .5, r, r * ky, 0, .12, Math.PI - .12); c.stroke();
    c.fillStyle = col; c.beginPath(); c.ellipse(0, -th, r, r * ky, 0, 0, Math.PI * 2); c.fill();
    if (i >= full - 1 || falling) { c.strokeStyle = deep; c.lineWidth = 4; c.beginPath(); c.ellipse(0, -th, r * .74, r * ky * .74, 0, 0, Math.PI * 2); c.stroke(); c.save(); c.translate(0, -th); c.scale(1, ky); put(c, p.glyph === undefined ? '€' : p.glyph, 0, r * .06, GROT(r * 1.0, 700), { col: lite, align: 'center' }); c.restore(); }
    c.restore();
  }
  c.restore();
}

// ink: its drawing is printed on the page of Ledger's world (scripts/ledger/world3d.js)
function build(p, x) { return ldStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { ldPlay(o, p, ch, x); }
