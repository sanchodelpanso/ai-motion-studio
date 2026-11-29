// The cobalt signature sphere: matte ceramic, lit from the upper left, on the floor with its contact shadow and reflection.
function _spBall(c, r, spin) {
  const g = c.createRadialGradient(-r * .38, -r * .42, r * .08, -r * .1, -r * .05, r * 1.08);
  g.addColorStop(0, '#6E95CC'); g.addColorStop(.28, '#3566A8'); g.addColorStop(.62, P.cobalt); g.addColorStop(1, '#0C2140');
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fill();
  // bounced warm light from the floor along the lower rim
  const b = c.createRadialGradient(r * .15, r * .95, r * .1, r * .1, r * .7, r * .75);
  b.addColorStop(0, 'rgba(236,220,196,.32)'); b.addColorStop(1, 'rgba(236,220,196,0)');
  c.fillStyle = b; c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fill();
  // a faint matte sheen band that turns as it rolls
  c.save(); c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.clip();
  c.rotate(spin * Math.PI * 2); c.strokeStyle = 'rgba(255,255,255,.035)'; c.lineWidth = r * .22; c.beginPath(); c.ellipse(0, 0, r * .95, r * .3, 0, 0, Math.PI * 2); c.stroke();
  c.restore();
}
function draw(c, p, ch, x) {
  const a = clamp(ch.in || 0); if (a <= 0) return;
  const r = p.r || 70, sq = Math.sin(Math.PI * clamp(ch.settle || 0)) * .04, spin = ch.spin || 0;
  c.save(); c.globalAlpha *= a;
  // contact shadow
  const sh = c.createRadialGradient(0, 0, 2, 0, 0, r * 1.1);
  sh.addColorStop(0, 'rgba(40,34,26,.45)'); sh.addColorStop(.5, 'rgba(40,34,26,.14)'); sh.addColorStop(1, 'rgba(40,34,26,0)');
  c.save(); c.scale(1, .16); c.fillStyle = sh; c.beginPath(); c.arc(r * .12, 0, r * 1.1, 0, Math.PI * 2); c.fill(); c.restore();
  // reflection in the floor
  c.save(); c.globalAlpha *= .08; c.translate(0, r * (1 - sq) * 1.0); c.scale(1 + sq, -(1 - sq)); c.filter = 'blur(3px)'; _spBall(c, r, spin); c.filter = 'none'; c.restore();
  // the ball
  c.save(); c.translate(0, -r * (1 - sq)); c.scale(1 + sq, 1 - sq); _spBall(c, r, spin); c.restore();
  c.restore();
}
