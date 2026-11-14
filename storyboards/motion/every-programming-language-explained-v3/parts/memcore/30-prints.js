// ── the memory's top print, rows 0x00 … 0x0B (origin at x -638, z -354): names, addresses, the free rows ──
function __mMemDraw(c, W, H, s) {
  const K = __mK; s = s || {}; const X = (x) => x + 638, Z = (z) => z + 354, prog = s.prog || 4;
  txt(c, 'MEMORY', X(-600), Z(-336), 15, { font: 'cond', weight: 800, col: K.LT, base: 'middle', track: .2 });
  c.save(); c.translate(X(-620), Z((__mMZ(0) + __mMZ(3)) / 2)); c.rotate(-Math.PI / 2); txt(c, 'PROGRAM', 0, 1, 14, { font: 'cond', weight: 800, col: K.LT, align: 'center', base: 'middle', track: .2 }); c.restore();
  for (let i = 0; i < 12; i++) {
    const z = Z(__mMZ(i));
    if (s.act === i) __mRowRing(c, X(-602), z, 455, s.actCol);
    txt(c, __mHEX(i), X(-550), z + 1, 21, { font: 'mono', weight: 700, col: i < prog ? K.LT : K.LTS, align: 'center', base: 'middle' });
    if (i >= prog) {
      // a free row: eight quiet squares, pale, with a thin edge
      c.fillStyle = 'rgba(255,255,255,0.03)'; c.strokeStyle = 'rgba(255,255,255,0.13)'; c.lineWidth = 1;
      for (let j = 0; j < 8; j++) { c.beginPath(); c.roundRect(X(__mMX(j)) - 10, z - 10, 20, 20, 3); c.fill(); c.stroke(); }
    }
    if (i < 4 && s.done > i) { c.strokeStyle = K.GRN; c.lineWidth = 4; c.beginPath(); c.moveTo(X(-236), z); c.lineTo(X(-229), z + 7); c.lineTo(X(-216), z - 8); c.stroke(); }
    // scene 7 on: the row's assembly beside its cells, once it has been read (a person can read them)
    if (i < 3 && (s.names || 0) > i) txt(c, __mWORDS[i], X(-262), z + 1, 17, { font: 'mono', weight: 700, col: K.LT, base: 'middle' });
  }
  if (s.mc) { c.lineWidth = 4; c.strokeStyle = K.RING; c.beginPath(); c.roundRect(X(-638), Z(__mMZ(0) - 18), W - 4, 4 * __mRP + 2, 7); c.stroke(); }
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
  // a dark panel, light names, values on flip-calendar cards (comment 225, 2026-11-14: the CPU in the video's art direction)
  const K = __mK, DK = '#141517'; s = s || {};
  txt(c, 'CONTROL UNIT', 12, 18, 15, { font: 'cond', weight: 800, col: K.LT, base: 'middle', track: .18 });
  txt(c, 'PROGRAM COUNTER', 15, 40, 11, { font: 'cond', weight: 800, col: K.LTS, base: 'middle', track: .1 });
  // the counter's card flips like a calendar as it steps on (creator, 2026-11-14)
  flipCard(c, 15, 48, 115, 62, s.pc || '', s.pcPrev, s.pcK, (cc, v) => { if (v) txt(cc, v, 72, 80, v.length > 4 ? 24 : 32, { font: 'cond', weight: 800, col: '#1c1d20', align: 'center', base: 'middle' }); });
  if (s.hot === 'pc') { c.beginPath(); c.roundRect(11, 44, 123, 70, 14); c.lineWidth = 3; c.strokeStyle = K.RING; c.stroke(); }
  txt(c, 'INSTRUCTION REGISTER', 148, 40, 11, { font: 'cond', weight: 800, col: K.LTS, base: 'middle', track: .1 });
  // the register's dark pane is a block under its cells; the print only rings it
  if (s.hot === 'ir') { c.beginPath(); c.roundRect(144, 44, 274, 70, 8); c.lineWidth = 3; c.strokeStyle = K.RING; c.stroke(); }
  txt(c, 'DECODER', 148, 128, 11, { font: 'cond', weight: 800, col: K.LTS, base: 'middle', track: .1 });
  c.beginPath(); c.roundRect(148, 136, 266, 56, 6); c.fillStyle = DK; c.fill(); if (s.hot === 'dec') { c.lineWidth = 3; c.strokeStyle = K.RING; c.stroke(); }
  const f = s.fields || [], fp = s.fieldsPrev || [], fk = s.fieldsK || [];
  __mFIELD.forEach(([a, b, col], k) => {
    if (!f[k] && !fp[k]) return;
    const x0 = 165 + a * 32 - 13, x1 = 165 + (b - 1) * 32 + 13, cx = (x0 + x1) / 2, red = s.red === k;
    c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); c.moveTo(x0, 114); c.lineTo(x0, 119); c.lineTo(x1, 119); c.lineTo(x1, 114); c.stroke();
    // each field's card flips like a calendar from the last instruction's to this one's
    flipCard(c, x0 + 1, 141, x1 - x0 - 2, 46, f[k] || '', fp[k] ?? '', fk[k], (cc, v) => { if (v) txt(cc, v, cx, 165, 24, { font: 'cond', weight: 800, col: red ? K.RED : '#1c1d20', align: 'center', base: 'middle', max: x1 - x0 - 8 }); });
    c.fillStyle = red ? K.RED : col; c.beginPath(); c.roundRect(x0 + 8, 143.5, x1 - x0 - 16, 3.2, 1.6); c.fill();
    if (red || s.src === k) { c.beginPath(); c.roundRect(x0 - 2, 138, x1 - x0 + 4, 52, 10); c.lineWidth = 3; c.strokeStyle = red ? K.RED : K.RING; c.stroke(); }
  });
  // the opcode table: each code as the two cells it is in the register, never as digits
  txt(c, 'OPCODES', 440, 40, 11, { font: 'cond', weight: 800, col: K.LTS, base: 'middle', track: .1 });
  c.beginPath(); c.roundRect(436, 48, 132, 142, 6); c.fillStyle = DK; c.fill();
  __mOPC.forEach(([b, w], i) => {
    const y = 66 + i * 34, on = s.op === i;
    if (on) { c.beginPath(); c.roundRect(440, y - 15, 124, 30, 5); c.fillStyle = 'rgba(255,255,255,0.07)'; c.fill(); c.lineWidth = 2.2; c.strokeStyle = K.RING; c.stroke(); }
    for (let j = 0; j < 2; j++) { c.beginPath(); c.roundRect(448 + j * 18, y - 7, 14, 14, 3); c.fillStyle = b[j] === '1' ? K.ON : K.OFF; c.fill(); c.lineWidth = 1; c.strokeStyle = 'rgba(255,255,255,.28)'; c.stroke(); }
    txt(c, w, 490, y + 1, 19, { font: 'cond', weight: 800, col: on ? K.LT : '#b9bec6', base: 'middle', track: .06 });
  });
}
function __mRegDraw(c, W, H, s) {
  const K = __mK; s = s || {};
  txt(c, 'REGISTERS', 12, 18, 15, { font: 'cond', weight: 800, col: K.LT, base: 'middle', track: .18 });
  for (let i = 0; i < 4; i++) {
    const y = 50 + i * 50, hot = s.hot === i, v = (s.v || [])[i], has = v !== '' && v != null;
    txt(c, 'R' + i, 30, y + 1, 22, { font: 'cond', weight: 800, col: K.LT, align: 'center', base: 'middle' });
    // the register in use holds its value on a calendar card; the others are dark windows
    // the register in use holds its value on a calendar card that flips as a new value lands; the others are dark windows
    if (i === 1) flipCard(c, 62, y - 19, 162, 38, has ? v : '', (s.prev || [])[i], (s.k || [])[i], (cc, vv) => { if (vv) txt(cc, vv, 143, y + 2, 28, { font: 'cond', weight: 800, col: '#1c1d20', align: 'center', base: 'middle' }); });
    else { c.beginPath(); c.roundRect(62, y - 19, 162, 38, 6); c.fillStyle = '#141517'; c.fill(); if (has) txt(c, v, 143, y + 2, 28, { font: 'cond', weight: 800, col: '#8a9098', align: 'center', base: 'middle' }); }
    if (hot) { c.beginPath(); c.roundRect(58, y - 23, 170, 46, 10); c.lineWidth = 3; c.strokeStyle = K.RING; c.stroke(); }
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
function __mTokDraw(c, W, H, s) { if (s) { calCard(c, 2, 2, W - 4, H - 4); txt(c, s, W / 2, H / 2 + 1, s.length > 3 ? 25 : 32, { font: 'cond', weight: 800, col: '#1c1d20', align: 'center', base: 'middle' }); } }
// the list's addresses below row 0x0B, one strip of 30 rows; h0 … h1 the addresses lit (rows that moved, scene 8)
function __mStripDraw(base) {
  return (c, W, H, s) => {
    s = s || {}; const n = Math.min(__mNUM, s.n || 0);
    for (let k = 0; k < n; k++) { const r = base + k, hot = s.h1 > s.h0 && r >= s.h0 && r < s.h1; txt(c, __mHEX(r), 50, k * __mRP + __mRP / 2 + 1, 21, { font: 'mono', weight: 700, col: hot ? __mK.LED : __mK.LT, align: 'center', base: 'middle' }); }
  };
}
// a ring printed round a row of the list (scene 8), its colour its state
function __mRingDraw(c, W, H, s) { if (s) { c.beginPath(); c.roundRect(2, 2, W - 4, H - 4, 5); c.lineWidth = 3.5; c.strokeStyle = s; c.stroke(); } }
// the assembler's card: the four words and their two opcode cells, the same table the decoder holds
function __mCardDraw(c, W, H, s) {
  // the assembler's table on its white card: each word and the two cells it becomes (2026-11-14: the art direction)
  const K = __mK; s = s || {};
  calCard(c, 0, 0, W, H);
  __mOPC.forEach(([b, w], i) => {
    const y = 18 + i * 24, on = s.hot === i;
    if (on) { c.beginPath(); c.roundRect(6, y - 11, W - 12, 22, 5); c.fillStyle = 'rgba(30,30,30,0.06)'; c.fill(); c.lineWidth = 2; c.strokeStyle = '#2a2b2e'; c.stroke(); }
    txt(c, w, 14, y + 1, 17, { font: 'cond', weight: 800, col: '#1c1d20', base: 'middle', track: .06 });
    for (let j = 0; j < 2; j++) { c.beginPath(); c.roundRect(W - 48 + j * 18, y - 7, 14, 14, 3); c.fillStyle = b[j] === '1' ? K.ON : K.OFF; c.fill(); }
  });
}
// scene 9: another chip family's control unit, a flat filled drawing turned to the screen: the same eight cells come in,
// its wires cross to its switches in another order, and its decoder reads noise
function __mX86Draw(c, W, H, s) {
  // drawn as this video's control unit is now (2026-11-14): a dark panel, light names, cells blue and black
  s = s || {}; const K = __mK, hit = !!s.hit, bits = __mBITS[1], perm = [3, 6, 0, 5, 1, 7, 2, 4], xs = (j) => 22 + j * 15.1, RIM = 'rgba(255,255,255,.3)';
  rr(c, 1, 1, W - 2, H - 2, 6); c.fillStyle = '#232428'; c.fill(); c.lineWidth = 1; c.strokeStyle = '#3a3c41'; c.stroke();
  for (let j = 0; j < 8; j++) { rr(c, xs(j) - 5, 9, 10, 10, 1.5); c.fillStyle = hit ? (bits[j] === '1' ? K.ON : K.OFF) : '#141517'; c.fill(); c.lineWidth = .6; c.strokeStyle = RIM; c.stroke(); }
  c.lineWidth = .9;
  for (let j = 0; j < 8; j++) { const t = perm[j]; c.strokeStyle = hit && bits[j] === '1' ? K.RED : '#7d828a'; c.beginPath(); c.moveTo(xs(j), 20); c.bezierCurveTo(xs(j), 36, xs(t), 40, xs(t), 54); c.stroke(); }
  for (let t = 0; t < 8; t++) { const j = perm.indexOf(t), on = hit && bits[j] === '1'; rr(c, xs(t) - 5.5, 54, 11, 9, 1.5); c.fillStyle = on ? K.RED : K.OFF; c.fill(); c.lineWidth = .6; c.strokeStyle = RIM; c.stroke(); }
  if (hit) { calCard(c, W / 2 - 34, 67, 68, 18); txt(c, '#%&?', W / 2, 76.5, 11, { font: 'mono', weight: 700, col: K.RED, align: 'center', base: 'middle' }); }
  else { rr(c, W / 2 - 34, 68, 68, 16, 3); c.fillStyle = '#141517'; c.fill(); }
  txt(c, 'CONTROL UNIT', W / 2, 94, 7, { font: 'cond', weight: 800, col: K.LT, align: 'center', base: 'middle', track: .1 });
}

