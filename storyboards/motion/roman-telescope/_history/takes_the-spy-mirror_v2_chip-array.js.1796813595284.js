function build(p) {
  const g = new THREE.Group();
  g.name = 'chip-array';

  const cols = 6, rows = 3;
  const cw = 340, chh = 340, gap = 70;
  const W = cols * cw + (cols - 1) * gap + 320;
  const H = rows * chh + (rows - 1) * gap + 320;

  const tray = new THREE.Group();
  g.add(tray);

  const plate = new THREE.Mesh(new THREE.BoxGeometry(W, H, 110), SKIN.anodized());
  plate.position.z = -70;
  tray.add(plate);

  const bPts = [
    new THREE.Vector3(-W / 2 - 40, -H / 2 - 40, 25),
    new THREE.Vector3( W / 2 + 40, -H / 2 - 40, 25),
    new THREE.Vector3( W / 2 + 40,  H / 2 + 40, 25),
    new THREE.Vector3(-W / 2 - 40,  H / 2 + 40, 25),
    new THREE.Vector3(-W / 2 - 40, -H / 2 - 40, 25),
  ];
  const frameLine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(bPts),
    new THREE.LineBasicMaterial({ color: P.cyan, transparent: true, opacity: 0.85 })
  );
  tray.add(frameLine);

  const ceramicMat = SKIN['ceramic-dark']();
  const goldMat = SKIN.gold();
  const chips = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = -((cols - 1) / 2) * (cw + gap) + c * (cw + gap);
      const cy = ((rows - 1) / 2) * (chh + gap) - r * (chh + gap);
      const unit = new THREE.Group();
      unit.position.set(cx, cy, 0);

      const sub = new THREE.Mesh(new THREE.BoxGeometry(cw, chh, 48), ceramicMat);
      unit.add(sub);

      const dMat = SKIN.detector();
      const face = new THREE.Mesh(new THREE.PlaneGeometry(cw - 44, chh - 44), dMat);
      face.position.z = 26;
      unit.add(face);

      const leadGeo = new THREE.BoxGeometry(cw - 60, 18, 12);
      const topL = new THREE.Mesh(leadGeo, goldMat);
      topL.position.set(0, chh / 2 - 14, 24);
      const botL = new THREE.Mesh(leadGeo, goldMat);
      botL.position.set(0, -chh / 2 + 14, 24);
      unit.add(topL, botL);

      const glow = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(-cw / 2, -chh / 2, 30),
          new THREE.Vector3( cw / 2, -chh / 2, 30),
          new THREE.Vector3( cw / 2,  chh / 2, 30),
          new THREE.Vector3(-cw / 2,  chh / 2, 30),
          new THREE.Vector3(-cw / 2, -chh / 2, 30),
        ]),
        new THREE.LineBasicMaterial({ color: P.cyanWhite, transparent: true, opacity: 0 })
      );
      unit.add(glow);

      tray.add(unit);
      chips.push({ unit, glow });
    }
  }

  const railMat = new THREE.LineBasicMaterial({ color: P.cyanSoft, transparent: true, opacity: 0.4 });
  const railVerts = [];
  for (const [rx, ry] of [[-W / 2, -H / 2], [W / 2, -H / 2], [W / 2, H / 2], [-W / 2, H / 2]]) {
    railVerts.push(new THREE.Vector3(rx, ry, -120), new THREE.Vector3(rx * 0.45 + 1800, ry * 0.45, -1800));
  }
  const rails = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(railVerts), railMat);
  g.add(rails);

  g.userData = { tray, rails, railMat, chips };
  return g;
}

function update(g, p, ch) {
  const u = g.userData;
  const pull = clamp01(ch && ch.pull != null ? ch.pull : 0);
  const scan = clamp01(ch && ch.scan != null ? ch.scan : 0);
  g.visible = pull > 0.005;
  if (!g.visible) return;

  const k = eio(pull);
  u.tray.position.set(1800 * (1 - k), 0, -1600 * (1 - k));
  u.tray.scale.setScalar(0.25 + 0.75 * k);
  u.railMat.opacity = 0.45 * k;

  const active = scan * 20;
  for (let i = 0; i < u.chips.length; i++) {
    const d = Math.max(0, 1 - Math.abs(active - i) * 0.45);
    u.chips[i].glow.material.opacity = scan > 0.01 ? 0.15 + 0.85 * d : 0;
  }

  HUD.obj.chips = u.tray;
}