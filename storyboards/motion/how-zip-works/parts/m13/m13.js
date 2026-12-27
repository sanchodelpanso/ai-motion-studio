// SC 13 · zeros, on the mat (take zeros@mat). Scene 12's row of zeros lifts and a roll comes in at its left: the row
// is tape pulled from it; a wooden ruler under it reads 4.3 GB of zeros. The first 0 turns orange (write one zero);
// over the tape a large slip, ← 1 | copy 258, a line from it to the second place (corner marks), a ribbon from there
// back one place, a brace over the rest of the tape: 258; a red stamp MAX on the slip. The ruler goes; the slip shrinks
// into a grid of the same slip, × 16.6 million; every slip becomes a tile 10 and the grid fills with them; a card:
// 4.3 GB → 4.2 MB.
const ZMG = { cols: 8, rows: 4, x0: 380, px: 120, y0: 480, py: 78, w: 104, h: 64, size: 46, up: 200 };
// As the references set it: the zeros are printed large on a broad tape off a roll lying on the mat (scene 12's tiles turn
// into it), the one zero written marked by orange corners; a wooden ruler under it, 4.3 GIGABYTES OF ZEROS; when the
// notes multiply the ruler moves to the foot of the frame and runs on to 16.6 MILLION NOTES, then 2 BITS EACH.
function draw(c, p, ch, x) {
  const cv = (k) => clamp(ch[k] || 0), rise = cv('rise'), size = cv('size'), one = cv('one'), note = cv('note'), back = cv('back'), span = cv('span'), max = cv('max'), many = cv('many'), code = cv('code'), result = cv('result');
  c.save(); c.translate(-W / 2, -H / 2);
  const UP = eio(result), RI = eio(rise), PP = 112, X0 = 340, y = lerp(450, 360, RI) - 640 * ein(result), RX = 170, gone = clamp(many * 3), th = lerp(104, 150, RI), fx = X0, fy = y;
  // scene 12's stamp leaves upward
  if (rise < .7) zmStamp(c, 800, 250 - 520 * ein(clamp(rise * 1.6)), 'ZIP BOMB', { size: 96, rot: -.03, pad: 30 });
  // the tape: scene 12's tiles become zeros printed on it; its roll at the left
  if (rise > 0) zmStrip(c, RX, 1700, y, th, { a: clamp(rise * 2.5) });
  const tf = 1 - eio(clamp(rise * 1.6 - .4)), zs = lerp(74, 104, RI);
  for (let j = -11; j <= 12; j++) {
    const tx = lerp(800 - 39 + j * 78, X0 + (j + 7) * PP, RI); if (tx < RX + 60 * RI || tx > 1700) continue; const mark = j === -7 ? one : 0, pa = Math.max(tf, mark);
    if (pa > .003) zmTile(c, tx, y - 6 * mark, '', { w: lerp(72, 98, RI), h: lerp(104, 134, RI), a: pa, hi: mark, lift: 4 + 6 * mark });
    zpText(c, '0', tx, y + 4 - 6 * mark, { size: zs, w: 700, col: ZM.ink });
  }
  if (rise > 0) zmRoll(c, RX - 500 * (1 - eout(rise)), y, 128, { wid: 140 });
  // the ruler: under the tape, then (as the notes multiply) at the foot of the frame, running on to what they come to
  { const mv = eio(clamp(many * 2)), ry = lerp(560, 812, mv), r0 = lerp(300, 150, mv), r1 = lerp(1300, 1450, mv), sw = code > 0 ? clamp(Math.abs(code * 3 - 1)) : 1;
    zmRuler(c, r0, r1, ry, { k: size, text: '4.3 GIGABYTES OF ZEROS', size: 40, h: 90, tail: code * 3 < 1 ? '16.6 MILLION NOTES' : '2 BITS EACH', tk: clamp(many * 2 - .6), tailA: sw, tailW: 500 }); }
  // the note's parts on the tape: the place it fills, back one, and the 258 after it
  if (note > 0 && gone < 1) zmCorners(c, fx + PP, fy, PP - 6, th + 14, { k: note * (1 - gone), lw: 6 });
  if (back > 0) zmArrowStrip(c, fx + PP, fx + 8, fy - th / 2 - 6, fy - th / 2 - 22, 22, { k: back * (1 - gone), W: 17 });   // a low hop: the note card sits just above it
  if (span > 0) { zmBrace(c, fx + PP - 48, 1560, fy - th / 2 - 22, { k: span * 1.5 * (1 - gone), h: 28, up: 1 }); zmSlip(c, (fx + PP + 1560) / 2, fy - th / 2 - 100 - 620 * ein(gone), '258', { size: 60, w: 190, w8: 700, a: span > .34 ? 1 : 0, col: ZM.orange, ink: '#FFF6E8', lift: 7 + 30 * (1 - eout(clamp(span * 3 - 1))) }); }
  if (note > 0 && gone < 1) zmLine(c, [[560, 250], [fx + PP + 4, fy - th / 2 - 14]], { k: clamp(note * 2 - .6) * (1 - gone), lw: 6, head: 15 });
  // the notes: one, large; then the same one again and again; then each a 2-bit code, and the grid fills with them
  const K = eio(code), cell = (m) => [ZMG.x0 + (m % ZMG.cols) * ZMG.px, ZMG.y0 - ZMG.up * UP + Math.floor(m / ZMG.cols) * ZMG.py];
  for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) {
    const n = j * 4 + i, first = n === 0, k = first ? note : clamp(many * 3.2 - 1 - n * .15); if (k <= 0) continue;
    const gx = 290 + i * 340, gy = 505 + j * 96, big = first ? 1 - eio(clamp(many * 3)) : 0, [tx, ty] = cell(j * ZMG.cols + i * 2);
    const px0 = lerp(gx, 570, big), py0 = lerp(gy, 180, big), s = lerp(1, 1.7, big), e = eout(k), px = lerp(px0, tx, K), py = lerp(py0, ty, K);
    if (K < .5) zmSlip(c, px, py + 20 * (1 - e), '← 1 | copy 258', { size: 34 * s, w: lerp(300, ZMG.w, K * 2) * s, h: 78 * s, w8: 700, a: clamp(k * 3), corners: big > .5 ? 1 : 0, rot: first ? -.012 * big : zpN(n, 3) * .02, lift: 5 });
    else zmTile(c, px, py, '10', { w: ZMG.w, h: ZMG.h, size: ZMG.size, hi: 1, lift: 4 });
  }
  if (code > 0) for (let m = 0; m < ZMG.cols * ZMG.rows; m++) { const r = Math.floor(m / ZMG.cols), q = m % ZMG.cols; if (r < 3 && q % 2 === 0) continue; const kk = clamp(code * 2.4 - .7 - hash(m, 4) * .6); if (kk <= 0) continue; const [tx, ty] = cell(m); zmTile(c, tx, ty - 90 * (1 - eout(kk)), '10', { w: ZMG.w, h: ZMG.h, size: ZMG.size, hi: 1, lift: 4 + 26 * (1 - eout(kk)) }); }
  if (max > 0 && gone < 1) zmStamp(c, 1010, 86 - 400 * ein(gone), 'MAX', { k: max, size: 46, rot: .08 });
  if (result > 0) zmCard(c, 800, 640 + 30 * (1 - eout(result)), [['4.3 GB → 4.2 MB', 66, 700, '#FFF6E8']], { a: clamp(result * 4), col: ZM.orange, w: 720, h: 112, rot: -.01, lift: 9 });
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
