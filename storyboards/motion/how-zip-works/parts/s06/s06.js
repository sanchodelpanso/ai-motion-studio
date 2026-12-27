// SC 06 · hamlet (bench → machine). The line, compressed again (15 bytes); lights off: a fat paper roll rolls in at the
// right and a long tape of Hamlet pulls out of it across the frame, the tiles shrinking into its first letters; the
// counter types 190 KB; an amber reader runs along the tape and every repeat it finds throws an arc back to its earlier
// copy: a few, then a blur of hundreds; three held bold (the, my lord, a run of spaces); the goal note slides in and
// ticks its first box (named: the plan; idea 1, repeats → notes); the counter 190 KB → 100 KB as the roll thins.
const ZP_LINE = 'to_be_or_not_to_be', ZP06 = { y: 450, x0: 150, head: 1330, rollX: 1450, size: 16 };
function zp06Read(H, cw, u) {
  // u: 0 nothing read · 1 the first line · 2 "the" in view · 3 "my lord" in view (and on, slowly)
  const R1 = 42, R2 = H.lord2 + 7 + 90 / cw;
  if (u <= 1) return R1 * u; if (u <= 2) return lerp(R1, R2, u - 1); return R2 + (u - 2) * 100;
}
function draw(c, p, ch, x) {
  const tk = clamp(ch.ticksOff || 0), comp = clamp(ch.compress || 0), ruOut = clamp(ch.rulerOut || 0), roll = clamp(ch.roll || 0), unroll = clamp(ch.unroll || 0);
  const u = ch.read || 0, cnt = clamp(ch.count || 0), ex1 = clamp(ch.ex1 || 0), ex2 = clamp(ch.ex2 || 0), ex3 = clamp(ch.ex3 || 0), exOut = clamp(ch.exOut || 0);
  const goal = clamp(ch.goal || 0), tick = clamp(ch.tick || 0), thin = clamp(ch.thin || 0), ptr = clamp(ch.pointer || 0);
  c.save(); c.translate(-W / 2, -H / 2);
  const Hm = zpHamlet(), cw = zpTextW(c, 'm', ZP06.size), Y = ZP06.y, n = 18, X = (i) => zpRowX(i, n);
  // the tape, pulled out of the roll: its free end travels left carrying the first line, then the text runs left
  const R = zp06Read(Hm, cw, u), span = (ZP06.head - ZP06.x0 - 12) / cw, from = unroll < 1 ? -(1 - eio(unroll)) * (ZP06.head + 60 - ZP06.x0) / cw : Math.max(0, R - span);
  const exA = (k) => k * (1 - exOut), boxes = [];
  if (ex1 > 0) boxes.push([Hm.the1, Hm.the1 + 3, exA(ex1)], [Hm.the2, Hm.the2 + 3, exA(ex1)]);
  if (ex2 > 0) boxes.push([Hm.lord1, Hm.lord1 + 7, exA(ex2)], [Hm.lord2, Hm.lord2 + 7, exA(ex2)]);
  if (ex3 > 0) boxes.push([Hm.sp1, Hm.sp1 + 4, exA(ex3)], [Hm.sp2, Hm.sp2 + 4, exA(ex3)]);
  if (unroll > 0) zpHamTape(c, from, Y, { x0: ZP06.x0, xEnd: ZP06.rollX - 50, size: ZP06.size, boxes });
  // every repeat found so far, an arc back to its copy
  if (u > 0) {
    const dim = Math.max(ex1, ex2, ex3) * (1 - exOut) * .7;
    const blur = clamp((1.92 - u) / .12) * clamp((u - 1.02) / .1); zpHamArcs(c, from, R, Y, { x0: ZP06.x0, size: ZP06.size, maxH: lerp(132, 210, blur), dim, xMax: ZP06.head + 10, xMin: lerp(-40, -620, blur) });
    const Xc = (i) => ZP06.x0 + 12 + (i - from) * cw;
    if (ex1 > 0) zpArc(c, Xc(Hm.the2 + 1.5), Xc(Hm.the1 + 1.5), Y - 58, 150, { k: ex1, a: 1 - exOut, lw: 4 });
    if (ex2 > 0) { const xs = Xc(Hm.lord2 + 3.5), xd = Xc(Hm.lord1 + 3.5), pts = []; for (let i = 0; i <= 40; i++) { const t = i / 40; pts.push([lerp(xs, xd, t), Y + 58 + 120 * Math.sin(Math.PI * t)]); } zpGlowLine(c, pts, { k: ex2, a: 1 - exOut, lw: 4, head: 16 }); }
    if (ex3 > 0) zpArc(c, Xc(Hm.sp2 + 2), Xc(Hm.sp1 + 2), Y - 58, 90, { k: ex3, a: 1 - exOut, lw: 4 });
  }
  // the reader
  if (ptr > 0) { const hx = Math.min(ZP06.head, ZP06.x0 + 12 + (R - from) * cw); zpPointer(c, hx, Y - 58, { a: ptr, s: .72 }); }
  // the roll
  if (roll > 0) zpRoll(c, ZP06.rollX + 360 * (1 - eout(roll)), Y, lerp(80, 60, eio(thin)));
  // the line of tiles: compressed again, then shrunk into the tape's first letters
  const sh = eio(clamp((unroll - .25) / .75)), ta = 1 - clamp((unroll - .7) / .3);
  if (ta > 0) {
    const NX = (zpTwoP(13)[0] + zpTwoP(14)[0]) / 2 + 14, grow = eout(clamp((comp - .45) / .45));
    for (let i = 0; i < 18; i++) {
      // the second to_be folds into the note's place, one tile after the other from the far end
      const gone = i >= 13 ? eio(clamp(comp * 1.5 - (17 - i) * .1)) : 0; if (gone >= 1) continue;
      const tx = ZP06.x0 + 12 + i * cw + cw / 2, q = zpTwoP(i), xx = lerp(lerp(q[0], NX, gone), tx, sh), yy = lerp(q[1], Y, sh);
      zpTile(c, xx, yy, ZP_LINE[i], { w: ZP_TWO.w, h: ZP_TWO.h, size: ZP_TWO.size, w8: 700, a: ta * (1 - clamp((gone - .7) / .3)), sc: lerp(1, .145, sh) * lerp(1, .45, gone), lift: 4 + 20 * Math.sin(Math.PI * gone), rot: zpN(i, 4) * .012 * (1 - sh) });
      if (tk < 1) zpTick(c, q[0], q[1] - ZP_TWO.h / 2 - 16, 1, 1.9, 1 - tk);
    }
    // "lossless", carried over from the line read back, goes with the ticks
    if (tk < 1) zpTag(c, 800, ZP_TWO.cy + 264, 'lossless', { size: 52, a: (1 - tk) * ta, ink: ZP.teal, w8: 600, rot: -.025, tape: 1 });
    if (comp > .45) zpNote(c, lerp(NX, ZP06.x0 + 12 + 15 * cw, sh), lerp(zpTwoP(13)[1], Y, sh), 13, 5, { caps: 1 - sh, sc: .8 * lerp(.5, 1, grow) * lerp(1, .145, sh), tape: clamp(grow * 3 - 2), a: clamp(grow * 3) * ta });
    zpTwoSaved(c, clamp(comp * 4 - 3) * ta * (1 - clamp(roll * 3)));
  }
  // the byte ruler: the last three marks go (−3) and its reading ticks 18 → 15 on "saves three bytes", then it slides away
  if (ruOut < 1) { const cells = lerp(18, 15, clamp(comp * 1.4 - .2)); zpRuler(c, Math.round(cells) + ' bytes', { cells, of: 18, minus: 1, y: ZP_RULER_Y + 180 * ein(ruOut) }); }
  // the counter
  if (cnt > 0) { const t2 = clamp(ch.trail || 0), v = Math.round(lerp(190, 100, eio(t2))); zpCounter(c, t2 > 0 ? '190 KB → ' + v + ' KB' : '190 KB'.slice(0, Math.max(1, Math.round(6 * cnt))), { a: clamp(cnt * 3), land: t2 > 0 ? t2 : cnt }); }
  // the goal note
  // the goal note, named (the plan from scene 2); on the tick its first box is captioned (idea 1: repeats → notes)
  if (goal > 0) zpGoal(c, { a: clamp(goal * 3), drop: 220 * (1 - eout(goal)), ticks: tick, named: clamp((goal - .6) * 2.5), cap1: tick });
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
