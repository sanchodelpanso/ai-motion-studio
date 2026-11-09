// The floor-to-ceiling oak column between the kitchen and the glass doors: an 80 × 62 carcass on a recessed plinth.
// It has handleless oak doors with fine dark shadow gaps (two drawers below, one tall door above). Two black built-in
// ovens are stacked at eye height between oak stiles: the main oven at 100–160 cm and the compact one at 160–205 cm.
// Each oven has a glossy black glass front in a thin warm steel trim, under a faint control strip. It faces +z and
// stands on y = 0, centred on its origin.
// in (rest 1): it grows up out of the floor, eased (0 not there, 1 standing whole).
function build(p) {
  const W = 80, D = 62, H = 279, PL = 10, g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const front = D / 2, doorT = 2, gap = .4;
  const oakM = oak(), oakDeepM = oak('deep');
  const shadow = cached('tcShadow', () => new THREE.MeshStandardMaterial({ color: P.black, roughness: .95 }));
  const glassM = cached('tcOvenGlass', () => new THREE.MeshPhysicalMaterial({ color: P.black, roughness: .07, metalness: .15, clearcoat: 1, clearcoatRoughness: .04 }));
  const innerM = cached('tcOvenInner', () => new THREE.MeshPhysicalMaterial({ color: P.stone, roughness: .12, metalness: .2, clearcoat: .8, clearcoatRoughness: .08 }));
  const trimM = cached('tcTrim', () => new THREE.MeshStandardMaterial({ color: P.stoneVein, roughness: .28, metalness: 1 }));
  const stripTex = canvasTex('tcOvenStrip', 512, 64, (c, w, h) => {
    c.fillStyle = P.black; c.fillRect(0, 0, w, h);
    // a faint display and a row of touch marks, laser-fine
    c.fillStyle = 'rgba(255,217,168,.10)'; c.fillRect(w * .42, h * .3, w * .16, h * .4);
    c.fillStyle = 'rgba(255,217,168,.35)';
    for (let i = 0; i < 4; i++) c.fillRect(w * .45 + i * w * .03, h * .42, w * .018, h * .16);
    c.fillStyle = 'rgba(184,162,131,.28)';
    for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(w * (.1 + i * .055), h / 2, 3, 0, 6.283); c.fill(); }
    for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(w * (.68 + i * .055), h / 2, 3, 0, 6.283); c.fill(); }
  });
  const stripM = cached('tcStripMat', () => new THREE.MeshStandardMaterial({ map: stripTex, emissive: '#ffffff', emissiveMap: stripTex, emissiveIntensity: .35, roughness: .15, metalness: .1 }));
  const at = (m, x, y, z) => { m.position.set(x, y, z); body.add(m); return m; };

  // the recessed plinth
  at(box(W - 2, PL, D - 10, oakDeepM), 0, 0, -3);
  // the carcass, its front face just behind the dark backing that reads in the gaps
  const carD = D - doorT - .2;
  at(box(W, H - PL, carD, oakM), 0, PL, -D / 2 + carD / 2);
  at(box(W - .2, H - PL - .2, .2, shadow), 0, PL + .1, front - doorT - .1);

  // a door (or drawer front) from y0 to y1, x0 to x1, with its gaps
  const door = (x0, x1, y0, y1) => at(box(x1 - x0 - gap, y1 - y0 - gap, doorT, oakM), (x0 + x1) / 2, y0 + gap / 2, front - doorT / 2);
  door(-W / 2, W / 2, PL, 55);           // lower drawer
  door(-W / 2, W / 2, 55, 100);          // upper drawer
  door(-W / 2, W / 2, 205, H);           // tall door above the ovens
  // the oak stiles either side of the ovens
  const ow = 59.6, sw = (W - ow) / 2;
  door(-W / 2, -W / 2 + sw, 100, 205);
  door(W / 2 - sw, W / 2, 100, 205);

  // an oven: steel rim, glossy black glass, a dark viewing pane, a fine trim line and a faint control strip at its top
  const oven = (y0, y1, stripH) => {
    const h = y1 - y0 - gap, y = y0 + gap / 2, zc = front - doorT / 2 + .2;
    at(box(ow - gap, h, 2.2, trimM), 0, y, zc - .1);
    at(box(ow - gap - 1, h - 1, 2.4, glassM), 0, y + .5, zc);
    const paneH = h - stripH - 9;
    at(box(ow - 12, paneH, .2, innerM), 0, y + 4, zc + 1.25);
    at(box(ow - gap - 1.4, .45, .3, trimM), 0, y + h - stripH - 1.2, zc + 1.25);
    const strip = new THREE.Mesh(keep(`tcStrip${stripH}`, () => new THREE.PlaneGeometry(ow - 6, stripH - 2)), stripM);
    strip.position.set(0, y + h - stripH / 2 - .4, zc + 1.22); body.add(strip);
  };
  oven(100, 160, 8);
  oven(160, 205, 7);

  g.userData.body = body;
  return g;
}
function update(g, p, ch) {
  const b = g.userData.body, e = eio(ch.in ?? 1);
  b.visible = e > .001;
  b.scale.set(1, Math.max(.001, e), 1);
}
