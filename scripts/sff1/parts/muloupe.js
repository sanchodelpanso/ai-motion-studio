// The average, magnified: 0% and μ a hundred px apart, the small lean to the right made visible.
function draw(c, p, ch, x) {
  const a = clamp(ch.in || 0); if (a <= 0) return;
  const e = eout(a), to = Array.isArray(p.to) ? p.to : [0, 400], k = 100 / MU, X = v => -150 + v * k;
  c.save(); c.globalAlpha *= e; c.strokeStyle = P.faint; c.lineWidth = 1; c.setLineDash([4, 4]);
  c.beginPath(); c.moveTo(X(0), 85); c.lineTo(to[0] - 2, to[1]); c.moveTo(X(MU), 85); c.lineTo(to[0] + 2, to[1]); c.stroke(); c.restore();
  c.save(); c.globalAlpha *= clamp(a * 1.6); c.scale(lerp(.9, 1, e), lerp(.9, 1, e));   // its two lines come with the card, not before it
  slip(c, 0, 0, 480, 170, { a: clamp(a * 1.6) });
  caps(c, 'Magnified ×1,000', -222, -64, { size: 12, col: P.muted, track: 2, a: clamp(a * 1.6) });
  rule(c, -220, 40, 220, 40, { col: P.muted, lw: 1.2, p: e });
  rule(c, X(0), 40, X(0), -40, { col: P.ink, lw: 2, p: e }); num(c, '0%', X(0), 60, { size: 18, col: P.ink, align: 'center', a: e });
  rule(c, X(MU), 40, X(MU), -50, { col: P.cobalt, lw: 3, p: e }); sym(c, 'μ', X(MU), -56, { size: 26, col: P.cobalt, align: 'center', a: e });
  const ar = eout(clamp(ch.arrow || 0));
  if (ar > 0) { arrow(c, X(0) + 3, -6, X(0) + 3 + (X(MU) - X(0) - 8) * ar, -6, 1, { col: P.cobalt, lw: 3, head: true }); num(c, '+0.04%', X(MU) + 20, -6, { size: 26, col: P.cobalt, align: 'left', w: 500, a: ar }); }
  c.restore();
}
