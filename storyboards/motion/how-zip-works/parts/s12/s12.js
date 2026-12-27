// SC 12 · counting (machine → bench). S11's bars, card and counter go; lights on; the noise square slides off. Every
// three-bit file is dealt in a row across the top, 000 … 111, a bracket over them and an amber 8. Under them, every
// shorter file as a dashed slot as wide as its code, each under one card: the four 2-bit ones, the two 1-bit ones and the
// empty file (a sliver); a bracket and a count under each group (4, 2, 1, named 2 bits, 1 bit, empty file), then a
// bracket under all of them and an amber 7. Nothing is under 111. On "Eight… only seven" the 8 and the 7 pulse. On
// "shrink" an arrow drops from each card into the slot under it (000→00 … 110→the empty file), each slot claimed solid;
// then 111's arrow has nowhere of its own and bends into the empty file's slot: both arrows and the slot go red. On
// "unzipping" the two arrows turn back up to both cards, a red ? over each; a taped red cross lands in the place 111
// doesn't have. Everything slides away and one 0 tile drops at centre; it pulses; a second 0 slides in beside it; zeros
// ripple out to a row past the frame's edges (as S13 opens); "zip bomb" over it at "bomb".
const ZP12 = { s: 44, pitch: 172, cardY: 245, slotY: 530, slots: ['00', '01', '10', '11', '0', '1', ''] };
function zp12X(i) { return 800 + (i - 3.5) * ZP12.pitch; }
function zp12SlotW(code) { return code.length ? code.length * ZP12.s + 12 : 34; }
// a shorter file's place: dashed while free, solid amber once a card is arrowed into it, red when two are
function zp12Slot(c, x, y, code, o = {}) {
  const { a = 1, k = 1, digits = 0, claim = 0, red = 0, flash = 0 } = o; if (a <= .003 || k <= 0) return;
  const w = zp12SlotW(code), h = ZP12.s + 14, x0 = x - w / 2;
  c.save(); c.globalAlpha *= a * clamp(k * 2) * zpDimA();
  if (claim < 1 || red > 0) { c.save(); c.globalAlpha *= 1 - claim * (1 - red); c.strokeStyle = flash > 0 ? mixc('#2A2B29', ZP.amberDeep, flash) : 'rgba(42,43,41,.85)'; c.lineWidth = 2.4; c.setLineDash([7, 5]); c.strokeRect(x0, y - h / 2, w * clamp(k), h); c.restore(); }
  if (claim > 0) { c.strokeStyle = red > 0 ? mixc(ZP.amberDeep, zpRed(), red) : ZP.amberDeep; c.lineWidth = 3.4 + 1.4 * red; c.globalAlpha *= claim; c.strokeRect(x0, y - h / 2, w, h); }
  c.restore();
  for (let j = 0; j < code.length; j++) zpText(c, code[j], x0 + 6 + (j + .5) * ZP12.s, y + 2, { size: 40, w: 600, a: a * lerp(.62, 1, claim) * clamp(digits * 3 - j * .5) });
}
function draw(c, p, ch, x) {
  const Z = ZP12, out = clamp(ch.out || 0), noiseOff = clamp(ch.noiseOff || 0), deal = Math.max(0, ch.deal || 0), eight = clamp(ch.eight || 0), shorter = clamp(ch.shorter || 0);
  const g2 = clamp(ch.g2 || 0), g1 = clamp(ch.g1 || 0), g0 = clamp(ch.g0 || 0), seven = clamp(ch.seven || 0), pulse8 = clamp(ch.pulse8 || 0), pulse7 = clamp(ch.pulse7 || 0);
  const map = Math.max(0, ch.map || 0), clash = clamp(ch.clash || 0), back = clamp(ch.back || 0), ask = clamp(ch.ask || 0), cross = clamp(ch.cross || 0);
  const away = clamp(ch.away || 0), zero = clamp(ch.zero || 0), pulse = clamp(ch.pulse || 0), zero2 = clamp(ch.zero2 || 0), run = Math.max(0, ch.run || 0), bomb = clamp(ch.bomb || 0);
  c.save(); c.translate(-W / 2, -H / 2);
  // what S11 left: the card (70.1 KB, widened), the counter with its large ↑, the bars; the noise square slides off
  if (out < 1) {
    const a = 1 - clamp(out * 1.6);
    zpCard(c, 190, 300, 260, 130, '70.1 KB', { size: 40, w8: 500, sc: .8, lift: 6, a });
    zpCounter(c, '70.1 KB', { a, up: 1 });
    zpPairBars(c, 980, 1360, 740, 130, [.97, 1, .98, .99], { a });
  }
  if (noiseOff < 1) {
    const nx = 1170 + 900 * ein(noiseOff), na = 1 - clamp(noiseOff * 1.5 - .5);
    zpBitSquare(c, nx, 360, 380, 'noise', { a: na });
    zpText(c, 'after both tricks', nx, 586, { size: 30, w: 600, font: 'sans', col: ZP.paper, a: na * (1 - clamp(out * 1.6)) });
  }
  // the whole argument slides away to the left at the end
  const aw = 1 - clamp(away * 1.4 - .3), dx = -1900 * ein(away);
  if (aw > 0) {
    c.save(); c.translate(dx, 0);
    const X = zp12X, cy = Z.cardY, sy = Z.slotY, ch2 = (Z.s + 20) / 2, sh = (Z.s + 14) / 2;
    // the counts: 8 over the cards, a count under each group of slots, 7 under them all
    const pop = (k, s = 3) => lerp(.55, 1, zpBack(k, s)), ask0 = 1 - ask;
    if (eight > 0) {
      zpBracket(c, X(0) - 88, X(7) + 88, cy - ch2 - 44, { k: eight, h: 14, lw: 3.4, a: aw * ask0 });
      zpText(c, '8', 800, 100, { size: 92 * pop(eight) * (1 + .2 * Math.sin(Math.PI * pulse8)), w: 700, col: ZP.amberDeep, a: clamp(eight * 3) * aw * ask0 });
    }
    const group = (k, i0, i1, n, label) => {
      if (k <= 0) return; const x0 = X(i0) - zp12SlotW(Z.slots[i0]) / 2 - 6, x1 = X(i1) + zp12SlotW(Z.slots[i1]) / 2 + 6, m = (x0 + x1) / 2;
      zpBracket(c, x0, x1, sy + sh + 20, { k, h: -12, lw: 3, a: aw });
      zpText(c, n, m, sy + sh + 62, { size: 50 * pop(k), w: 700, col: ZP.amberDeep, a: clamp(k * 3) * aw });
      zpText(c, label, m, sy + sh + 104, { size: 34, w: 600, font: 'sans', col: ZP.ink, a: clamp(k * 2 - .5) * aw });
    };
    group(g2, 0, 3, '4', '2 bits'); group(g1, 4, 5, '2', '1 bit'); group(g0, 6, 6, '1', 'empty file');
    if (seven > 0) {
      const x0 = X(0) - 56, x1 = X(6) + 23, m = (x0 + x1) / 2;
      zpBracket(c, x0, x1, sy + sh + 144, { k: seven, h: -14, lw: 3.4, a: aw });
      zpText(c, '7', m, sy + sh + 212, { size: 88 * pop(seven) * (1 + .2 * Math.sin(Math.PI * pulse7)), w: 700, col: ZP.amberDeep, a: clamp(seven * 3) * aw });
    }
    // the shorter files, each under one card; nothing under 111
    Z.slots.forEach((code, i) => {
      const dg = i < 4 ? g2 : i < 6 ? g1 : 0, cl = clamp((map - i) * 3), red = i === 6 ? clash : 0;
      zp12Slot(c, X(i), sy, code, { k: clamp(shorter * 2.4 - i * .2), digits: dg, claim: cl, red, flash: i === 6 ? Math.sin(Math.PI * g0) : 0, a: aw });
    });
    // the arrows: one from each card into the slot under it; 111's bends into the empty file's slot
    const top = cy + ch2 + 8, bot = sy - sh - 8, ar = (i) => i < 7 ? [[X(i), top], [X(i), bot]] : (() => { const pts = []; for (let j = 0; j <= 24; j++) { const t = j / 24, u = 1 - t; pts.push([u * u * X(7) + 2 * u * t * X(7) + t * t * (X(6) + 12), u * u * top + 2 * u * t * (bot - 40) + t * t * bot]); } return pts; })();
    for (let i = 0; i < 8; i++) {
      const k = clamp((map - i) * (i < 7 ? 3 : 1)); if (k <= 0) continue; const hot = i >= 6 ? clash : 0, pts = ar(i), down = i >= 6 ? 1 - back : 1;
      if (i === 6) pts[1] = [X(6) - 8, bot];
      if (down > 0) zpGlowLine(c, pts, { k, lw: i < 6 ? 3 : 3.6, head: 13, a: aw * down, glow: .4, ...(hot > 0 && { col: mixc(ZP.amber, zpRed(), hot) }) });
      if (i >= 6 && back > 0) zpGlowLine(c, [...pts].reverse(), { k: back, lw: 4.2, head: 17, a: aw, glow: .4, col: zpRed(), dash: [14, 10] });
    }
    // the eight three-bit files, dealt in a row
    for (let i = 0; i < 8; i++) {
      const k = clamp(deal - i); if (k <= 0) continue; const e = eout(k);
      zpBitCard(c, X(i), cy - 50 * (1 - e), i.toString(2).padStart(3, '0'), { s: Z.s, a: clamp(k * 3) * aw, rot: zpN(i, 6) * .02, lift: 5 + 26 * (1 - e) });
      if (i >= 6 && ask > 0) zpText(c, '?', X(i), cy - ch2 - 50, { size: 64 * pop(clamp(ask * 1.6 - (i - 6) * .6), 2.4), w: 700, font: 'sans', col: zpRed(), a: clamp(ask * 4 - (i - 6) * 1.5) * aw });
    }
    // the place 111 doesn't have, crossed out
    if (cross > 0) zpCross(c, X(7), sy, .72, { k: cross, a: aw, drop: 160 * (1 - eout(clamp(cross * 2))) });
    c.restore();
  }
  // a pattern: one 0; it pulses; a second slides in; then zeros ripple out to a row past the frame (S13's row)
  if (zero > 0) {
    const e = eout(zero), s2 = eio(zero2) * ZP_ROW.pitch / 2, P = ZP_ROW.pitch, x0 = 800 - ZP_ROW.pitch / 2;
    zpTile(c, 800 - s2, 450 - 70 * (1 - e), '0', { a: clamp(zero * 3), lift: 4 + 30 * (1 - e), hi: Math.sin(Math.PI * pulse) * .8 + .15 * pulse });
    if (zero2 > 0) zpTile(c, x0 + P + 260 * (1 - eout(zero2)), 450, '0', { a: clamp(zero2 * 3), lift: 4 + 14 * (1 - eout(zero2)) });
    if (run > 0) for (let i = -14; i <= 15; i++) {
      const d = i <= 0 ? -i : i - 1; if (d < 1) continue; const k = clamp(run * 13 - d + 1); if (k <= 0) continue; const ee = eout(k);
      zpTile(c, x0 + i * P, 450 - 26 * (1 - ee), '0', { a: clamp(k * 2.5), lift: 4 + 26 * (1 - ee) });
    }
  }
  // the bomb: named over the row
  if (bomb > 0) zpText(c, 'zip bomb', 800, 336 - 50 * (1 - eout(bomb)), { size: 64 * lerp(.72, 1, zpBack(bomb, 2)), w: 700, font: 'sans', col: ZP.red, a: clamp(bomb * 2) });
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
