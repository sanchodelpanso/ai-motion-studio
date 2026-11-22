// A disc of coloured paper (the Vox references' circles behind a cut-out): flat colour with a little grain, lying on
// the floor (a node's at.rx = π/2 hangs it on a wall). params.r, params.col (a colour or a role), params.lift (mm off
// the ground). Channel on: it grows, 0 → 1.
function build(p) {
  const r = Number(p.r) || 150, col = DS.color(p.col || 'ochre.500'), lift = Number(p.lift) || 0, o = new THREE.Group(), g = DS.named(new THREE.Group(), 'disc'); o.add(g);
  const body = DS.cyl(r, .9, col); body.position.y = lift; g.add(body);
  // its top: the colour with grain, a round face (a square print's clear corners stood off the wall in the contact shading)
  const S = 512, cv = document.createElement('canvas'); cv.width = cv.height = S; const c = cv.getContext('2d');
  c.fillStyle = col; c.fillRect(0, 0, S, S); c.save(); c.scale(S / (2 * r), S / (2 * r)); VOX.grain(c, 2 * r, 2 * r, 9, Math.min(.3, 12000 / (4 * r * r))); c.restore();
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const top = new THREE.Mesh(new THREE.CircleGeometry(r - .1, 72).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tex, roughness: .93, metalness: 0, envMapIntensity: .5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  top.position.y = lift + .92; top.userData.flat = true; g.add(top);
  o.userData.k = { g };
  return o;
}
function update(o, p, ch) { const on = DS.ease.out(DS.clamp01(ch.on ?? 1)); o.userData.k.g.visible = on > .002; o.userData.k.g.scale.setScalar(Math.max(.001, on)); }
