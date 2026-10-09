{
  version: 1,
  // Holds other things: a panel with its title, the contents laid out inside by staging.
  measure(i) { return bodyMeasure(1200, 600, 0, { anchors: { inside: [0, 30] } }); },
  draw(c, i) {
    const w = 1200, h = 600, x = -w / 2, y = -h / 2;
    reveal(c, i, [x, y, w, h]);
    surface(c, cc => shape(cc, x, y, w, h, T.radius + 4), { highlight: i.highlight, fill: P.bg, tone: stateOf(i) === 'full' ? null : null });
    if (i.params.title) { caption(c, i.params.title, x + 32, y + 40, { align: 'left', size: 28, mono: false, weight: 800, raw: !T.labels.brackets }); c.strokeStyle = P.ink; c.lineWidth = Math.max(1, T.stroke - 1); c.beginPath(); c.moveTo(x + 32, y + 64); c.lineTo(x + w - 32, y + 64); c.stroke(); }
  }
}
