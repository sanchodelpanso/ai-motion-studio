// SC 10 · deflate (bench → machine). S9's codebook slides away and its strip and word lift off; lights off; two paper
// stations drop in, the roll rolls in from the right and the Hamlet tape is pulled left through both: station 1 turns
// repeats into notes (arcs flick back from its mouth; the tape after it carries small amber notes), station 2 gives the
// rest short codes (the tape after it is bits, thinner again); the goal note drops in and ticks its second box; a tag
// hung under the pair: DEFLATE · 1993; the sizes tagged on the tape where each comes out: 190 KB going in, 100 KB after
// station 1, 70 KB after station 2.
const ZP10 = { bits: '011100001010010', groups: [[0, 3, 't'], [3, 6, 'o'], [6, 8, '_'], [8, 12, 'b'], [12, 15, 'e']] };
function zp10Clear(c, k) {
  const Z = ZP10, kc = ein(clamp(k * 1.4)), dx = -620 * kc, ac = 1 - clamp(k * 1.6 - .3);
  zpCodebook(c, { dx, a: ac, lift: 5 + 20 * kc, ringE: 1, fpos: 6, chk: 1 });
  const ks = ein(clamp(k * 1.3 - .15)), dy = -560 * ks, as = 1 - clamp(k * 1.5 - .4);
  if (as <= 0) return;
  zpBits(c, 640, 640 + dy, 56, Z.bits, { a: as });
  Z.groups.forEach(([g0, g1, L], i) => {
    for (let j = g0; j < g1; j++) zpBit(c, 640 + (j + .5) * 56, 640 + dy, 56, Z.bits[j], { hi: .2, a: as });
    zpBracket(c, 640 + g0 * 56 + 5, 640 + g1 * 56 - 5, 596 + dy, { h: 10, a: .75 * as });
    zpTile(c, 1060 + (i - 2) * ZP_ROW.pitch, 440 + dy * 1.15, L, { a: as, lift: 4 + 30 * ks });
  });
}
function draw(c, p, ch, x) {
  const clr = clamp(ch.clear || 0), mach = clamp(ch.mach || 0), goal = clamp(ch.goal || 0), tag = clamp(ch.tag || 0), year = clamp(ch.year || 0);
  const c1 = clamp(ch.c1 || 0), c2 = clamp(ch.c2 || 0), c3 = clamp(ch.c3 || 0);
  c.save(); c.translate(-W / 2, -H / 2);
  if (clr < 1) zp10Clear(c, clr);
  const kS1 = clamp(mach * 3), kS2 = clamp(mach * 3 - .5), kR = clamp(mach * 3 - .8), kT = clamp(mach * 2 - 1);
  if (mach > 0) zpDeflate(c, { lead: lerp(1420, -80, eio(kT)), flow: ch.flow || 0, arcs: clamp(ch.arcs || 0), g1: clamp(ch.glow1 || 0), g2: clamp(ch.glow2 || 0), drop1: 300 * (1 - eout(kS1)), drop2: 300 * (1 - eout(kS2)), a1: clamp(kS1 * 3), a2: clamp(kS2 * 3), rollIn: kR });
  // the tag, hung by two strings under the pair
  if (tag > 0) {
    const txt = 'DEFLATE' + ' · 1993'.slice(0, Math.round(7 * year)), ty = lerp(700, 772, eout(tag)), w = zpTextW(c, txt, 46, 600) + 36, ax = clamp(tag * 3);
    c.save(); c.globalAlpha *= ax; c.strokeStyle = 'rgba(226,220,204,.75)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(890 - w / 2 + 12, ty - 30); c.lineTo(722, 577); c.moveTo(890 + w / 2 - 12, ty - 30); c.lineTo(1058, 577); c.stroke(); c.restore();
    zpTag(c, 890, ty, txt, { size: 46, w8: 600, a: ax, rot: .015 });
  }
  // the goal note settles in from just above its place, fading in (it never starts past the top of the paper, where it would be cut)
  if (goal > 0) zpGoal(c, { x: 560, a: eout(clamp(goal * 1.8)), drop: 40 * (1 - eout(goal)), ticks: ch.tick || 0 });
  // the sizes, each on the stage that makes it: 190 KB going in, 100 KB after the notes, 70 KB after the codes
  zpSizeTags(c, c1, c2, c3);
  // how far that is from the bomb: 2.7× against 100,000,000,000×
  zpRatios(c, clamp(ch.r1 || 0), clamp(ch.r2 || 0));
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
