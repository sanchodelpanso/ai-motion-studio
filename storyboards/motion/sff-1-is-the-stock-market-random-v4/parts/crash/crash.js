// Scene 1's opening (references 1a, 1b): the obsidian sheet with Monday's fall, lit crimson, and the page under it once
// the sheet peels away. One geometry for both: the same line is light on the dark sheet and ink on the paper.
const _CR = { x0: 778, y0: 352, dy: 410, dx: 60, step: 34, gx0: 220, gx1: 1430, gy0: 290, gy1: 765, gs: 95 };
const _CR_BEFORE = [2355.09, 2246.74];     // Thursday's and Friday's close (the text above stays clear of the line)
const _CR_AFTER = [1841.01, 2027.85, 1950.43, 1950.76, 1793.93, 1846.49, 1846.82, 1938.33, 1993.53, 2014.09, 1963.53, 1945.29, 1985.41, 1959.05, 1900.2, 1878.15, 1899.2, 1960.21, 1935.01, 1949.1, 1922.25, 1939.16, 1895.39, 1913.63, 1923.08, 1963.53, 1946.95, 1910.48, 1833.55, 1842.34, 1848.97, 1776.53, 1766.74, 1812.17, 1868.37, 1902.52, 1855.44, 1867.04, 1932.86, 1941.48, 1974.47, 1924.4, 1975.3, 1990.38, 1978.45, 2005.64, 1999.67, 1942.97, 1926.89, 1950.1, 1938.83, 2015.25, 2031.5, 2037.8, 2051.89, 1911.31, 1945.13, 1928.55, 1924.73, 1916.11, 1956.07, 1963.86, 1936.34];
function _crY(pct) { return _CR.y0 - pct / 22.61 * _CR.dy; }
function _crBefore() { return _CR_BEFORE.map((v, i) => [_CR.x0 - _CR.step * (_CR_BEFORE.length - 1 - i), _crY((v / 2246.74 - 1) * 100)]); }
function _crFall() { const out = []; for (let i = 0; i <= 78; i++) { const u = i / 78; out.push([_CR.x0 + _CR.dx * u, _crY(crashAt(u))]); } return out; }
function _crAfter() { const end = _CR.x0 + _CR.dx; return [[end, _crY(-22.61)], ..._CR_AFTER.slice(0, 46).map((v, i) => [end + 12 * (i + 1), _crY((v / 2246.74 - 1) * 100)])]; }
function _crGrid(c, col, a) {
  c.save(); c.globalAlpha *= a; c.strokeStyle = col; c.lineWidth = 1; c.beginPath();
  for (let x = _CR.gx0; x <= _CR.gx1 + 1; x += _CR.gs) { c.moveTo(Math.round(x) + .5, _CR.gy0); c.lineTo(Math.round(x) + .5, _CR.gy1); }
  for (let y = _CR.gy0; y <= _CR.gy1 + 1; y += _CR.gs) { c.moveTo(_CR.gx0, Math.round(y) + .5); c.lineTo(_CR.gx1, Math.round(y) + .5); }
  c.stroke(); c.restore();
}
// the second style (the creator's frame 1): the date in serif on the desk; a torn black sheet with the days before and the
// fall on it; a torn card with the bell; a pinned card with the years running by
const _CRK = { px: 1215, py: 450, pw: 1270, ph: 1240, x0: 640, xf: 1050, x1: 1150, y0: 470, u: 13.4 };
function _crCollage(c, p, ch, x, a) {
  const e = (v) => 1 - Math.pow(1 - clamp(v), 3), pk = clamp(ch.peel || 0), ln = clamp(ch.line || 0), pre = clamp(ch.pre === undefined ? 1 : ch.pre), tg = clamp(ch.tag || 0), dt = clamp(ch.date || 0), fg = clamp(ch.fig || 0), cb = clamp(ch.close || 0), bl = clamp(ch.model || 0), yr = ch.yrs || 0, K = _CRK, Y = (v) => K.y0 - v * K.u, go = pk < .5 ? 4 * pk * pk * pk : 1 - Math.pow(-2 * pk + 2, 3) / 2;
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  // the page under it, as the panel slips away: the same fall in ink, and the days after
  if (pk > 0) {
    c.save(); c.globalAlpha *= clamp(pk * 2); sheet(c, 826, 526, 1380, 690, { lift: 11, rot: .004, kx: { stack: 2 } }); _crGrid(c, '#8C7650', .5); inkLine(c, _crBefore(), { col: '#6E1226', lw: 10 }); inkLine(c, _crFall(), { col: '#6E1226', lw: 11 }); const after = _crAfter(), af = clamp(ch.after === undefined ? 1 : ch.after); inkLine(c, after, { col: '#6E1226', lw: 4.5, k: af, a: .85 });
    caps2(c, 'The Dow · autumn 1987', after[after.length - 1][0], _crY(-22.61) + 62, { size: 30, w: 400, align: 'right', a: clamp(af * 3 - 2) }); c.restore();
  }
  if (pk < 1) {
    // the date across the torn edge: MONDAY, on the desk in ink, 19 OCT 1987 on the black sheet in white (comment 55; the
    // sheet runs up off the top of the frame, so it has no top edge)
    if (dt > 0) { c.save(); c.globalAlpha *= dt; c.font = SERIF(92, 700); c.fillStyle = KX.ink; c.textAlign = 'right'; c.textBaseline = 'middle'; try { c.letterSpacing = '1px'; } catch (e2) {} c.fillText('MONDAY,', 536, 104 + 8 * (1 - dt) - 300 * go); c.restore(); }
    // the torn black sheet, and the fall on it
    sheet(c, K.px + 1500 * go, K.py - 40 * go, K.pw, K.ph, { lift: 16 + 60 * go, rot: .12 * go, kx: { torn: 'lr', dark: 1 } }, (g) => {
      g.translate(-K.px, -K.py);
      // (a slate in chalk, the creator's reference 3: the date, the lines at every 5%, the fall in red chalk with its arrow)
      if (dt > 0) { g.save(); g.globalAlpha = dt; g.font = SERIF(92, 700); g.fillStyle = chalkFill(g, '#F4EFE4', .92); g.textAlign = 'left'; g.textBaseline = 'middle'; try { g.letterSpacing = '1px'; } catch (e2) {} g.fillText('19 OCT 1987', 668, 104 + 8 * (1 - dt)); g.restore(); }
      // (the levels named at their left, as on the reference; the days before Monday run above them; none at −20%, where
      // the day's figure stands)
      for (let v = 0; v >= -15; v -= 5) { chalkLine(g, [[752, Y(v)], [1600, Y(v)]], { col: '#E9E4DA', lw: 2.6, a: v ? .46 : .62, dash: v ? [16, 11] : null, dust: .4, seed: 20 - v }); g.save(); g.globalAlpha = .8; g.font = SANS(32, 500); g.fillStyle = chalkFill(g, '#E9E4DA', .88); g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText(v ? '−' + -v + '%' : '0%', 736, Y(v) + 1); g.restore(); }   // (the names clear of the torn edge)
      const n = 19, last = DOW[DOW.length - 1], bef = []; for (let i = 0; i <= n; i++) { const v = DOW[DOW.length - 1 - n + i]; bef.push([K.x0 - 30 + (K.xf - K.x0 + 30) * i / n, Y((v / last - 1) * 100)]); }
      const fall = []; for (let i = 0; i <= 60; i++) { const u = i / 60; fall.push([K.xf + (K.x1 - K.xf) * u, Y(crashAt(u))]); }
      const red = '#E2434A', ring = (x2, y2, r, al) => { const pts = []; for (let i = 0; i <= 40; i++) pts.push([x2 + r * Math.cos(i / 40 * 6.2832 - 1.2), y2 + r * Math.sin(i / 40 * 6.2832 - 1.2)]); chalkLine(g, pts, { col: '#F4EFE4', lw: 3.2, a: al, dust: .5, seed: Math.round(r) }); };
      chalkLine(g, bef, { col: red, lw: 7, k: pre, seed: 3 }); chalkLine(g, fall, { col: red, lw: 8, k: ln, seed: 5 });
      if (ln > .97) { const q = fall[fall.length - 1], q0 = fall[fall.length - 3]; chalkArrow(g, q[0], q[1] + 6, Math.atan2(q[1] - q0[1], q[0] - q0[0]), 30, { col: red, lw: 8, a: clamp((ln - .97) * 34), seed: 9 }); }
      { g.save(); g.globalAlpha = pre; g.fillStyle = KX.dark; g.beginPath(); g.arc(K.xf, K.y0, 13, 0, Math.PI * 2); g.fill(); g.restore(); ring(K.xf, K.y0, 13, pre); }
      if (fg > 0) { g.save(); g.globalAlpha = fg; g.font = SANS(104, 700); g.fillStyle = chalkFill(g, red, .95); g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText('−22.6%', K.x1 - 76, Y(-20.6) + 8 * (1 - fg)); g.restore(); }
      if (cb > 0) { const q = fall[fall.length - 1]; ring(q[0] + 4, q[1] + 14, 30 + 40 * (1 - cb), cb); g.save(); g.globalAlpha = cb; g.font = SANS(40, 500); g.fillStyle = chalkFill(g, '#F4EFE4', .9); g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('4:00 PM', q[0] + 56, q[1] + 16); g.restore(); }
      // how far the coin and the bell would let a day go, marked on the fall
      // (the figure over its name, so both stay inside the frame; the slate is wiped behind them, so no level line runs
      // through the words)
      const mark = (k, v, name, val, ry) => { if (k <= 0) return; const yy = Y(v), kk = e(k), fx = K.xf + (K.x1 - K.xf) * .12, tx = fx + 104;
        g.save(); g.font = SANS(27, 500); try { g.letterSpacing = '.5px'; } catch (e2) {} const nw = g.measureText(name).width; g.font = SANS(40, 700); const bw = Math.max(nw, g.measureText(val).width);
        g.beginPath(); g.rect(tx - 16, ry - 30, bw + 36, 82); g.clip(); g.globalAlpha = k; g.fillStyle = KX.dark; g.fillRect(tx - 16, ry - 30, bw + 36, 82); kxStuff(g, 'cl-black', K.px - K.pw / 2, K.py - K.ph / 2, K.pw, K.ph, .9, 1.4); g.restore();   // (the sheet's own face laid again over the lines there: the same grain, so only the lines go)
        chalkLine(g, [[fx + 2, yy], [fx + 70, ry], [fx + 92, ry]], { col: '#F4EFE4', lw: 2.6, a: k, dust: .4, wob: .3 });
        g.save(); g.globalAlpha = k; g.translate(16 * (1 - kk), 0); g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = SANS(40, 700); g.fillStyle = chalkFill(g, '#FFFFFF', .95); g.fillText(val, tx, ry + 1);
        g.font = SANS(27, 500); try { g.letterSpacing = '.5px'; } catch (e2) {} g.fillStyle = chalkFill(g, '#E4DED1', .9); g.fillText(name, tx, ry + 36); g.restore(); };
      mark(tg, -3.2, 'A COIN', '−3.2%', 400); mark(clamp(ch.w1k || 0), -4.1, '1,000 YEARS', '−4.1%', 478); mark(clamp(ch.wuni || 0), -6.6, 'WORST IN 13.8 BN YEARS', '−6.6%', 556);   // (the bell's worst day in the universe's life; the coin's mark is no longer shown: comment 65)
    });
    // the bell, on a torn card
    if (bl > 0) sheet(c, 330 - 900 * go, 654 + 70 * (1 - e(bl * 2)), 580, 440, { lift: 13, rot: -.008, a: clamp(bl * 3), kx: { torn: 'lrtb' } }, (g) => {
      g.strokeStyle = '#2B2824'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(-226, -150); g.lineTo(-226, 146); g.lineTo(240, 146); g.stroke();
      const pts = []; for (let i = 0; i <= 60; i++) { const z = -3 + i * .1; pts.push([8 + z * 72, 140 - 236 * Math.exp(-z * z / 2)]); } inkLine(g, pts, { col: '#1F4FA8', lw: 7, k: clamp(bl * 1.5 - .3) });
      g.setLineDash([11, 9]); g.strokeStyle = 'rgba(40,36,30,.6)'; g.lineWidth = 2.4; g.globalAlpha = clamp(bl * 2 - .6); g.beginPath(); g.moveTo(8, 140); g.lineTo(8, -92); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
      hand(g, 'the bell curve', -200, -120, { size: 46, col: '#2B2824', k: clamp(bl * 2 - .9) }); handArrow(g, -96, -102, -62, -34, clamp(bl * 3 - 2), { col: '#2B2824', lw: 3.4, bend: .15, head: 15 });
    });
    // years running by, on a pinned card
    if (yr > 0) { const v = yr <= 1 ? 1000 * (1 - Math.pow(1 - yr, 2)) : Math.pow(10, 3 + Math.min(1, yr - 1) * 7.1399), num = v < 1e6 ? thou(Math.round(v)) : v < 1e9 ? thou(Math.round(v / 1e6)) + ' MILLION' : (v / 1e9).toFixed(1) + ' BILLION', k = clamp(yr * 5);
      sheet(c, 322 - 900 * go, 300 - 60 * (1 - e(k)), 500, 216, { lift: 13, rot: -.045, a: k, kx: { rules: 44, pin: [0, -84] } }, (g) => { g.font = SANS(70, 700); const nw = g.measureText(num + ' YEARS').width; g.font = SANS(Math.min(70, 70 * 420 / nw), 700); g.fillStyle = KX.ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(num + ' YEARS', 0, -18); g.fillStyle = 'rgba(40,36,30,.6)'; g.fillRect(-206, 26, 412, 2.4); g.fillStyle = KX.ink; g.font = SANS(44, 600); g.fillText('DAYS LIKE THIS: 0', 0, 66); }); }
  }
  c.restore();
}
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  if (kxOn()) { _crCollage(c, p, ch, x, a); return; }
  const pk = clamp(ch.peel || 0), ln = clamp(ch.line || 0), pre = clamp(ch.pre === undefined ? 1 : ch.pre), tg = clamp(ch.tag || 0), dt = clamp(ch.date || 0), fg = clamp(ch.fig || 0);
  const before = _crBefore(), fall = _crFall(), after = _crAfter(), pg = clamp(ch.page === undefined ? 1 : ch.page);
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  // the page under the sheet: the same fall in crimson ink on a printed grid, and the days after it
  if (pk > 0 && pg > 0) {
    c.save(); c.globalAlpha *= pg;
    _crGrid(c, '#8C7650', .62);
    inkLine(c, before, { col: '#6E1226', lw: 10 }); inkLine(c, fall, { col: '#6E1226', lw: 11 });
    const af = clamp(ch.after === undefined ? 1 : ch.after); c.save(); c.globalAlpha *= .85; inkLine(c, after, { col: '#6E1226', lw: 4.5, k: af }); c.restore();
    caps2(c, 'The Dow · autumn 1987', after[after.length - 1][0], _crY(-22.61) + 62, { size: 30, w: 400, align: 'right', a: clamp(af * 3 - 2) });
    c.restore();
  }
  // the obsidian sheet, peeling away from the right
  peel(c, pk, {}, (g) => {
    g.fillStyle = DESK.night; g.fillRect(0, 0, W, H);
    const fl = _asset('sff-floor'), ft = (x && x.t) || 0; if (fl && fl.img) { g.save(); g.globalAlpha = .34 * clamp(ch.floor === undefined ? 1 : ch.floor); pic(g, 'sff-floor', W / 2 + Math.sin(ft * .07) * 14, H / 2 + 20, W * (1.08 + .012 * Math.sin(ft * .05)), H * (1.08 + .012 * Math.sin(ft * .05)), { a: 1, depth: 0 }); g.restore(); }
    const v = g.createRadialGradient(W * .5, H * .5, 120, W * .5, H * .5, W * .68); v.addColorStop(0, 'rgba(7,11,14,.25)'); v.addColorStop(1, 'rgba(3,5,7,.9)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
    _crGrid(g, '#59626A', .8);
    // the date and the figure
    g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#C5364B';
    try { g.letterSpacing = '1px'; } catch (e) {}
    g.globalAlpha = dt; g.font = SANS(54, 400); g.fillText('MONDAY, 19 OCT 1987', 812, 112);
    g.globalAlpha = fg; g.font = SANS(112, 600); try { g.letterSpacing = '-2px'; } catch (e) {} g.fillText('−22.6%', 812, 210 + 8 * (1 - fg));
    g.restore();
    // the days before, the ring at Friday's close, the fall
    glowLine(g, before, { lw: 6, glow: 18, k: pre, a: .95 });
    glowLine(g, fall, { lw: 9, glow: 34, k: ln });
    if (ln > 0 && ln < 1) { const q = fall[Math.round((fall.length - 1) * ln)]; g.save(); g.shadowColor = '#F0495C'; g.shadowBlur = 26; g.fillStyle = '#FFE3E5'; g.beginPath(); g.arc(q[0], q[1], 5, 0, Math.PI * 2); g.fill(); g.restore(); }
    g.save(); g.globalAlpha = pre; g.strokeStyle = '#F4EFE4'; g.lineWidth = 2.6; g.fillStyle = DESK.night; g.beginPath(); g.arc(_CR.x0, _CR.y0, 15, 0, Math.PI * 2); g.fill(); g.stroke(); g.restore();
    // the closing bell: the fall's end ringed, its hour named
    { const cb = clamp(ch.close || 0); if (cb > 0) { const q = fall[fall.length - 1], r = 20 + 40 * (1 - cb); g.save(); g.globalAlpha = cb; g.strokeStyle = '#F4EFE4'; g.lineWidth = 3; g.beginPath(); g.arc(q[0], q[1], r, 0, Math.PI * 2); g.stroke(); g.font = SANS(40, 500); g.fillStyle = '#F4EFE4'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('4:00 PM', q[0] + 40, q[1] + 4); g.restore(); } }
    // the math: a bell lying on its side round Friday's close, as wide as the model lets a day go
    { const bl = clamp(ch.model || 0); if (bl > 0) { const pts = []; for (let i = 0; i <= 80; i++) { const z = -4 + i * .1; pts.push([_CR.x0 - 30 - 250 * Math.exp(-z * z / 2), _crY(-z * SIG)]); } glowLine(g, pts, { col: '#5C86E6', core: '#DCE7FF', lw: 5, glow: 18, k: bl }); g.save(); g.globalAlpha = clamp(bl * 2 - 1); g.font = SANS(34, 500); g.fillStyle = '#9DB6EE'; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText('THE BELL CURVE', _CR.x0 - 306, _CR.y0); g.restore(); } }
    // years running by, and the days like this one the math expects in them
    { const y = ch.yrs || 0; if (y > 0) { const v = y <= 1 ? 1000 * (1 - Math.pow(1 - y, 2)) : Math.pow(10, 3 + Math.min(1, y - 1) * 7.1399), num = v < 1e6 ? thou(Math.round(v)) : v < 1e9 ? thou(Math.round(v / 1e6)) + ' MILLION' : (v / 1e9).toFixed(1) + ' BILLION'; g.save(); g.globalAlpha = clamp(y * 4); g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#F4EFE4'; g.font = SANS(62, 600); g.fillText(num, 912, 622); const w = g.measureText(num).width; g.font = SANS(38, 400); g.fillStyle = '#CFC8B8'; g.fillText('YEARS', 912 + w + 18, 628); g.fillText('DAYS LIKE THIS:', 912, 686); const w2 = g.measureText('DAYS LIKE THIS:').width; g.font = SANS(44, 700); g.fillStyle = '#E4566A'; g.fillText('0', 912 + w2 + 18, 686); g.restore(); } }
    // the coin's worst day in ten years, marked where it would have stopped
    if (tg > 0) {
      const ty = _crY(-3.2), bx1 = _CR.x0 - 22, bw = 540, by = 515, te = 1 - Math.pow(1 - tg, 3);
      g.save(); g.globalAlpha = tg; g.strokeStyle = '#F4EFE4'; g.lineWidth = 1.6;
      g.beginPath(); g.moveTo(_CR.x0 - 4, ty); g.lineTo(_CR.x0 + 34, ty); g.stroke();
      g.beginPath(); g.moveTo(bx1, ty); g.lineTo(_CR.x0 - 4, ty); g.moveTo(bx1, ty); g.lineTo(bx1, by); g.stroke();
      g.translate(-18 * (1 - te), 0);
      g.lineWidth = 2; g.strokeRect(bx1 - bw + .5, by + .5, bw, 74); g.fillStyle = '#E9E1CF'; g.fillRect(bx1 - bw, by + 76, bw, 74);
      g.textBaseline = 'middle'; g.textAlign = 'left'; try { g.letterSpacing = '.5px'; } catch (e) {}
      g.font = SANS(41, 500); g.fillStyle = '#F4EFE4'; g.fillText('A COIN · TEN YEARS', bx1 - bw + 26, by + 39);
      g.fillStyle = '#17191B'; g.fillText('WORST DAY  −3.2%', bx1 - bw + 26, by + 115);
      g.restore();
    }
    // what the bell curve allows over longer waits (mean + z·sigma for 252,000 days and for 5 trillion), marked on the fall
    [[clamp(ch.w1k || 0), -4.1, 'ONCE IN 1,000 YEARS', '−4.1%', 452], [clamp(ch.wuni || 0), -6.6, 'ONCE IN THE UNIVERSE\'S LIFE', '−6.6%', 540]].forEach(([k, pct, name, val, ry]) => {
      if (k <= 0) return; const ly = _crY(pct), te = 1 - Math.pow(1 - k, 3);
      g.save(); g.globalAlpha = k; g.strokeStyle = '#F4EFE4'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(_CR.x0 + 2, ly); g.lineTo(_CR.x0 + 80, ly); g.lineTo(884, ry); g.lineTo(900, ry); g.stroke();
      g.translate(18 * (1 - te), 0); g.textBaseline = 'middle'; g.textAlign = 'left'; try { g.letterSpacing = '.5px'; } catch (e) {}
      g.font = SANS(32, 400); g.fillStyle = '#CFC8B8'; g.fillText(name, 912, ry + 1); const nw = g.measureText(name).width; g.font = SANS(38, 600); g.fillStyle = '#F4EFE4'; g.fillText(val, 912 + nw + 20, ry + 1);
      g.restore();
    });
  });
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
