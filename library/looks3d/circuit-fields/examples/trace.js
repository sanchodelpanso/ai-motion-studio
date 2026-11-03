// A trace: a dark green lane along points [[x, z], …], a via pad at each end; in draws it on from its first point.
function build(p) {
  const pts = p.points || [[0, 0], [40, 0]], g = new THREE.Group(), s = strip(pts, p.width || 2.6, P.trace, .7);
  g.add(s.group);
  let run = 0; const segs = s.segments.map((m, i) => { const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], len = Math.hypot(x1 - x0, z1 - z0), o = { m, x0, z0, x1, z1, len, from: run }; run += len; return o; });
  const a = at(pad((p.width || 2.6) * 1.5), pts[0][0], 0, pts[0][1]), b = at(pad((p.width || 2.6) * 1.5), pts[pts.length - 1][0], 0, pts[pts.length - 1][1]);
  if (p.pads !== false) { g.add(a); g.add(b); }
  g.userData = { segs, total: run, a, b, joints: s.group.children.filter(o => !s.segments.includes(o)) };
  return g;
}
function update(g, p, ch) {
  const u = g.userData, drawn = Math.max(0, Math.min(1, ch.in)) * u.total;
  g.visible = ch.in > 0;
  u.a.visible = ch.in > 0; u.b.visible = ch.in >= 1;
  for (const s of u.segs) {
    const f = Math.max(0, Math.min(1, (drawn - s.from) / s.len));
    s.m.visible = f > 0;
    s.m.scale.x = Math.max(.001, f);
    s.m.position.set(s.x0 + (s.x1 - s.x0) * f / 2, 0, s.z0 + (s.z1 - s.z0) * f / 2);
  }
  u.joints.forEach((j, i) => { j.visible = drawn >= u.segs[i + 1].from; });
}
