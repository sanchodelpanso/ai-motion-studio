{
  version: 1,
  // A thick teal pipe with a paper core, drawing on from its start.
  measure() { return { layout: [0, 0, 0, 0], ink: [0, 0, 0, 0], anchors: { center: [0, 0] }, parts: {} }; },
  draw(c, i) {
    const [[x0, y0], [x1, y1]] = i.params.points, p = i.progress, ex = x0 + (x1 - x0) * p, ey = y0 + (y1 - y0) * p;
    c.lineCap = 'round';
    c.strokeStyle = i.highlight > 0.5 ? P.accent : P.ink; c.lineWidth = 12; c.beginPath(); c.moveTo(x0, y0); c.lineTo(ex, ey); c.stroke();
    c.strokeStyle = P.bg; c.lineWidth = 4; if (i.params.dashed) c.setLineDash([10, 10]); c.beginPath(); c.moveTo(x0, y0); c.lineTo(ex, ey); c.stroke(); c.setLineDash([]);
  }
}
