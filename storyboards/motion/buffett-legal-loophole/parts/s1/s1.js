// SC 01 · the-prediction: the 2017 meeting full screen (round 4: real footage edge to edge, the Vox way), dated, the
// question on a graph slip, his answer printed on a slip in the lower third as he says it; it freezes into a halftone
// print and shrinks onto the desk; the day he died on a navy panel with the papers' headlines; the next day's price on a graph-paper card (it opened
// lower and closed up, on an ordinary day's volume); his cut-out lifts away and the line runs on; the mill arrives.
// Page pixels (1600 × 900). Plan: docs/buffett/plans/01-04-pilot.md, scene 1.
const S1 = { fx: 480, fy: 380, fw: 820, fh: 405, cx: 900, cy: 460, cw: 1100, ch: 720 };
const S1_SHOT = 'ft-2017-died';   // (scripts/buffett/footage.py: his line starts 9.58 s into the shot)
const S1_WORDS = [['If', 50], ['I', 50], ['died', 50], ['tonight,', 50], ['I', 50], ['think', 50], ['the', 50], ['stock', 50], ['would', 50], ['go', 64, 1, 'br'], ['up', 64, 1], ['tomorrow.', 64, 1]];
// 2 December 2026, BRK.B through the day: open 569.74, low 567.13 early, close 575.96 (the shape between them is drawn, not traded)
const S1_PATH = (() => { const n = 78, out = []; for (let i = 0; i <= n; i++) { const u = i / n; let p = u < .1 ? 569.74 + (567.13 - 569.74) * bfIO(u / .1) : 567.13 + (575.96 - 567.13) * Math.pow((u - .1) / .9, 1.25); const taper = Math.min(1, Math.abs(u - .1) * 9) * Math.min(1, (1 - u) * 12) * Math.min(1, u * 30); p += (hash(i, 31) - .5) * 1.1 * taper + (hash(i >> 2, 33) - .5) * .8 * taper; out.push([480 + u * 740, 520 - (p - 565) / 15 * 300]); } return out; })();
const S1_VOL = [4.62, 5.1, 4.31, 4.88, 4.45, 5.27, 4.7, 4.19, 4.96, 4.58, 4.79];
const s1Y = (p) => 520 - (p - 565) / 15 * 300;
// the machine he built: a navy panel slides in over what is there and its parts land on it, one card a company, under their label
function s1Machine(c, v) {
  const mk = v('machine'); if (mk > 0) bfSheet(c, 800 + 1900 * (1 - bfIO(mk)), 450, 1800, 1100, BF.navy, { lift: 5 });
  const pt = v('parts'); if (pt > 0) S1_PARTS.forEach(([id, px, py, rot, h, kind], i) => { const k = clamp(pt - i); if (kind === 's') { const L = bfLand(k); cgSticker(c, id, px, py - L.lift * .4, h * L.sc, { rot, lift: L.lift + 6, a: L.a }); } else cgLogoCut(c, id, px, py, h, k, { rot }); });
  bfTag(c, 'WHAT BERKSHIRE OWNS', 960, 110, v('partsTag'), { size: 44, rot: -.012 });
}
// the machine's parts, ahead of their telling (each comes back in its chapter): company cards over the day's chart
// (style-2's circuit stickers: the real products die-cut in their own colours; the rest their logos cut from their shapes)
const S1_PARTS = [['cut-seesbox', 610, 330, -.05, 250, 's'], ['geico-logo', 1070, 240, .02, 56, 'l'], ['cut-bottle', 470, 540, .04, 330, 's'], ['cut-train', 930, 450, -.015, 190, 's'], ['apple-logo', 1330, 420, .03, 150, 'l'], ['dairy-queen-logo', 800, 700, .02, 110, 'l'], ['duracell-logo', 1150, 690, -.025, 60, 'l']];
function draw(c, p, ch, x) {
  const v = (k, d = 0) => ch[k] === undefined ? d : ch[k];
  c.save(); c.translate(-800, -450);
  // ── the 2017 meeting, full screen, then a print on the desk (beats 1–5) ──
  const go = v('go'), u = bfIO(go), out = bfIO(v('frameOut')), fdx = -1700 * out, mv = (a, b) => a + (b - a) * u;
  if (v('ft') > 0 && out < 1) {
    c.save(); c.translate(fdx, 0);
    bfFootage(c, S1_SHOT, v('play'), { k: v('ft'), go, to: [S1.fx, S1.fy, S1.fw - 32, 0], ht: v('ht'), z: 1 + .05 * v('push'), fx: .42, fy: .3, low: v('low') * (1 - u) });   // (no source line: the tags date it)
    bfPlate(c, 'WARREN BUFFETT', mv(318, 290), mv(318, 548), v('plate'), { size: 52 });
    bfTag(c, 'OMAHA', mv(150, 176), mv(118, 640), v('omaha'), { size: 44 }); bfTag(c, '6 MAY 2017', mv(386, 412), mv(120, 642), v('date'), { size: 44, rot: .015 });
    bfTag(c, 'AGED 96', 800, 228, v('aged'), { size: 48, rot: .03 });
    c.restore();
  }
  // the question slip: BRK.B, a flat line, its end bending down (navy dashes, "?"), then up in green dashes (his answer)
  const q = v('q'), nav = bfIO(v('navy'));   // (over the footage's curtain, right of him)
  if (q > 0 && out < 1) {
    const L = bfLand(q);
    c.save(); c.translate(1262 - 1700 * out, 262); c.scale(1.2, 1.2); c.translate(-1270, -250);
    sheet(c, 1270, 250, 440, 280, { lift: L.lift, rot: .02, a: L.a, kx: { col: '#F1EBDA' } }, (g) => {
      cgLedger(g, -196, -40, 196, 116, { cols: 4, rows: 3, crease: null, sheet: [-220, -140, 220, 140] });
      bfT(g, 'BRK.B', -190, -92, { size: 70, align: 'left', col: CG.ink });
      cgPlot(g, [[-190, 10], [-120, 4], [-60, 12], [0, 2], [60, 8]], 1, { col: CG.green, lw: 10, edge: 6 });
      const dn = v('qDrop'), upk = v('qUp');
      if (dn > 0 && upk < 1) { g.save(); g.globalAlpha = 1 - upk; g.setLineDash([12, 9]); g.strokeStyle = CG.ink; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(60, 8); g.lineTo(60 + 90 * dn, 8 + 105 * dn); g.stroke(); g.restore(); }
      if (upk > 0) { g.save(); g.setLineDash([12, 9]); g.strokeStyle = CG.green; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.moveTo(60, 8); g.lineTo(60 + 90 * upk, 8 - 100 * upk); g.stroke(); g.restore(); }
      if (v('qMark') > 0 && upk < 1) hand(g, '?', 168, 112, { size: 110, col: CG.ink, k: v('qMark'), a: 1 - upk });
    });
    c.restore();
  }
  // his words on the aged slip, printed as he says them
  const sl = v('slip'), so = bfIO(v('slipOut'));
  if (sl > 0 && so < 1) bfSlip(c, 820, 752 + 130 * (1 - bfOut(sl)) + 380 * so, 1180, 196, S1_WORDS, v('words'), { a: clamp(sl * 3), sw: v('sw'), lift: 9, rot: -.008, pad: 54 });
  // the navy panel over the right half: the date and the headlines
  if (nav > 0 && out < 1) {
    const px = 1350 + 760 * (1 - nav) - 1700 * out;   // (its left edge at 900: over the slip's left end)
    c.save(); c.translate(px - 1350, 0);
    bfSheet(c, 1350, 450, 900, 1060, BF.navy, { lift: 6, rot: 0 });
    const bd = v('band');
    if (bd > 0) cgHi(c, [['1 DECEMBER 2026', 64]], 1242, 250, bd, { size: 64, rot: -.025, seed: 41 });
    const heads = [['NPR', 'LEGENDARY INVESTOR WARREN BUFFETT DIES'], ['FOX BUSINESS', 'WARREN BUFFETT DIES AT 96 …'], ['ROLLING STONE', '‘ORACLE’ BILLIONAIRE … DEAD AT 96']];
    // each a clipping of newsprint: the paper's name over a rule, the headline in bold serif, a few lines of grey copy
    heads.forEach(([who, line], i) => { const k = clamp(v('news') - i); if (k <= 0) return; const L = bfLand(k), dx = 180 * (1 - bfOut(k)), W = 640, H = 150;
      cgScrap(c, 1238 + dx + (i - 1) * 14, 418 + i * 152, W, H, { lift: L.lift * .6 + 3, rot: [-.02, .014, -.008][i], a: L.a, col: '#E9E4D6', torn: 'lrtb', stuff: 'cl-kraft', stuffA: .25, seed: 31 + i }, (g) => {
        bfT(g, who, -W / 2 + 34, -H / 2 + 26, { size: 22, align: 'left', col: '#5E584C', track: 2 }); g.fillStyle = 'rgba(30,28,25,.72)'; g.fillRect(-W / 2 + 34, -H / 2 + 42, W - 68, 2.5);
        const hs = Math.min(36, 36 * (W - 76) / bfW(g, line, 36, 'serif', 800)); bfT(g, line, -W / 2 + 34, -4, { size: hs, align: 'left', font: 'serif', w: 800, col: '#1A1814' });
        g.fillStyle = 'rgba(70,64,54,.34)'; for (let j = 0; j < 3; j++) { const ww = (W - 68) * (j === 2 ? .5 + .2 * hash(i, j) : .92 + .08 * hash(i, j + 3)); g.fillRect(-W / 2 + 34, H / 2 - 50 + j * 13, ww, 5); }
      }); });
    c.restore();
  }
  // ── the price card (beats 6–10) ──
  const cd = v('card'), aw = bfIO(v('away'));
  if (cd > 0 && aw < 1) {
    const dx = 1500 * (1 - bfOut(cd)) - 1900 * aw;
    c.save(); c.translate(dx, 0);
    sheet(c, S1.cx, S1.cy, S1.cw, S1.ch, { lift: 10, rot: -.004, kx: { col: '#F1EBDA' } }, (g) => {
      g.save(); g.translate(-S1.cx, -S1.cy);
      cgLedger(g, 470, 190, 1260, 760, { cols: 6, rows: 5, crease: 905, sheet: [350, 100, 1450, 820] });
      bfT(g, 'BRK.B · 2 DECEMBER 2026', 400, 152, { size: 50, align: 'left', track: .5, col: CG.ink });
      for (const pr of [565, 570, 575, 580]) { bfT(g, String(pr), 455, s1Y(pr), { size: 28, align: 'right', col: CG.grey }); g.fillStyle = 'rgba(40,36,28,.6)'; g.fillRect(462, s1Y(pr) - 1, 12, 2.5); }
      // yesterday's close, dashed, and its name
      const cl = v('close'); if (cl > 0) { g.save(); g.setLineDash([16, 10]); g.strokeStyle = 'rgba(40,36,28,.55)'; g.lineWidth = 4; g.beginPath(); g.moveTo(480, s1Y(573.72)); g.lineTo(480 + 740 * cl, s1Y(573.72)); g.stroke(); g.restore(); bfT(g, '1 DEC CLOSE  573.72', 486, s1Y(573.72) - 24, { size: 28, align: 'left', col: CG.grey, a: bfSeg(cl, .6, 1) }); }
      // the shares traded: ten grey days before, today green and as tall, a dashed average
      const bars = v('bars');
      if (bars > 0) {
        const base = 750, sc = 26; bfT(g, 'SHARES TRADED', 486, 590, { size: 30, align: 'left', col: CG.grey, a: clamp(bars * 2) });
        S1_VOL.forEach((vol, i) => { const k = bfOut(clamp(bars - i)); if (k <= 0) return; const bx = 510 + 70 * i, hh = vol * sc * k; g.fillStyle = CG.sticker; g.fillRect(bx - 28, base - hh - 5, 56, hh + 5); g.fillStyle = i === 10 ? CG.green : '#B3AA94'; g.fillRect(bx - 23, base - hh, 46, hh); });   // (paper bars, die-cut)
        const avg = S1_VOL.slice(0, 10).reduce((s, q) => s + q, 0) / 10, la = clamp(bars - 10);
        if (la > 0) { g.save(); g.globalAlpha = la; g.setLineDash([10, 8]); g.strokeStyle = CG.ink; g.lineWidth = 2.5; g.beginPath(); g.moveTo(480, base - avg * sc); g.lineTo(1236, base - avg * sc); g.stroke(); g.restore();
          bfT(g, '4.79M', 1210, base - 4.79 * sc - 30, { size: 30, a: la, col: CG.ink }); bfT(g, '10 DAYS BEFORE', 825, 784, { size: 28, a: la, col: CG.grey, track: 1 }); bfT(g, '2 DEC', 1210, 784, { size: 28, a: la, col: CG.green, track: 1 }); }
      }
      g.restore();
    });
    // the day's line: printed over the card, dipping, turning, climbing through the dashes
    const ln = v('line'); const ink = pdAbove(c);
    if (ln > 0) {
      const n = Math.max(1, Math.round((S1_PATH.length - 1) * clamp(ln))), pts = S1_PATH.slice(0, n + 1);
      if (pts.length > 1) cgPlot(ink, pts, 1, { col: CG.green, lw: 12, edge: 8 });
      cgDot(ink, pts[0][0], pts[0][1], 10, { col: CG.ink });
      bfT(ink, '569.74', pts[0][0] + 6, pts[0][1] - 38, { size: 28, align: 'left', col: CG.ink, a: clamp(ln * 12) });
    }
    // the line stops at the close, inside the plotting area, and gets its dot (the day is done; nothing runs off the card)
    const on = v('lineOn'); if (on > 0) { const e = S1_PATH.at(-1); cgDot(ink, e[0], e[1], 13 * bfOut(on), { col: CG.green }); cgRing(c, e[0], e[1], 40, 36, on, { lw: 9, seed: 43 }); }
    const tr = v('tril'), back = v('trilBack'); bfLogo(c, 'berkshire-hathaway-logo', 900, 318, 520, 210, v('co') * (1 - clamp(back * 1.6)));   // his company, large while it is the subject, then the plate goes to the card's corner
    if (tr > 0) bfPlate(c, '$1.2 TRILLION', 900 + 418 * back, 540 + (150 - 540) * back, tr, { size: 44, sc: 2.5 + (.78 - 2.5) * back });   // (clear of the header's year, and of the +0.39% under it)
    if (v('up') > 0) { const e = S1_PATH.at(-1); cgCallout(c, [['+0.39%', 52]], e[0] + 120, e[1] + 120, e[0] + 22, e[1] + 34, v('up'), { size: 52, rot: -.03, seed: 42, a: 1 - clamp(v('parts') - 3.5) }); }   // below-right of the close: clear of the line, its dot and the $1.2 trillion plate
    // his own words come back, on a torn piece of his slip, and get their tick
    const bt = v('bit'); if (bt > 0) { const L = bfLand(bt); const bw = bfW(c, 'go up tomorrow', 40, 'serif', 600); cgScrap(c, 985 + 140 * (1 - bfOut(bt)), 250, bw + 80, 92, { lift: L.lift, rot: -.03, a: L.a, col: BF.aged, torn: 'lr', seed: 23 }, (g) => { g.save(); g.globalAlpha = .92; g.fillStyle = CG.yellow; g.fillRect(-bw / 2 - 12, -26, bw + 24, 52); g.restore(); bfT(g, 'go up tomorrow', 0, 1, { size: 40, font: 'serif', w: 600, col: '#2A2620' }); });
      const tk = v('tick'); if (tk > 0) marker(pdAbove(c), [[985 - bw / 2 - 96, 248], [985 - bw / 2 - 74, 274], [985 - bw / 2 - 36, 214]], { col: CG.ink, lw: 9, k: tk, seed: 5 }); }
    s1Machine(c, v);
    // his cut-out, named, lying beside the card, sixty years by it; it lifts away
    const cu = v('cut'), off = bfIO(v('cutOff'));
    if (cu > 0 && off < 1) { const xx = 236 - 620 * (1 - bfOut(cu)) - 660 * off, yy = 500 - 330 * off; bfCut(c, 'cut-buffett', xx, yy, 420, { lift: 10 + 50 * off, rot: -.02 - .1 * off, a: 1 - bfSeg(off, .85, 1) }); bfPlate(c, 'WARREN BUFFETT', xx + 6, yy + 238, clamp(v('cutPlate')), { size: 44 }); bfTag(c, '60 YEARS', xx - 20, yy - 262, v('years'), { size: 62, rot: .03 }); }
    c.restore();
  } else s1Machine(c, v);   // (the navy slides in over the tank before the card is there)
  // ── the mill arrives (beat 10): the colour mill, its torn label ──
  const ml = v('mill');
  if (ml > 0) bfMill(c, 800 + 1500 * (1 - bfOut(ml)), 430, 640, { labelK: v('millLabel') });
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
