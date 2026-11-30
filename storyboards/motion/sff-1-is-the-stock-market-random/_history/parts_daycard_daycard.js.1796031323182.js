// One day as a card: a crimson-edged slip with the date in caps and the day's fall large in crimson.
function draw(c, p, ch, x) {
  const a = eout(clamp(ch.in || 0)); if (a <= 0) return;
  const w = p.w || 600, h = p.h || 190, cr = P.crimson;
  c.save(); c.globalAlpha *= a; c.translate(0, (1 - a) * 16);
  slip(c, 0, 0, w, h, {});
  c.strokeStyle = cr; c.lineWidth = 2; c.strokeRect(-w / 2 + 1, -h / 2 + 1, w - 2, h - 2);
  caps(c, p.date || 'Monday · 19 Oct 1987', -w / 2 + 28, -h / 2 + 38, { size: 18, col: P.ink, track: 3, w: 700 });
  const f = eout(clamp(ch.fig || 0));
  if (f > 0) { num(c, p.value || '−22.6%', -w / 2 + 26, 22, { size: 76, col: cr, align: 'left', w: 600, a: f }); caps(c, p.sub || 'in one day', w / 2 - 28, 30, { size: 18, col: cr, align: 'right', track: 3, w: 700, a: f }); }
  c.restore();
}
