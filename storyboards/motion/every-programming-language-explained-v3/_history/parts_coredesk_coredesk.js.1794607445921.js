// ── coredesk: chapter 2's core desk round chapter 1's cascade ──
// Program counter, INSTRUCTIONS bank (sage, rows 100–105), DATA bank (charcoal, rows 500–507, row 503 the like
// count), control unit, registers R0–R3, the sage ALU lid over the cascade, the assembler, the instruction strip,
// the jump on rows 82–87 and the flat x86 control unit. Footprint 1000 × 650, centred, standing on y = 0.

const CD = {
  coral: P.coral || '#ff6a3d', teal: P.teal || '#2fd3b0',
  sage: P.sage || '#8fa58a', sageSide: P.sageSide || '#6f8569', sageDark: P.sageDark || '#5f7559',
  charcoal: P.charcoal || '#34373c', charcoalSide: P.charcoalSide || '#25272b',
  slate: P.slate || '#69757b', slateSide: P.slateSide || '#4f595e',
  brass: P.gold, cream: P.card, ink: P.ink,
};
const CDL = { IX: -370, DX: 350, BW: 220, IZ0: -275, DZ0: 35, NI: 7, ND: 8 };
const CDW = {
  I: [0b10010011, 0b01000001, 0b11000011, 0b00110000, 0b01110100, 0b00000000],
  J: [0b00100110, 0b10010101, 0b01011000, 0b11100001, 0b00011011, 0b10110100],
  X: 0b01101110,
  D: [0b00010110, 0b01100001, 0b00011100, 41, 0b10100000, 0b00001100, 0b01010101, 7],
};
const CDM = ['LDR R1, [503]', 'ADD R0, R1, #1', 'STR R0, [503]', 'CMP R0, #0', 'BNE 100', 'HALT'];
function __cdBit(v, j) { return (v >> (7 - j)) & 1; }
function __cdH(N, slot) { return 14 + (N - 1 - slot) * 14; }
function __cdPlace(B, row, slot) {
  row.g.position.z = B.z0 + slot * 30;
  const h = __cdH(B.N, slot);
  row.block.scale.y = Math.max(.001, h); row.label.position.y = h - 7;
  for (const c of row.cells) c.position.y = h;
  return h;
}
// a point along a chain of arcs (each leg a hop through the air), u 0 → 1 over all legs
function __cdAlong(pts, u, out) {
  const legs = pts.length - 1, e = Math.max(0, Math.min(1, u)) * legs, i = Math.min(legs - 1, Math.floor(e)), t = e - i;
  const A = pts[i], B = pts[i + 1], ap = Math.max(A[1], B[1]) + 70;
  const M = [(A[0] + B[0]) / 2, ap, (A[2] + B[2]) / 2], a = (1 - t) * (1 - t), b = 2 * (1 - t) * t, c = t * t;
  out.set(a * A[0] + b * M[0] + c * B[0], a * A[1] + b * M[1] + c * B[1], a * A[2] + b * M[2] + c * B[2]);
  return out;
}

function build(p, x) {
  const root = new THREE.Group(), U = {}, L = CDL;
  root.userData = U;
  const cellGeo = __shared('cdCell', () => new THREE.BoxGeometry(14, 7, 18).translate(0, 3.5, 0));
  const unitGeo = __shared('cdUnit', () => new THREE.BoxGeometry(L.BW, 1, 28).translate(0, .5, 0));
  // a print standing on a part's front face (facing +z)
  const face = (w, h, draw, state) => { const m = ink(w, h, draw, { state, ppu: 14, lit: false }); m.rotation.x = Math.PI / 2; return m; };
  const nameDraw = (fg) => (c, w, d, s) => {
    const S = s || {};
    txt(c, S.t || '', w / 2, d * .8, d * .74, { font: 'cond', col: S.tone === 'wrong' ? P.wrong : fg, align: 'center', max: w * .94 });
  };
  const ledDraw = (c, w, d, s) => {
    const S = s || {};
    c.fillStyle = CD.charcoalSide; rr(c, 0, 0, w, d, 2); c.fill();
    txt(c, S.t || '', w / 2, d * .76, d * .62, { font: 'mono', weight: 600, col: S.tone === 'wrong' ? P.wrong : S.tone === 'right' ? P.right : CD.coral, align: 'center' });
  };

  // ── memory banks: stepped rows of eight cells, row numbers on the front, a brass slider on the row being read
  const mkBank = (N, rows, z0, x0, col, fg, title, nameZ) => {
    const g = new THREE.Group(); g.position.x = x0;
    const B = { g, N, z0, rows: [] };
    for (let r = 0; r < rows; r++) {
      const rg = new THREE.Group();
      const block = new THREE.Mesh(unitGeo, mat(col));
      const label = face(34, 12, nameDraw(fg), { t: '' });
      label.position.set(-L.BW / 2 + 22, 0, 14.3);
      const cells = [];
      for (let j = 0; j < 8; j++) { const m = new THREE.Mesh(cellGeo, mat(CD.slate)); m.position.x = -50 + j * 20; cells.push(m); rg.add(m); }
      rg.add(block, label); g.add(rg);
      const row = { g: rg, block, label, cells };
      B.rows.push(row); __cdPlace(B, row, Math.min(r, N - 1));
    }
    B.slider = rbox(8, 16, 26, CD.brass, { r: 2 }); B.slider.position.x = L.BW / 2 + 5; g.add(B.slider);
    const nm = ink(L.BW - 40, 18, nameDraw(P.ink), { state: { t: title } }); nm.position.set(0, .1, nameZ); g.add(nm);
    root.add(g);
    return B;
  };
  U.I = mkBank(L.NI, 7, L.IZ0, L.IX, CD.sage, P.ink, 'INSTRUCTIONS', -62);
  U.D = mkBank(L.ND, 8, L.DZ0, L.DX, CD.charcoal, CD.cream, 'DATA', 290);
  for (let r = 0; r < 8; r++) reink(U.D.rows[r].label, { t: String(500 + r) });
  // row 503 written right (green) or wrong (red)
  const h3 = __cdH(L.ND, 3);
  U.okG = outline(176, 26, 3, { col: P.right, y: h3 + .4 }); U.okG.position.x = 20;
  U.okR = outline(176, 26, 3, { col: P.wrong, y: h3 + .4 }); U.okR.position.x = 20;
  U.D.rows[3].g.add(U.okG, U.okR);

  // ── program counter
  U.pc = new THREE.Group(); at(U.pc, -180, 0, -250);
  U.pc.add(rbox(100, 40, 70, CD.charcoal, { bevel: 2, side: CD.charcoalSide }));
  const pcName = printed(40, 24, 'PC', { color: CD.cream }); pcName.position.y = 40.2; U.pc.add(pcName); U.pcName = pcName;
  U.pcDisp = face(70, 22, ledDraw, { t: '100' }); U.pcDisp.position.set(0, 20, 35.3); U.pc.add(U.pcDisp);
  root.add(U.pc);

  // ── control unit: decoder cells on a sage top, a clock lamp
  U.cu = new THREE.Group(); at(U.cu, 20, 0, -250);
  U.cu.add(rbox(220, 44, 80, CD.charcoal, { bevel: 2, side: CD.charcoalSide }));
  const top = rbox(200, 4, 60, CD.sage, { r: 3 }); top.position.y = 44; U.cu.add(top);
  U.cuCells = [];
  for (let j = 0; j < 8; j++) { const m = new THREE.Mesh(cellGeo, mat(CD.slate)); m.position.set(-70 + j * 20, 48, -4); U.cuCells.push(m); U.cu.add(m); }
  U.clock = new THREE.Mesh(__shared('cdClock', () => new THREE.CylinderGeometry(4, 4, 3, 12).translate(0, 1.5, 0)), glow(CD.coral));
  U.clock.position.set(88, 48, 20); U.cu.add(U.clock);
  const cuName = face(150, 14, nameDraw(CD.cream), { t: 'CONTROL UNIT' }); cuName.position.set(0, 24, 40.3); U.cu.add(cuName);
  root.add(U.cu);

  // ── registers R0–R3
  U.regZ = [-230, -175, -120, -65];
  U.regs = U.regZ.map((z, k) => {
    const g = new THREE.Group(); at(g, 300, 0, z);
    g.add(rbox(170, 40, 40, CD.slate, { bevel: 2, side: CD.slateSide }));
    const cells = [];
    for (let j = 0; j < 8; j++) { const m = new THREE.Mesh(cellGeo, mat(CD.slate)); m.scale.set(.85, 1, .8); m.position.set(-56 + j * 16, 40, 0); cells.push(m); g.add(m); }
    const nm = face(30, 16, nameDraw(CD.cream), { t: 'R' + k }); nm.position.set(-60, 20, 20.3); g.add(nm);
    const disp = face(64, 22, ledDraw, { t: '0' }); disp.position.set(40, 20, 20.3); g.add(disp);
    root.add(g);
    return { g, cells, disp };
  });

  // ── buses: ink on the paper, pin to pin, 45° turns, none crossing
  U.buses = [
    [[-230, -250], [-260, -250]],
    [[-130, -250], [-90, -250]],
    [[-260, -140], [-120, -140], [-90, -170], [-90, -210]],
    [[130, -270], [410, -270], [480, -200], [480, 125], [460, 125]],
    [[350, 21], [350, -45]],
    [[215, -120], [185, -90], [185, -40], [150, -10]],
  ].map(pts => { const b = inkLine(pts, { width: 1.6, end: 'dot', col: P.inkSoft }); root.add(b.group); return b; });

  // ── the ALU lid over the cascade
  U.lid = new THREE.Group();
  U.lid.add(rbox(300, 70, 200, CD.sage, { bevel: 3, side: CD.sageSide }));
  U.aluPrint = printed(140, 50, 'ALU', { color: CD.ink }); U.aluPrint.position.y = 70.2; U.lid.add(U.aluPrint);
  U.aluRing = outline(286, 186, 3, { col: CD.coral, y: 70.5 }); U.lid.add(U.aluRing);
  root.add(U.lid);

  // ── the like's travel: anchors and the nine legs
  const aI = (i) => [L.IX + 20, __cdH(L.NI, i) + 10, L.IZ0 + i * 30];
  const aD = (j) => [L.DX + 20, __cdH(L.ND, j) + 10, L.DZ0 + j * 30];
  const PC = [-180, 44, -250], CU = [20, 52, -250], ALU = [0, 76, 0], R = (k) => [300, 44, U.regZ[k]];
  U.paths = [null, [PC, aI(0), CU], [CU, aD(3)], [aD(3), R(1)], [PC, aI(1), CU], [R(1), ALU], [ALU, R(0)], [PC, aI(2), CU], [CU, aD(3)], [R(0), aD(3)]];
  U.pathsBad = U.paths.slice(); U.pathsBad[2] = [CU, aD(7)]; U.pathsBad[3] = [aD(7), R(1)];
  U.dot = likeDot(6); U.dot.visible = false; root.add(U.dot);
  U.v = new THREE.Vector3();

  // ── the assembler: words in, cells out
  U.asm = { g: new THREE.Group() }; at(U.asm.g, -370, 0, 80);
  U.asm.g.add(rbox(160, 70, 100, CD.sage, { bevel: 3, side: CD.sageSide }));
  const hop = box(70, 24, 40, CD.sageDark); hop.position.set(0, 70, -10); U.asm.g.add(hop);
  const slot = box(56, 1, 8, CD.charcoal); slot.position.set(0, 94, -10); U.asm.g.add(slot);
  const mouth = box(120, 10, 2, CD.charcoal); mouth.position.set(0, 45, -51); U.asm.g.add(mouth);
  const asmName = face(130, 14, nameDraw(P.ink), { t: 'ASSEMBLER' }); asmName.position.set(0, 40, 50.3); U.asm.g.add(asmName);
  U.asm.card = card(96, 26, (c, w, d) => txt(c, CDM[1], w / 2, d * .66, 11, { font: 'mono', col: P.ink, align: 'center', max: w - 8 }));
  U.asm.card.position.set(0, 70.1, 28); U.asm.g.add(U.asm.card);
  root.add(U.asm.g);
  U.carrier = new THREE.Group();
  U.carrier.add(rbox(176, 6, 24, CD.sage, { r: 3, side: CD.sageSide }));
  U.carCells = new THREE.Group();
  for (let j = 0; j < 8; j++) { const m = new THREE.Mesh(cellGeo, mat(__cdBit(CDW.I[1], j) ? CD.coral : CD.slate)); m.position.set(-70 + j * 20, 6, 0); U.carCells.add(m); }
  U.carrier.add(U.carCells); U.carrier.visible = false; root.add(U.carrier);

  // ── the strip of instructions
  U.strip = card(170, 180, (c, w, d, s) => {
    const S = s || { L: 0, W: 0, H: -1 };
    for (let i = 0; i < 6; i++) {
      const y = 14 + i * 27;
      c.strokeStyle = P.grid5; c.lineWidth = .4; c.beginPath(); c.moveTo(6, y + 13); c.lineTo(w - 6, y + 13); c.stroke();
      txt(c, String(100 + i), 10, y + 6, 9, { font: 'mono', col: P.inkSoft });
      if (i < S.W) txt(c, CDM[i], 34, y + 6, 10.5, { font: 'mono', weight: 600, col: P.ink, max: 76 });
      if (i < S.L) for (let j = 0; j < 8; j++) { c.fillStyle = __cdBit(CDW.I[i], j) ? CD.coral : CD.slate; c.fillRect(112 + j * 7, y - 4, 5.6, 12); }
      if (S.H === i) { c.fillStyle = CD.coral; c.beginPath(); c.moveTo(2, y - 3); c.lineTo(8, y + 2); c.lineTo(2, y + 7); c.closePath(); c.fill(); }
    }
  }, { state: { L: 0, W: 0, H: -1 } });
  U.strip.position.set(-195, 0, 200); U.strip.visible = false; root.add(U.strip);

  // ── the jump on rows 82–87, and the knots of jumps
  const end = L.IX + L.BW / 2 + 4, hI = (i) => __cdH(L.NI, i), zI = (i) => L.IZ0 + i * 30;
  const coneGeo = __shared('cdCone', () => new THREE.ConeGeometry(5, 12, 8).translate(0, -6, 0));
  const mkArrow = (a, b, out, lift, col, rad) => {
    const A = new THREE.Vector3(end, hI(a) + 4, zI(a)), B = new THREE.Vector3(end, hI(b) + 4, zI(b));
    const curve = new THREE.CubicBezierCurve3(A, new THREE.Vector3(out, A.y + lift, A.z + (B.z - A.z) * .2), new THREE.Vector3(out, B.y + lift, A.z + (B.z - A.z) * .8), B);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, rad, 6, false), mat(col));
    const cone = new THREE.Mesh(coneGeo, mat(col)); cone.position.copy(B);
    cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), curve.getTangent(1).normalize());
    tube.geometry.setDrawRange(0, 0); tube.visible = cone.visible = false;
    root.add(tube, cone);
    return { tube, cone, n: 48 * 6 * 6 };
  };
  U.jump = mkArrow(5, 2, -205, 55, CD.coral, 2.4);
  const kr = rng(11);
  U.knots = [[4, 0], [1, 5], [3, 1]].map(([a, b]) => mkArrow(a, b, -190 + kr() * 35, 60 + kr() * 70, P.ink, 1.8));

  // ── the flat x86 control unit
  U.x86 = card(180, 120, (c, w, d, s) => {
    const S = s || {};
    txt(c, 'x86', 8, 18, 15, { font: 'cond', col: P.ink });
    txt(c, 'CONTROL UNIT', w - 8, 17, 9, { font: 'cond', col: P.inkSoft, align: 'right' });
    for (let j = 0; j < 8; j++) {
      c.fillStyle = S.in && __cdBit(CDW.I[0], j) ? CD.coral : CD.slate; c.fillRect(34 + j * 14, 26, 11, 11);
    }
    c.strokeStyle = P.ink; c.lineWidth = 1; c.beginPath(); c.moveTo(w / 2, 40); c.lineTo(w / 2, 50); c.stroke();
    c.fillStyle = CD.slate; rr(c, 34, 50, 112, 18, 3); c.fill();
    txt(c, 'DECODE', w / 2, 63, 10, { font: 'cond', col: CD.cream, align: 'center' });
    c.beginPath(); c.moveTo(w / 2, 68); c.lineTo(w / 2, 76); c.stroke();
    const nr = rng(7);
    for (let r = 0; r < 3; r++) for (let j = 0; j < 8; j++) {
      const on = nr() < .5;
      c.fillStyle = S.noise ? (on ? P.wrong : P.wrongSoft) : P.cardSide;
      c.fillRect(34 + j * 14, 78 + r * 12, 11, 9);
    }
  }, { state: { in: false, noise: false } });
  U.x86.position.set(50, 0, 235); U.x86.visible = false; root.add(U.x86);
  U.xdots = [0, 1, 2].map(() => { const d = likeDot(5); d.visible = false; root.add(d); return d; });
  U.xA = aI(0); U.xB = [50, 8, 235];

  return root;
}

function update(obj, p, ch, x) {
  const U = obj.userData, L = CDL;
  const g = (k, d) => (ch && ch[k] != null ? ch[k] : d);
  const mem = g('mem', 1), core = g('core', 1), lid = g('lid', 1);
  let s = g('step', 0); const run = g('run', 0);
  if (s <= 0 && run > 0) s = Math.min(10, run * 3 + (run >= 3 ? 1 : 0));
  s = Math.max(0, Math.min(10, s));
  const bad = g('bad', 0) > .5, jv = g('jview', 0) > .5, ins = eio(g('insert', 0)), asm = g('asm', 0), stamp = g('stamp', 0);
  const C = (v) => Math.max(0, Math.min(1, v));

  rise(U.I.g, mem); rise(U.D.g, mem);
  rise(U.pc, core); rise(U.cu, core); for (const r of U.regs) rise(r.g, core);
  for (const b of U.buses) b.draw(core);
  settle(U.lid, lid, 260);

  // ── INSTRUCTIONS
  const ldr = bad ? (CDW.I[0] ^ 4) : CDW.I[0];
  const empty101 = !jv && asm > 0 && stamp < .72;
  for (let r = 0; r < 7; r++) {
    const row = U.I.rows[r];
    let slot;
    if (r === 6) { row.g.visible = ins > .001; row.g.scale.setScalar(Math.max(.001, ins)); slot = 1; }
    else slot = r < 1 ? r : r + ins;
    __cdPlace(U.I, row, slot);
    const word = r === 6 ? CDW.X : jv ? CDW.J[r] : r === 0 ? ldr : CDW.I[r];
    const empty = r === 1 && empty101;
    for (let j = 0; j < 8; j++) {
      const on = !empty && __cdBit(word, j), c = row.cells[j];
      c.material = (r === 0 && !jv && bad && j === 5) ? mat(P.wrong) : mat(on ? CD.coral : CD.slate);
      c.scale.y = on ? 1 : .55;
    }
    const sh = ins > .5;
    const n = jv ? (sh ? (r === 0 ? 82 : r === 6 ? 83 : 83 + r) : 82 + r) : (sh ? (r === 0 ? 100 : r === 6 ? 101 : 101 + r) : 100 + r);
    reink(row.label, { t: String(n) });
  }
  const sp = s <= 3 ? 0 : s < 4 ? s - 3 : s <= 6 ? 1 : s < 7 ? 1 + (s - 6) : s <= 9 ? 2 : s < 10 ? 2 + (s - 9) : 3;
  U.I.slider.position.set(L.BW / 2 + 5, __cdH(L.NI, sp) - 8, L.IZ0 + sp * 30);

  // ── values
  const v41 = bad ? CDW.D[7] : 41, R1 = s >= 3 ? v41 : 0, R0 = s >= 6 ? R1 + 1 : 0, r503 = s >= 9.5 ? R0 : 41;
  for (let r = 0; r < 8; r++) {
    const row = U.D.rows[r], word = r === 3 ? r503 : CDW.D[r], badRow = r === 3 && bad && s >= 9.5;
    for (let j = 0; j < 8; j++) {
      const on = __cdBit(word, j), c = row.cells[j];
      c.material = mat(on ? (badRow ? P.wrong : CD.coral) : CD.slate); c.scale.y = on ? 1 : .55;
    }
  }
  U.okG.visible = s >= 10 && !bad; U.okR.visible = s >= 10 && bad;
  let td = 3;
  if (bad) { if (s > 1 && s <= 7) td = 3 + 4 * C(s - 1); else if (s > 7) td = 7 - 4 * C(s - 7); }
  U.D.slider.position.set(L.BW / 2 + 5, __cdH(L.ND, td) - 8, L.DZ0 + td * 30);

  const vals = [R0, R1, 12, 5];
  U.regs.forEach((rg, k) => {
    const v = vals[k], wrong = bad && ((k === 0 && s >= 6) || (k === 1 && s >= 3));
    for (let j = 0; j < 8; j++) { const on = __cdBit(v & 255, j); rg.cells[j].material = mat(on ? (wrong ? P.wrong : CD.coral) : CD.slate); rg.cells[j].scale.y = on ? 1 : .55; }
    reink(rg.disp, { t: String(v), tone: wrong ? 'wrong' : '' });
  });

  // ── control unit, PC, ALU
  const ci = s >= 1 && s < 10 ? Math.floor((s - 1) / 3) : -1, cw = ci < 0 ? 0 : ci === 0 ? ldr : CDW.I[ci];
  for (let j = 0; j < 8; j++) {
    const on = __cdBit(cw, j), c = U.cuCells[j];
    c.material = (ci === 0 && bad && j === 5) ? mat(P.wrong) : mat(on ? CD.coral : CD.slate); c.scale.y = on ? 1 : .55;
  }
  U.clock.scale.setScalar(.6 + .4 * Math.abs(Math.sin(((x && x.t) || 0) * 3)));
  reink(U.pcDisp, { t: String(100 + (s < 4 ? 0 : s < 7 ? 1 : s < 10 ? 2 : 3)) });
  reprint(U.pcName); reprint(U.aluPrint);
  U.aluRing.visible = s > 4 && s <= 6;

  // ── the like's dot
  const fl = Math.floor(s), f = s - fl, n = fl + 1;
  if (f > 1e-4 && n <= 9 && core > .5 && mem > .5) {
    __cdAlong((bad ? U.pathsBad : U.paths)[n], f, U.v);
    U.dot.position.copy(U.v); U.dot.visible = true;
  } else U.dot.visible = false;

  // ── assembler
  rise(U.asm.g, asm);
  U.asm.card.visible = asm > .001 && stamp < .15;
  U.asm.card.position.z = 28 - eio(stamp / .15) * 38;
  const carOn = asm > .001 && stamp > .15 && stamp < .995;
  U.carrier.visible = carOn;
  if (carOn) {
    const top = __cdH(L.NI, 1) + 8, zr = L.IZ0 + 30;
    let y, z;
    if (stamp < .3) { y = 40 + eio((stamp - .15) / .15) * 110; z = 30; }
    else if (stamp < .6) { y = 150; z = 30 + (zr - 30) * eio((stamp - .3) / .3); }
    else if (stamp < .72) { y = 150 - (150 - top) * eio((stamp - .6) / .12); z = zr; }
    else { const k = eio((stamp - .72) / .28); y = top + (150 - top) * Math.min(1, k * 2); z = zr + (30 - zr) * k; }
    U.carrier.position.set(L.IX + 20, y, z);
    U.carCells.visible = stamp < .72;
  }

  // ── the strip
  const st = g('strip', 0);
  grow(U.strip, st);
  if (U.strip.visible) {
    const hand = g('hand', 0);
    reink(U.strip.userData.print, { L: Math.ceil(C(g('mc', 0)) * 6), W: Math.ceil(C(g('words', 0)) * 6), H: hand > 0 ? Math.min(5, Math.floor(hand * 6)) : -1 });
  }

  // ── the jump and the knots
  const drawArrow = (A, k, col) => {
    const e = C(k);
    A.tube.visible = e > 0; A.tube.geometry.setDrawRange(0, Math.round(e * 48) * 36);
    A.cone.visible = e > .98;
    if (col) A.tube.material = A.cone.material = mat(col);
  };
  drawArrow(U.jump, g('jump', 0), g('wrong', 0) > .5 ? P.wrong : CD.coral);
  const kn = g('knots', 0);
  U.knots.forEach((A, i) => drawArrow(A, (kn - i * .2) / .6));

  // ── the x86 control unit
  const xf = g('xfer', 0);
  grow(U.x86, g('fam', 0));
  if (U.x86.visible) reink(U.x86.userData.print, { in: xf > .45, noise: xf > .8 });
  U.xdots.forEach((d, i) => {
    const u = (xf / .6 - i * .15) / .7;
    d.visible = U.x86.visible && u > 0 && u < 1;
    if (d.visible) d.position.copy(__cdAlong([U.xA, U.xB], u, U.v));
  });
}
