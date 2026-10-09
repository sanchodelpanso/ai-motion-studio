{
  version: 1,
  // A teal-lined cabinet on a halftone offset shadow, a slot per unit, a round light; pink when failed.
  measure(i) {
    const n = i.params.units, h = 70 + n * 46, w = 170;
    return { layout: [-w / 2, -h / 2, w, h + (i.params.label ? 44 : 0)], ink: [-w / 2, -h / 2, w + 12, h + 56],
      anchors: { center: [0, 0], top: [0, -h / 2], bottom: [0, h / 2], left: [-w / 2, 0], right: [w / 2, 0] },
      parts: { light: [w / 2 - 38, -h / 2 + 14, 24, 24] } };
  },
  draw(c, i) {
    const n = i.params.units, h = 70 + n * 46, w = 170, x = -w / 2, y = -h / 2;
    const failed = i.state.to === 'failed' ? i.state.mix : i.state.from === 'failed' ? 1 - i.state.mix : 0;
    const busy = i.state.to === 'busy' ? i.state.mix : i.state.from === 'busy' ? 1 - i.state.mix : 0;
    c.fillStyle = texture('halftone', { col: P.ink, gap: 7, density: 0.45 }); rr(c, x + 10, y + 10, w, h, 6); c.fill();
    c.fillStyle = P.bg2; rr(c, x, y, w, h, 6); c.fill();
    if (failed > 0) { c.globalAlpha *= 1; c.fillStyle = texture('halftone', { col: P.accent, gap: 6, density: 0.35 * failed }); rr(c, x, y, w, h, 6); c.fill(); }
    c.strokeStyle = P.ink; c.lineWidth = 3 + 3 * i.highlight; rr(c, x, y, w, h, 6); c.stroke();
    for (let k = 0; k < n; k++) {
      const uy = y + 50 + k * 46;
      c.lineWidth = 2.5; rr(c, x + 18, uy, w - 36, 34, 3); c.stroke();
      for (let v = 0; v < 5; v++) { c.beginPath(); c.moveTo(x + 32 + v * 12, uy + 9); c.lineTo(x + 32 + v * 12, uy + 25); c.stroke(); }
      c.fillStyle = busy > 0 ? P.accent : P.ink; c.globalAlpha *= 1; rr(c, x + w - 52, uy + 12, 22 * Math.max(0.35, busy), 10, 2); c.fill();
    }
    const light = i.parts.light, lh = light ? light.highlight : 0;
    c.beginPath(); c.arc(x + w - 26, y + 26, 11 + 5 * lh, 0, Math.PI * 2);
    c.fillStyle = failed > 0.5 ? P.accent : busy > 0.5 ? P.accent : P.ink; c.fill();
    if (lh > 0) { c.strokeStyle = P.accent; c.lineWidth = 3; c.beginPath(); c.arc(x + w - 26, y + 26, 20 + 8 * lh, 0, Math.PI * 2); c.stroke(); }
    if (failed > 0.5) { c.strokeStyle = P.bg; c.lineWidth = 3; c.beginPath(); c.moveTo(x + w - 31, y + 21); c.lineTo(x + w - 21, y + 31); c.moveTo(x + w - 21, y + 21); c.lineTo(x + w - 31, y + 31); c.stroke(); }
    if (i.params.label) { c.fillStyle = P.ink; c.font = FM(21, 500); c.textAlign = 'center'; c.fillText(String(i.params.label).toUpperCase(), 0, h / 2 + 36); }
  }
}
