// The silicon: the phone processor's die, the middle layer of the decomposed SoC, built so the camera can zoom in on it
// to the microscopic level (creator, 2026-11-12). A 220 × 160 slab of deep slate silicon (a take scales it to the die's
// real size and stands it where the die is): a gold pad ring round its edge, dense rows of standard cells, SRAM arrays
// in the cache band, the GPU as a block of tiny identical cores, and on Core 1 and Core 2 the microscopic detail
// (standard cells, two layers of metal, vias) under a readable datapath: eight input switches (DIP switches: a knob up
// and lit is on, down is off), registers A and B, ADD and SUBTRACT, RESULT, joined by aluminium wires; the lit path runs
// section by section in the accent colour, ending in arrowheads. The datapath's tops are drawn as the Switch page's
// flat drawings are (white bodies, a thin navy line, condensed labels): seen square-on, the camera turned to it, the core
// IS the flat drawing; nothing fades in. flat 0 → 1 only lowers the blocks and quiets the micro detail.
// Channels: pat, cells, path (0 → 3), op, a, b, res, and the same for Core 2 (…2); tint1 / tint2; focus; names; labels
// / labels2; dash / dash2; gpu, faint, pair, stamp, ok, gpuName, aim, busy; proj (projection lines from `from`); flat.
// Units: the die as drawn (220 across), its middle at the origin, its top face up (+y), RESULT toward -z.
const DW = 220, DD = 160, DT = 4;
// Core 1, the readable one, sits in the die's middle (so a square-on close-up of it has silicon all round), Core 2 left
const C1 = { x: -4, z: 37 }, C2 = { x: -74, z: 37 }, CW = 64, CDp = 70;
const GPU = { x0: -106, x1: 36, z0: -76, z1: -12 };
const ROUTES = {
  inA: [[-13.2, 21.8], [-13.2, 12.5]], inB: [[13.2, 21.8], [13.2, 12.5]],
  Aadd: [[-14, -.5], [-14, -7]], Badd: [[14, -.5], [14, -3.4], [-7, -3.4], [-7, -7]],
  Asub: [[-14, -.5], [-14, -3.4], [7, -3.4], [7, -7]], Bsub: [[14, -.5], [14, -7]],
  addR: [[-14, -17], [-14, -19.8], [-5, -19.8], [-5, -22.5]], subR: [[14, -17], [14, -19.8], [5, -19.8], [5, -22.5]],
};
// the datapath's footprints in a core (x, z, w, d), kept clear of the micro detail
const DP_KEEP = [[0, 27, 56, 12], [-14, 6, 22, 15], [14, 6, 22, 15], [-14, -12, 24, 12], [14, -12, 24, 12], [0, -29, 38, 15], [-13.2, 17, 3, 10], [13.2, 17, 3, 10], [0, -3.4, 32, 3], [0, -20, 32, 4]];
// the die dark inside, black on black (creator, comment 214, 2026-11-14; charcoal-slate before), its type in the look's ink
// (frosted, the creator 2026-11-26: "make the chip close-up frosted too") the die is a light frosted slab: pale blocks with a
// fine grey grid, white cells, silver pads, dark names; only what is lit is orange
const NAVY = P.ink, WHITE = '#f3f5f9', DIM = '#c3ccd9', WIRE = '#98a2a6', __siDIE = '#e6e9ec', __siDIES = '#cdd2d8', __siBLK = '#d9dde2', __siGRID = '#bcc2ca', __siOFF = '#c6cbd2';
function build(p) {
  const g = new THREE.Group();
  g.add(rbox(DW, DT, DD, __siDIE, { r: 2, side: __siDIES }));
  const floor = ink(DW, DD, (c, w, d) => {
    const X = x => x + w / 2, Z = z => z + d / 2, r = rng(9);
    c.fillStyle = __siDIE; c.fillRect(0, 0, w, d);
    // a faint sheen across the wafer, as silicon catches light
    const sh = c.createLinearGradient(0, 0, w, d); sh.addColorStop(0, 'rgba(255,255,255,.03)'); sh.addColorStop(.5, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(255,255,255,.02)'); c.fillStyle = sh; c.fillRect(0, 0, w, d);
    // the pad ring and the seal ring
    c.fillStyle = '#b4bac2'; for (let x = 6; x < w - 4; x += 4.2) { c.fillRect(x, 2.2, 2.2, 2.2); c.fillRect(x, d - 4.4, 2.2, 2.2); } for (let z = 8; z < d - 6; z += 4.2) { c.fillRect(2.2, z, 2.2, 2.2); c.fillRect(w - 4.4, z, 2.2, 2.2); }
    c.strokeStyle = 'rgba(120,126,134,.4)'; c.lineWidth = .35; c.strokeRect(5.6, 5.6, w - 11.2, d - 11.2);
    // logic: dense rows of standard cells
    const rows = (x0, z0, x1, z1, col, step) => { c.fillStyle = col; for (let z = z0 + .4; z < z1 - .4; z += step) { let x = x0 + .4; while (x < x1 - .6) { const len = .8 + r() * 3.2; c.fillRect(X(x), Z(z), Math.min(len, x1 - .4 - x), step * .62); x += len + .25; } } };
    const block = (x, z, bw, bd, base, cell, step) => { c.fillStyle = base; c.fillRect(X(x - bw / 2), Z(z - bd / 2), bw, bd); rows(x - bw / 2, z - bd / 2, x + bw / 2, z + bd / 2, cell, step); c.strokeStyle = 'rgba(120,126,134,.35)'; c.lineWidth = .3; c.strokeRect(X(x - bw / 2), Z(z - bd / 2), bw, bd); };
    block(C1.x, C1.z, CW, CDp, __siBLK, __siGRID, 1.3); block(C2.x, C2.z, CW, CDp, __siBLK, __siGRID, 1.3);
    for (const [x, z] of [[52, 23], [88, 23], [52, 59], [88, 59]]) block(x, z, 32, 33, __siBLK, __siGRID, 1.1);
    // the cache: SRAM arrays, a fine regular grid
    c.fillStyle = __siBLK; c.fillRect(X(-106), Z(-7), 212, 9);
    c.strokeStyle = 'rgba(105,110,118,.5)'; c.lineWidth = .14; for (let x = -106; x <= 106; x += .9) { c.beginPath(); c.moveTo(X(x), Z(-7)); c.lineTo(X(x), Z(2)); c.stroke(); } for (let z = -7; z <= 2; z += .9) { c.beginPath(); c.moveTo(X(-106), Z(z)); c.lineTo(X(106), Z(z)); c.stroke(); }
    // the GPU's ground and the rest: a few macro blocks with their own textures
    c.fillStyle = __siBLK; c.fillRect(X(GPU.x0), Z(GPU.z0), GPU.x1 - GPU.x0, GPU.z1 - GPU.z0);
    block(74, -44, 64, 64, __siBLK, __siGRID, 1.6);
    for (const [x, z, bw, bd] of [[59, -59, 22, 22], [88, -59, 24, 22]]) { c.fillStyle = __siOFF; c.fillRect(X(x - bw / 2), Z(z - bd / 2), bw, bd); c.strokeStyle = 'rgba(120,130,146,.45)'; c.lineWidth = .14; for (let k = 0; k < bw; k += .8) { c.beginPath(); c.moveTo(X(x - bw / 2 + k), Z(z - bd / 2)); c.lineTo(X(x - bw / 2 + k), Z(z + bd / 2)); c.stroke(); } }
  }, { ppu: 12 });
  floor.position.y = DT + .02; g.add(floor);
  // the GPU: one large block of tiny identical cores, instanced, each its own colour
  const n = { cols: 36, rows: 16 }, gw = (GPU.x1 - GPU.x0 - 4) / n.cols, gd = (GPU.z1 - GPU.z0 - 4) / n.rows;
  const tiny = new THREE.InstancedMesh(new THREE.BoxGeometry(gw * .72, .7, gd * .72).translate(0, .35, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: .5, metalness: .2 }), n.cols * n.rows);
  const mm = new THREE.Matrix4(), cells = [];
  for (let i = 0; i < n.cols; i++) for (let k = 0; k < n.rows; k++) { const x = GPU.x0 + 2 + (i + .5) * gw, z = GPU.z0 + 2 + (k + .5) * gd; tiny.setMatrixAt(cells.length, mm.makeTranslation(x, DT, z)); cells.push({ i, k, x, z }); }
  g.add(tiny);
  const gpuName = new THREE.Group(); g.add(gpuName);
  const gl = ink(44, 16, (c, w, d) => { c.fillStyle = WHITE; rr(c, 0, 0, w, d, 2); c.fill(); c.strokeStyle = NAVY; c.lineWidth = .5; rr(c, .3, .3, w - .6, d - .6, 2); c.stroke(); txt(c, 'GPU', w / 2, d * .72, 12, { font: 'cond', weight: 700, col: NAVY, align: 'center', track: .06 }); }, { ppu: 20 });
  gl.position.set(GPU.x0 + 40, DT + 1.4, GPU.z0 - 12); gpuName.add(gl);
  // the microscopic detail on the two big cores, quieted by flat
  const micro = new THREE.Group(); g.add(micro);
  const microMats = [];
  const mmat = (col, op = 1) => { const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(col), flatShading: true, roughness: .45, metalness: .35, transparent: true, opacity: op }); microMats.push([m, op]); return m; };
  const cellMat = mmat('#f6f7f8'), m1 = mmat('#ffb07a'), m2 = mmat('#c3c8cf'), viaMat = mmat('#e0a070');
  // Core 1 keeps no datapath on it (its ALU is the gate cascade, reviewer 2026-11-13): its micro detail runs right across
  const kept = (cx, cz, x, z, pad) => cx !== C1.x && DP_KEEP.some(([kx, kz, kw, kd]) => Math.abs(x - (cx + kx)) < kw / 2 + pad && Math.abs(z - (cz + kz)) < kd / 2 + pad);
  for (const cr of [C1, C2]) {
    const r = rng(cr.x * 7 + 13), cellG = new THREE.BoxGeometry(1, .6, 1.1); cellG.translate(0, .3, 0);
    const cl = [];
    for (let z = cr.z - CDp / 2 + 1.6; z < cr.z + CDp / 2 - 1.2; z += 1.9) { let x = cr.x - CW / 2 + 1; while (x < cr.x + CW / 2 - 1.5) { const len = .9 + r() * 2.6; if (!kept(cr.x, cr.z, x + len / 2, z, 1.2)) cl.push([x + len / 2, z, len]); x += len + .35; } }
    const cim = new THREE.InstancedMesh(cellG, cellMat, cl.length), o = new THREE.Object3D();
    cl.forEach(([x, z, len], i) => { o.position.set(x, DT, z); o.scale.set(len, .5 + r() * .7, 1); o.updateMatrix(); cim.setMatrixAt(i, o.matrix); });
    micro.add(cim);
    // metal: copper runs across (lower), aluminium runs along (higher), vias where they meet
    const stripG = new THREE.BoxGeometry(1, .22, .32); stripG.translate(.5, .11, 0);
    const runs1 = [], runs2 = [];
    for (let k = 0; k < 46; k++) { const z = cr.z - CDp / 2 + 2 + r() * (CDp - 4), x0 = cr.x - CW / 2 + 1 + r() * (CW - 10), len = 4 + r() * 18; if (!kept(cr.x, cr.z, x0 + len / 2, z, 0) && !kept(cr.x, cr.z, x0, z, 0) && !kept(cr.x, cr.z, x0 + len, z, 0)) runs1.push([x0, z, Math.min(len, cr.x + CW / 2 - 1 - x0)]); }
    for (let k = 0; k < 40; k++) { const x = cr.x - CW / 2 + 2 + r() * (CW - 4), z0 = cr.z - CDp / 2 + 1 + r() * (CDp - 10), len = 4 + r() * 16; if (!kept(cr.x, cr.z, x, z0 + len / 2, 0) && !kept(cr.x, cr.z, x, z0, 0) && !kept(cr.x, cr.z, x, z0 + len, 0)) runs2.push([x, z0, Math.min(len, cr.z + CDp / 2 - 1 - z0)]); }
    const i1 = new THREE.InstancedMesh(stripG, m1, runs1.length), i2 = new THREE.InstancedMesh(stripG, m2, runs2.length), vi = new THREE.InstancedMesh(new THREE.BoxGeometry(.5, .5, .5).translate(0, .25, 0), viaMat, runs1.length * 2 + runs2.length * 2);
    let nv = 0;
    runs1.forEach(([x, z, len], i) => { o.position.set(x, DT + 1.3, z); o.rotation.set(0, 0, 0); o.scale.set(len, 1, 1); o.updateMatrix(); i1.setMatrixAt(i, o.matrix); for (const xx of [x, x + len]) { o.position.set(xx, DT + .6, z); o.scale.set(1, 1.4, 1); o.updateMatrix(); vi.setMatrixAt(nv++, o.matrix); } });
    runs2.forEach(([x, z, len], i) => { o.position.set(x, DT + 1.75, z); o.rotation.set(0, -Math.PI / 2, 0); o.scale.set(len, 1, 1); o.updateMatrix(); i2.setMatrixAt(i, o.matrix); for (const zz of [z, z + len]) { o.position.set(x, DT + .6, zz); o.rotation.set(0, 0, 0); o.scale.set(1, 2.4, 1); o.updateMatrix(); vi.setMatrixAt(nv++, o.matrix); } });
    vi.count = nv; micro.add(i1, i2, vi);
  }
  // Core 1 and Core 2's datapaths
  const dp1 = datapath(g, C1, p, 1), dp2 = datapath(g, C2, p, 2);
  // Core 1's plates are never shown: one idea, one picture (the ALU is the gate cascade, reached through the die)
  dp1.grp.visible = false;
  // the four small cores' activity lights: dark at rest, ticking while busy
  const smallOn = new THREE.MeshBasicMaterial({ color: new THREE.Color(P.signal), fog: false }), smallOff = mat(__siOFF), smallSide = mat(__siDIES), small = [];
  [[52, 23], [88, 23], [52, 59], [88, 59]].forEach(([x, z], ci) => { for (let i = 0; i < 4; i++) { const m = rbox(4.2, .9, 4.2, __siOFF, { r: .5, side: __siDIES }); m.position.set(x - 9.6 + i * 6.4, DT, z + 10); g.add(m); small.push({ m, ci, i }); } });
  // the core names, printed beside them (pale on the dark die)
  const names = new THREE.Group(); g.add(names);
  for (const [cx, label] of [[C1.x, 'CORE 1'], [C2.x, 'CORE 2']]) { const t = printed(30, 7, label, { color: '#4a5058', size: 5, weight: 700, font: '"Roboto Condensed", sans-serif' }); t.position.set(cx, DT + .06, C1.z + CDp / 2 + 4); names.add(t); }
  // tints over Core 1 and Core 2
  const tint = (cx, col) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(CW, CDp).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(col), transparent: true, opacity: .22, depthWrite: false })); m.position.set(cx, DT + 2.6, C1.z); m.userData.flat = true; g.add(m); return m; };
  void 0;
  const t1 = tint(C1.x, P.signal), t2 = tint(C2.x, P.blue);
  // the projection lines from the small die in the chip (kept for takes that draw the die out)
  const from = Array.isArray(p.from) && p.from.length === 3 ? p.from.map(Number) : null, proj = [];
  if (from) for (const [sx, sz, bx, bz] of [[-5, -5, -DW / 2, -DD / 2], [-5, 5, -DW / 2, DD / 2]]) { const r = rod([0, 0, 0], [0, 1, 0], .45, P.inkSoft); g.add(r); proj.push({ r, w: [from[0] + sx, from[1], from[2] + sz], b: new THREE.Vector3(bx, .2, bz) }); }
  // aim: the like's dots running to the GPU block, and its outline once they arrive
  const aimMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(P.signal), fog: false }), aimDots = [], aimEdge = new THREE.Group();
  for (let j = 0; j < 5; j++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, .8, 16).translate(0, .4, 0), aimMat); m.visible = false; g.add(m); aimDots.push(m); }
  { const ex0 = GPU.x0 - .8, ex1 = GPU.x1 + .8, ez0 = GPU.z0 - .8, ez1 = GPU.z1 + .8, t = 1.4;
    for (const [x, z, w, d] of [[(ex0 + ex1) / 2, ez0, ex1 - ex0 + t, t], [(ex0 + ex1) / 2, ez1, ex1 - ex0 + t, t], [ex0, (ez0 + ez1) / 2, t, ez1 - ez0], [ex1, (ez0 + ez1) / 2, t, ez1 - ez0]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, .5, d), aimMat); m.position.set(x, DT + .3, z); aimEdge.add(m); } }
  aimEdge.visible = false; g.add(aimEdge);
  const pairDot = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, .6, 14).translate(0, .3, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color('#e9eef6') })); pairDot.visible = false; g.add(pairDot);
  const pc = cells.filter(q => q.k === 7 && (q.i === 17 || q.i === 18));
  g.userData = { micro, microMats, pairDot, pc, aimDots, aimEdge, home: Array.isArray(p.home) && p.home.length === 3 ? p.home.map(Number) : [0, 0, 0], tiny, cells, n, gpuName, dp1, dp2, small, smallOn, smallOff, smallSide, names, t1, t2, proj, col: new THREE.Color() };
  return g;
}
// one big core's datapath on its floor around (cx, cz): eight DIP switches, registers A and B, ADD and SUBTRACT,
// RESULT, aluminium wires and their lit copies with arrowheads
function datapath(g, at, p, which) {
  const grp = new THREE.Group(); grp.position.set(at.x, DT, at.z); g.add(grp);
  const accentCol = which === 2 ? P.blue : P.signal;
  const knobOn = new THREE.MeshBasicMaterial({ color: new THREE.Color(accentCol), fog: false }), knobOff = mat('#d6dce6'), knobSide = mat('#aab3c2');
  // the switches: a dark slot with a knob that slides up (on) or down (off), a hairline index under each
  const sw = [];
  for (let i = 0; i < 8; i++) {
    const x = -23.1 + i * 6.6, slot = rbox(4.6, 1, 8.2, '#d3d8de', { r: .7, side: '#bcc2ca' }); slot.position.set(x, 0, 27); grp.add(slot);
    const knob = rbox(3.6, 1.5, 3.4, '#d6dce6', { r: .6, side: '#aab3c2' }); knob.position.set(x, .4, 28.6); grp.add(knob);
    sw.push({ knob, x });
  }
  const swLabel = ink(52, 4.6, (c, w, d, s) => { if (!s.on) return; txt(c, 'INPUT · 8 SWITCHES', w / 2, d * .78, 3.8, { font: 'cond', weight: 700, col: '#4a5058', align: 'center', track: .08 }); }, { ppu: 28, state: { on: true }, lit: false });
  swLabel.position.set(0, .05, 33.6); grp.add(swLabel);
  // the wires: aluminium on the floor, a lit copy drawn on by the path, an arrowhead at each lit end
  const strip = (pts, m, wd, y) => {
    const s = new THREE.Group(), segs = []; let L = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], len = Math.hypot(x1 - x0, z1 - z0);
      const mesh = new THREE.Mesh(__shared(`dpStrip${wd}`, () => new THREE.BoxGeometry(1, .3, wd).translate(.5, .15, 0)), m);
      mesh.position.set(x0, y, z0); mesh.rotation.y = -Math.atan2(z1 - z0, x1 - x0); mesh.scale.x = len + wd * .5; s.add(mesh); segs.push({ mesh, len, from: L }); L += len;
    }
    grp.add(s);
    return { s, segs, L, draw(k) { const r = Math.max(0, Math.min(1, k)) * L; for (const q of segs) { const f = Math.max(0, Math.min(1, (r - q.from) / q.len)); q.mesh.visible = f > 0; q.mesh.scale.x = Math.max(1e-3, f * q.len + (f >= 1 ? .6 : 0)); } } };
  };
  const wire = mat(WIRE), lit = new THREE.MeshBasicMaterial({ color: new THREE.Color(accentCol), fog: false });
  const head = new THREE.Shape(); head.moveTo(0, 0); head.lineTo(-1.5, -2.6); head.lineTo(1.5, -2.6); head.closePath();
  const headG = new THREE.ShapeGeometry(head); headG.rotateX(-Math.PI / 2);
  const routes = {}, heads = {};
  for (const [k, pts] of Object.entries(ROUTES)) {
    strip(pts, wire, .9, .02); routes[k] = strip(pts, lit, 1.05, .08);
    const [x0, z0] = pts[pts.length - 2], [x1, z1] = pts[pts.length - 1], hm = new THREE.Mesh(headG, lit);
    hm.position.set(x1, .42, z1); hm.rotation.y = Math.atan2(-(x1 - x0), -(z1 - z0)); hm.visible = false; grp.add(hm); heads[k] = hm;
  }
  // the blocks: white flat-drawing tops, a thin navy line, a condensed label, the number in DM Sans
  const block = (w, d, h, x, z, draw) => {
    const b = new THREE.Group(); b.position.set(x, 0, z); grp.add(b);
    const body = rbox(w, h, d, WHITE, { r: .8, side: '#b9c2cf' }); b.add(body);
    // the top is a flat drawing: its colours exact (unlit), so it reads white and crisp whichever way the light falls
    const top = ink(w - .2, d - .2, draw, { ppu: 30, state: {}, lit: false }); top.position.y = h + .02; b.add(top);
    return { b, body, top, h };
  };
  const frame = (c, w, d, s) => { if (!s.labels && s.v == null && !s.hot) { c.fillStyle = '#d3d8de'; rr(c, 0, 0, w, d, .8); c.fill(); c.strokeStyle = '#b4bac2'; c.lineWidth = .4; rr(c, .5, .5, w - 1, d - 1, .7); c.stroke(); return; } c.fillStyle = s.dim ? DIM : WHITE; rr(c, 0, 0, w, d, .8); c.fill(); c.strokeStyle = s.hot ? accentCol : NAVY; c.lineWidth = s.hot ? 1 : .42; rr(c, .5, .5, w - 1, d - 1, .7); c.stroke(); };
  const slot = (name) => (c, w, d, s) => {
    frame(c, w, d, s);
    if (s.labels) txt(c, name, 1.8, 5, 4.6, { font: 'cond', weight: 700, col: s.hot ? accentCol : NAVY });
    if (s.v !== null && s.v !== undefined) txt(c, String(s.v), w - 2, d - 2.2, 8.4, { font: 'sans', weight: 700, col: NAVY, align: 'right' });
  };
  const unit = (name) => (c, w, d, s) => {
    frame(c, w, d, s);
    if (s.labels) txt(c, name, w / 2, d / 2 + .3, name.length > 4 ? 3.9 : 4.8, { font: 'cond', weight: 700, col: s.hot ? accentCol : s.dim ? '#7d8aa0' : NAVY, align: 'center', base: 'middle', max: w - 2, track: .04 });
  };
  const blocks = {
    A: block(20, 13, 2.2, -14, 6, slot('A')), B: block(20, 13, 2.2, 14, 6, slot('B')),
    ADD: block(22, 10, 1.8, -14, -12, unit('ADD')), SUB: block(22, 10, 1.8, 14, -12, unit('SUBTRACT')),
    RES: block(36, 13, 2.2, 0, -29, (c, w, d, s) => {
      frame(c, w, d, { ...s, hot: s.hot && !s.bad });
      if (s.bad) { c.strokeStyle = P.wrong; c.lineWidth = 1; rr(c, .5, .5, w - 1, d - 1, .7); c.stroke(); }
      if (s.labels) txt(c, 'RESULT', 1.8, 5, 4.6, { font: 'cond', weight: 700, col: s.hot && !s.bad ? accentCol : NAVY });
      if (s.v !== null && s.v !== undefined) txt(c, String(s.v), w - 2.2, d - 2, 9.6, { font: 'sans', weight: 700, col: s.bad ? P.wrong : NAVY, align: 'right' });
    }),
  };
  return { grp, sw, knobOn, knobOff, knobSide, swLabel, routes, heads, blocks, which };
}
function setPath(dp, p, raw, sfx) {
  // a channel with no value yet (or NaN) is its rest
  const ch = new Proxy(raw, { get: (o, k) => (Number.isFinite(o[k]) ? o[k] : undefined) });
  const pats = (Array.isArray(p.patterns) && p.patterns.length ? p.patterns : ['10110010', '10011010']).map(String);
  const pv = Math.max(0, Math.min(pats.length - 1, ch['pat' + sfx] ?? 0)), lo = Math.floor(pv), hi = Math.min(pats.length - 1, lo + 1), f = pv - lo;
  const cellsOn = (ch['cells' + sfx] ?? (sfx ? 0 : 1)) > .5;
  // each knob slides between down (off) and up (on); between two patterns the ones that differ travel
  dp.sw.forEach((q, i) => {
    const a = cellsOn && pats[lo][i] === '1' ? 1 : 0, b = cellsOn && pats[hi][i] === '1' ? 1 : 0, k = a + (b - a) * Math.max(0, Math.min(1, f * 1.0));
    q.knob.position.z = 28.6 - k * 3.2;
    q.knob.material = [k > .5 ? dp.knobOn : dp.knobOff, dp.knobSide];
  });
  const path = Math.max(0, Math.min(3, ch['path' + sfx] ?? 0)), sub = (ch['op' + sfx] ?? 0) > .5, labels = (ch.labels ?? 1) > .5 && !sfx;
  const R = dp.routes, H = dp.heads, set = (k, v) => { R[k].draw(v); H[k].visible = v >= 1; };
  set('inA', path); set('inB', path);
  set('Aadd', sub ? 0 : path - 1); set('Badd', sub ? 0 : path - 1);
  set('Asub', sub ? path - 1 : 0); set('Bsub', sub ? path - 1 : 0);
  set('addR', sub ? 0 : path - 2); set('subR', sub ? path - 2 : 0);
  const v = (k) => { const x = ch[k + sfx]; return x === undefined || x < -.5 ? null : Math.round(x); };
  const B = dp.blocks, lab = labels || (ch.labels2 ?? 0) > .5;
  reink(B.A.top, { v: path > .6 ? v('a') : null, labels: lab, hot: path > .9 });
  reink(B.B.top, { v: path > .6 ? v('b') : null, labels: lab, hot: path > .9 });
  reink(B.ADD.top, { labels: lab, hot: !sub && path > 1.9, dim: sub && path > 1.2 });
  reink(B.SUB.top, { labels: lab, hot: sub && path > 1.9, dim: !sub && path > 1.2 });
  const dash = (ch['dash' + sfx] ?? 0) > .5;
  reink(B.RES.top, { v: dash ? '—' : path > 2.9 ? v('res') : null, labels: lab, hot: path > 2.9 && !dash, bad: dash });
  reink(dp.swLabel, { on: lab });
  // Core 2's datapath shows only when its story is on (its labels, cells or path): otherwise its floor is plain silicon
  if (sfx) dp.grp.visible = lab || cellsOn || path > 0;
}
function update(g, p, ch) {
  const u = g.userData, raw = ch;
  setPath(u.dp1, p, ch, ''); setPath(u.dp2, p, ch, '2');
  u.t1.visible = (ch.tint1 ?? 0) > .02; u.t1.material.opacity = .22 * (ch.tint1 ?? 0);
  u.t2.visible = (ch.tint2 ?? 0) > .02; u.t2.material.opacity = .22 * (ch.tint2 ?? 0);
  u.names.visible = (ch.names ?? 0) > .5;
  const busy = Number.isFinite(ch.busy) ? ch.busy : 0, step = Math.floor(busy);
  for (const q of u.small) { const h = Math.sin((q.ci * 7.3 + q.i * 3.1 + step * 5.7) * 12.9898) * 43758.5453; const bit = busy > .02 && (h - Math.floor(h)) > .45; q.m.material = [bit ? u.smallOn : u.smallOff, u.smallSide]; }
  // the GPU: dark, then a wave from the left, or all at once (stamp); green once right
  const wave = Math.max(0, Math.min(1, ch.gpu ?? 0)), stamp = (ch.stamp ?? 0) > .5, ok = (ch.ok ?? 0) > .5;
  u.cells.forEach((cl, i) => {
    const litK = stamp ? 1 : Math.max(0, Math.min(1, (wave * (u.n.cols + 8) - cl.i - (cl.k % 3) * .4) / 6));
    u.col.set(__siOFF).lerp(new THREE.Color('#dfe3e8'), Math.max(0, Math.min(1, raw.faint ?? 0))).lerp(new THREE.Color(ok ? P.right : P.signal), litK);
    const pr = Math.max(0, Math.min(1, Number.isFinite(raw.pair) ? raw.pair : 0));
    if (pr > .01 && cl.k === 7 && (cl.i === 17 || cl.i === 18)) u.col.set(pr >= .98 ? P.wrong : __siOFF);
    u.tiny.setColorAt(i, u.col);
  });
  if (u.tiny.instanceColor) u.tiny.instanceColor.needsUpdate = true;
  u.gpuName.visible = (ch.gpuName ?? 0) > .5;
  { const pr = Math.max(0, Math.min(1, Number.isFinite(ch.pair) ? ch.pair : 0)), [a, b] = u.pc; u.pairDot.visible = pr > .05 && pr < .98 && !!a && !!b; if (u.pairDot.visible) { const f = Math.min(1, pr / .8), e = f * f * (3 - 2 * f); u.pairDot.position.set(a.x + (b.x - a.x) * e, DT + 1.1, a.z); } }
  const aim = Math.max(0, Math.min(1, Number.isFinite(ch.aim) ? ch.aim : 0)), zc = (GPU.z0 + GPU.z1) / 2;
  u.aimDots.forEach((m, j) => { const f = Math.max(0, Math.min(1, aim * 1.6 - j * .15)); m.visible = aim > .01 && f > 0; const e = f * f * (3 - 2 * f); m.position.set(DW / 2 + 4 + (GPU.x1 + 3 + j * 4.2 - DW / 2 - 4) * e, DT, zc + (j % 2 ? 3 : -3)); });
  u.aimEdge.visible = aim > .97;
  const pk = Math.max(0, Math.min(1, ch.proj ?? 0)), sc = Math.max(1e-3, g.scale.x);
  for (const q of u.proj) {
    q.r.visible = pk > .01;
    if (!q.r.visible) continue;
    g.updateWorldMatrix(true, false);
    const w = g.worldToLocal(new THREE.Vector3(q.w[0] + u.home[0], q.w[1] + u.home[1], q.w[2] + u.home[2]));
    const end = w.clone().lerp(q.b, pk);
    q.r.position.copy(w); q.r.scale.set(1 / sc, Math.max(1e-4, w.distanceTo(end)), 1 / sc);
    q.r.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), end.clone().sub(w).normalize());
  }
  // flat: the camera does the turning; this only lowers the datapath's blocks and quiets the micro detail under them
  const fk = eio(Math.max(0, Math.min(1, Number.isFinite(ch.flat) ? ch.flat : 0)));
  for (const [m, op] of u.microMats) m.opacity = op * (1 - .65 * fk);
  for (const dp of [u.dp1, u.dp2]) for (const b of Object.values(dp.blocks)) { b.body.scale.y = 1 - .6 * fk; b.top.position.y = b.h * (1 - .6 * fk) + .02; }
  accent(u.dp1.grp, true);
  if ((ch.focus ?? 0) > 0) dimRest(ch.focus);
}
