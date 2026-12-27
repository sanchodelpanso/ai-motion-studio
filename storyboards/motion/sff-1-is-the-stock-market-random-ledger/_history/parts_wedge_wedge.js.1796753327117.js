// The dark ground as a wedge with a diagonal edge, sweeping in from the right.
function draw(c, p, ch, x) {
  const a = clamp(chv(ch.in, 1)); if (a <= 0) return;
  const w = p.w || 1600, h = p.h || 900, x0 = -w / 2, y0 = -h / 2, e = eio(a), slide = w * 1.1 * (1 - e), xt = x0 + w * chv(p.head, 0) + slide, xb = x0 + w * chv(p.foot, .55) + slide;
  c.save(); c.beginPath(); c.rect(x0, y0, w, h); c.clip();
  c.beginPath(); c.moveTo(xt, y0); c.lineTo(x0 + w + 2, y0); c.lineTo(x0 + w + 2, y0 + h); c.lineTo(xb, y0 + h); c.closePath(); c.clip();
  ground(c, x0, y0, w, h, { night: 1 });
  c.restore();
}
