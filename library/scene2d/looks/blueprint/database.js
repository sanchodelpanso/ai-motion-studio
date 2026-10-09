{
  version: 1,
  // A wireframe cylinder: bands as front arcs, hidden back arcs dashed; the top glows when written.
  measure(i) {
    const w = 170, h = 60 + i.params.bands * 40, ry = 22;
    return { layout: [-w / 2, -h / 2 - ry, w, h + 2 * ry + (i.params.label ? 36 : 0)], ink: [-w / 2 - 4, -h / 2 - ry - 4, w + 8, h + 2 * ry + 48],
      anchors: { center: [0, 0], top: [0, -h / 2 - ry], bottom: [0, h / 2 + ry], left: [-w / 2, 0], right: [w / 2, 0] },
      parts: { top: [-w / 2, -h / 2 - ry, w, 2 * ry] } };
  },
  draw(c, i) {
    const w = 170, h = 60 + i.params.bands * 40, ry = 22, top = -h / 2, bot = h / 2;
    if (i.progress < 1) { c.beginPath(); c.rect(-w / 2 - 30, top - ry - 30, (w + 60) * i.progress, h + 2 * ry + 100); c.clip(); }
    const failed = i.state.to === 'failed' ? i.state.mix : 0, lit = i.parts.top ? i.parts.top.highlight : i.state.to === 'busy' ? i.state.mix : 0;
    const col = failed > 0.5 ? P.warn : P.ink;
    c.fillStyle = P.bg2; c.beginPath(); c.moveTo(-w / 2, top); c.lineTo(-w / 2, bot); c.ellipse(0, bot, w / 2, ry, 0, Math.PI, 0, true); c.lineTo(w / 2, top); c.closePath(); c.fill();
    c.strokeStyle = col; c.lineWidth = 2 + 2 * i.highlight;
    c.beginPath(); c.moveTo(-w / 2, top); c.lineTo(-w / 2, bot); c.moveTo(w / 2, top); c.lineTo(w / 2, bot); c.stroke();
    c.beginPath(); c.ellipse(0, bot, w / 2, ry, 0, 0, Math.PI); c.stroke();
    c.setLineDash([5, 5]); c.lineWidth = 1.2; c.beginPath(); c.ellipse(0, bot, w / 2, ry, 0, Math.PI, Math.PI * 2); c.stroke(); c.setLineDash([]);
    c.lineWidth = 1.5;
    for (let k = 1; k <= i.params.bands; k++) { const by = top + k * (h / (i.params.bands + 0.5)); c.beginPath(); c.ellipse(0, by, w / 2, ry, 0, 0, Math.PI); c.stroke(); }
    c.beginPath(); c.ellipse(0, top, w / 2, ry, 0, 0, Math.PI * 2); c.save(); c.fillStyle = lit > 0 ? P.accent : P.bg2; c.globalAlpha *= lit > 0 ? 0.35 + 0.65 * lit : 1; c.fill(); c.restore(); c.lineWidth = 2; c.strokeStyle = lit > 0 ? P.accent : col; c.stroke();
    if (i.params.label) { c.fillStyle = failed > 0.5 ? P.warn : P.accent; c.font = FM(17, 400); c.textAlign = 'center'; c.fillText(`[ ${String(i.params.label).toUpperCase()} ]`, 0, bot + ry + 30); }
  }
}
