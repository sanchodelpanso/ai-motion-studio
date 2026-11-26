// a ring at its alpha (comment 260: outlines fade in and out, never on or off in one frame)
function __mFade(c, a, f) { a = a == null ? 1 : a; if (a <= .01) return; c.save(); c.globalAlpha = Math.min(1, a); f(); c.restore(); }
// (scene 11) the hex addresses lit one after another (addr 0 → 1): row i lit once the step has passed it, a thin light
// outline round its address alone (sized from the four digits, clear of PROGRAM and the cells) while the step is on it
function __mAdr(addr, i) { const a = (addr || 0) * 17 - .5; return { lit: __mC(a - i), ring: (addr || 0) > 0 && addr < 1 ? __mC(1 - Math.abs(a - i - .5) * 1.2) : 0 }; }
function __mAdrRing(c, x, z, k) { if (k > .01) __mFade(c, k, () => zoneRing(c, x - 35, z - 14, 70, 28, 5)); }
// ── the memory's top print, rows 0x00 … 0x0B (origin at x -638, z -354): names, addresses, the free rows ──
function __mMemDraw(c, W, H, s) {
  const K = __mK; s = s || {}; const X = (x) => x + 638, Z = (z) => z + 354, prog = s.prog || 4;
  txt(c, 'MEMORY', X(-600), Z(-336), 20, { font: 'cond', weight: 800, col: K.LT, base: 'middle', track: .1 });
  c.save(); c.translate(X(-620), Z((__mMZ(0) + __mMZ(3)) / 2)); c.rotate(-Math.PI / 2); txt(c, 'PROGRAM', 0, 1, __mNAME, { font: 'cond', weight: 800, col: K.LT, align: 'center', base: 'middle', track: .1 }); c.restore();
  for (let i = 0; i < 12; i++) {
    const z = Z(__mMZ(i));
    if (s.act === i) __mFade(c, s.actA, () => __mRowRing(c, X(__mRX0), z, __mRX1 - __mRX0, s.actCol));
    const ad = __mAdr(s.addr, i);
    const fr3 = i === 3 && (s.r3 || 0) > .999;
    // (frosted, the creator's memory picture) the addresses a grey slanted mono, the row at work dark
    txt(c, __mHEX(i), X(-550), z + 1, 21, { font: 'mono', weight: s.act === i ? 700 : 500, italic: true, col: __mMix(i < prog && !fr3 ? '#5f656d' : K.LTS, K.LT, Math.max(ad.lit, s.act === i ? Math.min(1, s.actA ?? 1) : 0)), align: 'center', base: 'middle' });
    __mAdrRing(c, X(-550), z, ad.ring);
    if (i >= prog || fr3) {
      // a free row: eight quiet squares, pale, with a thin edge
      c.fillStyle = 'rgba(255,255,255,0.5)'; c.strokeStyle = 'rgba(120,130,146,0.16)'; c.lineWidth = 1; /* (frosted) a free row's squares: white on the smoky tray */
      for (let j = 0; j < 8; j++) { c.beginPath(); c.roundRect(X(__mMX(j)) - 10, z - 10, 20, 20, 3); c.fill(); c.stroke(); }
    }
    if (i < 4 && s.done > i && s.act !== i) __mFade(c, s.doneA == null ? __mDONE : s.doneA, () => __mRowRing(c, X(__mRX0), z, __mRX1 - __mRX0));
    // scene 7 on: the PROGRAM row's assembly beside its cells, typed in as it gets its nickname (nick: how far)
    const nr = Math.max(i === 1 ? (s.nk1 || 0) : 0, Math.min(1, ((s.nick || 0) - i) / .8));
    // (comment 369, 663) the address the slipped cell made, beside row 0x00, until it is repaired: a plain light word (the alert stays the cell's own red face, comment 465)
    if (i === 0 && (s.adw || 0) > .01 && nr <= 0) { c.save(); c.beginPath(); c.rect(X(-264), z - 15, 150 * s.adw, 30); c.clip(); asmTxt(c, '→ 0x0F', X(-262), z + 1, __mWS, { weight: 700, light: true, base: 'middle' }); c.restore(); }
    if (i < 4 && nr > 0 && !(i === 3 && (s.r3 || 0) > .01)) { const r = nr; c.save(); c.beginPath(); c.rect(X(-264), z - 15, 150 * r, 30); c.clip(); asmTxt(c, __mWORDS[i], X(-262), z + 1, __mWS, { weight: 700, light: true, base: 'middle' }); c.restore(); }
    // scene 8: the list's rows filling the free rows show their assembly too (lw)
    // (comment 313) typed in one row after another as lw runs 0 → 1, never several rows in one frame
    if (i >= 4 && i < prog && (s.lw || 0) > .01) { const r = __mC((s.lw || 0) * 8 - (i - 4)); if (r > .01) { c.save(); c.beginPath(); c.rect(X(-264), z - 15, 200 * r, 30); c.clip(); asmTxt(c, __mRowWord(i), X(-262), z + 1, __mWsz(__mRowWord(i)), { weight: 700, light: true, base: 'middle' }); c.restore(); } }
    // scene 7: one row outlined at a time (a line on the sheet and the row it became)
    if (s.hr === i) __mFade(c, s.hrA, () => __mRowRing(c, X(__mRX0), z, __mRX1 - __mRX0));
  }
  // (comment 373) p3hi: the three rows the compiler wrote (0x00–0x02) outlined as one block, round addresses, cells and words
  if ((s.p3 || 0) > .01) __mFade(c, s.p3, () => zoneRing(c, X(__mRX0), Z(__mMZ(0)) - 16, __mRX1 - __mRX0, Z(__mMZ(2)) - Z(__mMZ(0)) + 32, 5));
  if (s.mc) __mFade(c, s.mcA == null ? 1 : s.mcA, () => zoneRing(c, X(-638), Z(__mMZ(0) - 18), W - 4, 4 * __mRP + 2, 7));
  // chapter 3, scene 12: the free rows named SCRATCHPAD in the region strip (sp), and outlined as one block (sphi)
  if ((s.sp || 0) > .01) __mFade(c, s.sp, () => { c.save(); c.translate(X(-620), Z(__mMZ(8.8))); c.rotate(-Math.PI / 2); txt(c, 'SCRATCHPAD', 0, 1, __mNAME, { font: 'cond', weight: 800, col: K.LT, align: 'center', base: 'middle', track: .04 }); c.restore(); });
  if ((s.sphi || 0) > .01) __mFade(c, s.sphi, () => zoneRing(c, X(__mRX0), Z(__mMZ(4) - 16), (__mMX(7) + 10 + 24) - __mRX0, 7 * __mRP + 32, 6));
  // (comment 281) row 0x00's four address cells outlined: the address the slipped cell made
  if (s.adr) __mFade(c, s.adr, () => zoneRing(c, X(__mMX(4)) - 14, Z(__mMZ(0)) - 14, __mMX(7) - __mMX(4) + 28, 28, 4));
}
// ── chapter 3, scene 12: the lockers' print (origin at x -638 and DATA's near edge): the run past DATA, its fold, its
// name; n how far the plate has grown (each row shows once the plate is under it), hi the like's locker outlined (rows
// 0x408–0x40B), adr its address outlined, name LOCKERS ──
function __mLockDraw(c, W, H, s) {
  const K = __mK; s = s || {}; const X = (x) => x + 638, n = s.n || 0, rowA = (z) => __mC((n - z - 4) / 14);
  if ((s.name || 0) > .01) __mFade(c, s.name, () => { c.save(); c.translate(X(-620), (2 * __mRP + __mLKF + __mLKD) / 2); c.rotate(-Math.PI / 2); txt(c, 'LOCKERS', 0, 1, __mNAME, { font: 'cond', weight: 800, col: K.LT, align: 'center', base: 'middle', track: .1 }); c.restore(); });
  __mLKA.forEach((a, k) => {
    const z = __mLKZ(k), al = rowA(z); if (al <= .01) return;
    __mFade(c, al, () => {
      if (a == null) {
        // the fold: a break across the plate, as a drawing marks a stretch left out
        c.strokeStyle = 'rgba(255,255,255,0.32)'; c.lineWidth = 1.6;
        for (const dz of [-5, 5]) { c.beginPath(); for (let x = X(-636), i = 0; x <= X(-124); x += 9, i++) { const y = z + dz + (i % 2 ? 4 : -4); if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); }
        return;
      }
      txt(c, __mHEX(a, a > 255 ? 3 : 2), X(-550), z + 1, 21, { font: 'mono', weight: 500, italic: true, col: '#5f656d', align: 'center', base: 'middle' });
      // an empty row: eight quiet squares, as the free rows have them
      c.fillStyle = 'rgba(255,255,255,0.5)'; c.strokeStyle = 'rgba(120,130,146,0.16)'; c.lineWidth = 1; /* (frosted) a free row's squares: white on the smoky tray */
      for (let j = 0; j < 8; j++) { c.beginPath(); c.roundRect(X(__mMX(j)) - 10, z - 10, 20, 20, 3); c.fill(); c.stroke(); }
    });
  });
  // the like's locker, its four rows outlined (round their addresses and cells, clear of both)
  if ((s.hi || 0) > .01) __mFade(c, s.hi, () => zoneRing(c, X(__mRX0), __mLKZ(__mLK0) - 16, __mRX1 - __mRX0, 3 * __mRP + 32, 6));
  // (chapter 5) the collector's verdicts as rings round whole lockers, clear of their addresses and cells: the like's
  // locker green (ok: a note reaches it), an unreached locker red while it is swept (sa: 0x406–0x407, sb: 0x10–0x11)
  const ringAt = (k0, k1, col, a) => { if (a <= .01) return; __mFade(c, a, () => { c.beginPath(); c.roundRect(X(__mRX0), __mLKZ(k0) - 15, __mRX1 - __mRX0, __mLKZ(k1) - __mLKZ(k0) + 30, 6); c.lineWidth = 3; c.strokeStyle = col; c.stroke(); }); };
  ringAt(__mLK0, __mLK0 + 3, __mK.GRN, s.ok || 0); ringAt(3, 4, __mK.RED, s.sa || 0); ringAt(0, 1, __mK.RED, s.sb || 0);
  // its address alone outlined (the address the note carries), sized from the five characters
  if ((s.adr || 0) > .01) __mFade(c, s.adr, () => zoneRing(c, X(-550) - 42, __mLKZ(__mLK0) - 14, 84, 28, 5));
}
// ── the DATA block's print (origin at x -638, the block's far edge + 1): its name, its addresses, the variable $likes ──
function __mDataDraw(c, W, H, s) {
  const K = __mK; s = s || {}; const X = (x) => x + 638, base = s.base || 12;
  c.save(); c.translate(X(-620), H / 2); c.rotate(-Math.PI / 2); txt(c, 'DATA', 0, 1, __mNAME, { font: 'cond', weight: 800, col: '#3f454d', align: 'center', base: 'middle', track: .1 }); c.restore();
  for (let k = 0; k < 4; k++) {
    const z = 16 + k * __mRP;
    if (s.mark && k === __mLIKES - 12) __mFade(c, s.markA, () => __mRowRing(c, X(__mRX0), z, __mRX1 - __mRX0));
    txt(c, __mHEX(base + k), X(-550), z + 1, 21, { font: 'mono', weight: 500, italic: true, col: '#5f656d', align: 'center', base: 'middle' });
    __mAdrRing(c, X(-550), z, __mAdr(s.addr, base + k).ring);
  }
  // scene 6: the wrong row ringed red, the row it meant ringed green
  (s.rings || []).forEach(([k, col]) => __mRowRing(c, X(__mRX0), 16 + k * __mRP, __mRX1 - __mRX0, col));
  // the variable as code reads it (comment 205): $likes = 41, always in the label's light ink (comment 262: no coral or
  // red when the store lands; the row's light outline marks it)
  const z = 16 + (__mLIKES - 12) * __mRP;
  const w = txt(c, '$likes = ', X(-264), z + 1, 16, { font: 'mono', weight: 700, col: '#3f454d', base: 'middle' });
  txt(c, s.val || '41', X(-264) + w, z + 1, 16, { font: 'mono', weight: 700, col: '#3f454d', base: 'middle' });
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
  // (creator 2026-11-25) the names are the narration's words: PROGRAM COUNTER over its box in two lines, INSTRUCTION over
  // its cells, a thin divider between the two so they never read as one phrase
  txt(c, 'PROGRAM', 15, 12, 20, { font: 'cond', weight: 800, col: K.LT, base: 'middle', track: .05 });
  txt(c, 'COUNTER', 15, 32, 20, { font: 'cond', weight: 800, col: K.LT, base: 'middle', track: .05 });
  c.fillStyle = 'rgba(38,40,44,.16)'; c.fillRect(137.5, 6, 2, 104);
  const a0 = s.a || {}, ra = s.a || null, pcA = ra ? ra.pc : s.hot === 'pc' ? 1 : 0, irA = ra ? ra.ir : s.hot === 'ir' ? 1 : 0, decA = ra ? ra.dec : s.hot === 'dec' ? 1 : 0, srcA = ra ? ra.src : 1;
  __mFade(c, pcA, () => zoneRing(c, P.pc.x, P.pc.y, P.pc.w, P.pc.h, P.pc.r, 3));
  txt(c, 'INSTRUCTION', 148, 21, __mNAME, { font: 'cond', weight: 800, col: K.LT, base: 'middle', track: .02 });
  // (comment 659) the register's first two cells, the opcode: ringed as the pulse leaves them for the opcode table
  if (a0.sw) __mFade(c, a0.sw, () => zoneRing(c, 150, 65, 62, 30, 6, 2));
  // the register's dark pane is a block under its cells; the print only rings it
  __mFade(c, irA, () => zoneRing(c, 146, 46, 270, 66, 8, 2));
  txt(c, 'DECODER', 15, 164, __mNAME, { font: 'cond', weight: 800, col: K.LT, base: 'middle', track: .05 });
  __mFIELD.forEach(([a, b, col], k) => {
    const x0 = 165 + a * 32 - 13, x1 = 165 + (b - 1) * 32 + 13, red = s.red === k, q = P['f' + k];
    // (comment 290) the brackets and their underlines in one neutral light ink: no coral, mustard or cobalt meanings
    const ink = 'rgba(38,40,44,.5)'; void col;
    c.strokeStyle = ink; c.lineWidth = 3; c.beginPath(); c.moveTo(x0, 114); c.lineTo(x0, 119); c.lineTo(x1, 119); c.lineTo(x1, 114); c.stroke();
    c.fillStyle = red ? K.RED : ink; c.beginPath(); c.roundRect(x0 + 8, 134.5, x1 - x0 - 16, 2.8, 1.4); c.fill();
    if (red) { c.beginPath(); c.roundRect(q.x - 3, q.y - 3, q.w + 6, q.h + 6, q.r + 3); c.lineWidth = 3; c.strokeStyle = K.RED; c.stroke(); }
    else __mFade(c, Math.max(decA, s.src === k ? srcA : 0), () => zoneRing(c, q.x, q.y, q.w, q.h, q.r, 3));
  });
  // scene 9: the opcode table outlined (the nicknames belong to this chip's table)
  if (s.ophi > .01) __mFade(c, s.ophi, () => zoneRing(c, P.op.x, P.op.y, P.op.w, P.op.h, P.op.r, 3));
}
// the opcode table on its pocket's floor (origin the pocket's far-left corner): each code as the two cells it is in the
// register, never as digits; the chosen one ringed
function __mOpDraw(c, W, H, s) {
  const K = __mK; s = s || {};
  __mOPC.forEach(([b, w], i) => {
    const y = 18 + i * 34, on = s.op === i;
    if (on) __mFade(c, s.opA == null ? 1 : s.opA, () => zoneRing(c, 5, y - 14, W - 10, 28, 5));
    for (let j = 0; j < 2; j++) { c.beginPath(); c.roundRect(12 + j * 18, y - 7, 14, 14, 3); c.fillStyle = b[j] === '1' ? K.ON : K.OFFP; c.fill(); c.lineWidth = 1; c.strokeStyle = 'rgba(255,255,255,.28)'; c.stroke(); }
    txt(c, w, 54, y + 1, 19, { font: 'cond', weight: 800, col: on ? K.LT : '#b9bec6', base: 'middle', track: .06 });
    // (creator 2026-11-25) idle: an opcode this program never uses (JUMP) sinks into the panel
    if (w === 'JUMP' && (s.idle || 0) > .01) { c.save(); c.globalAlpha = .78 * s.idle; c.fillStyle = '#e3e6ea'; c.fillRect(6, y - 15, W - 12, 30); c.restore(); }
  });
}
function __mRegDraw(c, W, H, s) {
  const K = __mK; s = s || {};
  __mRGPockets().forEach((q, i) => {
    // (creator 2026-11-25) idle: the registers this program never uses (R0, R2, R3) sink into the panel
    const dim = i !== 1 ? (s.idle || 0) * .78 : 0;
    txt(c, 'R' + i, 30, q.y + q.h / 2 + 1, __mNAME, { font: 'cond', weight: 800, col: dim > .01 ? __mMix(K.LT, '#b4bac2', dim) : K.LT, align: 'center', base: 'middle' });
    if (s.hot === i) __mFade(c, s.a, () => zoneRing(c, q.x, q.y, q.w, q.h, q.r, 3));
  });
}
function __mCPUDraw(c, W, H) {
  const K = __mK, X = (x) => x - __mCPU.x0, Z = (z) => z - __mCPU.z0;
  txt(c, 'CPU', W - 18, H - 18, 22, { font: 'cond', weight: 800, col: K.CREAMS, align: 'right', base: 'middle', track: .25 });
  // the ALU's name above its block, clear of the input tags and of the wires (comment 211)
  txt(c, 'ALU', X(334), Z(-22), __mNAME, { font: 'cond', weight: 800, col: K.CREAMS, align: 'center', base: 'middle', track: .25 });
}
// the buses' names on the paper, each just below its bus and right of the rail, never under a wire (comments 203, 204)
function __mPaperDraw(c) {
  const K = __mK;
  txt(c, 'ADDRESS', 16, 58, 19, { font: 'cond', weight: 800, col: P.ink, base: 'middle', track: .02 });
  txt(c, 'DATA', 16, 226, 19, { font: 'cond', weight: 800, col: P.ink, base: 'middle', track: .02 });
}
function __mTokDraw(c, W, H, s) { if (s && /^[01]{8}$/.test(s)) { flatCard(c, 2, 2, W - 4, H - 4); const cw = (W - 20) / 8; for (let j = 0; j < 8; j++) { c.beginPath(); c.roundRect(10 + j * cw + 1.5, H * .25, cw - 3, H * .5, 2.5); c.fillStyle = s[j] === '1' ? __mK.ON : __mK.OFF; c.fill(); } return; }
  if (s) { flatCard(c, 2, 2, W - 4, H - 4); txt(c, s, W / 2, H / 2 + 1, s.length > 3 ? 25 : 32, { font: 'cond', weight: 800, col: P.board, align: 'center', base: 'middle' }); } }
// the list's addresses below row 0x0B, one strip of 30 rows (scene 8, comment 274: never recoloured): as two rows go in at
// 0x80 (ik), the old rows' numbers ride down two places with their cells, the new rows' numbers come in with them (nk),
// then (rp) each moved number ticks on by two, one after another down the column, as a tape slides: old out below, new in
function __mStripDraw(base) {
  return (c, W, H, s) => {
    s = s || {}; const n = Math.min(__mNUM, s.n || 0), ik = s.ik || 0, rp = s.rp || 0, I = __mINS, R = __mRP;
    // (comments 669, 671) a lit address (the jump's row and its target) lies on a white tape with dark ink, as a live value does (tp 0 → 1)
    const tpOf = (r) => r === __mJA ? (s.ha || 0) : r === __mJB ? (s.hb || 0) : 0;
    const lab = (t, y, a, tp) => { if (!(a > .002)) return; c.save(); c.globalAlpha = Math.min(1, a);
      if (tp > .002) { c.save(); c.globalAlpha = Math.min(1, a) * Math.min(1, tp); c.beginPath(); c.roundRect(50 - 35, y - 14.5, 70, 29, 7); c.fillStyle = P.card; c.fill(); c.restore(); }
      txt(c, t, 50, y + 1, 21, { font: 'mono', weight: 500, italic: true, col: tp > .002 ? __mMix(__mK.LTS, __mK.INK, Math.min(1, tp)) : __mK.LTS, align: 'center', base: 'middle' }); c.restore(); };
    c.save(); c.beginPath(); c.rect(0, 0, W, n * R); c.clip();
    for (let k = 0; k < n; k++) { const r = base + k; if (r >= 12 && r < 16) continue; if (r < I || ik < .001) lab(__mHEX(r), k * R + R / 2, 1, tpOf(r)); }
    if (ik >= .001) {
      for (let q = 0; q < 2; q++) { const r = I + q; if (r >= base && r < base + n) lab(__mHEX(r), (r - base) * R + R / 2, (s.nk || [1, 1])[q]); }
      for (let o = Math.max(I, base - 2); o < base + n; o++) {
        const y = (o - base + 2 * ik) * R + R / 2, q = Math.min(o - I, 16), t = __mC((rp - q * .045) / .25);
        // (creator 976) the shift is shown on the numbers themselves: every moved address lies on a white tape while its row
        // slides down, and again as it ticks on by two, the tape fading a moment after: a wave runs down the column
        const fo = __mC((rp - q * .045 - .25) / .35), hl = ik > .001 && ik < .999 ? Math.sin(Math.PI * ik) : 0, tk = t > 0 ? 1 - fo : 0, tp = Math.max(hl, tk);
        if (t <= 0) lab(__mHEX(o), y, 1, Math.max(tpOf(o), tp));
        else if (t >= 1) lab(__mHEX(o + 2), y, 1, tp);
        else { const e = __mE(t); c.save(); c.beginPath(); c.rect(0, y - R / 2, W, R); c.clip(); lab(__mHEX(o), y + e * R, 1, tp); lab(__mHEX(o + 2), y - (1 - e) * R, 1, tp); c.restore(); }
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
    for (let k = 0; k < n; k++) { const r = base + k; if (r >= __mINS) break; if (r >= 12 && r < 16) continue; asmTxt(c, __mRowWord(r), 2, k * __mRP + __mRP / 2 + 1, __mWsz(__mRowWord(r)), { weight: 700, light: true, base: 'middle' }); }
  };
}
// the tail: the list from row 0x80 on, as it was written before the two rows went in, n rows of it
function __mTailDraw(c, W, H, s) {
  s = s || {}; const n = Math.min(24, s.n || 0);
  for (let k = 0; k < n; k++) asmTxt(c, __mRowWord(__mINS + k), 2, k * __mRP + __mRP / 2 + 1, __mWsz(__mRowWord(__mINS + k)), { weight: 700, light: true, base: 'middle' });
}
// the two rows inserted, their assembly
function __mNewDraw(c) { __mNEWW.forEach((w, r) => asmTxt(c, w, 2, r * __mRP + __mRP / 2 + 1, __mWS, { weight: 700, light: true, base: 'middle' })); }
// a ring printed round a row of the list (scene 8), its colour its state
function __mRingDraw(c, W, H, s) { if (!s) return; if (s === __mK.RING) { glowBand(c, 4, 4, W - 8, H - 8, 7, { fill: .2, blur: 3.5 }); return; } /* (frosted) a lit row: a soft orange band */ c.beginPath(); c.roundRect(2, 2, W - 4, H - 4, 5); c.lineWidth = 3.5; c.strokeStyle = s; c.stroke(); }
