// SC 10 · deflate (bench → machine). S9's codebook slides away and its strip and word lift off; lights off; two paper
// stations drop in, the roll rolls in from the right and the Hamlet tape is pulled left through both: station 1 turns
// repeats into notes (arcs flick back from its mouth; the tape after it carries small amber notes), station 2 gives the
// rest short codes (the tape after it is bits, thinner again); the goal note drops in and ticks its second box; a tag
// hung under the pair: DEFLATE · 1993; the counter 190 KB → 100 KB → 70 KB.
const ZP10 = { rows: [['e', '010'], ['t', '011'], ['o', '100'], ['_', '00'], ['b', '1010']], miss: [-1, 2, 0, 1, 0], bits: '011100001010010', groups: [[0, 3, 't'], [3, 6, 'o'], [6, 8, '_'], [8, 12, 'b'], [12, 15, 'e']] };
function zp10Clear(c, k) {
  const Z = ZP10, kc = ein(clamp(k * 1.4)), dx = -620 * kc, ac = 1 - clamp(k * 1.6 - .3);
  zpPaper(c, 270 + dx, 450, 420, 430, { lift: 5 + 20 * kc, rot: -.012, col: '#EFEADB', a: ac });
  c.save(); c.globalAlpha *= ac; zpTape(c, 150 + dx, 241, 74, 26, -.25, { seed: 91 }); zpTape(c, 394 + dx, 241, 74, 26, .3, { seed: 92 }); c.restore();
  Z.rows.forEach(([L, code], i) => {
    const y = 300 + i * 75; zpText(c, L + ' =', 158 + dx, y + 2, { size: 44, w: 500, a: ac });
    for (let j = 0; j < code.length; j++) zpBit(c, 226 + dx + 52 * j, y, 52, code[j], { a: ac, hi: i === 0 ? .3 : 0, ring: i === 0 ? .45 : 0 });
    if (i > 0) { const sxx = 226 + dx + Z.miss[i] * 52; zpGlowLine(c, [[sxx - 17, y + 17], [sxx + 17, y - 17]], { lw: 3.6, a: .45 * ac }); }
  });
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
    const txt = 'DEFLATE' + ' · 1993'.slice(0, Math.round(7 * year)), ty = lerp(600, 664, eout(tag)), w = zpTextW(c, txt, 46, 600) + 36, ax = clamp(tag * 3);
    c.save(); c.globalAlpha *= ax; c.strokeStyle = 'rgba(226,220,204,.75)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(890 - w / 2 + 12, ty - 30); c.lineTo(725, 537); c.moveTo(890 + w / 2 - 12, ty - 30); c.lineTo(1055, 537); c.stroke(); c.restore();
    zpTag(c, 890, ty, txt, { size: 46, w8: 600, a: ax, rot: .015 });
  }
  if (goal > 0) zpGoal(c, { x: 560, a: clamp(goal * 3), drop: 220 * (1 - eout(goal)), ticks: ch.tick || 0 });
  if (c1 > 0) { const n = c2 <= 0 ? Math.round(6 * c1) : c3 <= 0 ? 6 + Math.round(9 * c2) : 15 + Math.round(8 * c3); zpCounter(c, '190 KB → 100 KB → 70 KB'.slice(0, Math.max(1, n)), { a: clamp(c1 * 4) }); }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
