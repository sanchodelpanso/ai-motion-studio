// The bell's left foot, magnified: almost flat on the axis at −4σ.
function draw(c, p, ch, x) {
  const a = clamp(ch.in || 0); if (a <= 0) return;
  const e = eout(a), to = Array.isArray(p.to) ? p.to : [88, 520];
  c.save(); c.globalAlpha *= e; c.strokeStyle = P.faint; c.lineWidth = 1; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(0, 120); c.lineTo(to[0], to[1]); c.stroke(); c.setLineDash([]); c.beginPath(); c.arc(to[0], to[1], 10, 0, Math.PI * 2); c.strokeStyle = P.inkSoft; c.lineWidth = 1.4; c.stroke(); c.restore();
  c.save(); c.globalAlpha *= clamp(a * 1.6); c.scale(lerp(.9, 1, e), lerp(.9, 1, e));
  slip(c, 0, 0, 360, 240, {});
  caps(c, 'The left foot · magnified', -160, -96, { size: 12, col: P.muted, track: 2 });
  // −5σ … −3σ, the curve 200× taller
  const X = z => (z + 4) * 150, base = 60;
  rule(c, -165, base, 165, base, { col: P.muted, lw: 1.2 });
  c.save(); c.strokeStyle = P.cobalt; c.lineWidth = 3.5; c.beginPath(); for (let z = -5.1; z <= -2.9; z += .02) { const yy = base - npdf(z) * 2600; z === -5.1 ? c.moveTo(X(z), yy) : c.lineTo(X(z), yy); } c.stroke(); c.restore();
  for (const z of [-5, -4, -3]) { rule(c, X(z), base, X(z), base + 8, { col: P.cobalt, lw: 2 }); num(c, z + 'σ', X(z), base + 24, { size: 16, col: P.cobalt, align: 'center' }); }
  caps(c, 'Beyond 4σ', X(-4.55), -20, { size: 16, col: P.ink, align: 'center', track: 2, w: 700 });
  c.restore();
}
