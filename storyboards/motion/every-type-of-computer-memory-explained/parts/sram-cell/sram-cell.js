// One bit of static RAM on silicon, enlarged to 128 × 96 mm: six transistors, each a fin of silicon (sand) with a steel
// gate bridging over it and a gold contact at each end: two access transistors at the sides, and between them two inverters of
// two (one above, one below the middle). Gold metal wires on top: the word line across the top feeding the access gates,
// the two bit lines down the sides, power and ground, and the two cross-coupling wires; the node holding the bit glows
// coral. channel count numbers the transistors one by one (a white badge standing over each); array shows the
// cells round it, the same cell again and again (15 × 15), spreading out from the middle.
const CW = 128, CD = 96, N = 15;
const SITES = [[-48, 0], [-18, -22], [-18, 22], [18, -22], [18, 22], [48, 0]];   // access, P1, N1, P2, N2, access

/** The cell's solids for the sheet round it (the big shapes only): [x, y, z, w, h, d] boxes by material. */
function layout() {
  const fins = [], gates = [], wires = [];
  SITES.forEach(([x, z]) => { fins.push([x, 3, z, 3.2, 7, 30]); gates.push([x, 10, z, 16, 2.4, 5]); });
  wires.push([0, 14, -40, 116, 1.4, 3.2], [-60, 14, 0, 3.2, 1.4, 88], [60, 14, 0, 3.2, 1.4, 88], [0, 14, 42, 100, 1.4, 2.6]);
  return { base: [0, 0, 0, CW, 3, CD], fins, gates, wires };
}

/** One transistor (a FinFET): a fin of silicon, a steel gate bridging over it, a gold contact at each end. */
function transistor(fin, steel, gold) {
  const t = new THREE.Group();
  t.add(named(rbox(3.2, 7, 30, fin, { r: .8 }), 'fin'));
  t.add(named(at(rbox(16, 2.4, 5, steel, { r: .6 }), 0, 9.6, 0), 'gate'));
  for (const sx of [-1, 1]) t.add(at(rbox(2.4, 9.8, 5, steel, { r: .5 }), sx * 6.6, 0, 0));
  for (const sz of [-1, 1]) t.add(named(at(cyl(2.3, 11, gold, { seg: 20 }), 0, 0, sz * 11), 'contact'));
  return t;
}

function build(p) {
  const o = new THREE.Group(), cell = named(new THREE.Group(), 'sram-cell'); o.add(cell);
  const L = layout();
  const silicon = mat('#2b3038', { rough: .45, env: .7 }), fin = mat('#cfc6b2', { rough: .45 }), steel = mat('#7d838b', { rough: .3, metal: .5, env: 1 }), gold = metal(P.gold, .26);
  cell.add(named(at(rbox(CW, 3, CD, silicon, { r: .8 }), 0, 0, 0), 'silicon'));
  cell.add(named(at(print(CW - 4, CD - 4, (x, w, d) => { x.strokeStyle = 'rgba(255,255,255,.05)'; x.lineWidth = .3; for (let u = 0; u < w; u += 4) { x.beginPath(); x.moveTo(u, 0); x.lineTo(u, d); x.stroke(); } }, { ppu: 6, y: 3.02 }), 0, undefined, 0), 'silicon-grid'));
  // the six transistors, each with a numbered badge standing over it (shown by channel count)
  const lit = [];
  SITES.forEach(([x, z], i) => {
    const t = named(transistor(fin, steel, gold), `transistor-${i + 1}`); t.position.set(x, 3, z); cell.add(t);
    const badge = named(new THREE.Group(), `transistor-${i + 1}-number`); badge.position.set(x, 22, z); cell.add(badge);   // above its own transistor, clear of the wires
    badge.add(rbox(13, 13, 1.2, mat(P.card, { rough: .55 }), { r: 1 }));
    const face = printFront(13, 13, (c, W, H) => { c.fillStyle = P.ink; drawText(c, String(i + 1), W / 2, H / 2, 9, 'bold', { align: 'center', mid: true }); }, { ppu: 24, rough: .5 });
    face.position.z = .62; badge.add(face);
    lit.push(badge);
  });
  // metal on top: the word line across, the bit lines down the sides, ground along the bottom, each contact strapped up
  const metalBars = [...L.wires];
  SITES.forEach(([x, z]) => metalBars.push([x, 14, z - 11, 3, 1.4, 3], [x, 14, z + 11, 3, 1.4, 3]));
  cell.add(named(boxes(metalBars, gold), 'metal'));
  // the cross-coupling: Q (from the left inverter's middle to the right inverter's gates) glows coral, it holds a one;
  // Q-bar the other way, dark; they cross one above the other
  const coral = new THREE.MeshStandardMaterial({ color: P.coral, emissive: P.coral, emissiveIntensity: 1.2, roughness: .35 });
  const dark = mat('#4a4f57', { rough: .4, metal: .3 });
  const q = named(new THREE.Group(), 'node-q'), qb = named(new THREE.Group(), 'node-qbar'); cell.add(q, qb);
  q.add(at(rbox(3.4, 1.6, 34, coral, { r: .6 }), -18, 16, 0), at(rbox(39, 1.6, 3.4, coral, { r: .6 }), 0, 16, -5), at(rbox(3.4, 1.6, 34, coral, { r: .6 }), 18, 16, 0));
  qb.add(at(rbox(39, 1.6, 3.4, dark, { r: .6 }), 0, 18, 5));
  for (const sx of [-1, 1]) qb.add(at(rbox(3.4, 3.6, 3.4, dark, { r: .6 }), sx * 18, 14.4, 5));
  // the sheet round it: the same shapes, instanced (the middle cell is the real one)
  const sheet = named(new THREE.Group(), 'sram-sheet'); o.add(sheet);
  const unit = new THREE.BoxGeometry(1, 1, 1); unit.translate(0, .5, 0);
  const parts = [[[L.base], silicon], [L.fins, fin], [L.gates, steel], [L.wires, gold], [[[-18, 16, 0, 3.4, 1.6, 34], [0, 16, -5, 39, 1.6, 3.4], [18, 16, 0, 3.4, 1.6, 34]], coral]];
  const cells = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const cx = (i - (N - 1) / 2) * CW, cz = (j - (N - 1) / 2) * CD; if (cx || cz) cells.push([cx, cz, Math.hypot(cx / CW, cz / CD)]); }
  const meshes = parts.map(([items, material]) => {
    const g = merged(items.map(([x, y, z, w, h, d]) => [unit, M4(x, y, z, 0, w, h, d)]));
    const im = new THREE.InstancedMesh(g, material, cells.length); im.castShadow = im.receiveShadow = true; im.count = 0; sheet.add(im); return im;
  });
  o.userData.k = { lit, meshes, cells, drawn: -1 };
  return o;
}

function update(o, p, ch) {
  const k = o.userData.k, count = Math.max(0, Math.min(6, ch.count ?? 6)), arr = Math.max(0, Math.min(1, ch.array || 0));
  // each badge pops up out of the silicon as its number is counted
  k.lit.forEach((b, i) => { const v = Math.max(0, Math.min(1, count - i)); b.visible = v > .01; b.scale.setScalar(Math.max(.001, ease(v))); });
  const key = arr.toFixed(3);
  if (key !== k.drawn) {
    // cells arrive by distance from the middle, each growing up out of the silicon over a short span
    const reach = arr * (N / 2 + 1.5), m = new THREE.Matrix4(), q = new THREE.Quaternion();
    k.meshes.forEach(im => {
      let n = 0;
      for (const [cx, cz, dd] of k.cells) {
        const s = Math.max(0, Math.min(1, reach - dd));
        if (s <= 0) continue;
        im.setMatrixAt(n++, m.compose(new THREE.Vector3(cx, 0, cz), q, new THREE.Vector3(1, s, 1)));
      }
      im.count = n; im.instanceMatrix.needsUpdate = true;
    });
    k.drawn = key;
  }
}
