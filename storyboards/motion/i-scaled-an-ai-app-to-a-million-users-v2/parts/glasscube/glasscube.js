// Object storage, the glass box (sheet 01): a frosted glass cube, a teal and a coral thing blurred inside it (what is
// stored). fill (0 → 1) brings the things in; glow lights it from inside.
function build(p) {
  const s = Number(p.size) || 150, o = new THREE.Group();
  const inside = new THREE.Group(); inside.name = 'glasscube-inside';
  const a = slab(s * .36, s * .5, s * .3, mat(P.tealSoft), { r: s * .05, b: s * .05, edges: false }); a.position.set(-s * .16, s * .14, s * .08); inside.add(a);
  const b = slab(s * .34, s * .42, s * .34, mat(P.coralSoft), { r: s * .05, b: s * .05, edges: false }); b.position.set(s * .17, s * .14, -s * .1); inside.add(b);
  o.add(inside);
  const gm = glassMat('#f7f7f2', { rough: .72, trans: .82, thick: s * .9, att: '#f3f4ef', attD: 1200, own: true });
  const box = named(slab(s, s, s, gm, { r: s * .16, b: s * .14, bb: s * .1 }), 'glasscube-glass'); o.add(box);
  const halo = glow('#fff3dc', s * 1.8, 0); halo.position.y = s * .5; o.add(halo);
  o.userData.k = { inside, gm, halo, box }; return o;
}
function update(o, p, ch) {
  const k = o.userData.k; k.box.castShadow = false; const f = clamp01(ch.fill ?? 1), gl = clamp01(ch.glow ?? 0), e = f <= 0 ? 0 : 1 - Math.pow(1 - f, 3);
  k.inside.scale.setScalar(Math.max(.001, e)); k.inside.visible = e > .01;
  k.gm.emissive = k.gm.emissive || new THREE.Color(); k.gm.emissive.set('#fff1d8'); k.gm.emissiveIntensity = gl * .25;
  k.halo.material.opacity = gl * .4; k.halo.visible = gl > .01;
}
