{
  version: 1,
  // Holds other things: a panel with its title, the contents laid out inside by staging.
  measure(i) { return bodyMeasure(1200, 600, 0, { anchors: { inside: [0, 30] } }); },
  draw(c, i) {
    const w = 1200, h = 600, x = -w / 2, y = -h / 2;
    reveal(c, i, [x, y, w, h]);
    const s = stateOf(i);
    surface(c, cc => shape(cc, x, y, w, h, T.radius + 4), { highlight: i.highlight, fill: P.bg });
    // full: the inside filled in the look's shading; open: the lid raised off the top, the gap showing.
    if (s === 'full') { c.save(); shape(c, x + 16, y + 80, w - 32, h - 96); c.fillStyle = T.texture === 'none' ? P.dim : texture(T.texture === 'grain' ? 'halftone' : T.texture, { col: P.ink, gap: 8, density: 0.35, lw: 1.5 }); c.globalAlpha *= 0.6; c.fill(); c.restore(); }
    if (s === 'open') { c.fillStyle = P.bg; c.fillRect(x + w * 0.2, y - 4, w * 0.6, 10); surface(c, cc => shape(cc, x + w * 0.18, y - 46, w * 0.64, 22, 6), {}); }
    if (i.params.title) { caption(c, i.params.title, x + 32, y + 40, { align: 'left', size: 28, mono: false, weight: 800, raw: !T.labels.brackets }); c.strokeStyle = P.ink; c.lineWidth = Math.max(1, T.stroke - 1); c.beginPath(); c.moveTo(x + 32, y + 64); c.lineTo(x + w - 32, y + 64); c.stroke(); }
  }
}
