// A request bead (the bible's live HTTP request): a small matte clay sphere, teal by default (params.color: sage for a
// good reply or a cache hit, red for an attack or a failure). params.r (mm). It rests on the desk (y = r).
function build(p) {
  const r = Number(p.r) || 11, col = String(p.color || P.teal);
  const g = DS.shared(`bead${r}`, () => new THREE.SphereGeometry(r, 24, 16).translate(0, r, 0));
  // (2026-11-26) params.to: a second colour it can turn to (channel to, 0 → 1)
  const m = new THREE.Mesh(g, p.to ? DS.mat(col).clone() : DS.mat(col)); m.castShadow = true; m.receiveShadow = true;
  const o = new THREE.Group(); o.add(DS.named(m, 'bead'));
  // (2026-11-26) params.band: a colour: a cloth band worn round it (its JWT wristband)
  if (p.band) { const b = new THREE.Mesh(new THREE.TorusGeometry(r * 1.0, r * .26, 10, 28), DS.mat(String(p.band))); b.rotation.y = Math.PI / 2; b.rotation.z = .25; b.position.y = r; b.castShadow = true; o.add(DS.named(b, 'bead-band')); }
  const sh = COL.softShadow(r * 2.2, r * 1.6, { round: 1, alpha: .7, off: r * .9, blur: r * .42 }); o.add(DS.named(sh, 'bead-shadow')); o.userData.sh = sh;   // (the creator: even the smallest piece casts a shadow)
  return o;
}
function update(o, p, ch) {
  COL.keepOnDesk(o.userData.sh, o);
  if (p.to) { const k = o.userData.tone ?? (o.userData.tone = { m: o.children[0].material, a: new THREE.Color(String(p.color || P.teal)), b: new THREE.Color(String(p.to)) }); k.m.color.copy(k.a).lerp(k.b, DS.clamp01(ch.to ?? 0)); }
}   // its shadow stays on the desk when it hops
