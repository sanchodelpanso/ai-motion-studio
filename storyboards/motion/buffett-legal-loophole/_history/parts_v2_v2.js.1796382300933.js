// The recut's own graphics (docs/buffett2/plan.md), on the cream desk, page pixels (1600 × 900):
// the myth's two lines from one start; the $178B tank of other people's money, which later swings its pipe like a cannon
// and has its bottom blown out in red (−$$$); a row of insurers' tanks, most leaking red; three policies stamped
// DECLINED; his letters stacking up, one a year, the float line highlighted on the top one.
const V2 = { tx: 800, ty: 488, tw: 560, th: 600 };
// the myth's lines: x 0…1 → page y (A: the same stocks with his own money; B: Berkshire), on the card 1300 × 740 at 800, 470
function v2LineA(u) { return 760 - 150 * (Math.pow(1.6, u * 3) - 1) / 3.1 - 14 * Math.sin(u * 19) * u; }
function v2LineB(u) { return 760 - 32 * (Math.pow(9, u * 2.3) - 1) - 10 * Math.sin(u * 23) * u; }
function v2Line(g, f, k, col, lw) {
  if (k <= 0) return; const x0 = 250, x1 = 1350, n = 120, m = Math.max(1, Math.round(n * clamp(k)));
  g.save(); g.strokeStyle = col; g.lineWidth = lw; g.lineJoin = 'round'; g.lineCap = 'round'; g.beginPath();
  for (let i = 0; i <= m; i++) { const u = i / n, y = f(u); if (i === 0) g.moveTo(x0, y); else g.lineTo(x0 + (x1 - x0) * u, y); }
  g.stroke(); g.restore();
}
// the end of a line at k, in page pixels
function v2End(f, k) { const u = clamp(k); return [250 + 1100 * u, f(u)]; }
function v2Myth(c, v) {
  const k = v('myth'), out = v('mythOut'); if (k <= 0 || out >= 1) return;
  const dx = -1900 * bfIO(out), L = bfLand(k), ka = v('mA'), kb = v('mB');
  // B's top is clipped to the card; above the card it runs on as ink over things
  const cut = (u) => Math.max(108, v2LineB(u));
  sheet(c, 800 + dx, 470, 1300, 740, { lift: 10 + L.lift * .6, a: L.a, kx: { col: '#F8F6EE' } }, (g) => {
    g.save(); g.translate(-800, -470);
    g.strokeStyle = 'rgba(110,140,170,.26)'; g.lineWidth = 1;
    for (let gx = 180; gx <= 1420; gx += 30) { g.beginPath(); g.moveTo(gx, 120); g.lineTo(gx, 820); g.stroke(); }
    for (let gy = 120; gy <= 820; gy += 30) { g.beginPath(); g.moveTo(180, gy); g.lineTo(1420, gy); g.stroke(); }
    g.strokeStyle = BF.navy; g.lineWidth = 4; g.beginPath(); g.moveTo(220, 130); g.lineTo(220, 790); g.lineTo(1400, 790); g.stroke();
    v2Line(g, v2LineA, ka, '#7D8696', 9);
    v2Line(g, cut, kb, BF.green, 11);
    g.fillStyle = BF.navy; g.beginPath(); g.arc(250, 760, 14, 0, Math.PI * 2); g.fill();
    g.restore();
  });
  const T = pdAbove(c);
  // B leaves the card at its top edge and runs on, an arrow pointing up
  if (kb > 0) {
    const n = 160; let first = -1;
    for (let i = 0; i <= n; i++) { if (i / n > kb) break; if (v2LineB(i / n) < 108 && first < 0) first = i; }
    if (first >= 0) {
      T.save(); T.strokeStyle = BF.green; T.lineWidth = 11; T.lineCap = 'round'; T.beginPath();
      let last = [0, 0];
      for (let i = first; i <= n && i / n <= kb; i++) { const u = i / n, x = 250 + 1100 * u + dx, y = Math.max(-60, v2LineB(u)); if (i === first) T.moveTo(x, y); else T.lineTo(x, y); last = [x, y]; }
      T.stroke();
      if (last[1] <= -40) { T.beginPath(); T.moveTo(last[0] - 26, last[1] + 30); T.lineTo(last[0], last[1] - 4); T.lineTo(last[0] + 24, last[1] + 34); T.stroke(); }
      T.restore();
    }
  }
  // the tags at the lines' ends
  const ta = v('mTagA'), tb = v('mTagB');
  if (ta > 0) { const [ex, ey] = v2End(v2LineA, ka); bfPlate(c, 'SAME STOCKS · HIS OWN MONEY', ex - 300 + dx, ey - 70, ta, { size: 34 }); }
  if (tb > 0) bfTag(c, 'BERKSHIRE', 1060 + dx, 230, tb, { size: 52, col: BF.green, ink: '#F6F3EC', rot: -.03 });
}
// the $178B tank, its cannon, and its bottom blown out
function v2Tank(c, v) {
  const k = v('otm'), out = v('otmOut'); if (k <= 0 || out >= 1) return;
  const tt = v('tt'), dx = -1900 * bfIO(out), L = bfLand(k), x = V2.tx + dx, y = V2.ty, w = V2.tw, h = V2.th;
  const lv = v('otmL', .78), blow = v('blow'), pour = v('pour');
  // the cannon goes under the tank's lid: a navy pipe from the top right, turning to aim
  const cn = v('cannon');
  if (cn > 0) {
    const an = -.62 + .58 * v('aim'), len = 300 * bfOut(cn), px = x + w / 2 - 70, py = y - h / 2 + 40;
    bfSheet(c, px + Math.cos(an) * len / 2, py + Math.sin(an) * len / 2, len, 64, BF.navy, { lift: 18, rot: an, a: L.a });
    bfSheet(c, px + Math.cos(an) * (len - 10), py + Math.sin(an) * (len - 10), 30, 92, BF.navySoft, { lift: 20, rot: an, a: L.a * clamp(cn * 3 - 2) });
  }
  bfTank(c, x, y - L.lift * .5, w, h, { a: L.a, level: lv, tap: v('otmTap'), inF: tt, plate: 'OTHER PEOPLE\'S MONEY', plateK: v('otmP'), wave: tt * .4, lift: 12 });
  // targets: what to aim it at, still unknown
  const tg = v('targets');
  for (let i = 0; i < 3; i++) {
    const kk = clamp(tg * 3 - i); if (kk <= 0) continue; const ty = [210, 470, 730][i], tx = [1400, 1430, 1390][i] + dx;
    sheet(c, tx, ty, 190, 150, { lift: 8 + bfLand(kk).lift * .5, a: bfLand(kk).a, rot: [-.05, .03, -.02][i], kx: { col: '#F8F6EE' } }, (g) => {
      g.save(); g.setLineDash([12, 9]); g.strokeStyle = 'rgba(31,42,60,.55)'; g.lineWidth = 4; g.strokeRect(-80, -60, 160, 120); g.restore();
      bfT(g, '?', 0, 4, { size: 86, col: BF.navy });
    });
  }
  // the bottom blows out: a red hole, the bills pour out of it and fall away
  if (blow > 0) {
    const T = pdAbove(c), u = bfOut(clamp(blow * 1.4)), bx = x, by = y + h / 2 - 34, r = 150 * u;
    T.save(); T.fillStyle = BF.red; T.beginPath();
    for (let i = 0; i <= 22; i++) { const an = Math.PI * i / 22, rr = r * (i % 2 ? .62 : 1) * (.85 + .3 * hash(i, 7)); T.lineTo(bx + Math.cos(an) * rr * 1.25, by - Math.sin(an) * rr * .55); }
    T.closePath(); T.fill();
    T.strokeStyle = BF.red; T.lineWidth = 6; T.lineCap = 'round';
    for (let i = 0; i < 7; i++) { const an = Math.PI * (.08 + .84 * hash(i, 9)), l0 = r * .9, l1 = r * (1.5 + .9 * hash(i, 11)); T.beginPath(); T.moveTo(bx + Math.cos(an) * l0 * 1.2, by - Math.sin(an) * l0 * .55); T.lineTo(bx + Math.cos(an) * l1 * 1.25, by - Math.sin(an) * l1 * .6); T.stroke(); }
    T.restore();
    if (pour > 0) for (let i = 0; i < 16; i++) {
      const t0 = i * .11, s = pour - t0; if (s <= 0) continue; const d = (s % 1.6) / 1.6, side = (hash(i, 3) - .5) * 2;
      if (pour > 2.2 && s > 1.6) continue;
      bfBill(c, bx + side * (60 + 330 * d), by + 40 + 520 * d * d, 96, { rot: side * 2.2 * d + hash(i, 5), back: i % 2 === 0, lift: 22, a: clamp((1 - d) * 4) });
    }
  }
  const f = v('otmF'); if (f > 0) bfFigure(c, x + 470, y - 250, f, '$178B', 'FLOAT · 2025', { w: 360, h: 230, size: 116 });
  const m = v('minus'); if (m > 0) bfStamp(c, '−$$$', x + 440, y + 40, m, { size: 132, solid: true, rot: -.14 });
}
// a row of insurers' tanks: the four on the left leak red, the one on the right holds
function v2Row(c, v) {
  const k = v('row'), out = v('rowOut'); if (k <= 0 || out >= 1) return;
  const dx = -1900 * bfIO(out), tt = v('rowT'), neg = v('rowNeg');
  for (let i = 0; i < 5; i++) {
    const kk = clamp(k * 5 - i), L = bfLand(kk); if (kk <= 0) continue;
    const x = 240 + 280 * i + dx, y = 440, w = 220, h = 320, leak = i < 4, lv = leak ? Math.max(.1, .74 - tt * (.07 + .025 * i)) : .72;
    bfTank(c, x, y - L.lift * .4, w, h, { a: L.a, level: lv, wave: tt * .5 + i, lift: 10 });
    if (!leak) continue;
    const T = pdAbove(c), by = y + h / 2 - 12;
    T.save(); T.globalAlpha *= L.a; T.fillStyle = BF.red;
    T.beginPath(); T.ellipse(x, by + 6, 30, 14, 0, 0, Math.PI * 2); T.fill();
    for (let j = 0; j < 4; j++) { const d = ((tt * 1.4 + j * .25) % 1); if (tt <= 0) break; const yy = by + 20 + 150 * d * d; T.globalAlpha = L.a * clamp((1 - d) * 3); T.beginPath(); T.arc(x + (hash(j, i) - .5) * 14, yy, 11 - 4 * d, 0, Math.PI * 2); T.fill(); }
    T.globalAlpha = L.a * .9; T.beginPath(); T.ellipse(x, by + 190, 70 * clamp(tt * .6), 16 * clamp(tt * .6), 0, 0, Math.PI * 2); T.fill();
    T.restore();
    const nk = clamp(neg - i); if (nk > 0) bfTag(c, '−$', x, y - h / 2 - 56, nk, { size: 54, col: BF.red, ink: '#F6F3EC', rot: (i % 2 ? .04 : -.04) });
  }
}
// three policies priced below their claims, each stamped DECLINED
const V2_POL = [['$400', '$520'], ['$1,000', '$1,150'], ['$90', '$130']];
function v2Pol(c, v) {
  const k = v('pol'), out = v('polOut'); if (k <= 0 || out >= 1) return;
  const dx = -1900 * bfIO(out), dec = v('dec');
  for (let i = 0; i < 3; i++) {
    const kk = clamp(k * 3 - i); if (kk <= 0) continue; const x = 470 + 330 * i + dx, y = [470, 440, 480][i], rot = [-.05, .02, .06][i];
    bfDoc(c, x, y, 420, 540, kk, { head: 'INSURANCE POLICY', sub: 'NO. ' + (4471 + i * 38), top: 3, bottom: 4, rot, size: 32,
      lines: [{ t: 'Premium  ' + V2_POL[i][0], size: 34, w: 600 }, { t: 'Expected claims  ' + V2_POL[i][1], size: 34, w: 600 }] });
    const dk = clamp(dec - i); if (dk > 0) bfStamp(c, 'DECLINED', x, y + 40, dk, { size: 70, rot: -.2 + .06 * i });
  }
}
// his letters, one a year from 1967, stacking up; the float line highlighted on the top one
function v2Letters(c, v) {
  const n = v('lt'), out = v('ltOut'); if (n <= 0 || out >= 1) return;
  const dx = -1900 * bfIO(out), top = Math.min(59, Math.ceil(n)), hi = v('lhi');
  for (let i = Math.max(0, top - 7); i < top; i++) {
    const kk = clamp(n - i), yr = 1967 + i, j = i - (top - 7), x = 760 + 14 * j + dx + (hash(i, 4) - .5) * 30, y = 470 - 10 * j + (hash(i, 6) - .5) * 20, rot = (hash(i, 2) - .5) * .12;
    const isTop = i === top - 1, w = 640, h = 780, L = bfLand(kk);
    c.save(); c.translate(x, y); c.scale(L.sc, L.sc);
    sheet(c, 0, 0, w, h, { lift: 6 + j * 2 + L.lift, rot, a: L.a, kx: { col: '#FBFAF6' } }, (g) => {
      bfT(g, 'BERKSHIRE HATHAWAY INC.', 0, -h / 2 + 66, { size: 30, track: 3 });
      bfT(g, 'TO THE SHAREHOLDERS · ' + yr, 0, -h / 2 + 108, { size: 22, track: 2.5, col: '#5C6474' });
      g.fillStyle = BF.navy; g.fillRect(-w / 2 + 50, -h / 2 + 136, w - 100, 2.5);
      let yy = -h / 2 + 180;
      for (let r = 0; r < 17; r++) {
        const ln = r === 7, lw = (w - 100) * (r % 6 === 5 ? .55 + .2 * hash(r, i) : 1 - .06 * hash(r, i + 3));
        if (ln && isTop && hi > 0) { g.save(); g.globalAlpha = .8; g.fillStyle = BF.amber; g.fillRect(-w / 2 + 42, yy - 15, (lw + 16) * clamp(hi), 30); g.restore(); }
        g.fillStyle = ln && isTop && hi > 0 ? 'rgba(31,42,60,.42)' : 'rgba(31,42,60,.16)'; g.fillRect(-w / 2 + 50, yy - 6, lw, 12); yy += 33;
      }
    });
    c.restore();
    if (isTop && hi > 0) bfTag(c, 'FLOAT', x - w / 2 - 70, y - h / 2 + 180 + 7 * 33, hi, { size: 40, rot: -.05 });
  }
  if (top > 0) bfTag(c, String(1966 + top), 1290 + dx, 170, clamp(n * 2), { size: 70, col: BF.navy, ink: '#F6F3EC', rot: .03 });
}
function draw(c, p, ch, x) {
  const v = (k, d = 0) => ch[k] === undefined ? d : ch[k];
  c.save(); c.translate(-800, -450);
  v2Myth(c, v); v2Row(c, v); v2Pol(c, v); v2Letters(c, v); v2Tank(c, v);
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
