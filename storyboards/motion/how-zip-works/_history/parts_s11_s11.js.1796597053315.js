// SC 11 · zip-the-zip (machine). The goal note and the tag go; the counter keeps 70 KB; a card "70 KB" comes out of
// station 2, swings back over to the right and rides through both stations again: no arcs, no glow; it comes out
// 70.1 KB and the counter says 70.1 KB ↑; the machine goes; a square opens from the card onto its bits: noise; a few
// arcs start over it and die; four bars 00 01 10 11 grow to the same height; the card shrinks left and Hamlet's own
// bits come beside it, striped, their bars uneven; they go, and the camera closes in on the noise.
const ZP11 = { nx: 1170, ny: 360, ns: 380, hx: 710, cw: 200, chh: 130 };
function zp11Card(t) {
  // where the card is: [x, y, sc, inAir] from its path channel t (0 in station 2 … 1 out left … 2 over the top to the
  // right … 3 through both stations … 4 out left again)
  const D = ZP_DEF;
  if (t <= 1) return [lerp(D.s2, 380, eout(t)), D.y, 1, false];
  if (t <= 2) { const f = eio(t - 1); return [lerp(380, 1330, f), D.y - 330 * Math.sin(Math.PI * f), 1 + .12 * Math.sin(Math.PI * f), true]; }
  if (t <= 3) return [lerp(1330, 380, t - 2), D.y, 1, false];
  return [380, D.y, 1, false];
}
function draw(c, p, ch, x) {
  const out0 = clamp(ch.clear || 0), path = ch.path || 0, grow = clamp(ch.grow || 0), mOut = clamp(ch.machOut || 0), lift = clamp(ch.lift || 0);
  const open = clamp(ch.open || 0), arcs = clamp(ch.arcs || 0), bars = clamp(ch.bars || 0), shrink = clamp(ch.shrink || 0), ham = clamp(ch.ham || 0), hBars = clamp(ch.hBars || 0), hOut = clamp(ch.hOut || 0);
  const Z = ZP11, D = ZP_DEF;
  c.save(); c.translate(-W / 2, -H / 2);
  // the card: on its path, then lifted off the tape to the left of the noise, then shrunk further left
  const [px, py, ps, inAir] = zp11Card(path), cardTxt = grow > .5 ? '70.1 KB' : '70 KB';
  const cx = lerp(lerp(px, 400, eio(lift)), 190, eio(shrink)), cy = lerp(lerp(py, 380, eio(lift)), 300, eio(shrink)), csc = lerp(lerp(ps, 1.25, eio(lift)), .8, eio(shrink)) * (1 + .05 * Math.sin(Math.PI * grow));
  const card = (g) => { if (path > 0) zpCard(g, cx, cy, Z.cw, Z.chh, cardTxt, { size: 40, w8: 500, sc: csc, lift: 6 + 26 * (inAir ? 1 : 0) * Math.sin(Math.PI * clamp(path - 1)) + 18 * Math.sin(Math.PI * lift), tape: 0 }); };
  // the machine, running on; it goes (the roll off to the right, the tape with it, the stations up)
  if (mOut < 1) {
    const e = eio(mOut);
    zpDeflate(c, { flow: ch.flow || 0, lead: -80, a: 1, drop1: 420 * ein(clamp(mOut * 1.4 - .1)), drop2: 420 * ein(clamp(mOut * 1.4)), a1: 1 - clamp(mOut * 1.5 - .5), a2: 1 - clamp(mOut * 1.5 - .4), rollIn: 1 - e * .999, under: inAir ? null : card });
  } else if (!inAir) card(c);
  if (inAir) card(c);
  // S10's goal note, tag and counter trail
  if (out0 < 1) {
    zpGoal(c, { x: 560, a: 1 - clamp(out0 * 1.6 - .4), ticks: 2, drop: -260 * ein(out0) });
    const txt = 'DEFLATE · 1993', w = zpTextW(c, txt, 46, 600) + 36, ty = 664 + 200 * ein(out0), ax = 1 - clamp(out0 * 1.5 - .2);
    c.save(); c.globalAlpha *= ax; c.strokeStyle = 'rgba(226,220,204,.75)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(890 - w / 2 + 12, ty - 30); c.lineTo(725, 537); c.moveTo(890 + w / 2 - 12, ty - 30); c.lineTo(1055, 537); c.stroke(); c.restore();
    zpTag(c, 890, ty, txt, { size: 46, w8: 600, a: ax, rot: .015 });
  }
  // the counter: its trail fades, 70 KB stays; then 70.1 KB ↑
  zpCounter(c, grow > 0 ? '70' + '.1'.slice(0, Math.round(2 * clamp(grow * 2))) + ' KB' : '70 KB', { up: clamp(grow * 2 - 1) });
  if (out0 < 1) zpCounter(c, '190 KB → 100 KB → ', { x: 1546 - zpTextW(c, '70 KB', 44, 500), a: 1 - eio(out0) });
  // the zip's bits: a square opening to the right of the card
  if (open > 0) {
    const e = eout(open), nx = lerp(cx + 120, Z.nx, e), ny = lerp(cy, Z.ny, e), size = Z.ns * lerp(.2, 1, e), la = (1 - clamp(shrink * 3)) * clamp(open * 3);
    const cR = cx + Z.cw * csc / 2, cT = cy - Z.chh * csc / 2, cB = cy + Z.chh * csc / 2;
    if (la > 0) { zpGlowLine(c, [[cR, cT], [nx - size / 2 - 8, ny - size / 2 - 8]], { lw: 1.5, a: la * .8, glow: .6 }); zpGlowLine(c, [[cR, cB], [nx - size / 2 - 8, ny + size / 2 + 8]], { lw: 1.5, a: la * .8, glow: .6 }); }
    zpBitSquare(c, nx, ny, size, 'noise', { a: clamp(open * 4) });
    // a few arcs start over it and give up
    if (arcs > 0) for (let i = 0; i < 4; i++) {
      const s0 = clamp(arcs * 1.6 - i * .2), al = Math.sin(Math.PI * s0) * .7; if (al <= .01) continue;
      const xs = Z.nx - 120 + i * 80 + zpN(i, 3) * 30, ys = Z.ny - 60 + zpN(i, 4) * 120, pts = []; for (let j = 0; j <= 20; j++) { const t = j / 20; pts.push([xs - 150 * t, ys - 90 * Math.sin(Math.PI * t)]); }
      zpGlowLine(c, pts, { k: .2 + .38 * s0, lw: 2.8, a: al * 1.3, glow: .9 });
    }
    if (bars > 0) zpPairBars(c, Z.nx - 190, Z.nx + 190, 740, 130, [.97, 1, .98, .99], { k: bars });
  }
  // Hamlet's own bits beside it: striped, the pairs far from even
  if (ham > 0 && hOut < 1) {
    const a = clamp(ham * 3) * (1 - clamp(hOut * 1.5)), e = eout(ham), dx = -300 * ein(hOut);
    zpHamTape(c, 40, 132 - 20 * (1 - e), { x0: Z.hx - 190 - 12 + dx, xEnd: Z.hx + 190 + dx, size: 14, h: 40, a, left: Z.hx - 190 + dx });
    zpBitSquare(c, Z.hx + dx, Z.ny + 30 * (1 - e), Z.ns * lerp(.9, 1, e), 'hamlet', { a, off: 0 });
    if (hBars > 0) zpPairBars(c, Z.hx - 190 + dx, Z.hx + 190 + dx, 740, 130, zpHamletPairs(), { k: hBars, a });
  }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
