// trace-net: dark green trace lanes between cream pads. pads raises every pad flat out of the ground,
// staggered slightly; in draws each lane on from its outer pad to its inner pad, one after another.
function build(p) {
  const g = new THREE.Group(), lanes = p.lanes || [], w = p.width || 2.4, pr = p.padRadius || 2.2;
  const pads = [], laneData = [];
  // pads at both ends of every lane: outer pads first, then inner pads
  const outers = [], inners = [];
  lanes.forEach(pts => {
    if (!pts || pts.length < 2) return;
    outers.push(pts[0]); inners.push(pts[pts.length - 1]);
  });
  for (const [x, z] of outers.concat(inners)) {
    const pd = at(pad(pr), x, 0, z);
    pd.visible = false; pd.scale.y = .001;
    g.add(pd); pads.push(pd);
  }
  // lanes
  lanes.forEach(pts => {
    if (!pts || pts.length < 2) return;
    const s = strip(pts, w, P.trace, .4);
    g.add(s.group);
    const segs = [], joints = [];
    let run = 0, si = 0;
    const kids = s.group.children;
    for (let i = 1; i < pts.length; i++) {
      const [x0, z0] = pts[i - 1], [x1, z1] = pts[i], len = Math.hypot(x1 - x0, z1 - z0);
      const mesh = s.segments[i - 1];
      segs.push({ mesh, x0, z0, ux: len > 1e-9 ? (x1 - x0) / len : 0, uz: len > 1e-9 ? (z1 - z0) / len : 0, len, start: run });
      mesh.visible = false;
      run += len;
      if (i < pts.length - 1) {
        // the joint cylinder follows its segment among the strip's children
        const idx = kids.indexOf(mesh) + 1, j = kids[idx];
        if (j && s.segments.indexOf(j) < 0) { j.visible = false; joints.push({ mesh: j, along: run }); }
      }
      si++;
    }
    laneData.push({ segs, joints, total: run });
  });
  g.userData = { pads, lanes: laneData };
  return g;
}

function update(g, p, ch) {
  const u = g.userData;
  const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const ease = k => k * k * (3 - 2 * k);

  // pads: staggered slightly, each rising flat
  const kp = clamp(ch.pads || 0), np = u.pads.length;
  const pd = np > 1 ? .55 : 1, ps = np > 1 ? (1 - pd) / (np - 1) : 0;
  for (let i = 0; i < np; i++) {
    rise(u.pads[i], kp >= 1 ? 1 : clamp((kp - i * ps) / pd));
  }

  // lanes: one after another, slight overlap
  const ki = clamp(ch.in || 0), nl = u.lanes.length;
  const ld = nl > 1 ? Math.min(1, 1.8 / nl) : 1, ls = nl > 1 ? (1 - ld) / (nl - 1) : 0;
  for (let i = 0; i < nl; i++) {
    const L = u.lanes[i];
    const f = ki >= 1 ? 1 : ease(clamp((ki - i * ls) / ld));
    const front = f * L.total;
    for (const s of L.segs) {
      const d = f >= 1 ? s.len : Math.max(0, Math.min(s.len, front - s.start));
      if (d <= 1e-3 || s.len <= 1e-9) { s.mesh.visible = false; continue; }
      const r = d / s.len;
      s.mesh.visible = true;
      s.mesh.scale.x = r;
      s.mesh.position.x = s.x0 + s.ux * d / 2;
      s.mesh.position.z = s.z0 + s.uz * d / 2;
    }
    for (const j of L.joints) j.mesh.visible = f > 0 && front >= j.along - 1e-3;
  }
}
