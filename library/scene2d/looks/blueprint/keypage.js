{
  version: 1,
  // A drafted page: outline, dashed cell dividers, keys in mono; cyan fill when visited, hit key boxed; faint when dim.
  measure(i) {
    const n = Math.max(1, i.params.keys.length), w = n * 92 + 16, h = 70;
    return { layout: [-w / 2, -h / 2, w, h], ink: [-w / 2 - 4, -h / 2 - 4, w + 8, h + 8],
      anchors: { center: [0, 0], top: [0, -h / 2], bottom: [0, h / 2], left: [-w / 2, 0], right: [w / 2, 0] }, parts: {} };
  },
  draw(c, i) {
    const keys = i.params.keys, n = Math.max(1, keys.length), w = n * 92 + 16, h = 70, x = -w / 2, y = -h / 2;
    if (i.progress < 1) { c.beginPath(); c.rect(x - 10, y - 10, (w + 20) * i.progress, h + 20); c.clip(); }
    const st = i.state.mix < 0.5 ? i.state.from : i.state.to, visited = st === 'visited' || st === 'open', dim = st === 'dim';
    c.save(); if (dim) c.globalAlpha *= 0.3;
    c.fillStyle = visited ? 'rgba(127,227,255,0.18)' : P.bg2; c.fillRect(x, y, w, h);
    c.strokeStyle = visited ? P.accent : P.ink; c.lineWidth = 2 + 2 * i.highlight; c.strokeRect(x, y, w, h);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    // Each key fits its cell: long ones are set smaller rather than spilling over.
    const fit = k => Math.min(26, 26 * 76 / Math.max(1, textWidth(FM(26, 400), String(k))));
    keys.forEach((k, j) => {
      c.font = FM(fit(k), 400);
      const cx = x + 8 + j * 92 + 46;
      if (j > 0) { c.setLineDash([4, 4]); c.lineWidth = 1; c.beginPath(); c.moveTo(cx - 46, y + 6); c.lineTo(cx - 46, y + h - 6); c.stroke(); c.setLineDash([]); }
      if (visited && j === i.params.hit) { c.lineWidth = 2; c.strokeStyle = P.accent; c.strokeRect(cx - 40, y + 9, 80, h - 18); }
      c.fillStyle = visited ? P.accent : P.ink; c.fillText(String(k), cx, 1);
    });
    if (st === 'open') { c.fillStyle = P.bg; c.fillRect(-12, y + h - 2, 24, 6); }
    c.restore();
  }
}
