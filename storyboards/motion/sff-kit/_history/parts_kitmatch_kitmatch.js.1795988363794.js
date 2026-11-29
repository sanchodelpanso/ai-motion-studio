// The toolkit against the creator's reference videos: six of their frames rebuilt with the kit's helpers only.
function _mCoinMarket(c, t) {
  // reference: COIN FLIP and REAL MARKET side by side, the coin between them, the market's line lit, the crimson fall.
  // (The reference's own colours here; an episode gives each line its role's colour.)
  const bx = [96, 900], by = 116, bw = 574, bh = 516, p = clamp(t / 2.2);
  plotBox(c, bx[0], by, bw, bh, { title: 'Coin', nx: 5, ny: 5 }); plotBox(c, bx[1], by, bw, bh, { title: 'Market', nx: 5, ny: 5 });
  const coin = [], mkt = []; let a = 0, b = 0;
  for (let i = 0; i <= 22; i++) { coin.push(a); mkt.push(b); a += (hash(21, i) - .34) * 5.2; b += (hash(34, i) - .3) * 6.4; }
  linePath(c, seriesPts(coin, bx[0] + 14, by + 70, bw - 34, bh - 110, -6, 38), { col: '#6E9C92', lw: 8, p, shadow: .8 });
  linePath(c, seriesPts(coin.map((v, i) => v - 4 - hash(5, i) * 2), bx[0] + 14, by + 70, bw - 34, bh - 110, -6, 38).slice(12), { col: '#6E9C92', lw: 8, p: clamp(p * 2 - 1), shadow: .8 });
  const mp = seriesPts(mkt.slice(0, 21), bx[1] + 14, by + 70, (bw - 28) * .9, bh - 110, -6, 38);
  linePath(c, mp, { col: P.cobalt, lw: 9, p, shadow: 1 });
  const top = mp[mp.length - 1], fa = clamp((t - 3) / .5);
  // the fall leaves the chart: one heavy stroke off the bottom of the box
  linePath(c, [top, [top[0] + 16, top[1] + 96], [top[0] + 10, top[1] + 150], [top[0] + 30, 560], [top[0] + 24, 640], [top[0] + 42, 830]], { col: P.crimson, lw: 13, p: fa, shadow: 1 });
  serif(c, 'COIN', bx[0] + bw - 200, by + bh - 96, { size: 62, w: 800, col: P.stoneDark, a: p * .8 });
  caps(c, 'Coin flip', bx[0] + bw / 2, by + bh + 34, { size: 26, align: 'center', track: 2.4, col: P.ink, w: 700 }); caps(c, 'Real market', bx[1] + bw / 2, by + bh + 34, { size: 26, align: 'center', track: 2.4, col: P.ink, w: 700 });
  coin3(c, 786, by + bh / 2, 92, coinFlip(clamp((t - .6) / 1.5), { turns: 2 }));
  caps(c, 'October 19,', 800, 784, { size: 42, col: P.ink, align: 'right', track: 3, a: clamp((t - 3.2) * 2), w: 500 });
  serif(c, '−22.6%', 836, 780, { size: 58, col: P.crimson, a: clamp((t - 3.5) * 2) });
}
function _mGalton(c, t) {
  // reference: nails on the page, cobalt and teal balls raining through them into a pile under the bell, LOSSES … GAINS
  const g = galton3(c, 800, 64, { rows: 9, pitch: 62, gap: 44, n: 170, per: .019, fall: 1.3, t: t * 1.2, seed: 9, r: 10.3, board: false, bins: 352 });
  bell(c, 800, g.base, 93, 286, { p: clamp((t - 3.7) / .9), lw: 3.5, from: -3.9, to: 3.9 });
  axisX(c, 800 - 372, 800 + 372, g.base + 4, Array.from({ length: 25 }, (_, i) => ({ x: 800 - 372 + i * 31 })), { tick: 6 });
  caps(c, 'Losses', 800 - 372, g.base + 42, { size: 20, track: 2.6 }); caps(c, 'Gains', 800 + 372, g.base + 42, { size: 20, track: 2.6, align: 'right' });
}
function _mSquares(c, t) {
  // reference: the distances from the average squared into real squares, AVERAGE AREA = 4 → σ = √4 = 2%. To scale here:
  // the two 9s stand on the line from −2 and from +4 to the average, the two 1s hang under it from 0 and from +2.
  const y = 470, mu = 800, u = 88, px = v => mu + (v - 1) * u, p = clamp(t / 2);
  c.save(); c.strokeStyle = P.inkSoft; c.lineWidth = 4; c.beginPath(); c.moveTo(px(-2) - 150, y); c.lineTo(px(4) + 150, y); c.stroke(); c.restore();
  areaSquare(c, px(-2), y, 3 * u, { label: '9', p }); areaSquare(c, mu, y, 3 * u, { label: '9', p: clamp(p * 1.4 - .4) });
  areaSquare(c, px(0), y, u, { tone: 'teal', label: '1', p: clamp(p * 1.4 - .2), down: true }); areaSquare(c, mu, y, u, { tone: 'teal', label: '1', p: clamp(p * 1.4 - .3), down: true });
  linePath(c, [[mu, 96], [mu, y + u + 20]], { col: P.cobalt, lw: 3.5, dash: [12, 9] }); caps(c, 'Average = +1%', mu + 16, 112, { size: 21, col: P.cobalt, track: 2.4 });
  [-2, 0, 2, 4].forEach(v => { c.fillStyle = P.inkSoft; c.beginPath(); c.arc(px(v), y, 11, 0, Math.PI * 2); c.fill(); num(c, sgn(v, 0), px(v), y + (Math.abs(v - 1) < 2 ? u + 34 : 40), { size: 28, align: 'center' }); });
  dimLine(c, px(-2), mu, y - 3 * u - 26, '3', { size: 23 }); dimLine(c, mu, px(4), y - 3 * u - 26, '3', { size: 23 }); dimLine(c, px(0), mu, y + u + 76, '1', { size: 23 }); dimLine(c, mu, px(2), y + u + 76, '1', { size: 23 });
  caps(c, 'Squared distances', mu, y + u + 122, { size: 21, align: 'center', track: 2.8, col: P.inkSoft });
  const fa = clamp(t - 2.6);
  caps(c, 'Average area', mu - 330, 806, { size: 30, align: 'right', a: fa, col: P.ink, track: 3 });
  formula(c, [{ op: '=' }, '4', { gap: .5 }, '→', { gap: .5 }, { t: 'σ', role: 'cobalt' }, { op: '=' }, { sqrt: ['4'] }, { op: '=' }, '2%'], mu - 322, 822, { size: 54, align: 'left', a: fa });
}
function _mPushes(c, t) {
  // reference: a day's pushes as card arrows up and down round the 0 % line, then the crash's one heavy arrow through them
  const y0 = 546, p = clamp(t / 1.2), crash = clamp((t - 2.4) / 1.1), e = 1 - Math.pow(1 - crash, 2.4), tip = lerp(1900, 190, e);
  axisX(c, 30, 1500, y0, Array.from({ length: 10 }, (_, i) => ({ x: 60 + i * 160 })), { tick: 9 }); num(c, '0%', 1520, y0, { size: 24, align: 'left' });
  const list = [];
  for (let i = 0; i < 44; i++) {
    const x = 96 + (i % 11) * 142 + (hash(i, 51) - .5) * 60, y = 120 + Math.floor(i / 11) * 212 + (hash(i, 52) - .5) * 90, up = hash(i, 53) < .5, tone = hash(i, 54) < .66 ? 'cobalt' : 'teal';
    const hit = clamp((x - tip) / 260), near = Math.abs(y - 430) < 250 ? 1 : .45, turn = hit * near * (hash(i, 56) - .5) * 3.4;
    if (x < 400 && y < 330) continue;      // the label's own room
    list.push({ id: 'arrow-' + tone + (up ? '-up' : '-down'), x: x - hit * near * 70, y: y + hit * near * (y < 430 ? -46 : 46), sc: 1.02, a: clamp(p * 3 - hash(i, 55) * 2), rot: turn || 0 });
  }
  for (const q of list) propShadow(c, q.id, q.x, q.y, q);
  for (const q of list) prop(c, q.id, q.x, q.y, { ...q, shadow: false });
  if (crash > 0) {
    const bk = clamp((crash - .7) * 3.4), la = clamp((crash - .8) * 5);
    burst3(c, 196, 442, 2.5 * bk);
    crashArrow3(c, tip + 495, 442, 3);
    serif(c, 'CRASH', 196, 212, { size: 40, w: 800, col: P.crimson, align: 'center', a: la }); serif(c, 'DAY', 196, 256, { size: 40, w: 800, col: P.crimson, align: 'center', a: la });
  }
}
function _mStamp(c, t) {
  // reference: on obsidian, the fund's fact sheet in a hairline frame; the crimson stamp comes down and leaves the figure
  // and its blind spot. (Each row's mark stays inside its own row here, so five episodes' stamps never cover each other.)
  c.save(); c.strokeStyle = P.ivoryDim; c.globalAlpha = .5; c.lineWidth = 1; c.strokeRect(430.5, 40.5, 740, 820); c.restore();
  const s = clamp((t - .7) / 2.6), at = factSheet(c, 800, 450, 520, { k: 1, filled: s >= .3 ? 1 : 0, markP: clamp((s - .3) / .12) });
  stampStrike(c, at[0].sx, at[0].sy, s, { sc: 1.2 });
}
function _mCard(c, t) {
  // reference: the formula on a heavy card lying turned on the sunlit page, its long soft shadow to the lower right
  formulaCard(c, 'sd', 800, 450, { size: 122, label: 'Standard deviation', rot: -.085, lift: 2.8, p: clamp(t / 1.5) });
}
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  const t = ch.t || 0, page = p.page || 'coin-market';
  c.save(); c.globalAlpha *= a; c.translate(-W / 2, -H / 2);
  (page === 'galton' ? _mGalton : page === 'squares' ? _mSquares : page === 'pushes' ? _mPushes : page === 'stamp' ? _mStamp : page === 'card' ? _mCard : _mCoinMarket)(c, t);
  c.restore();
}
