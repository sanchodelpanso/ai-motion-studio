// The followed shipment VF-48213 (showcases/logistics/PLAN.md, phase 5), in the world's own units (the node at the
// world's origin): its three vehicles on their ways and its marker on the map. SHIP (written by
// showcases/logistics/stage.ts from follow.ts) holds each way as stretches of points [x, z], the rear's track, `rev` where
// the vehicle backs (its nose then trails the motion).
// - v1: a tractor and container chassis, Savannah's quay to Charlotte's door 12 (p1, 0 → 1); its amber container shows
//   once the crane has set it down (loaded).
// - v2: a tractor and container chassis, Charlotte's door 31 by the Richmond relay and the Susquehanna bridge to
//   Newark's door (p2); its container white, amber once it carries the shipment (cargo2).
// - v3: a delivery van with the shipment's number on its sides, Newark to the Brooklyn café (p3); amber boxes in its
//   open back once loaded (cargo3).
// The vehicles leave the picture when the map is far out; the marker (amber, the same size at any zoom) stands where the
// shipment is: on whichever vehicle carries it. Anchor: marker.
const SHIP = /*SHIP*/{"ways":[[{"pts":[[-20.4,4587.3],[-20.4,4635],[-24.4,4645],[-36.4,4653],[-52.4,4658],[-58.4,4663],[-58.4,4699],[-61.4,4707],[-61.4,4735]]},{"pts":[[-61.4,4735],[-97.6,4198],[-138.4,3761.7],[-274.9,3587.7],[-841.6,3470.1],[-1077.2,3092.8],[-1216.1,2789.7]]},{"pts":[[-1216.1,2789.7],[-1360.1,2789.7]]},{"rev":true,"pts":[[-1360.1,2789.7],[-1352.1,2789.7],[-1347.1,2785.7],[-1344.8,2778.7],[-1344.6,2768.7],[-1344.6,2761.3]]}],[{"pts":[[-1319.55,2740.2],[-1304.1,2740.2],[-1294.1,2737.7],[-1288.1,2731.7],[-1285.6,2720.7],[-1285.6,2608.7]]},{"pts":[[-1285.6,2608.7],[-1275.5,2311.5],[-1209.4,1819.5],[-850,1509.5],[-661.1,1174.1],[-563.2,722.6],[-604,286.3],[-798.15,274.8]]},{"pts":[[-798.15,274.8],[-798.15,208.8],[-793.4,196.8],[-787.4,184.8],[-781.4,174.8],[-765.4,154.8],[-735.4,142.8],[-721.4,136.8],[-718.4,130.8],[-718.4,122.3]]},{"pts":[[-718.4,122.3],[-718.4,94.8],[-721.4,84.8],[-735.4,80.8],[-775.4,80.8],[-787.4,74.8],[-795.4,62.8],[-798.15,48.8],[-798.15,-5.2]]},{"pts":[[-798.15,-5.2],[-1127.7,-333.5],[-1261.2,-744],[-1235.6,-951.4],[-1209.4,-1206.2],[-1166.27,-1446.28,0]]},{"pts":[[-1166.27,-1446.28,0],[-1128.96,-1497.66,0],[-1108.98,-1525.17,6],[-1078.14,-1567.66,6]]},{"pts":[[-1078.14,-1567.66,6],[-1035.54,-1626.33,6],[-1015.57,-1653.84,0],[-978.26,-1705.22,0]]},{"pts":[[-978.26,-1705.22,0],[-901.6,-1822.2],[-828.7,-2113.5],[-732.5,-2423.1],[-705.7,-2725.1],[-747.6,-2726.8]]},{"pts":[[-747.6,-2726.8],[-747.6,-2820.8],[-755.6,-2828.8],[-837.6,-2828.8]]},{"rev":true,"pts":[[-837.6,-2828.8],[-829.6,-2828.8],[-824.6,-2831.8],[-821.6,-2837.8],[-820.6,-2844.8],[-820.6,-2850]]}],[{"pts":[[-799.6,-2842.8],[-771.6,-2842.8],[-761.6,-2839.8],[-755.6,-2833.8],[-752.6,-2824.8],[-747.6,-2816.8],[-735.6,-2811.8],[-685.6,-2811.8]]},{"pts":[[-685.6,-2811.8],[-722.4,-3123.5]]},{"pts":[[-722.4,-3123.5],[-564.4,-3123.5],[-558.4,-3121.9],[-552.4,-3121.7]]}]]}/*/SHIP*/;

function __way(stretches) {
  const pts = [], rev = [], d = [0];
  for (const st of stretches) for (const p of st.pts) { if (pts.length) { const q = pts[pts.length - 1]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-6) continue; d.push(d[d.length - 1] + Math.hypot(p[0] - q[0], p[1] - q[1])); rev.push(!!st.rev); } pts.push(p); }
  return { pts, rev, d, len: d[d.length - 1] };
}
// where the rear is at a fraction of the way (its height too: a point may be [x, z, y], a bridge's deck), which way the
// nose points (ahead along the way when driving; against the motion when backing, the rear leading) and how it tips:
// toward where the nose is, `reach` m on (or back, backing)
function __pose(w, s, reach = 12) {
  const at = L => {
    L = Math.max(0, Math.min(w.len, L));
    let i = 1; while (i < w.d.length - 1 && w.d[i] < L) i++;
    const a = w.pts[i - 1], b = w.pts[i], k = (L - w.d[i - 1]) / Math.max(1e-6, w.d[i] - w.d[i - 1]);
    return { x: a[0] + (b[0] - a[0]) * k, z: a[1] + (b[1] - a[1]) * k, y: (a[2] ?? 0) + ((b[2] ?? 0) - (a[2] ?? 0)) * k, rev: w.rev[i - 1] };
  };
  const L = Math.max(0, Math.min(1, s)) * w.len, p = at(L), q = at(L + 4);
  // the motion ahead (at the way's end, the motion that led there); backing, the nose points against it
  let dx = q.x - p.x, dz = q.z - p.z;
  if (Math.hypot(dx, dz) < 1e-6) { const o = at(L - 4); dx = p.x - o.x; dz = p.z - o.z; }
  if (p.rev) { dx = -dx; dz = -dz; }
  const n = p.rev ? at(L - reach) : at(L + reach), run = Math.hypot(n.x - p.x, n.z - p.z);
  return { x: p.x, z: p.z, y: p.y, turn: Math.atan2(-dz, dx), pitch: run > 1e-3 ? Math.atan2(n.y - p.y, run) : 0 };
}

function __marker() {
  const g = new THREE.Group();
  g.add(at(box(.68, .42, .44, F.amber()), -.14, .06, 0));
  g.add(at(box(.26, .38, .42, F.white()), .35, .06, 0));
  return g;
}

function build(p, x) {
  const g = new THREE.Group(), anchors = {};
  if (!SHIP) return g;
  const ways = SHIP.ways.map(__way);
  // v1: its chassis carries the amber container (shown once loaded)
  const v1 = lod(rig({ load: 'container', container: F.amber(), rib: P.amberDark }), 5);
  const box1 = v1.children[0].children.find(c => c.children && c.children.length && c.position.y > 1);
  // v2: a container chassis whose box is white until it carries the shipment, then amber (as on the concept sheets the
  // shipment is an amber container all the way north)
  const v2 = lod(rig({ load: 'container', container: F.white() }), 5), white2 = v2.children[0].children.find(c => c.children && c.children.length && c.position.y > 1);
  const band = at(container({ paint: F.amber(), rib: P.amberDark }), 0, 1.28, 0); v2.children[0].add(band);
  // v3: a van (its rear at the way's point) with the shipment's number on its sides, its back doors open on amber boxes
  const v3 = lod(new THREE.Group(), 4), vn = van(), boxes = group(at(box(.9, .8, .8, F.amber()), -3.4, .5, -.3), at(box(.9, .6, .8, F.amber()), -3.4, .5, .55));
  for (const s of [-1, 1]) { const w = words('VF-48213', 3.6, .86, { col: P.ink }); w.position.set(-.8, 1.62, s * 1.03); if (s < 0) w.rotation.y = Math.PI; vn.add(w); vn.add(at(box(4.3, .2, .04, F.amber()), -.75, .7, s * 1.02)); }
  vn.position.x = 2.95; v3.add(vn, boxes);
  const marker = named(far(screen(__marker(), 40, 1), 40), 'marker');
  g.add(v1, v2, v3, marker);
  g.userData.state = { ways, v1, v2, v3, box1, band, white2, boxes, marker };
  const s0 = __pose(ways[0], 0);
  anchors.marker = [s0.x, 30, s0.z];
  g.userData.anchors = anchors;
  return g;
}

function update(g, p, ch, x) {
  const S = g.userData.state;
  if (!S) return;
  const place = (o, w, s, reach) => { const q = __pose(w, s, reach); o.position.set(q.x, q.y, q.z); o.rotation.set(0, q.turn, q.pitch, 'YZX'); return q; };
  const a = place(S.v1, S.ways[0], ch.p1 ?? 0, 12), b = place(S.v2, S.ways[1], ch.p2 ?? 0, 12), c = place(S.v3, S.ways[2], ch.p3 ?? 0, 5);
  if (S.box1) { S.box1.userData.hide = (ch.loaded ?? 0) < .5; S.box1.visible = !S.box1.userData.hide; }
  S.band.userData.hide = (ch.cargo2 ?? 0) < .5; S.band.visible = !S.band.userData.hide;
  if (S.white2) { S.white2.userData.hide = !S.band.userData.hide; S.white2.visible = !S.white2.userData.hide; }
  // the boxes the forklift set down behind the van, until it drives off with them aboard
  S.boxes.userData.hide = (ch.cargo3 ?? 0) < .5 || (ch.p3 ?? 0) > .001; S.boxes.visible = !S.boxes.userData.hide;
  // the marker on whichever vehicle carries the shipment
  const on = (ch.cargo3 ?? 0) >= .5 ? c : (ch.cargo2 ?? 0) >= .5 ? b : a;
  S.marker.position.set(on.x, 1, on.z); S.marker.rotation.y = on.turn;
  g.userData.anchors = { marker: [on.x, 30, on.z] };
}
