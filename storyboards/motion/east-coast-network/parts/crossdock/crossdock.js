// Charlotte cross-dock, the pilot hub (showcases/logistics/PLAN.md, phase 1): the reference picture's district,
// laid out by measuring the picture through the look's camera (yaw 45, pitch 30, ortho 70 shows it as the picture
// does). In m, the ground at y 0, the world's origin at the picture's middle. In the middle the cross-dock: a white
// shed 44 by 26 with a parapet and a cobalt inset on its roof, dock doors on its two long sides and one end, trailers
// backed in, a rig parked along its end, the followed shipment's amber pallets at its end door with a forklift. Round
// it a white lot with rows of street trees, lamps and people; lavender roads with dashes; up left a row of three
// blocks with arched windows; up right a container yard, a pond and a second warehouse with a rig backing in; down left
// barrel-roofed blocks and a flat block with rooftop fans; down right a long ribbed shed. Pieces are named for pins and
// comments (crossdock, roof, inset, annex, docks, rigs, shipment, gatehouse, trees, people, blocks, yard, pond, warehouse2, barrels, flats,
// longshed, roads); anchors: roof, doorEnd (the shipment's door), annex, yard, warehouse2.
const H = 8.5, W = 44, D = 26, CX = 14, CZ = 9;

// the cross-dock itself, centred on its own origin: x along its long side, its docks on +z, -z and +x. Its walls, floor
// and roof are apart: the roof lifts and the two near walls (+z, +x) drop to a low cutaway (roof, 0 → 1) to show the
// floor inside, its lanes, staged pallets and forklifts, where the shipment's amber pallets cross from door 12 to door 31
// (cross, 0 → 1); the doors' numbers painted on the apron before them
function __crossdock() {
  const g = named(new THREE.Group(), 'crossdock'), white = F.white(), navy = F.navy(), t = .4;
  g.add(at(box(W - 2 * t, 1.2, D - 2 * t, F.lot()), 0, 0, 0));
  const far_ = new THREE.Group(), near = new THREE.Group(); g.add(far_, near);
  far_.add(at(box(W, H, t, white), 0, 0, -D / 2 + t / 2), at(box(t, H, D, white), -W / 2 + t / 2, 0, 0));
  near.add(at(box(W, H, t, white), 0, 0, D / 2 - t / 2), at(box(t, H, D - t, white), W / 2 - t / 2, 0, -t / 2));
  // the roof: its slab, parapet, the cobalt inset in its rim, the rooftop units; it lifts as one
  const hinge = new THREE.Group(), roof = named(new THREE.Group(), 'roof'); hinge.position.set(0, H, 0); roof.position.set(0, -H, 0); hinge.add(roof); g.add(hinge);
  roof.add(at(box(W, .5, D, white), 0, H - .5, 0));
  for (const s of [-1, 1]) { roof.add(at(box(W, .75, .5, white), 0, H, s * (D / 2 - .25))); roof.add(at(box(.5, .75, D - 1, white), s * (W / 2 - .25), H, 0)); }
  roof.add(patch(roundRect(25.4, 11.4, 5.7), F.shade(), H + .02));
  roof.add(named(patch(roundRect(23, 9, 4.5), F.cobalt(), H + .03, true), 'inset'));
  for (const [x, z] of [[-17.5, -7], [-14.5, -7], [-17.5, 7.2]]) roof.add(at(box(2.2, 1.0, 1.6, white), x, H, z));
  // corrugation and the seam band on the near walls (they drop with them)
  const pts = [];
  for (let x = -W / 2 + .35; x < W / 2; x += .7) pts.push(x, .6, D / 2 + .02, x, H - .1, D / 2 + .02);
  for (let z = -D / 2 + .35; z < D / 2; z += .7) pts.push(W / 2 + .02, .6, z, W / 2 + .02, H - .1, z);
  near.add(lines(pts, P.inkSoft, TUNE.thin, .7));
  const seam = [];
  for (const y of [.6, 6.3, 6.6]) seam.push(-W / 2, y, D / 2 + .03, W / 2, y, D / 2 + .03, W / 2 + .03, y, D / 2, W / 2 + .03, y, -D / 2);
  near.add(lines(seam, P.inkLot, TUNE.thin, .3));
  // dock doors: a white shelter round a dark opening, bumpers either side
  const door = (name) => {
    const d = named(new THREE.Group(), name);
    d.add(at(box(3.7, 4.0, .5, white), 0, .85, 0));
    d.add(at(box(2.8, 3.05, .08, navy), 0, 1.2, .29));
    for (const s of [-1, 1]) d.add(at(box(.3, .4, .25, navy), s * 1.15, .85, .38));
    return d;
  };
  const docks = named(new THREE.Group(), 'docks'); g.add(docks);
  const nearDocks = new THREE.Group(); near.add(nearDocks);
  for (let i = 0; i < 8; i++) nearDocks.add(at(door(`door${9 + i}`), -17.5 + i * 5, 0, D / 2 + .25));
  for (let i = 0; i < 8; i++) docks.add(at(door(`door${8 - i}`), -17.5 + i * 5, 0, -D / 2 - .25, Math.PI));
  for (let i = 0; i < 4; i++) nearDocks.add(at(door(`door${28 + i}`), W / 2 + .25, 0, 7.5 - i * 5, Math.PI / 2));
  const bay = (n, x, z, turn) => { const w = lod(words(String(n), 2.6, 1.6, { col: P.ink }), 1); w.rotation.set(-Math.PI / 2, 0, turn); w.position.set(x, .06, z); g.add(w); };
  for (let i = 0; i < 8; i++) bay(9 + i, -17.5 + i * 5, D / 2 + 3.2, 0);
  for (let i = 0; i < 4; i++) bay(28 + i, W / 2 + 3.2, 7.5 - i * 5, Math.PI / 2);
  // the floor inside: lanes, rows of staged pallets, forklifts at work
  const floor = new THREE.Group(); g.add(floor);
  const lane = [];
  for (const z of [-4, 4]) lane.push(-W / 2 + 2, 1.25, z, W / 2 - 2, 1.25, z);
  for (const x of [-12, 0, 12]) lane.push(x, 1.25, -D / 2 + 2, x, 1.25, D / 2 - 2);
  floor.add(lines(lane, P.inkLot, TUNE.thin, 2));
  for (let x = -19; x <= 19; x += 2.6) for (const z of [-9.5, -7.8, 7.8, 9.5]) if ((Math.round(x * 3) + Math.round(z)) % 3) floor.add(at(pallet({ h: .6 + ((Math.round(x) + Math.round(z)) % 3) * .25 }), x, 1.2, z));
  const shuttle = forklift({ load: {} });
  floor.add(at(forklift({ load: {} }), -6, 1.2, 0, .3), at(shuttle, 9, 1.2, -4, 0));
  const amber = group(at(pallet({ paint: F.amber() }), -.7, 0, 0), at(pallet({ paint: F.amber(), h: .7 }), .7, 0, 0));
  g.add(amber);
  g.userData.parts = { near, hinge, amber, floor, shuttle };
  return g;
}

function build(p, x) {
  // the district grows in as the camera comes down to it (on the map it is a tower), on a base of land of its own
  const root = new THREE.Group(), g = lod(new THREE.Group(), 14), anchors = {};
  root.add(g);
  g.add(patch(roundRect(200, 236, 40), F.ground(), 0));
  g.children[0].position.set(14, 0, 2);
  // ---- the ground: white pads under what stands on them, lavender between; the roads' centre dashes ----
  const roads = named(new THREE.Group(), 'roads'); g.add(roads);
  for (const [x0, x1, z0, z1] of [[-30, 60, -24, 48], [-60, -38, -22, 34], [-32, -4, 58, 90], [2, 38, 59, 88], [74, 106, -19, 35], [-22, 5, -64, -38], [7, 46, -82, -40]])
    roads.add(at(slab(x1 - x0, z1 - z0, F.lot()), (x0 + x1) / 2, .02, (z0 + z1) / 2));
  // two roads along z (x -34, 59; both end at the road along z -31), two along x (z 53, -31); no dash across a crossing
  const off = (v, a, b) => Math.abs(v - a) > 6 && Math.abs(v - b) > 6;
  for (let v = -118; v < 130; v += 6) {
    if (v > -26 && off(v, 53, -31)) { roads.add(at(slab(.35, 3.2, F.dash()), -34, .03, v)); roads.add(at(slab(.35, 3.2, F.dash()), 67, .03, v)); }
    if (off(v, -34, 67)) { roads.add(at(slab(3.2, .35, F.dash()), v, .03, 53)); roads.add(at(slab(3.2, .35, F.dash()), v, .03, -31)); }
  }
  // car stalls by the annex
  const mk = [];
  for (let i = 0; i <= 6; i++) mk.push(-28 + i * 2.8, .05, 40, -28 + i * 2.8, .05, 45.5);
  mk.push(-28, .05, 40, -11.2, .05, 40);
  roads.add(lines(mk, P.inkLot, TUNE.thin, 2.8));

  // ---- the cross-dock, its trailers, the shipment ----
  const cd = at(__crossdock(), CX, 0, CZ); g.add(cd);
  root.userData.parts = cd.userData.parts;
  const annex = named(block(8, 7, 4.6), 'annex'); annex.add(panes(8, 7, '+z', 3, 1.4, 1.6, 2.2)); annex.add(panes(8, 7, '+x', 2, 1.4, 1.6, 2.2));
  g.add(at(annex, CX - W / 2 - 4.2, 0, CZ + D / 2 - 3.8)); anchors.annex = [CX - W / 2 - 4.2, 5, CZ + D / 2 - 3.8];
  const rigs = named(new THREE.Group(), 'rigs'); g.add(rigs);
  const front = CZ + D / 2 + .55, back = CZ - D / 2 - .55, doorX = (i) => CX - 17.5 + i * 5;
  rigs.add(at(rig({ tractor: false }), doorX(1), 0, front, -Math.PI / 2));
  rigs.add(at(rig({ tractor: false, load: 'container' }), doorX(2), 0, front, -Math.PI / 2));
  rigs.add(at(rig({ paint: F.blue(), rib: P.inkRib }), doorX(4), 0, front, -Math.PI / 2));
  rigs.add(at(rig({ tractor: false }), doorX(6), 0, front, -Math.PI / 2));
  rigs.add(at(rig({ tractor: false }), doorX(3), 0, back, Math.PI / 2));
  rigs.add(at(rig({ tractor: false, paint: F.blue(), rib: P.inkRib }), doorX(5), 0, back, Math.PI / 2));
  // pallets waiting at two free doors, a worker with them
  for (const [px, pz] of [[doorX(0) - 1.6, 24.2], [doorX(0) - 1.6, 25.6]]) g.add(at(pallet({}), px, 0, pz));
  // pallets staged at the end door, a forklift bringing another
  const ez = CZ + 7.5, ex = CX + W / 2 + .9;
  g.add(at(pallet({}), ex + 1.6, 0, ez - .7, Math.PI / 2));
  g.add(at(pallet({ h: .7 }), ex + 1.6, 0, ez + .7, Math.PI / 2));
  g.add(at(forklift({ load: {} }), ex + 2.9, 0, ez + 5.2, Math.PI / 2));
  anchors.doorEnd = [ex, 3, ez];
  // the back court: pale pallets waiting, a forklift
  for (const [px, pz] of [[29.5, -8.2], [30.9, -8.2], [29.5, -9.6]]) g.add(at(pallet({}), px, 0, pz));
  g.add(at(forklift({ load: {} }), 26, 0, -14.5, 2.2));
  // the gatehouse at the lot's entrance from the road below, its barrier down
  const gate = named(group(box(2.6, 2.7, 2.6, F.white()), at(box(3.4, .25, 3.4, F.white()), 0, 2.7, 0), lod(at(box(.08, .9, 2.0, F.cobalt()), 1.31, 1.4, 0), .8), at(box(5.4, .16, .16, F.white()), 4.2, 1.0, 1.0), at(cyl(.12, 1.1, F.cobalt(), 10), 1.5, 0, 1.0)), 'gatehouse');
  g.add(at(gate, 36, 0, 44.5));

  // ---- trees, lamps, people, parked cars ----
  const trees = named(new THREE.Group(), 'trees'); g.add(trees);
  for (const z of [-12, -2, 8, 18, 28]) trees.add(at(tree(), -27, 0, z));
  for (const z of [-18, 24, 36]) trees.add(at(tree(), 57, 0, z));
  for (let z = -18; z < 34; z += 8) trees.add(at(conifer({ h: 4 + (z & 3) * .15 }), -58, 0, z));
  for (const [lx, lz, turn] of [[-28.5, 36, Math.PI], [-28.5, -20, Math.PI], [9, 46.5, -Math.PI / 2], [30, 46.5, -Math.PI / 2], [56, -22, 0], [8, -22.5, Math.PI / 2]]) g.add(at(lamp(), lx, 0, lz, turn));
  const people = named(new THREE.Group(), 'people'); g.add(people);
  for (const [px, pz, pose, turn] of [[-17, 30.4, 'wave', .5], [-14.6, 31.8, 'cheer', 2.2], [-19.4, 32.4, 'stand', 1.2], [-12.4, 33.8, 'wave', 2.8], [-16.2, 34.8, 'point', -.4], [-19, 28.2, 'walk', 1.9],
    [doorX(0) + .4, 26.2, 'stand', 1.6],
    [CX + W / 2 + 6.6, CZ + 3.6, 'point', 2.2], [CX + W / 2 + 4.4, CZ + 3.8, 'stand', -.4], [17.5, -42.6, 'stand', -1.2], [19.6, -44.8, 'stand', -1.6], [22.4, -45.6, 'wave', -2],
    [27.5, -17.6, 'point', 2.4], [-21, 20, 'walk', -1.6], [-22.8, 23.4, 'walk', -1.4]])
    people.add(at(person({ pose }), px, 0, pz, turn));
  for (const i of [0, 2, 3, 5]) g.add(at(car({ paint: i === 3 ? F.blue() : undefined }), -26.6 + i * 2.8, 0, 42.75, -Math.PI / 2));

  // ---- up left: three blocks with arched windows over a recessed ground floor ----
  const blocks = named(new THREE.Group(), 'blocks'); g.add(blocks);
  for (const z of [-10, 7, 24]) {
    const b = block(14, 13, 7.6, { lower: 3 });
    b.add(panes(14, 13, '+x', 4, 4.0, 1.2, 2.2, { arch: true }));
    b.add(panes(14, 13, '+z', 4, 4.0, 1.2, 2.2, { arch: true }));
    b.add(at(box(4.5, .8, 2.6, F.white()), -1, 7.6, -1));
    blocks.add(at(b, -49, 0, z));
  }

  // ---- up right: a pond, a container yard, a second warehouse with a container backing in ----
  const pond = named(new THREE.Group(), 'pond'); g.add(pond);
  pond.add(at(patch(roundRect(44, 46, 12), F.lot()), -46, .02, -64));
  pond.add(at(patch(roundRect(38, 40, 10), F.water(), 0, true), -46, .04, -64));
  const yard = named(new THREE.Group(), 'yard'); g.add(yard);
  const tone = [F.blue(), F.blue(), F.white(), F.blue(), F.pale(), F.blue(), F.blue(), F.white()];
  const tall = [3, 4, 4, 3, 2, 4, 4, 3, 3, 2, 4, 3];
  let n = 0;
  for (let r = 0; r < 6; r++) for (let c = 0; c < 2; c++) {
    for (let k = 0; k < tall[r * 2 + c]; k++) {
      const t = tone[(n++ * 5 + r + c) % tone.length], blue = t === F.blue();
      yard.add(at(container({ paint: blue ? undefined : t, rib: blue ? P.inkRib : P.inkSoft }), -15.3 + c * 12.6, k * 2.59, -42.6 - r * 3.1));
    }
  }
  anchors.yard = [-9, 8, -50.4];
  const w2 = named(shed(32, 24, 8.5, 3.2), 'warehouse2');
  w2.add(at(box(6, 6.2, .3, F.navy()), 2, 0, 12.05));
  g.add(at(w2, 25, 0, -63)); anchors.warehouse2 = [25, 10, -63];
  rigs.add(at(rig({ load: 'container' }), 27, 0, -50.3, -Math.PI / 2));
  g.add(at(forklift({ load: {} }), 35, 0, -45, -2.4));

  // ---- down left: barrel-roofed blocks and a flat block with rooftop fans ----
  const barrels = named(new THREE.Group(), 'barrels'); g.add(barrels);
  for (const [bx, bz] of [[-18, 67], [-18, 80]]) { const b = barrel(20, 10, 4.2); b.add(panes(20, 10, '+z', 7, 1.2, 1.1, 1.3)); b.add(panes(20, 10, '+x', 3, 1.2, 1.1, 1.3)); barrels.add(at(b, bx, 0, bz)); }
  const flats = named(new THREE.Group(), 'flats'); g.add(flats);
  const fb = block(28, 18, 6.4); fb.add(panes(28, 18, '+z', 10, .8, .9, 4.4)); fb.add(panes(28, 18, '+x', 6, .8, .9, 4.4));
  const fans = group(box(5, 1.2, 3, F.white()), at(cyl(.95, .18, F.white(), 24), -1.2, 1.2, 0), at(cyl(.95, .18, F.white(), 24), 1.2, 1.2, 0));
  fb.add(at(fans, -4, 6.4, -2)); fb.add(at(box(5, 1.0, 3.6, F.white()), 6, 6.4, 3));
  flats.add(at(fb, 20, 0, 73));

  // ---- down right: a long ribbed shed with a band of windows ----
  const ls = named(shed(46, 22, 6.5, 2.6, { rib: .7 }), 'longshed');
  ls.add(panes(46, 22, '+z', 9, 3.2, 3.2, 1.2));
  g.add(at(ls, 90, 0, 8, Math.PI / 2));

  // ---- traffic, keeping right ----
  const traffic = named(new THREE.Group(), 'traffic'); g.add(traffic);
  traffic.add(at(van(), 64.4, 0, -12, -Math.PI / 2));
  traffic.add(at(car(), -6, 0, 55.6));
  traffic.add(at(car({ paint: F.blue() }), -24, 0, 50.4, Math.PI));
  traffic.add(at(rig({ load: 'container' }), -24, 0, -28.4));
  traffic.add(at(rig({ paint: F.blue(), rib: P.inkRib }), 69.6, 0, 40, Math.PI / 2));

  anchors.roof = [CX, H + 1, CZ];
  anchors.inbound = [doorX(3), 5.5, front + .5];
  anchors.outbound = [CX + W / 2, 5, CZ - 7.5];
  anchors.gate = [36, 3.2, 44.5];
  root.userData.anchors = anchors;
  return root;
}

// the follow: the roof lifts off like a lid, well clear of the walls, tipped toward the camera (its back edge higher) so
// its top shows and the floor shows under it, and the near walls drop (roof); the amber pallets cross the floor from door
// 12 to door 31 (cross), shown while the roof is up
function update(root, p, ch, x) {
  const P_ = root.userData.parts;
  if (!P_) return;
  const r = Math.max(0, Math.min(1, ch.roof ?? 0)), e = r * r * (3 - 2 * r), c = Math.max(0, Math.min(1, ch.cross ?? 0));
  P_.hinge.rotation.x = e * .3; P_.hinge.position.y = H + e * 21;
  P_.near.scale.y = 1 - e * .62;
  // from inside door 12 (x -2.5, z 13) to the middle lane, along it, to inside door 31 (x 22, z -7.5)
  const way = [[-2.5, 10.5], [-2.5, 0], [19.5, 0], [19.5, -7.5]], d = [0];
  for (let i = 1; i < way.length; i++) d.push(d[i - 1] + Math.hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1]));
  const L = c * d[d.length - 1];
  let i = 1; while (i < d.length - 1 && d[i] < L) i++;
  const k = (L - d[i - 1]) / Math.max(1e-6, d[i] - d[i - 1]), a = way[i - 1], b = way[i];
  P_.amber.position.set(a[0] + (b[0] - a[0]) * k, 1.2, a[1] + (b[1] - a[1]) * k);
  P_.amber.rotation.y = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
  P_.amber.userData.hide = !(c > 0 && r > .05);
  P_.amber.visible = c > 0 && r > .05;
  // the forklift on the floor: along the far lane and back five times a round (clock)
  const u = ((ch.clock ?? 0) * 5) % 1, back = u >= .5, f = back ? 2 - u * 2 : u * 2, s = f * f * (3 - 2 * f);
  P_.shuttle.position.set(-15 + 29 * s, 1.2, -4); P_.shuttle.rotation.y = back ? Math.PI : 0;
}
