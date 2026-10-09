{
  version: 1,
  // Bars on a baseline, one per item, standing in the slot the item occupies (slotOf:<id>, animated: between two
  // slots an item is mid-hop, the taller hopping higher). A slot's "compared" colours the bar in it; an item's
  // "sorted" marks it done; an item's highlight rings it.
  measure(i) {
    const w = 1100, h = 420;
    return { layout: [-w / 2, -h / 2, w, h], ink: [-w / 2 - 10, -h / 2 - 90, w + 20, h + 130],
      anchors: { center: [0, 0], top: [0, -h / 2], bottom: [0, h / 2], left: [-w / 2, 0], right: [w / 2, 0], start: [-w / 2, h / 2], end: [w / 2, h / 2] },
      parts: { slot: [-w / 2, -h / 2, w, h], item: [-w / 2, -h / 2, w, h] } };
  },
  draw(c, i) {
    const items = i.params.items || [], n = Math.max(1, typeof i.params.capacity === 'number' && i.params.capacity > items.length ? i.params.capacity : items.length);
    const w = 1100, h = 420, sw = w / n, base = h / 2 - 40, top = -h / 2 + 30;
    const max = Math.max(1, ...items.map(it => Number(it.value) || 0));
    if (i.progress < 1) { c.beginPath(); c.rect(-w / 2 - 20, -h / 2 - 100, (w + 40) * i.progress, h + 160); c.clip(); }
    c.strokeStyle = P.ink; c.lineWidth = 3; c.beginPath(); c.moveTo(-w / 2, base); c.lineTo(w / 2, base); c.stroke();
    const part = name => (i.parts && i.parts[name]) || null;
    const stateOf = name => { const p = part(name); return p && p.state ? (p.state.mix < 0.5 ? p.state.from : p.state.to) : null; };
    items.forEach((it, k) => {
      const at = typeof i.params['slotOf:' + it.id] === 'number' ? i.params['slotOf:' + it.id] : k;
      const near = Math.round(at), frac = at - Math.floor(at), value = Number(it.value) || 0;
      const bh = (base - top) * (value / max), lift = Math.sin(Math.PI * frac) * (30 + 60 * value / max);
      const x = -w / 2 + (at + 0.5) * sw, bw = sw * 0.62, y = base - bh - lift;
      const own = part('item[' + it.id + ']'), alpha = own ? own.opacity : 1;
      if (alpha <= 0.01) return;
      c.save(); c.globalAlpha *= alpha;
      const compared = stateOf('slot[' + near + ']') === 'compared' && frac < 0.01, sorted = stateOf('item[' + it.id + ']') === 'sorted';
      c.fillStyle = compared ? P.accent : sorted ? P.ink : P.bg2;
      rr(c, x - bw / 2, y, bw, bh, 4); c.fill();
      c.strokeStyle = P.ink; c.lineWidth = 3 + (own ? own.highlight * 3 : 0); rr(c, x - bw / 2, y, bw, bh, 4); c.stroke();
      if (own && own.highlight > 0.01) { c.strokeStyle = P.accent; c.lineWidth = 3; c.setLineDash([6, 5]); rr(c, x - bw / 2 - 8, y - 8, bw + 16, bh + 16, 8); c.stroke(); c.setLineDash([]); }
      c.fillStyle = sorted && !compared ? P.bg : P.ink; c.font = FM(20, 500); c.textAlign = 'center'; c.textBaseline = 'bottom';
      c.fillText(String(it.value), x, y - 10);
      c.restore();
    });
  }
}
