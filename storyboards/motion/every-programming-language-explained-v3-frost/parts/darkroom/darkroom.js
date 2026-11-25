// The dark room (style review 2026-11-23, trial: "use dark charcoal for particularly important moments"): a wide charcoal
// floor laid just over the paper, fading in and out with `dark`, so a scene inside a one-shot take turns dark and back as a
// dissolve, never a cut. It takes the key's shadows like the paper does; everything on it is drawn as before.
function build(p) {
  const g = new THREE.Group(), w = Number(p.w) || 30000;
  const m = new THREE.MeshStandardMaterial({ color: new THREE.Color('#d6dadf') /* (frosted try) the important moments in a soft frosted grey, not charcoal */, roughness: .86, metalness: 0, transparent: true, opacity: 0, depthWrite: false });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, w).rotateX(-Math.PI / 2), m);
  floor.position.y = .06; floor.receiveShadow = true; floor.castShadow = false; floor.renderOrder = -5; floor.userData.flat = true; floor.userData.ground = true;
  g.add(floor); g.userData = { floor, m };
  return g;
}
function update(g, p, ch) {
  const U = g.userData, k = Math.round(Math.max(0, Math.min(1, ch.dark ?? 0)) * 48) / 48, e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
  U.floor.visible = e > .002; U.m.opacity = e;
  // the paper's warm shadow layer (the look's ShadowMaterial over the paper) draws after the floor and would lay a brown
  // shadow on the charcoal: it fades out as the room darkens (the floor takes the key's shadows itself), back as it lightens
  if (!U.shade) { let r = g; while (r.parent) r = r.parent; r.traverse(o => { if (!U.shade && o.isMesh && o.material && o.material.isShadowMaterial && o.userData.ground) U.shade = o; }); if (U.shade) U.shadeOp = U.shade.material.opacity; }
  if (U.shade) U.shade.material.opacity = U.shadeOp * (1 - e);
}
