function build(p) {
  const g = new THREE.Group();
  g.name = 'chip-array';

  const cols = 6, rows = 3;
  const cw = 330, chh = 330, gap = 66;
  const innerW = cols * cw + (cols - 1) * gap;
  const innerH = rows * chh + (rows - 1) * gap;
  const W = innerW + 380;
  const H = innerH + 380;

  const tray = new THREE.Group();
  g.add(tray);

  const molyMat = SKIN.moly();
  const anodMat = SKIN.anodized();
  const steelMat = SKIN.steel();
  const darkMat = SKIN['ceramic-dark']();
  const edgeMat = SKIN['detector-edge']();
  const goldMat = SKIN.gold();
  const copperMat = SKIN.copper();
  const blackMat = SKIN.black();

  // 1. Machined molybdenum cryogenic cold-plate base + rear structural stiffening frame
  const basePlate = new THREE.Mesh(new THREE.BoxGeometry(W, H, 88), molyMat);
  basePlate.position.z = -95;
  basePlate.castShadow = true; basePlate.receiveShadow = true;
  tray.add(basePlate);

  // Rear cooling manifold block & electronics housing
  const rearHousing = new THREE.Mesh(new THREE.BoxGeometry(W * 0.86, H * 0.82, 165), anodMat);
  rearHousing.position.z = -215;
  tray.add(rearHousing);

  // Structural ribs on the rear housing
  for (let i = -2; i <= 2; i++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(44, H * 0.84, 52), steelMat);
    rib.position.set(i * 420, 0, -310);
    tray.add(rib);
  }

  // 2. Stepped optical baffle shroud framing the 18-chip focal plane
  const shroudT = 110, shroudD = 120;
  const sTop = new THREE.Mesh(new THREE.BoxGeometry(W + 40, shroudT, shroudD), anodMat);
  sTop.position.set(0, H / 2 - shroudT / 2 + 20, -10);
  const sBot = new THREE.Mesh(new THREE.BoxGeometry(W + 40, shroudT, shroudD), anodMat);
  sBot.position.set(0, -H / 2 + shroudT / 2 - 20, -10);
  const sLft = new THREE.Mesh(new THREE.BoxGeometry(shroudT, H + 40, shroudD), anodMat);
  sLft.position.set(-W / 2 + shroudT / 2 - 20, 0, -10);
  const sRgt = new THREE.Mesh(new THREE.BoxGeometry(shroudT, H + 40, shroudD), anodMat);
  sRgt.position.set(W / 2 - shroudT / 2 + 20, 0, -10);
  tray.add(sTop, sBot, sLft, sRgt);

  // Inner matte-black light-trap liner behind the chips
  const cavity = new THREE.Mesh(new THREE.BoxGeometry(innerW + 90, innerH + 90, 20), blackMat);
  cavity.position.z = -44;
  tray.add(cavity);

  // 3. Precision hex mounting bolts around the perimeter flange
  const boltGeo = new THREE.CylinderGeometry(24, 24, 32, 6);
  boltGeo.rotateX(Math.PI / 2);
  const boltPos = [];
  for (let i = 0; i < 6; i++) {
    const bx = -W / 2 + 120 + i * ((W - 240) / 5);
    boltPos.push([bx, H / 2 - 36], [bx, -H / 2 + 36]);
  }
  for (let j = 1; j < 3; j++) {
    const by = -H / 2 + j * (H / 3);
    boltPos.push([-W / 2 + 36, by], [W / 2 - 36, by]);
  }
  for (const [bx, by] of boltPos) {
    const b = new THREE.Mesh(boltGeo, steelMat);
    b.position.set(bx, by, 54);
    tray.add(b);
  }

  // 4. Copper thermal straps & gold flex-cable harnesses on top/bottom edges
  for (let i = 0; i < 6; i++) {
    const hx = -((cols - 1) / 2) * (cw + gap) + i * (cw + gap);
    for (const sy of [-1, 1]) {
      // Gold flex-circuit ribbon exiting each column to rear electronics
      const flex = new THREE.Mesh(new THREE.BoxGeometry(140, 95, 16), goldMat);
      flex.position.set(hx, sy * (H / 2 + 38), -65);
      tray.add(flex);
      const bend = new THREE.Mesh(new THREE.BoxGeometry(140, 18, 145), goldMat);
      bend.position.set(hx, sy * (H / 2 + 78), -130);
      tray.add(bend);
    }
  }
  // Two heavy braided copper cryogenic thermal straps on left & right sides
  for (const sx of [-1, 1]) {
    const lug = new THREE.Mesh(new THREE.BoxGeometry(85, 280, 95), copperMat);
    lug.position.set(sx * (W / 2 + 52), 0, -95);
    tray.add(lug);
    for (const dy of [-85, 85]) {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(28, 28, 110, 12), goldMat);
      cap.rotation.z = Math.PI / 2;
      cap.position.set(sx * (W / 2 + 60), dy, -95);
      tray.add(cap);
    }
  }

  // 5. Crisp cyan telemetry corner brackets on the front shroud
  const brkMat = new THREE.MeshBasicMaterial({ color: P.cyan, transparent: true, opacity: 0.9, toneMapped: false });
  const arm = 220, bt = 18;
  for (const [cx, cy, sx, sy] of [[-W / 2 - 28, -H / 2 - 28, 1, 1], [W / 2 + 28, -H / 2 - 28, -1, 1], [W / 2 + 28, H / 2 + 28, -1, -1], [-W / 2 - 28, H / 2 + 28, 1, -1]]) {
    const hA = new THREE.Mesh(new THREE.BoxGeometry(arm, bt, 14), brkMat);
    hA.position.set(cx + sx * (arm / 2), cy, 66);
    const vA = new THREE.Mesh(new THREE.BoxGeometry(bt, arm, 14), brkMat);
    vA.position.set(cx, cy + sy * (arm / 2), 66);
    tray.add(hA, vA);
  }

  // 6. 18 H4RG-10 Detector Chips (3x6 array): ceramic carrier, metallic bezel, iridescent blue HgCdTe die, gold bond pads
  const chips = [];
  const dieGeo = new THREE.BoxGeometry(cw - 48, chh - 48, 14);
  const subGeo = new THREE.BoxGeometry(cw, chh, 52);
  const bezelH = new THREE.BoxGeometry(cw - 16, 14, 24);
  const bezelV = new THREE.BoxGeometry(14, chh - 16, 24);
  const padGeo = new THREE.BoxGeometry(22, 14, 12);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = -((cols - 1) / 2) * (cw + gap) + c * (cw + gap);
      const cy = ((rows - 1) / 2) * (chh + gap) - r * (chh + gap);
      const unit = new THREE.Group();
      unit.position.set(cx, cy, -10);

      // Ceramic substrate + dark metallic edge bezel
      const sub = new THREE.Mesh(subGeo, darkMat);
      unit.add(sub);

      const bzT = new THREE.Mesh(bezelH, edgeMat); bzT.position.set(0, chh / 2 - 10, 22);
      const bzB = new THREE.Mesh(bezelH, edgeMat); bzB.position.set(0, -chh / 2 + 10, 22);
      const bzL = new THREE.Mesh(bezelV, edgeMat); bzL.position.set(-cw / 2 + 10, 0, 22);
      const bzR = new THREE.Mesh(bezelV, edgeMat); bzR.position.set(cw / 2 - 10, 0, 22);
      unit.add(bzT, bzB, bzL, bzR);

      // Iridescent blue detector die (filmMat)
      const dMat = SKIN.detector();
      const face = new THREE.Mesh(dieGeo, dMat);
      face.position.z = 26;
      unit.add(face);

      // Row of 6 fine gold wire-bond pads along top & bottom edges of each chip
      for (let k = 0; k < 6; k++) {
        const px = -cw * 0.34 + k * (cw * 0.68 / 5);
        const pTop = new THREE.Mesh(padGeo, goldMat); pTop.position.set(px, chh / 2 - 22, 34);
        const pBot = new THREE.Mesh(padGeo, goldMat); pBot.position.set(px, -chh / 2 + 22, 34);
        unit.add(pTop, pBot);
      }

      // Active-scan cyan perimeter highlight (3D thin frame, glows as scan sweeps 1..18)
      const gMat = new THREE.MeshBasicMaterial({ color: P.cyanWhite, transparent: true, opacity: 0, toneMapped: false });
      const glowGrp = new THREE.Group();
      const gT = new THREE.Mesh(new THREE.BoxGeometry(cw + 12, 14, 12), gMat); gT.position.set(0, chh / 2 + 4, 42);
      const gB = new THREE.Mesh(new THREE.BoxGeometry(cw + 12, 14, 12), gMat); gB.position.set(0, -chh / 2 - 4, 42);
      const gL = new THREE.Mesh(new THREE.BoxGeometry(14, chh + 12, 12), gMat); gL.position.set(-cw / 2 - 4, 0, 42);
      const gR = new THREE.Mesh(new THREE.BoxGeometry(14, chh + 12, 12), gMat); gR.position.set(cw / 2 + 4, 0, 42);
      glowGrp.add(gT, gB, gL, gR);
      unit.add(glowGrp);

      tray.add(unit);
      chips.push({ unit, gMat });
    }
  }

  // 7. Subtle exploded-view alignment projection lines back toward Roman's instrument bay
  const railMat = new THREE.LineBasicMaterial({ color: P.cyanSoft, transparent: true, opacity: 0.42 });
  const railVerts = [];
  for (const [rx, ry] of [[-W / 2, -H / 2], [W / 2, -H / 2], [W / 2, H / 2], [-W / 2, H / 2]]) {
    railVerts.push(new THREE.Vector3(rx, ry, -280), new THREE.Vector3(rx * 0.35 + 1650, ry * 0.35 - 120, -2100));
  }
  const rails = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(railVerts), railMat);
  g.add(rails);

  g.userData = { tray, rails, railMat, brkMat, chips };
  return g;
}

function update(g, p, ch) {
  const u = g.userData;
  const pull = clamp01(ch && ch.pull != null ? ch.pull : 0);
  const scan = clamp01(ch && ch.scan != null ? ch.scan : 0);
  g.visible = pull > 0.005;
  if (!g.visible) return;

  const k = eio(pull);
  u.tray.position.set(1650 * (1 - k), -120 * (1 - k), -2100 * (1 - k));
  u.tray.scale.setScalar(0.28 + 0.72 * k);
  u.railMat.opacity = 0.45 * k;
  u.brkMat.opacity = 0.90 * k;

  const active = scan * 20;
  for (let i = 0; i < u.chips.length; i++) {
    const d = Math.max(0, 1 - Math.abs(active - i) * 0.48);
    u.chips[i].gMat.opacity = scan > 0.01 ? 0.14 + 0.86 * d : 0;
  }

  HUD.obj.chips = u.tray;
}