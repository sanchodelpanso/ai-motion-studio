// SC 03 · an-eighth: Seabury Stanton (his 1957 photograph, as a print) wants the shares back; Buffett's price, $11.50, on a
// notepad sheet; "Fine, we have a deal." highlighted in his own 2014 letter; the offer arrives in the mail at $11 3/8; the difference is half a quarter,
// twelve and a half cents; Buffett refuses, buys until he controls the company (May 1965) and fires Stanton; then the
// 2010 interview: "the dumbest stock I ever bought". Page pixels (1600 × 900). Plan: docs/buffett/plans/01-04-pilot.md.
const S3_SHOT = 'ft-2010-cnbc';   // (round 4: full screen; scripts/buffett/footage.py, his line from 2.42 s into the shot)
const S3_WORDS = [['The', 52], ['dumbest', 62, 1], ['stock', 62, 1], ['I', 62, 1], ['ever', 62, 1], ['bought', 62, 1], ['was…', 52], ['(drum', 46, 0, 'br'], ['roll', 46], ['here)', 46], ['Berkshire', 62], ['Hathaway.', 62]];
const S3_P = { x: 330, y: 400, w: 430, h: 540 };   // Stanton's print
const S3_L = { x: 915, y: 495, w: 560, h: 660, cw: 27.6 };   // the letter (cw: a character of its price line)
/** A Berkshire Hathaway share certificate, w wide (green engraved border). */
function s3Cert(c, x, y, k, o = {}) {
  const { rot = 0, w = 264 } = o; if (k <= 0) return; const L = bfLand(k), s = w / 264;
  c.save(); c.translate(x, y); c.scale(s, s);
  e2Paper(c, 0, 0, 264, 172, { col: '#F4F0E4', lift: L.lift * .7 + 4, a: L.a, rot, fibre: .5 }, (g) => { g.strokeStyle = BF.green; g.lineWidth = 8; g.strokeRect(-118, -72, 236, 144); g.lineWidth = 2; g.strokeRect(-105, -59, 210, 118); bfT(g, 'BERKSHIRE HATHAWAY', 0, -30, { size: 17.5, track: 1, col: BF.navy }); bfT(g, 'COMMON STOCK', 0, -6, { size: 13, track: 2, col: '#4A5468' }); g.fillStyle = 'rgba(31,138,91,.5)'; g.beginPath(); g.arc(64, 30, 17, 0, Math.PI * 2); g.fill(); g.fillStyle = 'rgba(31,42,60,.35)'; g.fillRect(-76, 18, 100, 6); g.fillRect(-76, 36, 76, 6); });
  c.restore();
}
function draw(c, p, ch, x) {
  const v = (k, d = 0) => ch[k] === undefined ? d : ch[k];
  c.save(); c.translate(-800, -450);
  const gone = bfIO(v('gone')), gdx = -1900 * gone;   // everything left leaves for the clip
  const away = bfIO(v('away')), adx = 1500 * away;    // the notepad sheet, the coin and the difference leave to the right
  const off = bfIO(v('off'));                         // the letter drops off the foot of the page
  // Stanton: the print (large in the middle while he is the subject, then at the left), his name on a navy plate, his
  // office under it; stepped aside while the camera is on the letter; crossed out and dropped when he is fired
  const sk = v('stanton'), fo = bfIO(v('fired')), P = S3_P, sd = bfIO(v('side')), as = bfIO(v('aside')), ps = 1.1 + (1 - 1.1) * sd;
  const pcx = 800 + (P.x - 800) * sd - 520 * as + gdx, pcy = 440 + (P.y - 440) * sd;
  bfTag(c, '1964', pcx - 150 * ps, pcy - 300 * ps, v('y1964'), { size: 72, sc: ps });
  if (sk > 0 && gone < 1 && fo < 1) {
    const L = bfLand(sk);
    c.save(); c.translate(pcx - 90 * fo, pcy + 1250 * fo * fo); c.rotate(-.5 * fo); c.scale(L.sc * ps, L.sc * ps);
    bfCut(c, 'cut-stanton', 0, -10, P.h + 20, { rot: -.03, lift: L.lift + 4, a: L.a });   // (his print cut from its ground: style-3's halftone people)
    bfPlate(c, 'SEABURY STANTON', 8, P.h / 2 + 4, v('splate'), { size: 52 });
    cgCaps(c, 'PRESIDENT, BERKSHIRE HATHAWAY', 12, P.h / 2 + 70, { size: 28, track: 1.5, a: clamp(v('splate2') * 3) });
    const xo = v('xout'); if (xo > 0) { marker(c, [[-P.w / 2 + 34, -P.h / 2 + 44], [P.w / 2 - 34, P.h / 2 - 70]], { col: BF.red, lw: 16, k: clamp(xo * 2), seed: 6 }); marker(c, [[P.w / 2 - 34, -P.h / 2 + 44], [-P.w / 2 + 34, P.h / 2 - 70]], { col: BF.red, lw: 16, k: clamp(xo * 2 - 1), seed: 9 }); }
    c.restore();
  }
  // the shares he wants back: three certificates beside him, a pencil arrow to him (they leave as he steps aside)
  const bk = v('back'), bo = bfIO(v('backOut'));
  if (bk > 0 && bo < 1) { const bx = 1300 + 900 * bo; for (let i = 0; i < 3; i++) s3Cert(c, bx - 46 + i * 46, 470 - 40 + i * 40 - 40 * (1 - bfOut(clamp(bk - i))), clamp(bk - i), { w: 380, rot: -.1 + i * .08 }); handArrow(c, 1150 + 900 * bo, 330, 1052 + 900 * bo, 372, clamp(bk - 2.2), { col: BF.navy, lw: 6, bend: .3, head: 24 }); }
  // Buffett's price on a notepad sheet; Stanton's answer, in his own words, on an aged slip (both leave when the letter comes)
  const sc = v('scrap'), pu = bfIO(v('pull')), pdx = 1300 * pu;
  if (sc > 0 && pu < 1 && gone < 1) {
    const L = bfLand(sc);
    c.save(); c.translate(1100 + pdx, 270); c.scale(L.sc, L.sc);
    sheet(c, 0, 0, 640, 320, { lift: L.lift, rot: .025, a: L.a, kx: { col: '#F4EFE2', rules: 44 } });
    hand(c, 'Buffett\'s price:', -280, -88, { size: 42, col: '#4A5468', k: clamp(sc * 2 - 1) });
    if (v('note') > 0) { hand(c, '$11.50', -280, 82, { size: 156, col: BF.navy, k: clamp(v('note') * 1.4) }); hand(c, 'a share', 126, 82, { size: 50, col: BF.navy, k: clamp(v('note') * 3 - 2) }); }
    if (v('ring') > 0) markerLoop(c, -100, 30, 214, 96, v('ring'), { col: BF.amber, lw: 8, seed: 3 });
    c.restore();
  }
  const dl = v('deal');
  if (dl > 0 && pu < 1 && gone < 1) {
    // the handshake as evidence: Buffett's own telling of it, in his 2014 letter to the shareholders, the highlighter on Stanton's words as they are said
    const sx = 1100 + pdx, sy = 652;
    bfDoc(c, sx, sy, 700, 356, dl, { head: 'LETTER TO THE SHAREHOLDERS', sub: '2014', top: 1, bottom: 2, hi: v('dealSw'), lines: [{ t: 'I answered $11.50, and he said,', size: 38 }, { t: '“Fine, we have a deal.”', size: 56, w: 600, hi: [0, 1] }] });
    bfPlate(c, 'BUFFETT, 50 YEARS LATER', sx - 150, sy - 186, clamp(dl * 2 - .7), { size: 32 });
  }
  // the offer in the mail: Berkshire Hathaway's letterhead, typed, the price line larger; 3/8 ringed; struck; REFUSED
  const lt = v('letter');
  if (lt > 0 && off < 1 && gone < 1) {
    const R = S3_L, lx = R.x + gdx, ly = R.y + 950 * (1 - bfOut(lt)) + 1150 * off * off, tx = -R.w / 2 + 44;
    sheet(c, lx, ly, R.w, R.h, { lift: 13, rot: -.012, kx: { col: '#EEE4CB' } }, (g) => {
      const lp = _asset('letter-paper'); if (lp && lp.img) { g.save(); g.globalAlpha = .5; g.drawImage(lp.img, -R.w / 2, -R.h / 2, R.w, R.h); g.restore(); }
      // aged: fibre, a warm vignette, foxing (style-3's letter)
      e2Fibre(g, -R.w / 2, -R.h / 2, R.w, R.h, .9);
      const vg = g.createRadialGradient(0, 0, R.w * .3, 0, 0, Math.hypot(R.w, R.h) * .6); vg.addColorStop(0, 'rgba(150,110,50,0)'); vg.addColorStop(1, 'rgba(150,110,50,.28)'); g.fillStyle = vg; g.fillRect(-R.w / 2, -R.h / 2, R.w, R.h);
      g.fillStyle = 'rgba(140,96,40,.16)'; for (let f = 0; f < 24; f++) { g.beginPath(); g.arc(-R.w / 2 + R.w * hash(f, 91), -R.h / 2 + R.h * hash(f, 92), 1.5 + 6 * Math.pow(hash(f, 93), 3), 0, Math.PI * 2); g.fill(); }
      bfT(g, 'BERKSHIRE HATHAWAY INC.', 0, -268, { size: 42, track: 2, col: '#2B2418' }); bfT(g, 'NEW BEDFORD, MASSACHUSETTS', 0, -228, { size: 24, track: 3.5, col: '#6A5A40' });
      g.fillStyle = '#2B2418'; g.fillRect(tx, -202, R.w - 88, 2.5); g.fillRect(tx, -196, R.w - 88, .8);
      bfT(g, 'May 6, 1964', R.w / 2 - 44, -166, { size: 25, font: 'mono', align: 'right', col: '#2D2A26' });
      const lines = [['To the Stockholders:', -110], ['The Company offers to purchase', -58], ['shares of its Common Stock at', -18], ['in cash, net to the seller.', 104], ['Seabury Stanton, President', 216]];
      for (const [t, yy] of lines) bfT(g, t, tx, yy, { size: 26, font: 'mono', align: 'left', col: '#2D2A26' });
      bfT(g, '$11 3/8 per share', tx, 44, { size: 46, font: 'mono', w: 500, align: 'left', col: '#14120F' });
      marker(g, [[tx + 6, 176], [tx + 60, 160], [tx + 90, 182], [tx + 150, 158], [tx + 215, 172]], { col: '#1F2A3C', lw: 3, seed: 12 });   // (a signature's scrawl)
    });
    const px0 = lx - R.w / 2 + 44, py0 = ly + 44;
    if (v('ring38') > 0) cgRing(c, px0 + R.cw * 5.5, py0, 64, 40, v('ring38'), { lw: 10, seed: 5 });
    const st = v('strike'); if (st > 0) marker(c, [[px0 - 16, py0 + 8], [px0 + 484, py0 - 10]], { col: BF.red, lw: 9, k: st, seed: 2 });
    bfStamp(c, 'REFUSED', lx + 30, ly + 150, v('refused'), { size: 88, rot: -.13 });
  }
  // the difference, beside the letter: what was agreed, in pencil, with an arrow to the letter's price; a quarter sawn in
  // half; the amber oval
  const ag = v('agreed');
  if (ag > 0 && away < 1) { hand(c, 'agreed:', 1250 + adx, 286, { size: 44, col: '#4A5468', k: clamp(ag * 3) }); hand(c, '$11.50', 1250 + adx, 352, { size: 76, col: BF.navy, k: clamp(ag * 2 - .4) }); handArrow(c, 1300 + adx, 378, 1212 + adx, 528, clamp(ag * 2 - 1), { col: BF.navy, lw: 5, bend: .2, head: 20 }); }
  const cn = v('coin'); if (cn > 0 && away < 1) { const L = bfLand(cn); bfQuarter(c, 1382 + adx, 520, 112 * L.sc, { a: L.a, lift: L.lift, cut: v('cut') }); }
  if (v('oval') > 0 && away < 1) { const L = bfLand(v('oval')); c.save(); c.translate(1362 + adx, 730); c.scale(L.sc, L.sc); e2Paper(c, 0, 0, 380, 160, { col: BF.amber, lift: L.lift, a: L.a, fibre: .5, path: (g, w, h) => g.ellipse(0, 0, w / 2, h / 2, -.05, 0, Math.PI * 2) }, (g) => bfT(g, '−12.5¢', 0, 4, { size: 104 })); c.restore(); }
  // Buffett, buying: his name card; certificates along a track until they reach CONTROL; May 1965
  cgTape(c, 'BUFFETT, 34', 1335 + gdx, 130, v('buffett'), { size: 66, rot: .012, seed: 31 });
  const ru = v('ruler');
  if (ru > 0 && gone < 1) {
    const rdx = 1300 * (1 - bfOut(ru)) + gdx, X0 = 640, X1 = 1510, Y = 700, XC = 1400;
    sheet(c, (X0 + X1) / 2 + rdx, Y, X1 - X0, 56, { lift: 7, kx: { col: '#E9DDC2' } }, (g) => { g.fillStyle = BF.navy; for (let i = 0; i <= 20; i++) { const xx = -(X1 - X0) / 2 + 20 + i * (X1 - X0 - 40) / 20; g.fillRect(xx - 1.5, -28, 3, i % 5 === 0 ? 26 : 13); } });
    c.save(); c.fillStyle = BF.navy; c.beginPath(); c.moveTo(XC + rdx - 16, Y + 50); c.lineTo(XC + rdx + 16, Y + 50); c.lineTo(XC + rdx, Y + 28); c.closePath(); c.fill(); c.restore();
    bfT(c, 'CONTROL', XC + rdx, Y + 84, { size: 50, track: 1.5 });
    const n = v('certs');
    for (let i = 0; i < 11; i++) s3Cert(c, X0 + 180 + i * 52 + rdx, Y - 168 - 44 * (1 - bfOut(clamp(n - i))), clamp(n - i), { w: 330, rot: (hash(i, 3) - .5) * .07 });
    bfTag(c, 'MAY 1965', 1010 + rdx, 344, v('may'), { size: 84 });
  }
  // the 2010 interview, full screen (dissolving up over the page); dated; his words on a slip in the lower third, a navy stroke under Berkshire Hathaway
  const fr = v('frame');
  if (fr > 0) { bfFootage(c, S3_SHOT, v('play'), { k: fr, z: 1 + .04 * clamp((v('play') - 2) / 7), fx: .62, fy: .35, low: v('low') }); bfTag(c, 'CNBC · 18 OCT 2010', 336, 128, v('cnbc'), { size: 44 }); }
  const sl = v('slip'); if (sl > 0) bfSlip(c, 800, 752 + 140 * (1 - bfOut(sl)), 1240, 200, S3_WORDS, v('words'), { a: clamp(sl * 3), sw: v('sw'), under: v('under'), underFrom: 10, rot: -.008, pad: 56 });
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
