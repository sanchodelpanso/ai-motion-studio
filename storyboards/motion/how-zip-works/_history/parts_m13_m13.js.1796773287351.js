// SC 13 · zeros, on the mat (take zeros@mat). Scene 12's row of zeros lifts to the top and a roll comes in at its left:
// the row is tape pulled from it. A slip: 4.3 GB. The first 0 turns orange (write one zero); under the tape a large
// slip in corner marks: ← 1 | copy 258; a ribbon from the second place back to the first; a brace along the tape: 258.
// A stamp MAX on the slip. Then the same slip again and again, filling the mat: × 16.6 million. Every slip shrinks to
// a tile 10: the mat is a grid of 10s. A card: 4.3 GB → 4.2 MB.
function draw(c, p, ch, x) {
  const cv = (k) => clamp(ch[k] || 0), rise = cv('rise'), size = cv('size'), one = cv('one'), note = cv('note'), back = cv('back'), span = cv('span'), max = cv('max'), many = cv('many'), code = cv('code'), result = cv('result');
  c.save(); c.translate(-W / 2, -H / 2);
  const P = 78, y = lerp(450, 250, eio(rise)), RX = 96, shift = eio(rise) * 78;
  if (rise < .6) zmStamp(c, 800, 250 - 300 * ein(clamp(rise * 2)), 'ZIP BOMB', { size: 96, rot: -.03, pad: 30, a: 1 - clamp(rise * 2.5) });
  // the tape: zeros to the right edge; its roll at the left
  for (let i = -11; i <= 12; i++) { const tx = 800 - P / 2 + i * P + shift; if (tx < RX + 120 * rise) continue; const first = i === -7; zmTile(c, tx, y, '0', { w: 72, h: 104, size: 74, hi: first ? one : 0, lift: 4 + (first ? 6 * one : 0) }); }
  if (rise > 0) zmRoll(c, RX - 500 * (1 - eout(rise)), y, 120, { wid: 120 });
  const fx = 800 - P / 2 - 7 * P + shift;
  if (size > 0) zmSlip(c, 1330, y - 150 + 20 * (1 - eout(size)), '4.3 GB of zeros', { size: 56, w8: 700, a: clamp(size * 3) * (1 - clamp(many * 3)), rot: .015, lift: 8 });
  // the note: back one, copy 258
  const na = 1 - clamp(many * 2.5);
  if (back > 0 && na > 0) zmRibbon(c, fx + P, fx, y - 60, 70, { k: back, wid: 18, a: na });
  if (span > 0 && na > 0) { zmBrace(c, fx + P - 36, 1590, y + 72, { k: span * 1.5, h: 28, a: na }); zmSlip(c, 1010, y + 150, '258', { size: 60, w: 190, w8: 700, a: clamp(span * 3 - 1) * na, col: ZM.orange, ink: '#FFF6E8', lift: 7 }); }
  // the notes: one, large; then the same one again and again; then each is a 2-bit code
  const cols = 4, rows = 3, gx0 = 290, gx1 = 1310, gy0 = 450, gy1 = 710, K = eio(code);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const n = j * cols + i, first = n === 0, k = first ? note : clamp(many * 3.2 - n * .18); if (k <= 0) continue;
    const gx = gx0 + i * (gx1 - gx0) / (cols - 1), gy = gy0 + j * (gy1 - gy0) / (rows - 1), big = first ? 1 - eio(clamp(many * 3)) : 0;
    const px = lerp(gx, 560, big), py = lerp(gy, y + 330, big), s = lerp(1, 1.7, big), e = eout(k);
    if (K < 1) zmSlip(c, px, py + 20 * (1 - e), '← 1 | copy 258', { size: 34 * s, w: lerp(300, 90, K) * s, h: lerp(78, 90, K) * s, w8: 700, a: clamp(k * 3) * (1 - K), corners: big > .5 ? 1 : 0, rot: first ? -.012 * big : zpN(n, 3) * .02, lift: 5 });
    if (K > 0) zmTile(c, px, py, '10', { w: lerp(320, 130, K), h: lerp(80, 96, K), size: 60, a: K, hi: 1, lift: 4 });
  }
  if (max > 0 && many < .3) zmStamp(c, 930, y + 262, 'MAX', { k: max, size: 46, rot: .1, a: 1 - clamp(many * 4) });
  if (many > .2 && result <= 0) zmSlip(c, 800, 815, '× 16.6 million', { size: 62, w8: 700, a: clamp(many * 3 - .8), rot: -.01, lift: 7 });
  if (result > 0) zmCard(c, 800, 815 + 30 * (1 - eout(result)), [['4.3 GB → 4.2 MB', 66, 700, '#FFF6E8']], { a: clamp(result * 3), col: ZM.orange, w: 720, h: 112, rot: -.01, lift: 9 });
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
