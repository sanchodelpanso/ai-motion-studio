{
  version: 1,
  // A cyan diamond with a fine halo: a signal on the wire.
  measure() { return { layout: [-14, -14, 28, 28], ink: [-20, -20, 40, 40], anchors: { center: [0, 0] }, parts: {} }; },
  draw(c) {
    c.strokeStyle = P.accent; c.lineWidth = 1; c.beginPath(); c.arc(0, 0, 18, 0, Math.PI * 2); c.stroke();
    c.fillStyle = P.accent; c.beginPath(); c.moveTo(0, -11); c.lineTo(11, 0); c.lineTo(0, 11); c.lineTo(-11, 0); c.closePath(); c.fill();
  }
}
