{
  version: 1,
  // A paper panel on a halftone offset shadow, a teal rule under its title.
  measure(i) {
    const w = 1200, h = 600;
    return { layout: [-w / 2, -h / 2, w, h], ink: [-w / 2, -h / 2, w + 12, h + 12],
      anchors: { center: [0, 0], top: [0, -h / 2], bottom: [0, h / 2], left: [-w / 2, 0], right: [w / 2, 0], inside: [0, 30] }, parts: {} };
  },
  draw(c, i) {
    const w = 1200, h = 600, x = -w / 2, y = -h / 2;
    c.fillStyle = texture('halftone', { col: P.ink, gap: 7, density: 0.35 }); rr(c, x + 12, y + 12, w, h, 8); c.fill();
    c.fillStyle = P.bg; rr(c, x, y, w, h, 8); c.fill();
    c.strokeStyle = P.ink; c.lineWidth = 3 + 2 * i.highlight; rr(c, x, y, w, h, 8); c.stroke();
    if (i.params.title) { c.fillStyle = P.ink; c.font = FD(30, 800); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText(String(i.params.title), x + 32, y + 52); c.lineWidth = 2; c.beginPath(); c.moveTo(x + 32, y + 66); c.lineTo(x + w - 32, y + 66); c.stroke(); }
  }
}
