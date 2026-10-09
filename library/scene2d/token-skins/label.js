{
  version: 1,
  // Words on a plate: a chip, a tag with a notch, a callout with a pointer, or a heading set large.
  measure(i) {
    const big = i.params.kind === 'heading', size = big ? 44 : 22, w = textWidth((big ? FD : FM)(size, big ? 800 : 500), labelText(i.params.text || ' ')) + (big ? 20 : 44), h = big ? 64 : 52;
    return bodyMeasure(w, h, 0, { anchors: { pointer: [0, h / 2 + 30] } });
  },
  draw(c, i) {
    const k = i.params.kind || 'chip', big = k === 'heading', size = big ? 44 : 22, t = labelText(i.params.text || '');
    const w = textWidth((big ? FD : FM)(size, big ? 800 : 500), t) + (big ? 20 : 44), h = big ? 64 : 52, active = stateOf(i) === 'active';
    reveal(c, i, [-w / 2, -h / 2, w, h]);
    if (big) { caption(c, i.params.text, 0, 0, { size, mono: false, weight: 800, raw: true, col: active ? P.accent : P.ink }); return; }
    surface(c, cc => { if (k === 'tag') { cc.beginPath(); cc.moveTo(-w / 2 + 16, -h / 2); cc.lineTo(w / 2, -h / 2); cc.lineTo(w / 2, h / 2); cc.lineTo(-w / 2 + 16, h / 2); cc.lineTo(-w / 2, 0); cc.closePath(); } else shape(cc, -w / 2, -h / 2, w, h, k === 'chip' ? h / 2 : T.radius); }, { tone: active ? P.accent : null, highlight: i.highlight, fill: P.ink });
    if (k === 'callout') { c.strokeStyle = P.ink; c.lineWidth = T.stroke; c.beginPath(); c.moveTo(0, h / 2); c.lineTo(0, h / 2 + 30); c.stroke(); c.beginPath(); c.arc(0, h / 2 + 30, 4, 0, Math.PI * 2); c.fillStyle = P.ink; c.fill(); }
    caption(c, i.params.text, 0, 1, { size, col: T.surface === 'line' ? P.accent : T.surface === 'paper' ? P.ind : P.ind });
  }
}
