{
  version: 1,
  // A paper page of key cells on a halftone shadow; pink when visited, the hit key ringed; faint teal when dim.
  measure(i) {
    const n = Math.max(1, i.params.keys.length), w = n * 92 + 16, h = 74;
    return { layout: [-w / 2, -h / 2, w, h], ink: [-w / 2, -h / 2, w + 10, h + 10],
      anchors: { center: [0, 0], top: [0, -h / 2], bottom: [0, h / 2], left: [-w / 2, 0], right: [w / 2, 0] }, parts: {} };
  },
  draw(c, i) {
    const keys = i.params.keys, n = Math.max(1, keys.length), w = n * 92 + 16, h = 74, x = -w / 2, y = -h / 2;
    const st = i.state.mix < 0.5 ? i.state.from : i.state.to, visited = st === 'visited' || st === 'open', dim = st === 'dim';
    c.save(); if (dim) c.globalAlpha *= 0.32;
    c.fillStyle = texture('halftone', { col: P.ink, gap: 6, density: 0.4 }); rr(c, x + 8, y + 8, w, h, 4); c.fill();
    c.fillStyle = visited ? P.accent : P.bg2; rr(c, x, y, w, h, 4); c.fill();
    c.strokeStyle = P.ink; c.lineWidth = 3 + 2 * i.highlight; rr(c, x, y, w, h, 4); c.stroke();
    c.textAlign = 'center'; c.textBaseline = 'middle';
    // Each key fits its cell: long ones are set smaller rather than spilling over.
    const fit = k => Math.min(28, 28 * 76 / Math.max(1, textWidth(FM(28, 500), String(k))));
    keys.forEach((k, j) => {
      c.font = FM(fit(k), 500);
      const cx = x + 8 + j * 92 + 46;
      if (j > 0) { c.lineWidth = 2; c.beginPath(); c.moveTo(cx - 46, y + 10); c.lineTo(cx - 46, y + h - 10); c.stroke(); }
      if (visited && j === i.params.hit) { c.fillStyle = P.bg; rr(c, cx - 40, y + 10, 80, h - 20, 3); c.fill(); c.lineWidth = 3; rr(c, cx - 40, y + 10, 80, h - 20, 3); c.stroke(); }
      c.fillStyle = visited && j !== i.params.hit ? P.bg : P.ink; c.fillText(String(k), cx, 1);
    });
    if (st === 'open') { c.fillStyle = P.bg; c.fillRect(-14, y + h - 3, 28, 8); }
    c.restore();
  }
}
