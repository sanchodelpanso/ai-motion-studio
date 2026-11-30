// SC 01's monochrome ground: flat chalk, dissolving into the look's alabaster for the sting.
function draw(c, p, ch, x) {
  const k = 1 - eio(clamp(ch.warm || 0)); if (k <= 0) return;
  c.save(); c.globalAlpha *= k; c.fillStyle = P.chalk; c.fillRect(-820, -470, 1640, 940); c.restore();
}