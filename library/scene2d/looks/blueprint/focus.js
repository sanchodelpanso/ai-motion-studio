{
  version: 1,
  // A dashed detail frame with corner ticks and a "DETAIL" tag, drawn on round the target.
  measure(i) { const { w, h } = i.params; return { layout: [-w / 2 - 24, -h / 2 - 24, w + 48, h + 48], ink: [-w / 2 - 30, -h / 2 - 50, w + 60, h + 80], anchors: { center: [0, 0] }, parts: {} }; },
  draw(c, i) {
    const w = i.params.w + 48, h = i.params.h + 48, x = -w / 2, y = -h / 2, per = 2 * (w + h);
    c.strokeStyle = P.accent; c.lineWidth = 2; c.setLineDash([10, 7]); c.lineDashOffset = 0;
    c.save(); c.setLineDash([Math.max(0.01, per * i.progress), per]); c.strokeRect(x, y, w, h); c.restore();
    c.setLineDash([]);
    if (i.progress > 0.9) { c.fillStyle = P.accent; c.font = FM(14, 500); c.textAlign = 'left'; c.fillText('DETAIL A', x, y - 10); }
  }
}
