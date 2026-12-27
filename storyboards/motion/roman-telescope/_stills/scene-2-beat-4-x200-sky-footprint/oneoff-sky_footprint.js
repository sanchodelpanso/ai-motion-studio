function build(p) {
  const g = new THREE.Group();
  // Plane facing -X / slightly toward camera, positioned in front of Roman's aperture
  // Width 4800 mm, height 2400 mm (2:1 aspect, 6x3 = 18 cells)
  const W = 4800, H = 2400, cols = 6, rows = 3;
  const cw = W / cols, ch = H / rows;

  // Cyan outline frame (2px look -> 32mm tube/bars)
  const lineMat = glowMat(P.cyan, 1.4);
  const faintMat = new THREE.MeshBasicMaterial({ color: P.cyan, transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false });
  const cellLineMat = new THREE.MeshBasicMaterial({ color: P.cyan, transparent: true, opacity: 0.45 });

  // Fill cells EXCEPT cell (col=4, row=1) where Hubble's amber square sits (no cyan fill behind amber!)
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (c === 4 && r === 1) continue;
      const cell = new THREE.Mesh(new THREE.PlaneGeometry(cw - 45, ch - 45), faintMat);
      cell.position.set(0, (r - 1) * ch, (c - 2.5) * cw);
      cell.rotation.y = Math.PI / 2;
      g.add(cell);
    }
  }

  // Grid lines (rotated into YZ plane)
  const pts = [];
  for (let c = 0; c <= cols; c++) {
    const z = -W / 2 + c * cw;
    pts.push(new THREE.Vector3(0, -H / 2, z), new THREE.Vector3(0, H / 2, z));
  }
  for (let r = 0; r <= rows; r++) {
    const y = -H / 2 + r * ch;
    pts.push(new THREE.Vector3(0, y, -W / 2), new THREE.Vector3(0, y, W / 2));
  }
  const gridGeo = new THREE.BufferGeometry().setFromPoints(pts);
  g.add(new THREE.LineSegments(gridGeo, new THREE.LineBasicMaterial({ color: P.cyan, transparent: true, opacity: 0.6 })));

  // Outer glowing border bars
  const barT = 36;
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(barT, barT, W + barT), lineMat); topBar.position.set(0, H / 2, 0); g.add(topBar);
  const botBar = new THREE.Mesh(new THREE.BoxGeometry(barT, barT, W + barT), lineMat); botBar.position.set(0, -H / 2, 0); g.add(botBar);
  const lBar = new THREE.Mesh(new THREE.BoxGeometry(barT, H, barT), lineMat); lBar.position.set(0, 0, -W / 2); g.add(lBar);
  const rBar = new THREE.Mesh(new THREE.BoxGeometry(barT, H, barT), lineMat); rBar.position.set(0, 0, W / 2); g.add(rBar);

  // Hubble's tiny amber 1/200th square inside cell (4,1): area = (W*H)/200 -> ~240x240 mm
  const hSize = 310;
  const hy = 0, hz = (4 - 2.5) * cw;
  const hFill = new THREE.Mesh(new THREE.PlaneGeometry(hSize, hSize), new THREE.MeshBasicMaterial({ color: P.amber, transparent: true, opacity: 0.55, side: THREE.DoubleSide }));
  hFill.position.set(10, hy, hz); hFill.rotation.y = Math.PI / 2; g.add(hFill);
  const hMat = glowMat(P.amber, 1.6);
  const hb1 = new THREE.Mesh(new THREE.BoxGeometry(24, 24, hSize + 24), hMat); hb1.position.set(14, hy + hSize / 2, hz); g.add(hb1);
  const hb2 = new THREE.Mesh(new THREE.BoxGeometry(24, 24, hSize + 24), hMat); hb2.position.set(14, hy - hSize / 2, hz); g.add(hb2);
  const hb3 = new THREE.Mesh(new THREE.BoxGeometry(24, hSize, 24), hMat); hb3.position.set(14, hy, hz - hSize / 2); g.add(hb3);
  const hb4 = new THREE.Mesh(new THREE.BoxGeometry(24, hSize, 24), hMat); hb4.position.set(14, hy, hz + hSize / 2); g.add(hb4);

  // Faint projection rays back toward Roman's aperture (+X by 2600 mm)
  const rayPts = [
    new THREE.Vector3(0, H/2, -W/2), new THREE.Vector3(2200, 600, -700),
    new THREE.Vector3(0, H/2, W/2), new THREE.Vector3(2200, 600, 700),
    new THREE.Vector3(0, -H/2, -W/2), new THREE.Vector3(2200, -600, -700),
    new THREE.Vector3(0, -H/2, W/2), new THREE.Vector3(2200, -600, 700),
  ];
  g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(rayPts), new THREE.LineBasicMaterial({ color: P.cyan, transparent: true, opacity: 0.35 })));

  HUD.obj['footprint'] = g;
  return g;
}
function update(g, p, ch) {}