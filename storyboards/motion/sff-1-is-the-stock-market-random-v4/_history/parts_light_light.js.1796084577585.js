// The sun's light, multiplied over everything under it: put this node last.
function draw(c, p, ch, x) {
  const k = ch.k === undefined ? 1 : ch.k, m = clamp(ch.mix || 0), t = (x && x.t) || 0;
  if (m < 1) deskLight(c, { light: p.light || 'a', k: k * (1 - m), t });
  if (m > 0) deskLight(c, { light: p.to || 'b', k: k * m, t });
}
