// a ring at its alpha (comment 260: outlines fade in and out, never on or off in one frame)
function __mFade(c, a, f) { a = a == null ? 1 : a; if (a <= .01) return; c.save(); c.globalAlpha = Math.min(1, a); f(); c.restore(); }
// ── the memory's top print, rows 0x00 … 0x0B (origin at x -638, z -354): names, addresses, the free rows ──
function __mMemDraw(c, W, H, s) {
  const K = __mK; s = s || {}; const X = (x) => x + 638, Z = (z) => z + 354, prog = s.prog || 4;
  txt(c, 'MEMORY', X(-600), Z(-336), 15, { font: 'cond', weight: 800, col: K.LT, base: 'middle', track: .2 });
  c.save(); c.translate(X(-620), Z((__mMZ(0) + __mMZ(3)) / 2)); c.rotate(-Math.PI / 2); txt(c, 'PROGRAM', 0, 1, 14, { font: 'cond', weight: 800, col: K.LT, align: 'center', base: 'middle', track: .2 }); c.restore();
  for (let i = 0; i < 12; i++) {
    const z = Z(__mMZ(i));
    if (s.act === i) __mFade(c, s.actA, () => __mRowRing(c, X(__mRX0), z, __mRX1 - __mRX0, s.actCol));
    txt(c, __mHEX(i), X(-550), z + 1, 21, { font: 'mono', weight: 700, col: i < prog ? K.LT : K.LTS, align: 'center', base: 'middle' });
    if (i >= prog) {
      // a free row: eight quiet squares, pale, with a thin edge
      c.fillStyle = 'rgba(255,255,255,0.03)'; c.strokeStyle = 'rgba(255,255,255,0.13)'; c.lineWidth = 1;
      for (let j = 0; j < 8; j++) { c.beginPath(); c.roundRect(X(__mMX(j)) - 10, z - 10, 20, 20, 3); c.fill(); c.stroke(); }
    }
    if (i < 4 && s.done > i) { c.strokeStyle = K.GRN; c.lineWidth = 4; c.beginPath(); c.moveTo(X(-236), z); c.lineTo(X(-229), z + 7); c.lineTo(X(-216), z - 8); c.stroke(); }
    // scene 7 on: the PROGRAM row's assembly beside its cells, typed in as it gets its nickname (nick: how far)
    if (i < 4 && (s.nick || 0) > i) { const r = Math.min(1, (s.nick - i) / .8); c.save(); c.beginPath(); c.rect(X(-264), z - 15, 150 * r, 30); c.clip(); txt(c, __mWORDS[i], X(-262), z + 1, __mWS, { font: 'mono', weight: 700, col: K.LT, base: 'middle' }); c.restore(); }
    // scene 8: the list's rows filling the free rows show their assembly too (lw)
    // (comment 313) typed in one row after another as lw runs 0 → 1, never several rows in one frame
    if (i >= 4 && i < prog && (s.lw || 0) > .01) { const r = __mC((s.lw || 0) * 8 - (i - 4)); if (r > .01) { c.save(); c.beginPath(); c.rect(X(-264), z - 15, 200 * r, 30); c.clip(); txt(c, __mRowWord(i), X(-262), z + 1, __mWsz(__mRowWord(i)), { font: 'mono', weight: 700, col: K.LT, base: 'middle' }); c.restore(); } }
    // scene 7: one row outlined at a time (a line on the sheet and the row it became)
    if (s.hr === i) __mFade(c, s.hrA, () => __mRowRing(c, X(__mRX0), z, __mRX1 - __mRX0));
  }
  if (s.mc) zoneRing(c, X(-638), Z(__mMZ(0) - 18), W - 4, 4 * __mRP + 2, 7);
  // (comment 281) row 0x00's four address cells outlined: the address the slipped cell made
  if (s.adr) __mFade(c, s.adr, () => zoneRing(c, X(__mMX(4)) - 14, Z(__mMZ(0)) - 14, __mMX(7) - __mMX(4) + 28, 28, 4));
}
// ── the DATA block's print (origin at x -638, the block's far edge + 1): its name, its addresses, the variable $likes ──
function __mDataDraw(c, W, H, s) {
  const K = __mK; s = s || {}; const X = (x) => x + 638, base = s.base || 12;
  c.save(); c.translate(X(-620), H / 2); c.rotate(-Math.PI / 2); txt(c, 'DATA', 0, 1, 14, { font: 'cond', weight: 800, col: K.CREAM, align: 'center', base: 'middle', track: .2 }); c.restore();
  for (let k = 0; k < 4; k++) {
    const z = 16 + k * __mRP;
    if (s.mark && k === __mLIKES - 12) __mFade(c, s.markA, () => __mRowRing(c, X(__mRX0), z, __mRX1 - __mRX0));
    txt(c, __mHEX(base + k), X(-550), z + 1, 21, { font: 'mono', weight: 700, col: K.CREAM, align: 'center', base: 'middle' });
  }
  // scene 6: the wrong row ringed red, the row it meant ringed green
  (s.rings || []).forEach(([k, col]) => __mRowRing(c, X(__mRX0), 16 + k * __mRP, __mRX1 - __mRX0, col));
  // the variable as code reads it (comment 205): $likes = 41, always in the label's light ink (comment 262: no coral or
  // red when the store lands; the row's light outline marks it)
  const z = 16 + (__mLIKES - 12) * __mRP;
  const w = txt(c, '$likes = ', X(-264), z + 1, 16, { font: 'mono', weight: 700, col: K.CREAM, base: 'middle' });
  txt(c, s.val || '41', X(-264) + w, z + 1, 16, { font: 'mono', weight: 700, col: K.CREAM, base: 'middle' });
}
// ── the control unit's and the registers' pockets (creator, 2026-11-15: the memory cells' boxes the other way round, cut
// into the panel), in their top prints' units: each value on a tape on its pocket's floor (tapeDraw), the opcode table on
// its own pocket's floor ──
function __mCUPockets() {
  return [{ key: 'pc', x: 15, y: 48, w: 115, h: 62, r: 10 },
    ...__mFIELD.map(([a, b], k) => { const x0 = 165 + a * 32 - 13, x1 = 165 + (b - 1) * 32 + 13, wl = k === 0 ? 26 : 0; return { key: 'f' + k, x: x0 + 1 - wl, y: 141, w: x1 - x0 - 2 + wl, h: 46, r: 8 }; }),
    // (comment 299) the opcode's pocket reaches 26 further left, into the free panel under the counter, so STORE fits
    // centred with the same gap round it as R1's
    { key: 'op', x: 436, y: 48, w: 132, h: 142, r: 8 }];
}
function __mRGPockets() { return [0, 1, 2, 3].map(i => ({ key: 'r' + i, x: 62, y: 31 + i * 50, w: 162, h: 38, r: 7 })); }
// ── the control unit's top print (origin at its far-left corner): its names, the decoder's brackets, the rings round
// what a signal reaches; the values are on their pockets' floors ──
function __mCUDraw(c, W, H, s) {
  const K = __mK, P = Object.fromEntries(__mCUPockets().map(p => [p.key, p])); s = s || {};
  txt(c, 'CONTROL UNIT', 12, 18, 15, { font: 'cond', weight: 800, col: K.LT, base: 'middle', track: .18 });
  txt(c, 'PROGRAM COUNTER', 15, 40, 11, { font: 'cond', weight: 800, col: K.LTS, base: 'middle', track: .1 });
  const ra = s.a || null, pcA = ra ? ra.pc : s.hot === 'pc' ? 1 : 0, irA = ra ? ra.ir : s.hot === 'ir' ? 1 : 0, decA = ra ? ra.dec : s.hot === 'dec' ? 1 : 0, srcA = ra ? ra.src : 1;
  __mFade(c, pcA, () => zoneRing(c, P.pc.x, P.pc.y, P.pc.w, P.pc.h, P.pc.r, 3));
  txt(c, 'INSTRUCTION REGISTER', 148, 40, 11, { font: 'cond', weight: 800, col: K.LTS, base: 'middle', track: .1 });
  // the register's dark pane is a block under its cells; the print only rings it
  __mFade(c, irA, () => zoneRing(c, 146, 46, 270, 66, 8, 2));
  txt(c, 'DECODER', 148, 128, 11, { font: 'cond', weight: 800, col: K.LTS, base: 'middle', track: .1 });
  __mFIELD.forEach(([a, b, col], k) => {
    const x0 = 165 + a * 32 - 13, x1 = 165 + (b - 1) * 32 + 13, red = s.red === k, q = P['f' + k];
    // (comment 290) the brackets and their underlines in one neutral light ink: no coral, mustard or cobalt meanings
    const ink = 'rgba(239,236,228,.6)'; void col;
    c.strokeStyle = ink; c.lineWidth = 3; c.beginPath(); c.moveTo(x0, 114); c.lineTo(x0, 119); c.lineTo(x1, 119); c.lineTo(x1, 114); c.stroke();
    c.fillStyle = red ? K.RED : ink; c.beginPath(); c.roundRect(x0 + 8, 134.5, x1 - x0 - 16, 2.8, 1.4); c.fill();
    if (red) { c.beginPath(); c.roundRect(q.x - 3, q.y - 3, q.w + 6, q.h + 6, q.r + 3); c.lineWidth = 3; c.strokeStyle = K.RED; c.stroke(); }
    else __mFade(c, Math.max(decA, s.src === k ? srcA : 0), () => zoneRing(c, q.x, q.y, q.w, q.h, q.r, 3));
  });
  txt(c, 'OPCODES', 440, 40, 11, { font: 'cond', weight: 800, col: K.LTS, base: 'middle', track: .1 });
  // scene 9: the opcode table outlined (the nicknames belong to this chip's table)
  if (s.ophi > .01) __mFade(c, s.ophi, () => zoneRing(c, P.op.x, P.op.y, P.op.w, P.op.h, P.op.r, 3));
}
// the opcode table on its pocket's floor (origin the pocket's far-left corner): each code as the two cells it is in the
// register, never as digits; the chosen one ringed
function __mOpDraw(c, W, H, s) {
  const K = __mK; s = s || {};
  __mOPC.forEach(([b, w], i) => {
    const y = 18 + i * 34, on = s.op === i;
    if (on) zoneRing(c, 5, y - 14, W - 10, 28, 5);
    for (let j = 0; j < 2; j++) { c.beginPath(); c.roundRect(12 + j * 18, y - 7, 14, 14, 3); c.fillStyle = b[j] === '1' ? K.ON : K.OFFP; c.fill(); c.lineWidth = 1; c.strokeStyle = 'rgba(255,255,255,.28)'; c.stroke(); }
    txt(c, w, 54, y + 1, 19, { font: 'cond', weight: 800, col: on ? K.LT : '#b9bec6', base: 'middle', track: .06 });
  });
}
function __mRegDraw(c, W, H, s) {
  const K = __mK; s = s || {};
  txt(c, 'REGISTERS', 12, 18, 15, { font: 'cond', weight: 800, col: K.LT, base: 'middle', track: .18 });
  __mRGPockets().forEach((q, i) => {
    txt(c, 'R' + i, 30, q.y + q.h / 2 + 1, 22, { font: 'cond', weight: 800, col: K.LT, align: 'center', base: 'middle' });
    if (s.hot === i) __mFade(c, s.a, () => zoneRing(c, q.x, q.y, q.w, q.h, q.r, 3));
  });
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
function __mTokDraw(c, W, H, s) { if (s) { flatCard(c, 2, 2, W - 4, H - 4); txt(c, s, W / 2, H / 2 + 1, s.length > 3 ? 25 : 32, { font: 'cond', weight: 800, col: '#1c1d20', align: 'center', base: 'middle' }); } }
// the list's addresses below row 0x0B, one strip of 30 rows (scene 8, comment 274: never recoloured): as two rows go in at
// 0x80 (ik), the old rows' numbers ride down two places with their cells, the new rows' numbers come in with them (nk),
// then (rp) each moved number ticks on by two, one after another down the column, as a tape slides: old out below, new in
function __mStripDraw(base) {
  return (c, W, H, s) => {
    s = s || {}; const n = Math.min(__mNUM, s.n || 0), ik = s.ik || 0, rp = s.rp || 0, I = __mINS, R = __mRP;
    const lab = (t, y, a) => { if (!(a > .002)) return; c.save(); c.globalAlpha = Math.min(1, a); txt(c, t, 50, y + 1, 21, { font: 'mono', weight: 700, col: __mK.LT, align: 'center', base: 'middle' }); c.restore(); };
    c.save(); c.beginPath(); c.rect(0, 0, W, n * R); c.clip();
    for (let k = 0; k < n; k++) { const r = base + k; if (r >= 12 && r < 16) continue; if (r < I || ik < .001) lab(__mHEX(r), k * R + R / 2, 1); }
    if (ik >= .001) {
      for (let q = 0; q < 2; q++) { const r = I + q; if (r >= base && r < base + n) lab(__mHEX(r), (r - base) * R + R / 2, (s.nk || [1, 1])[q]); }
      for (let o = Math.max(I, base - 2); o < base + n; o++) {
        const y = (o - base + 2 * ik) * R + R / 2, q = Math.min(o - I, 16), t = __mC((rp - q * .045) / .25);
        if (t <= 0) lab(__mHEX(o), y, 1);
        else if (t >= 1) lab(__mHEX(o + 2), y, 1);
        else { const e = __mE(t); c.save(); c.beginPath(); c.rect(0, y - R / 2, W, R); c.clip(); lab(__mHEX(o), y + e * R, 1); lab(__mHEX(o + 2), y - (1 - e) * R, 1); c.restore(); }
      }
    }
    c.restore();
  };
}
// the list's assembly beside its cells (scene 8), one strip of 30 rows; rows from 0x80 on are the tail's (they move when
// two rows are inserted there)
function __mWordStripDraw(base) {
  return (c, W, H, s) => {
    s = s || {}; const n = Math.min(__mNUM, s.n || 0);
    for (let k = 0; k < n; k++) { const r = base + k; if (r >= __mINS) break; if (r >= 12 && r < 16) continue; txt(c, __mRowWord(r), 2, k * __mRP + __mRP / 2 + 1, __mWsz(__mRowWord(r)), { font: 'mono', weight: 700, col: __mK.LT, base: 'middle' }); }
  };
}
// the tail: the list from row 0x80 on, as it was written before the two rows went in, n rows of it
function __mTailDraw(c, W, H, s) {
  s = s || {}; const n = Math.min(24, s.n || 0);
  for (let k = 0; k < n; k++) txt(c, __mRowWord(__mINS + k), 2, k * __mRP + __mRP / 2 + 1, __mWsz(__mRowWord(__mINS + k)), { font: 'mono', weight: 700, col: __mK.LT, base: 'middle' });
}
// the two rows inserted, their assembly
function __mNewDraw(c) { __mNEWW.forEach((w, r) => txt(c, w, 2, r * __mRP + __mRP / 2 + 1, __mWS, { font: 'mono', weight: 700, col: __mK.LT, base: 'middle' })); }
// a ring printed round a row of the list (scene 8), its colour its state
function __mRingDraw(c, W, H, s) { if (!s) return; if (s === __mK.RING) { zoneRing(c, 3, 3, W - 6, H - 6, 5); return; } c.beginPath(); c.roundRect(2, 2, W - 4, H - 4, 5); c.lineWidth = 3.5; c.strokeStyle = s; c.stroke(); }
