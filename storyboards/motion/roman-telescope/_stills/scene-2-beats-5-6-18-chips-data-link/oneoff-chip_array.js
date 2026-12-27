function build(p) {
  const g = new THREE.Group();
  const cols = 6, rows = 3, cw = 420, ch = 420, gap = 70;
  const W = cols * cw + (cols - 1) * gap + 360;
  const H = rows * ch + (rows - 1) * gap + 360;

  // Dark ceramic focal-plane carrier plate
  const plate = new THREE.Mesh(new THREE.BoxGeometry(W, H, 120), SKIN['ceramic-dark']());
  g.add(plate);

  // Subtle anodized frame rails around plate
  const railMat = SKIN['anodized']();
  const topR = new THREE.Mesh(new THREE.BoxGeometry(W + 80, 70, 160), railMat); topR.position.set(0, H/2 + 35, 0); g.add(topR);
  const botR = new THREE.Mesh(new THREE.BoxGeometry(W + 80, 70, 160), railMat); botR.position.set(0, -H/2 - 35, 0); g.add(botR);

  // 18 iridescent blue detector chips + gold leads
  const detMat = filmMat();
  const edgeMat = SKIN['detector-edge']();
  const goldMat = SKIN['gold']();
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = (c - (cols - 1) / 2) * (cw + gap);
      const cy = (r - (rows - 1) / 2) * (ch + gap);
      const housing = new THREE.Mesh(new THREE.BoxGeometry(cw, ch, 45), edgeMat);
      housing.position.set(cx, cy, 82); g.add(housing);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(cw - 44, ch - 44), detMat);
      face.position.set(cx, cy, 106); g.add(face);
      // Gold lead strip along bottom of each chip
      const lead = new THREE.Mesh(new THREE.BoxGeometry(cw - 80, 26, 18), goldMat);
      lead.position.set(cx, cy - ch / 2 - 14, 74); g.add(lead);
    }
  }
  HUD.obj['chips'] = g;
  return g;
}
function update(g, p, ch) {}