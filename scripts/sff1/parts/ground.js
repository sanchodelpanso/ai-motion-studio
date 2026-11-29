// The ground: alabaster comes from the look's background; dark dissolves the obsidian crash mode over it.
function draw(c, p, ch, x) {
  const k = clamp(ch.dark || 0);
  if (k <= 0) return;
  c.save(); c.globalAlpha *= k;
  c.fillStyle = P.obsidian; c.fillRect(-800, -450, 1600, 900);
  const g = c.createRadialGradient(-300, -250, 60, -100, 0, 1100);
  g.addColorStop(0, 'rgba(40,52,76,.35)'); g.addColorStop(1, 'rgba(5,7,12,.35)');
  c.fillStyle = g; c.fillRect(-800, -450, 1600, 900);
  c.strokeStyle = P.obsGrid; c.lineWidth = 1; c.globalAlpha *= .8 * Math.pow(clamp((k - .6) / .4), 2); c.beginPath();
  for (let gx = -760; gx < 800; gx += 80) { c.moveTo(gx + .5, -450); c.lineTo(gx + .5, 450); }
  for (let gy = -400; gy < 450; gy += 80) { c.moveTo(-800, gy + .5); c.lineTo(800, gy + .5); }
  c.stroke();
  c.restore();
}
