// SC 13 · zeros (bench). S12's two 0 tiles at centre; the camera pulls back as zeros ripple out to a row across the
// frame; a paper roll rolls in at the left and the row runs off it on a tape, and keeps coming; the ruler: 4.3 GB. The
// row lifts; tweezers set down one 0; a note lands beside it, written as said: ← 1 |— 258 —|, an amber arc back to the
// 0; 258 underlined; the same note lands again and again, a stack, × 16,647,160 counted up beside it; the slips square
// up; scissors cut the top note down to a code of two bits, 1 0, and the stack follows; the ruler: 4.3 GB → 4.2 MB.
const ZP13 = { x0: 762.5, y0: 450, y1: 290, reelX: 150, tx: 320, ty: 580, nx: 720, ny: 580, nw: 540, cx: 1040, n: 14, cut: 600 };
/** The note slip of this scene (go back 1, copy 258); o passes to zpNote. */
function zp13Note(c, x, y, o = {}) { zpNote(c, x, y, 1, 258, { seed: 13, w: ZP13.nw, size: 52, cx: 140, half: 110, gap: 130, ...o }); }
/** Commas in a whole number. */
function zp13Num(v) { return String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
/** The top row: the file of zeros, from the roll at rx (none before it comes) off the right; fill ripples it out from
 *  the two middle tiles; scroll moves it right; warm the first tile's last amber. */
function zp13Row(c, y, rx, reel, fill, scroll, warm, a = 1) {
  const Z = ZP13, P = ZP_ROW.pitch; if (a <= .003) return;
  if (reel > 0) zpPaper(c, (rx + 1800) / 2, y, 1800 - rx, 116, { lift: 3, a: a * clamp(reel * 2), col: '#ECE6D4', r: 1.5 });
  const i0 = Math.floor((-120 - Z.x0 - scroll) / P), i1 = Math.ceil((1760 - Z.x0 - scroll) / P);
  for (let i = i0; i <= i1; i++) {
    const xx = Z.x0 + i * P + scroll; if (reel > 0 && xx < rx - 30) continue;
    const d = i <= 0 ? -i : i - 1, k = fill >= 1 ? 1 : clamp(fill * 13 - d + 1); if (k <= 0) continue; const e = eout(k);
    zpTile(c, xx, y - 26 * (1 - e), '0', { a: a * clamp(k * 2.5), lift: 4 + 26 * (1 - e), hi: i === 0 ? .15 * warm : 0 });
  }
  if (reel > 0) zpRoll(c, rx, y, 50, { wide: 124, a });
}
function draw(c, p, ch, x) {
  const Z = ZP13, fill = clamp(ch.fill || 0), reel = clamp(ch.reel || 0), scroll = ch.scroll || 0, lift = clamp(ch.lift || 0), warm = clamp(ch.warm ?? 1);
  const ruler = clamp(ch.ruler || 0), mb = clamp(ch.mb || 0), one = ch.one || 0, slip = clamp(ch.slip || 0), kd = clamp(ch.kd || 0), arc = clamp(ch.arc || 0);
  const kl = clamp(ch.kl || 0), under = clamp(ch.under || 0), stack = clamp(ch.stack || 0), count = clamp(ch.count || 0), square = clamp(ch.square || 0);
  const cut = ch.cut || 0, morph = clamp(ch.morph || 0), shrink = clamp(ch.shrink || 0);
  const caps = clamp(ch.caps || 0), num = clamp(ch.num || 0), bits = clamp(ch.bits || 0);
  c.save(); c.translate(-W / 2, -H / 2);
  // the file of zeros
  zp13Row(c, lerp(Z.y0, Z.y1, eio(lift)), lerp(-260, Z.reelX, eout(reel)), reel, fill, scroll, warm);
  // S12’s "zip bomb" over the row, going
  const bo = clamp(ch.bombOut || 0); if (bo < 1) zpText(c, 'zip bomb', 800, 336 - 40 * ein(bo), { size: 64, w: 700, font: 'sans', col: ZP.amberDeep, a: 1 - bo });
  // once the stack is cut down, the 0, the stack and its count slide right, to the middle of the frame
  const dxE = 130 * eio(clamp((shrink - .5) / .5)); c.save(); c.translate(dxE, 0);
  // one 0, set down by tweezers (one: 0 → 1 carried in, 2 set down, 3 the tweezers gone)
  if (one > 0) {
    const e = eio(clamp(one)), dn = eio(clamp(one - 1)), tx = lerp(-140, Z.tx, e), ty = lerp(Z.ty + 230, Z.ty - 30, e) + 30 * dn, lf = lerp(34, 4, dn);
    zpTile(c, tx, ty, '0', { lift: lf, a: clamp(one * 3) });
    if (one < 3) { const back = 230 * ein(clamp(one - 2)), ta = clamp(one * 3) * (1 - clamp((one - 2.3) / .7)); zpTweezers(c, tx - 22 - back * .83, ty - 4 - back * .56, -2.55, { open: one > 2 ? 24 : 6, lift: lf + 4, a: ta }); }
  }
  // the note and its copies: slip j lands (j 0 the first, on "note"); they square up; the top one is cut to a code of
  // two bits, then the rest follow, the stack growing thinner
  const sq = eio(square), conv = clamp(shrink / .45), stepY = lerp(2.2, 1.1, eio(conv)), bx = Z.nx - Z.nw / 2 + 75;
  for (let j = 0; j <= Z.n; j++) {
    const kj = j === 0 ? slip : clamp((stack - Math.pow(j / Z.n, .75) + .1) / .1); if (kj <= 0) continue; const e = eout(kj);
    const jx = j ? zpN(j, 3) * 10 * (1 - sq) : 0, jy = j ? zpN(j, 5) * 6 * (1 - sq) : 0, rot = -.045 + (j ? zpN(j, 7) * .05 * (1 - sq) : 0);
    const nx = Z.nx + jx, ny = Z.ny - stepY * j + jy - 70 * (1 - e), lift = 6 + 1.1 * j + 50 * (1 - e), a = clamp(kj * (j ? 8 : 3));
    const mj = eio(clamp(morph * 1.4 - (Z.n - j) / Z.n * .4)), kk = clamp(conv * (Z.n + 1) - (Z.n - j)), o = { kd: j ? 1 : kd, kl: j ? 1 : kl, num: j ? 1 : num, caps: j ? 0 : caps * (1 - clamp(stack * 4)), lift, rot, a };
    if (mj > 0) {
      // the cut runs through the whole stack: the right pieces fall away, the left ones turn into the code
      if (kk < 1) { c.save(); c.beginPath(); c.rect(-200, -200, Z.cut + 200, 1400); c.clip(); zp13Note(c, nx, ny, { ...o, a: a * (1 - kk) }); c.restore(); }
      const cx0 = Z.cut + 170, cy0 = ny;
      if (mj < .72) { c.save(); c.translate(cx0 + 60 * mj, cy0 + 90 * mj); c.rotate(.3 * mj); c.translate(-cx0, -cy0); c.beginPath(); c.rect(Z.cut, -200, 1200, 1400); c.clip(); zp13Note(c, nx, ny, { ...o, a: a * (1 - clamp(mj * 1.4)), lift: lift + 10 * mj }); c.restore(); }
    } else if (kk < 1) zp13Note(c, nx, ny, { ...o, a: a * (1 - kk) });
    if (kk > 0) zpBitCard(c, bx, ny, '10', { a: a * kk, rot, lift: lift - 1 });
  }
  // the arc back to the 0 and the underline under 258: the first note's alone, gone when the copies come
  const arcA = 1 - clamp(stack * 4); if (arc > 0) zpArc(c, Z.nx - 200, Z.tx + 8, Z.ny - 66, 70, { k: arc, a: arcA });
  if (under > 0) { c.save(); c.translate(Z.nx, Z.ny); c.rotate(-.045); zpGlowLine(c, [[140 - 56, 32], [140 + 56, 32]], { k: under, lw: 5, a: arcA }); c.restore(); }
  // the code's price, under the 1 0 card: two bits for every note
  if (bits > 0) zpTag(c, bx, Z.ny + 84, '2 bits each', { size: 26, a: eout(bits), rot: -.03 });
  // how many notes: counted up as they land; once the right pieces have fallen it joins the 1 0 card
  if (count > 0) zpText(c, '× ' + zp13Num(16647160 * Math.pow(count, 3)), lerp(Z.cx, bx + 115, eio(clamp((shrink - .04) / .19))), Z.ny - 14, { size: 44 * (1 + .14 * zpLand(count, .8)), w: 600, col: ZP.amberDeep, align: 'left', a: clamp(count * 4) });
  c.restore();
  // scissors (cut: 0 → 1 in, 1 → 2 two snips up the cut line, 2 → 3 out)
  if (cut > 0 && cut < 3) {
    // once the cut is made they lift straight off the 1 0 card and leave up and to the right, over no card, tag or count
    const e = eio(clamp(cut)), up = eio(clamp(cut - 1)), back = clamp(cut - 2), off = eout(back), rise = eout(clamp(back * 3));
    const sx = lerp(1250, Z.cut, e) + 420 * off, sy = lerp(960, Z.ny + 150, e) - 190 * up - 170 * off;
    const open = cut < 1 ? .45 : cut < 2 ? .5 * (.5 + .5 * Math.cos(Math.PI * 4 * (cut - 1))) : .35 * off;
    zpScissors(c, sx, sy, -Math.PI / 2 + .25 + 1.1 * off, { open, sc: .62, lift: 3 + 9 * rise, a: clamp(cut * 3) * (1 - clamp((back - .18) / .32)) });
  }
  // the ruler: 4.3 GB, then 4.2 MB
  if (ruler > 0) zpRuler(c, '4.3 GB', { y: 852 + 220 * (1 - eout(ruler)), label2: '4.2 MB', mix: mb, dx: 240 * eio(mb) });
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
