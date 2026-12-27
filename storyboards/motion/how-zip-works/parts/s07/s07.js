// SC 07 · letter-counts (machine → bench). The roll rolls back along the Hamlet tape, winding it up, and leaves left; the
// plan note marks its second box and lifts away whole; the counter fades; lights on; letter tiles fall and stack by how often they come: e 8, t 6,
// o 6, a 5, one lone z; under each, eight bit squares with their digits and a thin amber edge (the same eight for every
// letter); the e strip and the z strip light; tags "12.7% of English letters" and 0.07%, joined by an amber line
// with a badge ≈ 180× and "stacks not to scale"; both strips pulse.
function draw(c, p, ch, x) {
  const out = clamp(ch.tapeOut || 0), fall = clamp(ch.fall || 0), strips = clamp(ch.strips || 0), le = clamp(ch.lightE || 0), lz = clamp(ch.lightZ || 0), te = clamp(ch.tagE || 0), tz = clamp(ch.tagZ || 0), pulse = clamp(ch.pulse || 0);
  const S = ZP_LET;
  c.save(); c.translate(-W / 2, -H / 2);
  // what is left of the Hamlet scene (as it ended): the roll rolls left along the tape, winding it up
  if (out < 1) {
    const e = eio(out), Hm = zpHamlet(), cw = zpTextW(c, 'm', 16), R = Hm.lord2 + 7 + 90 / cw + 24, from = R - (1330 - 162) / cw;
    const r = lerp(60, 76, e), rx = lerp(1450, -170, e);
    zpHamTape(c, from, 450, { x0: 150, xEnd: rx - 50, size: 16 });
    zpHamArcs(c, from, R, 450, { x0: 150, size: 16, maxH: 132, xMax: Math.min(1340, rx - 60), xMin: -40, a: 1 - clamp(out * 3.5) });
    zpPointer(c, 1330, 392, { a: 1 - clamp(out * 3.5), s: .72 });
    zpRoll(c, rx, 450, r);
    zpCounter(c, '190 KB → 100 KB', { a: 1 - clamp(out * 2) });
  }
  // the plan note stays whole: an amber outline marks its second box on "second trick", then it lifts away, all of it at once
  const po = clamp(ch.planOut || 0), mk = clamp(ch.mark || 0);
  if (po < 1) {
    const ga = 1 - clamp(po * 1.5 - .3), gd = 300 * ein(po), sc = 1.25, gy = 140 - gd;
    zpGoal(c, { a: ga, ticks: 1, drop: gd, named: 1 - clamp(po * 2.5), cap1: 1 - clamp(po * 2.5) });
    if (mk > 0) { c.save(); c.translate(800, gy); c.rotate(.012); const bx = 46 * sc, t = -56 * sc, b = 56 * sc;
      zpGlowLine(c, [[-bx, t], [bx, t], [bx, b], [-bx, b], [-bx, t]], { k: mk, lw: 3, a: ga, glow: .7 }); c.restore(); }
  }
  zpStacks(c, fall);
  // eight bits under every letter: the same price for all of them
  for (let s = 0; s < 5; s++) {
    // every strip the same: eight squares with their digits and a thin amber edge; e and z warm and pulse on top of that
    const L = S.L[s], ez = L === 'e' || L === 'z', hi = clamp((L === 'e' ? le : L === 'z' ? lz : 0) + (ez ? pulse : 0));
    // the pulse swells the e and z strips about their middle, so the last beat ("pay the same for both?") moves
    const sw = ez ? Math.max(pulse, clamp(((L === 'e' ? le : lz) - .25) / .75)) : 0;
    c.save(); c.translate(S.xs[s], S.sy); c.scale(1 + .05 * sw, 1 + .05 * sw); c.translate(-S.xs[s], -S.sy - 6 * sw);
    zpBits(c, S.xs[s] - S.sq * 4, S.sy, S.sq, ZP_BYTE[L], { k: clamp(strips * 1.6 - s * .15), digits: true, hi: clamp(hi + .4 * sw), ring: clamp(Math.max(.5, hi * .9) + .5 * sw) });
    c.restore();
    // the price, said in type: the same under every letter
    zpText(c, '8 bits', S.xs[s], S.sy + 46, { size: 30, w: 700, font: 'sans', col: ZP.ink, a: clamp((strips * 1.6 - s * .15 - .7) * 4) });
  }
  // the two tags, then the ratio between them (≈ 180×; the stacks only a sketch of it)
  zpFreqTags(c, { e: te, z: tz, r: clamp(ch.ratio || 0) });
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
