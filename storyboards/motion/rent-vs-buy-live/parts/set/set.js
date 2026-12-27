// The table the whole film stands on: an endless card tabletop, a curved dark-card backdrop far behind, two rows of
// low rolling card hills and a downtown of plain blocks behind the cities (scenery only, seeded).
function build(p) {
  const o = new THREE.Group(), R = rng(20261213);
  const top = named(new THREE.Mesh(boxUV(box(60000, 40, 30000, 0, -20, 0)), card(P.table, 1)), 'table'); top.receiveShadow = true; o.add(top);
  // a dark card wall far behind (a flat box: a back-side cylinder did not survive the trip to Blender)
  const bd = named(new THREE.Mesh(boxUV(box(60000, 18000, 200, p.cx ?? 3000, 9000, -9000)), card(P.backdrop, .05)), 'backdrop'); o.add(bd);
  for (const [dz, hgt, col, ph] of [[-5200, 380, '#c6b6a1', 0], [-6400, 620, '#ae9c88', 1.7]]) {
    const pts = [new THREE.Vector2(-14000, 0)]; for (let x = -14000; x <= 22000; x += 300) pts.push(new THREE.Vector2(x, hgt * (.55 + .45 * Math.sin(x * .0007 + ph) * Math.sin(x * .00023 + 2 * ph))));
    pts.push(new THREE.Vector2(22000, 0));
    const hill = new THREE.Mesh(boxUV(new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: 30, bevelEnabled: false })), card(col, .3)); hill.position.z = dz; hill.receiveShadow = true; o.add(hill);
  }
  const bm = card('#a69582', .5);
  for (let i = 0; i < 90; i++) {
    const w = 160 + R() * 300, h = 150 + R() * R() * 900, d = 160 + R() * 300;
    const b = new THREE.Mesh(boxUV(box(w, h, d, 0, h / 2, 0)), bm); b.position.set(-9000 + R() * 26000, 0, -4300 - R() * 700); b.castShadow = b.receiveShadow = true; o.add(b);
  }
  return o;
}
