// Intel's 1103 memory chip, three times life size (the 1985 chip of the board): a graphite ceramic package (never purple: the creator, 2026-11-16) with two rows
// of gold legs (eighteen), a gold lid, the old Intel logo and C1103 printed on it. It stands for Intel's memory business:
// it leaves the middle of the table in 1985 and stops half over the table's end, where it rocks, and comes back in the
// last shot. Channels: glow (a soft highlight round it, 0 → 1), tilt (degrees it tips over the edge), teeter (how much
// it rocks there, from the clock).
const L = 70, W = 22, H = 9, LEGS = 9;
function build(p) {
  const o = new THREE.Group(), pivot = DS.named(new THREE.Group(), 'chip-1103'); o.add(pivot);
  const chip = new THREE.Group(); pivot.add(chip);
  const lift = 5.5;
  const body = DS.box(L, H, W, 'oldChip', { bevel: 1.4 }); body.position.y = lift; chip.add(DS.named(body, 'chip-body'));
  const lid = DS.box(L * .52, .8, W * .6, 'contact', { bevel: .3 }); lid.position.set(-L * .08, lift + H, 0); chip.add(DS.named(lid, 'chip-lid'));
  // the legs: gold strips out of each long side, bent down to the table
  const legG = DS.shared('chip1103Leg', () => {
    const s = new THREE.Shape(); s.moveTo(0, lift + H * .45); s.lineTo(2.6, lift + H * .45); s.lineTo(3.4, lift * .3); s.lineTo(3.4, 0); s.lineTo(2.6, 0); s.lineTo(2.6, lift * .3); s.lineTo(1.9, lift + H * .45 - .6); s.lineTo(0, lift + H * .45 - .6);
    const g = new THREE.ExtrudeGeometry(s, { depth: 2.2, bevelEnabled: false }); g.translate(0, 0, -1.1); return g;
  });
  const legs = new THREE.InstancedMesh(legG, DS.gold(), LEGS * 2), m = new THREE.Object3D(); let n = 0;
  for (let i = 0; i < LEGS; i++) { const x = -L / 2 + 5 + i * (L - 10) / (LEGS - 1); for (const s of [1, -1]) { m.position.set(x, 0, s * W / 2); m.rotation.set(0, s > 0 ? -Math.PI / 2 : Math.PI / 2, 0); m.updateMatrix(); legs.setMatrixAt(n++, m.matrix); } }
  legs.castShadow = true; chip.add(DS.named(legs, 'chip-legs'));
  // the marking: the old logo and the part number on the ceramic, beside the lid
  const id = String(p.logo || 'intel-1968-logo');
  const mark = DS.print(L * .3, W * .7, (c, cw, cd) => {
    if (!DS.logo(c, id, 0, 0, cw, cd * .5, { tint: '#efe6d6' })) DS.text(c, 'intel', cw / 2, cd * .28, cd * .26, { face: 'strong', col: '#efe6d6', align: 'center', base: 'middle' });
    DS.text(c, 'C1103', cw / 2, cd * .78, cd * .2, { face: 'code', col: '#efe6d6', align: 'center', base: 'middle' });
  }, { ppu: 30, state: { r: '' } });
  mark.position.set(L * .3, lift + H + .05, 0); chip.add(DS.named(mark, 'chip-mark'));
  // the highlight: a soft warm ring on the paper round it
  const halo = new THREE.Mesh(new THREE.RingGeometry(46, 62, 48), new THREE.MeshBasicMaterial({ color: '#fff2d8', transparent: true, opacity: 0, depthWrite: false }));
  halo.rotation.x = -Math.PI / 2; halo.position.y = .4; o.add(halo);
  o.userData.k = { pivot, mark, halo, id };
  return o;
}
function update(o, p, ch, x) {
  const k = o.userData.k, t = x?.t ?? 0;
  DS.reprint(k.mark, { r: DS.ready(k.id) });
  k.halo.material.opacity = DS.clamp01(ch.glow ?? 0) * .55;
  // tipped over the edge (the edge runs along z under the node's origin), rocking a little
  const tilt = (ch.tilt ?? 0) * Math.PI / 180, te = (ch.teeter ?? 0) * Math.sin(t * 2.1) * .05;
  k.pivot.rotation.set(0, 0, tilt + te);
}
