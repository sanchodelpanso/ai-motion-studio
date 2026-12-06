// SC 05 · munger (round 4, docs/buffett/plans/05-16-staging.md): a fresh navy panel slides over scene 4's figure; the
// cigar butt lands and is struck out; Charlie Munger at the 2017 meeting, full screen, named; the footage shrinks to a
// print, Graham's cut-out beside it and his rule card flipping from CHEAP FIRST to QUALITY FIRST; then the two cards one at
// a time: CHEAP & DYING (the grey mill, $7.50) and WONDERFUL & FAIRLY PRICED (the Coca-Cola bottle, See's).
// Page pixels (1600 × 900).
const S5_SHOT = 'ft-2017-munger';
/** One of the two cards: a sheet w × h (navy or cream), its two lines of heavy caps at the top, things drawn by draw(). */
function s5Card(c, x, y, w, h, k, o, draw) {
  if (k <= 0) return; const { col = BF.navy, ink = '#F6F3EC', lines = [], dim = 0, rot = 0 } = o, L = bfLand(k);
  c.save(); c.translate(x, y); c.scale(L.sc, L.sc);
  sheet(c, 0, 0, w, h, { lift: L.lift + 2, a: L.a, rot, kx: { col } }, (g) => { lines.forEach((t, i) => bfT(g, t, 0, -h / 2 + 70 + i * 74, { size: 66, col: ink, track: 1 })); });
  if (draw) draw(c, L);
  if (dim > 0) sheet(c, 0, 0, w + 4, h + 4, { lift: 1, a: dim * .55, rot, kx: { col: '#1A2130', bend: 0 } });
  c.restore();
}
function draw(c, p, ch, x) {
  const v = (k, d = 0) => ch[k] === undefined ? d : ch[k];
  c.save(); c.translate(-800, -450);
  // a fresh navy panel over scene 4's figure: the cigar butt alone on it, struck out
  const nv = v('navy'); if (nv > 0) bfNavy(c, nv);
  const cg = v('cigar'), cgo = v('cigarOut');
  if (cg > 0 && cgo < 1) {
    const L = bfLand(cg); c.save(); c.translate(800, 450); c.scale(L.sc * 1.3, L.sc * 1.3); bfThing(c, 'cigar-butt', 0, 0, 210, { lift: L.lift, a: L.a, rot: -.06 }); c.restore();
    const st = v('strike'); if (st > 0) marker(c, [[330, 600], [1270, 300]], { col: BF.red, lw: 24, k: st, seed: 9 });
  }
  // Munger, full screen; then a print on the desk at the right
  const ft = v('ft'), go = v('go'), u = bfIO(go), gOut = bfIO(v('gOut')), gdx = -1800 * gOut;
  if (ft > 0 && gOut < 1) {
    c.save(); c.translate(gdx, 0);
    bfFootage(c, S5_SHOT, v('play'), { k: ft, go, to: [1150, 372, 590, .015], z: 1.16 + .05 * v('push') - .16 * u, fx: .74, fy: .34, low: v('low') * (1 - u) });
    bfTag(c, 'OMAHA', 150 + 1500 * u, 118, v('omaha') * (1 - clamp(go * 3)), { size: 44 });
    bfPlate(c, 'CHARLIE MUNGER', 800 + (1150 - 800) * u, 772 + (618 - 772) * u, v('plate'), { size: 56 - 12 * u });
    // Graham's cut-out at the left; between them his rule on a card that turns over
    const gr = v('graham'); if (gr > 0) { const L = bfLand(gr); bfCut(c, 'cut-graham', 330, 440, 560 * L.sc, { lift: L.lift + 2, a: L.a }); bfPlate(c, 'BENJAMIN GRAHAM', 330, 760, gr, { size: 44 }); }
    const fc = v('card'), fl = clamp(v('flip'));
    if (fc > 0) { const L = bfLand(fc), sy = Math.max(.04, Math.abs(Math.cos(fl * Math.PI))), after = fl >= .5;
      c.save(); c.translate(752, 700); c.scale(L.sc, L.sc * sy);
      sheet(c, 0, 0, 460, 150, { lift: L.lift + 6 + 30 * Math.sin(fl * Math.PI), a: L.a, rot: -.02, kx: { col: after ? BF.amber : BF.card } }, (g) => { bfT(g, after ? 'QUALITY FIRST' : 'CHEAP FIRST', 0, 3, { size: 58, track: 1 }); });
      c.restore();
      const ar = v('arrow'); if (ar > 0) handArrow(c, 520, 598, 860, 598, ar, { col: BF.navy, lw: 8, bend: -.35, head: 26 }); }
    c.restore();
  }
  // the two cards, one at a time; the left one dims when the right one lands
  s5Card(c, 420 + 380 * (1 - bfIO(v('step'))), 470, 680, 640, v('left'), { col: BF.navy, lines: ['CHEAP &', 'DYING'], dim: v('dimL'), rot: -.012 }, (cc, L) => {
    bfMill(cc, 0, 150, 470, { grey: 1, lift: L.lift + 4, a: L.a });
    bfTag(cc, '$7.50', 168, 252, v('price'), { size: 50, rot: .05 });
  });
  s5Card(c, 1180, 470, 680, 640, v('right'), { col: BF.card, ink: BF.navy, lines: ['WONDERFUL &', 'FAIRLY PRICED'], rot: .01 }, (cc, L) => {
    bfThing(cc, 'coca-cola-bottle', -140, 104, 452, { lift: L.lift + 6, a: L.a, rot: -.05 });
    bfLogo(cc, 'see-s-candies-logo', 128, 120, 330, 168, v('sees'), { rot: .03 });
  });
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
