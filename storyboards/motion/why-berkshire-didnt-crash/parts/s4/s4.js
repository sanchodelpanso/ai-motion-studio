// SC 04 · the-mill-eats (round 3, told the Vox way): the mill lands in the middle of the navy panel, a real photograph of
// a weave room, LOOMS, pinned over it; it steps left and the video's one frame is laid out: a dollar the business earns
// (the 1957 dollar, out of a chute) and the two ways it can go, numbered: 1 BACK INTO THE BUSINESS (a chalk track up into
// the looms), 2 TO THE OWNER (a dashed branch to the OWNER · BUFFETT tray). The mill sends every dollar down 1; 2 carries
// nothing: $0; twenty years along a strip; the bills stop, the mill turns to grey dots, CLOSED 1985. Then what the grudge
// cost: the half quarter, 12.5¢, an arrow, $200 BILLION. (Later chapters come back to the same two numbered ways.)
// Page pixels (1600 × 900). Plan: docs/buffett/plans/01-04-pilot.md, scene 4.
const S4_MILL = { x: 400, y: 480, w: 620 };
const S4_LOOMS = { x: 720, y: 236, w: 450, h: 300 };
const S4_TRACK = [[768, 640], [1010, 640], [1010, 236], [945, 236]];   // out of the chute, right, up, into the print
const S4_GAP = 250, S4_BILL = 150;
const S4_TRAY = { x: 1382, y: 640, w: 356, h: 176 };
const S4_HOLD = 170;   // where the first dollar waits, short of the fork, while its two ways are named
const S4_LEN = S4_TRACK.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - S4_TRACK[i][0], q[1] - S4_TRACK[i][1]), 0);
/** Where a bill is d px along the track: [x, y, turn, scale] (null before the chute or inside the looms). */
function s4Along(d) {
  if (d < 0 || d > S4_LEN) return null; let s = d;
  for (let i = 0; i + 1 < S4_TRACK.length; i++) {
    const [x0, y0] = S4_TRACK[i], [x1, y1] = S4_TRACK[i + 1], l = Math.hypot(x1 - x0, y1 - y0);
    if (s <= l) { const u = s / l; return [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, i === 1 ? -Math.PI / 2 * clamp(Math.min(s, l - s) / 46) : 0, clamp(d / 60) * clamp((S4_LEN - d) / 150)]; }
    s -= l;
  }
  return null;
}
/** A figure on an amber tag: the figure large, a line of caps under it. */
function s4Figure(c, x, y, k, top, sub, o = {}) {
  const { w = 320, h = 230, size = 124, subSize = 36 } = o; if (k <= 0) return; const L = bfLand(k);
  c.save(); c.translate(x, y); c.scale(L.sc, L.sc);
  e2Paper(c, 0, 0, w, h, { col: BF.amber, rot: -.03, lift: L.lift, a: L.a, fibre: .55, sk: .5 }, (g) => { bfT(g, top, 0, -h * .12, { size, track: 1 }); bfT(g, sub, 0, h * .29, { size: subSize, track: 2 }); });
  c.restore();
}
function draw(c, p, ch, x) {
  const v = (k, d = 0) => ch[k] === undefined ? d : ch[k];
  c.save(); c.translate(-800, -450);
  const nk = v('navy'); bfNavy(c, nk);
  const inX = 1900 * (1 - bfIO(nk)), cl = bfIO(v('clear')), M = S4_MILL, R = S4_LOOMS, T = S4_TRAY;
  if (nk > 0 && cl < 1) {
    c.save(); c.translate(inX - 1900 * cl, 0);
    // the track: chalk from the chute to the looms; a dashed branch on to the owner's tray
    const tk = v('track'); if (tk > 0) marker(c, S4_TRACK, { col: BF.chalk, lw: 6, k: tk, seed: 7 });
    const ds = v('dash'); if (ds > 0) { c.save(); c.strokeStyle = BF.chalk; c.globalAlpha *= .8; c.lineWidth = 5; c.lineCap = 'round'; c.setLineDash([14, 13]); c.beginPath(); c.moveTo(1010, 640); c.lineTo(1010 + (T.x - T.w / 2 - 14 - 1010) * bfOut(ds), 640); c.stroke(); c.restore(); }
    // the mill lands in the middle once the panel is over the page, the weave room pinned over it; then both travel left
    // on their own (not on the panel's slide) to make room for the two ways
    const sh = clamp(v('shift', 1)), sdx = 400 * (1 - sh * sh * (3 - 2 * sh));
    const mi = v('millIn', 1); if (mi > 0) { const L = bfLand(mi), mx = M.x + sdx; c.save(); c.translate(mx - inX, M.y + 14 * (sdx / 400)); c.scale(L.sc * (1 + .2 * sdx / 400), L.sc * (1 + .2 * sdx / 400)); bfMill(c, 0, 0, M.w, { grey: v('grey'), a: clamp(mi * 1.4) * clamp((mx - M.w / 2 - (inX - 100)) / 100), lift: L.lift + 4 }); c.restore(); }
    e2Paper(c, 748, 640, 70, 66, { col: '#C9B48F', lift: 9, a: clamp(sh * 4 - 3), fibre: .7 });
    const lm = v('looms'); if (lm > 0) { const L = bfLand(lm); c.save(); c.translate(R.x + sdx * 1.12, R.y); c.scale(L.sc, L.sc); bfPrint(c, 'print-looms', 0, 0, R.w, R.h, { rot: .02, lift: L.lift + 4, a: L.a, tint: v('dim') }); c.restore(); }
    bfTag(c, 'LOOMS', R.x + sdx * 1.12 - R.w / 2 + 70, R.y - R.h / 2 + 2, v('loomsTag'), { size: 40, col: BF.card });
    // every dollar it earns: real bills along the track, into the looms
    const fl = v('flow');
    if (fl > 0) for (let i = 0; i < 18; i++) { const q = s4Along(fl - i * S4_GAP); if (q && q[3] > .03) bfBill(c, q[0], q[1], S4_BILL * q[3], { rot: q[2], back: i % 2 === 0, lift: 7 }); }
    bfTag(c, 'EARNINGS', 800, 716, v('earnings'), { size: 36, col: BF.card });
    // the owner's tray, and what reaches it
    const tr = v('tray');
    if (tr > 0) {
      const L = bfLand(tr);
      sheet(c, T.x, T.y, T.w, T.h, { lift: L.lift, a: L.a, rot: -.008, kx: { col: BF.card } }, (g) => {
        bfT(g, 'OWNER · BUFFETT', -T.w / 2 + 24, -T.h / 2 + 34, { size: 34, align: 'left', track: 1.5 });
        g.fillStyle = '#E4DDCC'; g.fillRect(-T.w / 2 + 22, -T.h / 2 + 64, T.w - 44, T.h - 84);
        g.fillStyle = 'rgba(31,42,60,.16)'; g.fillRect(-T.w / 2 + 22, -T.h / 2 + 64, T.w - 44, 7); g.fillRect(-T.w / 2 + 22, -T.h / 2 + 64, 6, T.h - 84);
      });
    }
    s4Figure(c, T.x, 426, v('note'), '$0', 'TO THE OWNER', { w: 300, h: 196, size: 108, subSize: 32 });
    // the two ways, numbered where each leaves the fork (ink: after the sheets around them)
    bfChoice(c, 1, 'BACK INTO\nTHE BUSINESS', 1010, 236, v('one'), { size: 42, r: 34 });
    bfChoice(c, 2, 'TO THE\nOWNER', 1118, 640, v('two'), { size: 36, r: 34, side: 'b' });
    // twenty years: the strip under the mill, an amber marker along it to 1985
    const sk = v('strip');
    if (sk > 0) {
      const X0 = 130, X1 = 1010, Y = 806, xm = X0 + (X1 - X0) * bfIO(v('mark'));
      marker(c, [[X0, Y], [X0 + (X1 - X0) * bfOut(sk), Y]], { col: BF.chalk, lw: 3, seed: 3 });
      c.save(); c.fillStyle = BF.chalk;
      for (let i = 0; i <= 20; i++) { const xx = X0 + (X1 - X0) * i / 20, kk = clamp((sk - i / 20 * .9) * 12); if (kk <= 0) continue; c.globalAlpha = kk; c.fillRect(xx - 1.5, Y - (i % 5 ? 7 : 14), 3, i % 5 ? 14 : 28); if (i % 5 === 0) bfT(c, String(1965 + i), xx, Y + 44, { size: 36, col: BF.chalk, track: 1 }); }
      c.restore();
      if (v('mark') > 0) { marker(c, [[X0, Y], [xm, Y]], { col: BF.amber, lw: 8, seed: 5 }); c.save(); c.fillStyle = BF.amber; c.beginPath(); c.arc(xm, Y, 12, 0, Math.PI * 2); c.fill(); c.restore(); }
    }
    c.restore();
  }
  // what the grudge cost: the half quarter and its 12.5¢, an arrow, the figure counting up; where the figure is from
  const hf = v('half');
  const stp = 380 * (1 - bfIO(v('step')));   // (the half quarter is alone in the middle until the arrow leaves it)
  if (hf > 0) { const L = bfLand(hf); bfQuarter(c, 420 + stp, 392 - stp * .1, (168 + stp * .16) * L.sc, { a: L.a, lift: L.lift, keep: true }); }
  if (v('oval') > 0) { const L = bfLand(v('oval')); c.save(); c.translate(372 + stp, 646 + stp * .08); c.scale(L.sc, L.sc); e2Paper(c, 0, 0, 340, 144, { col: BF.amber, lift: L.lift, a: L.a, fibre: .5, path: (g, w, h) => g.ellipse(0, 0, w / 2, h / 2, -.05, 0, Math.PI * 2) }, (g) => bfT(g, '12.5¢', 0, 4, { size: 96 })); c.restore(); }
  if (v('arrow') > 0) handArrow(c, 540, 396, 830, 396, v('arrow'), { col: BF.chalk, lw: 9, bend: -.12, head: 34 });
  if (v('why') > 0) { hand(c, 'the same money,', 680, 492, { size: 50, col: BF.chalk, align: 'center', k: clamp(v('why') * 2) }); hand(c, 'in a good business', 680, 552, { size: 50, col: BF.chalk, align: 'center', k: clamp(v('why') * 2 - 1) }); }
  s4Figure(c, 1170, 404, v('figure'), '$' + Math.round(v('count')), 'BILLION', { w: 620, h: 430, size: 236, subSize: 96 });
  if (v('source') > 0) hand(c, 'Buffett on CNBC, 2010', 1170, 700, { size: 44, col: BF.chalk, align: 'center', k: v('source') });
  // CLOSED 1985: on the plain wall of the mill's right wing, over everything (the coin included) while the panel leaves
  if (nk > 0 && cl < 1 && v('stamp') > 0) { c.save(); c.translate(inX - 1900 * cl, 0); bfStamp(c, 'CLOSED\n1985', M.x + 148, M.y + 118, v('stamp'), { size: 60, rot: -.06, solid: true }); c.restore(); }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
