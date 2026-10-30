// A tree corridor (a resistor): a straight row of dark green tree blocks along points; "in" raises them in order
// from the path's first point to its last.
function build(p) {
  const raw = (p.points && p.points.length >= 2) ? p.points : [[-26, 0], [26, 0]];
  const spacing = Math.max(.5, p.spacing || 3.2), h = p.treeH || 4;
  // centre the path on the origin so the row sits about its footprint
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const [x, z] of raw) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z); }
  const cx = (minX + maxX) / 2, cz = (minZ + maxZ) / 2;
  const pts = raw.map(([x, z]) => [x - cx, z - cz]);

  const g = new THREE.Group(), trees = [];
  let total = 0;
  const segs = [];
  for (let i = 1; i < pts.length; i++) {
    const [x0, z0] = pts[i - 1], [x1, z1] = pts[i], len = Math.hypot(x1 - x0, z1 - z0);
    if (len < 1e-6) continue;
    segs.push({ x0, z0, ux: (x1 - x0) / len, uz: (z1 - z0) / len, len, start: total });
    total += len;
  }
  // trees evenly spaced along the whole path, centred on its length
  const n = Math.max(1, Math.floor(total / spacing) + 1);
  const lead = (total - (n - 1) * spacing) / 2;
  for (let i = 0; i < n; i++) {
    const along = lead + i * spacing;
    let s = segs[segs.length - 1];
    for (const sg of segs) { if (along <= sg.start + sg.len) { s = sg; break; } }
    const d = Math.max(0, Math.min(s.len, along - s.start));
    const t = treeBlock(2.6, h, 2.6, P.treeDark);
    at(t, s.x0 + s.ux * d, 0, s.z0 + s.uz * d, -Math.atan2(s.uz, s.ux));
    t.visible = false; t.scale.y = .001;
    g.add(t);
    trees.push({ t, along });
  }
  g.userData = { trees, total, win: Math.max(spacing * 3, 8) };
  return g;
}

function update(g, p, ch) {
  const u = g.userData, k = Math.max(0, Math.min(1, (ch && ch.in) || 0));
  const front = k * (u.total + u.win);
  for (const o of u.trees) {
    if (k >= 1) rise(o.t, 1);
    else if (k <= 0) rise(o.t, 0);
    else rise(o.t, (front - o.along) / u.win);
  }
}
