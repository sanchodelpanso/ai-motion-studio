{
  version: 1,
  // Any object no skin draws yet: a labelled body at its defined size, so it renders and measures at once.
  measure(i) { const [w, h] = i.params.__size || [200, 100]; return bodyMeasure(Math.max(w, 60), Math.max(h, 40), 0); },
  draw(c, i) {
    const [w0, h0] = i.params.__size || [200, 100], w = Math.max(w0, 60), h = Math.max(h0, 40);
    reveal(c, i, [-w / 2, -h / 2, w, h]);
    surface(c, cc => shape(cc, -w / 2, -h / 2, w, h), { tone: toneOf(stateOf(i)), highlight: i.highlight });
    c.setLineDash([6, 6]); c.strokeStyle = P.muted; c.lineWidth = 1; shape(c, -w / 2 + 8, -h / 2 + 8, w - 16, h - 16); c.stroke(); c.setLineDash([]);
    caption(c, i.params.label || i.params.text || i.params.title || i.params.__object, 0, 0, { max: w - 24, size: 22, col: onSurface() });
  }
}
