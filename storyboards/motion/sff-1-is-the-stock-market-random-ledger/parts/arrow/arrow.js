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

// ink: its drawing is printed on the page of Ledger's world (scripts/ledger/world3d.js)
function build(p, x) { return ldStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { ldPlay(o, p, ch, x); }
