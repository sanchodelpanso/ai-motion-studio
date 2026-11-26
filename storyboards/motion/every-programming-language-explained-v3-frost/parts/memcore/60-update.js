function update(g, p, ch, x) {
  const U = g.userData, K = __mK;
  const v = (n, d) => Number.isFinite(ch[n]) ? ch[n] : (d ?? 0);
  const memhi = v('memhi'), cpuhi = v('cpuhi'), mopen = __mC(v('mopen', 1)), copen = __mC(v('copen', 1));
  const step = Math.max(0, Math.min(18, v('step'))), mc = Math.max(0, Math.min(2, v('mc'))), many = Math.max(0, Math.min(1.6, v('many'))), lift = __mC(v('lift')), still = v('still');
  const w01 = Math.max(0, Math.min(8, v('w01', 8))), bad = __mC(v('bad')), badrun = __mC(v('badrun')), nick = Math.max(0, Math.min(4, v('nick'))), hirow = v('hirow', -1);
  const lw = __mC(v('lw')), jump = __mC(v('jump')), ins = __mC(v('insert')), wrong = __mC(v('wrong')), knots = __mC(v('knots'));
  const jrows = Math.max(0, Math.min(5, v('jrows')));
  const ophi = __mC(v('ophi')), xfer = __mC(v('xfer')), clr = __mC(v('clr')), rf = __mC(v('rf'));
  // (comment 667) fix 0 → 1: what went red (the slipped cell, row 0x0F) turns green: the repair, shown on the same cells
  const fix = __mC(v('fix'));
  // (comments 367, 368) tail 0 → 1: the list runs on past DATA only (rows 0x10 on), the free rows 0x04–0x0B stay empty and the
  // CPU holds (no counter race); nk1 0 → 1 row 0x01's word typed in (the assembler converted it); wr1 0 → 1 row 0x01's cells
  // pulse one after another as the assembler's write lands (comment 371)
  const tail = __mC(v('tail')), nk1 = __mC(v('nk1')), wr1 = __mC(v('wr1'));
  const settled = mc > 1.5;
  const grow = (o, k, from, y0) => { o.visible = k > .002; const e = __mE(k); o.scale.set(Math.max(.001, from + (1 - from) * e), Math.max(.001, (y0 || 0) + (1 - (y0 || 0)) * e), Math.max(.001, from + (1 - from) * e)); };
  const shade = (o, on) => { if (o.userData.shade !== on) { o.userData.shade = on; o.traverse(m => { if (m.isMesh && !m.userData.flat) m.castShadow = on; }); } };
  const hop = (k) => Math.sin(Math.min(1, k * 5) * Math.PI / 2);
  // ── opening: the memory chips and the processor's lid lift a little and slide off sideways, out of the frame ──
  // no outlines (comment 224): a part being looked at lifts a little instead
  U.mring.forEach(r => { r.visible = false; }); reink(U.lidRing, null);
  // (comment 248) the lift eases off as the part opens, never on or off in one frame
  const lookM = __mC(memhi) * (1 - __mE(__mW(mopen, 0, .12))), lookC = __mC(cpuhi) * (1 - __mE(__mW(copen, 0, .1)));
  // (a chip in the air casts no shadow: nothing grey is left on the board behind it)
  // (comment 226) the memory stick is there from the start; its three chips lift away one after another, tilting a
  // little, and the rows are under them: the cells rise, the addresses come up
  U.mem.visible = true; U.mem.scale.set(1, 1, 1);
  // (comment 244) each chip rises straight up off its own block, a short way, and fades, top to bottom, one after another;
  // its block's rows show under it as it clears (PROGRAM's under the first, DATA's under the third)
  const chipK = (k) => __mE(__mW(mopen, k * .22, .34 + k * .22));
  U.mchips.forEach((m, k) => {
    // (comment 265) each chip slides off the board's left edge sideways as a solid part, uncovering its rows; never fades
    const e = chipK(k); m.position.x = -6 - e * 760; m.position.y = m.userData.y + hop(e) * 6; m.rotation.x = 0; m.visible = e < .999; shade(m, e < .05); // (comment 300: on the board, legs on it; no hover)
    m.traverse(o => { if (o.isMesh) for (const x of Array.isArray(o.material) ? o.material : [o.material]) x.opacity = 1; });
  });
  const memK = __mW(mopen, .3, .95);
  U.mcells.forEach((row, i) => { if (!row) return; const k = __mE(__mW(chipK(i < 4 ? 0 : 2), .25, .9)); for (const c of row) { c.scale.y = Math.max(.001, k); c.visible = k > .02; } });
  [[U.mtop, chipK(0)], [U.dtop, chipK(2)]].forEach(([pr, k]) => { if (!pr.material.transparent) { pr.material.transparent = true; pr.material.needsUpdate = true; } pr.material.opacity = __mW(k, .2, .8); });
  // (creator 1052) cpuin 0 → 1: the processor package grows in where it sits (0: not on the desk while memory is explained)
  { const ci = __mE(__mC(v('cpuin', 1))); U.soc.scale.setScalar(Math.max(.001, ci)); U.soc.visible = ci > .002; }
  const lidC = __mE(__mW(copen, 0, .3)); U.lid.position.set(lidC * 920, 8 + hop(lidC) * 16 + lookC * 5, 0); U.lid.visible = copen < .3; shade(U.lid, lidC <= 0);
  U.die.position.y = 8 + __mE(__mW(copen, .16, .38)) * 40;
  const cpuK = __mW(copen, .36, .76), ce = __mE(cpuK); grow(U.cpu, cpuK, .22); U.die.visible = cpuK < .05;
  const sb = __mE(__mW(copen, .36, .56)); U.socBase.position.y = -13 * sb; U.socBase.visible = sb < .8;
  // the board thins into the paper and fades under the two parts, which ride down on it
  // (no board to thin away any more: the parts stand on the paper)
  U.mem.position.y = 0; U.cpu.position.y = (1 - ce) * 48;
  const openAll = memK > .98 && cpuK > .98;
  U.buses.visible = openAll;
  // ── the laps ──
  const L = Math.min(2, Math.floor(step / 6)), s = step - 6 * L, run = step > .001;
  let pc = '', pcHot = false, act = -1, actCol = null, mark = false, irBits = '', irRed = -1, fields = [], fRed = -1, op = -1, hot = null, regHot = -1, src = -1;
  let r1 = '', val = '41', bits13 = __m41, flip = false, pulse = false, done = Math.min(3, Math.floor((step + 1e-6) / 6)), dRings = null;
  let ctok = null, btok = null, tok = null, sig = null, dots = null, litA = false, litD = false, wR = 0, wA = 0;
  // (comments 260, 261) nothing lit or ringed comes or goes in one frame: each ring has an alpha on the step channel (ra),
  // the register's cells fill left to right as the signal reaches it (irFill), and every ride lands before its step ends,
  // its lit path then fading out (the 4th field of a light) over the step's last stretch
  let ra = null, irFill = null, irPrev = null, opA = 1, swA = 0;
  const lights = [], trains = [];
  const ride = (T, R, k, pool, fade) => { const S = __mSeg(T), at = __mFind(T, S, __mC(k) * S.L); lights.push([pool, R, at, fade ?? 1]); return at.p; };
  const quiet = () => { ctok = btok = null; opA = 1; swA = 0; act = -1; mark = false; fields = []; op = -1; hot = null; regHot = -1; src = -1; irBits = ''; tok = null; sig = null; dots = null; lights.length = 0; trains.length = 0; litA = litD = false; wR = 0; pcHot = false; ra = null; irFill = null; };
  if (run) {
    const W = (a, b) => __mW(s, a, b), up = (a, b) => W(a, b), dn = (a, b) => 1 - W(a, b);
    ra = { pc: 0, ir: 0, dec: 0, src: 0, reg: 0, act: 1, mark: 0 };
    // the counter steps on in the second half of a lap's last step: the result stays ringed first
    const psT = L === 1 ? 5.02 : 5.5;   // (comment 656) lap 2's counter steps on the word "next"
    pc = __mHEX(L + (s >= psT ? 1 : 0)); act = L;
    // the row being worked on: ringed as its address lands, the ring easing off as the counter steps on (the last stays)
    ra.act = s < 1 ? up(.78, .98) : __mDONE + (1 - __mDONE) * (L < 2 ? dn(5.5, 5.9) : dn(5.6, 6));   // (comments 267, 661) it eases down to the faint 'done' outline as its lap ends
    // (comment 656) lap 2: the ring dims while the ALU works (the camera is on it), and the recap's "Fetch," lights it again
    if (L === 1) ra.act *= 1 - (1 - __mDONE) * W(3.3, 3.7) * (1 - __mW(rf, .55, .9));
    if (s < 1) {
      // the counter's address rides the address bus and the rail to its row; the row rings as it lands
      pcHot = true; act = s > .78 ? L : -1; ra.pc = (L === 0 ? up(0, .2) : 1) * dn(.8, 1);
      // the request leaves the counter's card from its edge, never over its digits
      if (s > .02) { sig = ride(__mPCT(L).slice(1), __mPCR(L).slice(1), __mE(W(0, .8)), U.trA, dn(.8, 1)); ctok = { v: __mHEX(L), at: sig, k: W(0, .8) }; }
      if (L > 0) { regHot = 1; ra.reg = dn(.02, .25); }   // between two laps the last result is still ringed, then eases off
    }
    if (s >= 1) irBits = __mBITS[L];
    // (comment 266) the last lap's cells stay in the register until this row's cells replace them, one by one
    else if (L > 0) irBits = __mBITS[L - 1];
    if (L > 0 && s >= 1 && s < 2) irPrev = __mBITS[L - 1];
    if (s >= 1 && s < 2) {
      // the row's cells ride the data bus into the register; its cells fill left to right as the signal reaches it,
      // then the lit path fades
      hot = 'ir'; ra.ir = up(1, 1.2) * dn(1.78, 2); dots = { k: s - 1, bits: __mBITS[L], from: L };
      irFill = [0, 1, 2, 3, 4, 5, 6, 7].map(j => W(1.6 + j * .042, 1.66 + j * .042));
      ride(__mDOTT(0, L), __mDOTR(L), __mE(W(1, 1.7)), U.trD, dn(1.72, 2));
      btok = { v: __mBITS[L], at: __mPoly(__mDOTT(4, L))(__mE(W(1, 1.7))), k: W(1, 1.7) };
    }
    // (comment 655) the decoder's three tapes slide as the register's cells fill (s 1.6 – 1.95), so each field always equals its cells
    // (comment 659) then the first two cells, the switches, send a pulse to the opcode row they select; the ring arrives along it
    if (s >= 2) { fields = __mOPS[L].slice(); op = L; opA = up(2.42, 2.58) * (L < 2 && s >= 5.4 ? dn(5.4, 5.9) : 1);   // (the last lap keeps its opcode ringed and its decoder as they stand: the CPU holds, scenes 6 on)
      swA = up(1.9, 2.05) * dn(2.35, 2.6); ra.dec = dn(2.7, 3);
      if (s < 3) { hot = 'dec'; ride(__mOPT(L), __mOPT(L), __mE(W(2, 2.5)), U.trA, dn(2.6, 2.95)); } }
    else if (s >= 1.6) { hot = 'dec'; ra.dec = up(1.62, 1.82); swA = up(1.9, 2.05); }
    if (L === 0) {
      // LOAD: 0x0D rides down to DATA, row 0x0D rings; 41 rides up the rail and the data bus into R1
      if (s >= 3 && s < 4) { wA = 1; wR = up(3, 3.2); mark = s > 3.78; ra.mark = up(3.78, 3.98); sig = ride(__mADT(13), __mPCR(13), __mE(W(3, 3.8)), U.trA, dn(3.8, 4)); ctok = { v: '0x0D', at: sig, k: W(3, 3.8) }; }
      if (s >= 4 && s < 5) { wR = dn(4.75, 5); mark = true; ra.mark = 1; tok = { v: '41', at: ride(__mVALT, __mVALR, __mE(W(4, 4.75)), U.trD, dn(4.75, 5)) }; ctok = { v: '41', at: tok.at, k: W(4, 4.75) }; if (s > 4.74) { r1 = '41'; regHot = 1; ra.reg = up(4.74, 4.94); } }
      if (s >= 5) { r1 = '41'; regHot = 1; ra.reg = 1; mark = true; ra.mark = dn(5, 5.3); }
    } else if (L === 1) {
      // ADD: R1 keeps 41 while its cells run into A and the instruction's 1 runs into B; 42's cells run back from RESULT
      r1 = '41';
      if (s >= 3 && s < 4) { const k = W(3, 3.7), f = dn(3.7, 4); wR = up(3, 3.2) * f; regHot = 1; ra.reg = up(3, 3.2) * f; src = 2; ra.src = f; trains.push([U.dA, __m41, __mAT, __mAR, U.trX[0], k, 15, f], [U.dB, __m1, __mBT, __mBR, U.trX[1], k, 13, f]); }
      if (s >= 4 && s < 5) { trains.push([U.dR, __m42, __mRT, __mRR, U.trX[2], W(4, 4.7), 15, dn(4.7, 5)]); if (s > 4.7) { r1 = '42'; regHot = 1; ra.reg = up(4.7, 4.9); } }
      if (s >= 5) { r1 = '42'; regHot = 1; ra.reg = 1; }
    } else {
      // STORE: 0x0D rides down to DATA; 42 rides out of R1, along the data bus and down the rail into row 0x0D
      r1 = '42';
      if (s >= 3 && s < 4) { wA = 1; wR = up(3, 3.2) * dn(3.75, 4); mark = s > 3.78; ra.mark = up(3.78, 3.98); regHot = 1; ra.reg = up(3, 3.2); sig = ride(__mADT(13), __mPCR(13), __mE(W(3, 3.8)), U.trA, dn(3.8, 4)); ctok = { v: '0x0D', at: sig, k: W(3, 3.8) }; }
      if (s >= 4 && s < 5) { mark = true; ra.mark = 1; regHot = 1; ra.reg = dn(4.05, 4.3); tok = { v: '42', at: ride(__mVALT.slice().reverse(), __mVALR.slice().reverse(), __mE(W(4, 4.75)), U.trD, dn(4.75, 5)) }; ctok = { v: '42', at: tok.at, k: W(4, 4.75) }; if (s > 4.74) { val = '42'; bits13 = __m42; flip = true; pulse = true; } }
      // the landing stays marked by the row's light outline (comment 262), easing off as the lap ends
      if (s >= 5) { val = '42'; bits13 = __m42; flip = true; pulse = true; mark = true; ra.mark = dn(5.6, 6); }
    }
    { const pt = L === 1 ? 5.02 : 5.5; if (s >= pt) { pcHot = true; ra.pc = up(pt, pt + .2) * (L === 2 ? dn(5.8, 6) : 1); } }
    // (comment 656) the recap's "Fetch," (rf 0 → 1): the counter, still on 0x01, sends its address down the address bus again; the row rings
    if (L === 1 && s >= 4 && s < 4.001 && rf > .001 && rf < .999) { pcHot = true; ra.pc = __mW(rf, 0, .18) * (1 - __mW(rf, .78, 1)); ride(__mPCT(1).slice(1), __mPCR(1).slice(1), __mE(__mW(rf, .05, .75)), U.trA, 1 - __mW(rf, .78, 1)); }
  }
  if (step >= 18) { val = '42'; bits13 = __m42; flip = mc < .3; pulse = mc < .3; done = 3; pcHot = false; if (ra) ra.pc = 0; }
  // (chapter 6) likes ≥ 0: the count $likes shows (cells and label), whatever the laps did; likesred over 0.5 its row ringed red
  { const lv = v('likes', -1); if (lv >= 0) { const n = Math.round(lv); val = String(n); bits13 = (n & 255).toString(2).padStart(8, '0'); flip = false; pulse = false; } }
  if (v('likesred') > .5) dRings = [[__mLIKES - 12, K.RED]];
  else if (v('likeshi') > .5) dRings = [[__mLIKES - 12, K.RING]];
  // settled (scene 6 on): the laps are over, nothing of them stays ringed
  if (settled) { done = 0; act = -1; regHot = -1; pcHot = false; mark = false; ra = null; }
  let head = run ? L : null;
  // ── the list runs on ── (scene 8 inserts two rows: the list is two rows longer from then on)
  const insK = __mE(__mW(ins, 0, .3)), mf0 = (lift > .999 ? 0 : many * (1 - __mE(__mW(lift, .3, 1)))) * __mNX, mf = mf0 > 8 ? mf0 + 4 : mf0, nx = Math.min(__mNXC, Math.floor(mf + 1e-6));
  // (comment 279) DATA never moves: 0x0C–0x0F stay DATA, $likes labelled; past the free rows the list skips the four DATA
  // rows and runs on from 0x10 (mf jumps 8 → 12, rows 8–11 of the list are never shown), pushing only the plate's foot
  const liftE = lift > .999 ? 0 : 1 - __mE(__mW(lift, .3, 1)), mfT = tail > .001 ? 12 + __mTailK(tail) * (__mNX - 8) * liftE : 0;
  const mfE = Math.max(mf, mfT), nxE = Math.min(__mNXC, Math.floor(mfE + 1e-6)), freeK = nxE > nx ? Math.min(8, nx) : 8;
  const extra = mfE > .01 ? 2 * insK : 0, push = (Math.max(0, mfE - 12) + extra) * __mRP;
  // (comment 268) many = 5/90 is the list at rest after the sheet is written (rows 0x00–0x08, the last row below the push-in's
  // frame so nothing visibly empties), DATA in place: the machine then stands as it does with no list running
  const mRest = many > .002 && (Math.abs(mf - 5) < .05 || still > .5);
  // (comment 280) while the list runs, each row the counter names is fetched and decoded: the register's cells and the
  // decoder's tapes change with the counter, one row after another
  let manyDec = null, adrA = 0;
  if (many > .002 && !mRest && clr < .999) {
    // (comment 309) while the rows lift off, the counter holds where the list stopped: it never runs back with the plate
    const mfRun = lift > .001 ? (many * __mNX > 8 ? many * __mNX + 4 : many * __mNX) : mf;
    head = 3 + mfRun; const hrM = Math.round(head); pc = __mHEX(Math.min(255, hrM >= 12 && hrM < 16 ? 16 : hrM)); quiet(); irBits = __mBITS[hrM % 4];
    { const ob = irBits.slice(0, 2), oi = __mOPC.findIndex(o => o[0] === ob), nm = __mOPC[oi][1];
      const lo = parseInt(irBits.slice(4), 2);
      manyDec = { op: oi, f: nm === 'JUMP' ? ['JUMP', __mHEX(parseInt(irBits.slice(2), 2)), ''] : [nm, 'R' + parseInt(irBits.slice(2, 4), 2), nm === 'ADD' ? String(lo) : __mHEX(lo)] }; }
    flip = false; pulse = false; litA = litD = true; wA = 0;
  }
  // ── scene 6: LOAD's row, with the cell the pencil slipped on, is read: its address now names the wrong row (badrun) ──
  if (badrun > .002) {
    quiet(); pc = '0x00'; flip = false; pulse = false;
    if (badrun < .25) { act = 0; hot = 'ir'; dots = { k: __mW(badrun, 0, .25), bits: __mBADB, from: 0 }; ride(__mDOTT(0, 0), __mDOTR(0), __mE(__mW(badrun, 0, .2)), U.trD, 1 - __mW(badrun, .2, .25)); }
    if (badrun >= .2) { irBits = __mBADB; irRed = __mBADJ; }
    if (badrun >= .25) { const k = __mW(badrun, .25, .45); fields = [k > .05 ? 'LOAD' : '', k > .4 ? 'R1' : '', k > .7 ? __mHEX(__mBADROW) : '']; op = 0; fRed = 2; if (badrun < .45) hot = 'dec'; }
    // (comment 281) the address the slip made: row 0x00's four address cells outlined, then the signal runs down the
    // address bus and into row 0x0F, which rings red where it lands (no ring on the row it meant)
    adrA = __mW(badrun, .05, .15) * (1 - __mW(badrun, .92, 1));
    // (comment 369) the signal leaves row 0x00's address cells, runs down the rail past $likes and into row 0x0F, whose own
    // cells then turn red and blink (no outline)
    if (badrun >= .45 && badrun < .9) { const mz = __mMZ(__mBADROW), m0 = __mMZ(0), xa = __mMX(7) + 16; sig = ride([[xa, 22, m0], [__mRX, 22, m0], [__mRX, 22, mz], [-124, 22, mz], [-266, 22, mz]], [[xa, 5.5, m0], [__mRX, 1.6, m0], [__mRX, 1.6, mz], [-124, 5.5, mz], [-266, 5.5, mz]], __mE(__mW(badrun, .45, .85)), U.trA, 1 - __mW(badrun, .85, .9)); }
  }
  // scene 7: the PROGRAM rows' nicknames typed in beside them; one row outlined at a time
  const hrI = Math.round(hirow), hrA = hrI >= 0 && hrI < 4 ? __mC(1 - Math.abs(hirow - hrI) * 2) : 0;
  // ── scene 9: row 0x01 read and decoded once more (the other family reads the same cells: part cpu2) ──
  let xferK = null;
  if (xfer > .002) {
    quiet(); pc = '0x01';
    // 0 → .5 the row's cells ride the rail and the data bus into the register (filling it left to right), .5 → .75 decoded
    const f = __mW(xfer, 0, .5);
    act = xfer < .9 ? 1 : -1;
    if (f < 1) { hot = 'ir'; pcHot = f < .3; dots = { k: f, bits: __mBITS[1], from: 1 }; ride(__mDOTT(0, 1), __mDOTR(1), __mE(__mW(f, 0, .78)), U.trD, 1 - __mW(f, .8, 1)); irBits = __mBITS[1]; irFill = [0, 1, 2, 3, 4, 5, 6, 7].map(j => __mW(f, .78 + j * .025, .82 + j * .025)); }
    else irBits = __mBITS[1];
    const k = __mW(xfer, .5, .75); fields = [k > .05 ? 'ADD' : '', k > .4 ? 'R1' : '', k > .7 ? '1' : '']; op = k > .05 ? 1 : -1; if (k > 0 && k < 1) hot = 'dec';
    xferK = [.05, .38, .66].map(th => __mW(k, th, th + .3));
  }
  // the calendar flips (creator, 2026-11-14): each value card turns over its own stretch of the lap, on the step channel,
  // so any frame draws the same; the decoder holds the last instruction until the next one is decoded
  let pcPrev = null, pcK = 0, fieldsPrev = [], fieldsK = [], r1Prev = null, r1K = 0;
  if (run && !settled) {
    { const pt = L === 1 ? 5.02 : 5.5; if (s >= pt) { pcPrev = __mHEX(L); pcK = __mW(s, pt, pt + .48); } }
    const prevOps = L > 0 ? __mOPS[L - 1] : ['', '', ''];
    if (L > 0 && s < 1.6 && !fields.length) fields = prevOps.slice();
    if (s >= 1.6) { fieldsK = [[1.64, 1.84], [1.7, 1.9], [1.8, 2]].map(([a, b]) => __mW(s, a, b)); fieldsPrev = prevOps.slice(); fields = __mOPS[L].map((v, i) => fieldsK[i] > 0 ? v : prevOps[i]); }
    if (L === 0 && s >= 4.94) { r1Prev = '0'; r1K = __mW(s, 4.94, 5.4); }
    if (L === 1 && s >= 4.72) { r1Prev = '41'; r1K = __mW(s, 4.72, 5.0); }
  }
  if (manyDec) { fields = manyDec.f; fieldsPrev = []; fieldsK = []; op = manyDec.op; }
  // (comment 276) scene 9: the phone's CPU clears as it does everything else, before the opcode table is outlined: the
  // counter's tape slides to 0x01, the register's cells drain, the decoder's tapes slide out, the lit buses fade
  let irDrain = 1, litFade = 1;
  if (clr > .002 && xfer <= .002) {
    const k = __mE(clr);
    if (k < .999) { pcPrev = pc || __mHEX(3); pcK = k; fieldsPrev = (fields && fields.length ? fields : ['', '', '']).slice(); fieldsK = [k, k, k]; irDrain = 1 - k; litFade = 1 - k; }
    else { pcPrev = null; irBits = ''; litFade = 0; }
    pc = '0x01'; fields = ['', '', '']; act = -1; hot = null; op = -1; pcHot = false; tok = null; sig = null; dots = null; lights.length = 0; trains.length = 0;
  }
  if (xferK) { fieldsPrev = ['', '', '']; fieldsK = xferK; litFade = 0; }
  else if (xfer > .002) litFade = 0;
  // ── chapter 3, scene 12: a C function's scratchpad (scr) and the lockers past DATA (lock, lk) ──
  // scr 0 → 1: the function's working values land in the free rows one row after another, each a signal from the
  // registers along the data bus and down the rail to its row; 1 → 2: the step ends (the counter steps on to 0x02) and
  // the rows are wiped, top to bottom, each cell shrinking whole into its socket
  const scr = Math.max(0, Math.min(2, v('scr')));
  const toRow = (z) => [[150, 13, __mRG.z0], [150, 13, __mBUSD], [16, 13, __mBUSD], [-4, 1.6, __mBUSD], [__mRX, 1.6, __mBUSD], [__mRX, 1.6, z]];
  if (scr > .001 && scr < 1) for (let r = 0; r < 8; r++) { const a = r * .115; if (scr > a && scr < a + .1) { const R = toRow(__mMZ(4 + r)); ride(R, R, __mE(__mW(scr, a, a + .07)), U.trD, 1 - __mW(scr, a + .07, a + .1)); } }
  if (scr > 1) { const k = __mW(scr, 1, 1.12); if (k < 1) { pcPrev = '0x01'; pcK = k; } else pcPrev = null; pc = '0x02'; }
  // lock 0 → 1: the plate runs on past DATA (rows 0x10, 0x11, a fold, 0x406 … 0x40C), pushing its foot and the rail along
  const lock = __mC(v('lock')), lkPush = __mLKD * __mE(__mW(lock, 0, .8));
  // lk 0 → 1: the program asks for a locker: an address rides the address bus and the rail down to row 0x408; 1 → 2: the
  // like is written into it (a signal along the data bus and the rail, then its four rows' cells drop in: 42, 0, 0, 0);
  // 2 → 3: handed back (free), its cells drain, row by row; (scene 14) 3 → 4: the locker given to someone else, their
  // data dropping into its four rows; 4 → 5: your like written to it all the same (a signal from R1 along the data bus
  // and the rail), its first row's cells turning over to 42 in their sockets: a stranger's data overwritten
  const lk = Math.max(0, Math.min(5, v('lk'))), z408 = __mZD + __mBD + __mLKZ(__mLK0);
  if (lk > .001 && lk < 1) { const R = [[16, 1.6, __mBUSA], [-24, 1.6, __mBUSA], [__mRX, 1.6, __mBUSA], [__mRX, 1.6, z408]]; ride(R, R, __mE(__mW(lk, 0, .75)), U.trA, 1 - __mW(lk, .8, 1)); }
  if (lk > 1 && lk < 2) { const R = toRow(z408); ride(R, R, __mE(__mW(lk, 1, 1.5)), U.trD, 1 - __mW(lk, 1.7, 1.95)); }
  if (lk > 4 && lk < 4.7) { const R = toRow(z408); ride(R, R, __mE(__mW(lk, 4, 4.45)), U.trD, 1 - __mW(lk, 4.5, 4.7)); }
  const qa = (x) => Math.round(__mC(x) * 20) / 20;
  reink(U.mtop, { act: act >= 0 && act < 12 ? act : -1, actA: ra ? qa(ra.act * (1 - __mC(mc))) : 1, actCol, done, nick: Math.round(nick * 25) / 25, nk1: Math.round(nk1 * 25) / 25, adw: Math.round(__mW(badrun, .25, .45) * (1 - __mW(badrun, .9, 1)) * 25) / 25, lw: Math.round(lw * 96) / 96, hr: hrA > .01 ? hrI : -1, hrA: qa(hrA), prog: 4 + Math.min(8, nx), mc: mc > .001 && !settled && many < .02, mcA: qa(mc <= 1 ? mc : 2 - mc), doneA: qa(__mDONE * (1 - __mC(mc))), adr: qa(adrA), addr: Math.round(__mC(v('addr')) * 170) / 170, sp: qa(v('sp')), sphi: qa(v('sphi')), r3: Math.round(__mC(v('r3clr')) * 24) / 24, p3: qa(v('p3hi')) });
  reink(U.dtop, { mark, markA: ra ? qa(ra.mark) : 1, val, pulse, rings: dRings, base: 12, addr: Math.round(__mC(v('addr')) * 170) / 170 });
  reink(U.cutop, ra ? { src, red: fRed, a: { pc: pcHot ? qa(ra.pc) : 0, ir: qa(ra.ir), dec: qa(ra.dec), src: qa(ra.src), sw: qa(swA) } } : { hot: pcHot ? 'pc' : hot, src, red: fRed, ophi: qa(ophi) });
  // (scene 12) r1hi: R1, the register holding your like (42), outlined while it needs a place to stay
  { const r1hi = v('r1hi'), id = qa(v('idle')); reink(U.rtop, r1hi > .01 && regHot < 0 ? { hot: 1, a: qa(r1hi), idle: id } : { hot: regHot, a: ra ? qa(ra.reg) : 1, idle: id }); }
  // the values on their pockets' tapes: a live value white with black ink, an idle register dark; a change slides the tape
  reink(U.pk.pc, { v: pc || '', prev: pcPrev, k: pcK, paper: true, size: (pc || '').length > 4 ? 20 : 27 });
  // (comment 470) a decoder field is a live white tape only while it holds a value: empty, it is a dark idle tape, as cpu2's
  for (let k = 0; k < 3; k++) { const fv = (fields || [])[k] || '', fp = (fieldsPrev || [])[k] ?? '', fk = (fieldsK || [])[k] || 0;
    reink(U.pk['f' + k], { v: fv, prev: fp, k: fk, paper: !!(fv || (fp && fk > 0 && fk < 1)), size: 20, col: fRed === k ? K.RED : null }); }
  reink(U.pk.op, { op: ophi > .5 ? 1 : op, opA: qa(opA), idle: qa(v('idle')) });
  // (creator 2026-11-25) R1 is a live white tape only once a value has landed in it; idle (R0, R2, R3) sink into the panel
  const idle = __mC(v('idle'));
  for (let i = 0; i < 4; i++) reink(U.pk['r' + i], i === 1 ? { v: r1 || '0', prev: r1Prev, k: r1K, paper: !!(r1 || r1Prev), size: 22, ...(r1 || r1Prev ? {} : { face: K.OFFP, col: '#9ba0a8' }) } : { v: '0', size: 22, face: __mMix(K.OFFP, '#eef0f2', idle * .8), col: __mMix('#6f757d', '#9aa0a8', idle * .8) });
  // ── the rows' cells: LOAD's cell the pencil slipped on turns over (scene 6), row 0x01 written cell by cell (scenes 6, 7) ──
  for (let i = 0; i < __mN; i++) {
    const row = U.mcells[i]; if (!row) continue;
    for (let j = 0; j < 8; j++) {
      const m = row[j];
      let b = i === __mLIKES ? bits13 : __mBITS[i];
      const f8 = i === __mLIKES && flip && (j === 6 || j === 7), bj = i === 0 && j === __mBADJ;
      m.rotation.x = 0;
      if (bj && bad > .001) {
        // it lifts, turns over about its middle and lands the other side up: a 0 become a 1
        // (comment 303) it turns over in its own socket, never leaving the row: its face narrows to an edge and widens
        // again the other side up, at the row's pitch the whole time
        const th = __mE(__mW(bad, .1, .8)) * Math.PI;
        if (th > Math.PI / 2) b = __mBADB;
        // (comment 465) once over, the wrong cell is the alert itself: its own face turns red and blinks slowly (no red box)
        const tt = Number(x?.t ?? 0), bl = Math.round((.5 - .5 * Math.cos(tt * Math.PI * 2 / 1.4)) * 8) / 8, rk = Math.round(__mW(bad, .8, .95) * 12) / 12;
        { const base = b[j] === '1' ? K.ON : K.OFF, cc = rk > 0 ? __mMix(base, __mMix(K.RED, '#8f1f28', bl), rk) : base; m.material = mat(fix > .002 ? (fix < .5 ? __mMix(cc, base, fix * 2) : __mMix(base, K.GRN, (fix - .5) * 2)) : cc); } m.scale.set(1, 1, Math.max(.04, Math.abs(Math.cos(th)))); m.rotation.x = 0;
        m.position.y = 10; m.position.z = __mMZ(0) - U.mz;
        continue;
      }
      m.material = mat(b[j] === '1' ? K.ON : K.OFF);
      if (i === __mBADROW && (badrun > .85 || fix > .002)) { const tt = Number(x?.t ?? 0), bl = Math.round((.5 - .5 * Math.cos(tt * Math.PI * 2 / 1.4)) * 8) / 8, base = b[j] === '1' ? K.ON : K.OFF, rk = badrun > .85 ? Math.round(__mW(badrun, .85, .95) * 12) / 12 : 0, cc = __mMix(base, __mMix(K.RED, '#8f1f28', bl), rk); m.material = mat(fix > .002 ? (fix < .5 ? __mMix(cc, base, fix * 2) : __mMix(base, K.GRN, (fix - .5) * 2)) : cc); }
      m.scale.set(1, 1, 1); m.position.y = f8 ? 16 : 10;
      if (i === 0) m.position.z = __mMZ(0) - U.mz;
      if (i === 1) {
        // a cell written (by hand, then by the assembler) drops into its place
        const hf = __mC(w01 - j), tx = __mMX(j) - U.mx, tz = __mMZ(1) - U.mz;
        // (comment 309) shrinking as it rises off (and growing as it drops in), so it never pops out at the top
        m.visible = hf > .001; m.position.set(tx, 10 + (1 - __mE(hf)) * 22, tz); { const sk = Math.max(.001, .15 + .85 * __mE(hf)); m.scale.set(sk, sk, sk); }
        if (wr1 > .001 && wr1 < .999) { const bp = Math.sin(Math.PI * __mW(wr1, j * .075, j * .075 + .42)); m.position.y += 9 * bp; m.scale.multiplyScalar(1 + .16 * bp); if (b[j] === '1') m.material = mat(__mMix(K.ON, '#ffffff', Math.round(bp * 4) / 10)); }
      }
      // (comment 375) r3clr 0 → 1: row 0x03 (LOAD R2 0x0E) cleared while the camera is elsewhere, its cells rising off one after
      // another and shrinking away, so memory holds only the compiler's three rows
      if (i === 3) { const r3 = __mC(v('r3clr')), k = __mE(__mC(r3 * 9 - j)); if (k > .001) { const sk = Math.max(.001, 1 - k); m.scale.set(sk, sk, sk); m.position.y += 22 * k; m.visible = sk > .02; } }
    }
  }
  U.badRing.visible = false;   // (comment 465) the cell's own red face is the alert
  // the scratchpad's cells: each drops into its socket as its row's value lands (scr 0 → 1); wiped (1 → 2), each shrinks
  // whole into its socket, the rows top to bottom
  U.scells.forEach((row, r) => row.forEach((m, j) => {
    const a = r * .115 + .06 + j * .007, hf = scr <= 1 ? __mW(scr, a, a + .05) : 1 - __mE(__mW(scr - 1, .12 + r * .05 + j * .02, .42 + r * .05 + j * .02));
    m.visible = hf > .002 && memK > .99; if (!m.visible) return;
    m.material = mat(__mSCR[r][j] === '1' ? K.ON : K.OFF);
    if (scr <= 1) { const e = __mE(hf), sk = Math.max(.001, .15 + .85 * e); m.position.y = 10 + (1 - e) * 22; m.scale.set(sk, sk, sk); }
    else { m.position.y = 10; m.scale.set(hf, hf, hf); }
  }));
  // the lockers: the plate grown out of DATA's near edge, its rows shown as it passes under them; the like's four rows'
  // cells dropping in (lk 1.5 → 2) and draining (lk 2 → 3)
  U.lkG.visible = lock > .002 && memK > .99;
  if (U.lkG.visible) {
    U.lkBlk.scale.z = Math.max(.001, lkPush); U.lkBlk.position.z = lkPush / 2;
    // (chapter 5) junk 0 → 1 the other lockers' data in place; gcok over 0 the like's locker ringed green; sweep 0 → 1 → 2
    // each unreached locker (0x406–0x407, then 0x10–0x11) ringed red, its cells sinking whole into their sockets one after
    // another, the ring going once they are blank; lkg 0 → 1 the stranger's data drops into 0x10–0x11
    const junk = __mC(v('junk')), sweep = Math.max(0, Math.min(2, v('sweep'))), lkg = __mC(v('lkg'));
    const swA = __mC(sweep), swB = __mC(sweep - 1), ringK = (u) => __mW(u, 0, .2) * (1 - __mW(u, .82, 1));
    reink(U.lktop, { n: Math.round(lkPush), name: qa(__mW(lock, .6, 1)), hi: qa(v('lkhi')), adr: qa(v('lkadr')), ok: qa(v('gcok')), sa: qa(ringK(swA)), sb: qa(ringK(swB)) });
    U.jkCells.forEach((row, r) => row.forEach((m, j) => {
      const sw = r < 2 ? swB : swA, mine = r < 2 && lkg > 0 && sw >= 1;
      if (mine) {
        // the stranger's rows: their data drops in, cell by cell (the pattern chapter 3 showed in your locker)
        const a = r * .25 + j * .06, hf = __mW(lkg, a, a + .3); m.visible = hf > .002; if (!m.visible) return;
        m.material = mat(__mLKS[r][j] === '1' ? K.ON : K.OFF);
        const e = __mE(hf), sk = Math.max(.001, .15 + .85 * e); m.position.y = 10 + (1 - e) * 22; m.scale.set(sk, sk, sk); return;
      }
      const a = (r % 2) * .25 + j * .03, hf = junk * (1 - __mE(__mW(sw, .25 + a, .5 + a)));
      m.visible = hf > .002; if (!m.visible) return;
      m.material = mat(__mJK[r][1][j] === '1' ? K.ON : K.OFF); m.position.y = 10 - (1 - hf) * 4; m.scale.set(hf, hf, hf);
    }));
    // (scene 14) lkbad 0 → 1: the overwritten row's cells turn red and blink slowly (the alert is the row itself)
    const lkbad = __mC(v('lkbad')), tt = Number(x?.t ?? 0), blink = Math.round((.5 - .5 * Math.cos(tt * Math.PI * 2 / 1.4)) * 8) / 8;
    U.lkCells.forEach((row, r) => row.forEach((m, j) => {
      if (lk > 3) {
        // someone else's data drops in, cell by cell; then the first row turns over to the like's 42, cell by cell
        const a = 3.45 + r * .07 + j * .015, hf = __mW(lk, a, a + .18);
        // (comment 383) lkkeep over 0.5: free() erased nothing, so the like's cells are still there; the new data turns each
        // cell over in its socket, overwriting it, instead of dropping into an empty row
        const keep = v('lkkeep') > .5;
        if (keep && hf < .999) { const th = __mE(hf) * Math.PI, nb = v('lkz') > .5 ? '00000000' : __mLKS[r], bb = th > Math.PI / 2 ? nb : __mLKB[r];
          m.visible = true; m.material = mat(bb[j] === '1' ? K.ON : K.OFF); m.position.y = 10; m.scale.set(1, 1, Math.max(.04, Math.abs(Math.cos(th)))); return; }
        m.visible = keep || hf > .002; if (!m.visible) return;
        // (2026-11-16) lkz over 0.5: the other data given the locker is zeros (an is_admin flag set to 0), not the stranger's pattern
        let bits = v('lkz') > .5 ? '00000000' : __mLKS[r], sz = 1;
        if (r === 0 && lk > 4.5) { const th = __mE(__mW(lk, 4.5 + j * .05, 4.65 + j * .05)) * Math.PI; if (th > Math.PI / 2) bits = __mLKB[0]; sz = Math.max(.04, Math.abs(Math.cos(th))); }
        const one = bits[j] === '1', hot = r === 0 && lk >= 4.99 && lkbad > .01 && one;
        m.material = mat(hot ? __mMix(K.ON, __mMix(K.RED, '#8f1f28', blink), Math.round(lkbad * 12) / 12) : one ? K.ON : K.OFF);
        const e = keep ? 1 : __mE(hf), sk = Math.max(.001, .15 + .85 * e); m.position.y = 10 + (1 - e) * 22; m.scale.set(sk, sk, sk * sz);
        return;
      }
      const a = 1.5 + r * .07 + j * .015, hf = lk <= 2 ? __mW(lk, a, a + .18) : v('lkkeep') > .5 ? 1 : 1 - __mE(__mW(lk - 2, .1 + r * .08 + j * .02, .4 + r * .08 + j * .02));
      m.visible = hf > .002; if (!m.visible) return;
      m.material = mat(__mLKB[r][j] === '1' ? K.ON : K.OFF);
      if (lk <= 2) { const e = __mE(hf), sk = Math.max(.001, .15 + .85 * e); m.position.y = 10 + (1 - e) * 22; m.scale.set(sk, sk, sk); }
      else { m.position.y = 10; m.scale.set(hf, hf, hf); }
    }));
  }
  U.data.position.z = U.dataZ; U.foot.position.z = U.dataZ + push + lkPush;
  { const z1r = __mMEM.z1 - 8 + push + lkPush; U.rail.position.set(__mRX, 1, (__mZP + z1r) / 2); U.rail.scale.x = (z1r - __mZP) + 4; }
  U.flipRings.forEach(r => { r.visible = flip && memK > .99; });
  U.ir.forEach((m, j) => {
    const fk = irFill ? __mE(irFill[j]) : 1, pv = irPrev && irPrev.length === 8;
    // a cell being rewritten keeps its old value until the new one lands on it (a small rise as it turns), never empty
    // (comment 314) clearing, each cell shrinks whole into its place, left to right: never flattened into the pane, where
    // it fought the pane's face and broke into stripes
    const dj = irDrain < 1 ? 1 - __mE(__mW(1 - irDrain, j * .06, j * .06 + .58)) : 1;
    m.visible = irBits.length === 8 && cpuK > .99 && (pv || fk > .002) && dj > .02;
    if (m.visible) { const red = irRed === j, b = pv && fk < .5 ? irPrev[j] : irBits[j]; m.material = mat(red ? K.RED : b === '1' ? K.ON : K.OFF); m.scale.set(dj, (red ? 1.8 : 1) * (pv ? 1 + .6 * Math.sin(Math.PI * fk) : Math.max(.001, fk)) * dj, dj); }
  });
  U.lit.a.forEach(r => { r.visible = litA && openAll && litFade > .002; }); U.lit.d.forEach(r => { r.visible = litD && openAll && litFade > .002; });
  // the trails: every pool dark, then each ride lights its wire up to where it has got
  // each pool its own copy of the glow, so a lit path can fade (comment 261) without touching any other glow
  const fadePool = (pool, f) => { if (!pool.mt) { pool.mt = pool[0].material.clone(); pool.mt.transparent = true; pool.mt.depthWrite = false; pool.forEach(m => { m.material = pool.mt; }); } pool.mt.opacity = __mC(f); };
  for (const pool of [U.trA, U.trD, ...U.trX]) { __mLight(pool, [], null); fadePool(pool, 1); }
  fadePool(U.lit.a, litFade); fadePool(U.lit.d, litFade);
  for (const d of [...U.dA, ...U.dB, ...U.dR]) d.on.visible = d.off.visible = false;
  if (openAll) {
    for (const [pool, R, at, fd] of lights) { __mLight(pool, R, at); fadePool(pool, fd ?? 1); }
    for (const [pool, bits, T, R, tr, k, gap, fd] of trains) { const at = __mTrain(pool, bits, T, k, gap); __mLight(tr, R, at); fadePool(tr, fd ?? 1); lights.push([tr, R, at, fd ?? 1]); for (const d of pool) d.on.visible = d.off.visible = false; }
  }
  const regField = [__mIRX(2.5), 30, __mCU.z0 + 184], adrField = [__mIRX(5.5), 30, __mCU.z0 + 184];
  // the lamps: points every 28 units along every lit path (and the register traces while lit), spread over the pool
  // (v3 scene 14) a ride's light comes up over its first 60 units of travel: at full strength from its first frame, the
  // lamps lit the parts round where it starts in one frame
  { const pts = [], walk = (R, at, fd) => { if (!at || !(fd > .002)) return; const segs = []; let run = 0; for (let j = 0; j <= Math.min(at.i, R.length - 2); j++) { const A = R[j], B = j < at.i ? R[j + 1] : __mLerp(R[j], R[j + 1], at.f), l = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]); segs.push([A, B, l]); run += l; } const up = fd * Math.min(1, run / 60); for (const [A, B, l] of segs) for (let d = 0; d <= l; d += 28) { const p = __mLerp(A, B, l ? d / l : 0); p.fd = up; pts.push(p); } };
    if (openAll) for (const [, R, at, fd] of lights) walk(R, at, fd ?? 1);
    if (openAll && wR > 0) for (const P of U.selP) walk(P.map(([x, y, z]) => [x + U.cpu.position.x, y + U.cpu.position.y, z + U.cpu.position.z]), { i: P.length - 2, f: 1 }, wR);
    const n = U.lamps.length, I = TUNE.lampIm ?? 1300;
    U.lamps.forEach((l, i) => { if (!pts.length || i >= pts.length) { l.intensity = 0; return; } const p = pts[Math.min(pts.length - 1, Math.floor((i + .5) * pts.length / Math.min(n, pts.length)))]; l.position.set(p[0], p[1] + 10, p[2]); l.intensity = I * (p.fd ?? 1); }); }
  // the register field's traces to R1 light while R1 is chosen (no diagonal line any more)
  U.wR.visible = false; void regField;
  // the register field's traces stay gold; a glowing twin of each, a hair above it, fades in and out over it (wR 0 → 1)
  { if (!U.selG) { const mt = glow(K.LED).clone(); mt.transparent = true; mt.depthWrite = false; U.selGM = mt;
      U.selG = U.selT.map(m => { m.material = pinMat(); const tw = new THREE.Mesh(m.geometry, mt); tw.position.copy(m.position); tw.quaternion.copy(m.quaternion); tw.scale.copy(m.scale).multiply(new THREE.Vector3(1, 1.25, 1.12)); tw.userData.flat = true; tw.castShadow = false; tw.renderOrder = 4; m.parent.add(tw); return tw; }); }
    const on = openAll ? __mC(wR) : 0; U.selGM.opacity = on; for (const tw of U.selG) tw.visible = on > .002; }
  // (the address field's diagonal to the bus is gone: it crossed the program counter, and the address itself rides there)
  U.wA.visible = false; void wA; void adrField;
  U.dots.forEach((d, j) => {
    d.on.visible = d.off.visible = false; if (!dots || !openAll) return;
    const k = __mW(dots.k, j * .04, j * .04 + .7); if (k <= 0 || k >= 1) return;
    const pt = __mPoly(__mDOTT(j, dots.from))(__mE(k));
    void pt; void d;   // (comment 236: the row's cells no longer fly as dots; the path lights instead)
  });
  // (comments 236, 237) nothing that carries data flies: no cards, no dots; data travels as signals lit along the paths,
  // and the value shows where it lands (a card flipping, a row ringed)
  U.tok.visible = false; U.sig.visible = false; void tok; void sig;
  // (creator 2026-11-25, carry over 0.5) what travels is named as it rides: the address, the row's eight cells, the value,
  // each a small cream tag floating just above the lit signal, growing as it leaves and gone as it lands
  { const on = v('carry') > .5 && openAll, sc = (k) => __mE(__mC(k / .12)) * (1 - __mW(k, .9, 1));
    U.tok.visible = false; U.tokB.visible = false;
    if (on && ctok && ctok.at && sc(ctok.k) > .02) { U.tok.visible = true; U.tok.position.set(ctok.at[0], ctok.at[1] + 8, ctok.at[2]); U.tok.scale.setScalar(1.25 * sc(ctok.k)); reink(U.tokTop, ctok.v); }
    if (on && btok && btok.at && sc(btok.k) > .02) { U.tokB.visible = true; U.tokB.position.set(btok.at[0], btok.at[1] + 8, btok.at[2]); U.tokB.scale.setScalar(1.25 * sc(btok.k)); reink(U.tokBTop, btok.v); } }
  // ── the list: its cells (rows after 0x82 slide two places down as two rows are inserted), its band, its addresses ──
  // (comment 309) lifted off as a wave: each row of the list rises and shrinks away, the last row first and row 0x04 last,
  // while the plate's end slides up smoothly behind them (mf above shrinks with lift); never all at once
  const waving = lift > .001 && lift < .999 && (many > .002 || tail > .001);
  if (waving) {
    const mfU = many * __mNX > 8 ? many * __mNX + 4 : many * __mNX, mfUE = Math.max(mfU, tail > .001 ? 12 + __mTailK(tail) * (__mNX - 8) : 0), fU = mfUE > mfU ? Math.min(8, Math.floor(mfU)) : 8;
    const t = U.tmp, nAll = Math.max(2, Math.min(__mNXC, Math.floor(mfUE)));
    for (let k = 0; k < nAll; k++) {
      const d = .5 * (1 - k / (nAll - 1)), lk = __mE(__mW(lift, d, d + .4)), sc = (k >= 8 && k < 12) || k < 8 && k >= fU ? 0 : Math.max(.001, 1 - lk);
      for (let j = 0; j < 8; j++) { t.position.set(__mMX(j), 10 + 22 * lk, __mMZ(4 + k)); t.scale.setScalar(sc); t.updateMatrix(); U.xcells.setMatrixAt(k * 8 + j, t.matrix); }
    }
    U.xcells.instanceMatrix.needsUpdate = true; U.waved = true; t.scale.setScalar(1);
  } else if (U.waved) {
    // back at rest after a wave: every row in its place again
    const t = U.tmp; t.scale.setScalar(1);
    for (let k = 0; k < __mNXC; k++) for (let j = 0; j < 8; j++) { t.position.set(__mMX(j), 10, __mMZ(4 + k)); t.scale.setScalar(k >= 8 && k < 12 ? 0 : 1); t.updateMatrix(); U.xcells.setMatrixAt(k * 8 + j, t.matrix); }
    t.scale.setScalar(1); U.xcells.instanceMatrix.needsUpdate = true; U.waved = false; U.insK = -1; U.freeK = -1;
  }
  if (!waving && Math.abs(U.insK - insK) > 1e-4) {
    U.insK = insK; const t = U.tmp;
    for (let k = __mINS - 8; k < __mNXC; k++) { const dz = 4 + k >= __mINS ? 2 * insK * __mRP : 0; for (let j = 0; j < 8; j++) { t.position.set(__mMX(j), 10, __mMZ(4 + k) + dz); t.updateMatrix(); U.xcells.setMatrixAt(k * 8 + j, t.matrix); } }
    U.xcells.instanceMatrix.needsUpdate = true;
  }
  // (comment 368) while the list runs on past DATA alone, the free rows it has not reached stay empty
  if (!waving && U.freeK !== freeK) { U.freeK = freeK; const t = U.tmp; for (let k = 0; k < 8; k++) for (let j = 0; j < 8; j++) { t.position.set(__mMX(j), 10, __mMZ(4 + k)); t.scale.setScalar(k < freeK ? 1 : 0); t.updateMatrix(); U.xcells.setMatrixAt(k * 8 + j, t.matrix); } t.scale.setScalar(1); U.xcells.instanceMatrix.needsUpdate = true; }
  U.xcells.count = nxE * 8; U.xcells.visible = nxE > 0; if (U.xshell) { U.xshell.count = U.xcells.count; U.xshell.visible = U.xcells.visible; }
  // (comment 658) the run-on list grows cell by cell: the rows at its front come up one after another along each row, every cell
  // growing into its socket from nothing as the list reaches it; rows behind them are whole
  { const gr = tail > .001 && tail < .999 && !waving && lift < .001 && many < .02, t = U.tmp, dzOf = (k) => 4 + k >= __mINS ? 2 * insK * __mRP : 0;
    if (gr) {
      const k0 = Math.max(12, Math.floor(mfE) - 4), k1 = Math.min(__mNXC - 1, Math.floor(mfE));
      for (let k = k0; k <= k1; k++) { const pr = __mC((mfE - k) / 3.2);
        for (let j = 0; j < 8; j++) { const p = __mC(pr * 2 - j * .13), e = __mE(p); t.position.set(__mMX(j), 10 + 22 * (1 - e), __mMZ(4 + k) + dzOf(k)); t.scale.setScalar(Math.max(.001, e)); t.updateMatrix(); U.xcells.setMatrixAt(k * 8 + j, t.matrix); } }
      t.scale.setScalar(1); U.xcells.instanceMatrix.needsUpdate = true;
      U.tailDirty = U.tailDirty ? [Math.min(U.tailDirty[0], k0), Math.max(U.tailDirty[1], k1)] : [k0, k1];
    } else if (U.tailDirty) {
      for (let k = U.tailDirty[0]; k <= U.tailDirty[1]; k++) for (let j = 0; j < 8; j++) { t.position.set(__mMX(j), 10, __mMZ(4 + k) + dzOf(k)); t.scale.setScalar(1); t.updateMatrix(); U.xcells.setMatrixAt(k * 8 + j, t.matrix); }
      U.xcells.instanceMatrix.needsUpdate = true; U.tailDirty = null;
    }
    // the run-on rows are the program too: the same name along their first four rows once the list reaches them
    { const na = __mW(mfE, 16, 18) * (lift > .999 ? 0 : liftE); U.xname.visible = na > .01; if (U.xname.visible) U.xname.material.opacity = na; }
  }
  // (comment 279) lifted out together, as row 0x01's cells are (scene 6 opening: the memory cleared to be written by hand)
  U.xcells.position.y = 0;
  // the PROGRAM block's front runs down over the free rows (their block shrinks before it), then pushes DATA along
  const Lb = Math.min(mf, 8) * __mRP, L2 = Math.max(0, mfE - 12 + extra) * __mRP, front = __mZF + Math.min(Lb, __mZD - __mZF), fl = __mZD - front;
  U.xband.visible = mf > .01; if (U.xband.visible) { U.xband.scale.z = Lb; U.xband.position.set(U.mem.position.x, 0, __mZF + Lb / 2); }
  U.xband2.visible = L2 > .01; if (U.xband2.visible) { U.xband2.scale.z = L2; U.xband2.position.set(U.mem.position.x, 0, __mZD + __mBD + L2 / 2); }
  U.free.visible = fl > .5; if (U.free.visible) { U.free.scale.z = fl / (__mZD - __mZF); U.free.position.z = (front + __mZD) / 2 - U.mem.position.z; }
  const rows = 4 + nxE + (extra > 1 ? 2 : 0), rip = __mW(ins, .5, .95), h0 = __mINS + 2, hotTo = wrong < .02 && rip > 0 ? h0 + Math.ceil(rip * 14) : 0;
  { const nkq = [0, 1].map(r => Math.round(__mE(__mW(ins, .2 + r * .06, .44 + r * .06)) * 20) / 20), ikq = Math.round(insK * 40) / 40, rpq = Math.round(rip * 80) / 80;
    // (comments 669, 671) the jump's row and its target light their address (a white tape) with their rings, easing off as the rows slide
    const haq = Math.round(__mW(jump, 0, .1) * (1 - __mW(insK, 0, .25)) * __mC(lw) * 20) / 20, hbq = Math.round(__mW(jump, .8, 1) * (1 - __mW(insK, .05, .3)) * __mC(lw) * 20) / 20;
    U.xnums.forEach((m, i) => { const base = __mSTR[i], n = Math.max(0, Math.min(__mNUM, rows - base)); m.visible = n > 0; if (n > 0) reink(m, { n, ik: ikq, rp: rpq, nk: nkq, ha: haq, hb: hbq }); }); }
  void h0; void hotTo;
  // the list's words (scene 8): the strips above the insertion point stay, the tail from 0x80 on moves with its rows
  const listed = 4 + nxE;
  // (comment 313) the rows past the free ones show their words once the free rows' words have typed in
  const lwX = __mW(lw, .9, 1), wop = (m, on) => { m.visible = on && lwX > .01; if (m.visible) { if (!m.material.transparent) m.material.transparent = true; m.material.opacity = lwX; } };
  U.xwords.forEach((m, i) => { const n = Math.max(0, Math.min(__mNUM, listed - __mSTR[i])); wop(m, lw > .01 && n > 0); if (m.visible) reink(m, { n }); });
  { const n = Math.max(0, Math.min(24, listed - __mINS)); wop(U.xtail, lw > .01 && n > 0); if (U.xtail.visible) { reink(U.xtail, { n }); U.xtail.position.z = U.xtailZ + 2 * insK * __mRP; } }
  // ── scene 8: the jump in the gutter ──
  const jOn = listed > __mJB + 2;
  // the gap opens first, then the two new rows slide in sideways from the right, into it (horizontal, as things come apart)
  const newK = [0, 1].map(r => __mE(__mW(ins, .2 + r * .06, .44 + r * .06)));
  U.newRows.forEach((row, r) => {
    const e = newK[r];
    row.forEach((m, j) => { m.visible = jOn && e > .001; if (m.visible) m.position.set(__mMX(j) + (1 - e) * 380, 10, __mMZ(__mINS + r)); });
    const wm = U.newW[r]; wop(wm, jOn && e > .001 && lw > .01); if (wm.visible) wm.position.x = -264 + 75 + (1 - e) * 380;
  });
  const rings = [];
  if (jOn) {
    // (comment 670) "no if statements or loops": the list's JUMP rows pulse one after another (jrows 0 → 4: row i rings as jrows
    // reaches i, holds, and eases off a step later)
    [0x78, 0x81, 0x85].forEach((row, i) => { const a = __mW(jrows, i, i + .45) * (1 - __mW(jrows, i + 1.1, i + 2)); if (a > .01) rings.push([row, K.RING, Math.round(a * 20) / 20]); });
    // (comments 670, 671) the row of the "if zero" jump rings on its words and eases off as the rows slide (no pop)
    { const a = __mW(jump, 0, .1) * (1 - __mW(ins, 0, .12)) * (wrong < .02 ? 1 : 0); if (a > .01) rings.push([__mJA, K.RING, Math.round(a * 20) / 20]); }
    // the step the jump means: ringed as the dot lands (on "eight-four"), its ring going with it as the rows move
    // (comment 468) the step the jump means keeps its light outline after the jump turns wrong (no green ring)
    { const a = __mW(jump, .8, 1); if (a > .01) rings.push([__mJB + 2 * insK, K.RING, Math.round(a * 20) / 20]); }
  }
  // (comment 275) the jump's marks (arrows, outlines) are the listing's: they fade out with its words, as whole shapes
  const markA = lw;
  // (comment 468) the row the jump wrongly lands on is the alert itself: its own cells turn red and blink slowly (no red ring)
  { const rk = jOn ? Math.round(__mW(wrong, .6, .7) * markA * 12) / 12 : 0, tt = Number(x?.t ?? 0), bl = rk > 0 ? Math.round((.5 - .5 * Math.cos(tt * Math.PI * 2 / 1.4)) * 8) / 8 : 0, q = rk + '|' + bl;
    if (U.jbadQ !== q) { U.jbadQ = q; const kb = __mJB - 6, bits = __mBitsOf(__mRowWord(4 + kb)), red = __mMix(K.RED, '#8f1f28', bl);
      for (let j = 0; j < 8; j++) { const base = bits[j] === '1' ? K.ON : ((TUNE.remap && TUNE.remap[K.OFF.toLowerCase()]) || K.OFF); U.xcells.setColorAt(kb * 8 + j, new THREE.Color(rk > 0 ? __mMix(base, red, rk) : base)); }
      if (U.xcells.instanceColor) U.xcells.instanceColor.needsUpdate = true; } }
  U.jrings.forEach((r, i) => { const q = rings[i]; if (q) q[2] = (q[2] ?? 1) * markA; r.visible = !!q && (q[2] ?? 1) > .01; if (r.visible) { r.position.z = __mMZ(q[0]); reink(r, q[1]); const mt = r.material; if (!mt.transparent) { mt.transparent = true; mt.needsUpdate = true; } mt.opacity = q[2] ?? 1; } });
  // the two rows inserted: one outline round the pair once both are in, so they read as new, until the jump lands on one
  // (comments 272, 273) one closed outline round both rows and their addresses, under the arrow; it eases in and, as the
  // jump turns wrong, eases out over about six frames
  // (comment 295) the standard thin light outline (zoneRing), as the 0x7C and 0x84 rings: gold is only for metal
  { const pa = __mW(newK[1], .9, 1) * (1 - __mW(wrong, 0, .14)) * markA; U.jpair.visible = jOn && pa > .01;
    if (U.jpair.visible) { reink(U.jpair, K.RING); const mt = U.jpair.material; if (!mt.transparent) { mt.transparent = true; mt.needsUpdate = true; } mt.opacity = pa; U.jpair.position.y = 11.6; U.jpair.renderOrder = 3; } }
  // (2026-11-15 review) the jump that works runs light, as its rings are: coral sat too near the red of the jump that fails
  let dotAt = null, dotCol = K.LT;
  if (!jOn) { __mArcSet(U.jarc, 0, K.LT); }
  // (comment 272) the jump that lands wrong is this arrow: it stays whole and turns red over a few frames, a red dot then runs
  // along it and lands on 0x84, which takes its red outline
  else if (wrong > .001) { __mArcSet(U.jarc, 1, __mMix(K.LT, K.RED, Math.round(__mE(__mW(wrong, 0, .12)) * 12) / 12)); if (wrong > .1 && wrong < .6) { const at = __mFind(U.jarc.T, U.jarc.S, __mW(wrong, .1, .6) * U.jarc.S.L); dotAt = at && at.p; dotCol = K.RED; } }
  else if (jump >= .8) __mArcSet(U.jarc, 1, K.LT);
  else { const k = __mW(jump, .2, .8), at = __mArcSet(U.jarc, k, K.LT); if (k > 0 && k < 1) dotAt = at && at.p; }
  U.jdot.visible = !!dotAt; if (dotAt) { U.jdot.position.set(dotAt[0], dotAt[1] + 2, dotAt[2]); U.jdot.material = glow(dotCol); }
  U.knots.forEach((A, j) => { __mArcSet(A, jOn ? __mW(knots, j * .15, j * .15 + .45) : 0, K.RED); __mArcFade(A, markA); });
  __mArcFade(U.jarc, markA); if (markA < .999) U.jdot.visible = false;
  void head;
  // (creator 974) wireframe the parts not in play: gmem the memory, gcu the control unit (counter, register, decoder),
  // grg the registers, gbus the buses on the paper, gbase the CPU's board under them (each 0 → 1)
  // (creator 2026-11-25) mdim / cdim: the chip not in play fades toward the paper
  __mDim(U.mem, v('mdim'), 'mem'); __mDim(U.cpu, v('cdim'), 'cpu');
  wireframe(U.mem, __mC(v('gmem')), .6); wireframe(U.cuG, __mC(v('gcu')), .6); wireframe(U.rgG, __mC(v('grg')), .6);
  wireframe(U.buses, __mC(v('gbus')), .6);
  { const k = __mC(v('gbase')); for (const o of U.cpu.children) if (o !== U.cuG && o !== U.rgG) wireframe(o, k, .6); }
}
