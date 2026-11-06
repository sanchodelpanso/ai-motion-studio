// The board's wiring between its parts: bundles of copper traces under the solder mask (bundles: [[[[x, z], …], n,
// gap, width], …]: a middle line, how many traces, how far apart, how wide), every lane parallel to the middle and
// mitred round its 45-degree corners, rounded where it bends, a small pad where it ends; and vias (vias: [[x, z, r],
// …]) as plated rings round a dark hole. Light grey with a soft sheen on the dark board, as the creator's reference has
// them: every route reads, none catches the eye.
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
  for (const [pts, n, gap, w] of p.bundles || []) {
    const P = pts.map(q => [Number(q[0]), Number(q[1])]), k0 = (n - 1) / 2;
    for (let k = 0; k < n; k++) {
      const q = lane(P, (k - k0) * gap);
      for (let i = 1; i < q.length; i++) segs.push([...q[i - 1], ...q[i], w]);
      for (let i = 1; i < q.length - 1; i++) joints.push([...q[i], w]);
      pads.push([...q[0], w], [...q[q.length - 1], w]);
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
  const vias = p.vias || [];
  if (vias.length) {
    const ring = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, .1, 20), padM, vias.length), hole = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, .12, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color('#060607') }), vias.length);
    vias.forEach(([x, z, r], i) => { const rr = Number(r) || .7; ring.setMatrixAt(i, m4.compose(v.set(x, .16, z), q4.identity(), s.set(rr, 1, rr))); hole.setMatrixAt(i, m4.compose(v.set(x, .17, z), q4.identity(), s.set(rr * .45, 1, rr * .45))); });
    for (const m of [ring, hole]) { m.instanceMatrix.needsUpdate = true; m.userData.flat = true; g.add(m); }
  }
  return g;
}
function update() {}
