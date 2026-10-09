{
  version: 1,
  // A line between two anchors in the look's weight: dashed or not, an arrowhead when directed, its label midway.
  // Drawn only for links (which give it its two ends as points); active is accent and heavier, dim is faded.
  measure() { return { layout: [0, 0, 0, 0], ink: [0, 0, 0, 0], anchors: { center: [0, 0] }, parts: {} }; },
  draw(c, i) {
    if (!Array.isArray(i.params.points) || i.params.points.length < 2) return;
    if (stateOf(i) === 'dim') c.globalAlpha *= 0.3;
    const [[x0, y0], [x1, y1]] = i.params.points, p = i.progress, ex = x0 + (x1 - x0) * p, ey = y0 + (y1 - y0) * p, a = Math.atan2(y1 - y0, x1 - x0);
    const active = i.highlight > 0.5 || stateOf(i) === 'active';
    c.strokeStyle = active ? P.accent : P.ink; c.lineWidth = (T.stroke * (i.params.weight || 1) + 1) * (active ? 1.8 : 1); c.lineCap = 'round';
    if (i.params.dashed) c.setLineDash([10, 8]);
    c.beginPath(); c.moveTo(x0, y0); c.lineTo(ex, ey); c.stroke(); c.setLineDash([]);
    if (i.params.directed !== false && p > 0.98) { c.fillStyle = c.strokeStyle; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x1 - 16 * Math.cos(a - 0.4), y1 - 16 * Math.sin(a - 0.4)); c.lineTo(x1 - 16 * Math.cos(a + 0.4), y1 - 16 * Math.sin(a + 0.4)); c.closePath(); c.fill(); }
    if (i.params.label && p > 0.5) { const mx = (x0 + x1) / 2, my = (y0 + y1) / 2; c.fillStyle = P.bg; const tw = textWidth(FM(17, 500), labelText(i.params.label)) + 14; c.fillRect(mx - tw / 2, my - 13, tw, 26); caption(c, i.params.label, mx, my, { size: 17 }); }
  }
}
