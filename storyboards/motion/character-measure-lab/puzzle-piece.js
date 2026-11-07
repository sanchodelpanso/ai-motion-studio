// A puzzle piece traced from the reference video's library (vectors puzzle-*): it pops in as `in` comes in and glows
// as `glow` rises (a piece that fits).
const _PZ = { pink: 'puzzle-pink', blue: 'puzzle-blue', orange: 'puzzle-orange' };
function draw(c, p, ch, x) {
  const k = clamp(ch.in ?? 1, 0, 1), g = clamp(ch.glow ?? 0, 0, 1);
  if (k <= 0) return;
  const h = p.h ?? 90, t = (x.t ?? 0) * (p.idle ?? 1);
  c.save(); c.rotate(Math.sin(t * 1.3 + (p.phase ?? 0)) * .06); c.scale(bout(k), bout(k));
  if (g > 0) { const r = c.createRadialGradient(0, 0, 0, 0, 0, h * .9); r.addColorStop(0, `rgba(255,248,190,${.75 * g})`); r.addColorStop(1, 'rgba(255,248,190,0)'); c.fillStyle = r; c.beginPath(); c.arc(0, 0, h * .9, 0, Math.PI * 2); c.fill(); }
  vec(c, _PZ[p.kind] || _PZ.pink, 0, 0, h);
  c.restore();
}
