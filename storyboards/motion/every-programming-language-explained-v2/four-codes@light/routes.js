// The board's wiring between its parts: bundles of copper traces under the solder mask (bundles: [[[[x, z], …], n,
// gap, width], …]: a middle line, how many traces, how far apart, how wide), every lane parallel to the middle and
// mitred round its 45-degree corners, rounded where it bends, a small pad where it ends; and vias (vias: [[x, z, r],
// …]) as plated rings round a dark hole. Light grey with a soft sheen on the dark board, as the creator's reference has
// them: every route reads, none catches the eye.
// A route's middle line made octilinear: its runs grouped by direction rounded to 45 degrees, each group one straight
// line, corners where neighbouring lines meet, so a curve becomes straight run, 45-degree jog, straight run.
function octi(P) {
  if (P.length < 3) return P;
  const E = Math.PI / 4, raw = [];
  for (let i = 1; i < P.length; i++) {
    const dx = P[i][0] - P[i - 1][0], dz = P[i][1] - P[i - 1][1], len = Math.hypot(dx, dz);
    if (len < 1e-6) continue;
    raw.push({ q: ((Math.round(Math.atan2(dz, dx) / E) % 8) + 8) % 8, a: P[i - 1], b: P[i], len });
  }
  const merge = L => { const o = []; for (const r of L) { const t = o[o.length - 1]; if (t && t.q === r.q) { t.b = r.b; t.len += r.len; } else o.push({ ...r }); } return o; };
  let G = merge(raw);
  for (let pass = 0; pass < 4; pass++) {
    const tot = G.reduce((a, r) => a + r.len, 0), tol = Math.min(1.5, tot * .04);
    const keep = G.filter((r, i) => i === 0 || i === G.length - 1 || r.len >= tol);
    if (keep.length === G.length) break;
    G = merge(keep);
  }
  if (G.length < 2) return [P[0], P[P.length - 1]];
  const line = (r, i) => { const pt = i === 0 ? P[0] : i === G.length - 1 ? P[P.length - 1] : [(r.a[0] + r.b[0]) / 2, (r.a[1] + r.b[1]) / 2]; return [pt, [Math.cos(r.q * E), Math.sin(r.q * E)]]; };
  const out = [P[0]];
  for (let i = 0; i < G.length - 1; i++) {
    const [p1, d1] = line(G[i], i), [p2, d2] = line(G[i + 1], i + 1), det = d1[0] * d2[1] - d1[1] * d2[0];
    if (Math.abs(det) < 1e-6) { out.push(G[i].b); continue; }
    const t = ((p2[0] - p1[0]) * d2[1] - (p2[1] - p1[1]) * d2[0]) / det, X = [p1[0] + d1[0] * t, p1[1] + d1[1] * t];
    out.push(Math.hypot(X[0] - G[i].b[0], X[1] - G[i].b[1]) > Math.max(6, G[i].len + G[i + 1].len) ? G[i].b : X);
  }
  out.push(P[P.length - 1]);
  return out;
}
function build(p) {
  const g = new THREE.Group(), segs = [], joints = [], pads = [];
  const lane = (pts, off) => pts.map((v, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    let mx, mz;
    if (i > 0 && i < pts.length - 1) {
      const d0 = [v[0] - a[0], v[1] - a[1]], d1 = [b[0] - v[0], b[1] - v[1]], l0 = Math.hypot(...d0) || 1, l1 = Math.hypot(...d1) || 1;
      const n0 = [-d0[1] / l0, d0[0] / l0], n1 = [-d1[1] / l1, d1[0] / l1], nx = n0[0] + n1[0], nz = n0[1] + n1[1], nl = Math.hypot(nx, nz) || 1, cos = (nx * n0[0] + nz * n0[1]) / nl;
      mx = nx / nl / Math.max(.4, cos); mz = nz / nl / Math.max(.4, cos);
    } else { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; mx = -dz / l; mz = dx / l; }
    return [v[0] + mx * off, v[1] + mz * off];
  });
  const dense = Math.max(1, Number(p.dense) || 1), spread = Math.max(1, Number(p.spread) || 1.35);
  // cuts: boxes [x0, z0, x1, z1] another route runs through; a lane stops at a box's edge, on a via
  const cuts = (p.cuts || []).map(b => b.map(Number)), cutVias = [];
  const inside = (ax, az, bx, bz) => { const iv = []; for (const [x0, z0, x1, z1] of cuts) { let t0 = 0, t1 = 1; const dx = bx - ax, dz = bz - az; let ok = true; for (const [pp, qq] of [[-dx, ax - x0], [dx, x1 - ax], [-dz, az - z0], [dz, z1 - az]]) { if (Math.abs(pp) < 1e-9) { if (qq < 0) { ok = false; break; } continue; } const r = qq / pp; if (pp < 0) { if (r > t1) { ok = false; break; } if (r > t0) t0 = r; } else { if (r < t0) { ok = false; break; } if (r < t1) t1 = r; } } if (ok && t1 > t0) iv.push([t0, t1]); } return iv.sort((a, b) => a[0] - b[0]); };
  const pieces = q => { if (!cuts.length) return [{ q, cut0: false, cut1: false }]; const out = []; let cur = { q: [q[0]], cut0: false, cut1: false };
    for (let i = 1; i < q.length; i++) { const [ax, az] = q[i - 1], [bx, bz] = q[i], at = t => [ax + (bx - ax) * t, az + (bz - az) * t]; let t = 0;
      for (const [t0, t1] of inside(ax, az, bx, bz)) { if (t0 > t) { cur.q.push(at(t0)); cur.cut1 = true; if (cur.q.length > 1) out.push(cur); } else if (cur.q.length > 1) { cur.cut1 = true; out.push(cur); } cur = { q: [at(Math.max(t, t1))], cut0: true, cut1: false }; t = Math.max(t, t1); }
      if (t < 1) cur.q.push(q[i]); else cur.q = [q[i]]; }
    if (cur.q.length > 1) out.push(cur); return out; };
  for (const [pts, n0, gap0, w0] of p.bundles || []) {
    // a bundle of three or more made dense: dense times as many lanes, finer, the band spread a little wider
    const m = n0 >= 3 ? dense : 1, n = Math.round(n0 * m), gap = m > 1 ? gap0 * spread * (n0 - 1) / Math.max(1, n - 1) : gap0, w = m > 1 ? Math.min(w0, gap * .55) : w0;
    const P = octi(pts.map(q => [Number(q[0]), Number(q[1])])), k0 = (n - 1) / 2;
    for (let k = 0; k < n; k++) {
      for (const pc of pieces(lane(P, (k - k0) * gap))) {
        // a lane stopped by a cut ends on a via clearly wider than the trace; every other lane stops a row further back,
        // so the rings stand in two staggered rows, each clear of the lanes beside it
        const vr = Math.max(w * 1.25, Math.min(.62, gap - w * .5 - .03)), D = k % 2 ? vr * 3.2 : 0, q = pc.q.map(t => t.slice());
        const pull = (e, f) => { const dx = q[f][0] - q[e][0], dz = q[f][1] - q[e][1], l = Math.hypot(dx, dz) || 1, s = Math.min(D, l * .45); q[e][0] += dx / l * s; q[e][1] += dz / l * s; };
        if (D && q.length > 1) { if (pc.cut0) pull(0, 1); if (pc.cut1) pull(q.length - 1, q.length - 2); }
        for (let i = 1; i < q.length; i++) segs.push([...q[i - 1], ...q[i], w]);
        for (let i = 1; i < q.length - 1; i++) joints.push([...q[i], w]);
        if (pc.cut0) cutVias.push([...q[0], vr]); else pads.push([...q[0], w]);
        if (pc.cut1) cutVias.push([...q[q.length - 1], vr]); else pads.push([...q[q.length - 1], w]);
      }
    }
  }
  const unit = new THREE.BoxGeometry(1, 1, 1), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), s = new THREE.Vector3();
  const copper = new THREE.MeshStandardMaterial({ color: new THREE.Color('#7f858d'), metalness: .55, roughness: .4 });
  const lines = new THREE.InstancedMesh(unit, copper, Math.max(1, segs.length));
  segs.forEach(([x0, z0, x1, z1, w], i) => { const len = Math.hypot(x1 - x0, z1 - z0); q4.setFromAxisAngle(up, -Math.atan2(z1 - z0, x1 - x0)); lines.setMatrixAt(i, m4.compose(v.set((x0 + x1) / 2, .14, (z0 + z1) / 2), q4, s.set(len, .08, w))); });
  lines.count = segs.length; lines.instanceMatrix.needsUpdate = true; lines.userData.flat = true; g.add(lines);
  const disc = new THREE.CylinderGeometry(.5, .5, .08, 18);
  const round = new THREE.InstancedMesh(disc, copper, Math.max(1, joints.length));
  joints.forEach(([x, z, w], i) => round.setMatrixAt(i, m4.compose(v.set(x, .14, z), q4.identity(), s.set(w, 1, w))));
  round.count = joints.length; round.instanceMatrix.needsUpdate = true; round.userData.flat = true; g.add(round);
  const padM = new THREE.MeshStandardMaterial({ color: new THREE.Color('#a3a9b1'), metalness: .72, roughness: .32 });
  const ends = new THREE.InstancedMesh(disc, padM, Math.max(1, pads.length));
  pads.forEach(([x, z, w], i) => ends.setMatrixAt(i, m4.compose(v.set(x, .15, z), q4.identity(), s.set(w * 2, 1, w * 2))));
  ends.count = pads.length; ends.instanceMatrix.needsUpdate = true; ends.userData.flat = true; g.add(ends);
  const vias = [...(p.vias || []), ...cutVias];
  if (vias.length) {
    const ring = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, .1, 20), padM, vias.length), hole = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, .12, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color('#060607') }), vias.length);
    vias.forEach(([x, z, r], i) => { const rr = Number(r) || .7; ring.setMatrixAt(i, m4.compose(v.set(x, .16, z), q4.identity(), s.set(rr, 1, rr))); hole.setMatrixAt(i, m4.compose(v.set(x, .17, z), q4.identity(), s.set(rr * .45, 1, rr * .45))); });
    for (const m of [ring, hole]) { m.instanceMatrix.needsUpdate = true; m.userData.flat = true; g.add(m); }
  }
  return g;
}
function update() {}
