{
  version: 1,
  // A teal plate with paper mono type, printed slightly off-register over pink.
  measure(i) { const w = textWidth(FM(28, 500), String(i.params.text)) + 44, h = 60;
    return { layout: [-w / 2, -h / 2, w, h], ink: [-w / 2, -h / 2, w + 6, h + 6], anchors: { center: [0, 0], left: [-w / 2, 0], right: [w / 2, 0], top: [0, -h / 2], bottom: [0, h / 2] }, parts: {} }; },
  draw(c, i) {
    c.font = FM(28, 500); const w = c.measureText(String(i.params.text)).width + 44, h = 60;
    c.fillStyle = P.accent; rr(c, -w / 2 + 5, -h / 2 + 5, w, h, 6); c.fill();
    c.fillStyle = P.ink; rr(c, -w / 2, -h / 2, w, h, 6); c.fill();
    c.fillStyle = P.bg; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(i.params.text), 0, 1);
  }
}
