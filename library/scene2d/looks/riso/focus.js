{
  version: 1,
  // Pink corner brackets printed off-register over a teal copy, round the target's body.
  measure(i) { const { w, h } = i.params; return { layout: [-w / 2 - 20, -h / 2 - 20, w + 40, h + 40], ink: [-w / 2 - 24, -h / 2 - 24, w + 52, h + 52], anchors: { center: [0, 0] }, parts: {} }; },
  draw(c, i) {
    const w = i.params.w + 40, h = i.params.h + 40, L = 34 * Math.min(1, i.progress * 1.4), x = -w / 2, y = -h / 2;
    const corners = (dx, dy) => { c.beginPath(); for (const [cx, cy, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) { c.moveTo(cx + dx + sx * L, cy + dy); c.lineTo(cx + dx, cy + dy); c.lineTo(cx + dx, cy + dy + sy * L); } c.stroke(); };
    c.lineWidth = 7; c.lineCap = 'butt'; c.strokeStyle = P.ink; corners(4, 4); c.strokeStyle = P.accent; corners(0, 0);
  }
}
