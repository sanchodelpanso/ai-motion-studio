// I-95 over the Susquehanna, a stop of the followed shipment's way north (after the creator's concept sheets of
// 2026-11-26). In m, the ground at y 0, the origin on its place on the map. The river runs across the picture (z -46 to
// 46), the interstate along z over it on a steel truss bridge: a deck at y 6 on piers in the water, white trusses either
// side (chords, verticals, diagonals, bracing over the lanes), ramps up from both banks; cars and a truck on it both
// ways; trees along the banks. The district grows in as the camera comes down to it, on its own land.
// Named: river, bridge, traffic. Anchors: bridge. DECK: the deck's height, which the shipment's way climbs to.
const DECK = 6, HALF = 62, RAMP = 34, WIDE = 30, TOPC = 9.5;

function build(p, x) {
  const root = new THREE.Group(), g = lod(new THREE.Group(), 14), anchors = {};
  root.add(g);
  g.add(patch(roundRect(260, 320, 44), F.ground(), 0));
  g.add(lod(named(at(patch([[-160, -46], [160, -46], [160, 46], [-160, 46]], F.water(), 0, true), 0, .03, 0), 'river'), 9));
  // the interstate on land: two ways, centre and lane lines, either bank
  for (const s of [-1, 1]) {
    g.add(at(slab(WIDE, 160 - HALF - RAMP + 40, F.lot()), 0, .02, s * (HALF + RAMP + 60)));
    for (let v = HALF + RAMP; v < 160; v += 7) for (const lx of [-7.5, 7.5]) g.add(at(slab(.3, 3.4, F.dash()), lx, .03, s * v));
    g.add(lines([0, .05, s * (HALF + RAMP), 0, .05, s * 160], P.inkLot, TUNE.thin, 3));
  }
  // the bridge: the deck on its piers, the ramps, the trusses either side
  const bridge = named(new THREE.Group(), 'bridge'); g.add(bridge);
  const white = F.white();
  bridge.add(at(box(WIDE, 1.2, HALF * 2, white), 0, DECK - 1.2, 0));
  for (const z of [-40, 0, 40]) bridge.add(at(box(WIDE * .7, DECK - 1.2, 4, white), 0, 0, z));
  for (const s of [-1, 1]) {
    const ramp = at(box(WIDE, 1.2, Math.hypot(RAMP, DECK), white), 0, 0, s * (HALF + RAMP / 2));
    ramp.geometry = __shared(`ramp ${WIDE} ${RAMP}`, () => new THREE.BoxGeometry(WIDE, 1.2, Math.hypot(RAMP, DECK)).translate(0, DECK / 2 - .6, 0));
    ramp.rotation.x = s * Math.atan2(DECK, RAMP);
    bridge.add(ramp);
  }
  for (let v = -HALF + 3; v < HALF; v += 7) for (const lx of [-7.5, 7.5]) bridge.add(at(slab(.3, 3.4, F.dash()), lx, DECK + .03, v));
  for (const sx of [-1, 1]) {
    const xx = sx * (WIDE / 2 + .2);
    bridge.add(strut([xx, DECK, -HALF], [xx, DECK, HALF], .9, white));
    bridge.add(strut([xx, DECK + TOPC, -HALF + 10], [xx, DECK + TOPC, HALF - 10], .9, white));
    bridge.add(strut([xx, DECK, -HALF], [xx, DECK + TOPC, -HALF + 10], .8, white), strut([xx, DECK, HALF], [xx, DECK + TOPC, HALF - 10], .8, white));
    for (let z = -HALF + 10; z <= HALF - 10; z += 10) bridge.add(strut([xx, DECK, z], [xx, DECK + TOPC, z], .55, white));
    for (let k = 0, z = -HALF + 10; z < HALF - 10; z += 10, k++) bridge.add(strut([xx, DECK, k % 2 ? z : z + 10], [xx, DECK + TOPC, k % 2 ? z + 10 : z], .45, white));
  }
  for (let z = -HALF + 10; z <= HALF - 10; z += 20) bridge.add(strut([-WIDE / 2 - .2, DECK + TOPC, z], [WIDE / 2 + .2, DECK + TOPC, z], .45, white));
  anchors.bridge = [0, DECK + TOPC + 2, 0];
  // traffic going by (clock): north (toward -z) in the right lane, south in both of the other side; the shipment's own
  // lane (x 4, the fast lane north) kept clear
  const traffic = named(new THREE.Group(), 'traffic'), cars = []; g.add(traffic);
  for (const [cx, cz, dir, n, kind] of [[11.25, -34, -1, 6, 'car'], [11.25, 40, -1, 6, 'van'], [11.25, -120, -1, 6, 'rig'], [-3.75, 30, 1, 7, 'car'], [-3.75, -110, 1, 7, 'van'], [-11.25, -6, 1, 5, 'car'], [-11.25, 90, 1, 5, 'rig']]) {
    const v = kind === 'rig' ? rig({ load: 'container' }) : kind === 'van' ? van() : car({ paint: cz % 3 ? undefined : F.blue() });
    v.userData.lane = { x: cx, z: cz, dir, n, len: kind === 'rig' ? 17 : kind === 'van' ? 5.9 : 4.6, rear: kind === 'rig' };
    traffic.add(v); cars.push(v);
  }
  root.userData.parts = { cars };
  // trees along both banks, a lamp at each end
  for (const s of [-1, 1]) for (let tx = -120; tx < 130; tx += 13) if (Math.abs(tx) > 24) g.add(at(tree({ r: 2.4 + (Math.abs(tx) % 3) * .3 }), tx, 0, s * (54 + (Math.abs(tx) % 7))));
  for (const s of [-1, 1]) g.add(at(lamp({ h: 8 }), 17, 0, s * (HALF + RAMP + 6), 0));
  root.userData.anchors = anchors;
  return root;
}

// the road's height along it: the deck between the ramps, down them to the banks
function __deckY(z) { const a = Math.abs(z); return a <= HALF + .5 ? DECK : a >= HALF + RAMP + .5 ? 0 : DECK * (HALF + RAMP + .5 - a) / RAMP; }

// the traffic: each lane at its own speed, round the 300 m of road a whole number of times a round; each vehicle at the
// road's height under it, tipped along the ramps
function update(root, p, ch, x) {
  const P_ = root.userData.parts;
  if (!P_) return;
  const c = ch.clock ?? 0;
  for (const v of P_.cars) {
    const L = v.userData.lane, z = ((L.z + L.dir * L.n * 300 * c + 150) % 300 + 300) % 300 - 150;
    // the vehicle's origin is its rear (a rig) or its middle (a car, a van): where its two ends are along the road
    const back = L.rear ? z : z - L.dir * L.len / 2, front = back + L.dir * L.len, yb = __deckY(back), yf = __deckY(front);
    v.position.set(L.x, L.rear ? yb : (yb + yf) / 2, z);
    v.rotation.set(0, L.dir < 0 ? Math.PI / 2 : -Math.PI / 2, Math.atan2(yf - yb, L.len), 'YZX');
  }
}
