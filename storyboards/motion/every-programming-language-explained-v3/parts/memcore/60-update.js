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
    const e = chipK(k); m.position.y = m.userData.y + lookM * 4 + e * 60; m.rotation.x = 0; m.visible = e < .999; shade(m, e < .05);
    m.traverse(o => { if (o.isMesh) for (const x of Array.isArray(o.material) ? o.material : [o.material]) x.opacity = 1 - __mW(e, .35, 1); });
  });
  const memK = __mW(mopen, .3, .95);
  U.mcells.forEach((row, i) => { if (!row) return; const k = __mE(__mW(chipK(i < 4 ? 0 : 2), .25, .9)); for (const c of row) { c.scale.y = Math.max(.001, k); c.visible = k > .02; } });
  [[U.mtop, chipK(0)], [U.dtop, chipK(2)]].forEach(([pr, k]) => { if (!pr.material.transparent) { pr.material.transparent = true; pr.material.needsUpdate = true; } pr.material.opacity = __mW(k, .2, .8); });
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
  let tok = null, sig = null, dots = null, litA = false, litD = false, wR = 0, wA = 0;
  const lights = [], trains = [];
  const ride = (T, R, k, pool) => { const S = __mSeg(T), at = __mFind(T, S, __mC(k) * S.L); lights.push([pool, R, at]); return at.p; };
  const quiet = () => { act = -1; mark = false; fields = []; op = -1; hot = null; regHot = -1; src = -1; irBits = ''; tok = null; sig = null; dots = null; lights.length = 0; trains.length = 0; litA = litD = false; wR = 0; pcHot = false; };
  if (run) {
    // the counter steps on in the second half of a lap's last step: the result stays ringed first
    pc = __mHEX(L + (s >= 5.5 ? 1 : 0)); act = L;
    if (s < 1) {
      // the counter's address rides the address bus and the rail to its row; the row rings as it lands
      pcHot = true; act = s > .92 ? L : -1;
      // the request leaves the counter's card from its edge, never over its digits
      if (s > .02) sig = ride(__mPCT(L).slice(1), __mPCR(L).slice(1), __mE(s), U.trA);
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
      if (s >= 3 && s < 4) { wA = 1; wR = 1; mark = s > 3.92; sig = ride(__mADT(13), __mPCR(13), __mE(s - 3), U.trA); }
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
      if (s >= 3 && s < 4) { wA = 1; wR = 1; mark = s > 3.92; regHot = 1; sig = ride(__mADT(13), __mPCR(13), __mE(s - 3), U.trA); }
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
    if (bad >= .64 && bad < .9) sig = ride(__mADT(12), __mPCR(12), __mE(__mW(bad, .64, .9)), U.trA);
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
  // the calendar flips (creator, 2026-11-14): each value card turns over its own stretch of the lap, on the step channel,
  // so any frame draws the same; the decoder holds the last instruction until the next one is decoded
  let pcPrev = null, pcK = 0, fieldsPrev = [], fieldsK = [], r1Prev = null, r1K = 0;
  if (run && !settled) {
    if (s >= 5.5) { pcPrev = __mHEX(L); pcK = __mW(s, 5.5, 5.98); }
    const prevOps = L > 0 ? __mOPS[L - 1] : ['', '', ''];
    if (L > 0 && s < 2 && !fields.length) fields = prevOps.slice();
    if (s >= 2) { const kk = s - 2; fieldsK = [.05, .38, .66].map(th => __mW(kk, th, th + .3)); fieldsPrev = prevOps.slice(); fields = __mOPS[L].map((v, i) => fieldsK[i] > 0 ? v : prevOps[i]); }
    if (L === 0 && s >= 4.94) { r1Prev = '0'; r1K = __mW(s, 4.94, 5.4); }
    if (L === 1 && s >= 4.96) { r1Prev = '41'; r1K = __mW(s, 4.96, 5.42); }
  }
  reink(U.mtop, { act: act >= 0 && act < 12 ? act : -1, actCol, done, names, prog: 4 + Math.min(8, nx), mc: mc > .5 && !settled && many < .02 });
  reink(U.dtop, { mark, val, pulse, rings: dRings, base: 12 + Math.max(0, nx - 8 + Math.round(extra)) });
  reink(U.cutop, { hot: pcHot ? 'pc' : hot, src, red: fRed });
  reink(U.rtop, { hot: regHot });
  // the values on their pockets' tapes: a live value white with black ink, an idle register dark; a change slides the tape
  reink(U.pk.pc, { v: pc || '', prev: pcPrev, k: pcK, paper: true, size: (pc || '').length > 4 ? 20 : 27 });
  for (let k = 0; k < 3; k++) reink(U.pk['f' + k], { v: (fields || [])[k] || '', prev: (fieldsPrev || [])[k] ?? '', k: (fieldsK || [])[k] || 0, paper: true, size: 20, col: fRed === k ? K.RED : null });
  reink(U.pk.op, { op });
  for (let i = 0; i < 4; i++) reink(U.pk['r' + i], i === 1 ? { v: r1 || '0', prev: r1Prev, k: r1K, paper: true, size: 22 } : { v: '0', size: 22, face: K.OFFP, col: '#9ba0a8' });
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
  { const z1r = __mMEM.z1 - 8 + push; U.rail.position.set(__mRX, 1, (__mZP + z1r) / 2); U.rail.scale.x = (z1r - __mZP) + 4; }
  U.flipRings.forEach(r => { r.visible = flip && memK > .99; });
  U.ir.forEach((m, j) => { m.visible = irBits.length === 8 && cpuK > .99; if (m.visible) { const red = irRed === j; m.material = mat(red ? K.RED : irBits[j] === '1' ? K.ON : K.OFF); m.scale.y = red ? 1.8 : 1; } });
  U.lit.a.forEach(r => { r.visible = litA && openAll; }); U.lit.d.forEach(r => { r.visible = litD && openAll; });
  // the trails: every pool dark, then each ride lights its wire up to where it has got
  for (const pool of [U.trA, U.trD, ...U.trX]) __mLight(pool, [], null);
  for (const d of [...U.dA, ...U.dB, ...U.dR]) d.on.visible = d.off.visible = false;
  if (openAll) {
    for (const [pool, R, at] of lights) __mLight(pool, R, at);
    for (const [pool, bits, T, R, tr, k, gap] of trains) { const at = __mTrain(pool, bits, T, k, gap); __mLight(tr, R, at); lights.push([tr, R, at]); for (const d of pool) d.on.visible = d.off.visible = false; }
  }
  const regField = [__mIRX(2.5), 30, __mCU.z0 + 184], adrField = [__mIRX(5.5), 30, __mCU.z0 + 184];
  // the lamps: points every 28 units along every lit path (and the register traces while lit), spread over the pool
  { const pts = [], walk = (R, at) => { if (!at) return; for (let j = 0; j <= Math.min(at.i, R.length - 2); j++) { const A = R[j], B = j < at.i ? R[j + 1] : __mLerp(R[j], R[j + 1], at.f), l = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]); for (let d = 0; d <= l; d += 28) pts.push(__mLerp(A, B, l ? d / l : 0)); } };
    if (openAll) for (const [, R, at] of lights) walk(R, at);
    if (openAll && wR > 0) for (const P of U.selP) walk(P.map(([x, y, z]) => [x + U.cpu.position.x, y + U.cpu.position.y, z + U.cpu.position.z]), { i: P.length - 2, f: 1 });
    const n = U.lamps.length, I = TUNE.lampIm ?? 1300;
    U.lamps.forEach((l, i) => { if (!pts.length || i >= pts.length) { l.intensity = 0; return; } const p = pts[Math.min(pts.length - 1, Math.floor((i + .5) * pts.length / Math.min(n, pts.length)))]; l.position.set(p[0], p[1] + 10, p[2]); l.intensity = I; }); }
  // the register field's traces to R1 light while R1 is chosen (no diagonal line any more)
  U.wR.visible = false; void regField; { const on = wR > 0 && openAll, mt = on ? glow(K.LED) : pinMat(); for (const m of U.selT) if (m.material !== mt) m.material = mt; }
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
    if (jump > .02 && ins < .02) rings.push([__mJA, K.RING]);
    if (jump > .9 && ins < .02) rings.push([__mJB, K.RING]);
    if (wrong > .62) rings.push([__mJB, K.RED], [__mJB + 2, K.GRN]);
  }
  U.jrings.forEach((r, i) => { const q = rings[i]; r.visible = !!q; if (q) { r.position.z = __mMZ(q[0]); reink(r, q[1]); } });
  // the two rows inserted: one outline round the pair once both are in, so they read as new, until the jump lands on one
  U.jpair.visible = jOn && newK[1] > .98 && wrong < .02; if (U.jpair.visible) reink(U.jpair, K.RING);
  let dotAt = null, dotCol = K.LED;
  if (!jOn) { __mArcSet(U.jarc, 0, K.LT); }
  else if (wrong > .001) { const at = __mArcSet(U.jarc, __mW(wrong, 0, .6), K.RED); if (wrong < .6) { dotAt = at && at.p; dotCol = K.RED; } }
  else if (jump >= .8) __mArcSet(U.jarc, 1, ins > .02 ? K.LT : K.LED);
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
