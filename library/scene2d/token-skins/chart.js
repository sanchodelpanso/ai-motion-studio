{
  version: 1,
  // Values as marks on a baseline: bars, a line or a scatter, growing in by `grow`; a mark's state tones it.
  measure(i) { const w = 720, h = 420; return bodyMeasure(w, h, 30, { anchors: { origin: [-w / 2 + 50, h / 2 - 40] }, parts: { mark: [-w / 2, -h / 2, w, h] } }); },
  draw(c, i) {
    const items = i.params.items || [], w = 720, h = 420, x0 = -w / 2 + 50, base = h / 2 - 40, top = -h / 2 + 30, plotW = w - 80;
    const max = i.params.max > 0 ? i.params.max : Math.max(1, ...items.map(it => Number(it.value) || 0)), g = typeof i.params.grow === 'number' ? i.params.grow : 1;
    reveal(c, i, [-w / 2, -h / 2, w, h + 30]);
    c.strokeStyle = P.ink; c.lineWidth = T.stroke; c.beginPath(); c.moveTo(x0, top - 10); c.lineTo(x0, base); c.lineTo(x0 + plotW, base); c.stroke();
    const n = Math.max(1, items.length), step = plotW / n, pts = [];
    items.forEach((it, k) => {
      const v = (Number(it.value) || 0) * g, bh = (base - top) * (v / max), cx = x0 + step * (k + 0.5), st = partState(i, `mark[${it.id}]`);
      if (st === 'dim') { c.save(); c.globalAlpha *= 0.3; }
      if (i.params.kind === 'bar' || !i.params.kind) surface(c, cc => shape(cc, cx - step * 0.32, base - bh, step * 0.64, bh, Math.min(T.radius, 6)), { tone: toneOf(st) });
      else { c.fillStyle = toneOf(st) || P.ink; c.beginPath(); c.arc(cx, base - bh, 9, 0, Math.PI * 2); c.fill(); }
      pts.push([cx, base - bh]);
      caption(c, it.label || it.id, cx, base + 20, { size: 16, max: step - 6, raw: true, col: P.muted });
      caption(c, `${Number(it.value) * g >= 10 ? Math.round(Number(it.value) * g) : (Number(it.value) * g).toFixed(1)}${i.params.unit || ''}`, cx, base - bh - 16, { size: 16, raw: true });
      if (st === 'dim') c.restore();
    });
    if (i.params.kind === 'line' && pts.length > 1) { c.strokeStyle = P.accent; c.lineWidth = T.stroke + 1; c.beginPath(); pts.forEach(([px, py], k) => (k ? c.lineTo(px, py) : c.moveTo(px, py))); c.stroke(); }
  }
}
