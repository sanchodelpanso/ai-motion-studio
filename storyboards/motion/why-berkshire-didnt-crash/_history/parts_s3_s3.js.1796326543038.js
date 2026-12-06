// SC 03 · an-eighth: Seabury Stanton, the mill's boss, agrees $11.50 a share; the letter says $11 3/8; twelve and a half
// cents less; Buffett, furious, buys until he controls the company (May 1965) and fires Stanton; then the 2010 interview:
// "the dumbest stock I ever bought". Scene 2's things leave by scene 2's own part. Page pixels (1600 × 900).
// Plan: docs/buffett/plans/01-04-pilot.md, scene 3.
const S3_CLIP = 'clip-the-dumbest-stock-2010', S3_CROP = [0, 0, 40, 34];   // (the right and bottom edges trimmed: the broadcaster's corner mark)
const S3_WORDS = [['The', 40], ['dumbest', 60, 1, 'br'], ['stock', 60, 1], ['I', 60, 1], ['ever', 60, 1], ['bought', 60, 1], ['was…', 40, 0, 'br'], ['(drum', 40], ['roll', 40], ['here)', 40], ['Berkshire', 56, 0, 'br'], ['Hathaway.', 56]];
const S3_L = { x: 600, y: 520, w: 600, h: 520 };
function draw(c, p, ch, x) {
  const v = (k, d = 0) => ch[k] === undefined ? d : ch[k];
  c.save(); c.translate(-800, -450);
  const away = bfIO(v('away')), adx = -1500 * away;   // the letter, scrap and oval leave (beat 7)
  const gone = bfIO(v('gone')), gdx = -1700 * gone;   // everything left leaves for the clip (beat 9)
  // 1964 and Stanton
  bfTag(c, '1964', 196 + gdx, 170, v('y1964'), { size: 52 });
  const sk = v('stanton'), sOut = bfIO(v('fired')); if (sk > 0 && sOut < 1) bfCard(c, 'SEABURY STANTON', 625 - 1400 * sOut, 170, sk, { size: 64, sub: 'PRESIDENT, BERKSHIRE HATHAWAY', subSize: 30 });
  // the handshake: a scrap with $11.50 in pencil, ringed and ticked
  const sc = v('scrap');
  if (sc > 0 && away < 1) {
    const L = bfLand(sc);
    sheet(c, 1340 + adx, 270, 380, 220, { lift: L.lift, rot: .03, a: L.a, kx: { col: '#F4EFE2', rules: 34 } });
    if (v('note') > 0) hand(c, '$11.50 a share', 1172 + adx, 300, { size: 54, col: BF.navy, k: v('note') });
    if (v('ring') > 0) { markerLoop(c, 1290 + adx, 282, 130, 52, v('ring'), { col: BF.navy, lw: 4, seed: 3 }); marker(c, [[1440 + adx, 344], [1458 + adx, 362], [1494 + adx, 318]], { col: BF.navy, lw: 6, k: clamp(v('ring') * 2 - 1), seed: 8 }); }
  }
  // the letter: Berkshire Hathaway's letterhead, a few typed lines, the price line larger; 3/8 ringed in amber; struck through
  const lt = v('letter');
  if (lt > 0 && away < 1) {
    const L = S3_L, ly = L.y + 700 * (1 - bfOut(lt));
    sheet(c, L.x + adx, ly, L.w, L.h, { lift: 12, rot: -.01, kx: { col: '#FBFAF6' } }, (g) => {
      bfT(g, 'BERKSHIRE HATHAWAY INC.', 0, -212, { size: 34, track: 2 }); bfT(g, 'NEW BEDFORD, MASSACHUSETTS', 0, -176, { size: 28, track: 2, col: '#5C6474' });
      g.fillStyle = BF.navy; g.fillRect(-250, -152, 500, 2.5);
      const lines = [['Dear Stockholder:', -104], ['The Company offers to purchase', -56], ['shares of its Common Stock at', -16], ['in cash, net to the seller.', 96], ['Seabury Stanton, President', 168]];
      for (const [t, yy] of lines) bfT(g, t, -250, yy, { size: 28, font: 'mono', align: 'left', col: '#2D2A26' });
      bfT(g, '$11 3/8 per share', -250, 40, { size: 44, font: 'mono', w: 500, align: 'left', col: '#14120F' });
    });
    const T = pdAbove(c), px0 = L.x + adx - 250, py0 = ly + 40;
    if (v('ring38') > 0) markerLoop(T, px0 + 26.4 * 5.4, py0, 56, 36, v('ring38'), { col: BF.amber, lw: 7, seed: 5 });
    const st = v('strike'); if (st > 0) { marker(T, [[px0 - 14, py0 + 12], [px0 + 470, py0 - 14]], { col: BF.navy, lw: 6, k: clamp(st * 2), seed: 2 }); marker(T, [[px0 - 10, py0 - 10], [px0 + 470, py0 + 10]], { col: BF.navy, lw: 6, k: clamp(st * 2 - 1), seed: 4 }); }
  }
  // the difference
  if (v('oval') > 0 && away < 1) { const L = bfLand(v('oval')); c.save(); c.translate(1060 + adx, 470); c.scale(L.sc, L.sc); e2Paper(c, 0, 0, 320, 140, { col: BF.amber, lift: L.lift, a: L.a, fibre: .5, path: (g, w, h) => g.ellipse(0, 0, w / 2, h / 2, -.06, 0, Math.PI * 2) }, (g) => bfT(g, '−12.5¢', 0, 4, { size: 84 })); c.restore(); }
  // Buffett, furious, buying: his name card; the ruler of ownership; certificates up to CONTROL; May 1965
  bfCard(c, 'BUFFETT, 34', 1300 + gdx, 640, v('buffett'), { size: 70 });
  const ru = v('ruler');
  if (ru > 0) {
    const rdx = 1400 * (1 - bfOut(ru)) + gdx;
    sheet(c, 800 + rdx, 520, 1100, 60, { lift: 7, kx: { col: '#E9DDC2' } }, (g) => { g.fillStyle = BF.navy; for (let i = 0; i <= 10; i++) { const xx = -540 + i * 108; g.fillRect(xx - 1.5, -30, 3, i % 5 === 0 ? 26 : 14); } g.fillStyle = BF.red; });
    bfT(c, '0%', 260 + rdx, 580, { size: 30, col: '#4A5468' }); bfT(c, '100%', 1340 + rdx, 580, { size: 30, col: '#4A5468' });
    c.save(); c.fillStyle = BF.navy; c.beginPath(); c.moveTo(800 + rdx - 14, 566); c.lineTo(800 + rdx + 14, 566); c.lineTo(800 + rdx, 548); c.closePath(); c.fill(); c.restore();
    bfT(c, 'CONTROL', 800 + rdx, 596, { size: 36, track: 1.5 });
    const n = v('certs');
    for (let i = 0; i < 11; i++) { const k = clamp(n - i); if (k <= 0) continue; const L = bfLand(k); e2Paper(c, 325 + i * 40 + rdx, 440 - 40 * (1 - bfOut(k)), 150, 100, { col: '#F4F0E4', lift: L.lift * .7 + 4, a: L.a, rot: (hash(i, 3) - .5) * .06, fibre: .5 }, (g) => { g.strokeStyle = BF.green; g.lineWidth = 5; g.strokeRect(-66, -41, 132, 82); g.lineWidth = 1.5; g.strokeRect(-58, -33, 116, 66); g.fillStyle = 'rgba(31,138,91,.5)'; g.beginPath(); g.arc(40, 16, 11, 0, Math.PI * 2); g.fill(); g.fillStyle = 'rgba(31,42,60,.35)'; g.fillRect(-46, -16, 70, 5); g.fillRect(-46, -4, 54, 5); }); }
    bfTag(c, 'MAY 1965', 820 + rdx, 320, v('may'), { size: 56 });
  }
  // the 2010 interview in its taped frame; his words beside it; a navy stroke under Berkshire Hathaway
  const fr = v('frame');
  if (fr > 0) {
    const dx = -1300 * (1 - bfOut(fr));
    bfFrame(c, S3_CLIP, v('play'), 490 + dx, 440, 760, 526, { crop: S3_CROP });
    bfTag(c, 'CNBC · 18 OCT 2010', 320 + dx, 752, v('cnbc'), { size: 40 });
  }
  const sl = v('slip'); if (sl > 0) bfSlip(c, 1215, 450 + 140 * (1 - bfOut(sl)), 620, 420, S3_WORDS, v('words'), { a: clamp(sl * 3), sw: v('sw'), under: v('under'), underFrom: 10 });
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
