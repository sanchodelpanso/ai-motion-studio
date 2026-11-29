// The crimson pin of 19 Oct 1987: lifts off a point, arcs over to its place on the long axis, stands on it, and takes its date.
function draw(c, p, ch, x) {
  const out = 1 - eio(clamp(ch.out || 0)), lf = eout(clamp(ch.lift || 0)); if (lf <= 0 || out <= 0) return;
  const k = clamp(ch.k || 0), cr = role('crimson', k), fy = eio(clamp(ch.fly || 0)), ld = eout(clamp(ch.land || 0));
  const f = Array.isArray(p.from) ? p.from : [1250, 315], t = Array.isArray(p.to) ? p.to : [308, 470], by = p.base || 700;
  const X = lerp(f[0], t[0], fy), Y = lerp(f[1] - 30 * lf, t[1], fy) - Math.sin(Math.PI * fy) * 120;
  c.save(); c.globalAlpha *= out;
  if (ld > 0) { c.strokeStyle = cr; c.lineWidth = 4; c.beginPath(); c.moveTo(t[0], t[1]); c.lineTo(t[0], t[1] + (by - t[1]) * ld); c.stroke(); }
  dot(c, X, Y, 10, { fill: cr, shadow: false, a: lf });
  const dt = eout(clamp(ch.date || 0));
  if (dt > 0) { const lx = t[0] + 26, ly = t[1]; c.save(); c.globalAlpha *= dt; c.strokeStyle = cr; c.lineWidth = 1.4; c.strokeRect(lx - .5, ly - 22.5, 196, 40); c.restore(); caps(c, '19 Oct 1987', lx + 16, ly - 2, { size: 20, col: cr, track: 3.5, w: 700, a: dt }); }
  c.restore();
}
