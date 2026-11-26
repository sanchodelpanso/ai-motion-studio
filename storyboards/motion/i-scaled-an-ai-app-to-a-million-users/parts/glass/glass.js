// A frosted glass prism (2026-11-26, the creator's final map: "Embedding", a frosted glass prism on the front row): a
// triangular prism lying on one face, milky and a little see-through, its edges catching the light. params.w (its
// base, mm), params.h (height), params.len (length toward the viewer), params.color. Channels: rise (0 → 1: it grows up
// out of the paper), glow (0 → 1: a soft lilac light inside while it works).
function build(p) {
  const W = Number(p.w) || 130, H = Number(p.h) || 110, Ln = Number(p.len) || 150, col = String(p.color || '#e6eff0');
  const sh = new THREE.Shape(); sh.moveTo(-W / 2, 0); sh.lineTo(W / 2, 0); sh.lineTo(0, H); sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: Ln - 8, bevelEnabled: true, bevelThickness: 4, bevelSize: 4, bevelSegments: 3 }); g.translate(0, 4, -(Ln - 8) / 2);
  // (2026-11-26, the visual review: "a washed-out near-white pyramid") a cool tint, see-through, a darker core, and
  // bright rods along its edges, so it reads as glass against the cream paper
  const mat = new THREE.MeshStandardMaterial({ color: p.color ? col : '#bcd8e2', roughness: .16, metalness: 0, transparent: true, opacity: .5, envMapIntensity: 1.1, emissive: new THREE.Color('#b9a6d6'), emissiveIntensity: 0 });
  const body = new THREE.Mesh(g, mat); body.castShadow = true; body.receiveShadow = false;
  // a denser core, so it reads as thick glass, not a film
  const core = new THREE.Mesh(g.clone().scale(.72, .72, .9).translate(0, H * .06, 0), new THREE.MeshStandardMaterial({ color: '#8fb3c2', roughness: .4, transparent: true, opacity: .42 })); core.castShadow = false;
  const grp = new THREE.Group(); grp.add(DS.named(core, 'glass-core')); grp.add(DS.named(body, 'glass-body'));
  const em = new THREE.MeshStandardMaterial({ color: '#f3fafc', roughness: .2 }), rod = (a, b) => { const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b), m = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, A.distanceTo(Bv), 6), em); m.position.copy(A).add(Bv).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), Bv.clone().sub(A).normalize()); m.castShadow = false; return m; };
  const z0 = -Ln / 2 + 1, z1 = Ln / 2 - 1, P3 = [[-W / 2 - 3, 2], [W / 2 + 3, 2], [0, H + 6]], edges = new THREE.Group();
  for (let i = 0; i < 3; i++) { const [ax, ay] = P3[i], [bx, by] = P3[(i + 1) % 3]; edges.add(rod([ax, ay, z1], [bx, by, z1])); edges.add(rod([ax, ay, z0], [bx, by, z0])); edges.add(rod([ax, ay, z0], [ax, ay, z1])); }
  grp.add(DS.named(edges, 'glass-edges'));
  const shd = COL.softShadow(W * .96, Ln * .96, { alpha: .34, blur: 9, off: 9 });
  const o = new THREE.Group(); o.add(DS.named(shd, 'glass-shadow')); o.add(DS.named(grp, 'glass')); o.userData.k = { grp, mat, shd };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, r = Math.max(.001, Math.min(1.08, ch.rise ?? 1));
  k.grp.scale.set(1, r, 1); k.grp.visible = r > .01; k.shd.visible = r > .2; k.mat.emissiveIntensity = DS.clamp01(ch.glow ?? 0) * .55;
}
