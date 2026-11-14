// Chapter 2: memory and the processor, drawn to be read with the sound off (creator, 2026-11-14; comments 202–213).
// One model for the whole chapter (scenes 5–9, "match scene 5"): the world never changes, it only changes state.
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
// the number of the row it sits in (comment 206): LOAD ●○, ADD ●●, STORE ○●, JUMP ○○, drawn as cells, never as digits.
// 0x00 LOAD R1 ← 0x0D, 0x01 ADD R1 + 1, 0x02 STORE R1 → 0x0D.
//
// Everything that moves rides a wire and lights it as it goes (comments 208–212): an address rides the address bus and
// the rail to its row; a row's cells ride as dots up the rail and along the data bus; a value rides the data bus the same
// way. Inside the CPU the ADD lap is bits: 41's cells run from R1 into the ALU's input A, the instruction's 1 runs down
// from the decoder into B, and 42's cells run from RESULT back into R1 (R1 keeps 41 until 42 lands).
//
// Channels, scene 5: memhi, cpuhi (a chip rings), mopen (the memory chips slide off and the memory opens), copen (the
// processor opens into the diagram, the board fades into the paper), step 0 → 18 (three laps of six: 0 PC's address rides
// to its row, 1 the row's cells ride to the IR, 2 the decoder splits the fields, 3 the instruction's address rides to its
// row, or the operands ride into the ALU, 4 the value rides the data bus, or the result rides back to R1, 5 the result
// stays ringed and PC steps on), mc 0 → 1 (the PROGRAM rows ring as one block; 2: settled, no ring, no lap marks),
// many 0 → 1 (PROGRAM runs on: the free rows fill and the list grows out toward the viewer, pushing DATA along, PC racing;
// up to 1.6 runs it on past row 0x8F), phone (unused, comment 213).
// Scene 6: w01 8 → 0 → 8 (row 0x01's cells lift out, then are pressed back in one at a time, by hand); bad 0 → 1 (one
// cell of LOAD's row flips red: the row is read, the decoder reads LOAD R1 0x0C, 0x0C rides to the wrong row, ringed
// red, while $likes is ringed green).
// Scene 7: words (the word blocks LOAD, ADD, STORE drop onto a chute), asm (the assembler rises left of the memory:
// a word slot, an upright card of the four words and their opcode cells, a gold stamp), stamp 0 → 1 (ADD hops into the
// slot, its line on the card lights, the stamp presses, the eight cells hop one by one into row 0x01), run 0 → 3 (the
// three rows are read in turn, each one's words appearing beside its cells; 3: the words stay).
// Scene 8: jump (row 0x82, JUMP 0x84, rings; a dot runs the arrow in the gutter to row 0x84, which rings), insert 0 → .5
// (two new rows drop in at 0x83 and every row after them slides two places down past the fixed addresses) .5 → 1 (the
// addresses of the moved rows light one after another), wrong (the dot runs the arrow again, red: 0x84 is now a new
// row, ringed red; the step it meant, now at 0x86, ringed green), knots (more red arrows draw across the gutter).
// Scene 9: fam (another chip family's control unit, a flat drawing turned to the screen, grows in at the upper right),
// xfer (row 0x01 is read and decoded ADD R1 1; its eight cells ride a dashed arrow to the other control unit, where they
// land on other switches, which turn red, and its decoder reads noise).
//
// Nothing filled is printed under a raised block (the look's prints are pulled toward the camera and would scratch
// it), and no thin slab lies on another face (they would flicker at this distance): the memory's plate is made of
// blocks side by side, each its own colour all the way down (head, PROGRAM sage, the free rows, DATA charcoal, foot);
// the instruction register's dark pane is a block the cells stand on; the free rows are quiet pale squares in the
// print, not blocks.
const __mK = { ON: '#e07a5c', OFF: '#7d8895', SAGE: '#86937a', SAGES: '#5f6854', CH: '#3b4046', CHS: '#272b30', CREAM: '#f4ecd8', CREAMS: '#d9ccad', WIN: '#fbf6ea', GOLD: '#c9a24e', GOLDS: '#a2803a', RED: '#d0402c', GRN: '#3f9a5a', LED: '#ff6a3d', PALE: '#f2b9a2', INK: '#26282c', SOFT: '#6b6f74', MEM: '#d3ccba', MEMS: '#b3ab97', SLATE: '#5b6b7a',
  PCB: '#4a69bd', PCBS: '#33509a', TRACE: '#6a88d3', PAD: '#d8b866', HOLE: '#efe6d1', CHIP: '#28292c', CHIPS: '#18191b', SMDR: '#2b2d31', SMDC: '#c4a374', SMDE: '#c9cdd2', BUS: '#b9a26a',
  SUB: '#20262a', SUBS: '#14181b', LID: '#1b1d21', LIDS: '#101114', DIE: '#33393c', DIES: '#24292b', SILK: '#eef1f8', BAND: '#8e9a82', IRW: '#2f3438' };
const __mN = 16, __mNX = 90, __mNXC = 150, __mRP = 34, __mNUM = 30;
const __mBITS = ['10011101', '11010001', '01011101', '10101110', '00000000', '00000000', '00000000', '00000000', '00000000', '00000000', '00000000', '00000000', '00000111', '00101001', '01011000', '00000000'];
const __m41 = '00101001', __m42 = '00101010', __m1 = '00000001', __mLIKES = 13;
const __mOPS = [['LOAD', 'R1', '0x0D'], ['ADD', 'R1', '1'], ['STORE', 'R1', '0x0D']];
const __mOPC = [['10', 'LOAD'], ['11', 'ADD'], ['01', 'STORE'], ['00', 'JUMP']];
const __mHEX = (n, w) => '0x' + n.toString(16).toUpperCase().padStart(w || 2, '0');
// scene 6: LOAD's last address cell flipped, so its address 0x0D (1101) reads 0x0C (1100), the row above $likes
const __mBADJ = 7, __mBADB = '10011100';
// scene 7: the three rows in assembly, as the assembler reads them
const __mWORDS = ['LOAD R1 0x0D', 'ADD R1 1', 'STORE R1 0x0D'];
// scene 8: JUMP 0x84 in row 0x82; two new rows inserted at 0x83; the gutter's arrows end at the cells' left edge
const __mJA = 0x82, __mJB = 0x84, __mJBITS = '00000100', __mNEW = ['01101001', '10010110'];
const __mJW = 20, __mKNOTS = [[0x80, 0x88, 31], [0x87, 0x81, 12], [0x83, 0x8B, 25], [0x89, 0x85, 6]];
const __mGX = -489;
// scene 7: the assembler stands left of the memory, level with the PROGRAM rows; scene 9: the other control unit
const __mAS = { x: -830, z: -240 };
const __mFAM = [820, 60, -360], __mFAMS = 2.4;
// the list's address labels below row 0x0B, in strips of 30 rows
const __mSTR = [12, 42, 72, 102, 132];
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
// a row being read or written: a frame round its address and cells, clear of the cells and of the rail
function __mRowRing(c, x, z, w, col) {
  c.beginPath(); c.roundRect(x, z - 16, w, 32, 5); c.lineWidth = 3.5; c.strokeStyle = col || __mK.LED; c.stroke();
}
// a print facing the camera's side (+z), its top up: names on the front faces of parts
function __mFront(w, h, draw, ppu) { const m = ink(w, h, draw, { ppu: ppu || 10, lit: false, state: null }); m.rotation.x = Math.PI / 2; return m; }
// ── the memory's top print, rows 0x00 … 0x0B (origin at x -638, z -354): names, addresses, the free rows ──
function __mMemDraw(c, W, H, s) {
  const K = __mK; s = s || {}; const X = (x) => x + 638, Z = (z) => z + 354, prog = s.prog || 4;
  txt(c, 'MEMORY', X(-600), Z(-336), 15, { font: 'cond', weight: 800, col: K.INK, base: 'middle', track: .2 });
  c.save(); c.translate(X(-620), Z((__mMZ(0) + __mMZ(3)) / 2)); c.rotate(-Math.PI / 2); txt(c, 'PROGRAM', 0, 1, 14, { font: 'cond', weight: 800, col: K.INK, align: 'center', base: 'middle', track: .2 }); c.restore();
  for (let i = 0; i < 12; i++) {
    const z = Z(__mMZ(i));
    if (s.act === i) __mRowRing(c, X(-602), z, 455, s.actCol);
    txt(c, __mHEX(i), X(-550), z + 1, 21, { font: 'mono', weight: 700, col: i < prog ? K.INK : K.SOFT, align: 'center', base: 'middle' });
    if (i >= prog) {
      // a free row: eight quiet squares, pale, with a thin edge
      c.fillStyle = 'rgba(38,40,44,0.04)'; c.strokeStyle = 'rgba(38,40,44,0.17)'; c.lineWidth = 1;
      for (let j = 0; j < 8; j++) { c.beginPath(); c.roundRect(X(__mMX(j)) - 10, z - 10, 20, 20, 3); c.fill(); c.stroke(); }
    }
    if (i < 4 && s.done > i) { c.strokeStyle = K.GRN; c.lineWidth = 4; c.beginPath(); c.moveTo(X(-236), z); c.lineTo(X(-229), z + 7); c.lineTo(X(-216), z - 8); c.stroke(); }
    // scene 7 on: the row's assembly beside its cells, once it has been read (a person can read them)
    if (i < 3 && (s.names || 0) > i) txt(c, __mWORDS[i], X(-262), z + 1, 17, { font: 'mono', weight: 700, col: K.INK, base: 'middle' });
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
  // scene 6: the wrong row ringed red, the row it meant ringed green
  (s.rings || []).forEach(([k, col]) => __mRowRing(c, X(-602), 16 + k * __mRP, 455, col));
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
    const x0 = 165 + a * 32 - 13, x1 = 165 + (b - 1) * 32 + 13, cx = (x0 + x1) / 2, red = s.red === k;
    c.strokeStyle = col; c.lineWidth = 3.5; c.beginPath(); c.moveTo(x0, 114); c.lineTo(x0, 120); c.lineTo(x1, 120); c.lineTo(x1, 114); c.stroke();
    c.beginPath(); c.roundRect(x0, 138, x1 - x0, 46, 5); c.fillStyle = red ? K.RED : col; c.globalAlpha = .2; c.fill(); c.globalAlpha = 1;
    c.lineWidth = red || s.src === k ? 4 : 2; c.strokeStyle = red ? K.RED : s.src === k ? K.LED : col; c.stroke();
    txt(c, f[k], cx, 162, 24, { font: 'mono', weight: 700, col: red ? K.RED : K.INK, align: 'center', base: 'middle', max: x1 - x0 - 6 });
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
// the list's addresses below row 0x0B, one strip of 30 rows; h0 … h1 the addresses lit (rows that moved, scene 8)
function __mStripDraw(base) {
  return (c, W, H, s) => {
    s = s || {}; const n = Math.min(__mNUM, s.n || 0);
    for (let k = 0; k < n; k++) { const r = base + k, hot = s.h1 > s.h0 && r >= s.h0 && r < s.h1; txt(c, __mHEX(r), 50, k * __mRP + __mRP / 2 + 1, 21, { font: 'mono', weight: 700, col: hot ? __mK.LED : __mK.INK, align: 'center', base: 'middle' }); }
  };
}
// a ring printed round a row of the list (scene 8), its colour its state
function __mRingDraw(c, W, H, s) { if (s) { c.beginPath(); c.roundRect(2, 2, W - 4, H - 4, 5); c.lineWidth = 3.5; c.strokeStyle = s; c.stroke(); } }
// the assembler's card: the four words and their two opcode cells, the same table the decoder holds
function __mCardDraw(c, W, H, s) {
  const K = __mK; s = s || {};
  c.fillStyle = K.WIN; c.fillRect(0, 0, W, H);
  __mOPC.forEach(([b, w], i) => {
    const y = 16 + i * 25, on = s.hot === i;
    if (on) { c.beginPath(); c.roundRect(5, y - 11, W - 10, 22, 4); c.fillStyle = 'rgba(224,122,92,0.28)'; c.fill(); c.lineWidth = 2.4; c.strokeStyle = K.ON; c.stroke(); }
    txt(c, w, 12, y + 1, 18, { font: 'cond', weight: 800, col: K.INK, base: 'middle', track: .06 });
    for (let j = 0; j < 2; j++) { c.beginPath(); c.roundRect(W - 46 + j * 18, y - 7, 14, 14, 3); c.fillStyle = b[j] === '1' ? K.ON : K.OFF; c.fill(); }
  });
}
// scene 9: another chip family's control unit, a flat filled drawing turned to the screen: the same eight cells come in,
// its wires cross to its switches in another order, and its decoder reads noise
function __mX86Draw(c, W, H, s) {
  s = s || {}; const K = __mK, hit = !!s.hit, bits = __mBITS[1], perm = [3, 6, 0, 5, 1, 7, 2, 4], xs = (j) => 22 + j * 15.1;
  rr(c, 1, 1, W - 2, H - 2, 5); c.fillStyle = K.WIN; c.fill(); c.lineWidth = 1; c.strokeStyle = K.INK; c.stroke();
  for (let j = 0; j < 8; j++) { rr(c, xs(j) - 5, 9, 10, 10, 1.5); c.fillStyle = hit ? (bits[j] === '1' ? K.ON : K.OFF) : '#e6dfcc'; c.fill(); c.lineWidth = .6; c.strokeStyle = K.INK; c.stroke(); }
  c.lineWidth = .9;
  for (let j = 0; j < 8; j++) { const t = perm[j]; c.strokeStyle = hit && bits[j] === '1' ? K.RED : K.INK; c.beginPath(); c.moveTo(xs(j), 20); c.bezierCurveTo(xs(j), 36, xs(t), 40, xs(t), 54); c.stroke(); }
  for (let t = 0; t < 8; t++) { const j = perm.indexOf(t), on = hit && bits[j] === '1'; rr(c, xs(t) - 5.5, 54, 11, 9, 1.5); c.fillStyle = on ? K.RED : K.OFF; c.fill(); c.lineWidth = .6; c.strokeStyle = K.INK; c.stroke(); }
  rr(c, W / 2 - 34, 68, 68, 16, 3); c.fillStyle = hit ? '#f6d9d2' : '#efe7d4'; c.fill(); c.lineWidth = hit ? 1.4 : .8; c.strokeStyle = hit ? K.RED : K.INK; c.stroke();
  if (hit) txt(c, '#%&?', W / 2, 76.5, 11, { font: 'mono', weight: 700, col: K.RED, align: 'center', base: 'middle' });
  txt(c, 'CONTROL UNIT', W / 2, 94, 7, { font: 'cond', weight: 800, col: K.INK, align: 'center', base: 'middle', track: .1 });
}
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
// a jump arrow in the gutter between the addresses and the cells, as a disassembler draws one: out of row a, along,
// back into row b, its head at the cells' left edge
function __mArcPts(a, b, w) { const za = __mMZ(a), zb = __mMZ(b), y = 12.5; return [[__mGX - 2, y, za], [__mGX - w, y, za], [__mGX - w, y, zb], [__mGX - 9, y, zb]]; }
function __mArc(g, a, b, w) {
  const T = __mArcPts(a, b, w), pool = __mPool(g, 3, __mK.INK, 1.9);
  const hd = new THREE.Mesh(__shared('mjhead', () => new THREE.ConeGeometry(4.6, 10, 12)), glow(__mK.INK)); hd.rotation.z = -Math.PI / 2; hd.position.set(__mGX - 4.5, 12.5, __mMZ(b)); hd.userData.flat = true; hd.visible = false; g.add(hd);
  return { T, S: __mSeg(T), pool, hd };
}
function __mArcSet(A, k, col) {
  const at = k > .001 ? __mFind(A.T, A.S, __mC(k) * A.S.L) : null;
  __mLight(A.pool, A.T, at); for (const m of A.pool) m.material = glow(col);
  A.hd.visible = k > .985; A.hd.material = glow(col);
  return at;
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
const __mADT = (row) => [[__mIRX(5.5), 30, __mCU.z0 + 161], [30, 28, __mBUSA], [-24, 22, __mBUSA], [__mRX, 22, __mBUSA], [__mRX, 22, __mMZ(row)]];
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
  const mw = __mMEM.x1 - __mMEM.x0, md = __mMEM.z1 - __mMEM.z0, mx = mem.position.x, mz = mem.position.z; void md;
  U.mx = mx; U.mz = mz;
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
  const ring28 = (col) => ink(28, 28, (c, W, H) => { c.strokeStyle = col; c.lineWidth = 2.6; c.beginPath(); c.roundRect(2, 2, W - 4, H - 4, 4); c.stroke(); }, { ppu: 10, lit: false, state: 1 });
  U.flipRings = [6, 7].map(j => { const r = ring28(K.LED); r.position.set(__mMX(j) - mx, 17, __mMZ(__mLIKES) - __mZD - __mBD / 2); r.visible = false; data.add(r); return r; });
  // scene 6: the flipped cell of LOAD's row, ringed red
  U.badRing = ring28(K.RED); U.badRing.position.set(__mMX(__mBADJ) - mx, 17, __mMZ(0) - mz); U.badRing.visible = false; mem.add(U.badRing);
  // the list running on: the PROGRAM block grows from row 0x04 over the free rows, then on, and its rows fill with cells
  U.xband = __mBlock(mw, 10, 1, K.BAND, K.SAGES, false, false); U.xband.visible = false; g.add(U.xband);
  U.xcells = new THREE.InstancedMesh(__mCell(), mat('#ffffff'), __mNXC * 8);
  const tmp = new THREE.Object3D(), cOn = new THREE.Color(K.ON), cOff = new THREE.Color(K.OFF); U.tmp = tmp;
  for (let k = 0; k < __mNXC; k++) for (let j = 0; j < 8; j++) {
    const jb = 4 + k === __mJA ? __mJBITS[j] === '1' : ((k * 37 + j * 11 + (k >> 2)) % 5) < 2;
    tmp.position.set(__mMX(j), 10, __mMZ(4 + k)); tmp.updateMatrix(); U.xcells.setMatrixAt(k * 8 + j, tmp.matrix); U.xcells.setColorAt(k * 8 + j, jb ? cOn : cOff);
  }
  // (never culled: its bounds are reckoned from the first rows, and scene 8 looks only at the far end of the list)
  U.xcells.count = 0; U.xcells.frustumCulled = false; U.insK = 0; g.add(U.xcells);
  U.xnums = __mSTR.map((base, i) => { const m = ink(100, __mNUM * __mRP, __mStripDraw(base), { ppu: i ? 5 : 6, lit: false, state: { n: 0 } }); m.position.set(-550, 10.2, __mMZ(base) - __mRP / 2 + __mNUM * __mRP / 2); m.visible = false; g.add(m); return m; });
  // scene 8: the jump row's words, the two rows inserted, the rings, the arrows in the gutter and the dot that runs them
  U.jword = ink(170, 30, (c, W, H, s) => { if (s) txt(c, 'JUMP 0x84', 4, H / 2 + 1, 18, { font: 'mono', weight: 700, col: __mK.INK, base: 'middle' }); }, { ppu: 8, lit: false, state: null });
  U.jword.position.set(-262 + 85, 10.25, __mMZ(__mJA)); U.jword.visible = false; U.jword.material.depthWrite = false; g.add(U.jword);
  U.newRows = __mNEW.map((bits) => { const row = []; for (let j = 0; j < 8; j++) { const m = new THREE.Mesh(__mCell(), mat(bits[j] === '1' ? K.ON : K.OFF)); m.visible = false; g.add(m); row.push(m); } return row; });
  U.jpair = ink(460, 70, __mRingDraw, { ppu: 8, lit: false, state: null }); U.jpair.position.set(-602 + 230, 10.3, __mMZ(__mJA + 1) + __mRP / 2); U.jpair.visible = false; U.jpair.material.depthWrite = false; g.add(U.jpair);
  U.jrings = []; for (let i = 0; i < 5; i++) { const r = ink(460, 36, __mRingDraw, { ppu: 8, lit: false, state: null }); r.position.set(-602 + 230, 10.3, 0); r.visible = false; r.material.depthWrite = false; g.add(r); U.jrings.push(r); }
  U.jarc = __mArc(g, __mJA, __mJB, __mJW);
  U.knots = __mKNOTS.map(([a, b, w]) => __mArc(g, a, b, w));
  U.jdot = new THREE.Mesh(__shared('mjdot', () => new THREE.SphereGeometry(5, 16, 10)), glow(K.LED)); U.jdot.userData.flat = true; U.jdot.visible = false; g.add(U.jdot);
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
  // ── scene 7: the assembler, left of the memory: a sage machine with a word slot, an upright card, a gold stamp ──
  const am = new THREE.Group(); am.position.set(__mAS.x, 0, __mAS.z); g.add(am); U.am = am;
  const mach = new THREE.Group(); am.add(mach); U.mach = mach;
  mach.add(rbox(170, 34, 130, K.SAGE, { r: 6, bevel: 1, side: K.SAGES }));
  const slot = rbox(62, 1.6, 36, K.CHS, { r: 2 }); slot.position.set(-45, 34, 25); mach.add(slot);
  const card = new THREE.Group(); card.position.set(-12, 34, -48); card.rotation.x = -.3; mach.add(card);
  card.add(rbox(152, 112, 4, K.CREAM, { r: 3, side: K.CREAMS }));
  U.card = __mFront(146, 106, __mCardDraw, 9); U.card.position.set(0, 56, 2.15); card.add(U.card);
  const stp = new THREE.Group(); stp.position.set(55, 34, 30); mach.add(stp);
  stp.add(rbox(42, 8, 42, K.GOLD, { r: 1.5, bevel: .5, side: K.GOLDS }));
  U.plunger = rbox(28, 18, 28, K.GOLD, { r: 1.2, bevel: .4, side: K.GOLDS }); U.plunger.position.y = 18; stp.add(U.plunger);
  const af = __mFront(166, 28, (c, W, H) => txt(c, 'ASSEMBLER', W / 2, H / 2 + 1, 17, { font: 'cond', weight: 800, col: K.INK, align: 'center', base: 'middle', track: .14 })); af.position.set(0, 17, 65.15); mach.add(af);
  U.chute = rbox(196, 3, 42, K.CREAMS, { r: 2 }); U.chute.position.set(-40, 0, 128); am.add(U.chute);
  U.blocks = ['LOAD', 'ADD', 'STORE'].map((w, i) => {
    const q = new THREE.Group(); q.add(rbox(58, 12, 32, K.CREAM, { r: 2, bevel: .6, side: K.CREAMS }));
    const t = ink(56, 30, (c, W, H) => txt(c, w, W / 2, H / 2 + 1, 16, { font: 'cond', weight: 800, col: K.INK, align: 'center', base: 'middle', track: .06 }), { ppu: 10, lit: false, state: 1 }); t.position.y = 12.2; q.add(t);
    q.userData.home = [-105 + i * 64, 3, 128]; q.visible = false; am.add(q); return q;
  });
  // the stamp's mouth, where the cells it writes leave from (memcore coordinates)
  U.mouth = [__mAS.x + 55, 46, __mAS.z + 30];
  // ── scene 9: the other control unit, a flat drawing always square to the screen, and the dashed arrow to it ──
  const fam = new THREE.Group(); fam.position.set(__mFAM[0], __mFAM[1], __mFAM[2]); g.add(fam); U.fam = fam;
  const face = new THREE.Group(); fam.add(face);
  U.x86 = ink(150, 104, __mX86Draw, { ppu: 14, lit: false, state: null }); U.x86.rotation.x = Math.PI / 2; U.x86.scale.setScalar(__mFAMS); U.x86.castShadow = false; U.x86.userData.flat = true; face.add(U.x86);
  const q4 = new THREE.Quaternion();
  U.x86.onBeforeRender = (r, sc, cam) => { fam.updateWorldMatrix(true, false); fam.getWorldQuaternion(q4).invert().multiply(cam.quaternion); face.quaternion.copy(q4); face.updateMatrixWorld(true); };
  fam.visible = false;
  const A0 = [__mIRX(3.5), 34, __mIRZ - 26], A1 = [__mFAM[0] - 80 * __mFAMS, __mFAM[1] + 20 * __mFAMS, __mFAM[2] - 18 * __mFAMS];
  U.dashT = []; for (let i = 0; i <= 28; i++) { const t = i / 28; U.dashT.push([A0[0] + (A1[0] - A0[0]) * t, A0[1] + (A1[1] - A0[1]) * t + Math.sin(Math.PI * t) * 90, A0[2] + (A1[2] - A0[2]) * t]); }
  U.dash = []; for (let i = 1; i <= 28; i += 2) { const m = __mRod(K.INK, 1.1); __mSetRod(m, U.dashT[i - 1], U.dashT[i]); m.visible = false; g.add(m); U.dash.push(m); }
  U.dashHd = new THREE.Mesh(__shared('mjhead', () => new THREE.ConeGeometry(4.6, 10, 12)), glow(K.INK)); U.dashHd.userData.flat = true;
  { const a = U.dashT[27], b = U.dashT[28], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1; U.dashHd.position.set(b[0], b[1], b[2]); U.dashHd.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3((b[0] - a[0]) / L, (b[1] - a[1]) / L, (b[2] - a[2]) / L)); }
  U.dashHd.visible = false; g.add(U.dashHd);
  g.traverse(o => { if (o.isMesh && !o.userData.flat) { o.castShadow = true; o.receiveShadow = true; } });
  g.userData = U;
  return g;
}
function update(g, p, ch) {
  const U = g.userData, K = __mK;
  const v = (n, d) => Number.isFinite(ch[n]) ? ch[n] : (d ?? 0);
  const memhi = v('memhi'), cpuhi = v('cpuhi'), mopen = __mC(v('mopen', 1)), copen = __mC(v('copen', 1));
  const step = Math.max(0, Math.min(18, v('step'))), mc = Math.max(0, Math.min(2, v('mc'))), many = Math.max(0, Math.min(1.6, v('many')));
  const w01 = Math.max(0, Math.min(8, v('w01', 8))), bad = __mC(v('bad')), asm = __mC(v('asm')), words = __mC(v('words')), stamp = __mC(v('stamp'));
  const runc = Math.max(0, Math.min(3, v('run'))), jump = __mC(v('jump')), ins = __mC(v('insert')), wrong = __mC(v('wrong')), knots = __mC(v('knots'));
  const famK = __mC(v('fam')), xfer = __mC(v('xfer'));
  const settled = mc > 1.5;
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
  let pc = '', pcHot = false, act = -1, actCol = null, mark = false, irBits = '', irRed = -1, fields = [], fRed = -1, op = -1, hot = null, regHot = -1, src = -1;
  let r1 = '', val = '41', bits13 = __m41, flip = false, pulse = false, done = Math.min(3, Math.floor((step + 1e-6) / 6)), dRings = null;
  let tok = null, dots = null, litA = false, litD = false, wR = 0, wA = 0;
  const lights = [], trains = [];
  const ride = (T, R, k, pool) => { const S = __mSeg(T), at = __mFind(T, S, __mC(k) * S.L); lights.push([pool, R, at]); return at.p; };
  const quiet = () => { act = -1; mark = false; fields = []; op = -1; hot = null; regHot = -1; src = -1; irBits = ''; tok = null; dots = null; lights.length = 0; trains.length = 0; litA = litD = false; wR = 0; pcHot = false; };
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
      if (s >= 3 && s < 4) { wA = 1; wR = 1; mark = s > 3.92; tok = { v: '0x0D', at: ride(__mADT(13), __mPCR(13), __mE(s - 3), U.trA) }; }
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
      if (s >= 3 && s < 4) { wA = 1; wR = 1; mark = s > 3.92; regHot = 1; tok = { v: '0x0D', at: ride(__mADT(13), __mPCR(13), __mE(s - 3), U.trA) }; }
      if (s >= 4 && s < 5) { mark = true; regHot = s < 4.3 ? 1 : -1; tok = { v: '42', at: ride(__mVALT.slice().reverse(), __mVALR.slice().reverse(), __mE(s - 4), U.trD) }; if (s > 4.94) { val = '42'; bits13 = __m42; flip = true; pulse = true; } }
      if (s >= 5) { val = '42'; bits13 = __m42; flip = true; pulse = true; }
    }
    if (s >= 5.5) pcHot = true;
  }
  if (step >= 18) { val = '42'; bits13 = __m42; flip = mc < .3; pulse = mc < .3; done = 3; pcHot = false; }
  // settled (scene 6 on): the laps are over, nothing of them stays ringed
  if (settled) { done = 0; act = -1; regHot = -1; pcHot = false; mark = false; }
  let head = run ? L : null;
  // ── the list runs on ── (scene 8 inserts two rows: the list is two rows longer from then on)
  const insK = __mE(__mW(ins, 0, .3)), mf = many * __mNX, nx = Math.min(__mNXC, Math.floor(mf + 1e-6));
  const extra = mf > .01 ? 2 * insK : 0, push = (Math.max(0, mf - 8) + extra) * __mRP;
  if (many > .002) {
    head = 3 + mf; pc = __mHEX(Math.min(255, Math.round(head))); quiet(); irBits = __mBITS[Math.floor(head * 1.7) % 4];
    flip = false; pulse = false; litA = litD = true; wA = 0;
  }
  // ── scene 6: one cell of LOAD's row flipped; the row is read, and its address now names the wrong row ──
  const badK = __mE(__mW(bad, 0, .25));
  if (bad > .002) {
    quiet(); pc = '0x00'; flip = false; pulse = false;
    if (bad >= .3 && bad < .5) { act = 0; hot = 'ir'; dots = { k: __mW(bad, .3, .5), bits: __mBADB, from: 0 }; ride(__mDOTT(0, 0), __mDOTR(0), __mE(__mW(bad, .3, .44)), U.trD); }
    if (bad >= .5) { irBits = __mBADB; irRed = __mBADJ; }
    if (bad >= .52) { const k = __mW(bad, .52, .64); fields = [k > .05 ? 'LOAD' : '', k > .4 ? 'R1' : '', k > .7 ? '0x0C' : '']; op = 0; fRed = 2; if (bad < .64) hot = 'dec'; }
    if (bad >= .64 && bad < .9) tok = { v: '0x0C', at: ride(__mADT(12), __mPCR(12), __mE(__mW(bad, .64, .9)), U.trA) };
    if (bad >= .88) dRings = [[0, K.RED], [1, K.GRN]];
  }
  // ── scene 7: the three rows read in turn, each one's assembly appearing beside its cells ──
  if (runc > .001 && runc < 2.999) {
    const i = Math.min(2, Math.floor(runc)), f = runc - i;
    quiet(); pc = __mHEX(i); pcHot = f < .3; act = i;
    if (f < .3) { hot = 'ir'; dots = { k: __mW(f, 0, .3), bits: __mBITS[i], from: i }; ride(__mDOTT(0, i), __mDOTR(i), __mE(__mW(f, 0, .22)), U.trD); }
    else irBits = __mBITS[i];
    fields = [f > .35 ? __mOPS[i][0] : '', f > .5 ? __mOPS[i][1] : '', f > .65 ? __mOPS[i][2] : '']; op = f > .35 ? i : -1; if (f >= .3 && f < .7) hot = 'dec';
  }
  if (runc > .001) done = 0;
  const names = runc > .3 ? Math.min(3, Math.floor(runc - .3) + 1) : 0;
  // ── scene 9: row 0x01 read and decoded once more, before its cells ride to the other chip ──
  if (xfer > .002) {
    quiet(); pc = '0x01';
    const f = __mW(xfer, 0, .26);
    if (f < 1) { act = 1; hot = 'ir'; pcHot = f < .3; dots = { k: f, bits: __mBITS[1], from: 1 }; ride(__mDOTT(0, 1), __mDOTR(1), __mE(__mW(f, 0, .75)), U.trD); }
    else irBits = __mBITS[1];
    const k = __mW(xfer, .24, .32); fields = [k > .05 ? 'ADD' : '', k > .4 ? 'R1' : '', k > .7 ? '1' : '']; op = k > .05 ? 1 : -1;
  }
  reink(U.mtop, { act: act >= 0 && act < 12 ? act : -1, actCol, done, names, prog: 4 + Math.min(8, nx), mc: mc > .5 && !settled && many < .02 });
  reink(U.dtop, { mark, val, pulse, rings: dRings, base: 12 + Math.max(0, nx - 8 + Math.round(extra)) });
  reink(U.cutop, { pc, hot: pcHot ? 'pc' : hot, fields, op, src, red: fRed });
  reink(U.rtop, { v: ['0', r1 || '0', '0', '0'], hot: regHot });
  // ── the rows' cells: LOAD's flipped cell (scene 6), row 0x01 written by hand or by the assembler's stamp (scenes 6, 7) ──
  const sN = 10 * __mW(stamp, .6, 1), mouth = [U.mouth[0] - U.mx, U.mouth[1], U.mouth[2] - U.mz];
  for (let i = 0; i < __mN; i++) {
    const row = U.mcells[i]; if (!row) continue;
    for (let j = 0; j < 8; j++) {
      const m = row[j];
      let b = i === __mLIKES ? bits13 : __mBITS[i];
      const f8 = i === __mLIKES && flip && (j === 6 || j === 7), bj = i === 0 && j === __mBADJ && badK > .02;
      if (bj && badK > .5) b = __mBADB;
      m.material = mat(bj && badK > .3 ? K.RED : b[j] === '1' ? K.ON : K.OFF);
      m.scale.y = bj ? 1 + .8 * badK : 1; m.position.y = f8 || (bj && badK > .5) ? 16 : 10 + (bj ? 6 * badK : 0);
      if (i === 1) {
        // a cell pressed in by hand drops into its place; a cell the stamp writes hops there from the stamp's mouth
        const hf = __mC(w01 - j), sf = __mC((sN - j) / 3), tx = __mMX(j) - U.mx, tz = __mMZ(1) - U.mz;
        if (hf >= sf) { m.visible = hf > .001; m.position.set(tx, 10 + (1 - __mE(hf)) * 22, tz); }
        else { const e = __mE(sf), q = __mLerp(mouth, [tx, 10, tz], e); m.visible = true; m.position.set(q[0], q[1] + Math.sin(Math.PI * e) * 60, q[2]); }
      }
    }
  }
  U.badRing.visible = badK > .5 && memK > .99;
  U.data.position.z = U.dataZ + push;
  __mSetRod(U.rail, [__mRX, 3, __mZP], [__mRX, 3, __mMEM.z1 - 8 + push]);
  U.flipRings.forEach(r => { r.visible = flip && memK > .99; });
  U.ir.forEach((m, j) => { m.visible = irBits.length === 8 && cpuK > .99; if (m.visible) { const red = irRed === j; m.material = mat(red ? K.RED : irBits[j] === '1' ? K.ON : K.OFF); m.scale.y = red ? 1.8 : 1; } });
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
  // ── the list: its cells (rows after 0x82 slide two places down as two rows are inserted), its band, its addresses ──
  if (Math.abs(U.insK - insK) > 1e-4) {
    U.insK = insK; const t = U.tmp;
    for (let k = __mJA - 3; k < __mNXC; k++) { const dz = 4 + k > __mJA ? 2 * insK * __mRP : 0; for (let j = 0; j < 8; j++) { t.position.set(__mMX(j), 10, __mMZ(4 + k) + dz); t.updateMatrix(); U.xcells.setMatrixAt(k * 8 + j, t.matrix); } }
    U.xcells.instanceMatrix.needsUpdate = true;
  }
  U.xcells.count = nx * 8; U.xcells.visible = nx > 0;
  // the PROGRAM block's front runs down over the free rows (their block shrinks before it), then pushes DATA along
  const Lb = (mf + extra) * __mRP, front = __mZF + Math.min(Lb, __mZD - __mZF), fl = __mZD - front;
  U.xband.visible = mf > .01; if (U.xband.visible) { U.xband.scale.z = Lb; U.xband.position.set(U.mem.position.x, 0, __mZF + Lb / 2); }
  U.free.visible = fl > .5; if (U.free.visible) { U.free.scale.z = fl / (__mZD - __mZF); U.free.position.z = (front + __mZD) / 2 - U.mem.position.z; }
  const rows = 4 + nx + (extra > 1 ? 2 : 0), rip = __mW(ins, .5, .95), hotTo = wrong < .02 && rip > 0 ? __mJB + 1 + Math.ceil(rip * 11) : 0;
  U.xnums.forEach((m, i) => { const base = __mSTR[i], n = Math.max(0, Math.min(__mNUM, rows - base)); m.visible = n > 0; if (n > 0) reink(m, { n, h0: __mJB + 1, h1: hotTo }); });
  // ── scene 8: the jump in the gutter ──
  const jOn = nx > __mJA + 8 - 4;
  U.jword.visible = jOn && jump > .05; if (U.jword.visible) reink(U.jword, 1);
  // the gap opens first, then the two new rows slide in sideways from the right, into it (horizontal, as things come apart)
  const newK = [0, 1].map(r => __mE(__mW(ins, .2 + r * .06, .44 + r * .06)));
  U.newRows.forEach((row, r) => {
    const e = newK[r];
    row.forEach((m, j) => { m.visible = jOn && e > .001; if (m.visible) m.position.set(__mMX(j) + (1 - e) * 380, 10, __mMZ(__mJA + 1 + r)); });
  });
  const rings = [];
  if (jOn) {
    if (jump > .02 && ins < .02) rings.push([__mJA, K.LED]);
    if (jump > .9 && ins < .02) rings.push([__mJB, K.LED]);
    if (wrong > .62) rings.push([__mJB, K.RED], [__mJB + 2, K.GRN]);
  }
  U.jrings.forEach((r, i) => { const q = rings[i]; r.visible = !!q; if (q) { r.position.z = __mMZ(q[0]); reink(r, q[1]); } });
  // the two rows inserted: one outline round the pair once both are in, so they read as new, until the jump lands on one
  U.jpair.visible = jOn && newK[1] > .98 && wrong < .02; if (U.jpair.visible) reink(U.jpair, K.LED);
  let dotAt = null, dotCol = K.LED;
  if (!jOn) { __mArcSet(U.jarc, 0, K.INK); }
  else if (wrong > .001) { const at = __mArcSet(U.jarc, __mW(wrong, 0, .6), K.RED); if (wrong < .6) { dotAt = at && at.p; dotCol = K.RED; } }
  else if (jump >= .8) __mArcSet(U.jarc, 1, ins > .02 ? K.INK : K.LED);
  else { const k = __mW(jump, .2, .8), at = __mArcSet(U.jarc, k, K.LED); if (k > 0 && k < 1) dotAt = at && at.p; }
  U.jdot.visible = !!dotAt; if (dotAt) { U.jdot.position.set(dotAt[0], dotAt[1] + 2, dotAt[2]); U.jdot.material = glow(dotCol); }
  U.knots.forEach((A, j) => __mArcSet(A, jOn ? __mW(knots, j * .15, j * .15 + .45) : 0, K.RED));
  // ── scene 7: the assembler ──
  U.mach.visible = asm > .002; U.mach.scale.y = Math.max(.001, __mE(asm));
  U.chute.visible = words > .002 || asm > .002;
  U.blocks.forEach((q, i) => {
    const k = __mW(words, i * .25, i * .25 + .5), h = q.userData.home; q.visible = k > .002;
    let x = h[0], y = h[1] + (1 - __mE(k)) * 60, z = h[2];
    if (i === 1) { const m = __mE(__mW(stamp, 0, .35)); x += (-45 - h[0]) * m; y += (30 - h[1]) * m + Math.sin(Math.PI * m) * 40; z += (25 - h[2]) * m; }
    q.position.set(x, y, z);
  });
  reink(U.card, { hot: stamp > .35 && runc < .001 ? 1 : -1 });
  U.plunger.position.y = 18 - 9 * Math.sin(Math.PI * __mW(stamp, .45, .62));
  // ── scene 9: the other control unit, the dashed arrow to it, the eight cells riding it ──
  U.fam.visible = famK > .002; U.fam.scale.setScalar(Math.max(.001, __mE(famK)));
  const dk = __mW(xfer, .3, .6);
  U.dash.forEach((m, i) => { m.visible = dk * U.dash.length > i + .2; });
  U.dashHd.visible = dk > .98;
  if (xfer > .3 && xfer < .76) __mTrain(U.dots, __mBITS[1], U.dashT, __mW(xfer, .3, .76), 14);
  reink(U.x86, { hit: xfer > .75 });
  void head;
}
