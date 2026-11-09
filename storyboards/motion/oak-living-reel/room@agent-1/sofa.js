// The oat bouclé sofa: a deep rounded-edge base on four slim black steel legs (12 cm), thick rounded arms, two plump
// seat cushions and two back cushions leaning a little, a rust velvet pillow leaning on the back left of centre over a
// taupe bouclé one behind it. 220 wide × 80 high × 95 deep, centred on its origin, its back toward −z, facing +z.
// in: it sinks onto its legs from 25 cm above, the cushions squashing softly as it lands (0 not there, 1 standing).
function build(p) {
  const w = 220, d = 95, legH = 12, arm = 24, fab = boucle(P.boucle);
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const cushions = [];

  // four slim black steel legs, a small foot pad on each
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const l = rod([[0, 0, 0], [0, legH + 1, 0]], 1.1, steel);
    l.position.set(sx * (w / 2 - 16), 0, sz * (d / 2 - 12)); body.add(l);
    const foot = cyl(1.4, .6, steel, 12); foot.position.set(sx * (w / 2 - 16), 0, sz * (d / 2 - 12)); body.add(foot);
  }

  // the deep base with rounded edges
  const base = rbox(w - 4, 20, d - 6, 6, fab); base.position.set(0, legH, 0); body.add(base);

  // thick rounded arms
  for (const sx of [-1, 1]) {
    const a = rbox(arm, 50, d, 11, fab); a.position.set(sx * (w / 2 - arm / 2), legH, 0); body.add(a);
  }

  // the back frame behind the back cushions
  const back = rbox(w - 2 * arm + 2, 52, 16, 7, fab); back.position.set(0, legH, -d / 2 + 8); body.add(back);

  // two plump seat cushions and two back cushions
  const seatW = (w - 2 * arm) / 2;
  for (const i of [0, 1]) {
    const x = -w / 2 + arm + seatW / 2 + i * seatW;
    const seat = rbox(seatW - 1.5, 14, d - 24, 6.5, fab); seat.position.set(x, legH + 18, 10); body.add(seat); cushions.push(seat);
    const bc = rbox(seatW - 2, 42, 20, 9, fab); bc.position.set(x, legH + 26, -d / 2 + 21); bc.rotation.x = -.12; body.add(bc); cushions.push(bc);
  }

  // the taupe pillow behind, the rust one leaning over it, back left of centre, both a little tilted
  const taupe = pillow(52, 52, 16, boucle(P.taupe));
  taupe.position.set(-30, legH + 30, -16); taupe.rotation.set(-.26, .22, -.07); body.add(taupe); cushions.push(taupe);
  const rust = pillow(50, 50, 15, velvet(P.rust));
  rust.position.set(-14, legH + 31, -8); rust.rotation.set(-.2, .14, .08); body.add(rust); cushions.push(rust);

  g.userData.body = body;
  g.userData.cushions = cushions;
  g.userData.rest = cushions.map(c => c.scale.y);
  return g;
}

function update(g, p, ch) {
  const k = ch.in ?? 0, body = g.userData.body;
  settle(body, k, 25);
  // a soft extra squash of the cushions as it lands
  const e = clamp01(k), land = e > .78 ? Math.sin((e - .78) / .22 * Math.PI) : 0;
  const cs = g.userData.cushions, rest = g.userData.rest;
  for (let i = 0; i < cs.length; i++) {
    cs[i].scale.y = rest[i] * (1 - land * .06);
    cs[i].scale.x = 1 + land * .015;
    cs[i].scale.z = 1 + land * .015;
  }
}
