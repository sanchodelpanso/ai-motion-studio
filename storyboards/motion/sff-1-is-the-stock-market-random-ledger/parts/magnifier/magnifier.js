// A flat magnifying glass.
function draw(c, p, ch, x) {
  const a = clamp(chv(ch.in, 1)); if (a <= 0) return;
  const r = p.r || 170, ang = (p.angle === undefined ? 42 : p.angle) * Math.PI / 180, len = p.handle || 150, lw = r * .095, e = over(a);
  c.save(); c.globalAlpha *= clamp(a * 3); c.rotate((1 - e) * .5); c.scale(.7 + .3 * e, .7 + .3 * e);
  if (p.glass === 'paper') { c.save(); c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.clip(); ground(c, -r, -r, 2 * r, 2 * r); c.restore(); }
  
  const hx = Math.cos(ang), hy = Math.sin(ang);
  c.strokeStyle = P.ink; c.lineCap = 'butt'; c.lineWidth = lw * 1.9; c.beginPath(); c.moveTo(hx * (r + lw * .4), hy * (r + lw * .4)); c.lineTo(hx * (r + len), hy * (r + len)); c.stroke();
  ring(c, 0, 0, r, P.ink, lw);
  c.strokeStyle = alpha(P.paperHi, .9); c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, r - lw * 1.15, -Math.PI * .78, -Math.PI * .42); c.stroke();
  c.restore();
}

// ink: its drawing is printed on the page of Ledger's world (scripts/ledger/world3d.js)
function build(p, x) { return ldStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { ldPlay(o, p, ch, x); }
