// Chapter 2: memory and the processor, drawn to be read with the sound off (creator, 2026-11-14).
// It opens on chapter 1's SoC on the logic board with a memory chip right next to it. The memory chip opens into ONE
// linear memory, addresses 0x00 … 0x0F in hex: PROGRAM at the top (0x00 …), free rows, DATA at the bottom (0x0C …), where
// 0x0D is the variable `likes`, its thumb and its value. The SoC opens as an exploded stack (the lid lifts off, the die
// rises) and the die grows into a block diagram as the textbooks draw it: CONTROL UNIT (PC, INSTRUCTION REGISTER,
// DECODER with its opcode table), REGISTERS R0–R3, and the ALU (chapter 1's gate cascade, its own node `gates`, set
// into the slot left for it). ADDRESS and DATA buses run on the paper between memory and the CPU.
//
// An instruction is 8 cells: 2 opcode (00 LOAD, 01 ADD, 10 STORE, 11 JUMP), 2 register (R0–R3), 4 address or number.
// 0x00 LOAD R1 ← 0x0D, 0x01 ADD R1 + 1, 0x02 STORE R1 → 0x0D.
//
// Channels: memhi, cpuhi (a chip rings), mopen (the memory chip opens into the memory), copen (the SoC's stack comes
// apart and the die becomes the diagram; the board sinks into the paper), step 0 → 18 (three laps of six: 0 PC's
// address goes out, 1 the row's cells ride in to the IR, 2 the decoder splits the fields, 3 the instruction's own
// address or number goes where it says, 4 the value moves, 5 PC steps on), mc (MACHINE CODE card), many (the memory
// runs on toward the viewer, PC racing), phone (the phone card shows).
const __mK = { ON: '#e07a5c', OFF: '#7d8895', SAGE: '#86937a', SAGES: '#5f6854', CH: '#3b4046', CHS: '#272b30', CREAM: '#f4ecd8', CREAMS: '#d9ccad', WIN: '#fbf6ea', GOLD: '#c9a24e', GOLDS: '#a2803a', RED: '#d0402c', GRN: '#3f9a5a', LED: '#ff6a3d', PALE: '#f2b9a2', INK: '#26282c', SOFT: '#6b6f74', MEM: '#d3ccba', MEMS: '#b3ab97', SLATE: '#5b6b7a',
  BRD: '#3e5250', BRDS: '#2b3a39', TRACE: '#5f7c78', PAD: '#cfae68', SUB: '#20262a', SUBS: '#14181b', LID: '#1b1d21', LIDS: '#101114', DIE: '#33393c', DIES: '#24292b', SILK: '#e8e4d8' };
const __mN = 16, __mNX = 90, __mRP = 34;
const __mBITS = ['00011101', '01010001', '10011101', '11000000', '00000000', '00000000', '00000000', '00000000', '00000000', '00000000', '00000000', '00000000', '00000111', '00101001', '01011000', '00000000'];
const __m41 = '00101001', __m42 = '00101010', __mLIKES = 13;
const __mOPS = [['LOAD', 'R1', '0x0D'], ['ADD', 'R1', '1'], ['STORE', 'R1', '0x0D']];
const __mHEX = (n, w) => '0x' + n.toString(16).toUpperCase().padStart(w || 2, '0');
// memory: plate x -640 … -120, rows from z -300; columns: region strip -640…-600, address -600…-500, cells, var -250…-130
const __mMX = (j) => -476 + j * 28, __mMZ = (i) => -300 + i * __mRP;
const __mMEM = { x0: -640, x1: -120, z0: -356, z1: 235 };
// CPU: plate x 0 … 600, z -290 … 220; control unit x 20 … 600, z -270 … -70; registers x 20 … 260, z -40 … 200; ALU slot centre (430, 75)
const __mCPU = { x0: 0, x1: 600, z0: -290, z1: 220 };
const __mCU = { x0: 20, z0: -270, w: 580, d: 200 };
const __mIRX = (j) => __mCU.x0 + 165 + j * 32, __mIRZ = __mCU.z0 + 80;
const __mRG = { x0: 20, z0: -40, w: 240, d: 240 }, __mRZ = (i) => __mRG.z0 + 50 + i * 50;
const __mR1 = [__mRG.x0 + 150, 26, __mRZ(1)];
const __mALU = [430, 0, 75];
const __mBUSA = -230, __mBUSD = -55, __mBX = -100;
const __mFIELD = [[0, 2, '#e07a5c'], [2, 4, '#c9a24e'], [4, 8, '#6d8396']];
function __mC(v) { return Math.max(0, Math.min(1, v)); }
function __mW(v, a, b) { return __mC((v - a) / (b - a)); }
function __mE(k) { const t = __mC(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function __mLerp(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
function __mArc(a, b, k, h) { const p = __mLerp(a, b, k); p[1] += Math.sin(Math.PI * k) * h; return p; }
function __mPoly(pts) { let L = 0; const seg = []; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); seg.push([L, l, a, b]); L += l; } return (k) => { const u = __mC(k) * L; for (const [s0, l, a, b] of seg) if (u <= s0 + l + 1e-6) return __mLerp(a, b, l ? (u - s0) / l : 1); return pts[pts.length - 1].slice(); }; }
function __mCell() { return __shared('mcell', () => rbox(22, 5, 22, __mK.OFF, { r: 2, bevel: .6 }).geometry); }
function __mThumb(c, x, y, s, col) {
  if (typeof thumbIcon === 'function') { thumbIcon(c, x, y, s, true, col); return; }
  c.fillStyle = col; c.fillRect(x, y + s * .4, s * .22, s * .6); c.beginPath(); c.roundRect(x + s * .3, y + s * .3, s * .7, s * .7, s * .12); c.fill();
}
// ── the memory's top print (origin at x -638, z -338) ──
function __mMemDraw(c, W, H, s) {
  const K = __mK; s = s || {}; const X = (x) => x + 638, Z = (z) => z + 354;
  txt(c, 'MEMORY', X(-600), Z(-336), 15, { font: 'cond', weight: 800, col: K.INK, base: 'middle', track: .2 });
  const band = (i0, i1, fill, label, col) => {
    c.beginPath(); c.roundRect(X(-636), Z(__mMZ(i0) - 16), W - 8, (i1 - i0 + 1) * __mRP - 2, 6); c.fillStyle = fill; c.fill();
    c.save(); c.translate(X(-620), Z((__mMZ(i0) + __mMZ(i1)) / 2)); c.rotate(-Math.PI / 2); txt(c, label, 0, 1, 14, { font: 'cond', weight: 800, col, align: 'center', base: 'middle', track: .2 }); c.restore();
  };
  band(0, 3, '#8e9a82', 'PROGRAM', K.INK); band(12, 15, '#3b4046', 'DATA', K.CREAM);
  for (let i = 0; i < __mN; i++) {
    const z = Z(__mMZ(i)), dark = i >= 12, act = s.act === i, mark = s.mark === i;
    if (act || mark) { c.beginPath(); c.roundRect(X(-602), z - 16, W - 40, 32, 5); c.fillStyle = 'rgba(255,106,61,0.22)'; c.fill(); c.lineWidth = 3.5; c.strokeStyle = K.LED; c.stroke(); }
    txt(c, __mHEX(i), X(-550), z + 1, 21, { font: 'mono', weight: 700, col: dark ? K.CREAM : i < 4 ? K.INK : K.SOFT, align: 'center', base: 'middle' });
    if (i < 4 && s.done > i) { c.strokeStyle = K.GRN; c.lineWidth = 4; c.beginPath(); c.moveTo(X(-236), z); c.lineTo(X(-229), z + 7); c.lineTo(X(-216), z - 8); c.stroke(); }
  }
  // the variable: likes, its thumb, its value
  const z = Z(__mMZ(__mLIKES)), hot = !!s.pulse;
  __mThumb(c, X(-246), z - 11, 22, hot ? K.LED : K.CREAM);
  txt(c, 'likes', X(-219), z + 1, 17, { font: 'mono', weight: 700, col: K.CREAM, base: 'middle' });
  txt(c, s.val || '41', X(-160), z + 1, 22, { font: 'mono', weight: 700, col: hot ? K.LED : K.CREAM, base: 'middle' });
  if (s.mc) { c.lineWidth = 5; c.strokeStyle = K.LED; c.beginPath(); c.roundRect(X(-638), Z(__mMZ(0) - 18), W - 4, 4 * __mRP + 2, 7); c.stroke(); }
}
// ── the control unit's top print (origin at its far-left corner) ──
function __mCUDraw(c, W, H, s) {
  const K = __mK; s = s || {};
  txt(c, 'CONTROL UNIT', 12, 18, 15, { font: 'cond', weight: 800, col: K.INK, base: 'middle', track: .18 });
  txt(c, 'PROGRAM COUNTER', 15, 40, 11, { font: 'cond', weight: 800, col: K.INK, base: 'middle', track: .1 });
  c.beginPath(); c.roundRect(15, 48, 115, 62, 6); c.fillStyle = K.WIN; c.fill(); if (s.hot === 'pc') { c.lineWidth = 4; c.strokeStyle = K.LED; c.stroke(); }
  if (s.pc) txt(c, s.pc, 72, 80, s.pc.length > 4 ? 24 : 32, { font: 'mono', weight: 700, col: K.INK, align: 'center', base: 'middle' });
  txt(c, 'INSTRUCTION REGISTER', 148, 40, 11, { font: 'cond', weight: 800, col: K.INK, base: 'middle', track: .1 });
  c.beginPath(); c.roundRect(148, 48, 266, 62, 6); c.fillStyle = '#2f3438'; c.fill(); if (s.hot === 'ir') { c.lineWidth = 4; c.strokeStyle = K.LED; c.stroke(); }
  txt(c, 'DECODER', 148, 124, 11, { font: 'cond', weight: 800, col: K.INK, base: 'middle', track: .1 });
  c.beginPath(); c.roundRect(148, 132, 266, 58, 6); c.fillStyle = K.WIN; c.fill(); if (s.hot === 'dec') { c.lineWidth = 4; c.strokeStyle = K.LED; c.stroke(); }
  const f = s.fields || [];
  __mFIELD.forEach(([a, b, col], k) => {
    if (!f[k]) return;
    const x0 = 165 + a * 32 - 13, x1 = 165 + (b - 1) * 32 + 13, cx = (x0 + x1) / 2;
    c.strokeStyle = col; c.lineWidth = 3.5; c.beginPath(); c.moveTo(x0, 114); c.lineTo(x0, 120); c.lineTo(x1, 120); c.lineTo(x1, 114); c.stroke();
    c.beginPath(); c.roundRect(x0, 138, x1 - x0, 46, 5); c.fillStyle = col; c.globalAlpha = .2; c.fill(); c.globalAlpha = 1; c.lineWidth = 2; c.strokeStyle = col; c.stroke();
    txt(c, f[k], cx, 162, 24, { font: 'mono', weight: 700, col: K.INK, align: 'center', base: 'middle', max: x1 - x0 - 6 });
  });
  txt(c, 'OPCODES', 440, 40, 11, { font: 'cond', weight: 800, col: K.INK, base: 'middle', track: .1 });
  c.beginPath(); c.roundRect(436, 48, 132, 142, 6); c.fillStyle = K.WIN; c.fill();
  [['00', 'LOAD'], ['01', 'ADD'], ['10', 'STORE'], ['11', 'JUMP']].forEach(([b, w], i) => {
    const y = 66 + i * 34, on = s.op === i;
    if (on) { c.beginPath(); c.roundRect(440, y - 15, 124, 30, 5); c.fillStyle = 'rgba(224,122,92,0.28)'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = K.ON; c.stroke(); }
    txt(c, b, 450, y + 1, 19, { font: 'mono', weight: 700, col: on ? K.LED : K.SOFT, base: 'middle' });
    txt(c, w, 488, y + 1, 19, { font: 'cond', weight: 800, col: K.INK, base: 'middle', track: .06 });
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
  txt(c, 'ALU', X(__mALU[0]), Z(__mALU[2] + 92), 16, { font: 'cond', weight: 800, col: K.CREAMS, align: 'center', base: 'middle', track: .25 });
  c.strokeStyle = '#6a7276'; c.lineWidth = 2.5;
  c.beginPath(); c.moveTo(0, Z(__mBUSD)); c.lineTo(X(300), Z(__mBUSD)); c.stroke();
  c.beginPath(); c.moveTo(X(260), Z(__mRZ(1))); c.lineTo(X(300), Z(__mRZ(1))); c.moveTo(X(560), Z(140)); c.lineTo(X(560), Z(212)); c.lineTo(X(170), Z(212)); c.lineTo(X(170), Z(200)); c.stroke();
}
function __mPaperDraw(c) {
  const K = __mK;
  txt(c, 'ADDRESS BUS', 60, 14, 16, { font: 'cond', weight: 800, col: K.SOFT, align: 'center', base: 'middle', track: .12 });
  txt(c, 'DATA BUS', 60, 189, 16, { font: 'cond', weight: 800, col: K.SOFT, align: 'center', base: 'middle', track: .12 });
}
function __mTokDraw(c, W, H, s) { if (s) txt(c, s, W / 2, H / 2 + 1, s.length > 3 ? 26 : 34, { font: 'mono', weight: 700, col: __mK.INK, align: 'center', base: 'middle' }); }
function __mCardDraw(c, W, H) {
  const K = __mK; c.beginPath(); c.roundRect(2, 2, W - 4, H - 4, 8); c.fillStyle = K.CREAM; c.fill(); c.lineWidth = 2; c.strokeStyle = K.INK; c.stroke();
  txt(c, 'MACHINE CODE', 16, 22, 15, { font: 'cond', weight: 800, col: K.INK, base: 'middle', track: .16 });
  c.fillStyle = K.INK; c.fillRect(16, 36, W - 32, 1.5);
  __mThumb(c, 16, 50, 22, K.LED);
  txt(c, 'likes = likes + 1', 46, 62, 21, { font: 'mono', weight: 700, col: K.INK, base: 'middle' });
}
function __mPhoneDraw(c, W, H, s) {
  const K = __mK; s = s || {};
  c.beginPath(); c.roundRect(2, 2, W - 4, H - 4, 22); c.fillStyle = K.CREAM; c.fill(); c.lineWidth = 3; c.strokeStyle = K.INK; c.stroke();
  c.beginPath(); c.roundRect(10, 10, W - 20, H - 20, 16); c.fillStyle = '#1d2024'; c.fill();
  c.beginPath(); c.roundRect(20, 22, W - 40, (W - 40) * .56, 6); c.fillStyle = '#3d4a52'; c.fill();
  c.fillStyle = '#e8e2d2'; c.fillRect(20, 22 + (W - 40) * .56 + 12, W - 60, 8); c.fillStyle = '#8c939a'; c.fillRect(20, 22 + (W - 40) * .56 + 26, W - 90, 6);
  const cy = H * .66, hot = !!s.pulse;
  if (hot) { c.beginPath(); c.roundRect(18, cy - 34, W - 36, 68, 12); c.fillStyle = 'rgba(255,106,61,0.18)'; c.fill(); c.lineWidth = 3; c.strokeStyle = K.LED; c.stroke(); }
  __mThumb(c, 30, cy - 22, 44, K.LED);
  txt(c, String(s.n ?? 41), 88, cy + 3, 46, { font: 'mono', weight: 700, col: hot ? K.LED : '#f4ecd8', base: 'middle' });
}
function __mRod(col, r) { const m = new THREE.Mesh(__shared('mrod' + (r || 1.3), () => new THREE.CylinderGeometry(r || 1.3, r || 1.3, 1, 6).translate(0, .5, 0)), glow(col)); m.userData.flat = true; return m; }
function __mSetRod(m, A, B) {
  const L = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]) || 1e-4;
  m.position.set(A[0], A[1], A[2]); m.scale.set(1, L, 1);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3((B[0] - A[0]) / L, (B[1] - A[1]) / L, (B[2] - A[2]) / L));
}
function __mLine(g, pts, col, r) { const rods = []; for (let i = 1; i < pts.length; i++) { const m = __mRod(col, r); __mSetRod(m, pts[i - 1], pts[i]); g.add(m); rods.push(m); } return rods; }
function build(p) {
  const K = __mK, g = new THREE.Group(), U = {};
  // ── the logic board with the SoC and the memory chip beside it (they sink into the paper as the chips open) ──
  const brd = new THREE.Group(); g.add(brd); U.brd = brd;
  const bslab = rbox(1240, 8, 660, K.BRD, { r: 14, bevel: 1.5, side: K.BRDS }); bslab.position.set(-40, 0, -40); brd.add(bslab);
  const bprint = ink(1236, 656, (c) => {
    const X = (x) => x + 658, Z = (z) => z + 368;
    c.strokeStyle = K.TRACE; c.lineWidth = 2.2;
    for (let k = 0; k < 14; k++) { const z = -150 + k * 16; c.beginPath(); c.moveTo(X(-290), Z(z)); c.lineTo(X(-220), Z(z)); c.lineTo(X(-200), Z(z + 10)); c.lineTo(X(150), Z(z + 10)); c.stroke(); }
    for (let k = 0; k < 10; k++) { const x = 180 + k * 26; c.beginPath(); c.moveTo(X(x), Z(115)); c.lineTo(X(x), Z(190)); c.lineTo(X(x + 40), Z(230)); c.stroke(); }
    for (let k = 0; k < 8; k++) { const z = -160 + k * 26; c.beginPath(); c.moveTo(X(455), Z(z)); c.lineTo(X(520), Z(z)); c.lineTo(X(550), Z(z - 30)); c.stroke(); }
    c.strokeStyle = K.SILK; c.lineWidth = 2; c.strokeRect(X(-475), Z(-165), 190, 250); c.strokeRect(X(140), Z(-200), 320, 320);
    txt(c, 'MEMORY', X(-380), Z(108), 18, { font: 'cond', weight: 800, col: K.SILK, align: 'center', base: 'middle', track: .25 });
    txt(c, 'CPU', X(300), Z(140), 18, { font: 'cond', weight: 800, col: K.SILK, align: 'center', base: 'middle', track: .25 });
    c.fillStyle = K.PAD; for (let k = 0; k < 6; k++) { c.fillRect(X(-560), Z(-250 + k * 22), 14, 12); c.fillRect(X(480 + k * 18), Z(200), 10, 16); }
  }, { ppu: 3, lit: false, state: 1 }); bprint.position.set(-40, 8.15, -40); brd.add(bprint);
  const soc = new THREE.Group(); soc.position.set(300, 8, -40); brd.add(soc); U.soc = soc;
  soc.add(rbox(300, 8, 300, K.SUB, { r: 6, side: K.SUBS }));
  const pads = []; for (let i = 0; i < 17; i++) for (let k = 0; k < 17; k++) { const x = (i - 8) * 16, z = (k - 8) * 16; if (Math.abs(x) < 80 && Math.abs(z) < 62) continue; pads.push([x, z]); }
  const padM = new THREE.InstancedMesh(__shared('mpad', () => new THREE.CylinderGeometry(4.2, 4.2, 2, 10).translate(0, 1, 0)), mat('#d8b25a'), pads.length), po = new THREE.Object3D();
  pads.forEach(([x, z], i) => { po.position.set(x, 8, z); po.updateMatrix(); padM.setMatrixAt(i, po.matrix); }); soc.add(padM);
  U.die = new THREE.Group(); U.die.position.y = 8; soc.add(U.die);
  U.die.add(rbox(132, 6, 96, K.DIE, { r: 3, side: K.DIES }));
  const dt = ink(130, 94, (c, W, H) => { c.fillStyle = '#3b4346'; [[6, 6, 50, 40], [62, 6, 30, 18], [98, 6, 26, 18], [62, 28, 62, 18], [6, 52, 118, 36]].forEach(r => c.fillRect(...r)); c.fillStyle = '#b89a5e'; for (let x = 3; x < W - 2; x += 4) { c.fillRect(x, 1, 2, 2); c.fillRect(x, H - 3, 2, 2); } }, { ppu: 6, lit: false, state: 1 }); dt.position.y = 6.15; U.die.add(dt);
  U.lid = new THREE.Group(); soc.add(U.lid);
  U.lid.add(rbox(264, 18, 264, K.LID, { r: 8, bevel: 1.2, side: K.LIDS }));
  U.lidRing = ink(260, 260, (c, W, H, s) => { if (s) { c.lineWidth = 6; c.strokeStyle = K.LED; c.beginPath(); c.roundRect(4, 4, W - 8, H - 8, 10); c.stroke(); } }, { ppu: 4, lit: false, state: null }); U.lidRing.position.y = 18.2; U.lid.add(U.lidRing);
  const mchip = new THREE.Group(); mchip.position.set(-380, 8, -40); brd.add(mchip); U.mchip = mchip;
  mchip.add(rbox(186, 6, 246, K.SUB, { r: 5, side: K.SUBS }));
  U.mlid = new THREE.Group(); U.mlid.position.y = 6; mchip.add(U.mlid);
  U.mlid.add(rbox(170, 16, 230, K.LID, { r: 7, bevel: 1, side: K.LIDS }));
  U.mlidRing = ink(166, 226, (c, W, H, s) => { if (s) { c.lineWidth = 6; c.strokeStyle = K.LED; c.beginPath(); c.roundRect(4, 4, W - 8, H - 8, 10); c.stroke(); } }, { ppu: 4, lit: false, state: null }); U.mlidRing.position.y = 16.2; U.mlid.add(U.mlidRing);
  // ── the memory: one linear list of rows, PROGRAM and DATA apart ──
  const mem = new THREE.Group(); mem.position.set((__mMEM.x0 + __mMEM.x1) / 2, 0, (__mMEM.z0 + __mMEM.z1) / 2); g.add(mem); U.mem = mem;
  const mw = __mMEM.x1 - __mMEM.x0, md = __mMEM.z1 - __mMEM.z0;
  mem.add(rbox(mw, 10, md, K.MEM, { r: 8, bevel: 1, side: K.MEMS }));
  U.mtop = ink(mw - 4, md - 4, __mMemDraw, { ppu: 8, lit: false, state: null }); U.mtop.position.y = 10.2; mem.add(U.mtop);
  U.mcells = [];
  for (let i = 0; i < __mN; i++) { const row = []; for (let j = 0; j < 8; j++) { const m = new THREE.Mesh(__mCell(), mat(K.OFF)); m.position.set(__mMX(j) - mem.position.x, 10, __mMZ(i) - mem.position.z); mem.add(m); row.push(m); } U.mcells.push(row); }
  U.xplate = box(mw, 9.6, 1, K.MEM); g.add(U.xplate);
  U.xcells = new THREE.InstancedMesh(__mCell(), mat('#ffffff'), __mNX * 8);
  const tmp = new THREE.Object3D(), cOn = new THREE.Color(K.ON), cOff = new THREE.Color(K.OFF);
  for (let k = 0; k < __mNX; k++) for (let j = 0; j < 8; j++) { tmp.position.set(__mMX(j), 9.6, __mMZ(__mN + k)); tmp.updateMatrix(); U.xcells.setMatrixAt(k * 8 + j, tmp.matrix); U.xcells.setColorAt(k * 8 + j, ((k * 37 + j * 11 + (k >> 2)) % 5) < 2 ? cOn : cOff); }
  U.xcells.count = 0; g.add(U.xcells);
  U.xnum = ink(100, 14 * __mRP, (c, W, H, n) => { for (let k = 0; k < Math.min(14, n || 0); k++) txt(c, __mHEX(16 + k), 50, k * __mRP + __mRP / 2 + 1, 21, { font: 'mono', weight: 700, col: K.SOFT, align: 'center', base: 'middle' }); }, { ppu: 6, lit: false, state: 0 });
  U.xnum.position.set(-550, 9.9, __mMZ(__mN) - __mRP / 2 + 7 * __mRP); g.add(U.xnum);
  U.slider = rbox(14, 22, 30, K.GOLD, { r: 2, bevel: .6, side: K.GOLDS }); g.add(U.slider);
  // ── the CPU: the die grown into the block diagram ──
  const cpu = new THREE.Group(); cpu.position.set((__mCPU.x0 + __mCPU.x1) / 2, 0, (__mCPU.z0 + __mCPU.z1) / 2); g.add(cpu); U.cpu = cpu;
  const cw = __mCPU.x1 - __mCPU.x0, cd = __mCPU.z1 - __mCPU.z0;
  cpu.add(rbox(cw, 12, cd, K.DIE, { r: 10, bevel: 1.2, side: K.DIES }));
  U.ctop = ink(cw - 4, cd - 4, __mCPUDraw, { ppu: 6, lit: false, state: 1 }); U.ctop.position.y = 12.2; cpu.add(U.ctop);
  const cuG = new THREE.Group(); cuG.position.set(__mCU.x0 + __mCU.w / 2 - cpu.position.x, 12, __mCU.z0 + __mCU.d / 2 - cpu.position.z); cpu.add(cuG);
  cuG.add(rbox(__mCU.w, 14, __mCU.d, K.SAGE, { r: 6, bevel: 1, side: K.SAGES }));
  U.cutop = ink(__mCU.w - 4, __mCU.d - 4, __mCUDraw, { ppu: 8, lit: false, state: null }); U.cutop.position.y = 14.2; cuG.add(U.cutop);
  U.ir = []; for (let j = 0; j < 8; j++) { const m = new THREE.Mesh(__mCell(), mat(K.OFF)); m.position.set(__mIRX(j) - __mCU.x0 - __mCU.w / 2, 14, __mIRZ - __mCU.z0 - __mCU.d / 2); m.visible = false; cuG.add(m); U.ir.push(m); }
  const rgG = new THREE.Group(); rgG.position.set(__mRG.x0 + __mRG.w / 2 - cpu.position.x, 12, __mRG.z0 + __mRG.d / 2 - cpu.position.z); cpu.add(rgG);
  rgG.add(rbox(__mRG.w, 14, __mRG.d, K.CH, { r: 6, bevel: 1, side: K.CHS }));
  U.rtop = ink(__mRG.w - 4, __mRG.d - 4, __mRegDraw, { ppu: 8, lit: false, state: null }); U.rtop.position.y = 14.2; rgG.add(U.rtop);
  // ── the buses on the paper ──
  U.buses = new THREE.Group(); g.add(U.buses);
  __mLine(U.buses, [[__mMEM.x1, 3, __mBUSA - 4], [__mCU.x0, 3, __mBUSA - 4]], '#b9a26a', 1.6); __mLine(U.buses, [[__mMEM.x1, 3, __mBUSA + 4], [__mCU.x0, 3, __mBUSA + 4]], '#b9a26a', 1.6);
  for (const o of [-8, 0, 8]) __mLine(U.buses, [[__mMEM.x1, 3, __mBUSD + o], [__mCPU.x0 + 2, 3, __mBUSD + o]], '#b9a26a', 1.6);
  U.busNames = ink(120, 200, __mPaperDraw, { ppu: 8, lit: false, state: 1 }); U.busNames.position.set(-60, .3, -150); U.buses.add(U.busNames);
  U.lit = { a: __mLine(g, [[__mMEM.x1, 4, __mBUSA], [__mCU.x0, 4, __mBUSA]], K.LED, 2.2), d: __mLine(g, [[__mMEM.x1, 4, __mBUSD], [__mCPU.x0 + 2, 4, __mBUSD]], K.LED, 2.2) };
  U.wR = __mRod(K.GOLD, 2); g.add(U.wR); U.wA = __mRod('#6d8396', 2); g.add(U.wA);
  // ── things that travel ──
  const tok = new THREE.Group(); g.add(tok); U.tok = tok;
  tok.add(rbox(84, 10, 46, K.CREAM, { r: 7, bevel: 1, side: K.CREAMS }));
  U.tokTop = ink(82, 44, __mTokDraw, { ppu: 10, lit: false, state: null }); U.tokTop.position.y = 10.2; tok.add(U.tokTop);
  U.dots = []; for (let j = 0; j < 8; j++) { const on = new THREE.Mesh(__shared('mdotOn', () => new THREE.SphereGeometry(8, 16, 10)), glow(K.LED)), off = new THREE.Mesh(__shared('mdotOff', () => new THREE.SphereGeometry(6.5, 16, 10)), mat(K.OFF)); on.userData.flat = off.userData.flat = true; on.visible = off.visible = false; g.add(on, off); U.dots.push({ on, off }); }
  U.flipRings = [6, 7].map(j => { const r = ink(28, 28, (c, W, H) => { c.strokeStyle = K.LED; c.lineWidth = 2.6; c.beginPath(); c.roundRect(2, 2, W - 4, H - 4, 4); c.stroke(); }, { ppu: 10, lit: false, state: 1 }); r.position.set(__mMX(j), 17, __mMZ(__mLIKES)); r.visible = false; g.add(r); return r; });
  U.phone = ink(150, 290, __mPhoneDraw, { ppu: 8, lit: false, state: null }); U.phone.position.set(700, .4, -40); g.add(U.phone);
  U.card = ink(280, 84, __mCardDraw, { ppu: 8, lit: false, state: 1 }); U.card.position.set(-380, .4, -400); g.add(U.card);
  g.traverse(o => { if (o.isMesh && !o.userData.flat) { o.castShadow = true; o.receiveShadow = true; } });
  g.userData = U;
  return g;
}
function update(g, p, ch) {
  const U = g.userData, K = __mK;
  const v = (n, d) => Number.isFinite(ch[n]) ? ch[n] : (d ?? 0);
  const memhi = v('memhi'), cpuhi = v('cpuhi'), mopen = __mC(v('mopen', 1)), copen = __mC(v('copen', 1));
  const step = Math.max(0, Math.min(18, v('step'))), mc = __mC(v('mc')), many = __mC(v('many'));
  const grow = (o, k, from) => { o.visible = k > .002; const e = __mE(k); o.scale.set(Math.max(.001, from + (1 - from) * e), Math.max(.001, e), Math.max(.001, from + (1 - from) * e)); };
  // ── opening ──
  reink(U.mlidRing, memhi > .5 && mopen < .2 ? 1 : null); reink(U.lidRing, cpuhi > .5 && copen < .2 ? 1 : null);
  U.mlid.position.y = 6 + __mE(__mW(mopen, 0, .45)) * 150; U.mlid.scale.setScalar(Math.max(.001, 1 - __mW(mopen, .3, .6))); U.mlid.visible = mopen < .6;
  const memK = __mW(mopen, .3, .9); grow(U.mem, memK, .3);
  U.lid.position.y = 8 + __mE(__mW(copen, 0, .4)) * 170; U.lid.scale.setScalar(Math.max(.001, 1 - __mW(copen, .35, .6))); U.lid.visible = copen < .6;
  U.die.position.y = 8 + __mE(__mW(copen, .2, .45)) * 40; U.die.visible = copen < .55;
  const cpuK = __mW(copen, .45, .95); grow(U.cpu, cpuK, .22);
  const sink = __mE(__mW(Math.min(mopen, copen), .4, .9)); U.brd.position.y = -sink * 30; U.brd.visible = sink < .99;
  const openAll = memK > .98 && cpuK > .98;
  U.buses.visible = openAll;
  // ── the laps ──
  const L = Math.min(2, Math.floor(step / 6)), s = step - 6 * L, run = step > .001;
  let pc = '', pcHot = false, act = -1, mark = -1, irBits = '', fields = [], op = -1, hot = null, regHot = -1;
  let r1 = '', val = '41', bits13 = __m41, flip = false, pulse = false, done = Math.min(3, Math.floor((step + 1e-6) / 6));
  let tok = null, dots = null, litA = false, litD = false, wR = 0, wA = 0;
  const VAR = [-170, 22, __mMZ(__mLIKES)], R1 = __mR1, ALUA = [__mALU[0] - 120, 40, __mALU[2]], ALUR = [__mALU[0] + 130, 40, __mALU[2]];
  const busIn = (from, to) => __mPoly([from, [__mBX, 22, from[2]], [__mBX, 22, __mBUSD], [40, 26, __mBUSD], [40, 26, to[2]], to]);
  const toMem = __mPoly([[__mIRX(6), 34, __mCU.z0 + 160], [__mCU.x0 + 4, 30, __mBUSA], [__mBX, 22, __mBUSA]]);
  if (run) {
    pc = __mHEX(L + (s >= 5 ? 1 : 0)); act = L;
    if (s < 1) { pcHot = true; litA = true; tok = { v: __mHEX(L), at: __mPoly([[75, 34, __mBUSA], [__mBX, 22, __mBUSA]])(__mE(s)) }; act = s > .8 ? L : -1; }
    if (s >= 1) irBits = __mBITS[L];
    if (s >= 1 && s < 2) { litD = true; hot = 'ir'; dots = { k: s - 1, bits: __mBITS[L], from: L }; irBits = ''; }
    if (s >= 2) { const k = s - 2; fields = [k > .05 ? __mOPS[L][0] : '', k > .4 ? __mOPS[L][1] : '', k > .7 ? __mOPS[L][2] : '']; op = k > .05 ? L : -1; if (s < 3) hot = 'dec'; }
    if (L === 0) {
      if (s >= 3 && s < 4) { wA = 1; wR = 1; litA = true; mark = __mLIKES; tok = { v: '0x0D', at: toMem(__mE(s - 3)) }; }
      if (s >= 4 && s < 5) { wR = 1; litD = true; mark = __mLIKES; regHot = 1; tok = { v: '41', at: busIn(VAR, R1)(__mE(s - 4)) }; }
      if (s >= 5) { r1 = '41'; regHot = s < 5.5 ? 1 : -1; }
    } else if (L === 1) {
      r1 = '41';
      if (s >= 3 && s < 4) { wR = 1; regHot = 1; tok = { v: '41', at: __mArc(R1, ALUA, __mE(s - 3), 50) }; r1 = ''; }
      if (s >= 4 && s < 5) { r1 = ''; tok = s > 4.35 ? { v: '42', at: __mArc(ALUR, R1, __mE((s - 4.35) / .65), 60) } : null; }
      if (s >= 5) { r1 = '42'; regHot = s < 5.5 ? 1 : -1; }
    } else {
      r1 = '42';
      if (s >= 3 && s < 4) { wA = 1; wR = 1; litA = true; mark = __mLIKES; regHot = 1; tok = { v: '0x0D', at: toMem(__mE(s - 3)) }; }
      if (s >= 4 && s < 5) { litD = true; mark = __mLIKES; tok = { v: '42', at: busIn(VAR, R1)(1 - __mE(s - 4)) }; }
      if (s >= 5) { val = '42'; bits13 = __m42; flip = true; pulse = true; }
    }
    if (s >= 5 && s < 5.6) pcHot = true;
  }
  if (step >= 18) { val = '42'; bits13 = __m42; flip = mc < .3; pulse = mc < .3; done = 3; }
  let head = run ? (act >= 0 ? act : L) : null;
  if (many > .002) {
    const rr = 16 + many * __mNX * .8; head = rr; pc = __mHEX(Math.round(rr), 4); act = -1; mark = -1; fields = []; op = -1; irBits = __mBITS[Math.floor(rr * 1.7) % 4]; hot = null; regHot = -1;
    flip = false; pulse = false; tok = null; dots = null; litA = litD = true; wA = wR = 0;
  }
  reink(U.mtop, { act: act >= 0 && act < __mN ? act : -1, mark, done, val, pulse, mc: mc > .5 && many < .02 });
  reink(U.cutop, { pc, hot: pcHot ? 'pc' : hot, fields, op });
  reink(U.rtop, { v: ['0', r1 || (step < 9 || step >= 11 ? '0' : ''), '0', '0'], hot: regHot });
  for (let i = 0; i < __mN; i++) for (let j = 0; j < 8; j++) {
    const b = i === __mLIKES ? bits13 : __mBITS[i], m = U.mcells[i][j], f8 = i === __mLIKES && flip && (j === 6 || j === 7);
    m.material = mat(i >= 4 && i < 12 ? '#c4bdac' : b[j] === '1' ? K.ON : K.OFF); m.position.y = f8 ? 16 : 10;
  }
  U.flipRings.forEach(r => { r.visible = flip && memK > .99; });
  U.ir.forEach((m, j) => { m.visible = irBits.length === 8 && cpuK > .99; if (m.visible) m.material = mat(irBits[j] === '1' ? K.ON : K.OFF); });
  U.lit.a.forEach(r => { r.visible = litA && openAll; }); U.lit.d.forEach(r => { r.visible = litD && openAll; });
  const regField = [__mIRX(2.5), 30, __mCU.z0 + 184], adrField = [__mIRX(5.5), 30, __mCU.z0 + 184];
  U.wR.visible = wR > 0 && openAll; if (U.wR.visible) __mSetRod(U.wR, regField, [__mRG.x0 + 230, 30, __mRZ(1)]);
  U.wA.visible = wA > 0 && openAll; if (U.wA.visible) __mSetRod(U.wA, adrField, [__mCU.x0 + 4, 30, __mBUSA]);
  U.slider.visible = head != null && memK > .99; if (U.slider.visible) U.slider.position.set(__mMEM.x1 + 4, 0, __mMZ(head));
  U.dots.forEach((d, j) => {
    d.on.visible = d.off.visible = false; if (!dots) return;
    const k = __mW(dots.k, j * .04, j * .04 + .7); if (k <= 0 || k >= 1) return;
    const a = [__mMX(j), 18, __mMZ(dots.from)], b = [__mIRX(j), 34, __mIRZ];
    const pt = __mPoly([a, [__mBX, 20, a[2]], [__mBX, 20, __mBUSD], [__mIRX(j), 34, __mBUSD], b])(__mE(k));
    const m = dots.bits[j] === '1' ? d.on : d.off; m.visible = true; m.position.set(pt[0], pt[1], pt[2]);
  });
  U.tok.visible = !!tok; if (tok) { U.tok.position.set(tok.at[0], tok.at[1], tok.at[2]); reink(U.tokTop, tok.v); }
  const ph = __mC(v('phone')); U.phone.visible = ph > .02; if (U.phone.visible) { U.phone.scale.setScalar(Math.max(.001, .6 + .4 * __mE(ph))); U.phone.material.opacity = ph; }
  reink(U.phone, { n: val === '42' || many > 0 ? 42 : 41, pulse: pulse && mc < .3 });
  U.card.visible = mc > .02; if (U.card.visible) U.card.scale.setScalar(Math.max(.001, __mE(mc)));
  const nx = Math.floor(many * __mNX + 1e-6);
  U.xcells.count = nx * 8; U.xcells.visible = nx > 0;
  U.xplate.visible = nx > 0; if (nx > 0) { const L2 = nx * __mRP + 20; U.xplate.scale.z = L2; U.xplate.position.set((__mMEM.x0 + __mMEM.x1) / 2, 0, __mMEM.z1 - 6 + L2 / 2); }
  U.xnum.visible = nx > 0; reink(U.xnum, Math.min(14, nx));
}
