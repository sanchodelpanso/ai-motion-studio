// The three-day worked example: prices become returns, each step lifting off as a tile.
function _ssTile(c, x, y, t, col, a) { if (a <= 0) return; c.save(); c.globalAlpha *= a; c.fillStyle = P.slip; c.fillRect(x - 62, y - 24, 124, 48); c.strokeStyle = col; c.lineWidth = 1.5; c.strokeRect(x - 61.5, y - 23.5, 123, 47); c.restore(); num(c, t, x, y + 1, { size: 26, col, align: 'center', a }); }
function draw(c, p, ch, x) {
  const a = clamp(ch.in || 0); if (a <= 0) return;
  const e = eout(a); c.save(); c.translate(0, (1 - e) * 30);
  slip(c, 0, 0, 720, 420, { a: clamp(a * 1.6) });
  const Y = v => 120 - (v - 1000) * 14, X = [-230, 0, 230], pts = [[X[0], Y(1000), '1,000'], [X[1], Y(1010), '1,010'], [X[2], Y(1005), '1,005']];
  caps(c, 'By what percent did the price change?', 0, -176, { size: 19, col: P.ink, align: 'center', track: 3, w: 700, a: clamp(a * 1.6) });
  caps(c, 'A made-up example · closing prices', -330, 186, { size: 12, col: P.muted, track: 2, a: clamp(a * 1.6) });
  const s1 = clamp(ch.step1 || 0), s2 = clamp(ch.step2 || 0), lb = clamp(ch.label || 0);
  const seg1 = eout(clamp(s1 * 2)), seg2 = eout(clamp(s2 * 2));
  c.save(); c.strokeStyle = P.stoneDark; c.lineWidth = 2.4; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  if (seg1 > 0) c.lineTo(lerp(pts[0][0], pts[1][0], seg1), lerp(pts[0][1], pts[1][1], seg1));
  c.stroke(); if (seg2 > 0) { c.beginPath(); c.moveTo(pts[1][0], pts[1][1]); c.lineTo(lerp(pts[1][0], pts[2][0], seg2), lerp(pts[1][1], pts[2][1], seg2)); c.stroke(); }
  c.restore();
  const shown = [clamp(a * 1.6), seg1 >= 1 ? 1 : 0, seg2 >= 1 ? 1 : 0];
  pts.forEach(([px, py, t], i) => { if (shown[i] > 0) { dot(c, px, py, 6, { fill: P.stoneDark, shadow: false, a: shown[i] }); num(c, t, px, py + 32, { size: 22, col: P.ink, align: 'center', a: shown[i] }); } });
  // the tiles lift off their steps
  const lift1 = eout(clamp(s1 * 2 - 1)), lift2 = eout(clamp(s2 * 2 - 1));
  _ssTile(c, -115, lerp((pts[0][1] + pts[1][1]) / 2, -95, lift1), '+1.0%', P.stoneDark, lift1);
  _ssTile(c, 115, lerp((pts[1][1] + pts[2][1]) / 2, -95, lift2), '−0.5%', P.stoneDark, lift2);
  if (lb > 0) { rule(c, -177, -128, 177, -128, { col: P.ink, lw: 1.2, p: eout(lb) }); caps(c, 'Daily return', 0, -146, { size: 18, col: P.ink, align: 'center', track: 4, a: clamp(lb * 2 - .5) }); }
  c.restore();
}
