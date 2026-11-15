function update(g, p, ch) {
  const U = g.userData, K = __mK;
  const v = (n, d) => Number.isFinite(ch[n]) ? ch[n] : (d ?? 0);
  const memhi = v('memhi'), cpuhi = v('cpuhi'), mopen = __mC(v('mopen', 1)), copen = __mC(v('copen', 1));
  const step = Math.max(0, Math.min(18, v('step'))), mc = Math.max(0, Math.min(2, v('mc'))), many = Math.max(0, Math.min(1.6, v('many')));
  const w01 = Math.max(0, Math.min(8, v('w01', 8))), bad = __mC(v('bad')), badrun = __mC(v('badrun')), nick = Math.max(0, Math.min(4, v('nick'))), hirow = v('hirow', -1);
  const lw = __mC(v('lw')), jump = __mC(v('jump')), ins = __mC(v('insert')), wrong = __mC(v('wrong')), knots = __mC(v('knots'));
  const ophi = __mC(v('ophi')), xfer = __mC(v('xfer')), clr = __mC(v('clr'));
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
    const e = chipK(k); m.position.x = -6 - e * 760; m.position.y = m.userData.y + lookM * 4 + hop(e) * 6; m.rotation.x = 0; m.visible = e < .999; shade(m, e < .05);
    m.traverse(o => { if (o.isMesh) for (const x of Array.isArray(o.material) ? o.material : [o.material]) x.opacity = 1; });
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
  // (comments 260, 261) nothing lit or ringed comes or goes in one frame: each ring has an alpha on the step channel (ra),
  // the register's cells fill left to right as the signal reaches it (irFill), and every ride lands before its step ends,
  // its lit path then fading out (the 4th field of a light) over the step's last stretch
  let ra = null, irFill = null, irPrev = null;
  const lights = [], trains = [];
  const ride = (T, R, k, pool, fade) => { const S = __mSeg(T), at = __mFind(T, S, __mC(k) * S.L); lights.push([pool, R, at, fade ?? 1]); return at.p; };
  const quiet = () => { act = -1; mark = false; fields = []; op = -1; hot = null; regHot = -1; src = -1; irBits = ''; tok = null; sig = null; dots = null; lights.length = 0; trains.length = 0; litA = litD = false; wR = 0; pcHot = false; ra = null; irFill = null; };
  if (run) {
    const W = (a, b) => __mW(s, a, b), up = (a, b) => W(a, b), dn = (a, b) => 1 - W(a, b);
    ra = { pc: 0, ir: 0, dec: 0, src: 0, reg: 0, act: 1, mark: 0 };
    // the counter steps on in the second half of a lap's last step: the result stays ringed first
    pc = __mHEX(L + (s >= 5.5 ? 1 : 0)); act = L;
    // the row being worked on: ringed as its address lands, the ring easing off as the counter steps on (the last stays)
    ra.act = s < 1 ? up(.78, .98) : L < 2 ? dn(5.5, 5.9) : dn(5.6, 6);   // (comment 267) the last eases off too as its lap ends
    if (s < 1) {
      // the counter's address rides the address bus and the rail to its row; the row rings as it lands
      pcHot = true; act = s > .78 ? L : -1; ra.pc = (L === 0 ? up(0, .2) : 1) * dn(.8, 1);
      // the request leaves the counter's card from its edge, never over its digits
      if (s > .02) sig = ride(__mPCT(L).slice(1), __mPCR(L).slice(1), __mE(W(0, .8)), U.trA, dn(.8, 1));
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
    }
    if (s >= 2) { const k = s - 2; fields = [k > .05 ? __mOPS[L][0] : '', k > .4 ? __mOPS[L][1] : '', k > .7 ? __mOPS[L][2] : '']; op = k > .05 ? L : -1; if (s < 3) { hot = 'dec'; ra.dec = up(2, 2.25) * dn(2.75, 3); } }
    if (L === 0) {
      // LOAD: 0x0D rides down to DATA, row 0x0D rings; 41 rides up the rail and the data bus into R1
      if (s >= 3 && s < 4) { wA = 1; wR = up(3, 3.2); mark = s > 3.78; ra.mark = up(3.78, 3.98); sig = ride(__mADT(13), __mPCR(13), __mE(W(3, 3.8)), U.trA, dn(3.8, 4)); }
      if (s >= 4 && s < 5) { wR = dn(4.75, 5); mark = true; ra.mark = 1; tok = { v: '41', at: ride(__mVALT, __mVALR, __mE(W(4, 4.75)), U.trD, dn(4.75, 5)) }; if (s > 4.74) { r1 = '41'; regHot = 1; ra.reg = up(4.74, 4.94); } }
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
      if (s >= 3 && s < 4) { wA = 1; wR = up(3, 3.2) * dn(3.75, 4); mark = s > 3.78; ra.mark = up(3.78, 3.98); regHot = 1; ra.reg = up(3, 3.2); sig = ride(__mADT(13), __mPCR(13), __mE(W(3, 3.8)), U.trA, dn(3.8, 4)); }
      if (s >= 4 && s < 5) { mark = true; ra.mark = 1; regHot = 1; ra.reg = dn(4.05, 4.3); tok = { v: '42', at: ride(__mVALT.slice().reverse(), __mVALR.slice().reverse(), __mE(W(4, 4.75)), U.trD, dn(4.75, 5)) }; if (s > 4.74) { val = '42'; bits13 = __m42; flip = true; pulse = true; } }
      // the landing stays marked by the row's light outline (comment 262), easing off as the lap ends
      if (s >= 5) { val = '42'; bits13 = __m42; flip = true; pulse = true; mark = true; ra.mark = dn(5.6, 6); }
    }
    if (s >= 5.5) { pcHot = true; ra.pc = up(5.5, 5.7) * (L === 2 ? dn(5.8, 6) : 1); }
  }
  if (step >= 18) { val = '42'; bits13 = __m42; flip = mc < .3; pulse = mc < .3; done = 3; pcHot = false; if (ra) ra.pc = 0; }
  // settled (scene 6 on): the laps are over, nothing of them stays ringed
  if (settled) { done = 0; act = -1; regHot = -1; pcHot = false; mark = false; ra = null; }
  let head = run ? L : null;
  // ── the list runs on ── (scene 8 inserts two rows: the list is two rows longer from then on)
  const insK = __mE(__mW(ins, 0, .3)), mf = many * __mNX, nx = Math.min(__mNXC, Math.floor(mf + 1e-6));
  const extra = mf > .01 ? 2 * insK : 0, push = (Math.max(0, mf - 8) + extra) * __mRP;
  // (comment 268) many = 5/90 is the list at rest after the sheet is written (rows 0x00–0x08, the last row below the push-in's
  // frame so nothing visibly empties), DATA in place: the machine then stands as it does with no list running
  const mRest = many > .002 && Math.abs(mf - 5) < .05;
  if (many > .002 && !mRest && clr < .999) {
    head = 3 + mf; pc = __mHEX(Math.min(255, Math.round(head))); quiet(); irBits = __mBITS[Math.floor(head * 1.7) % 4];
    flip = false; pulse = false; litA = litD = true; wA = 0;
  }
  // ── scene 6: LOAD's row, with the cell the pencil slipped on, is read: its address now names the wrong row (badrun) ──
  if (badrun > .002) {
    quiet(); pc = '0x00'; flip = false; pulse = false;
    if (badrun < .25) { act = 0; hot = 'ir'; dots = { k: __mW(badrun, 0, .25), bits: __mBADB, from: 0 }; ride(__mDOTT(0, 0), __mDOTR(0), __mE(__mW(badrun, 0, .2)), U.trD, 1 - __mW(badrun, .2, .25)); }
    if (badrun >= .2) { irBits = __mBADB; irRed = __mBADJ; }
    if (badrun >= .25) { const k = __mW(badrun, .25, .45); fields = [k > .05 ? 'LOAD' : '', k > .4 ? 'R1' : '', k > .7 ? __mHEX(__mBADROW) : '']; op = 0; fRed = 2; if (badrun < .45) hot = 'dec'; }
    if (badrun >= .45 && badrun < .9) sig = ride(__mADT(__mBADROW), __mPCR(__mBADROW), __mE(__mW(badrun, .45, .85)), U.trA, 1 - __mW(badrun, .85, .9));
    if (badrun >= .85) dRings = [[__mBADROW - 12, K.RED], [__mLIKES - 12, K.GRN]];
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
    if (s >= 5.5) { pcPrev = __mHEX(L); pcK = __mW(s, 5.5, 5.98); }
    const prevOps = L > 0 ? __mOPS[L - 1] : ['', '', ''];
    if (L > 0 && s < 2 && !fields.length) fields = prevOps.slice();
    if (s >= 2) { const kk = s - 2; fieldsK = [.05, .38, .66].map(th => __mW(kk, th, th + .3)); fieldsPrev = prevOps.slice(); fields = __mOPS[L].map((v, i) => fieldsK[i] > 0 ? v : prevOps[i]); }
    if (L === 0 && s >= 4.94) { r1Prev = '0'; r1K = __mW(s, 4.94, 5.4); }
    if (L === 1 && s >= 4.96) { r1Prev = '41'; r1K = __mW(s, 4.96, 5.42); }
  }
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
  const qa = (x) => Math.round(__mC(x) * 20) / 20;
  reink(U.mtop, { act: act >= 0 && act < 12 ? act : -1, actA: ra ? qa(ra.act) : 1, actCol, done, nick: Math.round(nick * 25) / 25, lw: qa(lw), hr: hrA > .01 ? hrI : -1, hrA: qa(hrA), prog: 4 + Math.min(8, nx), mc: mc > .5 && !settled && many < .02 });
  reink(U.dtop, { mark, markA: ra ? qa(ra.mark) : 1, val, pulse, rings: dRings, base: 12 + Math.max(0, nx - 8 + Math.round(extra)) });
  reink(U.cutop, ra ? { src, red: fRed, a: { pc: pcHot ? qa(ra.pc) : 0, ir: hot === 'ir' ? qa(ra.ir) : 0, dec: hot === 'dec' ? qa(ra.dec) : 0, src: qa(ra.src) } } : { hot: pcHot ? 'pc' : hot, src, red: fRed, ophi: qa(ophi) });
  reink(U.rtop, { hot: regHot, a: ra ? qa(ra.reg) : 1 });
  // the values on their pockets' tapes: a live value white with black ink, an idle register dark; a change slides the tape
  reink(U.pk.pc, { v: pc || '', prev: pcPrev, k: pcK, paper: true, size: (pc || '').length > 4 ? 20 : 27 });
  for (let k = 0; k < 3; k++) reink(U.pk['f' + k], { v: (fields || [])[k] || '', prev: (fieldsPrev || [])[k] ?? '', k: (fieldsK || [])[k] || 0, paper: true, size: 20, col: fRed === k ? K.RED : null });
  reink(U.pk.op, { op: ophi > .5 ? 1 : op });
  for (let i = 0; i < 4; i++) reink(U.pk['r' + i], i === 1 ? { v: r1 || '0', prev: r1Prev, k: r1K, paper: true, size: 22 } : { v: '0', size: 22, face: K.OFFP, col: '#9ba0a8' });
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
        const th = __mE(__mW(bad, .1, .8)) * Math.PI, up = Math.sin(Math.PI * __mW(bad, 0, .9)) * 24;
        if (th > Math.PI / 2) b = __mBADB;
        m.material = mat(b[j] === '1' ? K.ON : K.OFF); m.scale.y = 1; m.rotation.x = th;
        m.position.y = 10 + up + 2.5 * (1 - Math.cos(th)); m.position.z = __mMZ(0) - U.mz - 2.5 * Math.sin(th);
        continue;
      }
      m.material = mat(b[j] === '1' ? K.ON : K.OFF);
      m.scale.y = 1; m.position.y = f8 ? 16 : 10;
      if (i === 0) m.position.z = __mMZ(0) - U.mz;
      if (i === 1) {
        // a cell written (by hand, then by the assembler) drops into its place
        const hf = __mC(w01 - j), tx = __mMX(j) - U.mx, tz = __mMZ(1) - U.mz;
        m.visible = hf > .001; m.position.set(tx, 10 + (1 - __mE(hf)) * 22, tz);
      }
    }
  }
  U.badRing.visible = bad > .8 && memK > .99;
  U.data.position.z = U.dataZ + push;
  { const z1r = __mMEM.z1 - 8 + push; U.rail.position.set(__mRX, 1, (__mZP + z1r) / 2); U.rail.scale.x = (z1r - __mZP) + 4; }
  U.flipRings.forEach(r => { r.visible = flip && memK > .99; });
  U.ir.forEach((m, j) => {
    const fk = irFill ? __mE(irFill[j]) : 1, pv = irPrev && irPrev.length === 8;
    // a cell being rewritten keeps its old value until the new one lands on it (a small rise as it turns), never empty
    m.visible = irBits.length === 8 && cpuK > .99 && (pv || fk > .002) && irDrain > .002;
    if (m.visible) { const red = irRed === j, b = pv && fk < .5 ? irPrev[j] : irBits[j]; m.material = mat(red ? K.RED : b === '1' ? K.ON : K.OFF); m.scale.y = (red ? 1.8 : 1) * (pv ? 1 + .6 * Math.sin(Math.PI * fk) : Math.max(.001, fk)) * Math.max(.001, irDrain); }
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
  { const pts = [], walk = (R, at, fd) => { if (!at || !(fd > .002)) return; for (let j = 0; j <= Math.min(at.i, R.length - 2); j++) { const A = R[j], B = j < at.i ? R[j + 1] : __mLerp(R[j], R[j + 1], at.f), l = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]); for (let d = 0; d <= l; d += 28) { const p = __mLerp(A, B, l ? d / l : 0); p.fd = fd; pts.push(p); } } };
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
  // ── the list: its cells (rows after 0x82 slide two places down as two rows are inserted), its band, its addresses ──
  if (Math.abs(U.insK - insK) > 1e-4) {
    U.insK = insK; const t = U.tmp;
    for (let k = __mINS - 8; k < __mNXC; k++) { const dz = 4 + k >= __mINS ? 2 * insK * __mRP : 0; for (let j = 0; j < 8; j++) { t.position.set(__mMX(j), 10, __mMZ(4 + k) + dz); t.updateMatrix(); U.xcells.setMatrixAt(k * 8 + j, t.matrix); } }
    U.xcells.instanceMatrix.needsUpdate = true;
  }
  U.xcells.count = nx * 8; U.xcells.visible = nx > 0;
  // the PROGRAM block's front runs down over the free rows (their block shrinks before it), then pushes DATA along
  const Lb = (mf + extra) * __mRP, front = __mZF + Math.min(Lb, __mZD - __mZF), fl = __mZD - front;
  U.xband.visible = mf > .01; if (U.xband.visible) { U.xband.scale.z = Lb; U.xband.position.set(U.mem.position.x, 0, __mZF + Lb / 2); }
  U.free.visible = fl > .5; if (U.free.visible) { U.free.scale.z = fl / (__mZD - __mZF); U.free.position.z = (front + __mZD) / 2 - U.mem.position.z; }
  const rows = 4 + nx + (extra > 1 ? 2 : 0), rip = __mW(ins, .5, .95), h0 = __mINS + 2, hotTo = wrong < .02 && rip > 0 ? h0 + Math.ceil(rip * 14) : 0;
  { const nkq = [0, 1].map(r => Math.round(__mE(__mW(ins, .2 + r * .06, .44 + r * .06)) * 20) / 20), ikq = Math.round(insK * 40) / 40, rpq = Math.round(rip * 80) / 80;
    U.xnums.forEach((m, i) => { const base = __mSTR[i], n = Math.max(0, Math.min(__mNUM, rows - base)); m.visible = n > 0; if (n > 0) reink(m, { n, ik: ikq, rp: rpq, nk: nkq }); }); }
  void h0; void hotTo;
  // the list's words (scene 8): the strips above the insertion point stay, the tail from 0x80 on moves with its rows
  const listed = 4 + nx;
  const wop = (m, on) => { m.visible = on; if (on) { if (!m.material.transparent) m.material.transparent = true; m.material.opacity = lw; } };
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
    if (jump > .02 && ins < .02 && wrong < .02) rings.push([__mJA, K.RING]);
    // the step the jump means: ringed as the dot lands, its ring going with it as the rows move
    if (jump > .9 && wrong < .7) rings.push([__mJB + 2 * insK, K.RING, 1 - __mW(wrong, .6, .7)]);
    if (wrong > .6) { const ra2 = __mW(wrong, .6, .7); rings.push([__mJB, K.RED, ra2], [__mJB + 2, K.GRN, ra2]); }
  }
  // (comment 275) the jump's marks (arrows, outlines) are the listing's: they fade out with its words, as whole shapes
  const markA = lw;
  U.jrings.forEach((r, i) => { const q = rings[i]; if (q) q[2] = (q[2] ?? 1) * markA; r.visible = !!q && (q[2] ?? 1) > .01; if (r.visible) { r.position.z = __mMZ(q[0]); reink(r, q[1]); const mt = r.material; if (!mt.transparent) { mt.transparent = true; mt.needsUpdate = true; } mt.opacity = q[2] ?? 1; } });
  // the two rows inserted: one outline round the pair once both are in, so they read as new, until the jump lands on one
  // (comments 272, 273) one closed outline round both rows and their addresses, under the arrow; it eases in and, as the
  // jump turns wrong, eases out over about six frames
  // (2026-11-15 review) in gold, a colour of its own: the rings round the jump and the step it means are light, wrong is red
  { const pa = __mW(newK[1], .9, 1) * (1 - __mW(wrong, 0, .14)) * markA; U.jpair.visible = jOn && pa > .01;
    if (U.jpair.visible) { reink(U.jpair, K.GOLD); const mt = U.jpair.material; if (!mt.transparent) { mt.transparent = true; mt.needsUpdate = true; } mt.opacity = pa; U.jpair.position.y = 11.6; U.jpair.renderOrder = 3; } }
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
}
