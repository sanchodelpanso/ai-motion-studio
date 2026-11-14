// Chapter 2: memory and the processor, drawn to be read with the sound off (creator, 2026-11-14; comments 202–213).
// It opens on a blue circuit board after the creator's memory-module picture (comment 202): four matte black memory chips
// in a block, tiny parts with silver ends, gold contact fingers along the near edge, gold-ringed holes, and the processor
// beside them. The memory chips slide off sideways and the memory opens into ONE linear memory, addresses 0x00 … 0x0F in
// hex: PROGRAM at the top (0x00 …), free rows, DATA at the bottom (0x0C …), where 0x0D is the variable $likes = 41. The
// processor opens sideways (its lid slides off, the die rises) and the die grows into a block diagram as the textbooks
// draw it: CONTROL UNIT (PC, INSTRUCTION REGISTER, DECODER with its opcode table), REGISTERS R0–R3, and the ALU
// (chapter 1's gate cascade, its own node `gates`, set into the slot left for it), wired inside on the die. The ADDRESS
// and DATA buses run on the paper into a rail along the memory's edge, where an address finds its own row.
//
// An instruction is 8 cells: 2 opcode, 2 register (R0–R3), 4 address or number. The opcodes are picked so that none is
// the number of the row it sits in (comment 206: LOAD in row 0x00 as "00" read as if the row were the code): LOAD ●○,
// ADD ●●, STORE ○●, JUMP ○○, drawn in the opcode table as cells, never as digits.
// 0x00 LOAD R1 ← 0x0D, 0x01 ADD R1 + 1, 0x02 STORE R1 → 0x0D.
//
// Everything that moves rides a wire and lights it as it goes (comments 208–212): an address rides the address bus and
// the rail to its row (0x0D goes down to DATA, never into PROGRAM); a row's cells ride as dots up the rail and along the
// data bus; a value rides the data bus the same way an address rides the address bus. Inside the CPU the ADD lap is
// bits, not number blocks: 41's cells run from R1 along a wire into the ALU's input A, the instruction's 1 runs down from
// the decoder into B, and 42's cells run from RESULT along the return wire back into R1 (R1 keeps 41 until 42 lands).
//
// Channels: memhi, cpuhi (a chip rings), mopen (the memory chips slide off and the memory opens), copen (the processor's
// lid slides off, the die rises and becomes the diagram; over its last half the board thins and fades into the paper
// under the two parts), step 0 → 18 (three laps of six: 0 PC's address rides to its row, 1 the row's cells ride to the
// IR, 2 the decoder splits the fields, 3 the instruction's address rides to its row, or the operands ride into the ALU,
// 4 the value rides the data bus, or the result rides back to R1, 5 the result stays ringed and, from its half, PC steps
// on), mc (the PROGRAM rows ring as one block), many (PROGRAM runs on: the free rows fill with instructions and the list
// grows out toward the viewer, pushing DATA along below it, PC racing), phone (unused: no phone card, comment 213).
//
// Nothing filled is printed under a raised block (the look's prints are pulled toward the camera and would scratch
// it), and no thin slab lies on another face (they would flicker at this distance): the memory's plate is made of
// blocks side by side, each its own colour all the way down (head, PROGRAM sage, the free rows, DATA charcoal, foot);
// the instruction register's dark pane is a block the cells stand on; the free rows are quiet pale squares in the
// print, not blocks.
const __mK = { ON: '#e07a5c', OFF: '#7d8895', SAGE: '#86937a', SAGES: '#5f6854', CH: '#3b4046', CHS: '#272b30', CREAM: '#f4ecd8', CREAMS: '#d9ccad', WIN: '#fbf6ea', GOLD: '#c9a24e', GOLDS: '#a2803a', RED: '#d0402c', GRN: '#3f9a5a', LED: '#ff6a3d', PALE: '#f2b9a2', INK: '#26282c', SOFT: '#6b6f74', MEM: '#d3ccba', MEMS: '#b3ab97', SLATE: '#5b6b7a',
  PCB: '#4a69bd', PCBS: '#33509a', TRACE: '#6a88d3', PAD: '#d8b866', HOLE: '#efe6d1', CHIP: '#28292c', CHIPS: '#18191b', SMDR: '#2b2d31', SMDC: '#c4a374', SMDE: '#c9cdd2', BUS: '#b9a26a',
  SUB: '#20262a', SUBS: '#14181b', LID: '#1b1d21', LIDS: '#101114', DIE: '#33393c', DIES: '#24292b', SILK: '#eef1f8', BAND: '#8e9a82', IRW: '#2f3438' };
const __mN = 16, __mNX = 90, __mRP = 34, __mNUM = 30;
const __mBITS = ['10011101', '11010001', '01011101', '10101110', '00000000', '00000000', '00000000', '00000000', '00000000', '00000000', '00000000', '00000000', '00000111', '00101001', '01011000', '00000000'];
const __m41 = '00101001', __m42 = '00101010', __m1 = '00000001', __mLIKES = 13;
const __mOPS = [['LOAD', 'R1', '0x0D'], ['ADD', 'R1', '1'], ['STORE', 'R1', '0x0D']];
const __mOPC = [['10', 'LOAD'], ['11', 'ADD'], ['01', 'STORE'], ['00', 'JUMP']];
const __mHEX = (n, w) => '0x' + n.toString(16).toUpperCase().padStart(w || 2, '0');
// memory: plate x -640 … -120, rows from z -300; columns: region strip -640…-600, address -600…-500, cells, var -262…-150
const __mMX = (j) => -476 + j * 28, __mMZ = (i) => -300 + i * __mRP;
const __mMEM = { x0: -640, x1: -120, z0: -356, z1: 235 };
// the plate's blocks along z: head -356 … -317, PROGRAM -317 … -181 (rows 0–3), free -181 … 91 (rows 4–11), DATA 91 … 227 (rows 12–15), foot 227 … 235
const __mZP = -317, __mZF = -181, __mZD = 91, __mBD = 4 * __mRP, __mPH = 4;
// a block of the plate: a box with no face where the next block touches it (far: its -z end shows, near: its +z end shows),
// so two blocks side by side are one flat face with no seam for the look to ink
function __mBlock(w, h, d, top, side, far, near) {
  const g = new THREE.BoxGeometry(w, h, d); g.translate(0, h / 2, 0);
  const idx = Array.from(g.index.array), keep = [];
  g.clearGroups();
  for (let f = 0; f < 6; f++) {
    if ((f === 4 && !near) || (f === 5 && !far)) continue;
    g.addGroup(keep.length, 6, f === 2 || f === 3 ? 1 : 0); keep.push(...idx.slice(f * 6, f * 6 + 6));
  }
  g.setIndex(keep);
  return new THREE.Mesh(g, [mat(side || top), mat(top)]);
}
// CPU: plate x 0 … 600, z -290 … 220; control unit x 20 … 600, z -270 … -70; registers x 20 … 260, z -40 … 200; ALU slot centre (430, 75)
const __mCPU = { x0: 0, x1: 600, z0: -290, z1: 220 };
const __mCU = { x0: 20, z0: -270, w: 580, d: 200 };
const __mIRX = (j) => __mCU.x0 + 165 + j * 32, __mIRZ = __mCU.z0 + 80;
const __mRG = { x0: 20, z0: -40, w: 240, d: 240 }, __mRZ = (i) => __mRG.z0 + 50 + i * 50;
const __mALU = [430, 0, 75];
// the buses: address at z -230, data at z -55, both from the rail along the memory's edge (x -104) to the CPU
const __mBUSA = -230, __mBUSD = -55, __mRX = -104;
const __mFIELD = [[0, 2, '#e07a5c'], [2, 4, '#c9a24e'], [4, 8, '#6d8396']];
function __mC(v) { return Math.max(0, Math.min(1, v)); }
function __mW(v, a, b) { return __mC((v - a) / (b - a)); }
function __mE(k) { const t = __mC(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function __mLerp(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
function __mPoly(pts) { let L = 0; const seg = []; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); seg.push([L, l, a, b]); L += l; } return (k) => { const u = __mC(k) * L; for (const [s0, l, a, b] of seg) if (u <= s0 + l + 1e-6) return __mLerp(a, b, l ? (u - s0) / l : 1); return pts[pts.length - 1].slice(); }; }
// a ride along a path T: its segment lengths, the point at a distance along it (with its segment and fraction), and the
// trail R (the wire under it, corner for corner) lit up to the matching point
function __mSeg(T) { const lens = []; let L = 0; for (let i = 1; i < T.length; i++) { const a = T[i - 1], b = T[i], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); lens.push(l); L += l; } return { lens, L }; }
function __mFind(T, S, u) {
  u = Math.max(0, Math.min(S.L, u)); let i = 0;
  while (i < S.lens.length - 1 && u > S.lens[i]) { u -= S.lens[i]; i++; }
  const f = S.lens[i] > 1e-6 ? __mC(u / S.lens[i]) : 1;
  return { p: __mLerp(T[i], T[i + 1], f), i, f };
}
function __mLight(pool, R, at) {
  pool.forEach((m, j) => {
    if (!at || j > at.i || j >= R.length - 1) { m.visible = false; return; }
    const A = R[j], B = j < at.i ? R[j + 1] : __mLerp(R[j], R[j + 1], at.f);
    const d = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]); m.visible = d > .5; if (m.visible) __mSetRod(m, A, B);
  });
}
function __mCell() { return __shared('mcell', () => rbox(22, 5, 22, __mK.OFF, { r: 2, bevel: .6 }).geometry); }
// a row being read or written: a coral frame round its address and cells, clear of the cells and of the rail
function __mRowRing(c, x, z, w) {
  c.beginPath(); c.roundRect(x, z - 16, w, 32, 5); c.lineWidth = 3.5; c.strokeStyle = __mK.LED; c.stroke();
}
// ── the memory's top print, rows 0x00 … 0x0B (origin at x -638, z -354): names, addresses, the free rows ──
function __mMemDraw(c, W, H, s) {
  const K = __mK; s = s || {}; const X = (x) => x + 638, Z = (z) => z + 354, prog = s.prog || 4;
  txt(c, 'MEMORY', X(-600), Z(-336), 15, { font: 'cond', weight: 800, col: K.INK, base: 'middle', track: .2 });
  c.save(); c.translate(X(-620), Z((__mMZ(0) + __mMZ(3)) / 2)); c.rotate(-Math.PI / 2); txt(c, 'PROGRAM', 0, 1, 14, { font: 'cond', weight: 800, col: K.INK, align: 'center', base: 'middle', track: .2 }); c.restore();
  for (let i = 0; i < 12; i++) {
    const z = Z(__mMZ(i));
    if (s.act === i) __mRowRing(c, X(-602), z, 455);
    txt(c, __mHEX(i), X(-550), z + 1, 21, { font: 'mono', weight: 700, col: i < prog ? K.INK : K.SOFT, align: 'center', base: 'middle' });
    if (i >= prog) {
      // a free row: eight quiet squares, pale, with a thin edge
      c.fillStyle = 'rgba(38,40,44,0.04)'; c.strokeStyle = 'rgba(38,40,44,0.17)'; c.lineWidth = 1;
      for (let j = 0; j < 8; j++) { c.beginPath(); c.roundRect(X(__mMX(j)) - 10, z - 10, 20, 20, 3); c.fill(); c.stroke(); }
    }
    if (i < 4 && s.done > i) { c.strokeStyle = K.GRN; c.lineWidth = 4; c.beginPath(); c.moveTo(X(-236), z); c.lineTo(X(-229), z + 7); c.lineTo(X(-216), z - 8); c.stroke(); }
  }
  if (s.mc) { c.lineWidth = 5; c.strokeStyle = K.LED; c.beginPath(); c.roundRect(X(-638), Z(__mMZ(0) - 18), W - 4, 4 * __mRP + 2, 7); c.stroke(); }
}
// ── the DATA block's print (origin at x -638, the block's far edge + 1): its name, its addresses, the variable $likes ──
function __mDataDraw(c, W, H, s) {
  const K = __mK; s = s || {}; const X = (x) => x + 638, base = s.base || 12;
  c.save(); c.translate(X(-620), H / 2); c.rotate(-Math.PI / 2); txt(c, 'DATA', 0, 1, 14, { font: 'cond', weight: 800, col: K.CREAM, align: 'center', base: 'middle', track: .2 }); c.restore();
  for (let k = 0; k < 4; k++) {
    const z = 16 + k * __mRP;
    if (s.mark && k === __mLIKES - 12) __mRowRing(c, X(-602), z, 455);
    txt(c, __mHEX(base + k), X(-550), z + 1, 21, { font: 'mono', weight: 700, col: K.CREAM, align: 'center', base: 'middle' });
  }
  // the variable as code reads it (comment 205): $likes = 41, its value coral while it changes
  const z = 16 + (__mLIKES - 12) * __mRP, hot = !!s.pulse;
  const w = txt(c, '$likes = ', X(-264), z + 1, 16, { font: 'mono', weight: 700, col: K.CREAM, base: 'middle' });
  txt(c, s.val || '41', X(-264) + w, z + 1, 16, { font: 'mono', weight: 700, col: hot ? K.LED : K.CREAM, base: 'middle' });
}
// ── the control unit's top print (origin at its far-left corner) ──
function __mCUDraw(c, W, H, s) {
  const K = __mK; s = s || {};
  txt(c, 'CONTROL UNIT', 12, 18, 15, { font: 'cond', weight: 800, col: K.INK, base: 'middle', track: .18 });
  txt(c, 'PROGRAM COUNTER', 15, 40, 11, { font: 'cond', weight: 800, col: K.INK, base: 'middle', track: .1 });
  c.beginPath(); c.roundRect(15, 48, 115, 62, 6); c.fillStyle = K.WIN; c.fill(); if (s.hot === 'pc') { c.lineWidth = 4; c.strokeStyle = K.LED; c.stroke(); }
  if (s.pc) txt(c, s.pc, 72, 80, s.pc.length > 4 ? 24 : 32, { font: 'mono', weight: 700, col: K.INK, align: 'center', base: 'middle' });
  txt(c, 'INSTRUCTION REGISTER', 148, 40, 11, { font: 'cond', weight: 800, col: K.INK, base: 'middle', track: .1 });
  // the register's dark pane is a block under its cells; the print only rings it
  if (s.hot === 'ir') { c.beginPath(); c.roundRect(144, 44, 274, 70, 8); c.lineWidth = 4; c.strokeStyle = K.LED; c.stroke(); }
  txt(c, 'DECODER', 148, 124, 11, { font: 'cond', weight: 800, col: K.INK, base: 'middle', track: .1 });
  c.beginPath(); c.roundRect(148, 132, 266, 58, 6); c.fillStyle = K.WIN; c.fill(); if (s.hot === 'dec') { c.lineWidth = 4; c.strokeStyle = K.LED; c.stroke(); }
  const f = s.fields || [];
  __mFIELD.forEach(([a, b, col], k) => {
    if (!f[k]) return;
    const x0 = 165 + a * 32 - 13, x1 = 165 + (b - 1) * 32 + 13, cx = (x0 + x1) / 2;
    c.strokeStyle = col; c.lineWidth = 3.5; c.beginPath(); c.moveTo(x0, 114); c.lineTo(x0, 120); c.lineTo(x1, 120); c.lineTo(x1, 114); c.stroke();
    c.beginPath(); c.roundRect(x0, 138, x1 - x0, 46, 5); c.fillStyle = col; c.globalAlpha = .2; c.fill(); c.globalAlpha = 1; c.lineWidth = s.src === k ? 4 : 2; c.strokeStyle = s.src === k ? K.LED : col; c.stroke();
    txt(c, f[k], cx, 162, 24, { font: 'mono', weight: 700, col: K.INK, align: 'center', base: 'middle', max: x1 - x0 - 6 });
  });
  // the opcode table: each code as the two cells it is in the register, never as digits
  txt(c, 'OPCODES', 440, 40, 11, { font: 'cond', weight: 800, col: K.INK, base: 'middle', track: .1 });
  c.beginPath(); c.roundRect(436, 48, 132, 142, 6); c.fillStyle = K.WIN; c.fill();
  __mOPC.forEach(([b, w], i) => {
    const y = 66 + i * 34, on = s.op === i;
    if (on) { c.beginPath(); c.roundRect(440, y - 15, 124, 30, 5); c.fillStyle = 'rgba(224,122,92,0.28)'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = K.ON; c.stroke(); }
    for (let j = 0; j < 2; j++) { c.beginPath(); c.roundRect(448 + j * 18, y - 7, 14, 14, 3); c.fillStyle = b[j] === '1' ? K.ON : K.OFF; c.fill(); }
    txt(c, w, 490, y + 1, 19, { font: 'cond', weight: 800, col: K.INK, base: 'middle', track: .06 });
  });
}
function __mRegDraw(c, W, H, s) {
  const K = __mK; s = s || {};
  txt(c, 'REGISTERS', 12, 18, 15, { font: 'cond', weight: 800, col: K.CREAM, base: 'middle', track: .18 });
  for (let i = 0; i < 4; i++) {
    const y = 50 + i * 50, hot = s.hot === i;
    txt(c, 'R' + i, 30, y + 1, 22, { font: 'mono', weight: 700, col: K.CREAM, align: 'center', base: 'middle' });
    c.beginPath(); c.roundRect(62, y - 19, 162, 38, 6); c.fillStyle = i === 1 ? K.WIN : '#565c63'; c.fill(); if (hot) { c.lineWidth = 4; c.strokeStyle = K.LED; c.stroke(); }
    const v = (s.v || [])[i]; if (v !== '' && v != null) txt(c, v, 143, y + 2, 28, { font: 'mono', weight: 700, col: i === 1 ? (hot ? K.LED : K.INK) : '#aeb3b8', align: 'center', base: 'middle' });
  }
}
function __mCPUDraw(c, W, H) {
  const K = __mK, X = (x) => x - __mCPU.x0, Z = (z) => z - __mCPU.z0;
  txt(c, 'CPU', W - 18, H - 18, 22, { font: 'cond', weight: 800, col: K.CREAMS, align: 'right', base: 'middle', track: .25 });
  // the ALU's name above its block, clear of the input tags and of the wires (comment 211)
  txt(c, 'ALU', X(334), Z(-22), 16, { font: 'cond', weight: 800, col: K.CREAMS, align: 'center', base: 'middle', track: .25 });
}
// the buses' names on the paper, each just below its bus and right of the rail, never under a wire (comments 203, 204)
function __mPaperDraw(c) {
  const K = __mK;
  txt(c, 'ADDRESS BUS', 30, 58, 12, { font: 'cond', weight: 800, col: K.SOFT, base: 'middle', track: .06 });
  txt(c, 'DATA BUS', 30, 226, 12, { font: 'cond', weight: 800, col: K.SOFT, base: 'middle', track: .06 });
}
function __mTokDraw(c, W, H, s) { if (s) txt(c, s, W / 2, H / 2 + 1, s.length > 3 ? 25 : 32, { font: 'mono', weight: 700, col: __mK.INK, align: 'center', base: 'middle' }); }
function __mRod(col, r) { const m = new THREE.Mesh(__shared('mrod' + (r || 1.3), () => new THREE.CylinderGeometry(r || 1.3, r || 1.3, 1, 6).translate(0, .5, 0)), glow(col)); m.userData.flat = true; return m; }
function __mSetRod(m, A, B) {
  const L = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]) || 1e-4;
  m.position.set(A[0], A[1], A[2]); m.scale.set(1, L, 1);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3((B[0] - A[0]) / L, (B[1] - A[1]) / L, (B[2] - A[2]) / L));
}
function __mLine(g, pts, col, r) { const rods = []; for (let i = 1; i < pts.length; i++) { const m = __mRod(col, r); __mSetRod(m, pts[i - 1], pts[i]); g.add(m); rods.push(m); } return rods; }
function __mPool(g, n, col, r) { const p = []; for (let i = 0; i < n; i++) { const m = __mRod(col, r); m.visible = false; g.add(m); p.push(m); } return p; }
function __mDots(g, rOn, rOff) {
  const out = [];
  for (let j = 0; j < 8; j++) {
    const on = new THREE.Mesh(__shared('mdotOn' + rOn, () => new THREE.SphereGeometry(rOn, 16, 10)), glow(__mK.LED)), off = new THREE.Mesh(__shared('mdotOff' + rOff, () => new THREE.SphereGeometry(rOff, 16, 10)), mat(__mK.OFF));
    on.userData.flat = off.userData.flat = true; on.visible = off.visible = false; g.add(on, off); out.push({ on, off });
  }
  return out;
}
// eight cells riding a wire as a train of dots, gap units apart, the first leading; each one sinks into where it goes
function __mTrain(pool, bits, T, k, gap) {
  const S = __mSeg(T), head = __mE(k) * (S.L + 7 * gap);
  pool.forEach((d, j) => {
    d.on.visible = d.off.visible = false;
    const u = head - j * gap; if (k <= 0 || u <= 0 || u >= S.L) return;
    const p = __mFind(T, S, u).p, m = bits[j] === '1' ? d.on : d.off; m.visible = true; m.position.set(p[0], p[1], p[2]);
  });
  return __mFind(T, S, Math.min(S.L, head));
}
// the wires inside the CPU, on its plate (memcore coordinates): the internal data bus with its branch into the registers,
// R1 → the ALU's input A, the decoder's number → input B, RESULT → back into R1; none crosses another
const __mY = 12.6;
const __mWD = [[0, __mY, __mBUSD], [__mIRX(7) + 2, __mY, __mBUSD]], __mWD2 = [[150, __mY, __mBUSD], [150, __mY, __mRG.z0]];
const __mWA = [[260, __mY, 52], [288, __mY, 52], [288, __mY, 152], [374, __mY, 152], [374, __mY, 140]];
const __mWB = [[430, __mY, -70], [430, __mY, 10]];
const __mWR = [[562, __mY, 75], [588, __mY, 75], [588, __mY, 186], [268, __mY, 186], [268, __mY, 70], [260, __mY, 70]];
// the rides: each a path for what travels (T) and the wire it lights (R), corner for corner
const __mPCT = (row) => [[92, 28, -191], [30, 28, __mBUSA], [-24, 22, __mBUSA], [__mRX, 22, __mBUSA], [__mRX, 22, __mMZ(row)]];
const __mPCR = (row) => [[16, 4, __mBUSA], [16, 4, __mBUSA], [-24, 4, __mBUSA], [__mRX, 4, __mBUSA], [__mRX, 4, __mMZ(row)]];
const __mADT = [[__mIRX(5.5), 30, __mCU.z0 + 161], [30, 28, __mBUSA], [-24, 22, __mBUSA], [__mRX, 22, __mBUSA], [__mRX, 22, __mMZ(13)]];
const __mVALT = [[-168, 22, __mMZ(13)], [__mRX, 22, __mMZ(13)], [__mRX, 22, __mBUSD], [-4, 22, __mBUSD], [16, 28, __mBUSD], [150, 28, __mBUSD], [163, 28, __mRZ(1) - 2]];
const __mVALR = [[__mRX, 4, __mMZ(13)], [__mRX, 4, __mMZ(13)], [__mRX, 4, __mBUSD], [-4, 4, __mBUSD], [16, 13, __mBUSD], [150, 13, __mBUSD], [150, 13, __mRG.z0]];
const __mDOTT = (j, row) => [[__mMX(j), 18, __mMZ(row)], [__mRX, 12, __mMZ(row)], [__mRX, 12, __mBUSD], [-4, 12, __mBUSD], [16, 20, __mBUSD], [__mIRX(j), 20, __mBUSD], [__mIRX(j), 38, -76], [__mIRX(j), 38, __mIRZ]];
const __mDOTR = (row) => [[__mRX, 4, __mMZ(row)], [__mRX, 4, __mMZ(row)], [__mRX, 4, __mBUSD], [-4, 4, __mBUSD], [16, 13, __mBUSD], [__mIRX(7) + 2, 13, __mBUSD], [__mIRX(7) + 2, 13, __mBUSD], [__mIRX(7) + 2, 13, __mBUSD]];
const __mAT = [[226, 30, 52], [262, 30, 52], [270, 16, 52], [288, 16, 52], [288, 16, 152], [374, 16, 152], [374, 16, 141]];
const __mAR = [[260, 13, 52], [260, 13, 52], [260, 13, 52], [288, 13, 52], [288, 13, 152], [374, 13, 152], [374, 13, 140]];
const __mBT = [[410, 30, -109], [430, 30, -100], [430, 30, -74], [430, 16, -64], [430, 16, 9]];
const __mBR = [[430, 13, -70], [430, 13, -70], [430, 13, -70], [430, 13, -70], [430, 13, 10]];
const __mRT = [[566, 20, 75], [588, 16, 75], [588, 16, 186], [268, 16, 186], [268, 16, 70], [262, 30, 68], [226, 30, 64]];
const __mRR = [[562, 13, 75], [588, 13, 75], [588, 13, 186], [268, 13, 186], [268, 13, 70], [260, 13, 70], [260, 13, 70]];
function build(p) {
  const K = __mK, g = new THREE.Group(), U = {};
  // ── the board after the creator's memory-module picture: blue, gold fingers, tiny parts, the memory chips and the processor ──
  const brd = new THREE.Group(); g.add(brd); U.brd = brd;
  const bslab = rbox(1240, 8, 660, K.PCB, { r: 14, bevel: 1.5, side: K.PCBS }); bslab.position.set(-40, 0, -40); brd.add(bslab);
  bslab.material = bslab.material.map(m => m.clone()); bslab.renderOrder = -1;
  const bprint = ink(1236, 656, (c) => {
    const X = (x) => x + 658, Z = (z) => z + 368;
    c.strokeStyle = K.TRACE; c.lineWidth = 2.2;
    for (let k = 0; k < 14; k++) { const z = -150 + k * 16; c.beginPath(); c.moveTo(X(-234), Z(z)); c.lineTo(X(-210), Z(z)); c.lineTo(X(-190), Z(z + 10)); c.lineTo(X(150), Z(z + 10)); c.stroke(); }
    for (let k = 0; k < 10; k++) { const x = 180 + k * 26; c.beginPath(); c.moveTo(X(x), Z(115)); c.lineTo(X(x), Z(190)); c.lineTo(X(x + 40), Z(230)); c.stroke(); }
    for (let k = 0; k < 8; k++) { const z = -160 + k * 26; c.beginPath(); c.moveTo(X(455), Z(z)); c.lineTo(X(520), Z(z)); c.lineTo(X(550), Z(z - 30)); c.stroke(); }
    for (let k = 0; k < 9; k++) { const x = -560 + k * 30; c.beginPath(); c.moveTo(X(x), Z(114)); c.lineTo(X(x), Z(150)); c.lineTo(X(x + 22), Z(172)); c.lineTo(X(x + 22), Z(244)); c.stroke(); }
    c.strokeStyle = K.SILK; c.lineWidth = 2; c.strokeRect(X(-528), Z(-150), 296, 220); c.strokeRect(X(140), Z(-200), 320, 320);
    txt(c, 'MEMORY', X(-380), Z(96), 18, { font: 'cond', weight: 800, col: K.SILK, align: 'center', base: 'middle', track: .25 });
    txt(c, 'CPU', X(300), Z(140), 18, { font: 'cond', weight: 800, col: K.SILK, align: 'center', base: 'middle', track: .25 });
    // the gold contact fingers along the near edge, in two runs either side of the key gap
    c.fillStyle = K.PAD;
    for (let x = -632; x < 548; x += 11) { if (x > -170 && x < -128) continue; c.fillRect(X(x), Z(250), 7, 38); }
    // gold-ringed holes
    for (const [hx, hz] of [[-636, -346], [556, -346], [-636, 214]]) { c.beginPath(); c.arc(X(hx), Z(hz), 11, 0, Math.PI * 2); c.fillStyle = K.HOLE; c.fill(); c.lineWidth = 5; c.strokeStyle = K.PAD; c.stroke(); }
  }, { ppu: 3, lit: false, state: 1 }); bprint.position.set(-40, 8.15, -40); brd.add(bprint);
  U.fade = [bslab, bprint];
  // the tiny parts: black resistors and tan capacitors, each with two silver ends, in short rows by the chips
  const parts = [];
  for (let k = 0; k < 7; k++) parts.push([-556, -122 + k * 26, 0, k % 2]);
  for (let k = 0; k < 7; k++) parts.push([-500 + k * 40, -172, 1, (k + 1) % 2]);
  for (let k = 0; k < 6; k++) parts.push([-150 + k * 50, -206, 1, k % 3 === 0 ? 1 : 0]);
  for (let k = 0; k < 10; k++) parts.push([500 + (k % 2) * 40, 120 + (k >> 1) * 25, 0, (k >> 1) % 2]);
  for (let k = 0; k < 6; k++) parts.push([-150 + k * 52, 180, 0, (k + 1) % 2]);
  const bodyM = new THREE.InstancedMesh(__shared('msmdB', () => new THREE.BoxGeometry(10, 3.6, 5.4)), mat('#ffffff').clone(), parts.length);
  const endM = new THREE.InstancedMesh(__shared('msmdE', () => new THREE.BoxGeometry(2.4, 4, 5.8)), mat(K.SMDE).clone(), parts.length * 2);
  const po = new THREE.Object3D(), cR = new THREE.Color(K.SMDR), cC = new THREE.Color(K.SMDC);
  parts.forEach(([x, z, r, kind], i) => {
    po.rotation.set(0, r ? Math.PI / 2 : 0, 0); po.position.set(x, 9.8, z); po.updateMatrix(); bodyM.setMatrixAt(i, po.matrix); bodyM.setColorAt(i, kind ? cC : cR);
    for (const e of [-1, 1]) { const dx = r ? 0 : e * 4.6, dz = r ? e * 4.6 : 0; po.position.set(x + dx, 10, z + dz); po.updateMatrix(); endM.setMatrixAt(i * 2 + (e > 0 ? 1 : 0), po.matrix); }
  });
  brd.add(bodyM, endM); U.fade.push(bodyM, endM);
  const soc = new THREE.Group(); soc.position.set(300, 8, -40); brd.add(soc); U.soc = soc;
  // the package's base (substrate and ball pads) sinks into the board as the die becomes the diagram
  U.socBase = new THREE.Group(); soc.add(U.socBase);
  U.socBase.add(rbox(300, 8, 300, K.SUB, { r: 6, side: K.SUBS }));
  const pads = []; for (let i = 0; i < 17; i++) for (let k = 0; k < 17; k++) { const x = (i - 8) * 16, z = (k - 8) * 16; if (Math.abs(x) < 80 && Math.abs(z) < 62) continue; pads.push([x, z]); }
  const padM = new THREE.InstancedMesh(__shared('mpad', () => new THREE.CylinderGeometry(4.2, 4.2, 2, 10).translate(0, 1, 0)), mat('#d8b25a'), pads.length), pp = new THREE.Object3D();
  pads.forEach(([x, z], i) => { pp.position.set(x, 8, z); pp.updateMatrix(); padM.setMatrixAt(i, pp.matrix); }); U.socBase.add(padM);
  U.die = new THREE.Group(); U.die.position.y = 8; soc.add(U.die);
  U.die.add(rbox(132, 6, 96, K.DIE, { r: 3, side: K.DIES }));
  const dt = ink(130, 94, (c, W, H) => { c.fillStyle = '#3b4346'; [[6, 6, 50, 40], [62, 6, 30, 18], [98, 6, 26, 18], [62, 28, 62, 18], [6, 52, 118, 36]].forEach(r => c.fillRect(...r)); c.fillStyle = '#b89a5e'; for (let x = 3; x < W - 2; x += 4) { c.fillRect(x, 1, 2, 2); c.fillRect(x, H - 3, 2, 2); } }, { ppu: 6, lit: false, state: 1 }); dt.position.y = 6.15; U.die.add(dt);
  U.lid = new THREE.Group(); soc.add(U.lid);
  U.lid.add(rbox(264, 18, 264, K.LID, { r: 8, bevel: 1.2, side: K.LIDS }));
  U.lidRing = ink(260, 260, (c, W, H, s) => { if (s) { c.lineWidth = 6; c.strokeStyle = K.LED; c.beginPath(); c.roundRect(4, 4, W - 8, H - 8, 10); c.stroke(); } }, { ppu: 4, lit: false, state: null }); U.lidRing.position.y = 18.2; U.lid.add(U.lidRing);
  // the memory: four matte black chips in a block, as on the module in the picture; a coral ring round them on "patterns"
  U.mchips = [];
  for (const [x, z] of [[-447, -91], [-447, 11], [-313, -91], [-313, 11]]) {
    const m = rbox(118, 7, 84, K.CHIP, { r: 2, bevel: .8, side: K.CHIPS }); m.position.set(x, 8, z); m.userData.x = x; m.userData.z = z; brd.add(m); U.mchips.push(m);
  }
  U.mring = __mLine(brd, [[-524, 9, -146], [-236, 9, -146], [-236, 9, 66], [-524, 9, 66], [-524, 9, -146]], K.LED, 2.6); U.mring.forEach(r => { r.visible = false; });
  // ── the memory: one linear list of rows, PROGRAM and DATA apart ──
  const mem = new THREE.Group(); mem.position.set((__mMEM.x0 + __mMEM.x1) / 2, 0, (__mMEM.z0 + __mMEM.z1) / 2); g.add(mem); U.mem = mem;
  const mw = __mMEM.x1 - __mMEM.x0, md = __mMEM.z1 - __mMEM.z0, mx = mem.position.x, mz = mem.position.z;
  const blockAt = (z0, z1, top, side, far) => { const b = __mBlock(mw, 10, z1 - z0, top, side, far, false); b.position.set(0, 0, (z0 + z1) / 2 - mz); return b; };
  mem.add(blockAt(__mMEM.z0, __mZP, K.MEM, K.MEMS, true), blockAt(__mZP, __mZF, K.BAND, K.SAGES, false));
  U.free = blockAt(__mZF, __mZD, K.MEM, K.MEMS, false); mem.add(U.free);
  const pd = __mZD - (__mMEM.z0 + 2);
  U.mtop = ink(mw - 4, pd, __mMemDraw, { ppu: 8, lit: false, state: null }); U.mtop.position.set(0, 10.2, __mMEM.z0 + 2 + pd / 2 - mz); mem.add(U.mtop);
  // DATA: its block, its four rows, its print and the plate's foot, one piece that the growing list can push along
  const data = new THREE.Group(); data.position.set(0, 0, __mZD + __mBD / 2 - mz); mem.add(data); U.data = data; U.dataZ = data.position.z;
  data.add(__mBlock(mw, 10, __mBD, K.CH, K.CHS, false, false));
  const foot = __mBlock(mw, 10, __mMEM.z1 - __mZD - __mBD, K.MEM, K.MEMS, false, true); foot.position.z = __mBD / 2 + (__mMEM.z1 - __mZD - __mBD) / 2; data.add(foot);
  U.dtop = ink(mw - 4, __mBD - 2, __mDataDraw, { ppu: 6, lit: false, state: null }); U.dtop.position.y = 10.2; data.add(U.dtop);
  U.mcells = [];
  for (let i = 0; i < __mN; i++) {
    if (i >= 4 && i < 12) { U.mcells.push(null); continue; }
    const row = [];
    for (let j = 0; j < 8; j++) {
      const m = new THREE.Mesh(__mCell(), mat(K.OFF));
      if (i < 4) { m.position.set(__mMX(j) - mx, 10, __mMZ(i) - mz); mem.add(m); }
      else { m.position.set(__mMX(j) - mx, 10, __mMZ(i) - __mZD - __mBD / 2); data.add(m); }
      row.push(m);
    }
    U.mcells.push(row);
  }
  U.flipRings = [6, 7].map(j => { const r = ink(28, 28, (c, W, H) => { c.strokeStyle = K.LED; c.lineWidth = 2.6; c.beginPath(); c.roundRect(2, 2, W - 4, H - 4, 4); c.stroke(); }, { ppu: 10, lit: false, state: 1 }); r.position.set(__mMX(j) - mx, 17, __mMZ(__mLIKES) - __mZD - __mBD / 2); r.visible = false; data.add(r); return r; });
  // the list running on: the PROGRAM block grows from row 0x04 over the free rows, then on, and its rows fill with cells
  U.xband = __mBlock(mw, 10, 1, K.BAND, K.SAGES, false, false); U.xband.visible = false; g.add(U.xband);
  U.xcells = new THREE.InstancedMesh(__mCell(), mat('#ffffff'), __mNX * 8);
  const tmp = new THREE.Object3D(), cOn = new THREE.Color(K.ON), cOff = new THREE.Color(K.OFF);
  for (let k = 0; k < __mNX; k++) for (let j = 0; j < 8; j++) { tmp.position.set(__mMX(j), 10, __mMZ(4 + k)); tmp.updateMatrix(); U.xcells.setMatrixAt(k * 8 + j, tmp.matrix); U.xcells.setColorAt(k * 8 + j, ((k * 37 + j * 11 + (k >> 2)) % 5) < 2 ? cOn : cOff); }
  U.xcells.count = 0; g.add(U.xcells);
  U.xnum = ink(100, __mNUM * __mRP, (c, W, H, n) => { for (let k = 0; k < Math.min(__mNUM, n || 0); k++) txt(c, __mHEX(12 + k), 50, k * __mRP + __mRP / 2 + 1, 21, { font: 'mono', weight: 700, col: K.INK, align: 'center', base: 'middle' }); }, { ppu: 6, lit: false, state: 0 });
  U.xnum.position.set(-550, 10.2, __mMZ(12) - __mRP / 2 + __mNUM * __mRP / 2); g.add(U.xnum);
  // ── the CPU: the die grown into the block diagram ──
  const cpu = new THREE.Group(); cpu.position.set((__mCPU.x0 + __mCPU.x1) / 2, 0, (__mCPU.z0 + __mCPU.z1) / 2); g.add(cpu); U.cpu = cpu;
  const cw = __mCPU.x1 - __mCPU.x0, cd = __mCPU.z1 - __mCPU.z0;
  cpu.add(rbox(cw, 12, cd, K.DIE, { r: 10, bevel: 1.2, side: K.DIES }));
  U.ctop = ink(cw - 4, cd - 4, __mCPUDraw, { ppu: 6, lit: false, state: 1 }); U.ctop.position.y = 12.2; cpu.add(U.ctop);
  const cuG = new THREE.Group(); cuG.position.set(__mCU.x0 + __mCU.w / 2 - cpu.position.x, 12, __mCU.z0 + __mCU.d / 2 - cpu.position.z); cpu.add(cuG);
  cuG.add(rbox(__mCU.w, 14, __mCU.d, K.SAGE, { r: 6, bevel: 1, side: K.SAGES }));
  const irw = rbox(266, __mPH, 62, K.IRW, { r: 5, bevel: .6 }); irw.position.set(148 + 133 + 2 - __mCU.w / 2, 14, 48 + 31 + 2 - __mCU.d / 2); cuG.add(irw);
  U.cutop = ink(__mCU.w - 4, __mCU.d - 4, __mCUDraw, { ppu: 8, lit: false, state: null }); U.cutop.position.y = 14.2; cuG.add(U.cutop);
  U.ir = []; for (let j = 0; j < 8; j++) { const m = new THREE.Mesh(__mCell(), mat(K.OFF)); m.position.set(__mIRX(j) - __mCU.x0 - __mCU.w / 2, 14 + __mPH, __mIRZ - __mCU.z0 - __mCU.d / 2); m.visible = false; cuG.add(m); U.ir.push(m); }
  const rgG = new THREE.Group(); rgG.position.set(__mRG.x0 + __mRG.w / 2 - cpu.position.x, 12, __mRG.z0 + __mRG.d / 2 - cpu.position.z); cpu.add(rgG);
  rgG.add(rbox(__mRG.w, 14, __mRG.d, K.CH, { r: 6, bevel: 1, side: K.CHS }));
  U.rtop = ink(__mRG.w - 4, __mRG.d - 4, __mRegDraw, { ppu: 8, lit: false, state: null }); U.rtop.position.y = 14.2; rgG.add(U.rtop);
  // the wires on the die, gold like the buses: they grow with the diagram
  const onDie = (pts) => pts.map(([x, y, z]) => [x - cpu.position.x, y, z - cpu.position.z]);
  for (const w of [__mWD, __mWD2, __mWA, __mWB, __mWR]) __mLine(cpu, onDie(w), K.BUS, 1.3);
  // ── the buses on the paper, and the rail along the memory's edge they join ──
  U.buses = new THREE.Group(); g.add(U.buses);
  __mLine(U.buses, [[__mRX, 3, __mBUSA - 4], [__mCU.x0, 3, __mBUSA - 4]], K.BUS, 1.6); __mLine(U.buses, [[__mRX, 3, __mBUSA + 4], [__mCU.x0, 3, __mBUSA + 4]], K.BUS, 1.6);
  for (const o of [-8, 0, 8]) __mLine(U.buses, [[__mRX, 3, __mBUSD + o], [__mCPU.x0 + 2, 3, __mBUSD + o]], K.BUS, 1.6);
  U.rail = __mRod(K.BUS, 1.8); __mSetRod(U.rail, [__mRX, 3, __mZP], [__mRX, 3, __mMEM.z1 - 8]); U.buses.add(U.rail);
  U.busNames = ink(120, 240, __mPaperDraw, { ppu: 8, lit: false, state: 1 }); U.busNames.position.set(-60, .3, -130); U.buses.add(U.busNames);
  // the whole buses lit (the list running on), and the trails that light behind what rides
  U.lit = { a: __mLine(g, [[__mRX, 4, __mBUSA], [__mCU.x0, 4, __mBUSA]], K.LED, 2.2), d: __mLine(g, [[__mRX, 4, __mBUSD], [__mCPU.x0 + 2, 4, __mBUSD]], K.LED, 2.2) };
  U.trA = __mPool(g, 4, K.LED, 2.2); U.trD = __mPool(g, 7, K.LED, 2.2);
  U.trX = [__mPool(g, 6, K.LED, 1.9), __mPool(g, 4, K.LED, 1.9), __mPool(g, 6, K.LED, 1.9)];
  U.wR = __mRod(K.GOLD, 2); g.add(U.wR); U.wA = __mRod('#6d8396', 2); g.add(U.wA);
  // ── things that travel ──
  const tok = new THREE.Group(); g.add(tok); U.tok = tok;
  tok.add(rbox(74, 10, 46, K.CREAM, { r: 7, bevel: 1, side: K.CREAMS }));
  U.tokTop = ink(72, 44, __mTokDraw, { ppu: 10, lit: false, state: null }); U.tokTop.position.y = 10.2; tok.add(U.tokTop);
  U.dots = __mDots(g, 8, 6.5);
  U.dA = __mDots(g, 5.2, 4.2); U.dB = __mDots(g, 5.2, 4.2); U.dR = __mDots(g, 5.2, 4.2);
  g.traverse(o => { if (o.isMesh && !o.userData.flat) { o.castShadow = true; o.receiveShadow = true; } });
  g.userData = U;
  return g;
}
function update(g, p, ch) {
  const U = g.userData, K = __mK;
  const v = (n, d) => Number.isFinite(ch[n]) ? ch[n] : (d ?? 0);
  const memhi = v('memhi'), cpuhi = v('cpuhi'), mopen = __mC(v('mopen', 1)), copen = __mC(v('copen', 1));
  const step = Math.max(0, Math.min(18, v('step'))), mc = __mC(v('mc')), many = __mC(v('many'));
  const grow = (o, k, from, y0) => { o.visible = k > .002; const e = __mE(k); o.scale.set(Math.max(.001, from + (1 - from) * e), Math.max(.001, (y0 || 0) + (1 - (y0 || 0)) * e), Math.max(.001, from + (1 - from) * e)); };
  const shade = (o, on) => { if (o.userData.shade !== on) { o.userData.shade = on; o.traverse(m => { if (m.isMesh && !m.userData.flat) m.castShadow = on; }); } };
  const hop = (k) => Math.sin(Math.min(1, k * 5) * Math.PI / 2);
  // ── opening: the memory chips and the processor's lid lift a little and slide off sideways, out of the frame ──
  U.mring.forEach(r => { r.visible = memhi > .5 && mopen < .1; }); reink(U.lidRing, cpuhi > .5 && copen < .08 ? 1 : null);
  // (a chip in the air casts no shadow: nothing grey is left on the board behind it)
  U.mchips.forEach((m, k) => { const e = __mE(__mW(mopen, (k >> 1) * .06, .32 + (k >> 1) * .06)); m.position.set(m.userData.x - e * 780, 8 + hop(e) * 14, m.userData.z); m.visible = e < .999; shade(m, e <= 0); });
  const memK = __mW(mopen, .3, .96); grow(U.mem, memK, .3, .3);
  const lidC = __mE(__mW(copen, 0, .3)); U.lid.position.set(lidC * 920, 8 + hop(lidC) * 16, 0); U.lid.visible = copen < .3; shade(U.lid, lidC <= 0);
  U.die.position.y = 8 + __mE(__mW(copen, .16, .38)) * 40;
  const cpuK = __mW(copen, .36, .76), ce = __mE(cpuK); grow(U.cpu, cpuK, .22); U.die.visible = cpuK < .05;
  const sb = __mE(__mW(copen, .36, .56)); U.socBase.position.y = -13 * sb; U.socBase.visible = sb < .8;
  // the board thins into the paper and fades under the two parts, which ride down on it
  const fk = __mE(__mW(copen, .55, 1)), thin = 1 - .97 * fk, lift = fk >= 1 ? 0 : 8 * thin;
  U.brd.scale.y = thin; U.brd.visible = fk < .995;
  U.fade.forEach(m => { for (const mt of (Array.isArray(m.material) ? m.material : [m.material])) { const tr = fk > 0 || !!mt.map; if (mt.transparent !== tr) { mt.transparent = tr; mt.needsUpdate = true; } mt.opacity = 1 - fk; } });
  U.mem.position.y = lift; U.cpu.position.y = lift + (1 - ce) * 48;
  const openAll = memK > .98 && cpuK > .98 && fk > .9;
  U.buses.visible = openAll;
  // ── the laps ──
  const L = Math.min(2, Math.floor(step / 6)), s = step - 6 * L, run = step > .001;
  let pc = '', pcHot = false, act = -1, mark = false, irBits = '', fields = [], op = -1, hot = null, regHot = -1, src = -1;
  let r1 = '', val = '41', bits13 = __m41, flip = false, pulse = false, done = Math.min(3, Math.floor((step + 1e-6) / 6));
  let tok = null, dots = null, litA = false, litD = false, wR = 0, wA = 0;
  const lights = [], trains = [];
  const ride = (T, R, k, pool) => { const S = __mSeg(T), at = __mFind(T, S, __mC(k) * S.L); lights.push([pool, R, at]); return at.p; };
  if (run) {
    // the counter steps on in the second half of a lap's last step: the result stays ringed first
    pc = __mHEX(L + (s >= 5.5 ? 1 : 0)); act = L;
    if (s < 1) {
      // the counter's address rides the address bus and the rail to its row; the row rings as it lands
      pcHot = true; act = s > .92 ? L : -1;
      if (s > .02) tok = { v: __mHEX(L), at: ride(__mPCT(L), __mPCR(L), __mE(s), U.trA) };
      else if (L > 0) regHot = 1;                // between two laps the last result is still ringed
    }
    if (s >= 1) irBits = __mBITS[L];
    if (s >= 1 && s < 2) {
      // the row's cells ride as dots: along the row, up or down the rail, along the data bus, into the register
      hot = 'ir'; dots = { k: s - 1, bits: __mBITS[L], from: L }; irBits = '';
      ride(__mDOTT(0, L), __mDOTR(L), __mE(__mW(s - 1, 0, .7)), U.trD);
    }
    if (s >= 2) { const k = s - 2; fields = [k > .05 ? __mOPS[L][0] : '', k > .4 ? __mOPS[L][1] : '', k > .7 ? __mOPS[L][2] : '']; op = k > .05 ? L : -1; if (s < 3) hot = 'dec'; }
    if (L === 0) {
      // LOAD: 0x0D rides down to DATA, row 0x0D rings; 41 rides up the rail and the data bus into R1
      if (s >= 3 && s < 4) { wA = 1; wR = 1; mark = s > 3.92; tok = { v: '0x0D', at: ride(__mADT, __mPCR(13), __mE(s - 3), U.trA) }; }
      if (s >= 4 && s < 5) { wR = 1; mark = true; tok = { v: '41', at: ride(__mVALT, __mVALR, __mE(s - 4), U.trD) }; if (s > 4.94) { r1 = '41'; regHot = 1; } }
      if (s >= 5) { r1 = '41'; regHot = 1; }
    } else if (L === 1) {
      // ADD: R1 keeps 41 while its cells run into A and the instruction's 1 runs into B; 42's cells run back from RESULT
      r1 = '41';
      if (s >= 3 && s < 4) { wR = 1; regHot = 1; src = 2; trains.push([U.dA, __m41, __mAT, __mAR, U.trX[0], s - 3, 15], [U.dB, __m1, __mBT, __mBR, U.trX[1], s - 3, 13]); }
      if (s >= 4 && s < 5) { const k = s - 4; trains.push([U.dR, __m42, __mRT, __mRR, U.trX[2], k, 15]); if (k > .96) { r1 = '42'; regHot = 1; } }
      if (s >= 5) { r1 = '42'; regHot = 1; }
    } else {
      // STORE: 0x0D rides down to DATA; 42 rides out of R1, along the data bus and down the rail into row 0x0D
      r1 = '42';
      if (s >= 3 && s < 4) { wA = 1; wR = 1; mark = s > 3.92; regHot = 1; tok = { v: '0x0D', at: ride(__mADT, __mPCR(13), __mE(s - 3), U.trA) }; }
      if (s >= 4 && s < 5) { mark = true; regHot = s < 4.3 ? 1 : -1; tok = { v: '42', at: ride(__mVALT.slice().reverse(), __mVALR.slice().reverse(), __mE(s - 4), U.trD) }; if (s > 4.94) { val = '42'; bits13 = __m42; flip = true; pulse = true; } }
      if (s >= 5) { val = '42'; bits13 = __m42; flip = true; pulse = true; }
    }
    if (s >= 5.5) pcHot = true;
  }
  if (step >= 18) { val = '42'; bits13 = __m42; flip = mc < .3; pulse = mc < .3; done = 3; pcHot = false; }
  let head = run ? L : null;
  // ── the list runs on ──
  const mf = many * __mNX, nx = Math.min(__mNX, Math.floor(mf + 1e-6)), push = Math.max(0, mf - 8) * __mRP;
  if (many > .002) {
    head = 3 + mf; pc = __mHEX(Math.min(255, Math.round(head))); act = -1; mark = false; fields = []; op = -1; irBits = __mBITS[Math.floor(head * 1.7) % 4]; hot = null; regHot = -1; pcHot = false; src = -1;
    flip = false; pulse = false; tok = null; dots = null; litA = litD = true; wA = wR = 0; lights.length = 0; trains.length = 0;
  }
  reink(U.mtop, { act: act >= 0 && act < 12 ? act : -1, done, prog: 4 + Math.min(8, nx), mc: mc > .5 && many < .02 });
  reink(U.dtop, { mark, val, pulse, base: 12 + Math.max(0, nx - 8) });
  reink(U.cutop, { pc, hot: pcHot ? 'pc' : hot, fields, op, src });
  reink(U.rtop, { v: ['0', r1 || '0', '0', '0'], hot: regHot });
  for (let i = 0; i < __mN; i++) {
    const row = U.mcells[i]; if (!row) continue;
    for (let j = 0; j < 8; j++) {
      const b = i === __mLIKES ? bits13 : __mBITS[i], m = row[j], f8 = i === __mLIKES && flip && (j === 6 || j === 7);
      m.material = mat(b[j] === '1' ? K.ON : K.OFF); m.position.y = f8 ? 16 : 10;
    }
  }
  U.data.position.z = U.dataZ + push;
  __mSetRod(U.rail, [__mRX, 3, __mZP], [__mRX, 3, __mMEM.z1 - 8 + push]);
  U.flipRings.forEach(r => { r.visible = flip && memK > .99; });
  U.ir.forEach((m, j) => { m.visible = irBits.length === 8 && cpuK > .99; if (m.visible) m.material = mat(irBits[j] === '1' ? K.ON : K.OFF); });
  U.lit.a.forEach(r => { r.visible = litA && openAll; }); U.lit.d.forEach(r => { r.visible = litD && openAll; });
  // the trails: every pool dark, then each ride lights its wire up to where it has got
  for (const pool of [U.trA, U.trD, ...U.trX]) __mLight(pool, [], null);
  for (const d of [...U.dA, ...U.dB, ...U.dR]) d.on.visible = d.off.visible = false;
  if (openAll) {
    for (const [pool, R, at] of lights) __mLight(pool, R, at);
    for (const [pool, bits, T, R, tr, k, gap] of trains) __mLight(tr, R, __mTrain(pool, bits, T, k, gap));
  }
  const regField = [__mIRX(2.5), 30, __mCU.z0 + 184], adrField = [__mIRX(5.5), 30, __mCU.z0 + 184];
  U.wR.visible = wR > 0 && openAll; if (U.wR.visible) __mSetRod(U.wR, regField, [__mRG.x0 + 230, 30, __mRZ(1)]);
  // (the address field's diagonal to the bus is gone: it crossed the program counter, and the address itself rides there)
  U.wA.visible = false; void wA; void adrField;
  U.dots.forEach((d, j) => {
    d.on.visible = d.off.visible = false; if (!dots || !openAll) return;
    const k = __mW(dots.k, j * .04, j * .04 + .7); if (k <= 0 || k >= 1) return;
    const pt = __mPoly(__mDOTT(j, dots.from))(__mE(k));
    const m = dots.bits[j] === '1' ? d.on : d.off; m.visible = true; m.position.set(pt[0], pt[1], pt[2]);
  });
  U.tok.visible = !!tok && openAll; if (U.tok.visible) { U.tok.position.set(tok.at[0], tok.at[1], tok.at[2]); reink(U.tokTop, tok.v); }
  U.xcells.count = nx * 8; U.xcells.visible = nx > 0;
  // the PROGRAM block's front runs down over the free rows (their block shrinks before it), then pushes DATA along
  const Lb = mf * __mRP, front = __mZF + Math.min(Lb, __mZD - __mZF), fl = __mZD - front;
  U.xband.visible = mf > .01; if (U.xband.visible) { U.xband.scale.z = Lb; U.xband.position.set(U.mem.position.x, 0, __mZF + Lb / 2); }
  U.free.visible = fl > .5; if (U.free.visible) { U.free.scale.z = fl / (__mZD - __mZF); U.free.position.z = (front + __mZD) / 2 - U.mem.position.z; }
  const nn = Math.max(0, Math.min(__mNUM, nx - 8)); U.xnum.visible = nn > 0; reink(U.xnum, nn);
  void head;
}
