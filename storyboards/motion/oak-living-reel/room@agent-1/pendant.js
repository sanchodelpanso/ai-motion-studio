// The opal globe pendant: a small black ceiling cup, a 1.5 cm black steel rod dropping from it, bending 45° and running
// down and across, then a short collar holding a 40 cm opal globe just below the bend's end. The globe's centre sits at
// globeY (cm above the floor); the ceiling is at 280. The rod drops at x +25 and the globe hangs at about x −25, so it
// fills its 100 × 40 footprint round the origin.
// in: it lowers 60 cm from the ceiling into place (the rod runs on up into the ceiling, so it never ends in mid-air);
// hidden at 0. lit: the opal glows warm and its light warms the table below.
function build(p) {
  const g = new THREE.Group();
  const ceil = +p.ceiling || 280, globeY = +p.globeY || 165, R = 20, rr = .75;
  const diag = 70 * Math.SQRT1_2;                 // 45°: as far across as down
  const cx = 25, gx = cx - diag;                  // where the rod drops, and where the globe hangs
  const collarH = 4, ey = globeY + R + collarH - 1; // the bend's end, just above the globe
  const bendY = ey + diag;                        // the 45° turn, after the drop
  // the ceiling cup stays at the ceiling
  const cup = new THREE.Group();
  const canopy = cyl(5.5, 2.4, steel, 24, 4.8); canopy.position.set(cx, ceil - 2.4, 0); cup.add(canopy);
  const neck = cyl(1.4, 1.6, steel, 12); neck.position.set(cx, ceil - 4, 0); cup.add(neck);
  g.add(cup);
  // what lowers: the rod (running on up into the ceiling), its collar and the globe with its light
  const hang = new THREE.Group(); g.add(hang);
  const arm = rod([[cx, ceil + 62, 0], [cx, bendY, 0], [gx, ey, 0]], rr, steel); hang.add(arm);
  const tip = new THREE.Mesh(keep('pendantTip', () => new THREE.SphereGeometry(rr * 1.4, 12, 8)), steel); tip.position.set(gx, ey, 0); hang.add(tip);
  const collar = cyl(3, collarH, steel, 20, 2.2); collar.position.set(gx, ey - collarH, 0); hang.add(collar);
  const lip = cyl(3.4, .8, steel, 20); lip.position.set(gx, ey - collarH - .4, 0); hang.add(lip);
  const gm = glowMat(P.glow);
  const globe = new THREE.Mesh(keep('pendantGlobe20', () => new THREE.SphereGeometry(R, 40, 28)), gm);
  globe.position.set(gx, globeY, 0); hang.add(globe);
  const light = lampLight(P.glow, 400); light.position.set(gx, globeY - 4, 0); hang.add(light);
  g.userData = { cup, hang, gm, light };
  return g;
}
function update(g, p, ch) {
  const u = g.userData, k = clamp01(ch.in ?? 0), on = k > .001;
  u.cup.visible = on; u.hang.visible = on;
  lower(u.hang, k, 60, 0);
  glow(u.gm, on ? (ch.lit ?? 0) : 0, u.light);
}
