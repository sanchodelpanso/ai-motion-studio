// The bell's right tail beyond +3σ, magnified on a card: the curve almost flat on the axis, the sliver beyond 3σ filled crimson.
function draw(c, p, ch, x) {
  const a = eout(clamp(ch.in || 0)); if (a <= 0) return;
  const w = 360, h = 200, z0 = 2.4, z1 = 4.4, X = z => -w / 2 + 24 + (z - z0) / (z1 - z0) * (w - 48), base = h / 2 - 38, Y = z => base - npdf(z) / npdf(z0) * (h - 90);
  const to = Array.isArray(p.to) ? p.to : null, cr = P.crimson, cob = P.cobalt;
  c.save(); c.globalAlpha *= a;
  if (to) rule(c, -w / 2, h / 2, to[0], to[1], { col: P.muted, lw: 1.2, p: a });
  slip(c, 0, 0, w, h, {});
  caps(c, 'The tail, magnified', -w / 2 + 18, -h / 2 + 24, { size: 14, col: P.muted, track: 2.5, w: 700 });
  rule(c, X(z0), base, X(z1), base, { col: P.muted, lw: 1.2 });
  const fl = eout(clamp(ch.fill || 0));
  if (fl > 0) { c.save(); c.globalAlpha *= fl; c.beginPath(); c.moveTo(X(3), base); for (let z = 3; z <= z1 + 1e-9; z += .02) c.lineTo(X(z), Y(z)); c.lineTo(X(z1), base); c.closePath(); c.fillStyle = cr; c.globalAlpha *= .85; c.fill(); c.restore(); }
  c.save(); c.strokeStyle = cob; c.lineWidth = 3; c.beginPath(); for (let z = z0; z <= z1 + 1e-9; z += .02) z === z0 ? c.moveTo(X(z), Y(z)) : c.lineTo(X(z), Y(z)); c.stroke(); c.restore();
  rule(c, X(3), base, X(3), base + 8, { col: cob, lw: 2 }); num(c, '+3σ', X(3), base + 22, { size: 16, col: cob, align: 'center', w: 600 });
  rule(c, X(4), base, X(4), base + 8, { col: cob, lw: 2 }); num(c, '+4σ', X(4), base + 22, { size: 16, col: cob, align: 'center', w: 600 });
  c.restore();
}
