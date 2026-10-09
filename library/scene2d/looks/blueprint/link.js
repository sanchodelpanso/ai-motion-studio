{
  version: 1,
  // A thin drafted line with end ticks and an arrowhead, drawing on from its start.
  measure() { return { layout: [0, 0, 0, 0], ink: [0, 0, 0, 0], anchors: { center: [0, 0] }, parts: {} }; },
  draw(c, i) {
    const [[x0, y0], [x1, y1]] = i.params.points, p = i.progress, ex = x0 + (x1 - x0) * p, ey = y0 + (y1 - y0) * p;
    const a = Math.atan2(y1 - y0, x1 - x0);
    c.strokeStyle = i.highlight > 0.5 ? P.accent : P.ink; c.lineWidth = 1.5;
    if (i.params.dashed) c.setLineDash([8, 6]);
    c.beginPath(); c.moveTo(x0, y0); c.lineTo(ex, ey); c.stroke(); c.setLineDash([]);
    c.beginPath(); c.arc(x0, y0, 4, 0, Math.PI * 2); c.stroke();
    if (p > 0.98) { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x1 - 14 * Math.cos(a - 0.35), y1 - 14 * Math.sin(a - 0.35)); c.moveTo(x1, y1); c.lineTo(x1 - 14 * Math.cos(a + 0.35), y1 - 14 * Math.sin(a + 0.35)); c.stroke(); }
  }
}
