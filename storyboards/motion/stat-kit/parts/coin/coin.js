// A flat coin: a disc, a darker ring, a pale sign.
function _coin(c, r, tn, glyph, tilt, squash, back) {
  const col = tone(tn), deep = P[tn + 'Deep'] || P.inkSoft, lite = pale(tn), ky = 1 - .68 * clamp(tilt), kx = Math.max(.06, Math.abs(squash)), th = r * .2 * clamp(tilt);
  c.save();
  if (th > .5) { c.fillStyle = deep; c.beginPath(); c.ellipse(0, th, r * kx, r * ky, 0, 0, Math.PI * 2); c.fill(); c.fillRect(-r * kx, 0, 2 * r * kx, th); }
  c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, r * kx, r * ky, 0, 0, Math.PI * 2); c.fill();
  c.strokeStyle = deep; c.lineWidth = Math.max(2, r * .07); c.beginPath(); c.ellipse(0, 0, r * .76 * kx, r * .76 * ky, 0, 0, Math.PI * 2); c.stroke();
  const g = squash < 0 && back ? back : glyph;
  if (kx > .25 && g) { c.scale(kx, ky); put(c, g, 0, r * .06, GROT(r * 1.05, 700), { col: lite, align: 'center' }); }
  c.restore();
}
function draw(c, p, ch, x) {
  const a = clamp(chv(ch.in, 1)); if (a <= 0) return;
  const r = (p.r || 58) * (.6 + .4 * over(a)), f = clamp(chv(ch.fall, 1)), dy = -520 * (1 - f) * (1 - f), sq = Math.cos(chv(ch.flip, 0) * Math.PI * 2);
  c.save(); c.translate(0, dy); c.rotate((p.turn || 0) * Math.PI / 180); c.globalAlpha *= clamp(a * 3);
  if (f < 1 && f > 0) { c.save(); c.rotate(-Math.PI / 2); speed(c, -r - 10, 0, 50 + 70 * (1 - f), tone(p.tone || 'cobalt'), clamp((1 - f) * 3), 3, r * .42); c.restore(); }
  _coin(c, r, p.tone || 'cobalt', p.glyph === undefined ? '$' : p.glyph, p.tilt || 0, sq, p.back || '');
  c.restore();
}
