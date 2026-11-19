// A request bead (the bible's live HTTP request): a small matte clay sphere, teal by default (params.color: sage for a
// good reply or a cache hit, red for an attack or a failure). params.r (mm). It rests on the desk (y = r).
function build(p) {
  const r = Number(p.r) || 11, col = String(p.color || P.teal);
  const g = DS.shared(`bead${r}`, () => new THREE.SphereGeometry(r, 24, 16).translate(0, r, 0));
  const m = new THREE.Mesh(g, DS.mat(col)); m.castShadow = true; m.receiveShadow = true;
  const o = new THREE.Group(); o.add(DS.named(m, 'bead'));
  const sh = COL.softShadow(r * 2.2, r * 1.6, { round: 1, alpha: .7, off: r * .9, blur: r * .42 }); o.add(DS.named(sh, 'bead-shadow')); o.userData.sh = sh;   // (the creator: even the smallest piece casts a shadow)
  return o;
}
function update(o) { COL.keepOnDesk(o.userData.sh, o); }   // its shadow stays on the desk when it hops
