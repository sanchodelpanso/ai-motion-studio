// The Port of Savannah (Garden City), a hub one can look inside (showcases/logistics/PLAN.md, phase 4; laid out after
// the creator's concept sheets of 2026-11-26). In m, the ground at y 0, the part's origin on the hub's place on the map.
// The river lies to the lower right (x 32 and on), a white container ship moored along the quay, its bow toward +z (at crane 2); two
// gantry cranes straddle the truck lane (x 14 to 30), their blue booms over the ship; behind them dark stacks of
// containers and white warehouses; the gate toward +z. Crane 2 lifts the followed shipment's amber container off the
// ship onto the chassis waiting in the lane under it (lift, 0 → 1): its trolley out over the ship, the spreader down, up
// with the container, in over the lane, down onto the chassis; at 1 the shipment's own chassis carries it on.
// The district grows in as the camera comes down to it, on its own land. Named: river, quay, ship, crane1, crane2,
// yard, sheds, gate. Anchors: crane, ship, yard, gate.
// the ship lies forward of crane 2, its forward bay (23.5 m from its middle) under it: the bow's open deck is all that
// lies between the camera and the lane there, so the chassis and the hanging container stay in sight
const QUAY = 30, LANE = 22, C1 = -30, C2 = -1.5, H = 30, SHIP = [43, -25], DECK = 6, TOP = DECK + 2 * 2.59, SLOT = [23.5, -1.3];
// the slot's place in the world: the ship lies along z (its +x is the world's +z, its +z the world's -x)
const SLOT_X = SHIP[0] - SLOT[1], SLOT_Z = SHIP[1] + SLOT[0];

function build(p, x) {
  const root = new THREE.Group(), g = lod(new THREE.Group(), 14), anchors = {};
  root.add(g);
  g.add(patch(roundRect(280, 280, 44), F.ground(), 0));
  // the river, the quay apron and its lanes, the yard's ground, the road out
  g.add(lod(named(at(patch([[QUAY, -150], [160, -150], [160, 150], [QUAY, 150]], F.water(), 0, true), 0, .03, 0), 'river'), 9));
  g.add(named(at(slab(44, 250, F.lot()), 8, .02, 0), 'quay'));
  const mk = [];
  for (const lx of [14, 30]) mk.push(lx, .05, -120, lx, .05, 120);
  for (let z = -116; z <= 116; z += 14) mk.push(14, .05, z, 30, .05, z);
  g.add(lines(mk, P.inkLot, TUNE.thin, 3));
  g.add(at(slab(70, 200, F.lot()), -46, .02, -10));
  for (let v = 106; v < 140; v += 6) g.add(at(slab(.35, 3.2, F.dash()), -16, .03, v));
  // the ship, one slot of its deck kept for the amber container; its rows fall under the cranes
  const sh = named(ship({ len: 110, beam: 18, free: DECK, tiers: 4, under: [SLOT] }), 'ship');
  g.add(at(sh, SHIP[0], 0, SHIP[1], -Math.PI / 2));
  anchors.ship = [SHIP[0], 18, SHIP[1]];
  // the cranes, turned to reach out over the water; crane 2 hangs its own trolley and spreader (they move)
  g.add(named(at(crane({ span: 16, h: H, reach: 42, trolley: 26, drop: 20 }), QUAY, 0, C1, -Math.PI / 2), 'crane1'));
  g.add(named(at(crane({ span: 16, h: H, reach: 42, hang: false }), QUAY, 0, C2, -Math.PI / 2), 'crane2'));
  const trolley = at(box(3.4, 1.4, 3.2, F.navy()), 0, H - 1.4, C2);
  const cable = at(box(.12, 1, .12, F.navy()), 0, 0, C2);
  const spreader = at(box(2.6, .5, 12.4, F.navy()), 0, 0, C2);
  const amber = at(container({ paint: F.amber(), rib: P.amberDark }), 0, 0, C2, Math.PI / 2);
  g.add(trolley, cable, spreader, amber);
  anchors.crane = [LANE, H + 16, C2];
  // the yard's stacks behind the cranes, dark and blue; the warehouses beyond them
  const yard = named(new THREE.Group(), 'yard'); g.add(yard);
  const tone = [F.navy(), F.blue(), F.navy(), F.blue(), F.blue(), F.pale()];
  let n = 0;
  for (let r = 0; r < 7; r++) for (let c = 0; c < 3; c++) {
    const k = 2 + ((n * 5 + r * 3 + c) % 3), xx = -56 + c * 13.2, zz = -66 + r * 18;
    for (let y = 0; y < k; y++) { const t = tone[(n + y * 2) % tone.length], blue = t === F.blue(); yard.add(at(container({ paint: blue ? undefined : t, rib: t === F.pale() ? P.inkSoft : P.inkRib }), xx, y * 2.59, zz, Math.PI / 2)); }
    n++;
  }
  anchors.yard = [-43, 10, -10];
  const sheds = named(new THREE.Group(), 'sheds'); g.add(sheds);
  for (const [sx, sz] of [[-104, -40], [-104, 30]]) { const b = block(34, 56, 10); for (let k = -2; k <= 2; k++) b.add(at(box(.08, 4.5, 4, F.navy()), 17.05, 0, k * 10)); sheds.add(at(b, sx, 0, sz)); }
  // the gate toward +z: a canopy over three lanes (the middle one the road out's), a booth on each island between them
  const gate = named(new THREE.Group(), 'gate'); g.add(gate);
  gate.add(at(box(34, .9, 12, F.white()), -16, 7, 96));
  for (const gx of [-32.5, -21.2, -10.8, .5]) { gate.add(at(box(.8, 7, .8, F.white()), gx, 0, 90)); gate.add(at(box(.8, 7, .8, F.white()), gx, 0, 102)); }
  for (const gx of [-21.2, -10.8]) gate.add(at(box(2, 2.6, 3, F.white()), gx, 0, 96));
  anchors.gate = [-16, 9, 96];
  // floodlight masts, yard tractors, workers on the quay and at the gate, trees along the edges
  for (const [mx, mz] of [[6, -60], [6, 40], [-20, -90], [-20, 60]]) g.add(at(lamp({ h: 24 }), mx, 0, mz, 0));
  g.add(at(rig({ load: 'container', container: false }), 2, 0, -46, Math.PI / 2));
  g.add(at(forklift({}), -6, 0, 22, 1.2));
  for (const [px, pz, pose, turn] of [[6, -10, 'point', 0], [7.6, -8.6, 'stand', 2.6], [5.4, -6.8, 'stand', -1], [8, 12, 'wave', 3.6], [9.6, 13.6, 'stand', 2.2], [-9.4, 92, 'stand', 1.6], [-12.4, 91.6, 'point', 2.4]])
    g.add(at(person({ pose }), px, 0, pz, turn));
  for (let tz = -120; tz < 130; tz += 15) g.add(at(tree(), -134, 0, tz));

  root.userData.parts = { trolley, cable, spreader, amber };
  root.userData.anchors = anchors;
  return root;
}

// the lift: the trolley out over the slot, the spreader down on the container, up with it, in over the lane, down onto
// the chassis; the amber container hidden at the end (the shipment's chassis shows its own). While it hangs it sways a
// little on its cable (clock: a 4 s swing along the boom, a 5 s one across it), less as it comes down
function update(root, p, ch, x) {
  const P_ = root.userData.parts;
  if (!P_) return;
  const c = ch.clock ?? 0, hang = Math.max(0, Math.min(1, ((ch.lift ?? 0) - .45) / .05)) * Math.max(0, Math.min(1, (1 - (ch.lift ?? 0)) / .1));
  const sx = hang * .22 * Math.sin(c * Math.PI * 2 * 35), sz = hang * .12 * Math.sin(c * Math.PI * 2 * 28 + 1);
  const k = Math.max(0, Math.min(1, ch.lift ?? 0)), ease = u => { const v = Math.max(0, Math.min(1, u)); return v * v * (3 - 2 * v); };
  const up = 24, onShip = TOP, onChassis = 1.28;
  const xx = k < .45 ? SLOT_X : SLOT_X + (LANE - SLOT_X) * ease((k - .45) / .25);
  const base = k < .2 ? onShip + 4 * (1 - ease(k / .2)) : k < .45 ? onShip + (up - onShip) * ease((k - .2) / .25) : k < .7 ? up : up + (onChassis - up) * ease((k - .7) / .3);
  const carried = k >= .2 ? base : onShip, spreaderY = (k < .2 ? base : carried) + 2.59 + .05;
  P_.trolley.position.x = xx;
  P_.spreader.position.set(xx + sx, spreaderY, C2 + sz);
  const cl = Math.max(.1, H - 1.4 - spreaderY - .5);
  P_.cable.position.set(xx + sx, spreaderY + .5, C2 + sz); P_.cable.scale.y = cl; P_.cable.rotation.set(-Math.asin(Math.max(-1, Math.min(1, sz / cl))), 0, Math.asin(Math.max(-1, Math.min(1, sx / cl))));
  P_.amber.position.set(xx + sx, carried, C2 + sz);
  P_.amber.userData.hide = k >= .999; P_.amber.visible = k < .999;
}
