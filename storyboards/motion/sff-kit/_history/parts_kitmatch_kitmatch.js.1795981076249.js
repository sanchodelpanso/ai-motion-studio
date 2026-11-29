// The toolkit against the creator's reference videos: six of their frames rebuilt with the kit's helpers only.
function _mCoinMarket(c, t) {
  // reference: COIN FLIP and REAL MARKET side by side, the coin between them, the market's line lit, the crimson fall
  const bx = [220, 900], by = 170, bw = 470, bh = 430, p = clamp(t / 2.2);
  plotBox(c, bx[0], by, bw, bh, { title: 'Coin', nx: 5, ny: 5 }); plotBox(c, bx[1], by, bw, bh, { title: 'Market', nx: 5, ny: 5 });
  const coin = [], mkt = []; let a = 0, b = 0;
  for (let i = 0; i <= 100; i++) { coin.push(a); mkt.push(b); a += (hash(21, i) - .4) * 2.1; b += (hash(34, i) - .38) * 2.6; }
  linePath(c, seriesPts(coin, bx[0] + 14, by + 60, bw - 28, bh - 90, -6, 34), { col: P.stone, lw: 4, p });
  linePath(c, seriesPts(mkt.slice(0, 91), bx[1] + 14, by + 60, (bw - 28) * .9, bh - 90, -6, 34), { col: P.cobalt, lw: 4, p, glow: clamp(t - 2.2) * .8 });
  const top = mkt[90], fall = [0, .08, .2, .26, .45, .6, .66, .82, .93, 1].map(q => top - q * (top + 30));
  linePath(c, seriesPts(fall, bx[1] + 14 + (bw - 28) * .9, by + 60, (bw - 28) * .1, bh - 90, -6, 34).map(q => [q[0], q[1]]), { col: P.crimson, lw: 6, p: clamp((t - 3) / .5) });
  serif(c, 'COIN', bx[0] + bw - 150, by + bh - 96, { size: 44, w: 800, col: P.inkSoft, a: p });
  caps(c, 'Coin flip', bx[0] + bw / 2, by + bh + 34, { size: 17, align: 'center', track: 2.4 }); caps(c, 'Real market', bx[1] + bw / 2, by + bh + 34, { size: 17, align: 'center', track: 2.4 });
  coin3(c, 795, by + bh / 2 + 30, 62, coinFlip(clamp((t - .6) / 1.5), { turns: 2 }));
  caps(c, 'October 19,', 800, 780, { size: 30, col: P.ink, align: 'right', track: 3, a: clamp((t - 3.2) * 2), w: 500 });
  serif(c, '−22.6%', 824, 778, { size: 40, col: P.crimson, a: clamp((t - 3.5) * 2) });
}
function _mGalton(c, t) {
  // reference: nails on the page, cobalt and teal balls raining through them into a pile under the bell, LOSSES … GAINS
  const g = galton3(c, 800, 130, { rows: 10, pitch: 54, gap: 46, n: 230, per: .012, fall: 1.25, t: t * 1.2, seed: 9, r: 8.6, board: false, bins: 300 });
  bell(c, 800, g.base, 54 * 1.58, 250, { p: clamp((t - 3.2) / 1.2), lw: 2.5, from: -3.6, to: 3.6 });
  axisX(c, 800 - 330, 800 + 330, g.base + 4, Array.from({ length: 23 }, (_, i) => ({ x: 800 - 330 + i * 30 })), { tick: 5 });
  caps(c, 'Losses', 800 - 330, g.base + 34, { size: 14, track: 2.6 }); caps(c, 'Gains', 800 + 330, g.base + 34, { size: 14, track: 2.6, align: 'right' });
}
function _mSquares(c, t) {
  // reference: the distances from the average squared into real squares, AVERAGE AREA = 4 → σ = √4 = 2%
  const y = 470, mu = 800, u = 62, px = v => mu + (v - 1) * u, p = clamp(t / 2);
  c.save(); c.strokeStyle = P.inkSoft; c.lineWidth = 3; c.beginPath(); c.moveTo(px(-2) - 120, y); c.lineTo(px(4) + 120, y); c.stroke(); c.restore();
  areaSquare(c, px(-2), y + 3 * u / 2, 3 * u, { label: '9', p }); areaSquare(c, px(0), y + u / 2, u, { tone: 'teal', label: '1', p: clamp(p * 1.4 - .2) });
  areaSquare(c, mu, y + u / 2, u, { tone: 'teal', label: '1', p: clamp(p * 1.4 - .3) }); areaSquare(c, mu + 4.4 * u, y + 3 * u / 2, 3 * u, { label: '9', p: clamp(p * 1.4 - .4) });
  linePath(c, [[mu, 150], [mu, y + 150]], { col: P.cobalt, lw: 3, dash: [10, 8] }); caps(c, 'Average = +1%', mu + 14, 168, { size: 15, col: P.cobalt, track: 2.4 });
  [-2, 0, 2, 4].forEach(v => { const x = v === 4 ? mu + 7.4 * u : px(v); c.fillStyle = P.inkSoft; c.beginPath(); c.arc(x, y, 8, 0, Math.PI * 2); c.fill(); num(c, sgn(v, 0), x, y + 3 * u / 2 + 34, { size: 20, align: 'center' }); });
  dimLine(c, px(-2), mu, y + 3 * u / 2 + 74, '3', { size: 15 }); dimLine(c, mu + 4.4 * u, mu + 7.4 * u, y + 3 * u / 2 + 74, '3', { size: 15 });
  caps(c, 'Squared distances', mu, y + 3 * u / 2 + 116, { size: 14, align: 'center', track: 2.6, col: P.inkSoft });
  const fa = clamp(t - 2.6);
  num(c, 'AVERAGE AREA = 4', mu - 60, 790, { size: 30, align: 'right', a: fa }); num(c, '→', mu - 14, 790, { size: 30, align: 'center', a: fa });
  formula(c, [{ t: 'σ', role: 'cobalt' }, { op: '=' }, { sqrt: ['4'] }, { op: '=' }, '2%'], mu + 30, 802, { size: 38, align: 'left', a: fa });
}
function _mPushes(c, t) {
  // reference: a day's pushes as card arrows up and down round the 0 % line, then the crash's one heavy arrow through them
  const y0 = 560, p = clamp(t / 1.2), crash = clamp((t - 2.6) / 1);
  axisX(c, 150, 1450, y0, Array.from({ length: 9 }, (_, i) => ({ x: 150 + i * 162.5 })), { tick: 8 }); num(c, '0%', 1480, y0, { size: 18, align: 'left' });
  const list = [];
  for (let i = 0; i < 46; i++) {
    const x = 190 + (i % 12) * 108 + (hash(i, 51) - .5) * 44, y = 200 + Math.floor(i / 12) * 150 + (hash(i, 52) - .5) * 70, up = hash(i, 53) < .5, tone = hash(i, 54) < .68 ? 'cobalt' : 'teal';
    const pushed = crash * 1500 > 1450 - x ? clamp((crash * 1500 - (1450 - x)) / 300) : 0;
    list.push({ id: 'arrow-' + tone + (up ? '-up' : '-down'), x: x - pushed * 60, y, sc: .78, a: clamp(p * 3 - hash(i, 55) * 2) });
  }
  things(c, list);
  if (crash > 0) { const hx = lerp(1700, 760, 1 - Math.pow(1 - crash, 2.4)); burst3(c, 700, 470, 1.5 * clamp((crash - .75) * 4)); crashArrow3(c, hx + 200, 470, 2.3); serif(c, 'CRASH', 610, 452, { size: 22, w: 800, col: P.crimson, align: 'right', a: clamp((crash - .8) * 5) }); serif(c, 'DAY', 610, 480, { size: 22, w: 800, col: P.crimson, align: 'right', a: clamp((crash - .8) * 5) }); }
}
function _mStamp(c, t) {
  // reference: on obsidian, the fund's fact sheet in a hairline frame; the crimson stamp comes down and leaves VOLATILITY 15.8%
  c.save(); c.strokeStyle = P.ivoryDim; c.globalAlpha = .5; c.lineWidth = 1; c.strokeRect(520.5, 60.5, 560, 780); c.restore();
  const ys = factSheet(c, 800, 450, 400, { k: 1, filled: t > 2 ? 1 : 0 }), s = clamp(t / 4.4), hit = s >= .45, up = clamp((s - .55) / .45);
  if (hit) stampMark(c, 850, ys[0] + 46, ['Volatility', '(annualized)', '!15.8%', 'assumes the bell'], { p: clamp((s - .45) / .2), size: 14 });
  if (up < 1) stamp3(c, 850 + 300 * up * up, ys[0] + 80, { sc: 1.25, lift: hit ? 260 * up * up : 210 * (1 - Math.pow(s / .45, 2)), top: true });
}
function _mCard(c, t) {
  // reference: the formula on a heavy card lying turned on the sunlit page, its long soft shadow to the lower right
  formulaCard(c, 'sd', 800, 450, { size: 86, label: 'Standard deviation', rot: -.085, lift: 2.6, p: clamp(t / 1.5) });
}
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  const t = ch.t || 0, page = p.page || 'coin-market';
  c.save(); c.globalAlpha *= a; c.translate(-W / 2, -H / 2);
  (page === 'galton' ? _mGalton : page === 'squares' ? _mSquares : page === 'pushes' ? _mPushes : page === 'stamp' ? _mStamp : page === 'card' ? _mCard : _mCoinMarket)(c, t);
  c.restore();
}
