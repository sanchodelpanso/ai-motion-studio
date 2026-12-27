// SC 13 · zeros, on the mat (take zeros@mat). Scene 12's row of zeros lifts and a roll comes in at its left: the row
// is tape pulled from it; a wooden ruler under it reads 4.3 GB of zeros. The first 0 turns orange (write one zero);
// over the tape a large slip, ← 1 | copy 258, a line from it to the second place (corner marks), a ribbon from there
// back one place, a brace over the rest of the tape: 258; a red stamp MAX on the slip. The ruler goes; the slip shrinks
// into a grid of the same slip, × 16.6 million; every slip becomes a tile 10 and the grid fills with them; a card:
// 4.3 GB → 4.2 MB.
const ZMG = { cols: 8, rows: 4, x0: 380, px: 120, y0: 480, py: 78, w: 104, h: 64, size: 46, up: 130 };
function draw(c, p, ch, x) {
  const cv = (k) => clamp(ch[k] || 0), rise = cv('rise'), size = cv('size'), one = cv('one'), note = cv('note'), back = cv('back'), span = cv('span'), max = cv('max'), many = cv('many'), code = cv('code'), result = cv('result');
  c.save(); c.translate(-W / 2, -H / 2);
  const UP = eio(result), P = 78, y = lerp(450, 300, eio(rise)) - 560 * ein(result), RX = 170, shift = eio(rise) * 78, fx = 800 - P / 2 - 7 * P + shift, gone = clamp(many * 3);
  // scene 12's stamp leaves upward
  if (rise < .7) zmStamp(c, 800, 250 - 520 * ein(clamp(rise * 1.6)), 'ZIP BOMB', { size: 96, rot: -.03, pad: 30 });
  // the tape: zeros to the right edge; its roll at the left
  for (let i = -11; i <= 12; i++) { const tx = 800 - P / 2 + i * P + shift; if (tx < RX + 90 * rise) continue; zmTile(c, tx, y, '0', { w: 72, h: 104, size: 74, hi: i === -7 ? one : 0, lift: 4 + (i === -7 ? 6 * one : 0) }); }
  if (rise > 0) zmRoll(c, RX - 500 * (1 - eout(rise)), y, 120, { wid: 120 });
  zmRuler(c, 300 - 1500 * ein(clamp(many * 3)), 1300 - 1500 * ein(clamp(many * 3)), 470, { k: size, text: '4.3 GB of zeros', size: 42, h: 80 });
  // the note's parts on the tape: the place it fills, back one, and the 258 after it
  if (note > 0 && gone < 1) zmCorners(c, fx + P, y, 98, 130, { k: note * (1 - gone), lw: 6 });
  if (back > 0) zmRibbon(c, fx + P, fx, y - 58, 64, { k: back * (1 - gone), wid: 18 });
  if (span > 0) { zmBrace(c, fx + P - 36, 1560, y - 64, { k: span * 1.5 * (1 - gone), h: 28, up: 1 }); zmSlip(c, (fx + P + 1560) / 2, y - 140 - 620 * ein(gone), '258', { size: 60, w: 190, w8: 700, a: clamp(span * 3 - 1), col: ZM.orange, ink: '#FFF6E8', lift: 7 }); }
  if (note > 0 && gone < 1) zmLine(c, [[520, 168], [fx + P + 10, y - 74]], { k: clamp(note * 2 - .6) * (1 - gone), lw: 6, head: 15 });
  // the notes: one, large; then the same one again and again; then each a 2-bit code, and the grid fills with them
  const K = eio(code), cell = (m) => [ZMG.x0 + (m % ZMG.cols) * ZMG.px, ZMG.y0 - ZMG.up * UP + Math.floor(m / ZMG.cols) * ZMG.py];
  for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) {
    const n = j * 4 + i, first = n === 0, k = first ? note : clamp(many * 3.2 - 1 - n * .15); if (k <= 0) continue;
    const gx = 290 + i * 340, gy = 520 + j * 100, big = first ? 1 - eio(clamp(many * 3)) : 0, [tx, ty] = cell(j * ZMG.cols + i * 2);
    const px0 = lerp(gx, 620, big), py0 = lerp(gy, 120, big), s = lerp(1, 1.7, big), e = eout(k), px = lerp(px0, tx, K), py = lerp(py0, ty, K);
    if (K < .5) zmSlip(c, px, py + 20 * (1 - e), '← 1 | copy 258', { size: 34 * s, w: lerp(300, ZMG.w, K * 2) * s, h: 78 * s, w8: 700, a: clamp(k * 3), corners: big > .5 ? 1 : 0, rot: first ? -.012 * big : zpN(n, 3) * .02, lift: 5 });
    else zmTile(c, px, py, '10', { w: ZMG.w, h: ZMG.h, size: ZMG.size, hi: 1, lift: 4 });
  }
  if (code > 0) for (let m = 0; m < ZMG.cols * ZMG.rows; m++) { const r = Math.floor(m / ZMG.cols), q = m % ZMG.cols; if (r < 3 && q % 2 === 0) continue; const kk = clamp(code * 2.4 - .7 - hash(m, 4) * .6); if (kk <= 0) continue; const [tx, ty] = cell(m); zmTile(c, tx, ty - 16 * (1 - eout(kk)), '10', { w: ZMG.w, h: ZMG.h, size: ZMG.size, hi: 1, lift: 4 + 12 * (1 - eout(kk)), a: clamp(kk * 4) }); }
  if (max > 0 && gone < 1) zmStamp(c, 900, 72 - 300 * ein(gone), 'MAX', { k: max, size: 46, rot: .1 });
  if (many > .2) zmSlip(c, 800, 815 + 200 * ein(result), '× 16.6 million', { size: 60, w8: 700, a: clamp(many * 3 - .8), rot: -.01, lift: 7 });
  if (result > 0) zmCard(c, 800, 700 + 30 * (1 - eout(result)), [['4.3 GB → 4.2 MB', 66, 700, '#FFF6E8']], { a: clamp(result * 4), col: ZM.orange, w: 720, h: 112, rot: -.01, lift: 9 });
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
