{
  version: 1,
  // Ordered items in slots: a row of cells, each holding the item in it (an item between two slots is mid-hop).
  // A slot's "compared" tones the cell; an item's state marks it.
  measure(i) {
    const n = Math.max(1, typeof i.params.capacity === 'number' && i.params.capacity > (i.params.items || []).length ? i.params.capacity : (i.params.items || []).length), cw = 110, w = n * cw, h = 110;
    return bodyMeasure(w, h, 36, { anchors: { start: [-w / 2, 0], end: [w / 2, 0] }, parts: { slot: [-w / 2, -h / 2, w, h], item: [-w / 2, -h / 2, w, h] } });
  },
  draw(c, i) {
    const items = i.params.items || [], n = Math.max(1, typeof i.params.capacity === 'number' && i.params.capacity > items.length ? i.params.capacity : items.length);
    const cw = 110, w = n * cw, h = 110, x0 = -w / 2;
    reveal(c, i, [x0, -h / 2, w, h + 40]);
    for (let k = 0; k < n; k++) {
      surface(c, cc => shape(cc, x0 + k * cw + 6, -h / 2, cw - 12, h), { tone: partState(i, `slot[${k}]`) === 'compared' ? toneOf('compared') : null });
      caption(c, k, x0 + k * cw + cw / 2, h / 2 + 22, { size: 15, raw: true, col: P.muted });
    }
    items.forEach((it, k) => {
      const at = typeof i.params['slotOf:' + it.id] === 'number' ? i.params['slotOf:' + it.id] : k, frac = at - Math.floor(at);
      const own = i.parts && i.parts[`item[${it.id}]`]; if (own && own.opacity <= 0.01) return;
      c.save(); if (own) c.globalAlpha *= own.opacity;
      const x = x0 + (at + 0.5) * cw, y = -Math.sin(Math.PI * frac) * 70, done = partState(i, `item[${it.id}]`) === 'sorted';
      if (done) { c.fillStyle = P.ink; shape(c, x - cw / 2 + 14, y - h / 2 + 8, cw - 28, h - 16); c.fill(); }
      caption(c, it.label || it.value, x, y, { size: 34, raw: true, mono: false, weight: 800, col: done ? P.ind : P.ink, max: cw - 24 });
      if (own && own.highlight > 0.01) { c.strokeStyle = P.accent; c.lineWidth = 3; c.setLineDash([6, 5]); shape(c, x - cw / 2 + 2, y - h / 2 - 4, cw - 4, h + 8); c.stroke(); c.setLineDash([]); }
      c.restore();
    });
  }
}
