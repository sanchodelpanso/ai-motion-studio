// The Rule of 16 (the creator's beginner's version, 2026-12-01: no Greek letters). The fact sheet with 15.8% a year, and
// an arrow, ÷ ?, to an empty card ONE DAY; a trading day as a tile that goes up or down at random, 252 of them stacked
// into a square about sixteen on a side (its foot and its left side picked out, √252 ≈ 16); THE RULE OF 16 and
// 15.8% ÷ 16 ≈ ±1% a day, up or down; three cards with their whole sums and, under them, three bars on one line; a
// headline of 1.2% beside a normal day; and the square of days again, flipping at random, beside the coin.
const _R16 = [['Bond fund', '8%', '±0.5%', .5], ['Global stocks', '16%', '±1%', 1], ['Tech · crypto', '64%', '±4%', 4]];
const _R16_ROWS = [['Volatility (annualized)', '15.8%'], ['Average return', '9.4%'], ['Compound return', '8.2%'], ['Beta to the market', '0.92'], ['Sharpe ratio', '0.54']];
const _R16_G = { x: 470, y: 256, c: 26 };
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
    const on = Math.max(row === 0 ? foot : 0, col === 0 ? side : 0), base = up ? '#3F6BC6' : '#1D3F94', cc = mixc(mixc(base, '#B9C3D6', dim * .62 * (1 - on)), '#6C93E4', sw * .55);
    const x = G.x + (col + .5) * G.c, y = G.y + (15 - row + .5) * G.c;
    list.push({ x, y, s: (G.c - 3) * (1 + .1 * sw), col: cc, lift: (1 - Math.pow(f, 2)) * 60 + 10 * sw, turn: u > 0 && u < 1 ? Math.PI * u : 0 });
    if (f >= 1 && (u <= 0 || u >= 1)) marks.push([x, y, up, dim * .5 * (1 - on)]);
  }
  tiles3(c, list, { a }); const c2 = pdAbove(c);
  c2.save(); c2.globalAlpha *= a; c2.fillStyle = '#F4EEDF';
  for (const [x, y, up, fd] of marks) { c2.globalAlpha = a * c.globalAlpha * (1 - fd) * .92; const d = up ? -1 : 1; c2.beginPath(); c2.moveTo(x, y + 5.4 * d); c2.lineTo(x - 5.4, y - 3.6 * d); c2.lineTo(x + 5.4, y - 3.6 * d); c2.closePath(); c2.fill(); }
  c2.restore(); return c2;
}
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  const e = (v) => 1 - Math.pow(1 - clamp(v), 3), sl = ch.a || 0, lp = clamp(ch.loop || 0), q = clamp(ch.q || 0), o1 = clamp(ch.out1 || 0), sq = clamp(ch.sq || 0), side = ch.side || 0, rt = ch.root || 0, rule = clamp(ch.rule || 0), ex = clamp(ch.ex || 0), cols = ch.cols || 0, div = ch.div || 0, res = ch.res || 0, t8 = clamp(ch.eight || 0), co = clamp(ch.colsOut || 0), nw = clamp(ch.news || 0), pl = clamp(ch.pill || 0), no = clamp(ch.newsOut || 0), bk = clamp(ch.back || 0), pu = clamp(ch.pulse || 0), cn = clamp(ch.coin || 0);
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  // ---- one year, one day ----
  if (sl > 0 && o1 < 1) {
    const up = -960 * e(o1), k1 = clamp(sl), k2 = clamp(sl - 1);
    if (k1 > 0) {
      sheet(c, 470, 452 + up + 70 * (1 - e(k1)), 760, 640, { rot: -.012, col: DESK.sheet, lift: 15, a: k1 }, (g) => {
        const L = -316, R = 316; caps2(g, 'Fact sheet', L, -256, { size: 30, w: 400, track: .5 });
        g.save(); g.font = SANS(58, 700); g.fillStyle = DESK.ink; g.textBaseline = 'middle'; try { g.letterSpacing = '.5px'; } catch (er) {} g.fillText('GLOBAL EQUITY FUND', L - 2, -200); g.restore(); g.fillStyle = DESK.ink; g.fillRect(L, -160, R - L, 4);
        _R16_ROWS.forEach((r, i) => { const y = -104 + i * 88; if (i) { g.fillStyle = 'rgba(60,52,40,.3)'; g.fillRect(L, y - 44, R - L, 1); } caps2(g, r[0], L, y, { size: 30, w: i ? 400 : 600, track: .3 }); g.save(); g.font = SANS(i ? 36 : 56, i ? 500 : 700); g.fillStyle = DESK.ink; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText(r[1], R, y); g.restore(); });
      });
      c.save(); c.translate(0, up); markerLoop(c, 700, 344, 112, 56, lp, { col: DESK.cobalt, lw: 7.5, turns: 1.18, seed: 2 }); c.restore();
    }
    if (k2 > 0) sheet(c, 1246, 452 + up + 60 * (1 - e(k2)), 460, 360, { rot: .02, col: '#F7F0DF', lift: 13, a: k2 }, (g) => { caps2(g, 'One day', 0, -118, { size: 38, align: 'center', w: 600, track: 1 }); g.save(); g.strokeStyle = 'rgba(60,52,40,.4)'; g.lineWidth = 3; g.setLineDash([12, 10]); g.strokeRect(-166, -70, 332, 190); g.restore(); hand(g, '?', 0, 76, { size: 170, col: DESK.cobalt, align: 'center', a: clamp(k2 * 2 - 1) }); });
    if (q > 0) { c.save(); c.translate(0, up); handArrow(c, 836, 352, 1010, 424, q, { col: DESK.cobalt, lw: 7, bend: -.22, head: 24 }); { const k = clamp(q * 2 - .5); if (k > 0) { c.save(); c.globalAlpha *= clamp(k * 3); marker(c, [[866, 246], [926, 242]], { col: DESK.cobalt, lw: 9, k }); c.fillStyle = DESK.cobalt; for (const [dx, dy] of [[897, 218], [895, 270]]) { c.beginPath(); c.arc(dx, dy, 7.5, 0, Math.PI * 2); c.fill(); } c.restore(); } } hand(c, '?', 946, 282, { size: 108, col: DESK.cobalt, a: clamp(q * 2.4 - 1.2) }); c.restore(); }
  }
  // ---- 252 days make a square about sixteen on a side ----
  const G = _R16_G, GW = 16 * G.c, gk = Math.max((1 - clamp(cols * 3)) * clamp(sq * 40), bk * clamp(sq * 40)), foot = clamp(side), left = clamp(side - 1);
  if (gk > 0) {
    const n = 252 * clamp((sq - .03) / .97) + Math.min(1, sq * 40) * (sq < .05 ? 1 : 0), calm = 1 - clamp(ex * 2), back = bk > 0 ? 0 : 1;
    const c2 = _r16Days(c, Math.max(sq > .004 ? 1 : 0, Math.min(252, n)), { a: gk, foot: foot * calm * back, side: left * calm * back, pulse: pu });
    const g1 = gk * back;
    hand(c, 'one day', 232, G.y + GW - 4, { size: 62, col: '#16337C', a: g1 * clamp(sq * 40) * (1 - clamp(foot * 3)) }); handArrow(c, 410, G.y + GW - 22, G.x - 8, G.y + GW - 14, g1 * (1 - clamp(foot * 3)), { col: '#16337C', lw: 3.5, bend: .1, head: 14, a: 1 - clamp(foot * 3) });
    caps2(c, '252 trading days', G.x + GW + 32, G.y + 20, { size: 32, w: 600, a: g1 * clamp((sq - .8) / .2), track: .6 });
    // its foot and its left side, sixteen days each
    const line = (k, pts, tx, ty, al) => { if (k <= 0) return; c.save(); c.globalAlpha *= g1 * clamp(k * 3); c.strokeStyle = '#2B2824'; c.lineWidth = 3.4; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); pts(e(k)); c.stroke(); c.font = SANS(52, 700); c.fillStyle = '#2B2824'; c.textAlign = al; c.textBaseline = 'middle'; c.globalAlpha *= clamp(k * 2 - 1); c.fillText('16', tx, ty); c.restore(); };
    line(foot, (k) => { const y = G.y + GW + 20; c.moveTo(G.x, y - 10); c.lineTo(G.x, y); c.lineTo(G.x + GW * k, y); if (k > .98) c.lineTo(G.x + GW, y - 10); }, G.x + GW / 2, G.y + GW + 54, 'center');
    line(left, (k) => { const xx = G.x - 20, y1 = G.y + GW; c.moveTo(xx + 10, y1); c.lineTo(xx, y1); c.lineTo(xx, y1 - GW * k); if (k > .98) c.lineTo(xx + 10, G.y); }, G.x - 44, G.y + GW / 2, 'right');
    const r1 = clamp(rt), r2 = clamp(rt - 1);
    if (r1 > 0) { c.save(); c.globalAlpha *= g1 * r1; c.font = SERIF(104, 500); c.fillStyle = '#2B2824'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('√252', 944, 470 + 10 * (1 - e(r1))); c.restore(); }
    if (r2 > 0) hand(c, '≈ 16', 1206, 508, { size: 156, col: DESK.cobalt, k: r2, a: g1 });
    // the fact sheet's own number through the rule: up or down
    if (ex > 0) { c.save(); c.globalAlpha *= g1 * clamp(ex * 3); c.textBaseline = 'middle'; c.textAlign = 'left'; c.font = SANS(88, 700); const p1 = '15.8%  ÷  16  ≈  ', p2 = '±1%', p3 = 'a day', w1 = c.measureText(p1).width, w2 = c.measureText(p2).width, w3 = c.measureText(p3).width, gap = 92, x0 = 800 - (w1 + w2 + gap + w3) / 2, y = 826; c.fillStyle = DESK.ink; c.fillText(p1, x0, y + 10 * (1 - e(ex * 2))); c.fillStyle = DESK.cobalt; c.globalAlpha *= clamp(ex * 3 - 1.4); c.fillText(p2, x0 + w1, y); c.fillText(p3, x0 + w1 + w2 + gap, y); c.restore(); _r16UpDown(c, x0 + w1 + w2 + gap / 2 - 1, y - 2, 84, DESK.cobalt, g1 * e(clamp(ex * 3 - 2))); }
  }
  // ---- the rule ----
  if (rule > 0) {
    c.save(); c.globalAlpha *= rule; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = SERIF(84, 600); c.fillStyle = '#3A3329'; try { c.letterSpacing = '3px'; } catch (er) {} c.fillText('THE RULE OF 16', 800, 84 + 10 * (1 - e(rule))); try { c.letterSpacing = '0px'; } catch (er) {}
    c.globalAlpha *= 1 - clamp(cols * 3) * (1 - clamp(co * 4 - 3)); c.font = 'italic ' + SERIF(52, 500); const parts = [['annual volatility  ÷  ', '#3A3329'], ['16', DESK.cobalt], ['  ≈  a typical daily swing', '#3A3329']], tw = parts.reduce((s, q2) => s + c.measureText(q2[0]).width, 0); let px = 800 - tw / 2; c.textAlign = 'left'; for (const [t, col] of parts) { c.fillStyle = col; c.fillText(t, px, 176); px += c.measureText(t).width; }
    c.restore();
  }
  // ---- three investments, each whole sum on its card; three bars on one line ----
  if (cols > 0 && co < 1) {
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
    _R16.forEach((r, i) => { if (hs[i] > .5) slabBars(c, 300 + i * 500 - 85, BASE, 170, [hs[i]], { col: '#2F5DB8', gap: 0, depth: 14 }); });
    const c3 = pdAbove(c);
    _R16.forEach((r, i) => { const k = clamp((res - i - .5) * 2); if (k <= 0) return; c3.save(); c3.globalAlpha *= k; c3.font = SANS(44, 700); c3.fillStyle = DESK.cobalt; c3.textAlign = 'center'; c3.textBaseline = 'middle'; c3.fillText(r[2], 300 + i * 500, BASE - hs[i] - 32); c3.restore(); });
    // the last is eight of the first
    if (t8 > 0) { c3.save(); c3.globalAlpha *= t8; c3.strokeStyle = 'rgba(244,238,223,.85)'; c3.lineWidth = 2.6; c3.beginPath(); for (let j = 1; j < 8; j++) { c3.moveTo(1218, BASE - j * .5 * U); c3.lineTo(1218 + 164 * e(t8), BASE - j * .5 * U); } c3.stroke(); c3.strokeStyle = '#6A5D47'; c3.lineWidth = 2; c3.setLineDash([9, 8]); c3.beginPath(); c3.moveTo(390, BASE - .5 * U); c3.lineTo(390 + 820 * e(t8), BASE - .5 * U); c3.stroke(); c3.setLineDash([]); c3.strokeStyle = DESK.cobalt; c3.lineWidth = 4; c3.lineCap = 'round'; c3.lineJoin = 'round'; c3.beginPath(); c3.moveTo(1200, BASE - 4 * U); c3.lineTo(1188, BASE - 4 * U); c3.lineTo(1188, BASE); c3.lineTo(1200, BASE); c3.stroke(); c3.restore(); hand(c3, '8 ×', 1168, BASE - 2 * U + 24, { size: 84, col: DESK.cobalt, align: 'right', a: t8 }); }
    c.restore();
  }
  // ---- the news, read with the rule ----
  if (nw > 0 && no < 1) {
    const dn = 960 * e(no), ny = 448 + 640 * (1 - e(nw)) + dn;
    sheet(c, 800, ny, 1080, 430, { rot: -.014, col: '#DDD5C2', lift: 12, a: nw, edge: 'rgba(120,108,86,.5)' }, (g) => {
      g.fillStyle = 'rgba(40,36,30,.9)'; g.fillRect(-480, -168, 960, 4); g.fillRect(-480, -158, 960, 1.5);
      g.font = '900 76px Georgia, "Times New Roman", serif'; g.fillStyle = '#1E1B17'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('MARKET PLUNGES 1.2%', 0, -88);
      g.fillStyle = 'rgba(40,36,30,.9)'; g.fillRect(-480, -20, 960, 1.5); g.save(); g.filter = 'blur(' + (.5 * _zoom(g)).toFixed(1) + 'px)'; stockTable(g, -520, -22, 1040, 226, 11, { size: 17, cols: 2 }); g.restore();
    });
    if (pl > 0) {
      const ky = 778 + dn, k = e(pl);
      c.save(); c.font = '900 76px Georgia, "Times New Roman", serif'; const lx = 800 + c.measureText('MARKET PLUNGES 1.2%').width / 2 - c.measureText('1.2%').width / 2 + 8; c.restore();
      markerLoop(c, lx, ny - 88, 108, 58, clamp(pl * 2.2), { col: DESK.cobalt, lw: 8, turns: 1.15, seed: 3 });
      sheet(c, 800, ky + 60 * (1 - k), 1080, 150, { col: '#F8F1E0', lift: 14, a: clamp(pl * 2), r: 75 }, (g) => {
        for (const [tx, lab, v, col, ka] of [[-270, 'Normal day', '~1.0%', DESK.cobalt, clamp(pl * 3 - 1)], [270, 'Today', '1.2%', DESK.ink, clamp(pl * 3 - 2)]]) { g.save(); g.globalAlpha *= ka; caps2(g, lab, tx - 24, 2, { size: 34, w: 500, align: 'right', track: .6 }); g.font = SANS(84, 700); g.fillStyle = col; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(v, tx, 3); g.restore(); }
        g.fillStyle = 'rgba(60,52,40,.4)'; g.fillRect(-1, -44, 2, 88);
      });
    }
  }
  // ---- what the rule stands on ----
  if (cn > 0) { const ts = clamp(ch.toss || 0), u = clamp(ts / .86), b = clamp((ts - .86) / .14); coin3(c, 1170, 486, 150, { turn: (ch.flip || 0) + 1.5 * (u + u * u * (3 - 2 * u)) / 2, lift: (1 - e(cn)) * 260 + 4 * 330 * u * (1 - u) + 4 * 26 * b * (1 - b), a: clamp(cn * 2.5) }); }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
