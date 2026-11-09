// The dining table: a pale oak top 200 × 90 with eased edges at 75 cm, on two A-frame trestles of round tapered oak
// legs splaying out under each end, each pair joined under the top by a cleat. On it, a white fluted vase holding
// three dried pampas plumes, which breathe on the ambient clock, and a glass carafe with a tumbler near its left end.
// in: the whole table settles onto its legs from 25 cm above, with everything on it; hidden at 0.
function build(p, x) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const H = 75, T = 4, W = 200, D = 90;
  const wood = oak('light'), woodX = oak('light', true);

  // the top: one slab with softly eased edges, its grain running along x
  const top = rbox(W, T, D, 1.4, woodX); top.position.y = H - T; body.add(top);

  // the trestles: at each end a cleat across under the top, and two round tapered legs splaying out from it,
  // apart along z and canted out toward the end
  const up = new THREE.Vector3(0, 1, 0);
  for (const sx of [-1, 1]) {
    const xe = sx * 78;
    const cleat = rbox(9, 5, 70, 1, wood); cleat.position.set(xe, H - T - 5, 0); body.add(cleat);
    for (const sz of [-1, 1]) {
      const foot = new THREE.Vector3(xe + sx * 9, 0, sz * 40), head = new THREE.Vector3(xe, H - T - 3, sz * 25);
      const dir = head.clone().sub(foot), len = dir.length();
      const leg = cyl(2.4, len, wood, 14, 3.5);
      leg.position.copy(foot); leg.quaternion.setFromUnitVectors(up, dir.normalize()); body.add(leg);
    }
  }

  // the fluted vase at the centre: a turned white cylinder with fine vertical ribs, 30 cm tall
  const vp = [[0, 0], [5.4, 0], [5.8, .8], [5.8, 29.2], [5.5, 30], [4.7, 30], [4.7, 4], [0, 4]];
  const vase = lathe(vp, ceramic(P.ceramic), 120), vg = vase.geometry.clone(), vpos = vg.attributes.position;
  for (let i = 0; i < vpos.count; i++) {
    const vx = vpos.getX(i), vz = vpos.getZ(i), r = Math.hypot(vx, vz);
    if (r > 5.2) { const a = Math.atan2(vz, vx), k = 1 + .028 * Math.cos(a * 24); vpos.setX(i, vx * k); vpos.setZ(i, vz * k); }
  }
  vg.computeVertexNormals(); vase.geometry = vg;
  vase.position.set(0, H, 0); body.add(vase);

  // three pampas plumes fanning out of it to about 110 cm above the table
  const plumes = [], tilts = [[-.32, .08, 96], [.04, -.1, 104], [.36, .12, 92]];
  tilts.forEach(([tz, tx, len], i) => {
    const tilt = new THREE.Group(); tilt.position.set(0, H + 6, 0); tilt.rotation.set(tx, i * .9, tz);
    const sway = new THREE.Group(); sway.add(plume(len)); tilt.add(sway); body.add(tilt); plumes.push(sway);
  });

  // the carafe and a tumbler near the left end, clear glass with a little water
  const water = cached('tableWater', () => new THREE.MeshStandardMaterial({ color: P.sky, transparent: true, opacity: .22, roughness: .05, depthWrite: false }));
  const carafe = lathe([[0, 0], [4.6, 0], [4.8, .6], [4.8, 15], [3.6, 18.5], [2.3, 20.5], [2.3, 24], [2.6, 24.4], [2.1, 24.4], [1.9, 20.5], [3.3, 18.4], [4.4, 15], [4.4, .8], [0, .8]], glassMat(), 40);
  carafe.position.set(-62, H, -10); carafe.userData.flat = true; body.add(carafe);
  const cw = lathe([[0, .8], [4.3, .8], [4.3, 11], [0, 11]], water, 32); cw.position.copy(carafe.position); cw.userData.flat = true; body.add(cw);
  const glass = lathe([[0, 0], [3.3, 0], [3.5, 9], [3.2, 9], [3, .9], [0, .9]], glassMat(), 32);
  glass.position.set(-74, H, 4); glass.userData.flat = true; body.add(glass);
  const gw = lathe([[0, .9], [3.05, .9], [3.15, 4.5], [0, 4.5]], water, 24); gw.position.copy(glass.position); gw.userData.flat = true; body.add(gw);

  g.userData.body = body; g.userData.plumes = plumes;
  return g;
}
function update(g, p, ch, x) {
  settle(g.userData.body, ch.in ?? 0, 25);
  const t = (x && x.t) || 0;
  g.userData.plumes.forEach((m, i) => leafSway(m, t, 1.1, i * 2.1 + 1));
}
