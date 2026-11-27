// The Richmond relay on I-95 (showcases/logistics/PLAN.md, phase 5's driver change). In m, the ground at y 0, the
// origin on the hub's place on the map. I-95 runs along the left of the lot (x -74 to -50, north toward -z), its exit
// ramp into the lot and its on-ramp out; a fuel canopy, a diner, a row of pull-through truck bays (trucks nose toward
// -z). Two drivers swap at the bay the shipment's trailer stops in (swap, 0 → 1): one walks from its cab to the diner,
// the other from the diner to its cab. The district grows in as the camera comes down to it, on its own land.
// Named: interstate, canopy, diner, bays. Anchors: bay (the shipment's), diner, canopy.
// the shipment's trailer stops in the bay at BAY (its rear), nose toward -z; the diner's door
const BAY = [27, -12.5], DOOR = [40, 18];

function build(p, x) {
  const root = new THREE.Group(), g = lod(new THREE.Group(), 14), anchors = {};
  root.add(g);
  g.add(patch(roundRect(260, 280, 44), F.ground(), 0));
  // the lot, the interstate's dashes and edge lines, the ramps
  g.add(at(slab(126, 108, F.lot()), 18, .02, -5));
  const road = named(new THREE.Group(), 'interstate'); g.add(road);
  for (let v = -138; v < 140; v += 7) for (const lx of [-68, -56]) road.add(at(slab(.3, 3.4, F.dash()), lx, .03, v));
  road.add(lines([-62, .05, -140, -62, .05, 140, -74.5, .05, -140, -74.5, .05, 140, -49.5, .05, -140, -49.5, .05, 140], P.road, 1.4, 4));
  road.add(lines([-49.5, .06, 66, -44, .06, 50, -45, .06, 30, -49.5, .06, -50, -44, .06, -62, -45, .06, -78], P.road, 1.4, 4));
  // the bays: pull-through, their stripes, trucks resting in most
  const bays = named(new THREE.Group(), 'bays'); g.add(bays);
  const st = [];
  for (let bx = -6; bx <= 66; bx += 6) st.push(bx, .05, -12, bx, .05, -48);
  bays.add(lines(st, P.inkLot, TUNE.thin, 3));
  for (const bx of [-3, 3, 9, 15, 45, 51, 57, 63]) bays.add(at(rig({ paint: bx % 2 ? F.blue() : undefined, rib: bx % 2 ? P.inkRib : undefined }), bx, 0, -12.5, Math.PI / 2));
  anchors.bay = [BAY[0], 6, BAY[1] - 10];
  // the fuel canopy over its pumps
  const can = named(new THREE.Group(), 'canopy'); g.add(can);
  can.add(at(box(40, 1.1, 16, F.white()), 0, 6.4, 28));
  for (const cx of [-16, 0, 16]) for (const cz of [22, 34]) can.add(at(box(.8, 6.4, .8, F.white()), cx, 0, cz));
  for (const cx of [-8, 8]) can.add(at(box(1.2, 1.6, 6, F.white()), cx, 0, 28));
  anchors.canopy = [0, 9, 28];
  // the diner, its sign
  const diner = named(block(26, 14, 5.4), 'diner');
  diner.add(panes(26, 14, '+z', 6, 1.1, 2.2, 2.4)); diner.add(panes(26, 14, '+x', 3, 1.1, 2.2, 2.4));
  diner.add(at(box(17, 2.6, .5, F.white()), 0, 5.4, 6.2));
  const sign = words('REST STOP', 16, 2.2, { col: P.ink, bg: '#FFFFFF' }); sign.position.set(0, 6.7, 6.47); diner.add(sign);
  g.add(at(diner, 50, 0, 10));
  const pylon = group(cyl(.3, 12, F.white(), 10), at(box(6.4, 3, .6, F.cobalt()), 0, 11, 0)), fuel = words('FUEL · FOOD', 6, 1.6, { col: '#FFFFFF', bg: P.cobalt }); fuel.position.set(0, 12.5, .31); pylon.add(fuel);
  g.add(at(pylon, 76, 0, 34));
  anchors.diner = [50, 8, 10];
  // trees round the lot, lamps, cars by the diner, people
  for (const [tx, tz] of [[-38, -56], [-38, -36], [-38, 0], [-38, 40], [80, -50], [80, -10], [80, 40]]) g.add(at(tree(), tx, 0, tz));
  for (const [lx, lz] of [[-30, -10], [20, 0], [70, -30]]) g.add(at(lamp(), lx, 0, lz));
  for (const cx of [42, 47, 52]) g.add(at(car({ paint: cx === 47 ? F.blue() : undefined }), cx, 0, 26, -Math.PI / 2));
  // traffic on the interstate, going by (clock): north in the left lane (the right one is the shipment's), south in both
  const cars = [];
  for (const [cx, cz, dir, n, kind] of [[-59.25, 40, -1, 7, 'car'], [-59.25, -60, -1, 7, 'rig'], [-65, 10, 1, 6, 'car'], [-65, -100, 1, 6, 'van'], [-71.25, 80, 1, 5, 'rig'], [-71.25, -30, 1, 5, 'car']]) {
    const v = kind === 'rig' ? rig({ load: 'container' }) : kind === 'van' ? van() : car({ paint: cz % 3 ? undefined : F.blue() });
    v.userData.lane = { x: cx, z: cz, dir, n };
    road.add(at(v, cx, 0, cz, dir < 0 ? Math.PI / 2 : -Math.PI / 2)); cars.push(v);
  }
  // people walking the lot, to and fro (clock): from the diner to the cars, under the fuel canopy
  const walkers = [];
  for (const [from, to, shirt] of [[[42, 21], [60, 21], F.blue()], [[-14, 20], [-14, 36], undefined]]) { const w = person({ pose: 'walk', hat: false, shirt }); w.userData.walk = { from, to }; g.add(w); walkers.push(w); }
  // the drivers who swap
  const a = person({ pose: 'walk', hat: false }), b = person({ pose: 'walk', shirt: F.blue(), hat: false });
  g.add(a, b);
  root.userData.parts = { a, b, cars, walkers };
  root.userData.anchors = anchors;
  return root;
}

// the swap: driver A gets down and waits by the cab (on its near side, in sight); driver B walks over from the diner; they meet there (.5,
// where the stop rests); B climbs up and A walks to the diner (each shown only while there, so the bay is empty before
// the truck comes and after it goes)
function update(root, p, ch, x) {
  const P_ = root.userData.parts;
  if (!P_) return;
  const k = Math.max(0, Math.min(1, ch.swap ?? 0)), cab = [BAY[0] + 2.8, BAY[1] - 15], meetA = [cab[0], cab[1] - 1], meetB = [cab[0], cab[1] + 1.1];
  const walk = (o, from, to, u, show, face) => {
    const v = Math.max(0, Math.min(1, u)), s = v * v * (3 - 2 * v), going = v > 0 && v < 1;
    o.position.set(from[0] + (to[0] - from[0]) * s, 0, from[1] + (to[1] - from[1]) * s);
    o.rotation.y = going || face === undefined ? Math.atan2(-(to[1] - from[1]), to[0] - from[0]) : face;
    o.userData.hide = !show; o.visible = show;
    const st = going ? Math.sin(v * 60) : 0; o.children[0].rotation.z = -.3 * st; o.children[1].rotation.z = .3 * st;
  };
  walk(P_.a, meetA, DOOR, (k - .5) / .48, k > .02 && k < .98, -Math.PI / 2);
  walk(P_.b, DOOR, meetB, (k - .05) / .4, k > .05 && k < .52, Math.PI / 2);
  // the traffic: each lane at its own speed, round the 280 m of road in view a whole number of times a round
  const c = ch.clock ?? 0;
  for (const v of P_.cars ?? []) { const L = v.userData.lane, z = L.z + L.dir * L.n * 280 * c; v.position.z = ((z + 140) % 280 + 280) % 280 - 140; }
  // the walkers: there and back six times a round, turning at each end
  for (const w of P_.walkers ?? []) {
    const W = w.userData.walk, u = (c * 6) % 1, back = u >= .5, f = back ? 2 - u * 2 : u * 2, s = f * f * (3 - 2 * f);
    const [a0, a1] = back ? [W.to, W.from] : [W.from, W.to];
    w.position.set(W.from[0] + (W.to[0] - W.from[0]) * s, 0, W.from[1] + (W.to[1] - W.from[1]) * s); w.rotation.y = Math.atan2(-(a1[1] - a0[1]), a1[0] - a0[0]);
    const st = Math.sin(c * 140 * 5.4); w.children[0].rotation.z = -.3 * st; w.children[1].rotation.z = .3 * st;
  }
}
