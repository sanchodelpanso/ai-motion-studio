{
  version: 1,
  // A drafted frame: thin outline, corner ticks, its title on a tab.
  measure(i) {
    const w = 1200, h = 600;
    return { layout: [-w / 2, -h / 2, w, h], ink: [-w / 2 - 6, -h / 2 - 36, w + 12, h + 42],
      anchors: { center: [0, 0], top: [0, -h / 2], bottom: [0, h / 2], left: [-w / 2, 0], right: [w / 2, 0], inside: [0, 30] }, parts: {} };
  },
  draw(c, i) {
    const w = 1200, h = 600, x = -w / 2, y = -h / 2;
    if (i.progress < 1) { c.beginPath(); c.rect(x - 10, y - 40, (w + 20) * i.progress, h + 50); c.clip(); }
    c.fillStyle = P.bg2; c.globalAlpha *= 0.6; c.fillRect(x, y, w, h); c.globalAlpha /= 0.6;
    c.strokeStyle = P.ink; c.lineWidth = 2 + 2 * i.highlight; c.strokeRect(x, y, w, h);
    c.lineWidth = 1; c.beginPath(); for (const [cx, cy] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) { c.moveTo(cx - 10, cy); c.lineTo(cx + 10, cy); c.moveTo(cx, cy - 10); c.lineTo(cx, cy + 10); } c.stroke();
    if (i.params.title) { c.font = FM(18, 500); const tw = textWidth(FM(18, 500), String(i.params.title)) + 24; c.strokeRect(x, y - 30, tw, 30); c.fillStyle = P.accent; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(String(i.params.title), x + 12, y - 15); }
  }
}
