// SC 06 · sees (round 4, docs/buffett/plans/05-16-staging.md): the See's shop full screen, 1972, $25,000,000; scene 2's
// balance comes back tipped the other way (the price three times what is inside), Graham beside it, TOO DEAR; the shelves
// full screen under a card: the price of a pound, a step up every year, no new money in; then the video's frame on the
// navy panel: the mill sends every dollar back into itself; See's takes its place and the dollars go to the owner, the tray
// fills, $2 BILLION+; the machine's first part, counted, and the businesses kept since, one card at a time.
// Page pixels (1600 × 900).
const S6_YEARS = [1972, 2024], S6_P = (n) => 1.95 * Math.pow(1.054, n);   // (a pound of See's: $1.95 in 1972, about $30 now; drawn, not traded)
const S6_KEPT = [['geico-logo', '1996'], ['dairy-queen-logo', '1998'], ['bnsf-railway-logo', '2010'], ['duracell-logo', '2016']];
/** Draw a logo asset into a round part card. */
const s6In = (id, f = .62) => (g, r) => { const it = _asset(id); if (!it || !it.img) return; const s = Math.min(r * 2 * f / it.w, r * 2 * f / it.h); g.drawImage(it.img, -it.w * s / 2, -it.h * s / 2, it.w * s, it.h * s); };
function draw(c, p, ch, x) {
  const v = (k, d = 0) => ch[k] === undefined ? d : ch[k];
  c.save(); c.translate(-800, -450);
  // ── 1972: the shop, full screen ──
  const sh = v('shop'), shOut = bfIO(v('shopOut')), sdx = 1800 * (1 - bfIO(sh)) - 1800 * shOut;
  if (sh > 0 && shOut < 1) {
    bfFootage(c, 'see-s-candies-shop', 0, { k: 1, dx: sdx, z: 1 + .08 * v('push'), fy: .1 });
    c.save(); c.translate(sdx, 0);
    bfTag(c, '1972', 1110, 132, v('year'), { size: 52 }); bfTag(c, 'CALIFORNIA', 1330, 136, v('cal'), { size: 44, col: BF.navy, rot: .02 });
    c.restore();
  }
  // ── the balance, tipped the other way: the price three times what is inside; Graham; TOO DEAR ──
  const bl = v('bal'), blOut = bfIO(v('balOut')), bx = 860 + 1200 * (1 - bfOut(bl)) - 1900 * blOut, th = -.17 * bfIO(v('tilt'));
  if (bl > 0 && blOut < 1) {
    const { hl, hr } = bfBalance(c, bx, 230, .78, th);
    c.save(); c.translate(bx, 230); c.scale(.78, .78);
    bfTag(c, 'THE PRICE', -330, -110, v('lblL'), { size: 64, col: BF.navy, rot: -.015 }); bfTag(c, 'WHAT IS INSIDE', 330, -110, v('lblR'), { size: 64, col: BF.navy, rot: .015 });
    bfFigure(c, hr[0] + 4, hr[1] + 380, v('paper'), '$8M', 'ON PAPER', { w: 330, h: 210, size: 110, subSize: 46, col: BF.card, rot: .02 });
    const fl = bfIO(v('fly')), fx0 = (800 - bx) / .78, fy0 = (700 - 230) / .78, fx1 = hl[0] + 4, fy1 = hl[1] + 380;
    if (v('fig') > 0) bfFigure(c, fx0 + (fx1 - fx0) * fl, fy0 + (fy1 - fy0) * fl - Math.sin(fl * Math.PI) * 140, v('fig'), '$25M', fl > .5 ? 'THE PRICE' : '1972', { w: 400 - 70 * fl, h: 230 - 20 * fl, size: 132 - 22 * fl, subSize: 40 - 4 * fl });
    c.restore();
    const gr = v('graham'); if (gr > 0) { const L = bfLand(gr); bfCut(c, 'cut-graham', 320 - 1800 * blOut, 548, 430 * L.sc, { lift: L.lift + 2, a: L.a }); bfPlate(c, 'BENJAMIN GRAHAM', 320 - 1800 * blOut, 790, gr, { size: 40 }); }
    bfStamp(c, 'TOO DEAR', bx + (hl[0] + 4) * .78 + 40, 230 + (hl[1] + 380) * .78 - 170, v('stamp'), { size: 70, rot: -.12, solid: true });
  }
  if (v('fig') > 0 && bl <= 0) bfFigure(c, 800 + sdx, 700, v('fig'), '$25M', '1972', { w: 400, h: 230, size: 132, subSize: 40 });
  // ── the frame on the navy panel: the mill keeps every dollar; See's hands them to the owner ──
  const nv = v('navy'); if (nv > 0) bfNavy(c, nv);
  if (nv > 0) {
    c.save(); c.translate(1900 * (1 - bfIO(Math.min(1, nv))), 0);   // (the diagram rides in on its panel: never an empty dark frame)
    const W = BF_WAYS.biz;
    bfWays(c, { track: v('track'), dash: v('dash'), one: v('one'), two: v('two'), tray: v('tray'), fill: v('fill'), flow1: v('flow1'), flow2: v('flow2'), stop1: v('stop1', 1e9), earnings: v('earn'), fade1: v('millOut'),
      biz: (cc, xx, yy, w, h) => {
        const mo = bfIO(v('millOut')), ms = v('mill'); if (ms > 0 && mo < 1) bfMill(cc, xx - 1300 * mo, yy + 20, 420, { grey: 1, a: clamp(ms * 3) });
        const se = v('seesIn'); if (se > 0) { cc.save(); cc.translate(0, -620 * (1 - bfOut(se))); bfPrint(cc, 'see-s-candies-shop', 0, 0, w, h, { rot: .02, lift: 12, tape: false, fy: .35 }); cc.rotate(.02); bfTape(cc, -w / 2 + 30, -h / 2 + 10, 130, 36, -.6, 1); bfTape(cc, w / 2 - 30, -h / 2 + 10, 130, 36, .6, 1); cc.restore(); }   // (taped at the top: the pipe runs by its foot)
      } });
    bfFigure(c, 1300, 430, v('bn'), '$2 BILLION+', 'SINCE 1972', { w: 450, h: 196, size: 74, subSize: 32 });
    // the machine's first part, counted; the businesses kept since, one card at a time
    bfPart(c, 1, 196, 150, v('part'), s6In('see-s-candies-logo', .72));
    S6_KEPT.forEach(([id, yr], i) => { const k = clamp(v('kept') - i); if (k <= 0) return; bfLogo(c, id, 216, 330 + i * 140, 280, 112, k, { rot: (hash(i, 5) - .5) * .05 }); bfT(c, yr, 380, 330 + i * 140, { size: 36, col: BF.chalk, align: 'left', a: clamp(k * 2 - .6), track: 1 }); });
    c.restore();
  }
  // ── the shelves full screen (over the frame, which it cuts in from); the price of a pound, a step a year; no new money in ──
  const sv = v('shelves'), svOut = v('shelvesOut');
  if (sv > 0 && svOut < 1) {
    const ddx = 1800 * (1 - bfIO(sv));
    bfFootage(c, 'see-s-candies-box', 0, { k: 1, dx: ddx, z: 1.02 + .06 * v('push2'), dim: .5 * v('dimS') });
    const cd = v('card'); if (cd > 0) { const L = bfLand(cd), X0 = 330, X1 = 1290, B0 = 690, H = 400, yOf = (p) => B0 - p / 32 * H, xOf = (n) => X0 + (X1 - X0) * n / 52;
      c.save(); c.translate(800 + ddx, 470); c.scale(L.sc, L.sc); c.translate(-800, -470);
      const st = clamp(v('stairs')), nn = Math.floor(52 * st);
      sheet(c, 800, 470, 1180, 620, { lift: L.lift + 4, a: L.a, rot: -.01, kx: { col: '#F1EBDA' } }, (g) => {
        g.save(); g.translate(-800, -470);
        cgLedger(g, X0 - 20, 260, X1 + 30, B0, { cols: 6, rows: 4, crease: 800, sheet: [210, 160, 1390, 780] });
        bfT(g, "SEE'S · PRICE OF A POUND", 260, 214, { size: 44, align: 'left', track: .5, col: CG.ink });
        bfT(g, '1972', X0, 728, { size: 30, col: CG.grey }); bfT(g, '2024', X1, 728, { size: 30, col: CG.grey });
        if (st > 0) { const pts = [[xOf(0), yOf(S6_P(0))]]; for (let i = 0; i < nn; i++) { pts.push([xOf(i + 1), yOf(S6_P(i))]); pts.push([xOf(i + 1), yOf(S6_P(i + 1))]); } pts.push([xOf(52 * st), yOf(S6_P(nn))]);
          cgPlot(g, pts, 1, { col: CG.green, lw: 10, edge: 7 }); cgDot(g, xOf(0), yOf(1.95), 9, { col: CG.ink }); cgDot(g, xOf(52 * st), yOf(S6_P(nn)), 12, { col: CG.green });
          bfT(g, '$1.95', xOf(0) + 12, yOf(1.95) - 34, { size: 34, align: 'left', col: CG.ink, a: clamp(st * 8) }); }
        const nm = v('newm'); if (nm > 0) { g.save(); g.setLineDash([22, 14]); g.strokeStyle = CG.ink; g.lineWidth = 6; g.beginPath(); g.moveTo(X0, B0 - 14); g.lineTo(X0 + (X1 - X0) * bfOut(nm), B0 - 14); g.stroke(); g.restore(); bfT(g, 'NEW MONEY PUT IN', X1, B0 - 68, { size: 44, align: 'right', col: CG.ink, a: clamp(nm * 3) }); }
        g.restore();
      });
      // the price now, on a yellow block riding the head of the stairs
      if (st > 0) cgHi(c, [['$' + S6_P(nn).toFixed(2), 40]], xOf(52 * st) - 86, yOf(S6_P(nn)) - 58, clamp(st * 8), { size: 40, rot: -.03, seed: 61 });
      c.restore(); }
  }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
