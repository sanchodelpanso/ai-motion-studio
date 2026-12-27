// SC 05 · reading-it-back (bench). The stored row (13 tiles, the small taped note, its arc) rises; the amber reader
// walks it and each letter drops as it is into a row below (the line rebuilt, solid; the stored row steps back once read); at the note the reader hops back along the
// arc and five letters are copied to the end of the lower row; the ruler goes back to 18; the stored row gives way to the
// original line, above the restored one; ticks join each pair; "lossless"; the restored line rises into the line's place.
const ZP_LINE = 'to_be_or_not_to_be';
function draw(c, p, ch, x) {
  const rise = clamp(ch.rise || 0), walk = ch.walk || 0, hit = clamp(ch.hit || 0), jump = clamp(ch.jump || 0), copy = ch.copy || 0, span = clamp(ch.span || 0);
  const ru = clamp(ch.ruler || 0), ticks = ch.ticks || 0, rest = clamp(ch.restore || 0), pa = clamp(ch.pointer || 0), away = clamp(ch.away || 0), lossless = clamp(ch.lossless || 0);
  c.save(); c.translate(-W / 2, -H / 2);
  const n = 18, er = eio(rise), dx = 1.5 * ZP_ROW.pitch * (1 - er), X0 = (i) => zpRowX(i, n), X = (i) => X0(i) + dx, Yu = lerp(ZP_ROW.y, 318, er) - 40 * eio(away), Yl = lerp(590, ZP_ROW.y, eio(rest)), ua = 1 - eio(away);
  const sx = (X(13) + X(14)) / 2, x1 = sx - 195 * .385 + 8, x0 = X(0), yA = Yu - 68, arcH = lerp(205, 150, er);
  const arcPt = (t) => [lerp(x1, x0, t), yA - arcH * Math.sin(Math.PI * t)];
  // the stored row
  if (ua > 0) {
    // once the reader has passed a tile it steps back; the five it copies light again as they are copied
    for (let i = 0; i < 13; i++) {
      const passed = clamp(walk - i - .5), cur = i < 5 && copy > 0 ? clamp(1 - Math.abs(copy - i - .4) * 1.4) : 0, back = passed * (1 - cur);
      zpDimmed(c, .5 * back, () => zpTile(c, X(i), Yu, ZP_LINE[i], { rot: zpN(i, 4) * .018, a: ua, hi: cur }));
    }
    zpDimmed(c, .45 * clamp(copy - 4), () => {
      zpNote(c, sx, Yu, 13, 5, { sc: .385, tape: 1, a: ua });
      zpTag(c, sx, Yu + 114, 'back 13 \u00b7 copy 5', { size: 40, a: ua, rot: -.02 });
    });
    zpGlowLine(c, [[sx, Yu + 82], [sx, Yu + 46]], { lw: 2.6, head: 9, a: ua * .8 * (1 - .5 * clamp(copy - 4)), glow: .5 });
    if (hit > 0) zpGlowLine(c, [[sx - 76, Yu - 40], [sx + 76, Yu - 40], [sx + 76, Yu + 40], [sx - 76, Yu + 40], [sx - 76, Yu - 40]], { lw: 3.2, a: ua * hit * (1 - .7 * clamp(copy / 5)), glow: .9 });
    zpArc(c, x1, x0, yA, arcH, { a: ua * (.75 + .25 * jump), lw: lerp(3.4, 5, jump * (1 - clamp(copy - 4))) });
    if (span > 0) zpSpan(c, X(0) - 36, X(4) + 36, Yu + 86, { k: span, gap: 48, label: '5', a: ua });
  }
  // the original line, back beside the restored one to check against (it fades as the restored line takes its place)
  const Yo = 318, oa = eio(away) * (1 - eio(rest)), tk = (i) => clamp((ticks - i) * 1.5);
  if (oa > 0) {
    for (let i = 0; i < 18; i++) zpTile(c, X0(i), Yo, ZP_LINE[i], { rot: zpN(i + 3, 4) * .018, a: oa });
    zpTag(c, X0(0) + 70, Yo - 104, 'original', { size: 42, a: oa, rot: -.02 });
    zpTag(c, X0(0) + 74, Yl + 106, 'unzipped', { size: 42, a: oa, rot: .015 });
  }
  // the lower row: letters come out as they are, solid, the line being rebuilt
  for (let i = 0; i < 13; i++) {
    const k = clamp((walk - i) * 2.2); if (k <= 0) continue; const e = eout(k);
    zpTile(c, X0(i), lerp(Yu, Yl, e), ZP_LINE[i], { lift: 4 + 30 * Math.sin(Math.PI * e), rot: zpN(i, 4) * .018 });
  }
  for (let j = 0; j < 5; j++) {
    const k = clamp((copy - j) * 1.4); if (k <= 0) continue; const e = eio(k);
    zpTile(c, lerp(X(j), X0(13 + j), e), lerp(Yu, Yl, e) - 60 * Math.sin(Math.PI * e), ZP_LINE[13 + j], { lift: 4 + 44 * Math.sin(Math.PI * e), rot: zpN(13 + j, 4) * .018, hi: 1 - e * e });
  }
  // ticks over every letter, left to right, each joining a tile of the original to its copy
  for (let i = 0; i < 18; i++) { const k = tk(i); if (k <= 0) continue; if (oa > 0) zpGlowLine(c, [[X0(i), Yo + 62], [X0(i), Yl - 108]], { k, lw: 2.2, a: .6 * oa, glow: .4 }); zpTick(c, X0(i), Yl - 88, k, 1.7); }
  if (lossless > 0) zpTag(c, 800, Yl + 128, 'lossless', { size: 60, a: clamp(lossless * 3), ink: ZP.teal, w8: 600, rot: -.025, tape: clamp(lossless * 2 - .6) });
  // the reader: along the row, to the note, a hop back along the arc, along the five it copies
  if (pa > 0 && ua > .05) {
    let px0, py0 = Yu - 62, trail = null;
    if (copy > 0) px0 = X(Math.min(4, Math.floor(copy)));
    else if (jump > 0) { const t = eio(jump), pt = arcPt(t); px0 = pt[0]; py0 = Math.min(Yu - 62, pt[1] + 4); trail = []; for (let i = 0; i <= 24; i++) { const tt = Math.max(0, t - .3) + (t - Math.max(0, t - .3)) * i / 24; trail.push(arcPt(tt)); } }
    else if (walk >= 13) px0 = lerp(X(12), sx, eio(clamp(walk - 13)));
    else px0 = X(Math.max(0, Math.floor(walk)));
    zpPointer(c, px0, py0, { a: pa * ua, s: .85, trail });
  }
  // the byte ruler: 15 marks under the stored row, then the three bytes back (18) under the line rebuilt
  const cells = lerp(15, 18, ru);
  zpRuler(c, Math.round(cells) + ' bytes', { cells, of: 18, cx: 800 + dx, w: lerp(15, 18, er) * ZP_ROW.pitch + 28 });
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
