// A short thick arrow, drawn on from its tail. Origin: its middle.
function draw(c, p, ch, x) {
  const a = clamp(chv(ch.in, 1)); if (a <= 0) return;
  const len = p.len || 110, lw = p.w || 12, col = tone(p.tone || 'cobalt', p.night === 'yes'), ang = { up: -Math.PI / 2, down: Math.PI / 2, left: Math.PI, right: 0 }[p.dir || 'up'], e = eout(a), head = lw * 2.6;
  c.save(); c.rotate(ang);
  const tipX = -len / 2 + len * e;
  if (tipX - head * .7 > -len / 2) { c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'butt'; c.beginPath(); c.moveTo(-len / 2, 0); c.lineTo(tipX - head * .7, 0); c.stroke(); }
  arrowHead(c, tipX, 0, 0, head, col);
  c.restore();
}
