// The built-in kitchen run against the back wall: pale oak base cabinets 92 cm to the worktop and 62 deep, with
// handleless fronts in two rows of wide drawers and 3 mm shadow lines, on a recessed dark plinth. On top sits a 3 cm
// dark stone worktop with a black sink under the tap and a black glass hob under the hood. Above it, from the worktop
// to the ceiling, is the ribbed wall of tall narrow tiles. The rounded cream hood is centred on the run at hoodX. It
// is 90 wide, 45 deep and has 12 cm corners, and it runs up to the ceiling as in the reference. A black gooseneck tap
// stands left of centre and a black matte kettle right of centre.
// The back of the run is at z = −31 and its front at z = +31; it stands on y = 0.
// params: length (cm, default 430), hoodX (cm from the run's centre, default 0).
// in (rest 1): the tiles grow up the wall, the cabinets settle in, the worktop lands, the hood comes down from the
// ceiling, and the tap and the kettle settle last.
function build(p) {
  const L = +p.length || 430, hx = +p.hoodX || 0, D = 62, back = -D / 2;
  const ceilingH = 280, topY = 89, workY = 92;
  const g = new THREE.Group();
  const shadowMat = cached('kitchenShadow', () => new THREE.MeshStandardMaterial({ color: P.walnutGrain, roughness: .9 }));
  const plinthMat = cached('kitchenPlinth', () => new THREE.MeshStandardMaterial({ color: P.walnutDeep, roughness: .8 }));
  const glassBlack = cached('kitchenHobGlass', () => new THREE.MeshStandardMaterial({ color: P.stone, roughness: .12, metalness: .2 }));
  // the hood: smooth cream matte lacquer, without the speckle, so it reads as one soft painted form
  const hoodMat = cached('kitchenHood', () => new THREE.MeshStandardMaterial({ color: P.hood, roughness: .7 }));

  // the ribbed tile wall, from the worktop to the ceiling
  const tiles = new THREE.Group(); tiles.position.y = workY + 1;
  const tH = ceilingH - (workY + 1);
  const tw = box(L, tH, 1, tileMat()); tw.position.set(0, 0, back + .5); tiles.add(tw);
  g.add(tiles);

  // the base cabinets: plinth, carcass, shadow backing and drawer fronts
  const base = new THREE.Group(); g.add(base);
  const plinthH = 8;
  const plinth = box(L - 1, plinthH, D - 9, plinthMat); plinth.position.set(0, 0, back + 1 + (D - 9) / 2); base.add(plinth);
  const carcD = D - 2.2;
  const carc = box(L, topY - plinthH, carcD - 1, oak()); carc.position.set(0, plinthH, back + 1 + (carcD - 1) / 2); base.add(carc);
  const faceZ = back + carcD;
  const shade = box(L - .2, topY - plinthH - .2, .3, shadowMat); shade.position.set(0, plinthH + .1, faceZ + .15); base.add(shade);
  const n = Math.max(1, Math.round(L / 86)), gap = .3, fw = (L - gap * (n + 1)) / n, fT = 1.9;
  const rowsH = topY - plinthH - gap * 3, lowH = rowsH * .55, upH = rowsH - lowH;
  for (let i = 0; i < n; i++) {
    const cx = -L / 2 + gap + fw / 2 + i * (fw + gap);
    const lo = box(fw, lowH, fT, oak()); lo.position.set(cx, plinthH + gap, faceZ + .3 + fT / 2); base.add(lo);
    const up = box(fw, upH, fT, oak()); up.position.set(cx, plinthH + gap * 2 + lowH, faceZ + .3 + fT / 2); base.add(up);
  }

  // the worktop, with its sink and its hob
  const top = new THREE.Group(); g.add(top);
  const wt = box(L, 3, D, stoneMat()); wt.position.set(0, topY, 0); top.add(wt);
  const tapX = Math.max(-L / 2 + 40, Math.min(L / 2 - 40, -95)), ketX = Math.max(-L / 2 + 25, Math.min(L / 2 - 25, 125));
  const sink = box(54, .15, 38, steel); sink.position.set(tapX, workY, 4); top.add(sink);
  const hob = box(62, .4, 50, glassBlack); hob.position.set(hx, workY, 1); top.add(hob);
  for (const [dx, dz, r] of [[-15, -9, 9], [15, -9, 9], [-15, 12, 7.5], [15, 12, 10]]) {
    const ring = cyl(r, .1, ceramic(P.ink), 32); ring.position.set(hx + dx, workY + .4, 1 + dz); top.add(ring);
  }

  // the rounded cream hood, centred at hoodX, rising to the ceiling
  const hoodG = new THREE.Group(); g.add(hoodG);
  const hH = 128, hD = 45, under = ceilingH - hH;
  const hood = rbox(90, hH + 6, hD, 12, hoodMat); hood.position.set(hx, under, back + 1 + hD / 2); hoodG.add(hood);
  const filt = box(70, .5, hD - 14, steel); filt.position.set(hx, under - .2, back + 1 + hD / 2); hoodG.add(filt);

  // the black gooseneck tap
  const tap = new THREE.Group(); tap.position.set(tapX, workY, back + 10); g.add(tap);
  const tb = cyl(2.6, 4, steel, 20); tap.add(tb);
  tap.add(rod([[0, 3, 0], [0, 26, 0], [0, 34, 3], [0, 35, 10], [0, 31, 17], [0, 25, 18.5]], 1.25, steel, true));
  const lever = rod([[2.4, 9, 0], [7.5, 11, 0]], .7, steel); tap.add(lever);

  // the black matte kettle, a jug with a lid knob and a handle
  const kettle = new THREE.Group(); kettle.position.set(ketX, workY, back + 14); g.add(kettle);
  const km = ceramic(P.ink);
  kettle.add(lathe([[0, 0], [7.6, 0], [8.2, .8], [8.4, 3], [8.4, 15], [7.6, 18.5], [5.2, 21], [4.4, 22], [4.6, 23.2], [0, 23.6]], km, 32));
  const knob = cyl(1.3, 2.2, km, 16); knob.position.y = 23.2; kettle.add(knob);
  kettle.add(rod([[-7.8, 18, 0], [-12.5, 17, 0], [-13, 9, 0], [-8.2, 6, 0]], 1, km, true));
  kettle.add(rod([[6, 18.5, 0], [10, 21.5, 0]], .9, km));

  g.userData = { tiles, base, top, hoodG, tap, kettle };
  return g;
}
function update(obj, p, ch, x) {
  const u = obj.userData, k = ch.in ?? 1, seg = (a, b) => clamp01((k - a) / (b - a));
  const te = eio(seg(0, .35)); u.tiles.visible = te > .001; u.tiles.scale.y = Math.max(.001, te);
  settle(u.base, seg(.15, .55), 20);
  settle(u.top, seg(.42, .68), 10);
  const he = seg(.58, .86); u.hoodG.visible = he > .001; lower(u.hoodG, he, 30);
  settle(u.tap, seg(.8, .94), 8);
  settle(u.kettle, seg(.86, 1), 8);
}
