// The Newark distribution centre (showcases/logistics/PLAN.md, phase 4; after the creator's concept sheets). In m, the
// ground at y 0, the origin on the hub's place on the map. A long white shed, its doors numbered along its near side,
// vans backed in at the first of them and more waiting in a row by the yard; the shipment's amber container backs into
// door 07; behind the shed Port Newark: the bay, a ship at the quay, three gantry cranes. A forklift carries the
// shipment's boxes from the container to the van waiting beside it (load, 0 → 1); the van shows them from then. The district grows in as the camera comes down to
// it, on its own land. Named: shed, vans, court, port. Anchors: shed, court, port.
// the shipment's container backs into door 07 (its rear at the wall); the van waits beside it, its back to the dock
const W = 70, D = 32, HT = 10, DOOR7 = 5, VAN = [26, 24];

function build(p, x) {
  const root = new THREE.Group(), g = lod(new THREE.Group(), 14), anchors = {};
  root.add(g);
  g.add(patch(roundRect(260, 280, 44), F.ground(), 0));
  // the bay and Port Newark behind the shed
  g.add(named(at(patch([[-160, -64], [160, -64], [160, -160], [-160, -160]], F.water(), 0, true), 0, .03, 0), 'bay'));
  g.add(at(slab(260, 22, F.lot()), 0, .02, -53));
  const port = named(new THREE.Group(), 'port'); g.add(port);
  for (const cx of [-50, -20, 10]) port.add(at(crane({ span: 14, h: 28, reach: 34, trolley: 18, drop: 16 }), cx, 0, -60));
  port.add(at(ship({ len: 96, beam: 17, free: 6, tiers: 3 }), -14, 0, -76));
  anchors.port = [-20, 30, -60];
  // the lot round the shed, the road on its right, the court
  g.add(at(slab(130, 80, F.lot()), 4, .02, 2));
  for (let v = -40; v < 140; v += 6) if (Math.abs(v - 52) > 8) g.add(at(slab(.35, 3.2, F.dash()), 76, .03, v));
  for (let v = -100; v < 140; v += 6) if (Math.abs(v - 76) > 8) g.add(at(slab(3.2, .35, F.dash()), v, .03, 52));
  // the shed: corrugated, a skylight band, van doors along +z, trailer doors at +x
  const shed = named(new THREE.Group(), 'shed'); g.add(shed);
  shed.add(box(W, HT, D, F.white()));
  for (const s of [-1, 1]) { shed.add(at(box(W, .6, .45, F.white()), 0, HT, s * (D / 2 - .22))); shed.add(at(box(.45, .6, D - .9, F.white()), s * (W / 2 - .22), HT, 0)); }
  for (const sx of [-24, -8, 8, 24]) shed.add(at(slab(10, 3, F.cobalt(), 0, true), sx, HT + .03, 0));
  const pts = [];
  for (let xx = -W / 2 + .4; xx < W / 2; xx += .8) pts.push(xx, .5, D / 2 + .02, xx, HT - .1, D / 2 + .02);
  for (let zz = -D / 2 + .4; zz < D / 2; zz += .8) pts.push(W / 2 + .02, .5, zz, W / 2 + .02, HT - .1, zz);
  shed.add(lines(pts, P.inkSoft, TUNE.thin, .8));
  const door = (w, h) => group(at(box(w + .8, h + .8, .4, F.white()), 0, .4, 0), at(box(w, h, .08, F.navy()), 0, .8, .24));
  const vans = named(new THREE.Group(), 'vans'); g.add(vans);
  for (let i = 0; i < 11; i++) {
    const dx = -31 + i * 6;
    shed.add(at(door(3, 3.2), dx, 0, D / 2 + .2));
    const n = words(String(i + 1).padStart(2, '0'), 1.8, 1.1, { col: P.ink }); n.position.set(dx, 4.9, D / 2 + .25); shed.add(lod(n, 1));
    if (i < 4) vans.add(at(van(), dx, 0, D / 2 + 3.6, -Math.PI / 2));
  }
  // the last-mile vans waiting in a row by the yard
  for (let k = 0; k < 5; k++) vans.add(at(van(), 40 + k * 3.2, 0, 30, -Math.PI / 2));
  for (const dz of [-8, 0, 8]) shed.add(at(door(3, 3.4), W / 2 + .2, 0, dz, Math.PI / 2));
  shed.add(lod(at(box(9, 4.2, 6, F.white()), -W / 2 + 6, HT, -6), 2));
  anchors.shed = [0, HT + 2, 0]; anchors.court = [DOOR7, 6, D / 2 + 8];
  // a trailer resting at the end doors, trees, lamps, people
  g.add(at(rig({ tractor: false }), W / 2 + .5, 0, 8, 0));
  for (const [tx, tz] of [[-50, 30], [-30, 30], [-50, -30], [60, 46], [64, -30]]) g.add(at(tree(), tx, 0, tz));
  for (const [lx, lz] of [[60, 20], [-44, 28], [20, 30]]) g.add(at(lamp(), lx, 0, lz, Math.PI));
  for (const [px, pz, pose, turn] of [[12, 26.5, 'point', -.6], [-10, 26, 'walk', 0], [-12, 27.4, 'stand', 2.2], [34, 21, 'stand', 2.4]]) g.add(at(person({ pose }), px, 0, pz, turn));
  for (const [bx, bz] of [[-1.5, 19.5], [-.6, 20.1], [-1.3, 20.9]]) g.add(at(box(.8, .7, .7, F.pale()), bx, 0, bz));
  g.add(at(forklift({ load: {} }), -6, 0, 21, 1.0));
  // a forklift loading the vans at the first doors, to and fro (clock)
  const shuttle = forklift({ load: {} }); g.add(shuttle);
  // the forklift that carries the shipment's pallets from the trailer to the van
  const lift = forklift({ load: { paint: F.amber() } });
  g.add(lift);
  root.userData.parts = { lift, shuttle };
  root.userData.anchors = anchors;
  return root;
}

// the load: the forklift from the trailer's rear, round to the van's rear, the pallets on its forks (hidden before and after)
function update(root, p, ch, x) {
  const P_ = root.userData.parts;
  if (!P_) return;
  const k = Math.max(0, Math.min(1, ch.load ?? 0)), s = k * k * (3 - 2 * k);
  const from = [DOOR7 + 3.4, D / 2 + 4], to = [VAN[0] - 3.4, VAN[1]];
  P_.lift.position.set(from[0] + (to[0] - from[0]) * s, 0, from[1] + (to[1] - from[1]) * s);
  P_.lift.rotation.y = Math.atan2(-(to[1] - from[1]), to[0] - from[0]);
  P_.lift.userData.hide = !(k > .01 && k < .99);
  P_.lift.visible = k > .01 && k < .99;
  const u = ((ch.clock ?? 0) * 5) % 1, back = u >= .5, f = back ? 2 - u * 2 : u * 2, e = f * f * (3 - 2 * f);
  P_.shuttle.position.set(-30 + 16 * e, 0, 24.6); P_.shuttle.rotation.y = back ? Math.PI : 0;
}
