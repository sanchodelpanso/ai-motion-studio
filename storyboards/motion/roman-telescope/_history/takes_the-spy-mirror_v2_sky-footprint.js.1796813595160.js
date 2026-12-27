function build(p) {
  const g = new THREE.Group();
  g.name = 'sky-footprint';
  const W = 5400, H = 2700, cols = 6, rows = 3;
  const cw = W / cols, chh = H / rows;

  const frameGrp = new THREE.Group();
  g.add(frameGrp);

  const borderMat = new THREE.LineBasicMaterial({ color: P.cyan, transparent: true, opacity: 0.95 });
  const cellMat = new THREE.LineBasicMaterial({ color: P.cyanSoft, transparent: true, opacity: 0.35 });
  const rayMat = new THREE.LineBasicMaterial({ color: P.cyan, transparent: true, opacity: 0.28 });

  const bPts = [
    new THREE.Vector3(-W / 2, -H / 2, 0),
    new THREE.Vector3( W / 2, -H / 2, 0),
    new THREE.Vector3( W / 2,  H / 2, 0),
    new THREE.Vector3(-W / 2,  H / 2, 0),
    new THREE.Vector3(-W / 2, -H / 2, 0),
  ];
  frameGrp.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(bPts), borderMat));

  const arm = 360;
  const brkMat = new THREE.LineBasicMaterial({ color: P.cyanWhite, transparent: true, opacity: 0.95 });
  const corners = [
    [[-W / 2, -H / 2], [1, 1]],
    [[ W / 2, -H / 2], [-1, 1]],
    [[ W / 2,  H / 2], [-1, -1]],
    [[-W / 2,  H / 2], [1, -1]],
  ];
  for (const [[cx, cy], [sx, sy]] of corners) {
    const pts = [
      new THREE.Vector3(cx, cy + sy * arm, 10),
      new THREE.Vector3(cx, cy, 10),
      new THREE.Vector3(cx + sx * arm, cy, 10),
    ];
    frameGrp.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), brkMat));
  }

  const gridVerts = [];
  for (let i = 1; i < cols; i++) {
    const x = -W / 2 + i * cw;
    gridVerts.push(new THREE.Vector3(x, -H / 2, 0), new THREE.Vector3(x, H / 2, 0));
  }
  for (let j = 1; j < rows; j++) {
    const y = -H / 2 + j * chh;
    gridVerts.push(new THREE.Vector3(-W / 2, y, 0), new THREE.Vector3(W / 2, y, 0));
  }
  frameGrp.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(gridVerts), cellMat));

  const fillMat = new THREE.MeshBasicMaterial({ color: P.cyan, transparent: true, opacity: 0.06, side: THREE.DoubleSide, depthWrite: false });
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      if (i === 4 && j === 1) continue;
      const tile = new THREE.Mesh(new THREE.PlaneGeometry(cw - 40, chh - 40), fillMat);
      tile.position.set(-W / 2 + (i + 0.5) * cw, -H / 2 + (j + 0.5) * chh, -2);
      frameGrp.add(tile);
    }
  }

  const rayVerts = [];
  const ap = new THREE.Vector3(-400, -150, -3400);
  for (const [cx, cy] of [[-W / 2, -H / 2], [W / 2, -H / 2], [W / 2, H / 2], [-W / 2, H / 2]]) {
    rayVerts.push(ap.clone(), new THREE.Vector3(cx, cy, 0));
  }
  const rays = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(rayVerts), rayMat);
  g.add(rays);

  const hubbleGrp = new THREE.Group();
  const hx = -W / 2 + 4.5 * cw, hy = -H / 2 + 1.5 * chh;
  hubbleGrp.position.set(hx, hy, 18);
  const hs = 280;
  const hFill = new THREE.Mesh(
    new THREE.PlaneGeometry(hs, hs),
    new THREE.MeshBasicMaterial({ color: P.amber, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false })
  );
  hubbleGrp.add(hFill);
  const hBorder = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-hs / 2, -hs / 2, 4),
      new THREE.Vector3( hs / 2, -hs / 2, 4),
      new THREE.Vector3( hs / 2,  hs / 2, 4),
      new THREE.Vector3(-hs / 2,  hs / 2, 4),
      new THREE.Vector3(-hs / 2, -hs / 2, 4),
    ]),
    new THREE.LineBasicMaterial({ color: P.amber, transparent: true, opacity: 1 })
  );
  hubbleGrp.add(hBorder);
  frameGrp.add(hubbleGrp);

  g.userData = { frameGrp, rays, hubbleGrp, borderMat, cellMat, rayMat, brkMat, fillMat };
  return g;
}

function update(g, p, ch) {
  const u = g.userData;
  const rev = clamp01(ch && ch.reveal != null ? ch.reveal : 0);
  const hub = clamp01(ch && ch.hubble != null ? ch.hubble : 0);
  g.visible = rev > 0.005;
  if (!g.visible) return;
  const k = eio(rev);
  u.frameGrp.scale.set(0.15 + 0.85 * k, 0.15 + 0.85 * k, 1);
  u.frameGrp.position.z = -2400 * (1 - k);
  u.borderMat.opacity = 0.95 * k;
  u.brkMat.opacity = 0.95 * k;
  u.cellMat.opacity = 0.38 * k;
  u.fillMat.opacity = 0.07 * k;
  u.rayMat.opacity = 0.30 * k;

  const hk = eio(hub);
  u.hubbleGrp.visible = hk > 0.01;
  u.hubbleGrp.scale.setScalar(0.3 + 0.7 * hk);

  HUD.obj.footprint = u.frameGrp;
  HUD.obj.hubbleSq = u.hubbleGrp;
}