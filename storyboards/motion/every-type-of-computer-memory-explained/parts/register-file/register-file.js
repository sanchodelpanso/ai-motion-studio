// Inside a processor core, enlarged to 420 × 200 mm: a cobalt roof (the core as the cpu shows it) over a charcoal floor.
// Under the roof, the register file: sixteen trays side by side (RAX … R15), each a row of 64 bit cells, bit 0 at the
// right (coral a one, dark a zero); each register's name printed at its left end, a gold stub at its right end. Beside
// them an adder (a charcoal block marked +). For the add (params.op [a, b, into]) gold wires run from trays a and b into
// the adder and from it back into tray `into`, value plates stand at the three trays' right ends.
// Channels: lid lifts the roof away; names lights the names one by one; pick lights the three trays; flow carries the
// operands (coral beads) along their wires into the adder; land carries the sum back and writes it into its tray; drop
// writes the byte into tray a (its value becomes regs[a]; before the drop tray a holds 0).
const FX = 420, FZ = 200, ROWS = 16, BITS = 64, PITCH = 4, CELL_X = -160, ROW0 = -76, ROWP = 10, END = CELL_X + BITS * PITCH;
const NAMES = ['RAX', 'RBX', 'RCX', 'RDX', 'RSI', 'RDI', 'RBP', 'RSP', 'R8', 'R9', 'R10', 'R11', 'R12', 'R13', 'R14', 'R15'];
const AX = 150, AW = 46;   // the adder's left face and width

const rowZ = (r) => ROW0 + r * ROWP;
const bitsOf = (v) => { const b = []; let n = BigInt(Math.round(Math.abs(v))); for (let i = 0; i < BITS; i++) { b.push(Number(n & 1n)); n >>= 1n; } return b; };

/** A rounded rod through points [[x, z], …] at height y (a wire), as one merged mesh. */
function rod(pts, y, w, material) {
  const parts = [], unit = new THREE.BoxGeometry(1, 1, 1);
  for (let i = 1; i < pts.length; i++) {
    const [x0, z0] = pts[i - 1], [x1, z1] = pts[i], len = Math.hypot(x1 - x0, z1 - z0) + w;
    parts.push([unit, M4((x0 + x1) / 2, y, (z0 + z1) / 2, Math.atan2(-(z1 - z0), x1 - x0), len, w * .6, w)]);
  }
  const m = new THREE.Mesh(merged(parts), material); m.castShadow = true; m.receiveShadow = true; return m;
}
/** Where a bead is along a path at u (0 → 1), by length. */
function along(pts, u) {
  const seg = []; let tot = 0;
  for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(l); tot += l; }
  let d = Math.max(0, Math.min(1, u)) * tot;
  for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const f = seg[i] ? Math.min(1, d / seg[i]) : 0; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f]; } d -= seg[i]; }
  return pts.at(-1);
}

function build(p) {
  const o = new THREE.Group(), core = named(new THREE.Group(), 'register-file'); o.add(core);
  const regs = Array.from({ length: ROWS }, (_, i) => Number((p.regs || [])[i] ?? 0));
  const [ra, rb, rc] = Array.isArray(p.op) && p.op.length >= 3 ? p.op.map(Number) : [0, 1, 2];
  core.add(named(at(rbox(FX + 10, 4, FZ + 10, mat('#24272c', { rough: .5, env: .6 }), { r: 1.4 }), 0, 0, 0), 'floor'));
  core.add(named(at(print(FX, FZ, (x, w, d) => { x.strokeStyle = 'rgba(255,255,255,.035)'; x.lineWidth = .3; for (let u = 0; u < w; u += 6) { x.beginPath(); x.moveTo(u, 0); x.lineTo(u, d); x.stroke(); } }, { ppu: 4, y: 4.02 }), 0, undefined, 0), 'floor-grid'));
  // the trays and their cells
  const trayM = mat('#363b44', { rough: .5, env: .6 }), zero = mat('#4a515c', { rough: .55, env: .5 });
  const one = new THREE.MeshStandardMaterial({ color: P.coral, emissive: P.coral, emissiveIntensity: 1.1, roughness: .35 });
  const trays = [];
  for (let r = 0; r < ROWS; r++) core.add(at(rbox(BITS * PITCH + 4, 1.6, ROWP - 2, trayM, { r: .5 }), CELL_X + BITS * PITCH / 2, 4, rowZ(r)));
  const cellGeo = new ADD.RoundedBoxGeometry(PITCH - .8, 2.4, ROWP - 4, 2, .5); cellGeo.translate(0, 1.2, 0);
  // the ones of every tray the add leaves alone, and the target's old value, dimmed while the add is picked out
  const dimOne = new THREE.MeshStandardMaterial({ color: '#584b4d', emissive: P.coral, emissiveIntensity: .03, roughness: .55 });
  const ones = new THREE.InstancedMesh(cellGeo, one, ROWS * BITS), zeros = new THREE.InstancedMesh(cellGeo, zero, ROWS * BITS), dims = new THREE.InstancedMesh(cellGeo, dimOne, ROWS * BITS);
  for (const m of [ones, zeros, dims]) { m.castShadow = m.receiveShadow = true; core.add(m); }
  // one cell of its own (params.cell [row, bit]): lifted off by channel open to show what is inside it, a one by channel one
  const cl = Array.isArray(p.cell) && p.cell.length >= 2 ? [Number(p.cell[0]), Number(p.cell[1])] : null;
  const cellM = cl ? named(new THREE.Mesh(cellGeo, zero), 'own-cell') : null;
  if (cellM) { cellM.castShadow = cellM.receiveShadow = true; core.add(cellM); }
  // the names at the left ends (lit one by one), the stubs at the right ends
  const names = NAMES.map((nm, r) => {
    const m = print(36, ROWP, (x, w, d) => { x.fillStyle = '#efe9db'; drawText(x, nm, w - 2, d / 2, 6, 'bold', { align: 'right', mid: true, track: .4 }); }, { ppu: 16, y: 5.2, rough: .5 });   // a mm over the floor's grid (at 0.02 the grid won)
    m.position.x = CELL_X - 22; m.position.z = rowZ(r); m.material.depthWrite = false; core.add(m); return m;
  });
  const gold = metal(P.gold, .26), goldDim = mat('#8a7440', { rough: .5, metal: .4 });
  const stubs = [];
  for (let r = 0; r < ROWS; r++) if (![ra, rb, rc].includes(r)) stubs.push([END + 6, 5.6, rowZ(r), 10, 1, 1.6]);
  core.add(named(boxes(stubs, goldDim), 'stubs'));
  // the adder, level with the three trays, and the wires of the add
  const az = (rowZ(ra) + rowZ(rc)) / 2, AD = 52;
  const adder = named(new THREE.Group(), 'adder'); adder.position.set(AX + AW / 2, 4, az); core.add(adder);
  const adderM = new THREE.MeshStandardMaterial({ color: '#30343a', roughness: .45, emissive: P.coral, emissiveIntensity: 0, envMapIntensity: .7 });
  adder.add(rbox(AW, 14, AD, adderM, { r: 2 }));
  adder.add(at(print(AW - 8, AD - 8, (x, w, d) => {
    x.fillStyle = P.card; x.beginPath(); x.roundRect(2, 2, w - 4, d - 4, 3); x.fill();
    x.fillStyle = P.ink; x.fillRect(w / 2 - 2, d / 2 - 12, 4, 24); x.fillRect(w / 2 - 12, d / 2 - 2, 24, 4);
    drawText(x, 'ADD', w / 2, d - 7, 4.6, 'bold', { align: 'center', mid: true, track: .6 });
  }, { ppu: 14, y: 14.04 }), 0, undefined, 0));
  const inA = az - 12, inB = az, outC = az + 14, y = 6.2;
  const paths = {
    a: [[END + 2, rowZ(ra)], [130, rowZ(ra)], [130, inA], [AX, inA]],
    b: [[END + 2, rowZ(rb)], [138, rowZ(rb)], [138, inB], [AX, inB]],
    c: [[AX, outC], [144, outC], [144, rowZ(rc)], [END + 2, rowZ(rc)]],
  };
  for (const k of ['a', 'b', 'c']) core.add(named(rod(paths[k], y, 2, gold), `wire-${k}`));
  // the beads that carry the numbers
  const bead = (nm) => { const m = new THREE.Mesh(new THREE.SphereGeometry(3.4, 20, 14), one); m.name = nm; m.castShadow = true; core.add(m); return m; };
  const beads = { a: bead('bead-a'), b: bead('bead-b'), c: bead('bead-c') };
  // value plates standing at the three trays' right ends, and the coral frames that pick them out
  const plate = (r) => {
    const g = new THREE.Group(); g.position.set(END + 22, 4, rowZ(r)); core.add(g);
    g.add(at(rbox(19, 10, 1.2, mat(P.card, { rough: .55 }), { r: .8 }), 0, 0, 0));
    const face = printFront(19, 10, () => {}, { ppu: 30, rough: .5 }); face.position.z = .62; g.add(face);
    return { g, face, shown: null };
  };
  const plates = { a: plate(ra), b: plate(rb), c: plate(rc) };
  // gold rails, not coral: coral is a one bit, and a coral rail along a tray read as a row of lit cells
  const frameM = new THREE.MeshStandardMaterial({ color: P.gold, emissive: P.gold, emissiveIntensity: 1, transparent: true, opacity: 0, depthWrite: false });
  const frameBars = [];
  for (const r of [ra, rb, rc]) { const z = rowZ(r), x0 = CELL_X - 2, x1 = END + 2; frameBars.push([(x0 + x1) / 2, 4, z - ROWP / 2 + .4, x1 - x0, 1.6, .7], [(x0 + x1) / 2, 4, z + ROWP / 2 - .4, x1 - x0, 1.6, .7]); }
  const frame = named(boxes(frameBars, frameM), 'pick'); core.add(frame);
  // the roof: the core's cobalt, lifted away by channel lid
  const roof = named(new THREE.Group(), 'roof'); core.add(roof);
  // a lid 22 high, so nothing under it (the adder, the wires) shows through before it lifts
  roof.add(rbox(FX + 10, 22, FZ + 10, mat('#3a60d0', { rough: .32, env: .9 }), { r: 2.4 }));
  roof.add(at(print(FX, FZ, (x, w, d) => { x.strokeStyle = 'rgba(255,255,255,.07)'; x.lineWidth = .5; for (let u = 10; u < w; u += 20) { x.beginPath(); x.moveTo(u, 0); x.lineTo(u, d); x.stroke(); } for (let v = 10; v < d; v += 20) { x.beginPath(); x.moveTo(0, v); x.lineTo(w, v); x.stroke(); } }, { ppu: 3, y: 22.03, rough: .35 }), 0, undefined, 0));
  o.userData.k = { cl, cellM, one, zero, dimOne, dims, regs, op: [ra, rb, rc], ones, zeros, names, beads, paths, plates, frameM, frame, adderM, roof, drawn: '', y };
  return o;
}

function update(o, p, ch) {
  const k = o.userData.k, [ra, rb, rc] = k.op;
  const lid = Math.max(0, Math.min(1, ch.lid || 0)), nm = ch.names ?? 16, pick = Math.max(0, Math.min(1, ch.pick || 0));
  const flow = Math.max(0, Math.min(1, ch.flow || 0)), land = Math.max(0, Math.min(1, ch.land || 0)), drop = Math.max(0, Math.min(1, ch.drop ?? 1));
  // the roof up and back, tipping a little, gone once clear
  const e = eio(lid); k.roof.position.set(0, 4 + e * 300, -e * 160); k.roof.rotation.x = -e * .35; k.roof.visible = lid < .995;
  k.names.forEach((m, i) => { m.material.opacity = .28 + .72 * Math.max(0, Math.min(1, nm - i)); });
  // shown or not (at opacity 0 the strips still showed): their glow rises with pick
  k.frame.visible = pick > .02; k.frameM.opacity = 1; k.frameM.transparent = false; k.frameM.emissiveIntensity = .1 + .35 * pick;
  // what each tray holds now: tray a gets its value when the byte lands, tray c the sum once it is written
  const vals = k.regs.slice();
  if (drop < .9) vals[ra] = 0;
  const wrote = land > .92;
  if (wrote) vals[rc] = vals[ra] + vals[rb];
  // channel spread slides the own cell's neighbours in its row apart, making room round it
  const spread = k.cl ? Math.round(eio(Math.max(0, Math.min(1, ch.spread || 0))) * 1000) / 1000 : 0;
  // a cell forced to a one is part of the value: its tray (and its tag) now reads with that bit set
  if (k.cl && (ch.one || 0) >= .5 && !bitsOf(vals[k.cl[0]])[k.cl[1]]) vals[k.cl[0]] += 2 ** k.cl[1];
  const forced = (ch.one || 0) >= .5, picked = pick > .5, key = vals.join(',') + (forced ? '!' : '') + '|' + spread + (picked ? 'p' : '') + (wrote ? 'w' : '');
  if (key !== k.drawn) {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1);
    let n1 = 0, n0 = 0, nd = 0;
    // while the add is picked out, only its two operands (and the sum once written) stay lit; the rest, and the target's old value, dim
    const dimRow = (r) => picked && (r === rc ? !wrote : r !== ra && r !== rb);
    vals.forEach((v, r) => bitsOf(v).forEach((b, i) => {
      if (k.cl && r === k.cl[0] && i === k.cl[1]) { k.cellM.material = forced ? k.one : b ? (dimRow(r) ? k.dimOne : k.one) : k.zero; return; }
      const off = k.cl && r === k.cl[0] ? -Math.sign(i - k.cl[1]) * spread * PITCH * 1.6 : 0;
      const pos = new THREE.Vector3(END - (i + .5) * PITCH + off, 5.6, rowZ(r));
      m.compose(pos, q, s);
      if (!b) k.zeros.setMatrixAt(n0++, m); else if (dimRow(r)) k.dims.setMatrixAt(nd++, m); else k.ones.setMatrixAt(n1++, m);
    }));
    k.ones.count = n1; k.zeros.count = n0; k.dims.count = nd; k.ones.instanceMatrix.needsUpdate = k.zeros.instanceMatrix.needsUpdate = k.dims.instanceMatrix.needsUpdate = true;
    for (const [id, r] of [['a', ra], ['b', rb], ['c', rc]]) {
      // the target reads "?" until the sum is written into it: its old value is never read as the answer
      const pl = k.plates[id], v = id === 'c' && !wrote ? '?' : String(vals[r]);
      if (pl.shown !== v) { pl.face.userData.redraw((x, w, h) => { x.fillStyle = P.ink; drawText(x, v, w / 2, h / 2, 7.6, 'bold', { align: 'center', mid: true }); }); pl.shown = v; }
    }
    k.drawn = key;
  }
  for (const id of ['a', 'b', 'c']) k.plates[id].g.visible = pick > .02;
  // its own cell: up and back off the tray, tipping a little, gone once clear
  if (k.cellM) {
    const op = Math.max(0, Math.min(1, ch.open || 0)), e = eio(op);
    k.cellM.position.set(END - (k.cl[1] + .5) * PITCH, 5.6 + e * 14, rowZ(k.cl[0]) - e * 6); k.cellM.rotation.x = -e * .35; k.cellM.visible = op < .995;
  }
  // the beads: a and b along their wires while flow runs, c back while land runs
  const place = (b, path, u, on) => { b.visible = on; if (!on) return; const [x, z] = along(path, u); b.position.set(x, k.y + 2.4, z); };
  place(k.beads.a, k.paths.a, eio(flow), flow > 0 && flow < 1);
  place(k.beads.b, k.paths.b, eio(flow), flow > 0 && flow < 1);
  place(k.beads.c, k.paths.c, eio(land), land > 0 && land < 1);
  // the adder glows while it holds the two numbers and hands the sum on
  k.adderM.emissiveIntensity = (flow >= 1 && land < .35 ? .22 : 0) + (flow > .85 && flow < 1 ? (flow - .85) * 1.4 : 0);
}
