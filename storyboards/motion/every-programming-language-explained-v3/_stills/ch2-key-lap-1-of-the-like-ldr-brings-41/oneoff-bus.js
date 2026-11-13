function build(p) {
  const g = new THREE.Group(), pts = p.pts || [], n = p.lanes || 1, gap = p.gap || 4, r = p.r || .8, y = r + .15, col = p.col || P.inkSoft;
  if (pts.length < 2) return g;
  const segN = [];
  for (let i = 1; i < pts.length; i++) { const dx = pts[i][0] - pts[i - 1][0], dz = pts[i][1] - pts[i - 1][1], l = Math.hypot(dx, dz) || 1; segN.push([-dz / l, dx / l]); }
  const off = pts.map((q, i) => { const a = segN[Math.max(0, i - 1)], b = segN[Math.min(segN.length - 1, i)]; if (i === 0) return b; if (i === pts.length - 1) return a; return [a[0] + b[0], a[1] + b[1]]; });
  for (let k = 0; k < n; k++) {
    const o = (k - (n - 1) / 2) * gap;
    for (let i = 1; i < pts.length; i++) {
      g.add(rod([pts[i - 1][0] + off[i - 1][0] * o, y, pts[i - 1][1] + off[i - 1][1] * o], [pts[i][0] + off[i][0] * o, y, pts[i][1] + off[i][1] * o], r, col));
    }
  }
  return g;
}
function update(g, p, ch) {}
