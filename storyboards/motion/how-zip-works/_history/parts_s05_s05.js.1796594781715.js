// SC 05 · reading-it-back (bench). The compressed row (13 tiles, the taped note, its arc) rises; a paper pointer reads it
// left to right and each letter drops as it is into a row below; at the note the pointer jumps back along the arc and
// five letters are copied to the end of the lower row; the ruler goes back to 18; ticks over every letter; the
// restored line rises into the line's place.
const ZP_LINE = 'to_be_or_not_to_be';
function draw(c, p, ch, x) {
  const rise = clamp(ch.rise || 0), walk = ch.walk || 0, hit = clamp(ch.hit || 0), jump = clamp(ch.jump || 0), copy = ch.copy || 0, span = clamp(ch.span || 0);
  const ru = clamp(ch.ruler || 0), ticks = ch.ticks || 0, rest = clamp(ch.restore || 0), pa = clamp(ch.pointer || 0);
  c.save(); c.translate(-W / 2, -H / 2);
  const n = 18, er = eio(rise), dx = 112.5 * (1 - er), X0 = (i) => zpRowX(i, n), X = (i) => X0(i) + dx, Yu = lerp(ZP_ROW.y, 318, er), Yl = lerp(590, ZP_ROW.y, eio(rest)), ua = 1 - eio(rest);
  // the upper row: what was stored
  if (ua > 0) {
    zpHighlight(c, X(0) - 26, X(4) + 26, Yu, 116, { seed: 3, rot: -.05, a: (1 - er) });
    for (let i = 0; i < 13; i++) zpTile(c, X(i), Yu, ZP_LINE[i], { rot: zpN(i, 4) * .018, a: ua });
    const sx = (X(13) + X(14)) / 2;
    zpNote(c, sx, Yu, 13, 5, { tape: 1, a: ua });
    if (hit > 0) c.save(), c.globalAlpha *= ua, zpGlowLine(c, [[sx - 72, Yu - 64], [sx + 72, Yu - 64], [sx + 72, Yu + 64], [sx - 72, Yu + 64], [sx - 72, Yu - 64]], { lw: 3, a: hit * (1 - .6 * clamp(copy / 5)), glow: .9 }), c.restore();
    const x1 = sx - 46, x0 = X(0), yA = Yu - 60;
    zpArc(c, x1, x0, yA, lerp(205, 150, er), { a: ua * (.75 + .25 * jump) * (1 - .4 * clamp(copy / 5)), lw: lerp(3.4, 4.6, jump * (1 - clamp(copy - 4))) });
    if (span > 0) zpSpan(c, X(0) - 33, X(4) + 33, Yu + 74, { k: span, gap: 44, label: '5', a: ua });
  }
  // the lower row: what comes out, letter by letter
  for (let i = 0; i < 13; i++) {
    const k = clamp((walk - i) * 2.2); if (k <= 0) continue; const e = eout(k);
    zpTile(c, X0(i), lerp(Yu, Yl, e), ZP_LINE[i], { lift: 4 + 30 * Math.sin(Math.PI * e), rot: zpN(i, 4) * .018 });
  }
  for (let j = 0; j < 5; j++) {
    const k = clamp((copy - j) * 1.6); if (k <= 0) continue; const e = eio(k);
    zpTile(c, lerp(X(j), X0(13 + j), e), lerp(Yu, Yl, e) - 60 * Math.sin(Math.PI * e), ZP_LINE[13 + j], { lift: 4 + 44 * Math.sin(Math.PI * e), rot: zpN(13 + j, 4) * .018 });
  }
  // ticks over every letter, left to right
  for (let i = 0; i < 18; i++) { const k = clamp((ticks - i) * 1.5); if (k > 0) zpTick(c, X0(i), Yl - 74, k, 1.1); }
  // the reader: along the row, to the note, back along the arc, along the five it copies
  if (pa > 0 && ua > .05) {
    let px0, py0 = Yu - 56;
    if (copy > 0) px0 = X(Math.min(4, Math.floor(copy)));
    else if (jump > 0) { const sx = (X(13) + X(14)) / 2, t = eio(jump); px0 = lerp(sx, X(0), t); py0 = Yu - 56 - 150 * Math.sin(Math.PI * t); }
    else if (walk >= 13) px0 = lerp(X(12), (X(13) + X(14)) / 2, eio(clamp(walk - 13)));
    else px0 = X(Math.max(0, Math.floor(walk)));
    zpPointer(c, px0, py0, { a: pa * ua * (1 - clamp(ticks)), glow: hit * (1 - jump) });
  }
  zpRuler(c, '15 bytes', { label2: '18 bytes', mix: ru });
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
