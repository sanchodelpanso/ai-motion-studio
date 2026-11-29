// A small card naming the bell curve.
function draw(c, p, ch, x) {
  const a = clamp(ch.in || 0); if (a <= 0) return;
  c.save(); c.globalAlpha *= clamp(a * 1.6); c.translate(0, (1 - eout(a)) * 18);
  slip(c, 0, 0, 340, 200, {});
  const dr = clamp(ch.draw || 0);
  if (dr > 0) { c.save(); c.strokeStyle = P.cobalt; c.lineWidth = 3.5; c.beginPath(); for (let u = -3; u <= lerp(-3, 3, dr) + 1e-9; u += .05) { const X = u * 46, Y = 40 - 110 * Math.exp(-u * u / 2); u === -3 ? c.moveTo(X, Y) : c.lineTo(X, Y); } c.stroke(); c.restore(); rule(c, -150, 42, 150, 42, { col: P.faint, lw: 1 }); }
  caps(c, 'Normal distribution', 0, 66, { size: 15, col: P.cobalt, align: 'center', track: 2.5, w: 700, a: clamp(ch.name || 0) });
  caps(c, 'The bell curve', 0, 86, { size: 13, col: P.inkSoft, align: 'center', track: 2.5, a: clamp(ch.name || 0) });
  c.restore();
}
