// SC 07 · letter-counts (machine → bench). The roll rolls back along the Hamlet tape, winding it up, and leaves left; the
// goal note lifts away and the counter fades; lights on; letter tiles fall and stack by how often they come: e 8, t 6,
// o 6, a 5, one lone z; under each, eight bit squares (the same eight for every letter: e 01100101 and z 01111010
// written out); the e strip and the z strip light; tags 12.7% and 0.07%; both strips pulse.
function draw(c, p, ch, x) {
  const out = clamp(ch.tapeOut || 0), fall = clamp(ch.fall || 0), strips = clamp(ch.strips || 0), le = clamp(ch.lightE || 0), lz = clamp(ch.lightZ || 0), te = clamp(ch.tagE || 0), tz = clamp(ch.tagZ || 0), pulse = clamp(ch.pulse || 0);
  const S = ZP_LET;
  c.save(); c.translate(-W / 2, -H / 2);
  // what is left of the Hamlet scene (as it ended): the roll rolls left along the tape, winding it up
  if (out < 1) {
    const e = eio(out), Hm = zpHamlet(), cw = zpTextW(c, 'm', 14), R = Hm.lord2 + 7 + 90 / cw + 24, from = R - (1330 - 162) / cw;
    const r = lerp(46, 60, e), rx = lerp(1462, -170, e);
    zpHamTape(c, from, 450, { x0: 150, xEnd: rx - 50, size: 14 });
    zpHamArcs(c, from, R, 450, { x0: 150, size: 14, maxH: 132, xMax: Math.min(1340, rx - 60), xMin: -40, a: 1 - clamp(out * 3.5) });
    zpPointer(c, 1330, 410, { a: 1 - clamp(out * 3.5), s: .72 });
    zpRoll(c, rx, 450, r);
    zpGoal(c, { a: 1 - clamp(out * 1.6 - .4), ticks: 1, drop: -260 * ein(clamp(out * 1.25)) });
    zpCounter(c, '190 KB → 100 KB', { a: 1 - clamp(out * 2) });
  }
  zpStacks(c, fall);
  // eight bits under every letter: the same price for all of them
  for (let s = 0; s < 5; s++) {
    const L = S.L[s], digits = L === 'e' || L === 'z', hi = clamp((L === 'e' ? le : L === 'z' ? lz : 0) + (digits ? pulse : 0));
    zpBits(c, S.xs[s] - S.sq * 4, S.sy, S.sq, ZP_BYTE[L], { k: clamp(strips * 1.6 - s * .15), digits, hi, ring: hi * .9 });
  }
  if (te > 0) zpTag(c, S.xs[0], S.base - 7 * S.pitch - 76 + 18 * (1 - eout(te)), '12.7%', { a: clamp(te * 3), size: 34, tape: 1 });
  if (tz > 0) zpTag(c, S.xs[4], S.base - 76 + 18 * (1 - eout(tz)), '0.07%', { a: clamp(tz * 3), size: 34, tape: 1 });
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
