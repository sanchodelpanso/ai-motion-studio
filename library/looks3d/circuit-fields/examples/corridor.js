// A tree corridor: a lane along points, lined both sides with blocks of trees; grow raises them along it.
function build(p) {
  const pts = p.points || [[0, 0], [80, 0]], r = rng(p.seed || 1), g = new THREE.Group(), w = p.width || 7;
  g.add(strip(pts, w, P.traceDark, .4).group);
  const trees = []; let run = 0;
  for (let i = 1; i < pts.length; i++) {
    const [x0, z0] = pts[i - 1], [x1, z1] = pts[i], len = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / len, uz = (z1 - z0) / len;
    for (let s = 2; s < len; s += 3.2 + r() * 2.5) {
      for (const side of [-1, 1]) {
        if (r() < (p.gaps || .15)) continue;
        const off = side * (w / 2 + 1.2 + r() * 1.5), x = x0 + ux * s - uz * off, z = z0 + uz * s + ux * off;
        const t = treeBlock(2.2 + r() * 2.2, 4 + r() * 6, 2.2 + r() * 2.2, [P.tree, P.treeDark, P.treeLight][Math.floor(r() * 3)]);
        at(t, x, .4, z, -Math.atan2(uz, ux)); g.add(t); trees.push({ t, along: run + s });
      }
    }
    run += len;
  }
  g.userData = { trees, total: run };
  return g;
}
function update(g, p, ch) {
  const u = g.userData, front = Math.max(0, Math.min(1, ch.grow)) * (u.total + 30);
  for (const o of u.trees) rise(o.t, (front - o.along) / 30);
}
