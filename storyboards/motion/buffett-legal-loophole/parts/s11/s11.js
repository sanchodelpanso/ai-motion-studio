// SC 11 · omaha (round 4, docs/buffett/plans/05-16-staging.md): PBS, 1985, full screen: Buffett walking in Omaha, his own
// voice; his last line on a slip as he says it. Then the footage freezes into a halftone of his office and shrinks to the
// right half while the trading floor slides in on the left: THE NOISE, THE CALM. The house fills the width (OMAHA, SINCE
// 1958); the office, playing again, fills the frame; a stack of annual reports lands on it and a page turns.
// Page pixels (1600 × 900).
const S11_SHOT = 'ft-1985-omaha';
const S11_WORDS = [['I', 58], ['like', 58], ['the', 58], ['lack', 58], ['of', 58], ['stimulation.', 58], ['We', 58], ['get', 58], ['facts,', 58, 1], ['not', 58, 1], ['stimulation', 58, 1], ['here.', 58]];
function draw(c, p, ch, x) {
  const v = (k, d = 0) => ch[k] === undefined ? d : ch[k];
  c.save(); c.translate(-800, -450);
  const cl = v('clip'), go = v('go');
  // the ground under the split frame (unseen until the footage shrinks)
  if (cl >= 1 && v('office') < 1) bfSheet(c, 800, 450, 1800, 1100, BF.navy, { lift: 4 });   // (it stays under the house: no navy-cream-navy flip)
  // ── 1985, full screen; then frozen into his office and shrunk to the right half ──
  if (cl > 0 && v('houseOut') < 1) {
    const dx = 1800 * (1 - bfIO(cl));
    bfFootage(c, S11_SHOT, v('play'), { k: 1, dx, z: 1.03 + .12 * bfIO(v('push')), fx: .4 - .07 * bfIO(v('push')), fy: .04, low: v('low'), ht: v('ht'), htAt: 21.2, go, to: [1190, 460, 720, .02] });
    c.save(); c.translate(dx, 0);
    bfTag(c, 'OMAHA · 1985', 250, 118, v('tag') * (1 - clamp(go * 3)), { size: 46 });
    const sl = v('slip') * (1 - clamp(go * 4)); if (sl > 0) bfSlip(c, 800, 742 + 150 * (1 - bfOut(sl)), 1220, 216, S11_WORDS, v('words'), { sw: v('sw'), pad: 56, rot: -.008, a: clamp(sl * 3) });
    c.restore();
    // the trading floor slides in on the left: the noise against the calm
    const fl = v('floor'); if (fl > 0) { const fdx = -1300 * (1 - bfIO(fl)); bfPrint(c, 'trading-floor', 420 + fdx, 470, 740, 500, { rot: -.02, lift: 12 }); bfTag(c, 'THE NOISE', 270 + fdx, 226, v('lbl'), { size: 56, rot: -.03 }); }
    bfTag(c, 'THE CALM', 1060, 226, v('lbl2'), { size: 56, col: BF.card, rot: .02 });
  }
  // ── the same house since 1958, filling the width ──
  const hs = v('house');
  if (hs > 0 && v('office') < 1) {
    const hy = 1200 * (1 - bfIO(hs)); bfPrint(c, 'buffett-s-omaha-house', 800, 470 + hy, 1180, 820, { rot: -.012, lift: 16, fy: .62, m: 18 });
    bfTag(c, 'OMAHA', 330, 120 + hy, v('omaha'), { size: 48, col: BF.card }); bfTag(c, 'SINCE 1958', 1200, 770 + hy, v('since'), { size: 60 });
  }
  // ── the same office: the footage again, full screen; the reports land on it; a page turns ──
  const of = v('office');
  if (of > 0) {
    bfFootage(c, S11_SHOT, v('play2'), { k: of, z: 1.04 + .05 * v('push2'), fx: .45, fy: .3, dim: .55 * v('dim') });
    bfTag(c, 'HIS OFFICE · KIEWIT PLAZA', 340, 118, v('kiewit'), { size: 42 });
    const rp = v('reports');
    if (rp > 0) {
      const tu = bfIO(v('turn'));
      [['1983', -26, .03], ['1984', -12, -.02], ['1985', 0, .012]].forEach(([yr, dd, r], i) => { const k = clamp(rp * 3 - i * .9); if (k <= 0) return; const top = i === 2;
        c.save(); if (top && tu > 0) { c.translate(800 - 1000 * tu * tu, 520 - 70 * Math.sin(tu * Math.PI)); c.rotate(-.22 * tu); c.translate(-800, -520); }
        bfDoc(c, 800 + dd * 2, 520 + dd, 820, 560, k, { head: 'ANNUAL REPORT', sub: yr, top: 4, bottom: 5, size: 36, rot: r, lines: [{ t: 'To the shareholders:', size: 40, w: 600 }] });
        c.restore(); });
    }
  }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
