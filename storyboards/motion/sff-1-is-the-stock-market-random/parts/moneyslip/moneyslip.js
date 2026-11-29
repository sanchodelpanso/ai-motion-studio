// Sigma in money: $10,000 × 0.92% = $92, about ±$90 on an ordinary day.
function draw(c, p, ch, x) {
  const a = clamp(ch.in || 0); if (a <= 0) return;
  const e = eout(a), v = Math.round(92 * eio(clamp(ch.count || 0)));
  c.save(); c.translate(0, (1 - e) * 20); c.globalAlpha *= clamp(a * 1.6);
  slip(c, 0, 0, 460, 120, {});
  num(c, '$10,000 × 0.92% =', 54, -18, { size: 24, col: P.ink, align: 'right' });
  num(c, '$' + v, 68, -18, { size: 32, col: P.cobalt, align: 'left', w: 500 });
  caps(c, 'An ordinary day:  about ±$90', 0, 30, { size: 17, col: P.inkSoft, align: 'center', track: 2.5, w: 700, a: clamp(ch.sub == null ? 0 : ch.sub) });
  c.restore();
}
