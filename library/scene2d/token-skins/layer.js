{
  version: 1,
  // One slab of a stack: a thick plate with its name; depth stacks it back.
  measure(i) { return bodyMeasure(620, 84, 0); },
  draw(c, i) {
    const w = 620, h = 84, d = 22, s = stateOf(i);
    if (s === 'dim') c.globalAlpha *= 0.35;
    reveal(c, i, [-w / 2, -h / 2 - d, w + d, h + d]);
    c.fillStyle = P.dim; c.beginPath(); c.moveTo(-w / 2, -h / 2); c.lineTo(-w / 2 + d, -h / 2 - d); c.lineTo(w / 2 + d, -h / 2 - d); c.lineTo(w / 2 + d, h / 2 - d); c.lineTo(w / 2, h / 2); c.lineTo(w / 2, -h / 2); c.closePath(); c.fill();
    c.strokeStyle = P.ink; c.lineWidth = T.stroke; c.stroke();
    surface(c, cc => shape(cc, -w / 2, -h / 2, w, h, Math.min(T.radius, 4)), { tone: toneOf(s), highlight: i.highlight });
    caption(c, i.params.label, 0, 0, { size: 22, max: w - 40, col: onSurface() });
  }
}
