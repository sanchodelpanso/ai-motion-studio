// One bit of static RAM, enlarged to 128 × 96 mm and drawn so it can be read: the same picture as the register bit (latch)
// later in the video. Two inverting gates, each a low steel wedge pointing the way its signal goes with a ring at its tip,
// wired in a loop: each one's output runs round into the other's input, so they hold each other. The wire holding a one
// glows coral, the other is dark. Each gate is built from two transistors (small black packages with gold legs, standing
// on the wedge). At each side an access transistor sits between the loop and a bit line (the gold rails down the sides);
// the word line along the top feeds both their gates. Six transistors in all. channel count numbers them one by one (a
// white badge standing over each); array shows the cells round it, the same cell again and again (15 × 15), spreading out
// from the middle.
const CW = 128, CD = 96, N = 15;
const GL = 40, GW = 26, GH = 5, ZU = -15, ZL = 19;      // the gates: length, width, height; the upper and lower rows
const Y0 = 3;                                          // the silicon's top
// the six transistors: [x, z, on a gate?] — access, upper gate ×2, lower gate ×2, access
const SITES = [[-49, 2, 0], [-13, ZU, 1], [-1, ZU, 1], [1, ZL, 1], [13, ZL, 1], [49, 2, 0]];
const Q_PATH = [[GL / 2 + 6, ZU], [40, ZU], [40, ZL], [GL / 2, ZL]];          // upper gate's output → lower gate's input
const QB_PATH = [[-GL / 2 - 6, ZL], [-40, ZL], [-40, ZU], [-GL / 2, ZU]];     // lower gate's output → upper gate's input
const RAILS = [[[-58, -40], [58, -40]], [[-58, -44], [-58, 44]], [[58, -44], [58, 44]], [[-49, -40], [-49, -3]], [[49, -40], [49, -3]]];   // word line, bit lines, gate straps

const UNIT = new THREE.BoxGeometry(1, 1, 1);
/** A wire along a path of [x, z] points as [geometry, matrix] pairs: w wide, lying on the silicon. */
function wireParts(pts, w, y) {
  const out = [];
  for (let i = 1; i < pts.length; i++) {
    const [x0, z0] = pts[i - 1], [x1, z1] = pts[i], len = Math.hypot(x1 - x0, z1 - z0) + w;
    out.push([UNIT, M4((x0 + x1) / 2, y, (z0 + z1) / 2, Math.atan2(-(z1 - z0), x1 - x0), len, w * .5, w)]);
  }
  return out;
}
/** A gate's wedge, pointing +x (base at -GL/2, tip at +GL/2), standing on the silicon. */
function wedgeGeo() {
  const S = new THREE.Shape();
  S.moveTo(-GL / 2, -GW / 2); S.lineTo(GL / 2, 0); S.lineTo(-GL / 2, GW / 2); S.lineTo(-GL / 2, -GW / 2);
  const g = new THREE.ExtrudeGeometry(S, { depth: GH - 1.6, bevelEnabled: true, bevelThickness: .8, bevelSize: .8, bevelSegments: 2 });
  g.rotateX(-Math.PI / 2); g.translate(0, Y0 + .8, 0);
  return g;
}
/** The cell's solids by material, as [geometry, matrix] lists: for the real cell's wires and for the sheet round it. */
function layout() {
  const wg = wedgeGeo(), rot = new THREE.Matrix4().makeRotationY(Math.PI);
  const gold = RAILS.flatMap(p => wireParts(p, 3, Y0 + .4));
  const gates = [[wg, new THREE.Matrix4().makeTranslation(0, 0, ZU)], [wg, new THREE.Matrix4().makeTranslation(0, 0, ZL).multiply(rot)]];
  const bodies = SITES.map(([x, z, on]) => [UNIT, M4(x, Y0 + (on ? GH : 0) + 3, z, 0, 9, 6, 7)]);
  return { gold, gates, bodies, q: wireParts(Q_PATH, 3.4, Y0 + .8), qb: wireParts(QB_PATH, 3.4, Y0 + .8) };
}

/** One transistor: a black package with a pale dot on its lid, two gold legs out to the sides and its gate leg behind. */
function transistor(body, gold, on) {
  const t = new THREE.Group();
  t.add(named(at(rbox(9, 6, 7, body, { r: 1 }), 0, 0, 0), 'package'));
  t.add(at(cyl(.9, .3, mat('#cfc6b2', { rough: .5 }), { seg: 14 }), -2.4, 6, -1.6));
  const legs = on ? [[-5.6, 0, 3.4, 1.6], [5.6, 0, 3.4, 1.6], [0, -4.6, 1.6, 3.4]] : [[-7, 0, 6, 1.6], [7, 0, 6, 1.6], [0, -5.2, 1.6, 4.4]];
  for (const [x, z, w, d] of legs) t.add(named(at(rbox(w, 1.2, d, gold, { r: .4 }), x, on ? 1.2 : .6, z), 'leg'));
  return t;
}

function build(p) {
  const o = new THREE.Group(), cell = named(new THREE.Group(), 'sram-cell'); o.add(cell);
  const L = layout();
  const silicon = mat('#2b3038', { rough: .45, env: .7 }), steel = mat('#7d838b', { rough: .32, metal: .45, env: 1 }), body = mat('#17191d', { rough: .5 }), gold = metal(P.gold, .26);
  const coral = new THREE.MeshStandardMaterial({ color: P.coral, emissive: P.coral, emissiveIntensity: 1.2, roughness: .35 });
  const dark = mat('#4a4f57', { rough: .4, metal: .3 });
  cell.add(named(at(rbox(CW, Y0, CD, silicon, { r: .8 }), 0, 0, 0), 'silicon'));
  cell.add(named(at(print(CW - 4, CD - 4, (x, w, d) => { x.strokeStyle = 'rgba(255,255,255,.05)'; x.lineWidth = .3; for (let u = 0; u < w; u += 4) { x.beginPath(); x.moveTo(u, 0); x.lineTo(u, d); x.stroke(); } }, { ppu: 6, y: Y0 + .02 }), 0, undefined, 0), 'silicon-grid'));
  const mesh = (list, m, name) => { const x = new THREE.Mesh(merged(list), m); x.castShadow = x.receiveShadow = true; return named(x, name); };
  // the word line, the two bit lines and the straps down to the access gates
  cell.add(mesh(L.gold, gold, 'lines'));
  // the two gates in a loop, each with the ring of an inverter at its tip
  cell.add(mesh(L.gates, steel, 'gates'));
  for (const [x, z] of [[GL / 2 + 3, ZU], [-GL / 2 - 3, ZL]]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(3, 1.1, 10, 28), steel); ring.rotation.x = Math.PI / 2; ring.position.set(x, Y0 + 1.6, z); ring.castShadow = true;
    cell.add(named(ring, 'gate-ring'));
  }
  // the loop: Q (upper gate's output into the lower one) holds a one and glows; Q-bar the other way, dark
  cell.add(mesh(L.q, coral, 'node-q'), mesh(L.qb, dark, 'node-qbar'));
  // the six transistors, each with a numbered badge standing over it (shown by channel count)
  const lit = [];
  SITES.forEach(([x, z, on], i) => {
    const t = named(transistor(body, gold, on), `transistor-${i + 1}`); t.position.set(x, Y0 + (on ? GH : 0), z); cell.add(t);
    const badge = named(new THREE.Group(), `transistor-${i + 1}-number`); badge.position.set(x, Y0 + (on ? GH : 0) + 13 + (z > 10 ? 0 : 4), z); cell.add(badge);
    badge.add(rbox(10, 11, 1.2, mat(P.card, { rough: .55 }), { r: 1 }));
    const face = printFront(10, 11, (c, W, H) => { c.fillStyle = P.ink; drawText(c, String(i + 1), W / 2, H / 2, 8, 'bold', { align: 'center', mid: true }); }, { ppu: 24, rough: .5 });
    face.position.z = .62; badge.add(face);
    lit.push(badge);
  });
  // the sheet round it: the same cell, instanced (the middle cell is the real one)
  const sheet = named(new THREE.Group(), 'sram-sheet'); o.add(sheet);
  const unitBase = [[UNIT, M4(0, Y0 / 2, 0, 0, CW, Y0, CD)]];
  const parts = [[unitBase, silicon], [L.gold, gold], [L.gates, steel], [L.bodies, body], [L.q, coral], [L.qb, dark]];
  const cells = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const cx = (i - (N - 1) / 2) * CW, cz = (j - (N - 1) / 2) * CD; if (cx || cz) cells.push([cx, cz, Math.hypot(cx / CW, cz / CD)]); }
  const meshes = parts.map(([list, material]) => {
    const im = new THREE.InstancedMesh(merged(list), material, cells.length); im.castShadow = im.receiveShadow = true; im.count = 0; sheet.add(im); return im;
  });
  o.userData.k = { lit, meshes, cells, drawn: -1 };
  return o;
}

function update(o, p, ch) {
  const k = o.userData.k, count = Math.max(0, Math.min(6, ch.count ?? 6)), arr = Math.max(0, Math.min(1, ch.array || 0));
  // each badge pops up as its number is counted
  k.lit.forEach((b, i) => { const v = Math.max(0, Math.min(1, count - i)); b.visible = v > .01; b.scale.setScalar(Math.max(.001, ease(v))); });
  const key = arr.toFixed(3);
  if (key !== k.drawn) {
    // cells arrive by distance from the middle, each growing out of its own centre over a span of two rings
    const reach = arr * (N / 2 + 3), m = new THREE.Matrix4(), q = new THREE.Quaternion();
    k.meshes.forEach(im => {
      let n = 0;
      for (const [cx, cz, dd] of k.cells) {
        const s = Math.max(0, Math.min(1, (reach - dd) / 2));
        if (s <= .002) continue;
        const e = eio(s);
        im.setMatrixAt(n++, m.compose(new THREE.Vector3(cx, 0, cz), q, new THREE.Vector3(e, e, e)));
      }
      im.count = n; im.instanceMatrix.needsUpdate = true;
    });
    k.drawn = key;
  }
}
