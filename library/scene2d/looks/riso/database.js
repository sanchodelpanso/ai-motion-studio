{
  version: 1,
  // A teal cylinder in bands, its dark side in halftone; the top lights pink when written.
  measure(i) {
    const w = 170, h = 60 + i.params.bands * 40, ry = 22;
    return { layout: [-w / 2, -h / 2 - ry, w, h + 2 * ry + (i.params.label ? 40 : 0)], ink: [-w / 2, -h / 2 - ry, w + 14, h + 2 * ry + 52],
      anchors: { center: [0, 0], top: [0, -h / 2 - ry], bottom: [0, h / 2 + ry], left: [-w / 2, 0], right: [w / 2, 0] },
      parts: { top: [-w / 2, -h / 2 - ry, w, 2 * ry] } };
  },
  draw(c, i) {
    const w = 170, h = 60 + i.params.bands * 40, ry = 22, x = -w / 2, top = -h / 2, bot = h / 2;
    const failed = i.state.to === 'failed' ? i.state.mix : 0, lit = i.parts.top ? i.parts.top.highlight : i.state.to === 'busy' ? i.state.mix : 0;
    const body = () => { c.beginPath(); c.moveTo(x, top); c.lineTo(x, bot); c.ellipse(0, bot, w / 2, ry, 0, Math.PI, 0, true); c.lineTo(-x, top); c.ellipse(0, top, w / 2, ry, 0, 0, Math.PI, false); c.closePath(); };
    c.save(); c.translate(12, 10); body(); c.fillStyle = texture('halftone', { col: P.ink, gap: 7, density: 0.45 }); c.fill(); c.restore();
    body(); c.fillStyle = P.bg2; c.fill();
    c.save(); body(); c.clip(); c.fillStyle = texture('halftone', { col: failed > 0.5 ? P.accent : P.ink, gap: 6, density: 0.5 }); c.fillRect(w / 2 - 46, top, 46, h + ry); c.restore();
    c.strokeStyle = P.ink; c.lineWidth = 3 + 3 * i.highlight; body(); c.stroke();
    c.lineWidth = 2.5;
    for (let k = 1; k <= i.params.bands; k++) { const by = top + k * (h / (i.params.bands + 0.5)); c.beginPath(); c.ellipse(0, by, w / 2, ry, 0, 0, Math.PI); c.stroke(); }
    c.beginPath(); c.ellipse(0, top, w / 2, ry, 0, 0, Math.PI * 2); c.fillStyle = lit > 0 ? P.accent : P.bg; c.globalAlpha *= 1; c.fill(); c.lineWidth = 3; c.stroke();
    if (i.params.label) { c.fillStyle = P.ink; c.font = FM(21, 500); c.textAlign = 'center'; c.fillText(String(i.params.label).toUpperCase(), 0, bot + ry + 34); }
  }
}
