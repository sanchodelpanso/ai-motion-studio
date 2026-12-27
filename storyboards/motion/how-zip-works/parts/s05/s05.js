// SC 05 · reading-it-back (bench). The stored row (13 tiles, the small taped note, its arc) rises; the amber reader
// walks it and each letter drops as it is into a row below (the line rebuilt, solid; the stored row steps back once read); at the note the reader hops back along the
// arc and five letters are copied to the end of the lower row; the ruler goes back to 18; the stored row gives way to the
// original line, above the restored one; ticks join each pair; "lossless"; the restored line rises into the line's place.
const ZP_LINE = 'to_be_or_not_to_be';
function draw(c, p, ch, x) {
  const rise = clamp(ch.rise || 0), walk = ch.walk || 0, hit = clamp(ch.hit || 0), jump = clamp(ch.jump || 0), copy = ch.copy || 0, span = clamp(ch.span || 0);
  const ru = clamp(ch.ruler || 0), ticks = ch.ticks || 0, rest = clamp(ch.restore || 0), pa = clamp(ch.pointer || 0), away = clamp(ch.away || 0), lossless = clamp(ch.lossless || 0);
  c.save(); c.translate(-W / 2, -H / 2);
  // two blocks of two rows: the stored one steps up and smaller, the rebuilt one grows under it; at the end the rebuilt
  // block takes the line's place at full size
  const T = ZP_TWO, er = eio(rise), aw = eio(away), rs = eio(rest), SM = .7, ua = 1 - aw;
  const sS = lerp(1, SM, er), cyS = lerp(T.cy, 232, er) - 40 * aw, sR = lerp(SM, 1, rs), cyR = lerp(568, T.cy, rs);
  const PS = (i) => zpTwoP(i, sS, 800, cyS), PR = (i) => zpTwoP(i, sR, 800, cyR);
  const nx = (PS(13)[0] + PS(14)[0]) / 2 + 14 * sS, ny = PS(13)[1], nsc = .8 * sS, x1 = nx - 195 * nsc + 20 * sS;
  const tile = (q, s, chr, o) => zpTile(c, q[0], q[1], chr, { w8: 700, ...o, w: T.w * s, h: T.h * s, size: T.size * s });
  // the stored block
  if (ua > 0) {
    // once the reader has passed a tile it steps back; the five it copies light again as they are copied
    for (let i = 0; i < 13; i++) {
      const passed = clamp(walk - i - .5), cur = i < 5 && copy > 0 ? clamp(1 - Math.abs(copy - i - .4) * 1.4) : 0, back = passed * (1 - cur);
      zpDimmed(c, .5 * back, () => tile(PS(i), sS, ZP_LINE[i], { rot: zpN(i, 4) * .012, a: ua, hi: cur }));
    }
    zpDimmed(c, .45 * clamp(copy - 4), () => zpNote(c, nx, ny, 13, 5, { sc: nsc, tape: 1, a: ua, caps: 1 }));
    if (hit > 0) { const bw = 206 * nsc, bh = 86 * nsc; zpGlowLine(c, [[nx - bw, ny - bh], [nx + bw, ny - bh], [nx + bw, ny + bh], [nx - bw, ny + bh], [nx - bw, ny - bh]], { lw: 3.2, a: ua * hit * (1 - .7 * clamp(copy / 5)), glow: .9 }); }
    zpTwoBack(c, 1, sS, 800, cyS, x1, { a: ua * (.75 + .25 * jump), lw: lerp(3.4, 5, jump * (1 - clamp(copy - 4))), dots: 1, dotA: .5 * (1 - er) });
    zpTwoSaved(c, ua * (1 - er), sS, 800, cyS);
    if (span > 0) zpSpan(c, PS(0)[0] - T.w * sS / 2 + 4, PS(4)[0] + T.w * sS / 2 - 4, PS(0)[1] + (T.h / 2 + 22) * sS, { k: span, gap: 40, size: 26, label: '5', a: ua });
  }
  // the original line, back above the restored one to check against (it fades as the restored line takes its place)
  const oa = aw * (1 - rs), tk = (i) => clamp((ticks - i) * 1.5);
  if (oa > 0) {
    for (let i = 0; i < 18; i++) tile(zpTwoP(i, SM, 800, 232), SM, ZP_LINE[i], { rot: zpN(i + 3, 4) * .012, a: oa });
    zpTag(c, 172, 232, 'original', { size: 42, a: oa, rot: -.02 });
    zpTag(c, 172, cyR, 'unzipped', { size: 42, a: oa, rot: .015 });
  }
  // the rebuilt block: letters come out as they are, solid
  for (let i = 0; i < 13; i++) {
    const k = clamp((walk - i) * 2.2); if (k <= 0) continue; const e = eout(k), a0 = PS(i), b0 = PR(i);
    tile([lerp(a0[0], b0[0], e), lerp(a0[1], b0[1], e)], lerp(sS, sR, e), ZP_LINE[i], { lift: 4 + 30 * Math.sin(Math.PI * e), rot: zpN(i, 4) * .012 });
  }
  for (let j = 0; j < 5; j++) {
    const k = clamp((copy - j) * 1.4); if (k <= 0) continue; const e = eio(k), a0 = PS(j), b0 = PR(13 + j);
    tile([lerp(a0[0], b0[0], e), lerp(a0[1], b0[1], e) - 60 * Math.sin(Math.PI * e)], lerp(sS, sR, e), ZP_LINE[13 + j], { lift: 4 + 44 * Math.sin(Math.PI * e), rot: zpN(13 + j, 4) * .012, hi: 1 - e * e });
  }
  // a tick over every letter of the rebuilt line, left to right
  for (let i = 0; i < 18; i++) { const k = tk(i); if (k <= 0) continue; const q = PR(i); zpTick(c, q[0], q[1] - (T.h / 2 + 16) * sR, k, lerp(1.3, 1.9, rs)); }
  if (lossless > 0) zpTag(c, lerp(1436, 800, rs), lerp(568, T.cy + 264, rs), 'lossless', { size: lerp(44, 52, rs), a: clamp(lossless * 3), ink: ZP.teal, w8: 600, rot: -.025, tape: clamp(lossless * 2 - .6) });
  // the reader: along the stored block, to the note, back along the count, along the five it copies
  if (pa > 0 && ua > .05) {
    const topS = (i) => { const q = PS(i); return [q[0], q[1] - (T.h / 2 + 6) * sS]; };
    let pt;
    if (copy > 0) pt = topS(Math.min(4, Math.floor(copy)));
    else if (jump > 0) pt = zpTwoBackPt(eio(jump), sS, 800, cyS, x1);
    else if (walk >= 13) { const a0 = topS(12); pt = [lerp(a0[0], nx, eio(clamp(walk - 13))), a0[1]]; }
    else pt = topS(Math.max(0, Math.floor(walk)));
    zpPointer(c, pt[0], pt[1], { a: pa * ua, s: .85 });
  }
  // the byte ruler: 15 marks, then the three bytes back (18)
  const cells = lerp(15, 18, ru);
  zpRuler(c, Math.round(cells) + ' bytes', { cells, of: 18 });
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
