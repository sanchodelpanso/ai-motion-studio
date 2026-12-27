// The Rule of 16 (the creator's beginner's version, 2026-12-01: no Greek letters, ups blue and downs red). The fact sheet
// with 15.8% a year, and an arrow, ÷ ?, to an empty card ONE DAY. Why sixteen: four up-days in a row climb a straight line
// to 4%; one turns down and the path ends at 2%; hundreds of random paths fan out far slower than the straight line
// (±2% at four days, ±4% at sixteen). The same days as squares: 4 days are 2 on a side, 16 are 4, about 252 about 16.
// Then THE RULE OF 16 and 15.8% ÷ 16 ≈ ±1% a day; three cards with their whole sums over three bars on one line; a
// headline of 1.2% beside a normal day; and the square of days again, flipping at random, beside the coin.
const _R16 = [['Bond fund', '8%', '±0.5%', .5], ['Global stocks', '16%', '±1%', 1], ['Tech · crypto', '64%', '±4%', 4]];
const _R16_ROWS = [['Volatility (annualized)', '15.8%'], ['Average return', '9.4%'], ['Compound return', '8.2%'], ['Beta to the market', '0.92'], ['Sharpe ratio', '0.54']];
const _R16_G = { x: 560, y: 262, c: 26 };
const _R16_UP = '#3A66C2', _R16_DN = '#B4394A';
// the paper squares' own blue and red: the same two, a little quieter, as dyed paper (comment 80; no electric blue against red)
const _R16_PUP = '#3B5EA6', _R16_PDN = '#AC3D4A';
// the chart of random paths: day 0…16 along the foot, percent from the start up the side; N paths of ±1% a day
const _R16_C = { x0: 250, y0: 500, dx: 72, u: 21 };
const _R16_W = (() => { const out = []; for (let w = 0; w < 120; w++) { const p = [0]; for (let d = 0; d < 16; d++) p.push(p[d] + (hash(w * 41 + d, 77) < .5 ? 1 : -1)); out.push(p); } return out; })();
// an arrow that goes both ways: up or down
function _r16UpDown(c, x, y, h, col, k) {
  if (k <= 0) return; c.save(); c.globalAlpha *= clamp(k); c.strokeStyle = col; c.lineWidth = Math.max(4, h * .085); c.lineCap = 'round'; c.lineJoin = 'round'; const l = h / 2 * k, w = h * .19;
  c.beginPath(); c.moveTo(x, y - l); c.lineTo(x, y + l); c.moveTo(x - w, y - l + w); c.lineTo(x, y - l); c.lineTo(x + w, y - l + w); c.moveTo(x - w, y + l - w); c.lineTo(x, y + l); c.lineTo(x + w, y + l - w); c.stroke(); c.restore();
}
// the days as tiles: n of them laid, each marked up or down at random; foot, side 0…1 pick out the bottom row and the
// left column; pulse 0…1: each flips again at random, one after another in no order
function _r16Days(c, n, o = {}) {
  const { a = 1, foot = 0, side = 0, pulse = 0 } = o, G = _R16_G; if (a <= 0 || n <= 0) return c;
  const list = [], marks = [], dim = Math.max(foot, side);
  for (let i = 0; i < Math.ceil(n); i++) {
    const col = i % 16, row = Math.floor(i / 16), f = clamp(n - i), u = clamp((pulse - hash(i, 5) * .62) / .38), sw = Math.sin(Math.PI * u), up0 = hash(i, 150) < .5, up1 = hash(i, 279) < .5, up = u > .5 ? up1 : up0;
    const on = Math.max(row === 0 ? foot : 0, col === 0 ? side : 0), base = up ? _R16_PUP : _R16_PDN, cc = mixc(mixc(base, '#D9CFBE', dim * .6 * (1 - on)), up ? '#7EA0E8' : '#D9707C', sw * .5);
    const x = G.x + (col + .5) * G.c, y = G.y + (15 - row + .5) * G.c;
    list.push({ x, y, s: (G.c - 4.5) * (1 + .1 * sw), col: cc, lift: (1 - Math.pow(f, 2)) * 16 + 10 * sw, turn: u > 0 && u < 1 ? Math.PI * u : 0 });
    if (f >= 1 && (u <= 0 || u >= 1)) marks.push([x, y, up, dim * .5 * (1 - on)]);
  }
  tiles3(c, list, { a, h: 1.8 }); const c2 = pdAbove(c);   // (squares of paper, not dice: comment 80)
  c2.save(); c2.globalAlpha *= a; c2.fillStyle = '#F4EEDF';
  for (const [x, y, up, fd] of marks) { c2.globalAlpha = a * c.globalAlpha * (1 - fd) * .92; const d = up ? -1 : 1; c2.beginPath(); c2.moveTo(x, y + 5.4 * d); c2.lineTo(x - 5.4, y - 3.6 * d); c2.lineTo(x + 5.4, y - 3.6 * d); c2.closePath(); c2.fill(); }
  c2.restore(); return c2;
}
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  const e = (v) => 1 - Math.pow(1 - clamp(v), 3), sl = ch.a || 0, lp = clamp(ch.loop || 0), q = clamp(ch.q || 0), o1 = clamp(ch.out1 || 0), ax = clamp(ch.ax || 0), one = clamp(ch.one || 0), same = clamp(ch.same || 0), cancel = clamp(ch.cancel || 0), fan = ch.fan || 0, b4 = clamp(ch.b4 || 0), b16 = clamp(ch.b16 || 0), root3 = clamp(ch.curve || 0), cOut = clamp(ch.chartOut || 0), s4 = clamp(ch.s4 || 0), s16 = clamp(ch.s16 || 0), x252 = clamp(ch.x252 || 0), xs = clamp(ch.xs || 0), sq = clamp(ch.sq || 0), side = ch.side || 0, rt = ch.root || 0, rule = clamp(ch.rule || 0), ex = clamp(ch.ex || 0), cols = ch.cols || 0, div = ch.div || 0, res = ch.res || 0, t8 = clamp(ch.eight || 0), co = clamp(ch.colsOut || 0), nw = clamp(ch.news || 0), pl = clamp(ch.pill || 0), no = clamp(ch.newsOut || 0), bk = clamp(ch.back || 0), pu = clamp(ch.pulse || 0), cn = clamp(ch.coin || 0);
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  // ---- one year, one day ----
  if (sl > 0 && o1 < 1) {
    const up = -960 * e(o1), k1 = clamp(sl), k2 = clamp(sl - 1);
    if (k1 > 0) {
      sheet(c, 470, 452 + up + 70 * (1 - e(k1)), 760, 640, { rot: -.012, col: DESK.sheet, lift: 15, a: k1, kx: { stack: 2, clip: [300, -310, .1, 1.3] } }, (g) => {
        const L = -316, R = 316; caps2(g, 'Fact sheet', L, -256, { size: 30, w: 400, track: .5 });
        g.save(); g.font = SANS(58, 700); g.fillStyle = DESK.ink; g.textBaseline = 'middle'; try { g.letterSpacing = '.5px'; } catch (er) {} g.fillText('GLOBAL EQUITY FUND', L - 2, -200); g.restore(); g.fillStyle = DESK.ink; g.fillRect(L, -160, R - L, 4);
        { const sc = clamp(ch.scan || 0); if (sc > 0 && sc < 1) { const yy = -104 + 88 * 4 * sc; g.save(); g.globalAlpha = .55 * Math.min(1, Math.sin(Math.PI * sc) * 2.4); const gr = g.createLinearGradient(0, yy - 52, 0, yy + 52); gr.addColorStop(0, 'rgba(60,104,200,0)'); gr.addColorStop(.5, 'rgba(60,104,200,.42)'); gr.addColorStop(1, 'rgba(60,104,200,0)'); g.fillStyle = gr; g.fillRect(-380, yy - 52, 760, 104); g.restore(); } }
        { const rw = clamp(ch.row || 0); if (rw > 0) marker(g, [[-316, -70], [-6, -74]], { col: DESK.cobalt, lw: 6, k: rw, seed: 8 }); }
        _R16_ROWS.forEach((r, i) => { const y = -104 + i * 88; if (i) { g.fillStyle = 'rgba(60,52,40,.3)'; g.fillRect(L, y - 44, R - L, 1); } caps2(g, r[0], L, y, { size: 30, w: i ? 400 : 600, track: .3 }); g.save(); g.font = SANS(i ? 36 : 56, i ? 500 : 700); g.fillStyle = DESK.ink; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText(r[1], R, y); g.restore(); });
      });
      c.save(); c.translate(0, up); markerLoop(c, 700, 344, 112, 56, lp, { col: DESK.cobalt, lw: 7.5, turns: 1.18, seed: 2 }); c.restore();
    }
    if (k2 > 0) sheet(c, 1246, 452 + up + 60 * (1 - e(k2)), 460, 360, { rot: .02, col: '#F7F0DF', lift: 13, a: k2, kx: { rules: 52 } }, (g) => { caps2(g, 'One day', 0, -118, { size: 38, align: 'center', w: 600, track: 1 }); g.save(); g.strokeStyle = 'rgba(60,52,40,.4)'; g.lineWidth = 3; g.setLineDash([12, 10]); g.strokeRect(-166, -70, 332, 190); g.restore(); hand(g, '?', 0, 76, { size: 170, col: DESK.cobalt, align: 'center', a: clamp(k2 * 2 - 1) }); });
    if (q > 0) { c.save(); c.translate(0, up); handArrow(c, 836, 352, 1010, 424, q, { col: DESK.cobalt, lw: 7, bend: -.22, head: 24 }); { const k = clamp(q * 2 - .5); if (k > 0) { c.save(); c.globalAlpha *= clamp(k * 3); marker(c, [[866, 246], [926, 242]], { col: DESK.cobalt, lw: 9, k }); c.fillStyle = DESK.cobalt; for (const [dx, dy] of [[897, 218], [895, 270]]) { c.beginPath(); c.arc(dx, dy, 7.5, 0, Math.PI * 2); c.fill(); } c.restore(); } } hand(c, '?', 946, 282, { size: 108, col: DESK.cobalt, a: clamp(q * 2.4 - 1.2) }); { const wl = clamp(ch.wall || 0); if (wl > 0) markerLoop(c, 918, 252, 108, 66, wl, { col: DESK.cobalt, lw: 6, turns: 1.15, seed: 6 }); } c.restore(); }
  }
  // ---- why sixteen: ups and downs partly cancel ----
  if (ax > 0 && cOut < 1) {
    const C = _R16_C, X = (d) => C.x0 + d * C.dx, Y = (v) => C.y0 - v * C.u, mk = 1 - clamp(fan * 1.6);
    c.save(); c.translate(-1750 * (cOut < .5 ? 4 * cOut * cOut * cOut : 1 - Math.pow(-2 * cOut + 2, 3) / 2), 0);
    if (kxOn()) sheet(c, 846, 428, 1440, 776, { lift: 11, a: ax, rot: -.003, kx: { stack: 2, clip: [600, -350, .1, 1.05] } });
    c.strokeStyle = 'rgba(96,80,54,.34)'; c.lineWidth = 1.2; c.globalAlpha *= ax; c.beginPath(); for (let d = 0; d <= 16; d += 4) { c.moveTo(X(d), Y(16)); c.lineTo(X(d), Y(-8.5)); } for (let v = -8; v <= 16; v += 4) { c.moveTo(X(0), Y(v)); c.lineTo(X(16.4), Y(v)); } c.stroke(); c.globalAlpha /= ax;
    c.save(); c.strokeStyle = '#2B2824'; c.lineWidth = 3; c.beginPath(); c.moveTo(X(0), Y(0)); c.lineTo(X(0) + (X(16.6) - X(0)) * e(ax), Y(0)); c.stroke(); c.globalAlpha *= ax; c.font = SANS(30, 500); c.fillStyle = DESK.ink; c.textBaseline = 'middle'; c.textAlign = 'right'; const la0 = c.globalAlpha; for (const v of [-8, -4, 0, 4, 8, 12, 16]) { c.globalAlpha = la0 * (v === -8 || v > 8 ? clamp(fan) : 1); c.fillText((v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + '%', X(0) - 18, Y(v)); } c.globalAlpha = la0; c.textAlign = 'center'; for (const d of [4, 8, 12, 16]) c.fillText(String(d), X(d), Y(-8.5) + 28); c.restore();
    caps2(c, 'days', X(16) + 62, Y(-8.5) + 28, { size: 28, w: 500, align: 'center', a: ax });
    // the straight line: every move the same way
    if (same > 0) { const far = 4 + 12 * clamp((b16 - .1) * 2); c.save(); c.strokeStyle = '#6A5D47'; c.lineWidth = 4; c.setLineDash([14, 11]); c.beginPath(); c.moveTo(X(0), Y(0)); const t = fan > 0 ? far : 4 * same; c.lineTo(X(t), Y(t)); c.stroke(); c.restore(); if (far > 15.5) caps2(c, '16% if they never cancelled', X(16) - 10, Y(16) - 34, { size: 30, w: 600, align: 'right', upper: false, col: '#5E513D', track: .3 }); }
    // the paths: blue where they go up, red where they go down
    if (fan > 0) {
      const dMax = Math.min(16, fan); c.save(); c.lineWidth = 2.2; c.lineCap = 'round';
      for (const [dir, col] of [[1, _R16_UP], [-1, _R16_DN]]) { c.strokeStyle = col; for (let w = 0; w < _R16_W.length; w++) { c.globalAlpha = ax * .11; c.beginPath(); const pth = _R16_W[w], off = (hash(w, 9) - .5) * 9; for (let d = 0; d < dMax; d++) { const f = Math.min(1, dMax - d), dv = pth[d + 1] - pth[d]; if (dv !== dir) continue; c.moveTo(X(d), Y(pth[d]) + off); c.lineTo(X(d + f), Y(pth[d] + dv * f) + off); } c.stroke(); } }
      c.restore();
    }
    // the growing swing, on the square root of the days
    if (root3 > 0) for (const sg of [1, -1]) { const pts = []; for (let i = 0; i <= 64; i++) { const d = i / 4; pts.push([X(d), Y(sg * Math.sqrt(d))]); } inkLine(c, pts, { col: DESK.cobalt, lw: 8, k: root3 }); }
    for (const [k, d, v] of [[b4, 4, 2], [b16, 16, 4]]) if (k > 0) {
      const kk = e(k); c.save(); c.globalAlpha *= clamp(k * 3); c.strokeStyle = DESK.cobalt; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(X(d), Y(v * kk)); c.lineTo(X(d), Y(-v * kk)); for (const sg of [1, -1]) { c.moveTo(X(d) - 16, Y(sg * v * kk)); c.lineTo(X(d) + 16, Y(sg * v * kk)); } c.stroke(); c.restore();
      // (inside the fan the name is written on a torn card slip laid over the paths, which shades them; not on a blur of
      // paper over them)
      if (d === 4 && kxOn()) { const pa = clamp(k * 2 - 1); if (pa > 0) sheet(c, X(d) + 104, Y(v) - 46 + 8 * (1 - pa), 172, 86, { rot: -.03, lift: 8, a: pa, kx: { torn: 'lr', col: KX.card } }, (g) => hand(g, '±' + v + '%', -74, 32, { size: 80, col: DESK.cobalt })); }
      else { { const pa = clamp(k * 2 - 1); c.save(); c.globalAlpha *= (d === 4 ? .9 : 0) * pa; c.filter = 'blur(' + (9 * _zoom(c)).toFixed(1) + 'px)'; c.fillStyle = kxOn() ? KX.paper : DESK.lit; c.fillRect(X(d) + 30, Y(v) - 74, 148, 74); c.restore(); } hand(c, '±' + v + '%', X(d) + 30, Y(v) - 14, { size: 80, col: DESK.cobalt, a: clamp(k * 2 - 1) }); }
    }
    // a day: 1% up (blue) or down (red); four the same way; then the third turns
    const moves = [1, 1, 1, 1], flipAt = 1; let v = 0; const col = (d) => d > 0 ? _R16_UP : _R16_DN;
    if (one > 0 && mk > 0) {
      const n = same > 0 ? 4 * clamp(same * 1.02) : 0;
      c.save(); c.globalAlpha *= mk;
      const step = (x0, v0, dir, f, al) => { if (f <= 0) return; const x1 = X(x0 + f), y0 = Y(v0), y1 = Y(v0 + dir * f); c.save(); c.globalAlpha *= al; c.strokeStyle = col(dir); c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(X(x0), y0); c.lineTo(x1, y1); c.stroke(); c.fillStyle = col(dir); c.beginPath(); c.arc(x1, y1, 10, 0, Math.PI * 2); c.fill(); c.restore(); };
      for (let d = 1; d <= 4; d++) { c.save(); c.globalAlpha *= clamp(one * 2); c.font = SANS(21, 500); c.fillStyle = DESK.inkSoft; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(d === 1 ? 'day 1' : String(d), X(d), Y(-5.2)); c.restore(); }
      if (n <= 0) { const t2 = clamp(ch.tree || 0); if (t2 > 0) for (const v0 of [1, -1]) for (const dir of [1, -1]) step(1, v0, dir, e(clamp(t2 * 2 - (dir > 0 ? 0 : .6) - (v0 > 0 ? 0 : .3))), .62);
        for (const dir of [1, -1]) step(0, 0, dir, e(clamp(one * 2 - (dir > 0 ? 0 : .8))), 1); if (one > .4) { c.save(); c.globalAlpha *= clamp(one * 2 - 1); c.font = SANS(34, 700); c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = _R16_UP; c.globalAlpha *= 1 - clamp((ch.tree || 0) * 4); c.fillText('+1%', X(1) + 28, Y(1) - 10); c.fillStyle = _R16_DN; c.fillText('−1%', X(1) + 28, Y(-1) + 10); c.restore(); } }
      for (let d = 0; d < 4 && n > 0; d++) { const turn = d === flipAt ? e(cancel * 1.4) : 0, dir = d === flipAt ? 1 - 2 * turn : 1; const f = clamp(n - d); if (f <= 0) break; c.save(); const x1 = X(d + f), y0 = Y(v), y1 = Y(v + dir * f), cc = d === flipAt ? mixc(_R16_UP, _R16_DN, turn) : _R16_UP; c.strokeStyle = cc; c.lineWidth = 10; c.lineCap = 'round'; c.beginPath(); c.moveTo(X(d), y0); c.lineTo(x1, y1); c.stroke(); c.fillStyle = cc; c.beginPath(); c.arc(x1, y1, 10, 0, Math.PI * 2); c.fill(); c.restore(); v += dir * f; }
      if (n >= 3.9) { c.save(); c.font = SANS(42, 700); c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = DESK.ink; c.globalAlpha *= 1 - clamp(cancel * 3); c.fillText('4%', X(4) + 30, Y(4)); c.globalAlpha = mk * clamp(cancel * 3 - 2); c.fillStyle = DESK.cobalt; c.fillText('2%', X(4) + 30, Y(2)); c.restore(); }
      // the pair that cancels
      if (cancel > .6) { const k = e((cancel - .6) / .4); c.save(); c.globalAlpha *= k; c.strokeStyle = '#2B2824'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(X(0) + 8, Y(-.75)); c.lineTo(X(0) + 8, Y(-1.15)); c.lineTo(X(0) + 8 + (X(2) - X(0) - 16) * k, Y(-1.15)); if (k > .95) c.lineTo(X(2) - 8, Y(-.75)); c.stroke(); c.restore(); caps2(c, 'cancel', X(1), Y(-1.15) + 22, { size: 22, w: 600, align: 'center', a: k, track: .5 }); }
      c.restore();
    }
    c.restore();
  }
  // ---- the days as squares: the typical swing is the side ----
  const G = _R16_G, GW = 16 * G.c, foot = clamp(side), left = clamp(side - 1), back = bk > 0 ? (cols > 0 ? 0 : 1 - clamp(bk * 3)) : 1, gk = Math.max((1 - clamp(cols * 3)) * clamp(sq * 40), bk * clamp(sq * 40)), small = (1 - clamp(rule * 2)) * back;
  const brk = (x0, x1, y, txt, k, col = '#2B2824', sz = 44) => { if (k <= 0) return; c.save(); c.globalAlpha *= clamp(k * 3); c.strokeStyle = col; c.lineWidth = 3.4; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x0, y - 10); c.lineTo(x0, y); c.lineTo(x0 + (x1 - x0) * e(k), y); if (k > .97) c.lineTo(x1, y - 10); c.stroke(); c.font = SANS(sz, 700); c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; c.globalAlpha *= clamp(k * 2 - 1); c.fillText(txt, (x0 + x1) / 2, y + sz * .82); c.restore(); };
  // four days, two on a side; sixteen days, four: at the same scale, on the same line
  const B = G.y + GW, lots = [];
  if (small > 0) for (const [k, n, gx] of [[s4, 2, 150], [s16, 4, 330]]) if (k > 0) {
    for (let i = 0; i < n * n; i++) { const f = clamp(k * 2.2 * n * n / (n * n + 2) * 1.6 - i / (n * n)), col = i % n, row = Math.floor(i / n), up = hash(i + n * 31, 12) < .5; if (f <= 0) continue; lots.push({ x: gx + (col + .5) * G.c, y: B - (row + .5) * G.c, s: (G.c - 4.5) * Math.min(1, f * 2), col: up ? _R16_PUP : _R16_PDN, lift: (1 - f) * 16 }); }
  }
  if (lots.length) {
    tiles3(c, lots, { a: small }); const cm = pdAbove(c); cm.save(); cm.fillStyle = '#F4EEDF'; cm.globalAlpha = c.globalAlpha * small * .92; for (const t of lots) if (t.s > 20) { const d = t.col === _R16_PUP ? -1 : 1; cm.beginPath(); cm.moveTo(t.x, t.y + 5.4 * d); cm.lineTo(t.x - 5.4, t.y - 3.6 * d); cm.lineTo(t.x + 5.4, t.y - 3.6 * d); cm.closePath(); cm.fill(); } cm.restore();
    c.save(); c.globalAlpha *= small; caps2(c, '4 days', 150 + G.c, B - 2 * G.c - 30, { size: 28, w: 600, align: 'center', a: clamp(s4 * 4 - 2.4) }); caps2(c, '16 days', 330 + 2 * G.c, B - 4 * G.c - 30, { size: 28, w: 600, align: 'center', a: clamp(s16 * 3) });
    brk(150, 150 + 2 * G.c, B + 14, '2', clamp((s4 - .5) * 2), DESK.cobalt, 38); brk(330, 330 + 4 * G.c, B + 14, '4', clamp((s16 - .5) * 2), DESK.cobalt, 38);
    caps2(c, '±2%', 150 + G.c, B + 92, { size: 28, w: 600, align: 'center', col: DESK.cobalt, a: clamp(s4 * 5 - 4) }); caps2(c, '±4%', 330 + 2 * G.c, B + 92, { size: 28, w: 600, align: 'center', col: DESK.cobalt, a: clamp(s16 * 5 - 4) }); c.restore();
  }
  if (gk > 0) {
    const n = 252 * clamp(sq), calm = 1 - clamp(ex * 2);
    _r16Days(c, Math.max(.001, Math.min(252, n)), { a: gk, foot: 0, side: 0, pulse: pu });
    const g1 = gk * back;
    if (kxOn() && g1 > 0) { kxHead(c, 'A YEAR IN DAYS', 152, g1 * clamp(sq * 2 - 1) * (1 - clamp(rule * 2)), null, { size: 76, x: G.x + GW / 2 + 60 }); c.save(); c.globalAlpha *= g1 * clamp(sq * 3 - 2); c.strokeStyle = 'rgba(60,70,90,.4)'; c.lineWidth = 2; for (let q = 12; q < 16; q++) c.strokeRect(G.x + q * G.c + 2.5, G.y + 2.5, G.c - 5, G.c - 5); c.restore(); }
    caps2(c, '252 days', G.x + GW / 2, G.y - 34, { size: 36, w: 600, align: 'center', a: g1 * clamp(sq * 2 - 1) * (1 - clamp(rule * 2)), track: .6 }); caps2(c, '252 trading days', G.x + GW + 36, G.y + 20, { size: 32, w: 600, a: g1 * clamp(rule * 2 - 1), track: .6 });
    c.save(); c.globalAlpha *= g1; brk(G.x, G.x + GW, B + 14, '≈ 16', foot * (kxOn() ? 1 - clamp(ex * 4) : 1), DESK.cobalt, 48); caps2(c, '±16% a year', G.x + GW / 2, B + 100, { size: 30, w: 600, align: 'center', col: DESK.cobalt, a: clamp(left * 2 - 1) * (1 - clamp(rule * 2)), upper: false }); c.restore();
    if (left > 0) { c.save(); c.globalAlpha *= g1 * clamp(left * 3); c.strokeStyle = DESK.cobalt; c.lineWidth = 3.4; c.lineCap = 'round'; c.lineJoin = 'round'; const xx = G.x - 16; c.beginPath(); c.moveTo(xx + 10, B); c.lineTo(xx, B); c.lineTo(xx, B - GW * e(left)); if (left > .97) c.lineTo(xx + 10, G.y); c.stroke(); c.font = SANS(48, 700); c.fillStyle = DESK.cobalt; c.textAlign = 'right'; c.textBaseline = 'middle'; c.globalAlpha *= clamp(left * 2 - 1) * (1 - clamp(rule * 2)); c.fillText('≈ 16', G.x - 30, G.y + GW / 2); c.restore(); }
    // a year's swing: not 252 of a day's, about sixteen
    const r1b = clamp(rt * 2 - 1); if (x252 > 0) { const xa = 1 - clamp(rule * 2); c.save(); c.globalAlpha *= g1 * clamp(x252 * 3) * xa; c.font = SERIF(96, 500); c.fillStyle = '#6A5D47'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('252 ×', 1060, 396); c.restore(); caps2(c, 'A year\'s swing is', 1062, 316, { size: 34, w: 600, a: g1 * clamp(x252 * 3) * xa, track: .4 }); caps2(c, 'a day\'s', 1352, 400, { size: 34, w: 600, a: g1 * clamp(x252 * 3) * xa, track: .4, col: '#6A5D47' }); caps2(c, 'a day\'s', 1424, 524, { size: 34, w: 600, a: g1 * r1b * xa, track: .4, col: DESK.cobalt }); if (xs > 0) marker(c, [[1046, 408], [1330, 384]], { col: DESK.crimson, lw: 9, k: clamp(xs * 2), a: g1 * xa, seed: 4 }); }
    const r1 = clamp(rt), r2 = clamp(rt - 1);
    { const rv = clamp(ch.rev || 0), sq1 = Math.abs(Math.cos(Math.PI * rv)), ty = 560 - 96 * e(clamp(rule)); if (r1 > 0) { c.save(); c.translate(1050, ty - 44); c.scale(1, Math.max(.04, sq1)); hand(c, rv < .5 ? '≈ 16 ×' : '16', rv < .5 ? 0 : 118, 44, { size: 150, col: DESK.cobalt, k: r1, a: g1 }); if (rv >= .5) { marker(c, [[8, 0], [92, -3]], { col: DESK.cobalt, lw: 13, a: g1 }); c.save(); c.globalAlpha *= g1; c.fillStyle = DESK.cobalt; for (const dy of [-34, 34]) { c.beginPath(); c.arc(50, dy, 10, 0, Math.PI * 2); c.fill(); } c.restore(); } c.restore(); } }
    if (r2 > 0) { c.save(); c.globalAlpha *= g1 * r2; c.font = SERIF(66, 500); c.fillStyle = '#2B2824'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('√252 ≈ 16', 1064, 648 - 96 * e(clamp(rule))); c.restore(); }
    // the fact sheet's own number through the rule: up or down
    if (ex > 0 && kxOn()) {
      const k1 = clamp(ex * 3), k2 = clamp(ex * 3 - 1), k3 = clamp(ex * 3 - 1.8);
      sheet(c, 352, 790 + 60 * (1 - e(k1)), 520, 156, { rot: -.02, lift: 14, a: g1 * k1, kx: { stack: 2, clip: [214, -70, .1, .9] } }, (g) => { caps2(g, 'Volatility', -226, -44, { size: 30, w: 600 }); caps2(g, '(annualized)', -226, -4, { size: 25, w: 500, col: DESK.inkSoft }); g.font = SANS(92, 700); g.fillStyle = KX.ink; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText('15.8%', 230, 12); });
      if (k2 > 0) { handArrow(c, 640, 806, 968, 792, g1 * k2, { col: DESK.cobalt, lw: 9, bend: -.16, head: 30 }); c.save(); c.globalAlpha *= g1 * clamp(k2 * 2 - 1); c.font = SANS(62, 700); c.fillStyle = DESK.cobalt; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('÷ 16', 804, 736); c.restore(); }
      if (k3 > 0) { sheet(c, 1240, 790 + 60 * (1 - e(k3)), 500, 156, { rot: .022, lift: 13, a: g1 * k3, kx: { rules: 46 } }, (g) => { caps2(g, 'One day', -214, -56, { size: 28, w: 600 }); g.font = SANS(78, 700); g.fillStyle = DESK.cobalt; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('± 1.0%', -218, 22); const w1 = g.measureText('± 1.0%').width; _r16UpDown(g, -218 + w1 + 34, 22, 74, DESK.cobalt, e(clamp(k3 * 2 - .6))); g.font = SANS(46, 600); g.fillText('a day', -218 + w1 + 68, 30); }); }
    }
    if (ex > 0 && !kxOn()) { c.save(); c.globalAlpha *= g1 * clamp(ex * 3); c.textBaseline = 'middle'; c.textAlign = 'left'; c.font = SANS(88, 700); const p1 = '15.8%  ÷  16  ≈  ', p2 = '±1%', p3 = 'a day', w1 = c.measureText(p1).width, w2 = c.measureText(p2).width, w3 = c.measureText(p3).width, gap = 92, x0 = 800 - (w1 + w2 + gap + w3) / 2, y = 832; c.fillStyle = DESK.ink; c.fillText(p1, x0, y + 10 * (1 - e(ex * 2))); c.fillStyle = DESK.cobalt; c.globalAlpha *= clamp(ex * 3 - 1.4); c.fillText(p2, x0 + w1, y); c.fillText(p3, x0 + w1 + w2 + gap, y); c.restore(); _r16UpDown(c, x0 + w1 + w2 + gap / 2 - 1, y - 2, 84, DESK.cobalt, g1 * e(clamp(ex * 3 - 2))); }
  }
  // ---- the rule ----
  if (rule > 0) {
    c.save(); c.globalAlpha *= rule; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = SERIF(84, kxOn() ? 700 : 600); c.fillStyle = kxOn() ? KX.ink : '#3A3329'; try { c.letterSpacing = kxOn() ? '1px' : '3px'; } catch (er) {} c.fillText('THE RULE OF 16', 800, 84 + 10 * (1 - e(rule))); try { c.letterSpacing = '0px'; } catch (er) {}
    c.globalAlpha *= 1 - clamp(cols * 3) * (1 - clamp(co * 4 - 3)); c.font = kxOn() ? SERIF(50, 400) : 'italic ' + SERIF(52, 500); const ln = ch.ln === undefined ? 3 : ch.ln, parts = [['annual volatility', '#3A3329', clamp(ln)], ['  ÷  ', '#3A3329', clamp(ln - 1)], ['16', DESK.cobalt, clamp(ln - 1)], ['  ≈  a typical daily swing', '#3A3329', clamp(ln - 2)]], tw = parts.reduce((s, q2) => s + c.measureText(q2[0]).width, 0), ga = c.globalAlpha; let px = 800 - tw / 2; c.textAlign = 'left'; for (const [t, col, k] of parts) { c.globalAlpha = ga * k; c.fillStyle = col; c.fillText(t, px, 176 + 8 * (1 - e(k))); px += c.measureText(t).width; } c.globalAlpha = ga;
    c.restore();
  }
  // ---- three investments, each whole sum on its card; three bars on one line ----
  if (cols > 0 && co < 1 && kxOn()) {
    const eo = co < .5 ? 4 * co * co * co : 1 - Math.pow(-2 * co + 2, 3) / 2, BASE = 776, U = 62, TOP = [372, 340, 196];
    c.save(); c.translate(-1750 * eo, 0);
    _R16.forEach(([name, yr, day, pct], i) => {
      const k = clamp(cols - i), dv = clamp(div - i), r = clamp(res - i), cx = 300 + i * 500, top = TOP[i], h = 846 - top, cy = (top + 846) / 2 + 80 * (1 - e(k)); if (k <= 0) return;
      // (warm cardstock against the desk, and the line the bars stand on ruled on each card under its bar rather than one
      // line cut across cards and desk alike: polish note #71–74; the three still stand on one height)
      sheet(c, cx, cy, 400, h, { rot: [-.006, .004, -.004][i], lift: 13, a: k, kx: { stack: 3, col: KX.card } }, (g) => {
        { const by = BASE - (top + 846) / 2; g.save(); g.strokeStyle = KX.ink; g.lineWidth = 4.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(-168, by + 2.4); g.lineTo(168, by + 2.4); g.stroke(); g.restore(); }
        // three levels (comment 77): the name small and pale; the year's volatility the card's one big figure; ÷ 16 in the
        // hand, the rule's own mark; the day's swing (on the bar) the answer, the largest of all
        const T = -h / 2; caps2(g, name, 0, T + 44, { size: 28, w: 600, align: 'center', track: 1.4, col: '#7A7060' });
        g.font = SANS(84, 700); g.fillStyle = KX.ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(yr, 0, T + 116); caps2(g, 'a year', 0, T + 170, { size: 24, w: 500, align: 'center', track: 1, col: '#8C8373' });
        if (dv > 0) { g.save(); g.globalAlpha *= dv; g.font = SANS(54, 600); g.fillStyle = DESK.cobalt; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('÷ 16', 0, T + 238 + 8 * (1 - e(dv))); g.restore(); }
      });
    });
    const hs = _R16.map((r, i) => r[3] * U * e(clamp((res - i - .2) / .7)));
    // the first bar's height carried across, under the other bars (it no longer crosses the middle one: comment 76)
    if (t8 > 0) { c.save(); c.globalAlpha *= t8; c.strokeStyle = 'rgba(40,40,40,.45)'; c.lineWidth = 2.4; c.setLineDash([9, 8]); c.beginPath(); c.moveTo(436, BASE - .5 * U); c.lineTo(436 + 620 * e(t8), BASE - .5 * U); c.stroke(); c.restore(); }
    // the bars: cut blue card lying on the cards, each with the same soft shadow as every sheet (comment 76)
    // (printed in matte ink: the card's own tooth shows through the blue, no sheen: polish note #71–74)
    hs.forEach((hh, i) => { if (hh < 1) return; const cx = 300 + i * 500; kxCut(c, cx, BASE - hh / 2, 260, hh, { lift: 5, sk: .5 }, (g) => { g.fillStyle = '#2551A3'; g.fillRect(-130, -hh / 2, 260, hh); kxStuff(g, 'cl-white', -130, -hh / 2, 260, hh, .95, 1.3, .55); }); });
    const c3 = pdAbove(c);
    _R16.forEach((r, i) => { const k = clamp((res - i - .45) * 2); if (k <= 0) return; const cx = 300 + i * 500, inB = hs[i] > 70; c3.save(); c3.globalAlpha *= k; c3.textAlign = 'center'; c3.textBaseline = 'middle'; c3.font = SANS(inB ? 82 : 70, 700); c3.fillStyle = inB ? '#FFFFFF' : DESK.cobalt; c3.fillText(r[2] + (i === 1 ? '' : ''), cx, inB ? BASE - hs[i] / 2 - (hs[i] > 160 ? 26 : 0) : BASE - hs[i] - 42); if (hs[i] > 160) { c3.font = SANS(34, 600); try { c3.letterSpacing = '2px'; } catch (er) {} c3.fillText('A DAY', cx, BASE - hs[i] / 2 + 48); } c3.restore(); });
    if (t8 > 0) { c3.save(); c3.globalAlpha *= t8; c3.strokeStyle = DESK.cobalt; c3.lineWidth = 5; c3.lineCap = 'round'; c3.lineJoin = 'round'; c3.beginPath(); c3.moveTo(1084, BASE - 4 * U); c3.lineTo(1066, BASE - 4 * U); c3.lineTo(1066, BASE); c3.lineTo(1084, BASE); c3.stroke(); c3.restore(); hand(c3, '8 ×', 1040, BASE - 4 * U - 20, { size: 62, col: DESK.cobalt, align: 'center', a: t8 }); }
    c.restore();
  }
  if (cols > 0 && co < 1 && !kxOn()) {
    const eo = co < .5 ? 4 * co * co * co : 1 - Math.pow(-2 * co + 2, 3) / 2, dn = 0, BASE = 856, U = 50; c.save(); c.translate(-1750 * eo, 0);
    c.save(); c.globalAlpha *= clamp(cols * 2); c.strokeStyle = '#2B2824'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(120, BASE + 1); c.lineTo(120 + 1360 * e(cols), BASE + 1); c.stroke(); c.restore();
    _R16.forEach(([name, yr, day], i) => {
      const k = clamp(cols - i), dv = clamp(div - i), r = clamp(res - i), cx = 300 + i * 500, cy = 358 + dn + 70 * (1 - e(k)); if (k <= 0) return;
      sheet(c, cx, cy, 430, 404, { rot: [-.012, .008, -.006][i], col: '#F8F1E0', lift: 14, a: k }, (g) => {
        caps2(g, name, -176, -158, { size: 32, w: 600, track: .8 }); g.fillStyle = DESK.ink; g.fillRect(-176, -132, 352, 3);
        g.font = SANS(100, 700); g.fillStyle = DESK.ink; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(yr, -180, -70); const wy = g.measureText(yr).width; caps2(g, 'a year', -160 + wy, -50, { size: 25, w: 500, col: DESK.inkSoft });
        if (dv > 0) { g.save(); g.globalAlpha *= dv; g.font = SANS(62, 500); g.fillStyle = DESK.cobalt; g.fillText('÷ 16', -178, 26 + 8 * (1 - e(dv))); g.restore(); }
        if (r > 0) { g.save(); g.globalAlpha *= clamp(r * 2); g.font = SANS(92, 700); g.fillStyle = DESK.cobalt; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('= ' + day, -180, 112 + 8 * (1 - e(r))); g.restore(); caps2(g, 'a normal day', -176, 172, { size: 24, w: 500, col: DESK.cobalt, a: clamp(r * 2 - .8) }); }
      });
    });
    const hs = _R16.map((r, i) => r[3] * U * e(clamp((res - i - .35) / .65)));
    slabBars(c, 50, BASE, 500, hs, { col: '#2F5DB8', gap: 330, depth: 9 });
    const c3 = pdAbove(c);
    _R16.forEach((r, i) => { const k = clamp((res - i - .5) * 2); if (k <= 0) return; c3.save(); c3.globalAlpha *= k; c3.font = SANS(44, 700); c3.fillStyle = DESK.cobalt; c3.textAlign = 'center'; c3.textBaseline = 'middle'; c3.fillText(r[2], 300 + i * 500, BASE - hs[i] - 32); c3.restore(); });
    // the last is eight of the first
    if (t8 > 0) { c3.save(); c3.globalAlpha *= t8; c3.strokeStyle = 'rgba(244,238,223,.85)'; c3.lineWidth = 2.6; c3.beginPath(); for (let j = 1; j < 8; j++) { c3.moveTo(1218, BASE - j * .5 * U); c3.lineTo(1218 + 164 * e(t8), BASE - j * .5 * U); } c3.stroke(); c3.strokeStyle = '#6A5D47'; c3.lineWidth = 2; c3.setLineDash([9, 8]); c3.beginPath(); c3.moveTo(390, BASE - .5 * U); c3.lineTo(390 + 820 * e(t8), BASE - .5 * U); c3.stroke(); c3.setLineDash([]); c3.strokeStyle = DESK.cobalt; c3.lineWidth = 4; c3.lineCap = 'round'; c3.lineJoin = 'round'; c3.beginPath(); c3.moveTo(1200, BASE - 4 * U); c3.lineTo(1188, BASE - 4 * U); c3.lineTo(1188, BASE); c3.lineTo(1200, BASE); c3.stroke(); c3.restore(); hand(c3, '8 ×', 1168, BASE - 2 * U + 24, { size: 84, col: DESK.cobalt, align: 'right', a: t8 }); }
    c.restore();
  }
  // ---- the news, read with the rule ----
  if (nw > 0 && no < 1 && kxOn()) {
    const dn = 960 * e(no), hl = ch.hl === undefined ? 1 : clamp(ch.hl), nz = clamp(ch.noise || 0), inx = 1 - e(nw);
    kxNews(c, 450, 560 + 640 * inx + dn, 660, { rot: -.05, a: nw }, (g, w, h) => {
      const L = -w * .42, WW = w * .8; g.fillStyle = 'rgba(30,27,23,.9)'; g.fillRect(L, -h * .395, WW, 3); g.fillRect(L, -h * .385, WW, 1.2); kxPrint(g, L, -h * .43, WW * .3, 10, 1, 4, 12); kxPrint(g, L + WW * .74, -h * .43, WW * .26, 10, 1, 5, 12);
      if (hl > 0) { const zs = 1 + .4 * Math.pow(1 - clamp(hl * 1.4), 3); g.save(); g.globalAlpha *= clamp(hl * 3); g.translate(0, -h * .235); g.scale(zs, zs); g.font = '900 82px Georgia, "Times New Roman", serif'; g.fillStyle = '#16130F'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('MARKET', L - 2, -44); g.fillText('PLUNGES 1.2%', L - 2, 44, WW); g.restore(); }
      g.fillStyle = 'rgba(30,27,23,.8)'; g.fillRect(L, -h * .07, WW, 2); kxPrint(g, L, -h * .04, WW, h * .42, 3, 11, 13);
    });
    if (pl > 0) { const la = -.05; c.save(); c.translate(450, 560 + dn); c.rotate(la);
      // (the loop rings the figure alone, the one the card weighs; round the whole line its narrow ends cut through the P)
      c.save(); c.font = '900 82px Georgia, "Times New Roman", serif'; const full = c.measureText('PLUNGES 1.2%').width, fig = c.measureText('1.2%').width, sq = Math.min(1, 660 * .8 / full); c.restore();
      markerLoop(c, -279 + (full - fig / 2) * sq + 8, -92, fig / 2 * sq + 14, 68, clamp(pl * 2.4), { col: DESK.cobalt, lw: 8, turns: 1.14, seed: 3 }); c.restore(); handArrow(c, 738, 446 + dn, 916, 468 + dn, clamp(pl * 3 - 1), { col: DESK.cobalt, lw: 7, bend: -.12, head: 24 });
      sheet(c, 1220, 520 + dn + 60 * (1 - e(pl * 2)), 580, 400, { rot: .025, lift: 13, a: clamp(pl * 3 - .6), kx: { rules: 62 } }, (g) => {
        const row = (t, v, y, k, col) => { if (k <= 0) return; hand(g, t, -246, y + 16, { size: 62, col: KX.ink, k: clamp(k * 1.6) }); hand(g, v, 246, y + 18, { size: 84, col, align: 'right', k: clamp(k * 1.6 - .4) }); };   // (in the same hand as "just typical noise": comment 73)
        row('Normal day', '≈1.0%', -76, clamp(pl * 3 - 1.2), DESK.cobalt); row('Today', '1.2%', 12, clamp(pl * 3 - 2), KX.ink);
        if (nz > 0) hand(g, 'just typical noise', -246, 136, { size: 70, col: DESK.cobalt, k: clamp(nz * 2 - 1) });
      }); }
    // today, one tick among the ordinary days
    if (nz > 0) sheet(c, 1180, 790 + dn + 40 * (1 - e(nz * 4)), 700, 150, { rot: -.012, lift: 9, a: clamp(nz * 4), kx: { torn: 'lr' } }, (g) => { const N = 110, x0 = -330, dx = 660 / N, m = Math.floor(N * clamp(nz * 1.5)); g.strokeStyle = '#2B2824'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-336, 0); g.lineTo(336, 0); g.stroke(); for (let i = 0; i < m; i++) { const u1 = Math.max(1e-4, hash(i, 91)), r = i === 76 ? -1.2 : Math.max(-2.4, Math.min(2.4, Math.sqrt(-2 * Math.log(u1)) * Math.cos(6.2832 * hash(i, 92)))), on = i === 76 && nz > .7; g.strokeStyle = on ? DESK.crimson : 'rgba(52,46,38,.72)'; g.lineWidth = on ? 6 : 3.4; g.beginPath(); g.moveTo(x0 + (i + .5) * dx, 0); g.lineTo(x0 + (i + .5) * dx, -r * 22); g.stroke(); } if (nz > .7) caps2(g, 'today', x0 + 76.5 * dx, 48, { size: 24, w: 600, align: 'center', col: DESK.crimson, a: clamp((nz - .7) / .3) }); });
  }
  if (nw > 0 && no < 1 && !kxOn()) {
    const dn = 960 * e(no), ny = 448 + 640 * (1 - e(nw)) + dn;
    sheet(c, 800, ny, 1080, 430, { rot: -.014, col: '#DDD5C2', lift: 12, a: nw, edge: 'rgba(120,108,86,.5)' }, (g) => {
      g.fillStyle = 'rgba(40,36,30,.9)'; g.fillRect(-480, -168, 960, 4); g.fillRect(-480, -158, 960, 1.5);
      g.font = '900 76px Georgia, "Times New Roman", serif'; g.fillStyle = '#1E1B17'; g.textAlign = 'center'; g.textBaseline = 'middle'; { const hl = ch.hl === undefined ? 1 : clamp(ch.hl), zs = 1 + .5 * Math.pow(1 - clamp(hl * 1.4), 3); if (hl > 0) { g.save(); g.globalAlpha *= clamp(hl * 3); g.translate(0, -88); g.scale(zs, zs); g.fillText('MARKET PLUNGES 1.2%', 0, 0); g.restore(); } }
      const nz = clamp(ch.noise || 0);
      g.fillStyle = 'rgba(40,36,30,.9)'; g.fillRect(-480, -20, 960, 1.5); g.save(); g.globalAlpha *= 1 - clamp(nz * 3); g.filter = 'blur(' + (.5 * _zoom(g)).toFixed(1) + 'px)'; stockTable(g, -492, -14, 984, 226, 11, { size: 21, cols: 2, pad: 12 }); g.restore();
      // a hundred and twenty ordinary days of that market: today's is one more tick among them
      if (nz > 0) { const N = 120, x0 = -470, dx = 940 / N, y0 = 92, U = 30, m = Math.floor(N * clamp(nz * 1.5)); g.save(); g.strokeStyle = '#2B2824'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-480, y0); g.lineTo(480, y0); g.stroke(); g.lineWidth = 3.4; for (let i = 0; i < m; i++) { const u1 = Math.max(1e-4, hash(i, 91)), r = i === 84 ? -1.2 : Math.max(-2.6, Math.min(2.6, Math.sqrt(-2 * Math.log(u1)) * Math.cos(6.2832 * hash(i, 92)))); g.strokeStyle = i === 84 && nz > .7 ? DESK.crimson : 'rgba(52,46,38,.72)'; g.lineWidth = i === 84 && nz > .7 ? 6 : 3.4; g.beginPath(); g.moveTo(x0 + (i + .5) * dx, y0); g.lineTo(x0 + (i + .5) * dx, y0 - r * U); g.stroke(); } if (nz > .7) { const k = clamp((nz - .7) / .3), tx = x0 + 84.5 * dx; caps2(g, 'today', tx, y0 + 62, { size: 26, w: 600, align: 'center', col: DESK.crimson, a: k }); } g.restore(); }
    });
    if (pl > 0) {
      const ky = 778 + dn, k = e(pl);
      c.save(); c.font = '900 76px Georgia, "Times New Roman", serif'; const lx = 800 + c.measureText('MARKET PLUNGES 1.2%').width / 2 - c.measureText('1.2%').width / 2 + 8; c.restore();
      markerLoop(c, lx, ny - 88, 108, 58, clamp(pl * 2.2), { col: DESK.cobalt, lw: 8, turns: 1.15, seed: 3 });
      sheet(c, 800, ky + 60 * (1 - k), 1080, 150, { col: '#F8F1E0', lift: 14, a: clamp(pl * 2), r: 75 }, (g) => {
        for (const [tx, lab, v, col, ka] of [[-258, 'Normal day', '~1.0%', DESK.cobalt, clamp(pl * 3 - 1)], [256, 'Today', '1.2%', DESK.ink, clamp(pl * 3 - 2)]]) { g.save(); g.globalAlpha *= ka; caps2(g, lab, tx - 24, 2, { size: 34, w: 500, align: 'right', track: .6 }); g.font = SANS(84, 700); g.fillStyle = col; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(v, tx, 3); g.restore(); }
        g.fillStyle = 'rgba(60,52,40,.4)'; g.fillRect(-1, -44, 2, 88);
      });
    }
  }
  // ---- what the rule stands on ----
  { const ul = clamp(ch.ul || 0), bb = clamp(ch.bellb || 0); if (ul > 0) marker(c, [[452, 134], [1150, 128]], { col: DESK.cobalt, lw: 8, k: ul, seed: 12 }); if (bb > 0) { const pts = []; for (let i = 0; i <= 70; i++) { const z = -3.2 + i * 6.4 / 70; pts.push([1250 + z * 84, 856 - 150 * Math.exp(-z * z / 2)]); } inkLine(c, pts, { col: DESK.cobalt, lw: 7, k: bb }); } }
  if (cn > 0) { const D = coinPath(cn, { h: 260, s0: 260 }), M = coinPath(clamp(ch.toss || 0), { h: 330 }), u = M.fly; coin3(c, 1250, 486, 150, { turn: (ch.flip || 0) + 1.5 * (u + u * u * (3 - 2 * u)) / 2, lift: D.lift + M.lift, tilt: D.tilt + M.tilt, a: clamp(cn * 10) }); }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
