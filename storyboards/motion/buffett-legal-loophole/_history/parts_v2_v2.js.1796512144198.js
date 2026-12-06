// The recut's own graphics (docs/buffett2/plan.md), on the cream desk, page pixels (1600 × 900):
// the myth's two lines from one start; the $178B tank of other people's money, which later swings its pipe like a cannon
// and has its bottom blown out in red (−$$$); a row of insurers' tanks, most leaking red; three policies stamped
// DECLINED; his letters stacking up, one a year, the float line highlighted on the top one.
const V2 = { tx: 800, ty: 488, tw: 560, th: 600 };
// the myth's lines: x 0…1 → page y (A: the same stocks with his own money; B: Berkshire), on the card 1300 × 740 at 800, 470
function v2LineA(u) { return 760 - 150 * (Math.pow(1.6, u * 3) - 1) / 3.1 - 14 * Math.sin(u * 19) * u; }
function v2LineB(u) { return 760 - 32 * (Math.pow(9, u * 2.3) - 1) - 10 * Math.sin(u * 23) * u; }
function v2Line(g, f, k, col, lw, top = -1e9, edge = 8) {
  if (k <= 0) return; const x0 = 250, x1 = 1350, n = 120, m = Math.max(1, Math.round(n * clamp(k))), pts = [];
  for (let i = 0; i <= m; i++) { const u = i / n, y = f(u); pts.push([x0 + (x1 - x0) * u, Math.max(top, y)]); if (y < top) break; }
  cgPlot(g, pts, 1, { col, lw, edge });
}
function v2Myth(c, v) {
  const k = v('myth'), out = v('mythOut'); if (k <= 0 || out >= 1) return;
  const dx = -1900 * bfIO(out), L = bfLand(k), ka = v('mA'), kb = v('mB');
  sheet(c, 800 + dx, 470, 1300, 740, { lift: 10 + L.lift * .6, a: L.a, rot: -.006, kx: { col: '#F1EBDA' } }, (g) => {
    g.save(); g.translate(-800, -470);
    cgLedger(g, 220, 130, 1400, 790, { cols: 6, rows: 5, crease: 812, sheet: [150, 100, 1450, 840] });
    v2Line(g, v2LineA, ka, CG.ink, 6, -1e9, 6);
    cgDot(g, 250, 760, 13, { col: CG.ink });
    g.restore();
  });
  const T = pdAbove(c);
  // B leaves the card at its top edge and runs on, an arrow pointing up
  if (kb > 0) {
    const n = 160;   // (drawn whole above the card, a die-cut strip laid on it, so it runs off the card's top with no seam)
    {
      T.save(); T.lineCap = 'round'; T.lineJoin = 'round'; const runPts = [];
      let last = [0, 0];
      for (let i = 0; i <= n && i / n <= kb; i++) { const u = i / n, x = 250 + 1100 * u + dx, y = Math.max(-60, v2LineB(u)); runPts.push([x, y]); last = [x, y]; }
      cgPlot(T, runPts, 1, { col: CG.green, lw: 14, edge: 9 }); cgDot(T, 250 + dx, v2LineB(0), 13, { col: CG.ink }); T.strokeStyle = CG.green; T.lineWidth = 14;
      if (last[1] <= -40) { T.beginPath(); T.moveTo(last[0] - 26, last[1] + 30); T.lineTo(last[0], last[1] - 4); T.lineTo(last[0] + 24, last[1] + 34); T.stroke(); }
      T.restore();
    }
  }
  // the tags at the lines' ends
  const ta = v('mTagA'), tb = v('mTagB');
  if (ta > 0) cgTape(c, 'SAME STOCKS · HIS OWN MONEY', 1090 + dx, 566, ta, { size: 36, rot: .012, seed: 17 });
  if (tb > 0) cgTape(c, 'BERKSHIRE', 1040 + dx, 236, tb, { size: 60, col: CG.green, rot: -.03, seed: 18 });
}
// the $178B tank, its cannon, and its bottom blown out
function v2Tank(c, v) {
  const k = v('otm'), out = v('otmOut'); if (k <= 0 || out >= 1) return;
  const tt = v('tt'), dx = -1900 * bfIO(out), L = bfLand(k), x = V2.tx + dx, y = V2.ty, w = V2.tw, h = V2.th;
  const lv = v('otmL', .78), blow = v('blow'), pour = v('pour'), tap = v('otmTap');
  // the cannon: a flat green pipe out of the drum's top right, turning to aim (style-2's pipes)
  const cn = v('cannon'), an = -.62 + .58 * v('aim'), clen = 330 * bfOut(cn), cpx = x + w / 2 - 60, cpy = y - h / 2 + 70;
  if (cn > 0) cgPipe(c, [[cpx - Math.cos(an) * 30, cpy - Math.sin(an) * 30], [cpx + Math.cos(an) * clen, cpy + Math.sin(an) * clen]], 30, 1, { lift: 16, a: L.a });
  // the drum (the float drum, rebuilt): coins pour onto a heap; OTHER PEOPLE'S / MONEY on two tapes
  bfTank(c, x, y - L.lift * .5, w, h, { a: L.a, level: lv, pour: tap * (1 - clamp(blow * 3)), inF: tt, heap: 6 * tap, plate: "OTHER PEOPLE'S\nMONEY", plateK: v('otmP'), plateX: -w * .12, wave: tt * .4, lift: 12, pourDx: w * .55, spread: 5 });
  if (cn > 0) { const ex = cpx + Math.cos(an) * clen, ey = cpy + Math.sin(an) * clen; c.save(); c.translate(ex, ey); c.rotate(an); kxCut(c, 0, 0, 34, 92, { lift: 19, a: L.a * clamp(cn * 3 - 2), sk: .5 }, (g) => { g.fillStyle = CG.sticker; g.fillRect(-17, -46, 34, 92); g.fillStyle = CG.greenDeep; g.fillRect(-11, -40, 22, 80); }); c.restore(); }
  // targets: torn kraft scraps, a marker "?" on each (what to aim it at, still unknown)
  const tg = v('targets');
  for (let i = 0; i < 3; i++) {
    const kk = clamp(tg * 3 - i); if (kk <= 0) continue; const ty = [210, 470, 730][i], tx = [1400, 1430, 1390][i] + dx, Lt = bfLand(kk);
    cgSticker(c, 'cg-kraft', tx, ty - Lt.lift * .4, 170 * Lt.sc, { rot: [-.08, .05, -.03][i], lift: Lt.lift + 6, a: Lt.a });
    hand(c, '?', tx - 26, ty + 40, { size: 120, col: CG.ink, k: clamp(kk * 2 - .8) });
  }
  // the bottom tears open in steps: a dark hole inside the drum's body, its torn paper rim lighter; short cracks
  if (blow > 0) {
    const T = pdAbove(c), st = Math.min(1, Math.floor(clamp(blow * 1.4) * 4 + .999) / 4), u = bfOut(st), bx = x - w * .02, by = y + h / 2 - 110, r = 100 * u;
    const rim = (sc, j0) => { T.beginPath(); for (let i = 0; i <= 30; i++) { const a2 = Math.PI * 2 * i / 30, rr = r * sc * (i % 2 ? .74 : 1) * (.84 + .32 * hash(i + j0, 7)); T.lineTo(bx + Math.cos(a2) * rr * 1.35, by + Math.sin(a2) * rr * .7); } T.closePath(); };
    T.save(); T.beginPath(); T.rect(x - w / 2 + 6, y - h / 2, w - 12, h - 20); T.clip();
    rim(1.16, 3); T.fillStyle = '#5F8A6C'; T.fill(); rim(1.06, 5); T.fillStyle = CG.sticker; T.fill(); rim(1, 0); T.fillStyle = '#1C1A16'; T.fill();
    T.strokeStyle = 'rgba(20,30,22,.8)'; T.lineWidth = 3.5; T.lineCap = 'round';
    for (let i = 0; i < 7; i++) { const a2 = Math.PI * 2 * hash(i, 9), l0 = r * 1.2, l1 = r * (1.45 + .35 * hash(i, 11)); T.beginPath(); T.moveTo(bx + Math.cos(a2) * l0 * 1.35, by + Math.sin(a2) * l0 * .7); T.lineTo(bx + Math.cos(a2 + .1) * l1 * 1.35, by + Math.sin(a2 + .1) * l1 * .7); T.stroke(); }
    T.restore();
    if (pour > 0) for (let i = 0; i < 16; i++) {
      const t0 = i * .11, s2 = pour - t0; if (s2 <= 0) continue; const d = (s2 % 1.6) / 1.6, side = (hash(i, 3) - .5) * 2;
      if (pour > 2.2 && s2 > 1.6) continue;
      if (i % 3 === 2) cgCoin(c, bx + side * (60 + 330 * d), by + 40 + 520 * d * d, 30, { sq: .3 + .6 * Math.abs(Math.cos(d * 9 + i)), rot: side * 2 * d, a: clamp((1 - d) * 4) });
      else bfBill(c, bx + side * (60 + 330 * d), by + 40 + 520 * d * d, 96, { rot: side * 2.2 * d + hash(i, 5), back: i % 2 === 0, lift: 22, a: clamp((1 - d) * 4) });
    }
  }
  // $178B on a yellow block, a pen arrow to the drum (the float pool's callout)
  const f = v('otmF'), fo = 1 - v('otmFo'); if (f > 0 && fo > 0) cgCallout(c, [['$178B', 104], ['FLOAT · 2025', 30]], x + 470, y - 250, x + w / 2 - 20, y - h * .12, f, { size: 104, rot: -.03, seed: 63, bend: -.3, a: fo });   // (it leaves whole: otmFo fades it)
  const m = v('minus'); if (m > 0) bfStamp(c, '−$$$', x + 440, y + 40, m, { size: 132, solid: true, rot: -.14 });
}
// a row of insurers' tanks: the four on the left leak red, the one on the right holds
function v2Row(c, v) {
  const k = v('row'), out = v('rowOut'); if (k <= 0 || out >= 1) return;
  const dx = -1900 * bfIO(out), tt = v('rowT'), neg = v('rowNeg');
  for (let i = 0; i < 5; i++) {
    const kk = clamp(k * 5 - i), L = bfLand(kk); if (kk <= 0) continue;
    // drums at a readable size (over 40 % of the frame's height); the fifth, the one that holds, larger
    const leak = i < 4, x = (leak ? 170 + 272 * i : 1300) + dx, w = leak ? 240 : 300, h = leak ? 380 : 440, y = 620 - h / 2, lv = leak ? Math.max(.1, .74 - tt * (.07 + .025 * i)) : .72 + .06 * clamp(tt * .2);
    const rk = leak ? 0 : clamp((neg - 3.6) * 2.5);
    bfTank(c, x, y - L.lift * .4, w, h, { a: L.a, level: lv, wave: tt * .5 + i, lift: 10 });
    if (!leak) { if (rk > 0) { cgRing(c, x, y + 10, w * .66, h * .6, rk, { lw: 14, seed: 8 }); cgTape(c, 'BERKSHIRE', x, y - h / 2 - 58, rk, { size: 50, rot: -.02, seed: 19 }); } continue; }
    const T = pdAbove(c), by = y + h / 2 - 12;
    T.save(); T.globalAlpha *= L.a; T.fillStyle = BF.red;
    T.beginPath(); T.ellipse(x, by + 6, 30, 14, 0, 0, Math.PI * 2); T.fill();
    for (let j = 0; j < 4; j++) { const d = ((tt * 1.4 + j * .25) % 1); if (tt <= 0) break; const yy = by + 20 + 130 * d * d; T.globalAlpha = L.a * clamp((1 - d) * 3); T.beginPath(); T.arc(x + (hash(j, i) - .5) * 14, yy, 11 - 4 * d, 0, Math.PI * 2); T.fill(); }
    T.globalAlpha = L.a * .9; T.beginPath(); T.ellipse(x, by + 168, 70 * clamp(tt * .6), 16 * clamp(tt * .6), 0, 0, Math.PI * 2); T.fill();
    T.restore();
    const nk = clamp(neg - i); if (nk > 0) bfTag(c, '−$', x, y - h / 2 - 56, nk, { size: 54, col: BF.red, ink: '#F6F3EC', rot: (i % 2 ? .04 : -.04) });
  }
}
// three policies priced below their claims, each stamped DECLINED
const V2_POL = [['$400', '$520'], ['$1,000', '$1,150'], ['$90', '$130']];
function v2Pol(c, v) {
  const k = v('pol'), out = v('polOut'); if (k <= 0 || out >= 1) return;
  const dx = -1900 * bfIO(out), dec = v('dec'), st = v('polStack');
  for (let i = 0; i < 3; i++) {
    const kk = clamp(k * 3 - i); if (kk <= 0) continue; const x = 340 + 460 * i + dx, y = [470, 440, 480][i], rot = [-.04, .02, .05][i];
    bfDoc(c, x, y, 420, 540, kk, { head: 'POLICY', sub: 'NO. ' + (4471 + i * 38), top: 3, bottom: st > 0 ? 0 : 4, rot, size: 32,
      lines: [{ t: 'Premium  ' + V2_POL[i][0], size: 31, w: 600 }, { t: 'Expected claims  ' + V2_POL[i][1], size: 31, w: 600 }] });
    // what comes in against what goes out: the premium a short stack of coins, the expected claims a taller one, edged in red
    const sk = clamp(st * 3 - i * .6); if (sk > 0 && kk >= 1) {
      const pv = parseFloat(V2_POL[i][0].replace(/[$,]/g, '')), cv = parseFloat(V2_POL[i][1].replace(/[$,]/g, '')), nc = 10, np = Math.round(nc * pv / cv), base = y + 196, r = 28, step = r * .42;
      [[x - 78, np, 'PREMIUM'], [x + 78, nc, 'CLAIMS']].forEach(([sx, n, lab], j) => { const m = Math.min(n, Math.floor(n * clamp(sk * 1.6 - j * .5) + 1e-6)); for (let q = 0; q < m; q++) cgCoin(c, sx + (hash(q + i * 17, 3 + j) - .5) * 5, base - q * step, r, { sq: .3, lift: 8 + q * .4 });
        cgCaps(c, lab, sx, base + r * .6 + 22, { size: 20, track: 1.5, a: clamp(sk * 3 - j) }); });
      if (sk > .7) { const top = base - nc * step - r * .5, k2 = clamp((sk - .7) / .3); marker(c, [[x + 78 - r - 12, base + r * .5 + 4], [x + 78 - r - 12, top], [x + 78 + r + 12, top], [x + 78 + r + 12, base + r * .5 + 4]], { col: BF.red, lw: 6, k: k2, seed: 21 + i }); }
    }
  }
  // the stamps go on after every card, so no card covers one
  for (let i = 0; i < 3; i++) { const dk = clamp(dec - i); if (dk > 0 && clamp(k * 3 - i) > 0) bfStamp(c, 'DECLINED', 340 + 460 * i + dx, [470, 440, 480][i] + 100, dk, { size: 70, rot: -.2 + .06 * i }); }
}
// his letters, one a year from 1967, stacking up; the float line highlighted on the top one
function v2Letters(c, v) {
  const n = v('lt'), out = v('ltOut'); if (n <= 0 || out >= 1) return;
  const dx = -1900 * bfIO(out), top = Math.min(59, Math.ceil(n)), hi = v('lhi');
  for (let i = Math.max(0, top - 7); i < top; i++) {
    const kk = clamp(n - i), yr = 1967 + i, j = i - (top - 7), x = 760 + 14 * j + dx + (hash(i, 4) - .5) * 30, y = 470 - 10 * j + (hash(i, 6) - .5) * 20, rot = (hash(i, 2) - .5) * .12;
    const isTop = i === top - 1, w = 640, h = 780, L = bfLand(kk);
    c.save(); c.translate(x, y); c.scale(L.sc, L.sc);
    // aged typewritten paper (style-3's letter): fibre, a warm vignette, foxing; the float line swiped in yellow marker
    sheet(c, 0, 0, w, h, { lift: 6 + j * 2 + L.lift, rot, a: L.a, kx: { col: '#EEE4CB' } }, (g) => {
      e2Fibre(g, -w / 2, -h / 2, w, h, .9);
      const vg = g.createRadialGradient(0, 0, w * .3, 0, 0, Math.hypot(w, h) * .6); vg.addColorStop(0, 'rgba(150,110,50,0)'); vg.addColorStop(1, 'rgba(150,110,50,' + (.18 + .14 * hash(i, 9)) + ')'); g.fillStyle = vg; g.fillRect(-w / 2, -h / 2, w, h);
      g.fillStyle = 'rgba(140,96,40,.15)'; for (let f = 0; f < 22; f++) { g.beginPath(); g.arc(-w / 2 + w * hash(f + i * 31, 91), -h / 2 + h * hash(f + i * 31, 92), 1.5 + 6 * Math.pow(hash(f, 93 + i), 3), 0, Math.PI * 2); g.fill(); }
      bfT(g, 'BERKSHIRE HATHAWAY INC.', 0, -h / 2 + 66, { size: 26, track: 3, font: 'mono', w: 600, col: '#2B2418' });
      bfT(g, 'TO THE SHAREHOLDERS · ' + yr, 0, -h / 2 + 106, { size: 20, track: 2, font: 'mono', w: 500, col: '#6A5A40' });
      g.fillStyle = '#2B2418'; g.fillRect(-w / 2 + 50, -h / 2 + 136, w - 100, 2); g.fillRect(-w / 2 + 50, -h / 2 + 141, w - 100, .8);
      let yy = -h / 2 + 180;
      for (let r = 0; r < 17; r++) {
        const ln = r === 7, lw = (w - 100) * (r % 6 === 5 ? .55 + .2 * hash(r, i) : 1 - .06 * hash(r, i + 3));
        if (ln && isTop && hi > 0) marker(g, [[-w / 2 + 44, yy + 1], [-w / 2 + 44 + (lw + 12) * clamp(hi), yy - 1]], { col: CG.yellow, lw: 30, seed: 17, a: .92 });
        g.fillStyle = ln && isTop && hi > 0 ? 'rgba(43,36,24,.55)' : 'rgba(60,45,25,.17)'; for (let xx = 0; xx < lw; xx += 14) g.fillRect(-w / 2 + 50 + xx, yy - 5, Math.min(10 + 3 * hash(r * 37 + xx, i), lw - xx), 10); yy += 33;
      }
    });
    c.restore();
    if (isTop && hi > 0) bfTag(c, 'FLOAT', x - w / 2 - 70, y - h / 2 + 180 + 7 * 33, hi, { size: 40, rot: -.05 });
  }
  if (top > 0) cgHi(c, [[String(1966 + top), 70]], 1290 + dx, 170, clamp(n * 2), { size: 70, rot: .03, seed: 62 });
}
function draw(c, p, ch, x) {
  const v = (k, d = 0) => ch[k] === undefined ? d : ch[k];
  c.save(); c.translate(-800, -450);
  v2Myth(c, v); v2Row(c, v); v2Pol(c, v); v2Letters(c, v); v2Tank(c, v);
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
