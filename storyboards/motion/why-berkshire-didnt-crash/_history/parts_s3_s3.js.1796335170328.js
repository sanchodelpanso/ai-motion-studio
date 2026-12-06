// SC 03 · an-eighth: Seabury Stanton (his 1957 photograph, as a print) wants the shares back; Buffett's price, $11.50, on a
// notepad sheet; "Fine, we have a deal."; the offer arrives in the mail at $11 3/8; the difference is half a quarter,
// twelve and a half cents; Buffett refuses, buys until he controls the company (May 1965) and fires Stanton; then the
// 2010 interview: "the dumbest stock I ever bought". Page pixels (1600 × 900). Plan: docs/buffett/plans/01-04-pilot.md.
const S3_CLIP = 'clip-the-dumbest-stock-2010', S3_CROP = [0, 0, 40, 34];   // (the right and bottom edges trimmed: the broadcaster's corner mark)
const S3_WORDS = [['The', 50], ['dumbest', 76, 1], ['stock', 76, 1], ['I', 76, 1], ['ever', 76, 1], ['bought', 76, 1], ['was…', 46, 0, 'br'], ['(drum', 46], ['roll', 46], ['here)', 46], ['Berkshire', 58, 0, 'br'], ['Hathaway.', 58]];
const S3_DEAL = [['“Fine,', 72], ['we', 72], ['have', 72], ['a', 72, 0, 'br'], ['deal.”', 72, 1]];
const S3_P = { x: 330, y: 400, w: 430, h: 540 };   // Stanton's print
const S3_L = { x: 880, y: 490, w: 560, h: 660, cw: 27.6 };   // the letter (cw: a character of its price line)
function draw(c, p, ch, x) {
  const v = (k, d = 0) => ch[k] === undefined ? d : ch[k];
  c.save(); c.translate(-800, -450);
  const gone = bfIO(v('gone')), gdx = -1900 * gone;   // everything left leaves for the clip
  const away = bfIO(v('away')), adx = 1500 * away;    // the notepad sheet, the coin and the difference leave to the right
  const off = bfIO(v('off'));                         // the letter drops off the foot of the page
  bfTag(c, '1964', 150 + gdx, 96, v('y1964'), { size: 72 });
  // Stanton: the print, his name on a navy plate, his office under it; crossed out and dropped when he is fired
  const sk = v('stanton'), fo = bfIO(v('fired')), P = S3_P;
  if (sk > 0 && gone < 1 && fo < 1) {
    const L = bfLand(sk);
    c.save(); c.translate(P.x + gdx - 90 * fo, P.y + 1250 * fo * fo); c.rotate(-.5 * fo); c.scale(L.sc, L.sc);
    bfPrint(c, 'print-stanton', 0, 0, P.w, P.h, { rot: -.03, lift: L.lift + 4, a: L.a, fy: .3 });
    bfPlate(c, 'SEABURY STANTON', 8, P.h / 2 + 4, v('splate'), { size: 52 });
    bfTag(c, 'PRESIDENT, BERKSHIRE HATHAWAY', 12, P.h / 2 + 76, v('splate2'), { size: 27, col: BF.card, rot: .008 });
    const xo = v('xout'); if (xo > 0) { marker(c, [[-P.w / 2 + 34, -P.h / 2 + 44], [P.w / 2 - 34, P.h / 2 - 70]], { col: BF.red, lw: 16, k: clamp(xo * 2), seed: 6 }); marker(c, [[P.w / 2 - 34, -P.h / 2 + 44], [-P.w / 2 + 34, P.h / 2 - 70]], { col: BF.red, lw: 16, k: clamp(xo * 2 - 1), seed: 9 }); }
    c.restore();
  }
  // Buffett's price on a notepad sheet (large beside Stanton; to the top right when the letter comes)
  const sc = v('scrap'), pu = bfIO(v('pull')), mix = (a, b) => a + (b - a) * pu;
  if (sc > 0 && away < 1 && gone < 1) {
    const L = bfLand(sc);
    c.save(); c.translate(mix(1090, 1335) + adx, mix(290, 170)); c.scale(mix(1, .6) * L.sc, mix(1, .6) * L.sc);
    sheet(c, 0, 0, 620, 310, { lift: L.lift, rot: .025, a: L.a, kx: { col: '#F4EFE2', rules: 44 } });
    hand(c, 'Buffett\'s price:', -270, -84, { size: 42, col: '#4A5468', k: clamp(sc * 2 - 1) });
    if (v('note') > 0) { hand(c, '$11.50', -270, 78, { size: 150, col: BF.navy, k: clamp(v('note') * 1.4) }); hand(c, 'a share', 120, 78, { size: 48, col: BF.navy, k: clamp(v('note') * 3 - 2) }); }
    if (v('ring') > 0) markerLoop(c, -96, 26, 205, 92, v('ring'), { col: BF.amber, lw: 8, seed: 3 });
    c.restore();
  }
  // Stanton's answer, in his own words, on an aged slip
  const dl = v('deal');
  if (dl > 0 && pu < 1 && gone < 1) {
    const sx = 1090 + 1200 * pu, sy = 660 + 140 * (1 - bfOut(dl));
    bfSlip(c, sx, sy, 560, 250, S3_DEAL, v('dealWords'), { a: clamp(dl * 3), sw: v('dealSw'), rot: -.012, pad: 50 });
    bfPlate(c, 'STANTON', sx - 190, sy - 128, clamp(dl * 2 - .6), { size: 30 });
  }
  // the offer in the mail: Berkshire Hathaway's letterhead, typed, the price line larger; 3/8 ringed; struck; REFUSED
  const lt = v('letter');
  if (lt > 0 && off < 1 && gone < 1) {
    const R = S3_L, lx = R.x + gdx, ly = R.y + 950 * (1 - bfOut(lt)) + 1150 * off * off, tx = -R.w / 2 + 44;
    sheet(c, lx, ly, R.w, R.h, { lift: 13, rot: -.012, kx: { col: '#FBFAF6' } }, (g) => {
      const lp = _asset('letter-paper'); if (lp && lp.img) { g.save(); g.globalAlpha = .85; g.drawImage(lp.img, -R.w / 2, -R.h / 2, R.w, R.h); g.restore(); }
      bfT(g, 'BERKSHIRE HATHAWAY INC.', 0, -268, { size: 42, track: 2 }); bfT(g, 'NEW BEDFORD, MASSACHUSETTS', 0, -228, { size: 24, track: 3.5, col: '#5C6474' });
      g.fillStyle = BF.navy; g.fillRect(tx, -202, R.w - 88, 2.5);
      bfT(g, 'May 6, 1964', R.w / 2 - 44, -166, { size: 25, font: 'mono', align: 'right', col: '#2D2A26' });
      const lines = [['To the Stockholders:', -110], ['The Company offers to purchase', -58], ['shares of its Common Stock at', -18], ['in cash, net to the seller.', 104], ['Seabury Stanton, President', 216]];
      for (const [t, yy] of lines) bfT(g, t, tx, yy, { size: 26, font: 'mono', align: 'left', col: '#2D2A26' });
      bfT(g, '$11 3/8 per share', tx, 44, { size: 46, font: 'mono', w: 500, align: 'left', col: '#14120F' });
      marker(g, [[tx + 6, 176], [tx + 60, 160], [tx + 90, 182], [tx + 150, 158], [tx + 215, 172]], { col: '#1F2A3C', lw: 3, seed: 12 });   // (a signature's scrawl)
    });
    const px0 = lx - R.w / 2 + 44, py0 = ly + 44;
    if (v('ring38') > 0) markerLoop(c, px0 + R.cw * 5.5, py0, 64, 40, v('ring38'), { col: BF.amber, lw: 8, seed: 5 });
    const st = v('strike'); if (st > 0) marker(c, [[px0 - 16, py0 + 8], [px0 + 484, py0 - 10]], { col: BF.red, lw: 9, k: st, seed: 2 });
    bfStamp(c, 'REFUSED', lx + 30, ly + 150, v('refused'), { size: 88, rot: -.13 });
  }
  // the difference: a pencil arrow from his price to the letter's; a quarter sawn in half; the amber oval
  if (v('link') > 0 && away < 1) handArrow(c, 1290 + adx, 276, 1178 + adx, 520, v('link'), { col: BF.navy, lw: 5, bend: -.22, head: 22 });
  const cn = v('coin'); if (cn > 0 && away < 1) { const L = bfLand(cn); bfQuarter(c, 1370 + adx, 480, 104 * L.sc, { a: L.a, lift: L.lift, cut: v('cut') }); }
  if (v('oval') > 0 && away < 1) { const L = bfLand(v('oval')); c.save(); c.translate(1368 + adx, 706); c.scale(L.sc, L.sc); e2Paper(c, 0, 0, 380, 160, { col: BF.amber, lift: L.lift, a: L.a, fibre: .5, path: (g, w, h) => g.ellipse(0, 0, w / 2, h / 2, -.05, 0, Math.PI * 2) }, (g) => bfT(g, '−12.5¢', 0, 4, { size: 104 })); c.restore(); }
  // Buffett, buying: his name card; the ruler of ownership; certificates up to CONTROL; May 1965
  bfCard(c, 'BUFFETT, 34', 1330 + gdx, 190, v('buffett'), { size: 84 });
  const ru = v('ruler');
  if (ru > 0 && gone < 1) {
    const rdx = 1300 * (1 - bfOut(ru)) + gdx, X0 = 640, X1 = 1500, Y = 640, XM = (X0 + X1) / 2;
    sheet(c, XM + rdx, Y, X1 - X0 + 40, 64, { lift: 7, kx: { col: '#E9DDC2' } }, (g) => { g.fillStyle = BF.navy; for (let i = 0; i <= 10; i++) { const xx = -(X1 - X0) / 2 + i * (X1 - X0) / 10; g.fillRect(xx - 1.5, -32, 3, i % 5 === 0 ? 28 : 15); } });
    bfT(c, '0%', X0 + rdx, Y + 66, { size: 38, col: '#4A5468' }); bfT(c, '100%', X1 + rdx, Y + 66, { size: 38, col: '#4A5468' });
    c.save(); c.fillStyle = BF.navy; c.beginPath(); c.moveTo(XM + rdx - 15, Y + 52); c.lineTo(XM + rdx + 15, Y + 52); c.lineTo(XM + rdx, Y + 32); c.closePath(); c.fill(); c.restore();
    bfT(c, 'CONTROL', XM + rdx, Y + 84, { size: 46, track: 1.5 });
    const n = v('certs');
    for (let i = 0; i < 11; i++) { const k = clamp(n - i); if (k <= 0) continue; const L = bfLand(k); e2Paper(c, X0 + 86 + i * 37 + rdx, Y - 106 - 44 * (1 - bfOut(k)), 196, 128, { col: '#F4F0E4', lift: L.lift * .7 + 4, a: L.a, rot: (hash(i, 3) - .5) * .07, fibre: .5 }, (g) => { g.strokeStyle = BF.green; g.lineWidth = 6; g.strokeRect(-88, -54, 176, 108); g.lineWidth = 1.5; g.strokeRect(-78, -44, 156, 88); bfT(g, 'BERKSHIRE HATHAWAY', 0, -24, { size: 15, track: 1, col: BF.navy }); g.fillStyle = 'rgba(31,138,91,.5)'; g.beginPath(); g.arc(48, 20, 13, 0, Math.PI * 2); g.fill(); g.fillStyle = 'rgba(31,42,60,.35)'; g.fillRect(-56, 2, 76, 5); g.fillRect(-56, 16, 58, 5); }); }
    bfTag(c, 'MAY 1965', XM + 170 + rdx, 396, v('may'), { size: 64 });
  }
  // the 2010 interview in its taped frame; his words beside it; a navy stroke under Berkshire Hathaway
  const fr = v('frame');
  if (fr > 0) {
    const dy = 800 * (1 - bfOut(fr));   // (up from below, clear of what leaves to the left)
    bfFrame(c, S3_CLIP, v('play'), 470, 440 + dy, 760, 526, { crop: S3_CROP });
    bfTag(c, 'CNBC · 18 OCT 2010', 300, 752 + dy, v('cnbc'), { size: 44 });
  }
  const sl = v('slip'); if (sl > 0) bfSlip(c, 1205, 450 + 140 * (1 - bfOut(sl)), 660, 500, S3_WORDS, v('words'), { a: clamp(sl * 3), sw: v('sw'), under: v('under'), underFrom: 10 });
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
