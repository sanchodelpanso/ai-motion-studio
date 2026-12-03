// Beta (SC 08). First a stock's swing as two pieces of paper: its own part (dark) and the part it shares with the market
// (warm stone); the own piece is struck and folds away, the shared one is measured on the wooden rule and named. Then a
// sheet of squared paper: every day a small paper square, the market's move across and the fund's up; a slat of the same
// wood laid through the cloud, tilting to a beta of 1, 1.5, 0.5 and back to 0.92; beside it two strips, the market's move
// and the fund's; pencil sticks from the days that lie off the slat; and the sum beta is made of.
const _BC = { px: 590, py: 470, pw: 980, ph: 800, ox: 580, oy: 476, u: 136, n: 140, cx: 1340, base: 570, su: 140, rl: 940, rh: 26 };
let _BCD = null;
function _bcDays() {   // each day: the market's move, and the fund's own part (which leans neither way: the line through the cloud is beta exactly)
  if (_BCD) return _BCD; const m = [], e = []; for (let i = 0; i < _BC.n; i++) { m.push(Math.max(-2.6, Math.min(2.6, e3N(i, 301) * .98))); e.push(Math.max(-1, Math.min(1, e3N(i, 377) * .43))); }
  const mean = (v) => v.reduce((p, q) => p + q, 0) / v.length, mm = mean(m), me = mean(e); let smm = 0, sme = 0; for (let i = 0; i < m.length; i++) { smm += (m[i] - mm) * (m[i] - mm); sme += (m[i] - mm) * (e[i] - me); }
  const b = sme / smm; _BCD = m.map((v, i) => [v, e[i] - me - b * (v - mm)]); _BCD[0] = [1, 0]; return _BCD;
}
const _bcF = (v) => v.toFixed(2).replace(/0$/, '').replace(/\.0?$/, '');
function _bcParts(c, ch) {
  const v = (n) => clamp(ch[n] || 0), sp = e2IO(v('split')), lo = v('labO'), ls = v('labS'), cn = v('cancel'), kp = e2IO(v('keep')), ms = v('measure'), nm = v('name'), pn = v('pins');
  const y = 470, h = 210, x0 = 250, wo = 600, ws = 500, gap = 15 * sp, eo = e2IO(clamp(cn * 2 - 1)), ow = wo * (1 - eo), sc = 1 + .12 * kp, sx = lerp(x0 + wo + gap + ws / 2, 800, kp);
  if (ms > 0) e2Rule(c, 800 - 310 - 1100 * (1 - e2Out(ms)), y + h * sc / 2 + 22, 620, 62, { a: clamp(ms * 4), key: 'bc-m', paint: (q, w) => { for (let i = 1; i < 31; i++) e2Tick(q, i * w / 31, i % 5 ? 12 : 22, 2.2); } });
  if (ow > 2) e2Paper(c, x0 - gap + ow / 2, y, ow, h, { col: E2.soft, lift: 8, a: 1 - eo * eo, rot: -.004 }, (g) => { e2T(g, 'ITS OWN', 0, 2, { size: 54, w: 700, col: E3.flat, a: lo * (1 - clamp(eo * 3)), track: 2 }); });
  e2Paper(c, sx, y, ws * sc, h * sc, { col: E2.stone[1], lift: 8 + 10 * kp, rot: .003 }, (g) => { e2T(g, 'SHARED WITH THE MARKET', 0, 2, { size: 34 * sc, w: 700, a: ls, track: 1.5 }); });
  if (pn > 0) { kxPin(c, sx - ws * sc / 2 + 34, y - h * sc / 2 + 30, clamp(pn * 6)); kxPin(c, sx + ws * sc / 2 - 34, y - h * sc / 2 + 30, clamp(pn * 6 - 3)); }   // pinned down: it stays
  const d = pdAbove(c, .4), top = 1 - clamp(cn * 3);
  if (top > 0) { brace(d, x0 - gap, x0 + wo + ws + gap, 340, { col: E2.ink, lw: 4, h: 22, k: 1 }); e2T(d, 'ONE STOCK\'S SWING', 800, 284, { size: 30, w: 600, col: E2.soft, track: 2.5, a: top }); }
  if (cn > 0 && eo < 1) e2Strike(d, x0 + 24, y + 4, Math.min(x0 + wo - 30, x0 - gap + ow - 12), y - 6, clamp(cn * 2.4), { a: 1 - eo });
  if (nm > 0) e2T(d, 'Beta', 800, 256, { size: 124, w: 700, font: 'serif', a: nm, rise: 14 });
}
function _bcGraph(c, ch) {
  const K = _BC, v = (n, d = 0) => ch[n] === undefined ? d : ch[n], D = _bcDays();
  const ask = v('ask'), askO = clamp(v('askOut')), days = v('days'), rl = clamp(v('rule')), beta = v('beta', .92), arc = clamp(v('arc')), head = clamp(v('head')), val = clamp(v('val')), pair = v('pair'), d10 = v('day10'), sc = clamp(v('scatter')), wob = clamp(v('wobble')), sum = v('sum'), wave = clamp(v('wave'));
  sheet(c, K.px, K.py, K.pw, K.ph, { lift: 15, rot: .003, kx: { col: KX.paper, torn: 'lrtb' } }, (g) => {
    g.translate(-K.px, -K.py); const hu = K.u / 2; e2Grid(g, K.ox - 6 * hu, K.oy - 5 * hu, 13 * hu, 10 * hu, hu, { col: 'rgba(92,84,66,.13)', lw: 1.2 });
    g.strokeStyle = 'rgba(58,52,43,.78)'; g.lineWidth = 3; g.beginPath(); g.moveTo(K.ox - 6 * hu, K.oy); g.lineTo(K.ox + 7 * hu, K.oy); g.moveTo(K.ox, K.oy - 5 * hu); g.lineTo(K.ox, K.oy + 5 * hu);
    for (const s of [-2, -1, 1, 2]) { g.moveTo(K.ox + s * K.u, K.oy - 7); g.lineTo(K.ox + s * K.u, K.oy + 7); g.moveTo(K.ox - 7, K.oy + s * K.u); g.lineTo(K.ox + 7, K.oy + s * K.u); } g.stroke();
    for (const s of [-2, -1, 1, 2]) { const t = (s > 0 ? '+' : '−') + Math.abs(s) + '%'; e2T(g, t, K.ox + s * K.u, K.oy + 28, { size: 24, w: 500, col: E2.soft }); e2T(g, t, K.ox + (s > 0 ? -16 : 16), K.oy - s * K.u, { size: 24, w: 500, col: E2.soft, align: s > 0 ? 'right' : 'left' }); }
    e2T(g, 'THE MARKET\'S DAY', K.ox + 7 * hu - 4, K.oy - 24, { size: 22, w: 600, col: E2.soft, align: 'right', track: 1.5 }); e2T(g, 'THE FUND\'S DAY', K.ox - 16, K.oy - 5 * hu + 14, { size: 22, w: 600, col: E2.soft, align: 'right', track: 1.5 });
  });
  // every day, a paper square: blue when the fund gained, red when it lost
  const list = [];
  for (let i = 0; i < K.n; i++) { const k = clamp(days - i); if (k <= 0) break; const m = D[i][0], f = beta * m + D[i][1], Y = K.oy - f * K.u, vis = clamp((356 - Math.abs(Y - K.oy)) / 26); if (vis <= 0) continue;
    list.push({ x: K.ox + m * K.u, y: Y, s: 17 * e2Back(k) * vis, h: 6, col: mixc(E3.flat, f >= 0 ? E3.up : E3.down, clamp(Math.abs(f) / .45)), id: i, lift: 30 * (1 - k) * (1 - k) + (wave > 0 ? 12 * Math.sin(Math.PI * clamp(wave * 2 - (m + 2.6) / 5.2)) : 0) }); }
  if (list.length) e2Tiles(c, list, { pool: 'bc' });
  // the slat through the cloud
  const ph = Math.atan(beta);
  if (rl > 0) { const off = -1300 * (1 - e2Out(rl)); c.save(); c.translate(K.ox + off * Math.cos(ph), K.oy - off * Math.sin(ph)); c.rotate(-ph); e2Rule(c, -K.rl / 2, -K.rh / 2, K.rl, K.rh, { a: clamp(rl * 4), T: 8, key: 'bc-line', paint: (q, w) => { for (let i = 1; i < 40; i++) e2Tick(q, i * w / 40, i % 5 ? 6 : 11, 1.8); } }); c.restore(); }
  // the market's move and the fund's, side by side
  if (pair > 0) {
    const pb = clamp(pair), pf = clamp(pair - 1), up = clamp(1 - d10), dnM = clamp(d10 - 1), dnF = clamp(d10 - 2), mx = K.cx - 75, fx = K.cx + 75, sw = 96, wb = wob > 0 && wob < 1 ? .08 * Math.sin(wob * Math.PI * 5) * (1 - wob) : 0, fb = beta + wb, strips = [];
    e2Bar(c, K.cx - 150, K.base, 300, 50, { a: clamp(pb * 3) }, (g) => { e2T(g, 'MARKET', -75, 2, { size: 24, w: 700, track: 1 }); e2T(g, 'FUND', 75, 2, { size: 24, w: 700, track: 1 }); });
    const fl = clamp(v('flip')), sg = Math.cos(Math.PI * fl), dn = sg < 0, as = Math.abs(sg), hm = K.su * e2Out(pb) * up * as, hf = K.su * beta * e2Out(pf) * up * as, gm = K.su * e2Out(dnM), gf = K.su * fb * e2Out(dnF);
    if (hm > 1) strips.push(dn ? { x: mx - sw / 2, w: sw, y0: K.base + 50, y1: K.base + 50 + hm, col: E3.down } : { x: mx - sw / 2, w: sw, y0: K.base - hm, y1: K.base, col: E3.up }); if (hf > 1) strips.push(dn ? { x: fx - sw / 2, w: sw, y0: K.base + 50, y1: K.base + 50 + hf, col: E3.down } : { x: fx - sw / 2, w: sw, y0: K.base - hf, y1: K.base, col: E3.up });
    if (gm > 1) strips.push({ x: mx - sw / 2, w: sw, y0: K.base + 50, y1: K.base + 50 + gm, col: E3.down }); if (gf > 1) strips.push({ x: fx - sw / 2, w: sw, y0: K.base + 50, y1: K.base + 50 + gf, col: E3.down });
    if (strips.length) e2Strips(c, strips, { thick: 10 });
    const q = pdAbove(c, .4), au = clamp(up * 3);
    if (au > 0) { const la = clamp(as * 3 - 1.4); e2T(q, (dn ? '−' : '+') + '1%', mx, dn ? K.base + 50 + hm + 28 : K.base - hm - 30, { size: 38, w: 700, col: dn ? E3.down : E3.up, a: clamp(pb * 2 - 1) * au * la }); e2T(q, (dn ? '−' : '+') + _bcF(beta) + '%', fx, dn ? K.base + 50 + hf + 28 : K.base - hf - 30, { size: 38, w: 700, col: dn ? E3.down : E3.up, a: clamp(pf * 2 - 1) * au * la }); }
    if (dnM > 0) e2T(q, '−' + Math.round(10 * e2Out(dnM)) + '%', mx, K.base + 50 + gm + 32, { size: 38, w: 700, col: E3.down, a: clamp(dnM * 4) });
    if (dnF > 0) e2T(q, '−' + (10 * beta * e2Out(dnF)).toFixed(1) + '%', fx, K.base + 50 + gf + 32, { size: 38, w: 700, col: E3.down, a: clamp(dnF * 4) });
  }
  const d = pdAbove(c, .4);
  // the question: the market moves 1%: how far does the fund?
  if (ask > 0 && askO < 1) { const X = K.ox + K.u, Y = K.oy - .92 * K.u, aa = 1 - askO; e2Dash(d, [[X, K.oy], [X, Y + 14]], { col: E2.cobalt, lw: 4, dash: [12, 9], k: clamp(ask), a: aa }); if (ask > 1) { e2Dash(d, [[X - 14, Y], [K.ox, Y]], { col: E2.cobalt, lw: 4, dash: [12, 9], k: clamp(ask * 2 - 2), a: aa }); hand(d, '?', X + 26, K.oy - .46 * K.u + 28, { size: 76, k: clamp(ask * 2 - 3), a: aa }); } }
  // how steep the slat lies
  if (arc > 0 && rl > 0) { const r = 196, pts = []; for (let i = 0; i <= 14; i++) { const t = Math.max(.02, ph - .1) * i / 14; pts.push([K.ox + r * Math.cos(t), K.oy - r * Math.sin(t)]); } marker(d, pts, { col: E2.cobalt, lw: 6, k: arc, seed: 3 }); }
  if (head > 0) e2T(d, 'Beta', K.cx, 150, { size: 84, w: 700, font: 'serif', a: head, rise: 12 });
  if (val > 0) e2T(d, _bcF(beta), K.cx, 246, { size: 100, w: 700, font: 'serif', col: E2.cobalt, a: val });
  // its own part: the days that lie off the slat
  if (sc > 0) { let j = 0; for (let i = 1; i < K.n; i++) { const m = D[i][0], e = D[i][1]; if (Math.abs(e) < .42 || Math.abs(m) > 2.2) continue; const X = K.ox + m * K.u, Y0 = K.oy - beta * m * K.u, Y1 = K.oy - (beta * m + e) * K.u, sg = Math.sign(e); inkLine(d, [[X, Y0 - sg * 19], [X, Y1 + sg * 11]], { col: E2.ink, lw: 3.4, k: clamp(sc * 1.8 - (j++ % 9) * .09), a: .82 }); } }
  // what beta is made of
  if (sum > 0) {
    const x0 = 150, s = 66, n1 = x0 + handW('×', s) + 18, dv = n1 + handW('15.8', s) + 20, n2 = dv + handW('÷', s) + 18;
    e2T(d, 'CORRELATION', x0 + 2, 170, { size: 22, w: 600, col: E2.soft, align: 'left', track: 2, a: clamp(sum * 3) }); hand(d, '0.90', x0, 248, { size: 76, k: clamp(sum) });
    if (sum > 1) { hand(d, '×', x0, 354, { size: s, k: clamp((sum - 1) * 6) }); e2T(d, 'FUND', n1 + handW('15.8', s) / 2, 288, { size: 22, w: 600, col: E2.soft, track: 2, a: clamp((sum - 1.17) * 8) }); hand(d, '15.8', n1, 354, { size: s, k: clamp((sum - 1.5) * 2) }); }
    if (sum > 1.3) { hand(d, '÷', dv, 354, { size: s, k: clamp((sum - 1.3) * 8) }); e2T(d, 'MARKET', n2 + handW('15.5', s) / 2, 288, { size: 22, w: 600, col: E2.soft, track: 2, a: clamp((sum - 1.42) * 12) }); hand(d, '15.5', n2, 354, { size: s, k: clamp((sum - 2.5) * 2) }); }
    if (sum > 3) hand(d, '= 0.92', x0, 442, { size: 86, k: clamp(sum - 3) });
  }
}
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return; const st = clamp(ch.stage || 0), es = e2IO(st);
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  if (st < 1) { c.save(); c.translate(-1800 * es, 0); _bcParts(c, ch); c.restore(); }
  if (st > 0) { c.save(); c.translate(1800 * (1 - es), 0); _bcGraph(c, ch); c.restore(); }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
