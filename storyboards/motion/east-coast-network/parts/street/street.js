// A Brooklyn street, the journey's last stop (showcases/logistics/PLAN.md, phase 4; after the creator's concept
// sheets). In m, the ground at y 0, the origin on the hub's place on the map. A two-way street along x (z -6 to 10),
// sidewalks either side with trees; on the far side a row of brownstones (brick courses, stoops, cornices, tall windows,
// shopfronts under striped awnings) ending in the corner café (a glass front under a striped awning, bistro tables out
// on the sidewalk); low shops on the near side. The shipment's van parks at the near curb and
// the courier wheels its amber boxes across to the café (deliver, 0 → 1). The district grows in as the camera comes
// down to it, on its own land. Named: street, brownstones, cafe, shops. Anchors: cafe, street.
// the van stops across the street from the café, the courier crosses straight over
const VAN = [44, 7.8], CAFE_DOOR = [48, -14.4];

function build(p, x) {
  const root = new THREE.Group(), g = lod(new THREE.Group(), 14), anchors = {};
  root.add(g);
  g.add(patch(roundRect(240, 240, 40), F.ground(), 0));
  // the street's dashes and curbs; the sidewalks; a crossing
  const street = named(new THREE.Group(), 'street'); g.add(street);
  for (let v = -116; v < 120; v += 6) street.add(at(slab(3, .3, F.dash()), v, .03, 2));
  for (const [z0, z1] of [[-18, -6], [10, 22]]) street.add(at(slab(236, z1 - z0, F.lot()), 0, .02, (z0 + z1) / 2));
  const cw = []; for (let k = 0; k < 8; k++) cw.push(-2, .05, -5 + k * 2, 6, .05, -5 + k * 2);
  street.add(lines(cw, P.road, 3, 2));
  street.add(lines([-118, .05, -6, 118, .05, -6, -118, .05, 10, 118, .05, 10], P.inkLot, TUNE.thin, 3));
  anchors.street = [10, 2, 2];
  // the brownstones: 5 storeys of tall windows over a stoop, a cornice
  const row = named(new THREE.Group(), 'brownstones'); g.add(row);
  for (let i = 0; i < 8; i++) {
    const bx = -90 + i * 17, h = 15 + (i % 3) * 1.6, house = new THREE.Group();
    house.add(at(box(16, h, 16, F.white()), 0, 0, 0));
    house.add(at(box(16.6, .8, 16.6, F.white()), 0, h, 0));
    house.add(lod(panes(16, 16, '+z', 3, 4.2, 1.6, 2.6), .9));
    house.add(lod(panes(16, 16, '+z', 3, 8.4, 1.6, 2.6), .9));
    house.add(lod(panes(16, 16, '+z', 3, 12.2, 1.6, 2.2), .9));
    house.add(at(box(3, 1.6, 3, F.white()), -4, 0, 9.5));
    // brick courses on the face, a shopfront under a striped awning on every other house
    const br = []; for (let y = 3.6; y < h - .2; y += .55) br.push(-7.9, y, 8.03, 7.9, y, 8.03);
    house.add(lines(br, P.inkSoft, TUNE.thin, .55));
    if (i % 2) {
      house.add(at(box(7.2, 2.6, .1, F.cobalt()), 3.4, .4, 8.04));
      const aw = new THREE.Group();
      for (let k = 0; k < 6; k++) aw.add(at(box(1.25, .22, 2.4, k % 2 ? F.cobalt() : F.white()), .3 + k * 1.25, 0, 0));
      aw.position.set(0, 3.5, 9.1); aw.rotation.x = .32; house.add(aw);
    }
    house.add(lod(at(box(1.4, 2.6, .1, F.navy()), -4, 1.6, 8.06), .8));
    row.add(at(house, bx, 0, -26));
  }
  // the café on the corner: a glass front, an awning striped white and cobalt, tables out, people at them
  const cafe = named(new THREE.Group(), 'cafe'); g.add(cafe);
  cafe.add(at(box(16, 14, 16, F.white()), 0, 0, 0));
  cafe.add(at(box(16.6, .8, 16.6, F.white()), 0, 14, 0));
  cafe.add(at(box(15, 3.6, .1, F.cobalt()), 0, .3, 8.04));
  cafe.add(lod(panes(16, 16, '+z', 3, 6.4, 1.6, 2.6), .9));
  cafe.add(lod(panes(16, 16, '+z', 3, 10.2, 1.6, 2.4), .9));
  // its side on the cross street: two rows of windows, brick courses
  cafe.add(lod(panes(16, 16, '+x', 3, 6.4, 1.6, 2.6), .9), lod(panes(16, 16, '+x', 3, 10.2, 1.6, 2.4), .9));
  const cbr = []; for (let y = 4.2; y < 13.8; y += .55) cbr.push(8.03, y, -7.9, 8.03, y, 7.9, -7.9, y, 8.03, 7.9, y, 8.03);
  cafe.add(lines(cbr, P.inkSoft, TUNE.thin, .55));
  const awn = new THREE.Group();
  for (let k = 0; k < 8; k++) awn.add(at(box(2, .3, 3, k % 2 ? F.cobalt() : F.white()), -7 + k * 2, 4.4, 9.6));
  cafe.add(awn);
  g.add(at(cafe, 46, 0, -26));
  // bistro sets on the sidewalk: a round top on a stem, two chairs with backs
  const bistro = (bx, bz) => {
    const t = group(cyl(.08, .9, F.navy(), 8), at(cyl(.55, .08, F.white(), 18), 0, .9, 0));
    for (const s of [-1, 1]) { const c = group(at(box(.5, .06, .5, F.white()), 0, .5, 0), at(box(.06, .9, .5, F.white()), s * .25, .5, 0), at(box(.05, .5, .05, F.navy()), 0, 0, 0)); t.add(at(c, s * 1.05, 0, 0)); }
    return at(t, bx, 0, bz);
  };
  for (const [tx, tz] of [[36.5, -12.2], [41.5, -12.2], [52, -12.2], [-37, -12], [-31, -12]]) g.add(bistro(tx, tz));
  for (const [px, pz, pose, turn] of [[37, -10.6, 'stand', 1.6], [43, -10.6, 'wave', 1.6], [51.4, -12, 'point', 3.1], [58, -16, 'walk', 0]]) g.add(at(person({ pose, hat: false, shirt: pz > -11 ? undefined : F.blue() }), px, 0, pz, turn));
  anchors.cafe = [46, 6, -18];
  // low shops on the near side, trees, parked cars
  const shops = named(new THREE.Group(), 'shops'); g.add(shops);
  for (let i = 0; i < 6; i++) { const s = block(15, 12, 5 + (i % 2) * 1.5); s.add(lod(panes(15, 12, '+z', 2, 1, 4, 2.4), 1)); shops.add(at(s, -70 + i * 17, 0, 30)); }
  for (let tx = -100; tx < 110; tx += 18) { if (Math.abs(tx - 46) > 10) g.add(at(tree({ r: 2.2 }), tx, 0, -16)); g.add(at(tree({ r: 2.2 }), tx + 9, 0, 19)); }
  for (const [cx, cz, turn] of [[-60, 7.6, 0], [-48, 7.6, 0], [-20, -3.6, Math.PI], [4, -3.6, Math.PI], [70, 7.6, 0], [84, -3.6, Math.PI]]) g.add(at(car({ paint: cx % 3 ? undefined : F.blue() }), cx, 0, cz, turn));
  // people walking the sidewalks, both ways (clock)
  const walkers = [];
  for (const [wx, wz, dir, shirt] of [[-60, 13.5, 1, F.blue()], [10, 16.5, -1, undefined], [70, 13.5, 1, undefined], [-20, -8.2, -1, F.blue()], [80, -8.2, 1, undefined]]) {
    const w = person({ pose: 'walk', hat: false, shirt }); w.userData.walk = { x: wx, z: wz, dir }; g.add(w); walkers.push(w);
  }
  // the barista at the café's door, waiting for the delivery
  g.add(at(person({ pose: 'stand', hat: false, shirt: F.navy() }), CAFE_DOOR[0], 0, CAFE_DOOR[1] - 2.2, -Math.PI / 2));
  // the courier with a hand truck of the shipment's boxes
  const courier = new THREE.Group();
  courier.add(person({ pose: 'walk', shirt: F.blue() }));
  courier.add(at(box(.9, 1.2, .8, F.amber()), .9, 0, 0), at(box(.9, .9, .8, F.amber()), .9, 1.2, 0), at(box(.1, 2.4, .1, F.navy()), .3, 0, 0));
  g.add(courier);
  root.userData.parts = { courier, walkers };
  root.userData.anchors = anchors;
  return root;
}

// the delivery: from the van's back doors across the street to the café's door (deliver .9), where the courier stands
// with the boxes before the barista (the stop rests there); hidden before
function update(root, p, ch, x) {
  const P_ = root.userData.parts;
  if (!P_) return;
  const k = Math.max(0, Math.min(1, ch.deliver ?? 0)), w = Math.min(1, k / .9), from = [VAN[0] - 1.6, VAN[1] - 1.6], mid = [from[0], -4], to = CAFE_DOOR;
  const s = w < .45 ? w / .45 : (w - .45) / .55, a = w < .45 ? from : mid, b = w < .45 ? mid : to, e = s * s * (3 - 2 * s);
  P_.courier.position.set(a[0] + (b[0] - a[0]) * e, 0, a[1] + (b[1] - a[1]) * e);
  P_.courier.rotation.y = w < 1 ? Math.atan2(-(b[1] - a[1]), b[0] - a[0]) : Math.PI / 2;
  P_.courier.userData.hide = !(k > .02);
  P_.courier.visible = k > .02;
  const step = (o, ph) => { const s = Math.sin(ph); o.children[0].rotation.z = -.3 * s; o.children[1].rotation.z = .3 * s; };
  step(P_.courier.children[0], w < 1 ? w * 70 : 0);
  // the walkers: 1.6 m/s, round the 220 m of sidewalk once a round, their legs stepping
  const c = ch.clock ?? 0;
  for (const w of P_.walkers ?? []) {
    const W = w.userData.walk, xx = W.x + W.dir * 220 * c;
    w.position.set(((xx + 110) % 220 + 220) % 220 - 110, 0, W.z); w.rotation.y = W.dir > 0 ? 0 : Math.PI;
    step(w, c * 140 * 5.2 + W.x);
  }
}
