// The bell's left foot, magnified: almost flat on the axis at −4σ.
function draw(c, p, ch, x) {
  const a = clamp(ch.in || 0); if (a <= 0) return;
  const e = eout(a), to = Array.isArray(p.to) ? p.to : [88, 520];
  c.save(); c.globalAlpha *= e; c.strokeStyle = P.ink; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, 120); c.lineTo(to[0], to[1]); c.stroke(); c.setLineDash([]); c.beginPath(); c.arc(to[0], to[1], 10, 0, Math.PI * 2); c.strokeStyle = P.inkSoft; c.lineWidth = 1.4; c.stroke(); c.restore();
  c.save(); c.globalAlpha *= clamp(a * 1.6); c.scale(lerp(.9, 1, e), lerp(.9, 1, e));
  slip(c, 0, 0, 360, 240, {});
  caps(c, 'The left foot · magnified', -160, -96, { size: 12, col: P.muted, track: 2 });
  // −5σ … −3.5σ: the curve lies almost flat on the axis
  const X = z => (z + 4.25) * 210, base = 60;
  rule(c, -165, base, 165, base, { col: P.muted, lw: 1.2 });
  c.save(); c.beginPath(); c.moveTo(X(-5.05), base); for (let z = -5.05; z <= -4; z += .02) c.lineTo(X(z), base - npdf(z) * 9000); c.lineTo(X(-4), base); c.closePath(); c.fillStyle = P.cobalt; c.globalAlpha *= .18; c.fill(); c.restore();
  c.save(); c.strokeStyle = P.cobalt; c.lineWidth = 3.5; c.beginPath(); for (let z = -5.05; z <= -3.5; z += .02) { const yy = base - npdf(z) * 9000; z === -5.05 ? c.moveTo(X(z), yy) : c.lineTo(X(z), yy); } c.stroke(); c.restore();
  for (const z of [-5, -4.5, -4, -3.5]) { rule(c, X(z), base, X(z), base + (z === -4 ? 14 : 7), { col: P.cobalt, lw: z === -4 ? 3 : 1.5 }); if (z % 1 === 0) num(c, z + 'σ', X(z), base + 28, { size: 17, col: P.cobalt, align: 'center' }); }
  num(c, 'BEYOND 4σ', X(-4.55), 0, { size: 22, col: P.ink, align: 'center', w: 500 });
  num(c, 'once in 63 years', X(-4.55), 26, { size: 15, col: P.inkSoft, align: 'center' });
  c.restore();
}
