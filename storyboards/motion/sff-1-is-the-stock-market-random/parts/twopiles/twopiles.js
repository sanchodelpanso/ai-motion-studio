// CALM against ROUGH: two piles with one middle, one narrow, one wide.
function _tpPile(c, cx, base, sig, peak, a) {
  if (a <= 0) return; const bw = 14;
  c.save(); c.globalAlpha *= a; c.strokeStyle = P.stoneDark; c.lineWidth = 2; c.fillStyle = P.stoneLight; c.beginPath(); c.moveTo(cx - 9 * bw, base);
  for (let b = -9; b < 9; b++) { const z = (b + .5) * bw / sig, h = peak * Math.exp(-z * z / 2) * eout(a); c.lineTo(cx + b * bw, base - h); c.lineTo(cx + (b + 1) * bw, base - h); }
  c.lineTo(cx + 9 * bw, base); c.globalAlpha *= .9; c.fill(); c.stroke(); c.restore();
  rule(c, cx - 9 * bw - 6, base, cx + 9 * bw + 6, base, { col: P.muted, lw: 1 });
}
function draw(c, p, ch, x) {
  const o = 1 - eio(clamp(ch.out || 0)); if (o <= 0) return;
  c.save(); c.globalAlpha *= o;
  const ca = clamp(ch.calm || 0), ra = clamp(ch.rough || 0), tk = eout(clamp(ch.tick || 0));
  _tpPile(c, -150, 80, 22, 150, ca); caps(c, 'Calm', -150, 112, { size: 17, col: P.inkSoft, align: 'center', track: 4, w: 700, a: ca });
  _tpPile(c, 150, 80, 60, 70, ra); caps(c, 'Rough', 150, 112, { size: 17, col: P.inkSoft, align: 'center', track: 4, w: 700, a: ra });
  if (tk > 0) { const tx = 150 - 8.5 * 14; c.save(); c.globalAlpha *= tk; c.fillStyle = P.crimson; c.fillRect(tx - 6, 80 - 22, 12, 22); c.restore(); rule(c, tx, 50, tx, 20, { col: P.crimson, lw: 1.5, p: tk }); caps(c, 'A day that hurts', tx - 4, 8, { size: 13, col: P.crimson, track: 1.5, a: tk }); }
  c.restore();
}
