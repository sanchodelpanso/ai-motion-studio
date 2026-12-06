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
// the machine's parts, ahead of their telling (each comes back in its chapter): company cards over the day's chart
const S1_PARTS = [['see-s-candies-logo', 790, 286, -.03], ['geico-logo', 1130, 286, .02], ['coca-cola-logo', 620, 478, .025], ['bnsf-railway-logo', 960, 478, -.015], ['apple-logo', 1300, 478, .03], ['dairy-queen-logo', 790, 670, .02], ['duracell-logo', 1130, 670, -.025]];
function draw(c, p, ch, x) {
  const v = (k, d = 0) => ch[k] === undefined ? d : ch[k];
  c.save(); c.translate(-800, -450);
  // ── the 2017 meeting, full screen, then a print on the desk (beats 1–5) ──
  const go = v('go'), u = bfIO(go), out = bfIO(v('frameOut')), fdx = -1700 * out, mv = (a, b) => a + (b - a) * u;
  if (v('ft') > 0 && out < 1) {
    c.save(); c.translate(fdx, 0);
    bfFootage(c, S1_SHOT, v('play'), { k: v('ft'), go, to: [S1.fx, S1.fy, S1.fw - 32, 0], ht: v('ht'), z: 1 + .05 * v('push'), fx: .42, fy: .3, low: v('low') * (1 - u), src: 'BERKSHIRE HATHAWAY ANNUAL MEETING · 6 MAY 2017' });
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
    sheet(c, 1270, 250, 440, 280, { lift: L.lift, rot: .02, a: L.a, kx: { col: '#F8F6EE' } }, (g) => {
      g.save(); g.strokeStyle = 'rgba(110,140,170,.35)'; g.lineWidth = 1; for (let gx = -220; gx <= 220; gx += 22) { g.beginPath(); g.moveTo(gx, -140); g.lineTo(gx, 140); g.stroke(); } for (let gy = -140; gy <= 140; gy += 22) { g.beginPath(); g.moveTo(-220, gy); g.lineTo(220, gy); g.stroke(); } g.restore();
      bfT(g, 'BRK.B', -190, -92, { size: 70, align: 'left' });
      marker(g, [[-190, 10], [-120, 4], [-60, 12], [0, 2], [60, 8]], { col: BF.green, lw: 9, seed: 3 });
      const dn = v('qDrop'), upk = v('qUp');
      if (dn > 0 && upk < 1) { g.save(); g.globalAlpha = 1 - upk; g.setLineDash([12, 9]); g.strokeStyle = BF.navy; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(60, 8); g.lineTo(60 + 90 * dn, 8 + 105 * dn); g.stroke(); g.restore(); }
      if (upk > 0) { g.save(); g.setLineDash([12, 9]); g.strokeStyle = BF.green; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(60, 8); g.lineTo(60 + 90 * upk, 8 - 100 * upk); g.stroke(); g.restore(); }
      if (v('qMark') > 0 && upk < 1) hand(g, '?', 168, 112, { size: 110, col: BF.navy, k: v('qMark'), a: 1 - upk });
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
    if (bd > 0) { const L = bfLand(bd); e2Paper(c, 1242, 250, 590, 112, { col: BF.amber, rot: -.025, lift: L.lift, a: L.a, fibre: .5, path: (g, w, h) => { g.moveTo(-w / 2 + 14, -h / 2 + 6); for (let i = 0; i <= 12; i++) g.lineTo(-w / 2 + w * i / 12, -h / 2 + (hash(i, 7) - .5) * 10); g.lineTo(w / 2 - 10, -h / 2 + 14); for (let i = 0; i <= 6; i++) g.lineTo(w / 2 + (hash(i, 8) - .5) * 18, -h / 2 + h * i / 6); for (let i = 12; i >= 0; i--) g.lineTo(-w / 2 + w * i / 12, h / 2 + (hash(i, 9) - .5) * 10); for (let i = 6; i >= 0; i--) g.lineTo(-w / 2 + (hash(i, 10) - .5) * 18, -h / 2 + h * i / 6); g.closePath(); } }, (g) => bfT(g, '1 DECEMBER 2026', 0, 3, { size: 64, track: 1 })); }
    const heads = [['NPR', 'LEGENDARY INVESTOR WARREN BUFFETT DIES'], ['FOX BUSINESS', 'WARREN BUFFETT DIES AT 96 …'], ['ROLLING STONE', '‘ORACLE’ BILLIONAIRE … DEAD AT 96']];
    heads.forEach(([who, line], i) => { const k = clamp(v('news') - i); if (k <= 0) return; const L = bfLand(k), dx = 180 * (1 - bfOut(k));
      sheet(c, 1240 + dx, 410 + i * 118, 610, 96, { lift: L.lift * .6, rot: (i - 1) * .012, a: L.a, kx: { col: '#EEEAE0', torn: 'lr', newsprint: true } }, (g) => { bfT(g, who, -282, -24, { size: 28, align: 'left', col: '#6B6458', track: 1.5 }); bfT(g, line, -282, 14, { size: 28, align: 'left', col: '#1E1C19' }); }); });
    c.restore();
  }
  // ── the price card (beats 6–10) ──
  const cd = v('card'), aw = bfIO(v('away'));
  if (cd > 0 && aw < 1) {
    const dx = 1500 * (1 - bfOut(cd)) - 1900 * aw;
    c.save(); c.translate(dx, 0);
    sheet(c, S1.cx, S1.cy, S1.cw, S1.ch, { lift: 10, rot: 0, kx: { col: '#F8F6EE' } }, (g) => {
      g.save(); g.translate(-S1.cx, -S1.cy);
      g.strokeStyle = 'rgba(110,140,170,.26)'; g.lineWidth = 1; for (let gx = 360; gx <= 1440; gx += 30) { g.beginPath(); g.moveTo(gx, 110); g.lineTo(gx, 810); g.stroke(); } for (let gy = 110; gy <= 810; gy += 30) { g.beginPath(); g.moveTo(360, gy); g.lineTo(1440, gy); g.stroke(); }
      bfT(g, 'BRK.B · 2 DECEMBER 2026', 400, 158, { size: 50, align: 'left', track: .5 });
      for (const pr of [565, 570, 575, 580]) { bfT(g, String(pr), 455, s1Y(pr), { size: 28, align: 'right', col: '#4A5468' }); g.fillStyle = 'rgba(31,42,60,.35)'; g.fillRect(466, s1Y(pr) - 1, 14, 2); }
      // yesterday's close, dashed, and its name
      const cl = v('close'); if (cl > 0) { g.save(); g.setLineDash([16, 10]); g.strokeStyle = '#8F8C86'; g.lineWidth = 4; g.beginPath(); g.moveTo(480, s1Y(573.72)); g.lineTo(480 + 740 * cl, s1Y(573.72)); g.stroke(); g.restore(); bfT(g, '1 DEC CLOSE  573.72', 486, s1Y(573.72) - 24, { size: 28, align: 'left', col: '#6E6B65', a: bfSeg(cl, .6, 1) }); }
      // the shares traded: ten grey days before, today green and as tall, a dashed average
      const bars = v('bars');
      if (bars > 0) {
        const base = 750, sc = 26; bfT(g, 'SHARES TRADED', 480, 590, { size: 30, align: 'left', col: '#4A5468', a: clamp(bars * 2) });
        S1_VOL.forEach((vol, i) => { const k = bfOut(clamp(bars - i)); if (k <= 0) return; const bx = 510 + 70 * i, hh = vol * sc * k; g.fillStyle = i === 10 ? BF.green : '#A8A49B'; g.fillRect(bx - 23, base - hh, 46, hh); });
        const avg = S1_VOL.slice(0, 10).reduce((s, q) => s + q, 0) / 10, la = clamp(bars - 10);
        if (la > 0) { g.save(); g.globalAlpha = la; g.setLineDash([10, 8]); g.strokeStyle = BF.navy; g.lineWidth = 2.5; g.beginPath(); g.moveTo(480, base - avg * sc); g.lineTo(1236, base - avg * sc); g.stroke(); g.restore();
          bfT(g, '4.79M', 1270, base - 4.79 * sc - 30, { size: 30, a: la, col: BF.green }); bfT(g, '10 DAYS BEFORE', 825, 784, { size: 28, a: la, col: '#6E6B65', track: 1 }); bfT(g, '2 DEC', 1210, 784, { size: 28, a: la, col: BF.green, track: 1 }); }
      }
      g.restore();
    });
    // the day's line: printed over the card, dipping, turning, climbing through the dashes
    const ln = v('line'); const ink = pdAbove(c);
    if (ln > 0) {
      const n = Math.max(1, Math.round((S1_PATH.length - 1) * clamp(ln))), pts = S1_PATH.slice(0, n + 1);
      ink.save(); ink.fillStyle = BF.green; ink.beginPath(); ink.arc(pts[0][0], pts[0][1], 11, 0, Math.PI * 2); ink.fill(); ink.restore();
      if (pts.length > 1) { ink.save(); ink.strokeStyle = BF.green; ink.lineWidth = 11; ink.lineJoin = 'round'; ink.lineCap = 'round'; ink.beginPath(); pts.forEach((q, i) => i ? ink.lineTo(q[0], q[1]) : ink.moveTo(q[0], q[1])); ink.stroke(); ink.restore(); }
      bfT(ink, '569.74', pts[0][0] + 6, pts[0][1] - 34, { size: 28, align: 'left', col: BF.green, a: clamp(ln * 12) });
    }
    // the line stops at the close, inside the plotting area, and gets its dot (the day is done; nothing runs off the card)
    const on = v('lineOn'); if (on > 0) { const e = S1_PATH.at(-1); ink.save(); ink.fillStyle = BF.green; ink.beginPath(); ink.arc(e[0], e[1], 14 * bfOut(on), 0, Math.PI * 2); ink.fill(); ink.restore(); }
    const tr = v('tril'), back = v('trilBack'); bfLogo(c, 'berkshire-hathaway-logo', 900, 318, 520, 210, v('co') * (1 - clamp(back * 1.6)));   // his company, large while it is the subject, then the plate goes to the card's corner
    if (tr > 0) bfPlate(c, '$1.2 TRILLION', 900 + 418 * back, 540 + (150 - 540) * back, tr, { size: 44, sc: 2.5 + (.78 - 2.5) * back });   // (clear of the header's year, and of the +0.39% under it)
    if (v('up') > 0) { const e = S1_PATH.at(-1); bfTag(c, '+0.39%', e[0] + 112, e[1] + 78, v('up') * (1 - clamp(v('parts') - 3.5)), { size: 52, rot: -.03 }); }   // below-right of the close: clear of the line, its dot and the $1.2 trillion plate
    // his own words come back, on a torn piece of his slip, and get their tick
    const bt = v('bit'); if (bt > 0) { const L = bfLand(bt); const bw = bfW(c, 'go up tomorrow', 40, 'serif', 600); sheet(c, 985 + 140 * (1 - bfOut(bt)), 250, bw + 80, 92, { lift: L.lift, rot: -.03, a: L.a, kx: { col: BF.aged, torn: 'lr' } }, (g) => { g.save(); g.globalAlpha = .9; g.fillStyle = BF.amber; g.fillRect(-bw / 2 - 12, -26, bw + 24, 52); g.restore(); bfT(g, 'go up tomorrow', 0, 1, { size: 40, font: 'serif', w: 600, col: '#2A2620' }); });
      const tk = v('tick'); if (tk > 0) marker(pdAbove(c), [[985 - bw / 2 - 96, 248], [985 - bw / 2 - 74, 274], [985 - bw / 2 - 36, 214]], { col: BF.navy, lw: 9, k: tk, seed: 5 }); }
    // the machine he built: a navy panel covers the day's chart and its parts land on it, one card a company, under their label
    const mk = v('machine'); if (mk > 0) bfSheet(c, 800 + 1900 * (1 - bfIO(mk)), 450, 1800, 1100, BF.navy, { lift: 5 });
    const pt = v('parts'); if (pt > 0) S1_PARTS.forEach(([id, px, py, rot], i) => bfLogo(c, id, px, py, 312, 170, clamp(pt - i), { rot }));
    bfTag(c, 'WHAT BERKSHIRE OWNS', 960, 110, v('partsTag'), { size: 44, rot: -.012 });
    // his cut-out, named, lying beside the card, sixty years by it; it lifts away
    const cu = v('cut'), off = bfIO(v('cutOff'));
    if (cu > 0 && off < 1) { const xx = 236 - 620 * (1 - bfOut(cu)) - 660 * off, yy = 500 - 330 * off; bfCut(c, 'cut-buffett', xx, yy, 420, { lift: 10 + 50 * off, rot: -.02 - .1 * off, a: 1 - bfSeg(off, .85, 1) }); bfPlate(c, 'WARREN BUFFETT', xx + 6, yy + 238, clamp(v('cutPlate')), { size: 44 }); bfTag(c, '60 YEARS', xx - 20, yy - 262, v('years'), { size: 62, rot: .03 }); }
    c.restore();
  }
  // ── the mill arrives (beat 10): the colour mill, its torn label ──
  const ml = v('mill');
  if (ml > 0) bfMill(c, 800 + 1500 * (1 - bfOut(ml)), 430, 640, { labelK: v('millLabel') });
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
