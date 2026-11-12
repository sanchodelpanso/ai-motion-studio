// The silicon: the phone processor's die as a detail view, drawn out of the open chip and set on the paper enlarged
// (the same die, moved and scaled: sc). A slab of cool grey silicon, 220 × 160, its floor plan printed on it: six CPU
// cores along the front (Core 1 and Core 2 large, four small ones to their right), a cache band across the middle,
// and behind it the GPU, one large block of tiny identical cores (dark and unnamed until it is woken), beside a plain
// block of the rest. Core 1 and Core 2 are readable datapaths: eight INPUT cells at the front edge (lit or dark, no
// digits), two storage slots A and B, ADD and SUBTRACT, RESULT at the back, joined by grey routes; a lit path
// (orange, or the core's tint) runs section by section like points switching on a railway.
// Channels: pat (which of patterns Core 1's cells show; between, the cells that differ flip), cells 0 → 1 the cells
// set, path 0 → 3 the lit path's sections (cells → slots, slots → the op, op → RESULT), op 0 ADD / 1 SUBTRACT, a, b,
// res (numbers in the slots and RESULT; res shows from path ≥ 3), the same for Core 2 (pat2, cells2, path2, op2, a2,
// b2, res2), tint1 / tint2 (Core 1 orange, Core 2 blue), focus (all but Core 1 dimmed), names (core names over 0.5),
// labels (Core 1's five labels over 0.5), dash (RESULT shows a red dash: nothing it can use), gpu 0 → 1 (its tiny cores light in a wave from the left), stamp (all lit at
// once), ok (lit ones green), gpuName (the GPU callout), proj 0 → 1 (the two projection lines from `from`, the small
// die in the chip, to this one's corners). Units: the die's mm as drawn on the desk (220 across); its middle at the origin.
const DW = 220, DD = 160, DT = 4;
const C1 = { x: -74, z: 41 }, C2 = { x: -4, z: 41 }, CW = 64, CDp = 70;
const GPU = { x0: -106, x1: 36, z0: -76, z1: -12 };
function build(p) {
  const g = new THREE.Group();
  g.add(rbox(DW, DT, DD, P.silicon, { r: 2.5, side: P.siliconSide }));
  const floor = ink(DW, DD, (c, w, d) => {
    const X = x => x + w / 2, Z = z => z + d / 2;
    c.fillStyle = P.siliconTop; c.fillRect(0, 0, w, d);
    // dense rows of standard cells everywhere logic is: fine lines
    const rows = (x0, z0, x1, z1, col, step) => { c.strokeStyle = col; c.lineWidth = .18; for (let z = z0 + step / 2; z < z1; z += step) { c.beginPath(); c.moveTo(X(x0) + .6, Z(z)); c.lineTo(X(x1) - .6, Z(z)); c.stroke(); } };
    // the cores: Core 1, Core 2 (large), four small ones
    const core = (x, z, cw, cd) => { c.fillStyle = P.core; c.fillRect(X(x - cw / 2), Z(z - cd / 2), cw, cd); rows(x - cw / 2, z - cd / 2, x + cw / 2, z + cd / 2, '#b9c0c9', 1.4); c.strokeStyle = P.coreSide; c.lineWidth = .5; c.strokeRect(X(x - cw / 2), Z(z - cd / 2), cw, cd); };
    core(C1.x, C1.z, CW, CDp); core(C2.x, C2.z, CW, CDp);
    for (const [x, z] of [[52, 23], [88, 23], [52, 59], [88, 59]]) core(x, z, 32, 33);
    // the cache band
    c.fillStyle = P.cache; c.fillRect(X(-106), Z(-7), 212, 9);
    c.strokeStyle = '#94a0ae'; c.lineWidth = .3; for (let x = -106; x < 106; x += 2.2) { c.beginPath(); c.moveTo(X(x), Z(-7)); c.lineTo(X(x), Z(2)); c.stroke(); }
    // the GPU's ground and the rest's block
    c.fillStyle = '#7d8693'; c.fillRect(X(GPU.x0), Z(GPU.z0), GPU.x1 - GPU.x0, GPU.z1 - GPU.z0);
    c.fillStyle = '#a2abb7'; c.fillRect(X(42), Z(-76), 64, 64); rows(42, -76, 106, -12, '#8f99a6', 2.2);
    c.fillStyle = '#9aa3af'; c.fillRect(X(48), Z(-70), 22, 22); c.fillRect(X(76), Z(-70), 24, 22);
  }, { ppu: 10 });
  floor.position.y = DT + .02; g.add(floor);
  // the GPU: one large block of tiny identical cores, instanced, each its own colour
  const n = { cols: 36, rows: 16 }, gw = (GPU.x1 - GPU.x0 - 4) / n.cols, gd = (GPU.z1 - GPU.z0 - 4) / n.rows;
  const tiny = new THREE.InstancedMesh(new THREE.BoxGeometry(gw * .72, .9, gd * .72).translate(0, .45, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: TUNE.roughness, metalness: TUNE.metalness }), n.cols * n.rows);
  const mm = new THREE.Matrix4(), cells = [];
  for (let i = 0; i < n.cols; i++) for (let k = 0; k < n.rows; k++) {
    const x = GPU.x0 + 2 + (i + .5) * gw, z = GPU.z0 + 2 + (k + .5) * gd;
    tiny.setMatrixAt(cells.length, mm.makeTranslation(x, DT, z)); cells.push({ i, k, x, z });
  }
  g.add(tiny);
  const gpuName = new THREE.Group(); g.add(gpuName);
  const gl = ink(44, 16, (c, w, d) => { c.fillStyle = P.card; rr(c, 0, 0, w, d, 2); c.fill(); c.strokeStyle = P.cardInk; c.lineWidth = .5; rr(c, .3, .3, w - .6, d - .6, 2); c.stroke(); txt(c, 'GPU', w / 2, d * .72, 12, { font: 'cond', weight: 800, col: P.cardInk, align: 'center', track: .08 }); }, { ppu: 20 });
  gl.position.set(GPU.x0 + 40, DT + 1.4, GPU.z0 - 12); gpuName.add(gl);
  gpuName.add(inkLine([[GPU.x0 + 40, GPU.z0 - 4], [GPU.x0 + 40, GPU.z0 + 8]], { width: .5, y: DT + .1, end: 'dot' }).group);
  // Core 1 and Core 2's datapaths
  const dp1 = datapath(g, C1, p, 1), dp2 = datapath(g, C2, p, 2);
  // the four small cores' input cells: dark at rest, ticking while busy
  const smallOn = new THREE.MeshStandardMaterial({ color: new THREE.Color(P.signal), flatShading: true, roughness: .7, metalness: 0 }), smallOff = mat('#4b5059'), smallSide = mat('#3a3e45'), small = [];
  [[52, 23], [88, 23], [52, 59], [88, 59]].forEach(([x, z], ci) => { for (let i = 0; i < 4; i++) { const m = rbox(4.6, 1.2, 4.6, '#4b5059', { r: .5, side: '#3a3e45' }); m.position.set(x - 9.6 + i * 6.4, DT, z + 10); g.add(m); small.push({ m, ci, i }); } });
  // the core names, printed beside them
  const names = new THREE.Group(); g.add(names);
  for (const [cx, label] of [[C1.x, 'CORE 1'], [C2.x, 'CORE 2']]) { const t = printed(30, 7, label, { color: P.ink, size: 5.2, weight: 800, font: FONT }); t.position.set(cx, .05, DD / 2 + 7); names.add(t); }
  // tints over Core 1 and Core 2
  const tint = (cx, col) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(CW, CDp).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(col), transparent: true, opacity: .28, depthWrite: false })); m.position.set(cx, DT + .05, C1.z); m.userData.flat = true; g.add(m); return m; };
  const t1 = tint(C1.x, P.signal), t2 = tint(C2.x, P.blue);
  // the projection lines from the small die in the chip
  // the projection lines: from the small die in the chip (from, the chip's place from this die's final middle) to the
  // two corners of this die that face it, drawn at its foot so they pass behind its face; held to both ends while it moves
  const from = Array.isArray(p.from) && p.from.length === 3 ? p.from.map(Number) : null, proj = [];
  if (from) for (const [sx, sz, bx, bz] of [[-5, -5, -DW / 2, -DD / 2], [-5, 5, -DW / 2, DD / 2]]) { const r = rod([0, 0, 0], [0, 1, 0], .45, P.inkSoft); g.add(r); proj.push({ r, w: [from[0] + sx, from[1], from[2] + sz], b: new THREE.Vector3(bx, .2, bz) }); }
  // aim: the like's dots running to the GPU block, and its outline in orange once they arrive
  const aimMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(P.signal) }), aimDots = [], aimEdge = new THREE.Group();
  for (let j = 0; j < 5; j++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, .8, 16).translate(0, .4, 0), aimMat); m.visible = false; g.add(m); aimDots.push(m); }
  { const ex0 = GPU.x0 - .8, ex1 = GPU.x1 + .8, ez0 = GPU.z0 - .8, ez1 = GPU.z1 + .8, t = 1.4;
    for (const [x, z, w, d] of [[(ex0 + ex1) / 2, ez0, ex1 - ex0 + t, t], [(ex0 + ex1) / 2, ez1, ex1 - ex0 + t, t], [ex0, (ez0 + ez1) / 2, t, ez1 - ez0], [ex1, (ez0 + ez1) / 2, t, ez1 - ez0]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, .5, d), aimMat); m.position.set(x, DT + .3, z); aimEdge.add(m); } }
  aimEdge.visible = false; g.add(aimEdge);
  // pair: the value one tiny core passes to its neighbour (cells 17 and 18 of row 7)
  const pairDot = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, .6, 14).translate(0, .3, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color('#2c2e33') })); pairDot.visible = false; g.add(pairDot);
  const pc = cells.filter(q => q.k === 7 && (q.i === 17 || q.i === 18));
  // 3D → flat (blueprint, 2026-11-12): everything solid in one group that sinks into the paper while the die's
  // blueprint drawing, at the same place and scale, comes up through it (flat 0 → 1, with the camera going square-on)
  const solid = new THREE.Group();
  for (const o of [...g.children]) if (!proj.some(q => q.r === o)) { g.remove(o); solid.add(o); }
  g.add(solid);
  const bp = ink(DW + 14, DD + 22, (c, w, d, s) => drawBlueprint(c, w, d, s || {}), { ppu: 8, lit: false, state: {} });
  bp.position.set(0, .45, 3); bp.visible = false; bp.material.depthWrite = false; bp.renderOrder = 2; g.add(bp);
  g.userData = { solid, bp, pairDot, pc, aimDots, aimEdge, home: Array.isArray(p.home) && p.home.length === 3 ? p.home.map(Number) : [0, 0, 0], tiny, cells, n, gpuName, dp1, dp2, small, smallOn, smallOff, smallSide, names, t1, t2, proj, mm: new THREE.Matrix4(), col: new THREE.Color() };
  return g;
}
// one big core's datapath, laid on its floor around (cx, cz): cells, slots A and B, ADD, SUBTRACT, RESULT and routes
function datapath(g, at, p, which) {
  const grp = new THREE.Group(); grp.position.set(at.x, DT, at.z); g.add(grp);
  const on = new THREE.MeshStandardMaterial({ color: new THREE.Color(which === 2 ? P.blue : P.signal), flatShading: true, roughness: .7, metalness: 0 });
  const off = mat('#4b5059');
  const cells = [];
  for (let i = 0; i < 8; i++) { const m = rbox(5.4, 1.3, 5.4, '#4b5059', { r: .6, side: '#3a3e45' }); m.position.set(-23.1 + i * 6.6, 0, 27); grp.add(m); cells.push(m); }
  // the routes: grey on the floor, and a lit copy drawn on by the path
  const strip = (pts, col, wd, y) => {
    const s = new THREE.Group(), segs = []; let L = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], len = Math.hypot(x1 - x0, z1 - z0);
      const m = new THREE.Mesh(__shared(`dpStrip${wd}`, () => new THREE.BoxGeometry(1, .3, wd).translate(.5, .15, 0)), col);
      m.position.set(x0, y, z0); m.rotation.y = -Math.atan2(z1 - z0, x1 - x0); m.scale.x = len + wd * .5; s.add(m); segs.push({ m, len, from: L }); L += len;
    }
    grp.add(s);
    return { s, segs, L, draw(k) { const r = Math.max(0, Math.min(1, k)) * L; for (const q of segs) { const f = Math.max(0, Math.min(1, (r - q.from) / q.len)); q.m.visible = f > 0; q.m.scale.x = Math.max(1e-3, f * q.len + (f >= 1 ? 1.2 : 0)); } } };
  };
  const R = {
    inA: [[-13.2, 23.5], [-13.2, 12.5]], inB: [[13.2, 23.5], [13.2, 12.5]],
    Aadd: [[-14, -.5], [-14, -7]], Badd: [[14, -.5], [14, -3.4], [-7, -3.4], [-7, -7]],
    Asub: [[-14, -.5], [-14, -3.4], [7, -3.4], [7, -7]], Bsub: [[14, -.5], [14, -7]],
    addR: [[-14, -17], [-14, -19.8], [-5, -19.8], [-5, -22.5]], subR: [[14, -17], [14, -19.8], [5, -19.8], [5, -22.5]],
  };
  const grey = mat('#9ba3ae'), lit = new THREE.MeshBasicMaterial({ color: new THREE.Color(which === 2 ? P.blue : P.signal) });
  const routes = {};
  for (const [k, pts] of Object.entries(R)) { strip(pts, grey, 1.6, .02); routes[k] = strip(pts, lit, 1.7, .06); }
  // the blocks: slots, units, result, each with its own print on top
  const block = (w, d, h, x, z, draw, state) => {
    const b = new THREE.Group(); b.position.set(x, 0, z); grp.add(b);
    const body = rbox(w, h, d, '#f3f4f6', { r: 1, side: '#c3c8cf' }); b.add(body);
    const top = ink(w - .6, d - .6, draw, { ppu: 28, state }); top.position.y = h + .02; b.add(top);
    return { b, body, top };
  };
  const slot = (name) => (c, w, d, s) => {
    c.fillStyle = s.hot ? (which === 2 ? P.blueSoft : P.signalSoft) : (s.labels || s.v != null) ? '#f3f4f6' : '#a3abb6'; c.fillRect(0, 0, w, d);
    if (s.labels) txt(c, name, 1.4, 5.4, 5.2, { font: 'cond', weight: 800, col: P.cardInk });
    if (s.v !== null && s.v !== undefined) txt(c, String(s.v), w - 2, d - 2.2, 8.6, { font: 'sans', weight: 800, col: P.cardInk, align: 'right' });
  };
  const unit = (name) => (c, w, d, s) => {
    c.fillStyle = s.hot ? (which === 2 ? P.blue : P.signal) : s.dim ? '#e3e6ea' : s.labels ? '#f3f4f6' : '#a3abb6'; c.fillRect(0, 0, w, d);
    if (s.labels) txt(c, name, w / 2, d / 2 + .2, name.length > 4 ? 3.9 : 5, { font: 'cond', weight: 800, col: s.hot ? '#ffffff' : s.dim ? '#a5abb3' : P.cardInk, align: 'center', base: 'middle', max: w - 2 });
  };
  const blocks = {
    A: block(20, 13, 3, -14, 6, slot('A'), {}), B: block(20, 13, 3, 14, 6, slot('B'), {}),
    ADD: block(22, 10, 2.4, -14, -12, unit('ADD'), {}), SUB: block(22, 10, 2.4, 14, -12, unit('SUBTRACT'), {}),
    RES: block(36, 13, 3, 0, -29, (c, w, d, s) => {
      c.fillStyle = s.bad ? P.wrongSoft : s.hot ? (which === 2 ? P.blueSoft : P.signalSoft) : (s.labels || s.v != null) ? '#f3f4f6' : '#a3abb6'; c.fillRect(0, 0, w, d);
      if (s.labels) txt(c, 'RESULT', 1.6, 5.4, 5.2, { font: 'cond', weight: 800, col: P.cardInk });
      if (s.v !== null && s.v !== undefined) txt(c, String(s.v), w - 2.4, d - 2, 10, { font: 'sans', weight: 800, col: s.bad ? P.wrong : P.cardInk, align: 'right' });
    }, {}),
  };
  const input = printed(22, 5, 'INPUT', { color: P.cardInk, size: 4.2, weight: 800, font: FONT }); input.position.set(0, .4, 32.6); grp.add(input);
  return { grp, cells, on, off, side: mat('#3a3e45'), routes, blocks, input, which };
}
// the die as a blueprint drawing (the flat state): pale ink floor plan on the paper, Core 1 a live datapath schematic at
// the same coordinates as its 3D blocks (cells, A, B, ADD, SUBTRACT, RESULT, the wires lighting section by section)
const ROUTES = {
  inA: [[-13.2, 23.5], [-13.2, 12.5]], inB: [[13.2, 23.5], [13.2, 12.5]],
  Aadd: [[-14, -.5], [-14, -7]], Badd: [[14, -.5], [14, -3.4], [-7, -3.4], [-7, -7]],
  Asub: [[-14, -.5], [-14, -3.4], [7, -3.4], [7, -7]], Bsub: [[14, -.5], [14, -7]],
  addR: [[-14, -17], [-14, -19.8], [-5, -19.8], [-5, -22.5]], subR: [[14, -17], [14, -19.8], [5, -19.8], [5, -22.5]],
};
function drawBlueprint(c, w, d, s) {
  const ox = w / 2, oz = (d - 6) / 2 - 3 + 3, X = x => x + ox, Z = z => z + oz;
  const box = (x, z, bw, bd) => [X(x - bw / 2), Z(z - bd / 2), bw, bd];
  // the die's sheet: the paper itself inside a pale outline, so the 3D underneath is covered by its drawing
  c.fillStyle = P.paper; rr(c, X(-DW / 2) - 1, Z(-DD / 2) - 1, DW + 2, DD + 2, 3); c.fill();
  c.strokeStyle = P.ink; c.lineWidth = .7; rr(c, X(-DW / 2), Z(-DD / 2), DW, DD, 2.5); c.stroke();
  const faint = { col: P.inkFaint, w: .35 };
  // the floor plan, faint: Core 2, the four small cores, the cache band, the GPU's grid, the rest
  for (const [x, z, cw, cd] of [[C2.x, C2.z, CW, CDp], [52, 23, 32, 33], [88, 23, 32, 33], [52, 59, 32, 33], [88, 59, 32, 33]]) { const [bx, bz, bw, bd] = box(x, z, cw, cd); c.strokeStyle = P.inkFaint; c.lineWidth = .4; c.strokeRect(bx, bz, bw, bd); bpHatch(c, bx, bz, bw, bd, { step: 3.2, col: 'rgba(196,212,235,.18)' }); }
  { const [bx, bz] = box(0, -2.5, 212, 9); bpHatch(c, bx, bz, 212, 9, { step: 1.4, col: 'rgba(196,212,235,.4)' }); c.strokeStyle = P.inkFaint; c.lineWidth = .35; c.strokeRect(bx, bz, 212, 9); }
  { const gw = (GPU.x1 - GPU.x0 - 4) / 36, gd = (GPU.z1 - GPU.z0 - 4) / 16; c.strokeStyle = 'rgba(196,212,235,.35)'; c.lineWidth = .2;
    for (let i = 0; i < 36; i++) for (let k = 0; k < 16; k++) c.strokeRect(X(GPU.x0 + 2 + i * gw + gw * .14), Z(GPU.z0 + 2 + k * gd + gd * .14), gw * .72, gd * .72);
    c.strokeStyle = P.inkFaint; c.lineWidth = .4; c.strokeRect(X(GPU.x0), Z(GPU.z0), GPU.x1 - GPU.x0, GPU.z1 - GPU.z0); }
  c.strokeStyle = P.inkFaint; c.lineWidth = .4; c.strokeRect(X(42), Z(-76), 64, 64);
  txt(c, 'CORE 2', X(C2.x), Z(C2.z + CDp / 2) + 6.5, 5, { font: 'cond', weight: 800, col: P.inkFaint, align: 'center' });
  // a drawing's note: which part this is and its scale
  txt(c, 'DETAIL A · THE DIE · 20 : 1', X(-DW / 2), Z(DD / 2) + 8.5, 5, { font: 'cond', weight: 700, col: P.inkSoft, track: .08 });
  bpDim(c, X(-DW / 2), Z(-DD / 2), X(DW / 2), Z(-DD / 2), '≈ 1 CM ACROSS', { off: -5, size: 4, col: P.inkSoft });
  // Core 1, bright: its outline and the schematic inside
  const at = (x, z) => [X(C1.x + x), Z(C1.z + z)];
  { const [bx, bz, bw, bd] = box(C1.x, C1.z, CW, CDp); c.strokeStyle = P.ink; c.lineWidth = .7; c.strokeRect(bx, bz, bw, bd); }
  txt(c, 'CORE 1', X(C1.x), Z(C1.z + CDp / 2) + 6.5, 5.4, { font: 'cond', weight: 800, col: P.ink, align: 'center' });
  const path = s.path ?? 0, sub = !!s.sub, lit = P.signal;
  const run = (pts, k, col, wd) => {
    if (k <= 0) return; let L = 0; for (let i = 0; i < pts.length - 1; i++) L += Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
    let left = Math.min(1, k) * L; const out = [at(...pts[0])];
    for (let i = 0; i < pts.length - 1 && left > 0; i++) { const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], len = Math.hypot(x1 - x0, z1 - z0), f = Math.min(1, left / len); out.push(at(x0 + (x1 - x0) * f, z0 + (z1 - z0) * f)); left -= len; }
    bpLine(c, out, { col, w: wd });
    if (k >= 1) { const a = out[out.length - 2], b = out[out.length - 1]; bpArrow(c, a[0], a[1], b[0], b[1], { col, w: wd, head: 2.4 }); }
  };
  for (const pts of Object.values(ROUTES)) run(pts, 1, P.inkSoft, .6);
  run(ROUTES.inA, path, lit, 1.1); run(ROUTES.inB, path, lit, 1.1);
  run(ROUTES.Aadd, sub ? 0 : path - 1, lit, 1.1); run(ROUTES.Badd, sub ? 0 : path - 1, lit, 1.1);
  run(ROUTES.Asub, sub ? path - 1 : 0, lit, 1.1); run(ROUTES.Bsub, sub ? path - 1 : 0, lit, 1.1);
  run(ROUTES.addR, sub ? 0 : path - 2, lit, 1.1); run(ROUTES.subR, sub ? path - 2 : 0, lit, 1.1);
  // the eight input cells: a lit cell is a filled orange square, a dark one an empty outline
  const bits = String(s.bits || '00000000');
  for (let i = 0; i < 8; i++) { const [x, z] = at(-23.1 + i * 6.6, 27); if (bits[i] === '1') { c.fillStyle = lit; c.fillRect(x - 2.7, z - 2.7, 5.4, 5.4); } c.strokeStyle = bits[i] === '1' ? lit : P.ink; c.lineWidth = .5; c.strokeRect(x - 2.7, z - 2.7, 5.4, 5.4); }
  if (s.labels) { const [x, z] = at(0, 34.2); txt(c, 'INPUT · 8 SWITCHES', x, z, 4, { font: 'cond', weight: 800, col: P.ink, align: 'center', track: .06 }); }
  // the blocks as flat filled drawings, their names and numbers on them
  const blk = (x, z, bw, bd, fill, line) => { const [cx, cz] = at(x, z); bpBox(c, cx - bw / 2, cz - bd / 2, bw, bd, { fill, line, r: 1 }); return [cx - bw / 2, cz - bd / 2]; };
  const slotFill = (hot) => hot ? P.signalSoft : P.fill;
  for (const [nm, x, v] of [['A', -14, s.a], ['B', 14, s.b]]) { const [bx, bz] = blk(x, 6, 20, 13, slotFill(path > .9 && v != null), P.fillLine); if (s.labels) txt(c, nm, bx + 1.6, bz + 5.4, 5.2, { font: 'cond', weight: 800, col: P.cardInk }); if (v != null && path > .6) txt(c, String(v), bx + 18, bz + 10.8, 8.6, { font: 'sans', weight: 800, col: P.cardInk, align: 'right' }); }
  for (const [nm, x, me] of [['ADD', -14, !sub], ['SUBTRACT', 14, sub]]) {
    const hot = me && path > 1.9, dim = !me && path > 1.2, [bx, bz] = blk(x, -12, 22, 10, hot ? lit : dim ? '#8ea6c8' : P.fill, hot ? P.signalHot : P.fillLine);
    if (s.labels) txt(c, nm, bx + 11, bz + 5.2, nm.length > 4 ? 3.9 : 5, { font: 'cond', weight: 800, col: hot ? '#ffffff' : dim ? '#dbe4f1' : P.cardInk, align: 'center', base: 'middle', max: 20 });
  }
  { const bad = !!s.dash, hot = path > 2.9 && !bad, [bx, bz] = blk(0, -29, 36, 13, bad ? P.wrongSoft : hot ? P.signalSoft : P.fill, P.fillLine);
    if (s.labels) txt(c, 'RESULT', bx + 1.6, bz + 5.4, 5.2, { font: 'cond', weight: 800, col: P.cardInk });
    const v = bad ? '—' : path > 2.9 ? s.res : null; if (v != null) txt(c, String(v), bx + 33.6, bz + 11, 10, { font: 'sans', weight: 800, col: bad ? P.wrong : P.cardInk, align: 'right' }); }
}
function setPath(dp, p, raw, sfx) {
  // a channel with no value yet (or NaN) is its rest
  const ch = new Proxy(raw, { get: (o, k) => (Number.isFinite(o[k]) ? o[k] : undefined) });
  const pats = (Array.isArray(p.patterns) && p.patterns.length ? p.patterns : ['10110010', '10011010']).map(String);
  const pv = Math.max(0, Math.min(pats.length - 1, ch['pat' + sfx] ?? 0)), lo = Math.floor(pv), hi = Math.min(pats.length - 1, lo + 1), f = pv - lo;
  const cellsOn = (ch['cells' + sfx] ?? (sfx ? 0 : 1)) > .5;
  dp.cells.forEach((m, i) => { const bit = (f > .5 ? pats[hi] : pats[lo])[i] === '1'; m.material = [cellsOn && bit ? dp.on : dp.off, dp.side]; });
  const path = Math.max(0, Math.min(3, ch['path' + sfx] ?? 0)), sub = (ch['op' + sfx] ?? 0) > .5, labels = (ch.labels ?? 1) > .5 && !sfx;
  dp.routes.inA.draw(path); dp.routes.inB.draw(path);
  dp.routes.Aadd.draw(sub ? 0 : path - 1); dp.routes.Badd.draw(sub ? 0 : path - 1);
  dp.routes.Asub.draw(sub ? path - 1 : 0); dp.routes.Bsub.draw(sub ? path - 1 : 0);
  dp.routes.addR.draw(sub ? 0 : path - 2); dp.routes.subR.draw(sub ? path - 2 : 0);
  const v = (k) => { const x = ch[k + sfx]; return x === undefined || x < -.5 ? null : Math.round(x); };
  const B = dp.blocks, lab = labels || (ch.labels2 ?? 0) > .5;
  reink(B.A.top, { v: path > .6 ? v('a') : null, labels: lab, hot: path > .9 });
  reink(B.B.top, { v: path > .6 ? v('b') : null, labels: lab, hot: path > .9 });
  reink(B.ADD.top, { labels: lab, hot: !sub && path > 1.9, dim: sub && path > 1.2 });
  reink(B.SUB.top, { labels: lab, hot: sub && path > 1.9, dim: !sub && path > 1.2 });
  const dash = (ch['dash' + sfx] ?? 0) > .5;
  reink(B.RES.top, { v: dash ? '—' : path > 2.9 ? v('res') : null, labels: lab, hot: path > 2.9 && !dash, bad: dash });
  dp.input.visible = lab;
}
function update(g, p, ch) {
  const u = g.userData, raw = ch;
  setPath(u.dp1, p, ch, ''); setPath(u.dp2, p, ch, '2');
  u.t1.visible = (ch.tint1 ?? 0) > .02; u.t1.material.opacity = .3 * (ch.tint1 ?? 0);
  u.t2.visible = (ch.tint2 ?? 0) > .02; u.t2.material.opacity = .3 * (ch.tint2 ?? 0);
  u.names.visible = (ch.names ?? 0) > .5;
  // the small cores: busy ticks their cells (a new pattern each whole step), 0 leaves them dark
  const busy = Number.isFinite(ch.busy) ? ch.busy : 0, step = Math.floor(busy);
  for (const q of u.small) { const h = Math.sin((q.ci * 7.3 + q.i * 3.1 + step * 5.7) * 12.9898) * 43758.5453; const bit = busy > .02 && (h - Math.floor(h)) > .45; q.m.material = [bit ? u.smallOn : u.smallOff, u.smallSide]; }
  // the GPU: dark, then a wave from the left, or all at once (stamp); green once right
  const wave = Math.max(0, Math.min(1, ch.gpu ?? 0)), stamp = (ch.stamp ?? 0) > .5, ok = (ch.ok ?? 0) > .5;
  u.cells.forEach((cl, i) => {
    const litK = stamp ? 1 : Math.max(0, Math.min(1, (wave * (u.n.cols + 8) - cl.i - (cl.k % 3) * .4) / 6));
    u.col.set('#5d6571').lerp(new THREE.Color('#9aa4b2'), Math.max(0, Math.min(1, raw.faint ?? 0))).lerp(new THREE.Color(ok ? P.right : P.signal), litK);
    const pr = Math.max(0, Math.min(1, Number.isFinite(raw.pair) ? raw.pair : 0));
    if (pr > .01 && cl.k === 7 && (cl.i === 17 || cl.i === 18)) u.col.set(pr >= .98 ? P.wrong : '#4b5059');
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
    // the chip's corner, a fixed point on the desk, in this die's own frame as it stands now (moved, turned, scaled)
    g.updateWorldMatrix(true, false);
    const w = g.worldToLocal(new THREE.Vector3(q.w[0] + u.home[0], q.w[1] + u.home[1], q.w[2] + u.home[2]));
    const end = w.clone().lerp(q.b, pk);
    q.r.position.copy(w); q.r.scale.set(1 / sc, Math.max(1e-4, w.distanceTo(end)), 1 / sc);
    q.r.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), end.clone().sub(w).normalize());
  }
  accent(u.dp1.grp, true);
  // flat: the solid die sinks into the paper while its drawing comes up through it
  const fk = Math.max(0, Math.min(1, Number.isFinite(ch.flat) ? ch.flat : 0));
  u.solid.scale.y = Math.max(.02, 1 - eio(fk) * .98); u.solid.visible = fk < .999;
  u.bp.visible = fk > .25;
  if (u.bp.visible) {
    u.bp.material.opacity = Math.max(0, Math.min(1, (fk - .25) / .5));
    const pats = (Array.isArray(p.patterns) && p.patterns.length ? p.patterns : ['10110010', '10011010']).map(String);
    const pv = Math.max(0, Math.min(pats.length - 1, Number.isFinite(ch.pat) ? ch.pat : 0)), bits = (ch.cells ?? 1) > .5 ? pats[Math.round(pv)] : '00000000';
    const v = (k) => { const x = ch[k]; return !Number.isFinite(x) || x < -.5 ? null : Math.round(x); };
    reink(u.bp, { bits, path: Math.round(Math.max(0, Math.min(3, ch.path ?? 0)) * 20) / 20, sub: (ch.op ?? 0) > .5, a: v('a'), b: v('b'), res: v('res'), dash: (ch.dash ?? 0) > .5, labels: (ch.labels ?? 1) > .5 });
  }
  if ((ch.focus ?? 0) > 0) dimRest(ch.focus);
}
