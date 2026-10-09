{
  version: 1,
  // A fat fluoro-pink line printed over a teal copy, hopping in arcs from stop to stop, drawing on as it goes.
  measure() { return { layout: [0, 0, 0, 0], ink: [0, 0, 0, 0], anchors: { center: [0, 0] }, parts: {} }; },
  draw(c, i) {
    const pts = i.params.points, path = [];
    for (let k = 0; k < pts.length - 1; k++) {
      const [x0, y0] = pts[k], [x1, y1] = pts[k + 1], len = Math.hypot(x1 - x0, y1 - y0);
      const bend = i.params.hop ? Math.min(60, len * 0.35) : 0, mx = (x0 + x1) / 2 + (y1 - y0) / (len || 1) * bend, my = (y0 + y1) / 2 - (x1 - x0) / (len || 1) * bend;
      for (let j = k ? 1 : 0; j <= 24; j++) { const t = j / 24; path.push([(1 - t) ** 2 * x0 + 2 * (1 - t) * t * mx + t * t * x1, (1 - t) ** 2 * y0 + 2 * (1 - t) * t * my + t * t * y1]); }
    }
    let total = 0; const acc = [0];
    for (let j = 1; j < path.length; j++) { total += Math.hypot(path[j][0] - path[j - 1][0], path[j][1] - path[j - 1][1]); acc.push(total); }
    const stop = total * i.progress, line = (dx, dy, col, lw) => {
      c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(path[0][0] + dx, path[0][1] + dy);
      for (let j = 1; j < path.length && acc[j - 1] < stop; j++) { const f = acc[j] > stop ? (stop - acc[j - 1]) / (acc[j] - acc[j - 1]) : 1; c.lineTo(path[j - 1][0] + (path[j][0] - path[j - 1][0]) * f + dx, path[j - 1][1] + (path[j][1] - path[j - 1][1]) * f + dy); }
      c.stroke();
    };
    line(4, 4, P.ink, 9); line(0, 0, P.accent, 9);
    for (let k = 0; k < pts.length; k++) if (k === 0 || acc[Math.min(acc.length - 1, k * 24)] <= stop) { c.fillStyle = P.accent; c.beginPath(); c.arc(pts[k][0], pts[k][1], 8, 0, Math.PI * 2); c.fill(); }
  }
}
