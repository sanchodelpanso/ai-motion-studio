// A cobalt hairline drawn along a path, with an optional label over its first run: two numbers that are the same measurement.
function draw(c, p, ch, x) {
  const pr = eio(clamp(ch.p || 0)), out = 1 - eio(clamp(ch.out || 0)); if (pr <= 0 || out <= 0) return;
  const pts = Array.isArray(p.pts) && p.pts.length > 1 ? p.pts : [[0, 0], [100, 0]], col = P.cobalt;
  let tot = 0; for (let i = 1; i < pts.length; i++) tot += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  let rem = tot * pr; c.save(); c.globalAlpha *= out; c.strokeStyle = col; c.lineWidth = 1.8; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length && rem > 0; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]), f = Math.min(1, rem / d); c.lineTo(lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f)); rem -= d; }
  c.stroke(); c.restore();
  const s0 = pts[0], s1 = pts[pts.length - 1];
  if (p.label) { const m = pts.length > 2 ? [(pts[0][0] + pts[1][0]) / 2, pts[0][1] - 16] : [(s0[0] + s1[0]) / 2, s0[1] - 16]; caps(c, p.label, m[0], m[1], { size: 15, col, align: 'center', track: 2.5, w: 700, a: out * clamp(pr * 3 - 2) }); }
}
