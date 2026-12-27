// SC 11 · zip-the-zip (machine). The goal note and the tag go; the counter keeps 70 KB; the belt turns from Hamlet's
// text to packed bits (the zip itself); a card "70 KB" comes out of station 2, swings over to the right and is parked
// there ("in"); a copy rides through both stations and comes out at the left: at "bigger" it widens to 70.1 KB ("out")
// and the counter says 70.1 KB with a large ↑; the machine goes; the two tricks (the goal note, two ticks) come back
// small; a square opens from the card onto its bits: noise ("after both tricks"); four bars 00 01 10 11 grow to the
// same height; Hamlet's own bits come beside it ("Hamlet, before"), striped, their bars uneven, a caption under both
// bar sets; Hamlet goes, and the camera closes in on the noise.
const ZP11 = { nx: 1170, ny: 360, ns: 380, hx: 710, cw: 200, chh: 130, inX: 1400, inY: 214, capY: 586, csz: 58 };
function zp11Card(t) {
  // where the card is: [x, y, sc, inAir] from its path channel t (0 in station 2 … 1 out left … 2 over the top to its
  // parking place at the right (in) … 2.15 dropped onto the belt … 3 through both stations, out left)
  const D = ZP_DEF, Z = ZP11;
  if (t <= 1) return [lerp(D.s2, 380, eout(t)), D.y, 1, false];
  if (t <= 2) { const f = eio(t - 1); return [lerp(380, Z.inX, f), lerp(D.y, Z.inY, f) - 300 * Math.sin(Math.PI * f), 1 + .12 * Math.sin(Math.PI * f), true]; }
  const u = t - 2;
  if (u < .15) { const g = eio(u / .15); return [lerp(Z.inX, 1400, g), lerp(Z.inY, D.y, g), 1, true]; }
  if (u <= 1) return [lerp(1400, 380, (u - .15) / .85), D.y, 1, false];
  return [380, D.y, 1, false];
}
/** The packed file on the belt: two rows of bits on a paper strip from xa to xb, moving with the belt (px). */
function zp11Tape(c, xa, xb, y, h, px, a = 1) {
  if (xb - xa < 2 || a <= .003) return; const step = 13;
  c.save(); c.globalAlpha *= a;
  zpPaper(c, (xa + xb) / 2, y, xb - xa, h, { lift: 3, col: '#EEEADC', r: 1.5 }, (g) => {
    g.save(); g.translate(-(xa + xb) / 2, -y); g.beginPath(); g.rect(xa, y - h / 2, xb - xa, h); g.clip();
    g.font = zpMono(19, 500); g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillStyle = ZP.ink;
    const k0 = Math.floor((xa + px) / step) - 1, k1 = Math.ceil((xb + px) / step) + 1;
    for (let k = k0; k <= k1; k++) { const xx = k * step - px; for (let r = 0; r < 3; r++) g.fillText(hash(k * 3 + r, 5) > .5 ? '1' : '0', xx, y + (r - 1) * 26); }
    g.strokeStyle = 'rgba(120,112,92,.25)'; g.lineWidth = 1; g.beginPath(); g.moveTo(xa, y - h / 2 + 5); g.lineTo(xb, y - h / 2 + 5); g.moveTo(xa, y + h / 2 - 5); g.lineTo(xb, y + h / 2 - 5); g.stroke();
    g.restore();
  });
  c.restore();
}
function draw(c, p, ch, x) {
  const out0 = clamp(ch.clear || 0), path = ch.path || 0, grow = clamp(ch.grow || 0), mOut = clamp(ch.machOut || 0), lift = clamp(ch.lift || 0);
  const open = clamp(ch.open || 0), bars = clamp(ch.bars || 0), shrink = clamp(ch.shrink || 0), ham = clamp(ch.ham || 0), hBars = clamp(ch.hBars || 0), hOut = clamp(ch.hOut || 0), tricks = clamp(ch.tricks || 0);
  const Z = ZP11, D = ZP_DEF, pk = eio(clamp(out0 * 1.3));
  c.save(); c.translate(-W / 2, -H / 2);
  // the card: on its path, then lifted off the tape to the left of the noise, then shrunk further left; wider once grown
  const [px, py, ps, inAir] = zp11Card(path), cardTxt = grow > .5 ? '70.1 KB' : '70 KB', cwid = Z.cw * (1 + .3 * eio(grow));
  const cx = lerp(lerp(px, 400, eio(lift)), 190, eio(shrink)), cy = lerp(lerp(py, 380, eio(lift)), 300, eio(shrink)), csc = lerp(lerp(ps, 1.25, eio(lift)), .8, eio(shrink)) * (1 + .05 * Math.sin(Math.PI * grow));
  const card = (g) => { if (path > 0) zpCard(g, cx, cy, cwid, Z.chh, cardTxt, { size: 40, w8: 500, sc: csc, lift: 6 + 26 * (inAir ? 1 : 0) * Math.sin(Math.PI * clamp(path - 1)) + 18 * Math.sin(Math.PI * lift), tape: 0 }); };
  // the card that went in, parked at the right (in), until the machine goes
  const inA = 1 - clamp(mOut * 2 - 1), inDy = 0, inDx = 560 * eio(mOut);
  // the machine, running on; the belt turns to packed bits; it goes (the roll off to the right, the stations up)
  if (mOut < 1) {
    const e = eio(mOut), drop1 = 420 * ein(clamp(mOut * 1.4 - .1)), drop2 = 420 * ein(clamp(mOut * 1.4)), a1 = 1 - clamp(mOut * 1.5 - .5), a2 = 1 - clamp(mOut * 1.5 - .4), rollIn = 1 - e * .999;
    if (pk < 1) zpDeflate(c, { flow: ch.flow || 0, lead: -80, a: 1, dir: 1 - pk, arcs: .4 * (1 - clamp(out0 * 1.7)), drop1, drop2, a1, a2, rollIn, under: inAir ? null : card });
    if (pk > 0) {
      const rx = D.rollX + 360 * (1 - eout(rollIn));
      zp11Tape(c, lerp(-80, rx - 50, eio(mOut)), rx - 50, D.y, D.hA, (ch.flow || 0) * zpTextW(c, 'm', D.size), pk * (1 - clamp(mOut * 2 - 1)));
      zpRoll(c, rx, D.y, 46);
      if (!inAir) card(c);
      zpStation(c, D.s2, D.y, 2, { a: a2, drop: drop2 }); zpStation(c, D.s1, D.y, 1, { a: a1, drop: drop1 });
    }
  } else if (!inAir) card(c);
  if (path > 2 && inA > 0) zpCard(c, Z.inX + inDx, Z.inY - inDy, Z.cw, Z.chh, '70 KB', { size: 40, w8: 500, lift: 6, a: inA });
  if (inAir) card(c);
  // in / out: what went in and what came out, named at "bigger"
  const la = clamp(grow * 2) * (1 - clamp(mOut * 2.5));
  if (la > 0) {
    zpText(c, 'in', Z.inX + inDx - Z.cw / 2 - 22, Z.inY - inDy, { size: 34, w: 600, font: 'sans', col: ZP.paper, align: 'right', a: la });
    zpText(c, 'out', cx, cy - Z.chh * csc / 2 - 34, { size: 34, w: 600, font: 'sans', col: ZP.amber, a: la });
  }
  // S10's goal note, tag and size tags
  if (out0 < 1) {
    zpGoal(c, { x: 560, a: 1 - clamp(out0 * 1.6 - .4), ticks: 2, drop: -260 * ein(out0) });
    const txt = 'DEFLATE · 1993', w = zpTextW(c, txt, 46, 600) + 36, ty = 772 + 200 * ein(out0), ax = 1 - clamp(out0 * 1.5 - .2);
    c.save(); c.globalAlpha *= ax; c.strokeStyle = 'rgba(226,220,204,.75)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(890 - w / 2 + 12, ty - 30); c.lineTo(722, 577); c.moveTo(890 + w / 2 - 12, ty - 30); c.lineTo(1058, 577); c.stroke(); c.restore();
    zpTag(c, 890, ty, txt, { size: 46, w8: 600, a: ax, rot: .015 });
  }
  // S10's two ratios stay through the question, then lift off
  { const rk = clamp(((ch.path || 0) - .6) / .6); if (rk < 1) zpRatios(c, 1, 1, { dy: -280 * ein(rk), a: 1 - clamp(rk * 1.6 - .5) }); }
  // Hamlet and the tricks step back as solid paper: darkened toward the ground, faded only once nearly dark
  const hDim = .9 * eio(clamp(hOut * 1.7)), hTail = 1 - clamp((hOut - .68) / .32);
  // the two tricks, back small at "those two tricks": the goal note with its two ticks
  if (tricks > 0) {
    const ta = clamp(tricks * 2) * hTail;
    zpDimmed(c, hDim, () => {
      zpGoal(c, { x: 360, y: 160, sc: .7, ticks: 2, a: ta, drop: 140 * (1 - eout(tricks)) });
      zpText(c, 'both tricks used', 360, 226 - 140 * (1 - eout(tricks)), { size: 34, w: 500, font: 'sans', col: ZP.paper, a: ta * .9 });
    });
  }
  // the counter: S10's size tags fade, 70 KB comes up top right; then 70.1 KB, larger, with a large ↑
  const cnt = grow > 0 ? '70' + '.1'.slice(0, Math.round(2 * clamp(grow * 2))) + ' KB' : '70 KB';
  zpCounter(c, cnt, { a: eio(out0), up: grow > .5 ? clamp(grow * 2 - 1) : 0, land: grow });
  if (out0 < 1) zpSizeTags(c, 1, 1, 1, { a: 1 - eio(clamp(out0 * 1.3)), drop: 60 * ein(out0) });
  // the zip's bits: a square opening to the right of the card, named under it
  if (open > 0) {
    const e = eout(open), nx = lerp(cx + 120, Z.nx, e), ny = lerp(cy, Z.ny, e), size = Z.ns * lerp(.2, 1, e), la2 = (1 - clamp(shrink * 3)) * clamp(open * 3);
    const cR = cx + cwid * csc / 2, cT = cy - Z.chh * csc / 2, cB = cy + Z.chh * csc / 2;
    if (la2 > 0) { zpGlowLine(c, [[cR, cT], [nx - size / 2 - 8, ny - size / 2 - 8]], { lw: 2.4, a: la2, glow: .8 }); zpGlowLine(c, [[cR, cB], [nx - size / 2 - 8, ny + size / 2 + 8]], { lw: 2.4, a: la2, glow: .8 }); }
    zpBitSquare(c, nx, ny, size, 'noise', { a: clamp(open * 4) });
    zpText(c, 'after both tricks', Z.nx, Z.capY, { size: 36, w: 600, font: 'sans', col: ZP.paper, a: clamp(open * 2 - 1) });
    if (bars > 0) zpPairBars(c, Z.nx - 190, Z.nx + 190, 740, 130, [.97, 1, .98, .99], { k: bars });
  }
  // Hamlet's own bits beside it: striped, the pairs far from even
  if (ham > 0 && hOut < 1) {
    const a = clamp(ham * 3) * hTail, e = eout(ham), dx = -110 * ein(hOut);
    zpDimmed(c, hDim, () => {
    zpTag(c, Z.hx + dx, 126 - 20 * (1 - e), '190 KB', { size: 36, w8: 500, a, tape: 1, rot: -.02 });
    zpBitSquare(c, Z.hx + dx, Z.ny + 30 * (1 - e), Z.ns * lerp(.9, 1, e), 'hamlet', { a, off: 0 });
    zpText(c, 'Hamlet, before', Z.hx + dx, Z.capY, { size: 36, w: 600, font: 'sans', col: ZP.paper, a: a * clamp(ham * 2 - 1) });
    if (hBars > 0) zpPairBars(c, Z.hx - 190 + dx, Z.hx + 190 + dx, 740, 130, zpHamletPairs(), { k: hBars, a });
    // what the bars count, under both sets
    const ba = a * clamp(Math.max(hBars, bars) * 2 - .6);
    if (ba > 0) zpText(c, 'how often each pair of bits appears', (Z.hx + Z.nx) / 2 + dx / 2, 812, { size: 36, w: 600, font: 'sans', col: ZP.paper, a: ba });
    });
  }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
