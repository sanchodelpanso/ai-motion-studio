// A slip of falls drawn to scale: one crimson bar a row.
function draw(c, p, ch, x) {
  const a = clamp(ch.in || 0); if (a <= 0) return;
  const rows = Array.isArray(p.rows) ? p.rows : [], w = p.w || 460, rh = p.rh || 44, h = (p.title ? 62 : 28) + rows.length * rh + 14, e = eout(a);
  c.save(); c.translate(0, (1 - e) * 26);
  slip(c, 0, 0, w, h, { a: clamp(a * 1.6) });
  const x0 = -w / 2 + 24, lab = 138, bx = x0 + lab, bw = w - 48 - lab - 96;
  let y = -h / 2 + 22;
  if (p.title) { caps(c, p.title, x0, y + 8, { size: 15, col: P.muted, track: 2.5, a: clamp(a * 1.6) }); y += 40; }
  const g = ch.grow == null ? 99 : ch.grow;
  rows.forEach((r, i) => {
    const cy = y + rh / 2, k = eout(clamp(g - i)), L = bw * Math.min(1, Math.abs(r[1]) / (p.max || 25)) * k;
    caps(c, r[0], x0, cy, { size: 15, col: P.inkSoft, track: 1.5, a: clamp(a * 1.6) });
    if (L > 0) { c.fillStyle = P.crimson; c.globalAlpha = clamp(a * 1.6); c.fillRect(bx, cy - rh * .26, L, rh * .52); c.globalAlpha = 1; }
    if (k > .6) num(c, r[2] != null ? r[2] : sgn(r[1], 1), bx + L + 12, cy, { size: 22, col: P.crimson, align: 'left', a: clamp((k - .6) / .4) * clamp(a * 1.6) });
    y += rh;
  });
  c.restore();
}
