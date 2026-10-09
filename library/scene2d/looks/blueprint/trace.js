{
  version: 1,
  // A cyan dashed route with a dot at each stop and an arrowhead at its tip, drawing on as it goes.
  measure() { return { layout: [0, 0, 0, 0], ink: [0, 0, 0, 0], anchors: { center: [0, 0] }, parts: {} }; },
  draw(c, i) {
    const pts = i.params.points, path = [];
    for (let k = 0; k < pts.length - 1; k++) {
      const [x0, y0] = pts[k], [x1, y1] = pts[k + 1], len = Math.hypot(x1 - x0, y1 - y0);
      const bend = i.params.hop ? Math.min(50, len * 0.3) : 0, mx = (x0 + x1) / 2 + (y1 - y0) / (len || 1) * bend, my = (y0 + y1) / 2 - (x1 - x0) / (len || 1) * bend;
      for (let j = k ? 1 : 0; j <= 24; j++) { const t = j / 24; path.push([(1 - t) ** 2 * x0 + 2 * (1 - t) * t * mx + t * t * x1, (1 - t) ** 2 * y0 + 2 * (1 - t) * t * my + t * t * y1]); }
    }
    let total = 0; const acc = [0];
    for (let j = 1; j < path.length; j++) { total += Math.hypot(path[j][0] - path[j - 1][0], path[j][1] - path[j - 1][1]); acc.push(total); }
    const stop = total * i.progress; let tip = path[0], prev = path[0];
    c.strokeStyle = P.accent; c.lineWidth = 3; c.setLineDash([10, 6]); c.beginPath(); c.moveTo(path[0][0], path[0][1]);
    for (let j = 1; j < path.length && acc[j - 1] < stop; j++) { const f = acc[j] > stop ? (stop - acc[j - 1]) / (acc[j] - acc[j - 1]) : 1; prev = tip; tip = [path[j - 1][0] + (path[j][0] - path[j - 1][0]) * f, path[j - 1][1] + (path[j][1] - path[j - 1][1]) * f]; c.lineTo(tip[0], tip[1]); }
    c.stroke(); c.setLineDash([]);
    c.fillStyle = P.accent;
    for (let k = 0; k < pts.length; k++) if (k === 0 || acc[Math.min(acc.length - 1, k * 24)] <= stop) { c.beginPath(); c.arc(pts[k][0], pts[k][1], 5, 0, Math.PI * 2); c.fill(); }
    if (i.progress > 0 && i.progress < 1) { const a = Math.atan2(tip[1] - prev[1], tip[0] - prev[0]); c.beginPath(); c.moveTo(tip[0] + 12 * Math.cos(a), tip[1] + 12 * Math.sin(a)); c.lineTo(tip[0] - 8 * Math.cos(a - 1.2), tip[1] - 8 * Math.sin(a - 1.2)); c.lineTo(tip[0] - 8 * Math.cos(a + 1.2), tip[1] - 8 * Math.sin(a + 1.2)); c.closePath(); c.fill(); }
  }
}
