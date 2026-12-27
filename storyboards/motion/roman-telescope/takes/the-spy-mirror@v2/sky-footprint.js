function build(p) {
  const g = new THREE.Group();
  g.name = 'sky-footprint';
  const W = 5600, H = 2800, cols = 6, rows = 3;
  const cw = W / cols, chh = H / rows;
  const barT = 34, barD = 26;

  const frameGrp = new THREE.Group();
  g.add(frameGrp);

  // Solid luminous outer frame bars (reads crisply at any camera distance)
  const frameMat = new THREE.MeshBasicMaterial({ color: P.cyan, transparent: true, opacity: 0.92, toneMapped: false });
  const brkMat = new THREE.MeshBasicMaterial({ color: P.cyanWhite, transparent: true, opacity: 0.98, toneMapped: false });
  const divMat = new THREE.MeshBasicMaterial({ color: P.cyanSoft, transparent: true, opacity: 0.42, toneMapped: false });

  const topBar = new THREE.Mesh(new THREE.BoxGeometry(W + barT, barT, barD), frameMat);
  topBar.position.set(0, H / 2, 0);
  const botBar = new THREE.Mesh(new THREE.BoxGeometry(W + barT, barT, barD), frameMat);
  botBar.position.set(0, -H / 2, 0);
  const leftBar = new THREE.Mesh(new THREE.BoxGeometry(barT, H + barT, barD), frameMat);
  leftBar.position.set(-W / 2, 0, 0);
  const rightBar = new THREE.Mesh(new THREE.BoxGeometry(barT, H + barT, barD), frameMat);
  rightBar.position.set(W / 2, 0, 0);
  frameGrp.add(topBar, botBar, leftBar, rightBar);

  // Precision 3D corner L-brackets
  const arm = 420, bt = 52;
  const corners = [
    [-W / 2, -H / 2, 1, 1],
    [ W / 2, -H / 2, -1, 1],
    [ W / 2,  H / 2, -1, -1],
    [-W / 2,  H / 2, 1, -1],
  ];
  for (const [cx, cy, sx, sy] of corners) {
    const hArm = new THREE.Mesh(new THREE.BoxGeometry(arm, bt, barD + 16), brkMat);
    hArm.position.set(cx + sx * (arm / 2 - bt / 2), cy, 8);
    const vArm = new THREE.Mesh(new THREE.BoxGeometry(bt, arm, barD + 16), brkMat);
    vArm.position.set(cx, cy + sy * (arm / 2 - bt / 2), 8);
    frameGrp.add(hArm, vArm);
  }

  // 18-cell interior divider bars (6x3 detector array geometry)
  for (let i = 1; i < cols; i++) {
    const x = -W / 2 + i * cw;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(16, H - barT, 12), divMat);
    bar.position.set(x, 0, 0);
    frameGrp.add(bar);
  }
  for (let j = 1; j < rows; j++) {
    const y = -H / 2 + j * chh;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(W - barT, 16, 12), divMat);
    bar.position.set(0, y, 0);
    frameGrp.add(bar);
  }

  // 18 detector cells: real Carina sky projection inside 17 cells; cell (4,1) left unfilled for Hubble amber square
  const skyTex = typeof __tex === 'function' ? __tex('carina') : null;
  const skyMat = new THREE.MeshBasicMaterial({
    color: skyTex ? '#B8E8FF' : P.cyan,
    map: skyTex || null,
    transparent: true,
    opacity: skyTex ? 0.44 : 0.10,
    side: THREE.DoubleSide,
    depthWrite: false,
    toneMapped: false,
  });
  const glassMat = new THREE.MeshBasicMaterial({
    color: P.cyan,
    transparent: true,
    opacity: 0.08,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const cellTiles = [];
  const gap = 36;
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      if (i === 4 && j === 1) continue; // Rule: no fill wherever amber sits on it
      const geo = new THREE.PlaneGeometry(cw - gap, chh - gap);
      // Map each tile's UVs to its matching slice of the full Carina mosaic
      const u0 = (i + 0.02) / cols, u1 = (i + 0.98) / cols;
      const v0 = (j + 0.02) / rows, v1 = (j + 0.98) / rows;
      const uv = geo.attributes.uv;
      uv.setXY(0, u0, v1);
      uv.setXY(1, u1, v1);
      uv.setXY(2, u0, v0);
      uv.setXY(3, u1, v0);
      const tile = new THREE.Mesh(geo, skyMat);
      tile.position.set(-W / 2 + (i + 0.5) * cw, -H / 2 + (j + 0.5) * chh, -6);
      frameGrp.add(tile);
      cellTiles.push(tile);

      const tint = new THREE.Mesh(new THREE.PlaneGeometry(cw - gap, chh - gap), glassMat);
      tint.position.set(-W / 2 + (i + 0.5) * cw, -H / 2 + (j + 0.5) * chh, -3);
      frameGrp.add(tint);
    }
  }

  // Volumetric optical frustum from Roman's aperture out to the 4 corners of the footprint
  const ap = new THREE.Vector3(-850, -180, -3400);
  const cPts = [
    new THREE.Vector3(-W / 2, -H / 2, 0),
    new THREE.Vector3( W / 2, -H / 2, 0),
    new THREE.Vector3( W / 2,  H / 2, 0),
    new THREE.Vector3(-W / 2,  H / 2, 0),
  ];
  const rayMat = new THREE.LineBasicMaterial({ color: P.cyan, transparent: true, opacity: 0.42 });
  const rayVerts = [];
  for (const cp of cPts) rayVerts.push(ap.clone(), cp.clone());
  const rays = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(rayVerts), rayMat);
  g.add(rays);

  // Subtle translucent frustum side walls (4 triangles from aperture to edges)
  const conePositions = [];
  for (let i = 0; i < 4; i++) {
    const a = cPts[i], b = cPts[(i + 1) % 4];
    conePositions.push(ap.x, ap.y, ap.z, a.x, a.y, a.z, b.x, b.y, b.z);
  }
  const coneGeo = new THREE.BufferGeometry();
  coneGeo.setAttribute('position', new THREE.Float32BufferAttribute(conePositions, 3));
  const coneMat = new THREE.MeshBasicMaterial({
    color: P.cyan,
    transparent: true,
    opacity: 0.045,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const cone = new THREE.Mesh(coneGeo, coneMat);
  g.add(cone);

  // Hubble's tiny 1x amber comparison square in the unfilled cell (4, 1)
  const hubbleGrp = new THREE.Group();
  const hx = -W / 2 + 4.5 * cw, hy = -H / 2 + 1.5 * chh;
  hubbleGrp.position.set(hx, hy, 22);
  const hs = 310, hbt = 26;
  const hAmberMat = new THREE.MeshBasicMaterial({ color: P.amber, transparent: true, opacity: 1.0, toneMapped: false });
  const hFillMat = new THREE.MeshBasicMaterial({ color: P.amber, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false, toneMapped: false });

  hubbleGrp.add(new THREE.Mesh(new THREE.PlaneGeometry(hs - hbt, hs - hbt), hFillMat));
  const hTop = new THREE.Mesh(new THREE.BoxGeometry(hs + hbt, hbt, 18), hAmberMat); hTop.position.set(0, hs / 2, 4);
  const hBot = new THREE.Mesh(new THREE.BoxGeometry(hs + hbt, hbt, 18), hAmberMat); hBot.position.set(0, -hs / 2, 4);
  const hLft = new THREE.Mesh(new THREE.BoxGeometry(hbt, hs + hbt, 18), hAmberMat); hLft.position.set(-hs / 2, 0, 4);
  const hRgt = new THREE.Mesh(new THREE.BoxGeometry(hbt, hs + hbt, 18), hAmberMat); hRgt.position.set(hs / 2, 0, 4);
  hubbleGrp.add(hTop, hBot, hLft, hRgt);

  // Outer reticle ticks around Hubble square so it pops clearly against the dark unfilled cell
  const tickMat = new THREE.MeshBasicMaterial({ color: P.amberSoft, transparent: true, opacity: 0.85, toneMapped: false });
  for (const [dx, dy, tw, th] of [[0, hs * 0.78, 12, 85], [0, -hs * 0.78, 12, 85], [hs * 0.78, 0, 85, 12], [-hs * 0.78, 0, 85, 12]]) {
    const tk = new THREE.Mesh(new THREE.BoxGeometry(tw, th, 10), tickMat);
    tk.position.set(dx, dy, 4);
    hubbleGrp.add(tk);
  }
  frameGrp.add(hubbleGrp);

  g.userData = { frameGrp, rays, cone, hubbleGrp, frameMat, brkMat, divMat, skyMat, glassMat, rayMat, coneMat, hAmberMat, hFillMat, skyTexBound: !!skyTex };
  return g;
}

function update(g, p, ch) {
  const u = g.userData;
  const rev = clamp01(ch && ch.reveal != null ? ch.reveal : 0);
  const hub = clamp01(ch && ch.hubble != null ? ch.hubble : 0);
  g.visible = rev > 0.005;
  if (!g.visible) return;

  // Bind Carina texture once loaded if it wasn't ready at build time
  if (!u.skyTexBound && typeof __tex === 'function') {
    const t = __tex('carina');
    if (t) {
      u.skyMat.map = t;
      u.skyMat.color.set('#B8E8FF');
      u.skyMat.needsUpdate = true;
      u.skyTexBound = true;
    }
  }

  const k = eio(rev);
  u.frameGrp.scale.set(0.18 + 0.82 * k, 0.18 + 0.82 * k, 1);
  u.frameGrp.position.z = -2400 * (1 - k);
  u.frameMat.opacity = 0.92 * k;
  u.brkMat.opacity = 0.98 * k;
  u.divMat.opacity = 0.44 * k;
  u.skyMat.opacity = (u.skyTexBound ? 0.46 : 0.12) * k;
  u.glassMat.opacity = 0.08 * k;
  u.rayMat.opacity = 0.42 * k;
  u.coneMat.opacity = 0.048 * k;

  const hk = eio(hub);
  u.hubbleGrp.visible = hk > 0.01;
  u.hubbleGrp.scale.setScalar(0.3 + 0.7 * hk);
  u.hAmberMat.opacity = hk;
  u.hFillMat.opacity = 0.30 * hk;

  HUD.obj.footprint = u.frameGrp;
  HUD.obj.hubbleSq = u.hubbleGrp;
}