{
  version: 1,
  // A point in a structure: a box, circle or pill holding its label and value; its state as a tone.
  measure(i) { const w = i.params.shape === 'circle' ? 120 : 170, h = i.params.shape === 'circle' ? 120 : 90; return bodyMeasure(w, h, 0, { parts: { badge: [w / 2 - 30, -h / 2 - 14, 34, 28] } }); },
  draw(c, i) {
    const circle = i.params.shape === 'circle', w = circle ? 120 : 170, h = circle ? 120 : 90, s = stateOf(i);
    if (s === 'dim') c.globalAlpha *= 0.35;
    reveal(c, i, [-w / 2, -h / 2, w, h]);
    surface(c, cc => { if (circle) { cc.beginPath(); cc.arc(0, 0, w / 2, 0, Math.PI * 2); } else shape(cc, -w / 2, -h / 2, w, h, i.params.shape === 'pill' ? h / 2 : T.radius); }, { tone: toneOf(s), highlight: i.highlight });
    const two = i.params.label && i.params.value;
    caption(c, i.params.label, 0, two ? -14 : 0, { max: w - 20, size: 24, raw: true, mono: false, weight: 700, col: onSurface() });
    if (i.params.value) caption(c, i.params.value, 0, two ? 18 : 0, { max: w - 20, size: 20, raw: true, col: onSurface() });
    const b = i.parts && i.parts.badge;
    if (b && b.highlight > 0) { c.fillStyle = P.accent; c.beginPath(); c.arc(w / 2 - 13, -h / 2, 13, 0, Math.PI * 2); c.fill(); }
  }
}
