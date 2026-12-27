// The box mascot (PS-07 tier 2, characters): v2's mascot() as a 3D thing, in putty pencil like the rest of the world
// (param fill: 'hero' makes it the lane's colour for good); washed in the lane's colour on `hot`, when it is the subject:
// a rounded body on two short legs, stubby arms, tall eyes with a glint. It never walks or slides (no people, people
// stand still): it hops, squashes, looks and blinks, and holds a pose. Stands on y = 0, facing +z, about 200 wide at
// sc 1 (param sc scales it).
//   in 0…1       drops in with a squash                      look −1…1  eyes left … right
//   up 0…1       eyes up                                      blink 0…1  the lids closing (a blink: 0 → 1 → 0 in 0.2 s)
//   hop 0…1      one hop (0 → 1)                              squash 0…1 one squash (0 → 1)
//   glad 0…1     both arms up                                 puzzled 0…1 a tilt, one arm up to its head, eyes apart
//   tired 0…1    arms down, lids half shut, a slump           hot 0…1    washed in the lane's colour
const __mc = (v) => Math.max(0, Math.min(1, v));
function build(p, x) {
  const g = new THREE.Group(), rig = new THREE.Group(); g.add(rig);
  const F = p.fill || 'rest', legO = F === 'hero' ? { fill: 'hero', wash: 'heroShade', k: 0.45 } : { fill: 'rest', wash: 'line', k: 0.22 };
  for (const side of [-1, 1]) { const leg = DS.block(26, 28, 26, { ...legO, seed: 8 + side, smudge: false }); leg.position.x = side * 46; rig.add(leg); }
  const torso = new THREE.Group(); torso.position.y = 26; rig.add(torso);
  const body = DS.block(200, 160, 150, { fill: F, r: 16, seed: 3, smudge: false }); torso.add(body);
  // arms hang from shoulders (pivots), so a pose turns them
  const arms = [-1, 1].map(side => {
    const pivot = new THREE.Group(); pivot.position.set(side * 100, 112, 40);
    const arm = DS.block(30, 52, 30, { fill: F, r: 10, seed: 23 + side, smudge: false }); arm.position.set(side * 8, -52, 28); pivot.add(arm);
    torso.add(pivot); return pivot;
  });
  // the face: eyes and cheeks, drawn again when the look, the lids or the mood change
  const face = DS.decal(body, (c, w, h, st) => {
    st = st || { lx: 0, ly: 0, lid: 0, apart: 0 };
    c.save(); c.globalAlpha = 1; c.translate(w / 2, h / 2);
    for (const side of [-1, 1]) {
      c.save(); c.translate(side * (42 + st.apart * 6) + st.lx * 15, -12 - st.ly * 13);
      const eh = 34 * (1 - st.lid * 0.92);
      c.fillStyle = DS.color('line'); KIT2D.wobRR(c, 18, Math.max(3, eh), Math.min(7, eh / 2), 3 + 40 + side, 0.6); c.fill();
      if (st.lid < 0.5) { c.fillStyle = DS.color('cream'); c.globalAlpha = 0.92; KIT2D.rr(c, -5, -eh * 0.38, 4.5, 7.5 * (1 - st.lid), 2); c.fill(); }
      c.restore();
    }
    c.strokeStyle = DS.color('heroShade'); c.lineWidth = 1.6; c.globalAlpha = 0.65; c.beginPath();
    for (const side of [-1, 1]) for (let i = 0; i < 3; i++) { const px = side * 66 + (i - 1) * 7, py = 20; c.moveTo(px - 3, py + 5); c.lineTo(px + 3, py - 5); }
    c.stroke(); c.restore();
  }, { state: { lx: 0, ly: 0, lid: 0, apart: 0 } });
  DS.smudge(g, { spread: 1.25 });
  g.scale.setScalar(p.sc || 1);
  g.userData.m = { rig, torso, arms, face, sc: p.sc || 1 };
  return g;
}
function update(o, p, ch, x) {
  const M = o.userData.m, inK = __mc(ch.in ?? 1), glad = __mc(ch.glad ?? 0), puz = __mc(ch.puzzled ?? 0), tired = __mc(ch.tired ?? 0);
  // in: drops from above and lands with a squash
  const drop = Math.pow(1 - Math.min(1, inK * 1.4), 2) * 320, land = inK > 0.7 ? DS.squash((inK - 0.7) / 0.3, 0.16) : [1, 1];
  const [sw, sh] = DS.squash(__mc(ch.squash ?? 0)), hop = DS.hop(__mc(ch.hop ?? 0), 60);
  M.rig.visible = inK > 0.01;
  M.rig.position.y = drop + hop;
  M.rig.scale.set(sw * land[0], sh * land[1] * (1 - tired * 0.06), sw * land[0]);
  M.torso.rotation.z = puz * 0.12 - tired * 0.0;
  M.torso.rotation.x = tired * 0.08;
  // arms: hanging (0), up (glad), one to the chin (puzzled), limp (tired)
  M.arms.forEach((a, i) => {
    const side = i ? 1 : -1, chin = side > 0 ? puz : 0;
    a.rotation.z = side * (glad * 2.5 + chin * 2.1) - side * tired * 0.1;
    a.rotation.x = -chin * 0.5;
  });
  { const k = __mc(ch.hot ?? 0); DS.wash(M.torso, k); }
  const blink = __mc(ch.blink ?? 0), lid = Math.max(Math.sin(Math.PI * blink), tired * 0.5);
  DS.reprint(M.face, { lx: +(ch.look ?? 0).toFixed(2), ly: +(__mc(ch.up ?? 0) - tired * 0.3).toFixed(2), lid: +lid.toFixed(2), apart: +puz.toFixed(2) });
}
