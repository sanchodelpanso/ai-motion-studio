// The table's light (from the rent-vs-buy film): key and fill, background. The theatre draws its own table (the sea).
// the node, and the studio's light. Channels: light (the studio's key and fill, 0 dark → 1 full), spot (the spotlight,
// 0 off → 1 on), cool (0 warm → 1 the cold light of a crash), dark (the background, 0 the look's → 1 near black).
// hollow (1 = no table and no wall: what stands here floats in the dark).
// season (0 a low amber September sun with long shadows → 1 the steel light of December) · lens (the tilt-shift softness, far) · near (at the front).
// params: table, tableCool (the tabletop's colour, warm and cool), wall, spotY (the spotlight's height), cone (its
// half-angle, radians), reach (where it aims, mm in front of the node).
function build(p) {
  const o = new THREE.Group();
  const top = new THREE.Mesh(new THREE.PlaneGeometry(60000, 60000), new THREE.MeshStandardMaterial().copy(card(p.table ?? '#4a3e35', 1)));
  top.rotation.x = -Math.PI / 2; top.position.y = -.4; top.receiveShadow = true; o.add(named(top, 'table'));
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(60000, 16000), new THREE.MeshStandardMaterial({ color: p.wall ?? '#1d1916', roughness: 1 }));
  wall.position.set(0, 8000, -(p.wallZ ?? 9000)); o.add(named(wall, 'wall'));
  const spot = new THREE.SpotLight(p.spotColor ?? '#fff1dc', 0, 0, p.cone ?? .42, .55, 0);
  spot.position.set(0, p.spotY ?? 2400, (p.reach ?? 0) + 500); spot.target.position.set(0, 0, p.reach ?? 0);
  spot.castShadow = true; spot.shadow.mapSize.set(2048, 2048); spot.shadow.bias = -.0005; spot.shadow.radius = 4;
  o.add(named(spot, 'spot'), spot.target);
  o.userData = { top, wall, spot, warm: new THREE.Color(p.table ?? '#4a3e35'), cold: new THREE.Color(p.tableCool ?? '#3b4049') };
  return o;
}
const __st = { a: new THREE.Color(), b: new THREE.Color() };
function update(o, p, ch) {
  const U = o.userData, light = ch.light ?? 1, spot = ch.spot ?? 0, cool = ch.cool ?? 0, dark = ch.dark ?? 0;
  STAGE.key = light; STAGE.rim = .2 + .8 * light; STAGE.hemi = .12 + .88 * light; STAGE.exposure = .92 + .08 * light;
  const se = ch.season ?? 1; STAGE.keyPitch = 25 + 23 * se; STAGE.keyYaw = -64 + 26 * se; STAGE.lens = ch.lens ?? 1; STAGE.near = ch.near ?? 1; STAGE.key = light * (1.28 - .28 * se); STAGE.hemi *= .72 + .28 * se;
  STAGE.keyColor = '#' + __st.a.set('#ffb877').lerp(__st.b.set('#d9e4f6'), se).lerp(__st.b.set('#bcd2ff'), cool).getHexString();
  STAGE.ao = ch.ao ?? 1; U.top.visible = U.wall.visible = (ch.hollow ?? 0) < .5;
  STAGE.bg = '#' + __st.a.set(P.bg).lerp(__st.b.set('#0b0a0a'), dark).getHexString();
  U.top.material.color.copy(U.warm).lerp(U.cold, cool);
  U.spot.intensity = 4.2 * spot; U.spot.color.set(p.spotColor ?? '#fff1dc').lerp(__st.b.set('#d6e2ff'), cool * .5);
  U.spot.visible = spot > .001;
}
