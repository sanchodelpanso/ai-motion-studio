{
  version: 1,
  // A drafted elevation: thin outline, dashed unit slots, a ringed status light, a callout label; amber when failed.
  measure(i) {
    const n = i.params.units, h = 70 + n * 46, w = 170;
    return { layout: [-w / 2, -h / 2, w, h + (i.params.label ? 40 : 0)], ink: [-w / 2 - 6, -h / 2 - 6, w + 12, h + 52],
      anchors: { center: [0, 0], top: [0, -h / 2], bottom: [0, h / 2], left: [-w / 2, 0], right: [w / 2, 0] },
      parts: { light: [w / 2 - 38, -h / 2 + 14, 24, 24] } };
  },
  draw(c, i) {
    const n = i.params.units, h = 70 + n * 46, w = 170, x = -w / 2, y = -h / 2;
    if (i.progress < 1) { c.beginPath(); c.rect(x - 30, y - 30, (w + 60) * i.progress, h + 120); c.clip(); }
    const failed = i.state.to === 'failed' ? i.state.mix : i.state.from === 'failed' ? 1 - i.state.mix : 0;
    const busy = i.state.to === 'busy' ? i.state.mix : i.state.from === 'busy' ? 1 - i.state.mix : 0;
    const line = failed > 0.5 ? P.warn : P.ink;
    c.fillStyle = P.bg2; c.fillRect(x, y, w, h);
    c.strokeStyle = line; c.lineWidth = 2 + 2 * i.highlight; c.strokeRect(x, y, w, h);
    c.lineWidth = 1.5; c.setLineDash([6, 5]);
    for (let k = 0; k < n; k++) { const uy = y + 50 + k * 46; c.strokeRect(x + 16, uy, w - 32, 32); }
    c.setLineDash([]);
    for (let k = 0; k < n; k++) { const uy = y + 50 + k * 46; c.fillStyle = busy > 0.5 ? P.accent : P.muted; c.fillRect(x + 26, uy + 13, (w - 52) * (0.25 + 0.75 * busy), 6); }
    const lh = i.parts.light ? i.parts.light.highlight : 0;
    c.strokeStyle = failed > 0.5 ? P.warn : P.accent; c.lineWidth = 2;
    c.beginPath(); c.arc(x + w - 26, y + 26, 9, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.arc(x + w - 26, y + 26, 4 + 2 * busy, 0, Math.PI * 2); c.fillStyle = c.strokeStyle; c.fill();
    if (lh > 0) { c.setLineDash([3, 4]); c.beginPath(); c.arc(x + w - 26, y + 26, 18 + 8 * lh, 0, Math.PI * 2); c.stroke(); c.setLineDash([]); }
    c.strokeStyle = P.muted; c.lineWidth = 1; c.beginPath(); c.moveTo(x - 10, y); c.lineTo(x - 10, y + h); c.moveTo(x - 15, y); c.lineTo(x - 5, y); c.moveTo(x - 15, y + h); c.lineTo(x - 5, y + h); c.stroke();
    if (i.params.label) { c.fillStyle = failed > 0.5 ? P.warn : P.accent; c.font = FM(17, 400); c.textAlign = 'center'; c.fillText(`[ ${String(i.params.label).toUpperCase()} ]`, 0, h / 2 + 30); }
  }
}
