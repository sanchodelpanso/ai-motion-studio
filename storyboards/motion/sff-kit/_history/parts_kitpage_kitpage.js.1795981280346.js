// The toolkit's catalogue: one page of the kit at a time, every piece named by the helper that draws it.
function _kLabel(c, text, x, y, k) { caps(c, text, x, y, { size: 10.5, col: role('muted', k || 0), align: 'center', track: 1.6, w: 500 }); }
function _kHead(c, title, sub, k) {
  serif(c, title, 70, 70, { size: 38, w: 800, col: role('ink', k || 0) });
  caps(c, sub, 72, 106, { size: 12, col: role('soft', k || 0), track: 3 });
  rule(c, 70, 126, 1530, 126, { col: role('rule', k || 0) });
}
function _kProps(c, t) {
  _kHead(c, 'The 3D props', 'Modelled in Blender · baked in the sunlit studio · placed on the flat page');
  // row 1: the heroes
  sphere3(c, 190, 372, 70, { turn: t * .35 }); _kLabel(c, 'sphere3 · front, rolling', 190, 420);
  sphere3(c, 420, 300, 62, { view: 'top' }); _kLabel(c, 'sphere3 · top', 420, 420);
  coin3(c, 630, 300, 60); _kLabel(c, 'coin3 · heads', 630, 420);
  coin3(c, 810, 300, 60, { turn: .5 }); _kLabel(c, 'coin3 · tails', 810, 420);
  const f = coinFlip((t * .5) % 1.4); coin3(c, 1000, 300, 60, f); _kLabel(c, 'coin3 + coinFlip(u)', 1000, 420);
  stamp3(c, 1215, 345, { sc: .95, lift: 40 + 40 * Math.sin(t * 2) }); _kLabel(c, 'stamp3 · lifted', 1215, 420);
  stamp3(c, 1430, 300, { sc: .8, top: true }); _kLabel(c, 'stamp3 · top', 1430, 420);
  // row 2: the small things
  ['cobalt', 'teal', 'stone', 'crimson', 'ivory'].forEach((tone, i) => ball3(c, 110 + i * 46, 530, 15, tone)); _kLabel(c, 'ball3 · five tones', 202, 590);
  ['stone', 'cobalt', 'crimson'].forEach((tone, i) => tile3(c, 400 + i * 62, 530, tone, 1.5)); _kLabel(c, 'tile3', 462, 590);
  for (let i = 0; i < 4; i++) peg3(c, 610 + i * 34, 525, 1.4); _kLabel(c, 'peg3', 661, 590);
  ['crimson', 'cobalt', 'ink'].forEach((tone, i) => pin3(c, 800 + i * 44, 548, tone, 1.3)); _kLabel(c, 'pin3', 844, 590);
  knob3(c, 1000, 530, 1.25); _kLabel(c, 'knob3', 1000, 590);
  ['stone', 'cobalt', 'teal', 'crimson', 'ivory'].forEach((tone, i) => figure3(c, 1140 + i * 62, 556, tone, 1.25)); _kLabel(c, 'figure3 · five tones', 1264, 612);
  // row 3: the pushes and the crash
  let i = 0; for (const tone of ['cobalt', 'teal', 'stone', 'crimson']) for (const up of [true, false]) { arrow3(c, 120 + i * 78, 730, tone, up, 1.05); i++; }
  _kLabel(c, 'arrow3 · tone, up or down', 393, 820);
  crashArrow3(c, 1010, 730, 1.05); _kLabel(c, 'crashArrow3', 1010, 820);
  burst3(c, 1340, 730, 1.1); _kLabel(c, 'burst3', 1340, 820);
}
function _kCharts(c, t) {
  _kHead(c, 'Charts', 'Flat 2D vector on the page · cobalt the model · warm stone what happened · crimson the tail');
  const p = clamp(t / 2.4);
  // two small charts and the one figure of the beat
  plotBox(c, 80, 170, 300, 230, { title: 'Coin' }); plotBox(c, 410, 170, 300, 230, { title: 'Market' });
  const coin = [], mkt = []; let a = 0, b = 0;
  for (let i = 0; i <= 60; i++) { coin.push(a); mkt.push(b); a += (hash(3, i) - .44) * 3; b += i < 50 ? (hash(9, i) - .42) * 3.4 : 0; }
  const top = mkt[50], fall = [0, .1, .16, .3, .34, .5, .62, .7, .86, .93, 1].map(q => top - q * (top + 7));
  linePath(c, seriesPts(coin, 96, 196, 268, 180, -8, 24), { col: P.stoneDark, lw: 3, p });
  linePath(c, seriesPts(mkt.slice(0, 51), 426, 196, 268 * 50 / 60, 180, -8, 24), { col: P.stoneDark, lw: 3, p: clamp(p * 1.2) });
  linePath(c, seriesPts(fall, 426 + 268 * 50 / 60, 196, 268 * 10 / 60, 180, -8, 24), { col: P.crimson, lw: 5, p: clamp(p * 6 - 5) });
  bigFigure(c, '−22.6%', 736, 300, { size: 58, label: 'Monday · 19 Oct 1987', a: clamp(p * 6 - 5) });
  _kLabel(c, 'plotBox · seriesPts · linePath · bigFigure', 395, 430);
  // the histogram, the bell, the sigma ruler, the tail
  const cx = 1250, base = 370, unit = 62, hs = [];
  for (let i = 0; i < 26; i++) { const z = (i - 12.5) / 4; hs.push(190 * Math.exp(-z * z / 2) * (.88 + .24 * hash(i, 4)) + (Math.abs(z) > 2.4 ? 5 : 0)); }
  bars(c, cx - 13 * unit / 4, base, unit / 4, hs, { col: P.stone, p: clamp(p * 1.4) });
  tailZone(c, cx - 3.25 * unit, cx - 2.5 * unit, base - 70, base, { a: clamp(p * 3 - 2) });
  bell(c, cx, base, unit, 190, { p: clamp(p * 1.5 - .3), band: [-1, 1], from: -3.6, to: 3.6 });
  sigmaRuler(c, cx, base, unit, { p });
  eventTag(c, '19 Oct 1987', cx - 3.6 * unit + 20, base - 104, { tone: 'crimson', p: clamp(p * 3 - 2), size: 14 });
  _kLabel(c, 'bars · bell (band) · sigmaRuler · tailZone · eventTag', cx, 430);
  // squared distances on a number line
  const y = 720, mu = 470, u = 58, px = v => mu + (v - 1) * u;
  c.save(); c.strokeStyle = P.ink; c.lineWidth = 2.5; c.beginPath(); c.moveTo(px(-2) - 50, y); c.lineTo(px(4) + 50, y); c.stroke(); c.restore();
  areaSquare(c, px(-2), y, 3 * u, { label: '9', p: clamp(p * 2) }); areaSquare(c, mu, y, u, { tone: 'teal', label: '1', p: clamp(p * 2 - .5) });
  linePath(c, [[mu, y - 220], [mu, y + 26]], { col: P.cobalt, lw: 2.5, dash: [9, 7] }); caps(c, 'Average = +1%', mu + 12, y - 208, { size: 13, col: P.cobalt, track: 2 });
  [-2, 0, 2, 4].forEach(v => { c.fillStyle = P.ink; c.beginPath(); c.arc(px(v), y, 7, 0, Math.PI * 2); c.fill(); num(c, sgn(v, 0), px(v), y + 30, { size: 16, align: 'center' }); });
  dimLine(c, px(-2), mu, y + 60, '3'); dimLine(c, mu, px(2), y + 60, '1');
  _kLabel(c, 'areaSquare · dimLine', mu, 820);
  // the series' mark
  sCurve(c, 960, 760, 1500, 520, { p: clamp(p * 1.3) }); callout(c, 1230, 640, 1300, 700, { p }); caps(c, 'the series’ mark', 1308, 704, { size: 12, col: P.inkSoft, track: 2, a: p });
  _kLabel(c, 'sCurve · callout', 1230, 820);
}
function _kCards(c, t) {
  _kHead(c, 'Cards and maths', 'Heavy warm stock on the page · serif maths, each term underlined in its picture’s colour');
  const p = clamp(t / 2);
  formulaCard(c, 'sd', 330, 320, { size: 56, label: 'Standard deviation', rot: -.02, p });
  _kLabel(c, 'formulaCard(c, "sd") · card · formula', 330, 470);
  ledger(c, 100, 510, 400, [['Start', '1.00'], ['Heads · × 1.50', '1.50'], ['Tails · × 0.60', '0.90', 'crimson']], { title: 'One win, one loss', sum: ['After two flips', '−10%', 'crimson'], p });
  _kLabel(c, 'ledger', 300, 800);
  const ys = factSheet(c, 880, 480, 400, { filled: 1 + Math.floor(clamp(t / 6) * 0) });
  stampMark(c, 940, ys[0] + 44, ['Volatility', '!15.8%', 'assumes the bell'], { size: 12, p: clamp(t - 1.2) });
  const s = clamp((t - .4) / 1.6), up = clamp((s - .55) / .45); if (s < 1) stamp3(c, 940 + 240 * up * up, ys[0] + 74, { sc: 1.05, lift: s < .5 ? 190 * (1 - s * 2) : 220 * up });
  _kLabel(c, 'factSheet · stampMark · stamp3', 880, 800);
  const fy = [220, 330, 440, 550, 660, 760]; ['drag', 'sharpe', 'var', 'kelly', 'z'].forEach((n, i) => formula(c, FORMULAS[n], 1340, fy[i], { size: 30 }));
  formula(c, FORMULAS.bayes, 1340, 760, { size: 19 });
  _kLabel(c, 'formula(c, FORMULAS.<name>) · one an episode', 1330, 820);
}
function _kInstruments(c, t) {
  _kHead(c, 'Instruments', 'Flat ink · drawn to scale · the slider’s thumb is the one tactile piece');
  const p = clamp(t / 2), v = .2 + .7 * (.5 - .5 * Math.cos(t * .9));
  gauge(c, 330, 420, 210, lerp(0, v, p), { zone: [.7, 1], label: 'Correlation', p });
  num(c, (lerp(0, v, p) >= 0 ? '+' : '−') + Math.abs(lerp(0, v, p)).toFixed(2), 330, 480, { size: 30, align: 'center', w: 700 });
  _kLabel(c, 'gauge · crash zone hatched', 330, 520);
  [[.01, 'Before any signal'], [.083, 'One alarm'], [.45, 'Two independent alarms']].forEach(([b, l], i) => beliefBar(c, 90, 590 + i * 96, 480, 30, lerp(0, b, clamp(p * 1.5 - i * .2)), { label: l, was: i ? [.01, .083][i - 1] : null }));
  _kLabel(c, 'beliefBar · to scale, one colour', 330, 872);
  // the growth curve of a 60 % coin with the slider under its axis, one to one
  const gx = 720, gw = 380, gy = 380, f = lerp(.05, .5, .5 - .5 * Math.cos(t * .8)), G = b => .6 * Math.log(1 + b) + .4 * Math.log(1 - b), pts = [];
  for (let i = 0; i <= 50; i++) { const b = .5 * i / 50; pts.push([gx + gw * i / 50, gy - G(b) * 5200]); }
  axisX(c, gx, gx + gw, gy, [], {}); axisY(c, gx, gy - 130, gy + 190, [{ y: gy - 104, label: '+2%' }, { y: gy, label: '0' }, { y: gy + 177, label: '−3.4%' }], {});
  linePath(c, pts, { col: P.cobalt, lw: 3.5, p });
  const cxp = gx + gw * f / .5, cyp = gy - G(f) * 5200; linePath(c, [[cxp, gy - 130], [cxp, gy + 196]], { col: P.inkSoft, lw: 1.2, dash: [5, 5] });
  c.fillStyle = G(f) < 0 ? P.crimson : P.cobalt; c.beginPath(); c.arc(cxp, cyp, 7, 0, Math.PI * 2); c.fill();
  slider(c, gx, gy + 236, gw, f, { max: .5, ticks: [{ v: 0, label: '0%' }, { v: .1, label: '10%' }, { v: .2, label: '20%' }, { v: .39, label: '39%' }, { v: .5, label: '50%' }], fmt: q => 'bet ' + Math.round(q * 100) + '%' });
  _kLabel(c, 'slider under a curve’s axis · knob3', gx + gw / 2, 690);
  // 1,000 months in time order: 10 crashes, 9 caught, 99 false alarms
  const crash = new Set([37, 141, 219, 305, 388, 472, 590, 688, 803, 941]), n = Math.floor(1000 * clamp(t / 3));
  dotGrid(c, 1150, 230, 40, 25, 10.2, { r: 3.3, n, tone: i => crash.has(i) ? 'crimson' : 'stone', ring: i => (crash.has(i) && i !== 590) || (!crash.has(i) && hash(77, i) < .1) });
  _kLabel(c, 'dotGrid · 1,000 months in time order, alarms as rings', 1350, 520);
  // the same months gathered: 9 true alarms over 9 + 99
  formula(c, [{ frac: [[{ t: '9', role: 'crimson', roman: true }], [{ t: '9', roman: true }, { op: '+' }, { t: '99', role: 'stone', roman: true }]] }, { op: '=' }, '8.3%'], 1350, 650, { size: 34, a: clamp(t - 3) });
  _kLabel(c, 'formula · read off the grid', 1350, 740);
}
function _kThings(c, t) {
  _kHead(c, 'Things that behave', 'A day is a ball · the model is a board of nails · a market is a crowd');
  galton3(c, 330, 250, { rows: 9, pitch: 46, gap: 42, n: 150, per: .05, fall: 1.5, t: t * 1.9, seed: 4, r: 7.5 });
  _kLabel(c, 'galton3 · galtonBall · pile3', 330, 868);
  // a pile of days under the bell
  const cx = 1010, base = 520, bw = 30, counts = [];
  for (let i = 0; i < 15; i++) { const z = (i - 7) / 2.2; counts.push(Math.round(11 * Math.exp(-z * z / 2) * clamp(t / 3))); }
  if (t > 1) counts[0] = Math.max(counts[0], 1);
  pile3(c, cx - 7.5 * bw, base, bw, counts, { r: 13, tone: (b, j) => (b === 0 ? 'crimson' : hash(b, j) < .3 ? 'teal' : hash(b, j) < .45 ? 'ivory' : 'cobalt') });
  bell(c, cx, base, bw * 2.2, 11 * 23.2 + 20, { p: clamp(t / 3), from: -3.4, to: 3.4 }); sigmaRuler(c, cx, base + 2, bw * 2.2, { p: clamp(t / 3) });
  _kLabel(c, 'pile3 under bell + sigmaRuler', cx, 590);
  // a crowd of managers thinning to its stars
  const pts = [], years = Math.floor(clamp(t / 4) * 4.99), keep = i => hash(5, i) < Math.pow(.5, years);
  for (let r = 0; r < 4; r++) for (let i = 0; i < 16; i++) pts.push([760 + i * 34 + (r % 2) * 17, 690 + r * 36, r * 16 + i]);
  for (const q of pts) if (!keep(q[2])) prop(c, 'figure-ivory', q[0], q[1], { sc: .8, a: .42, shadow: false });
  crowd3(c, pts.filter(q => keep(q[2])).map(q => [q[0], q[1], .8]), { tone: () => (years >= 3 ? 'cobalt' : 'stone') });
  _kLabel(c, 'crowd3 · halving each year', 1020, 868);
  // the pushes of one day
  for (let i = 0; i < 14; i++) arrow3(c, 1330 + (i % 5) * 54, 250 + Math.floor(i / 5) * 110, hash(8, i) < .6 ? 'cobalt' : 'teal', hash(6, i) < .5, .62);
  _kLabel(c, 'arrow3 · the day’s pushes', 1440, 590);
}
function _kDark(c, t) {
  _kHead(c, 'When the model breaks', 'Matte obsidian · brighter cobalt · crisp crimson · the same chart stays where it is', 1);
  const cx = 560, base = 560, unit = 78, hs = [], p = clamp(t / 2);
  for (let i = 0; i < 32; i++) { const z = (i - 15.5) / 4; hs.push(300 * Math.exp(-z * z / 2) * (.9 + .2 * hash(i, 4))); }
  bars(c, cx - 4 * unit, base, unit / 4, hs, { col: P.stoneNight });
  bell(c, cx, base, unit, 300, { k: 1, from: -4.6, to: 4.6 }); sigmaRuler(c, cx, base, unit, { k: 1, from: -4, to: 4 });
  for (let i = 0; i < 8; i++) { const sgn = i % 2 ? 1 : -1; ball3(c, cx + sgn * (3.2 + hash(2, i) * 1.3) * unit, base - 11 - (i > 5 ? 20 : 0), 11, 'crimson', { a: clamp(p * 8 - i) }); }
  eventTag(c, 'Beyond 4 sigma · 8 days', cx - 3.2 * unit, base - 120, { tone: 'crimson', k: 1, size: 14, p });
  _kLabel(c, 'role(name, 1) · stage dark · ball3 crimson', cx, 660, 1);
  const ys = factSheet(c, 1240, 500, 380, { k: 1, filled: 1 });
  stampMark(c, 1290, ys[0] + 42, ['Volatility', '!15.8%', 'assumes the bell'], { size: 11.5 });
  _kLabel(c, 'factSheet on obsidian', 1240, 830, 1);
}
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  const t = ch.t || 0, page = p.page || 'props';
  c.save(); c.globalAlpha *= a; c.translate(-W / 2, -H / 2);
  (page === 'charts' ? _kCharts : page === 'cards' ? _kCards : page === 'instruments' ? _kInstruments : page === 'things' ? _kThings : page === 'dark' ? _kDark : _kProps)(c, t);
  c.restore();
}
