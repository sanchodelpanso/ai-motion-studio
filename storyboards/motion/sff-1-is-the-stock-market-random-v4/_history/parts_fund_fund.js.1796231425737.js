// The fund's fact sheet on the desk (references 1c and 7a): the slip AN ORDINARY DAY beside it, the marker loop round
// the volatility figure, and the notes in the hand. Drawn in frame pixels (the node sits at the frame's centre).
// the fund's own sigma over a rolling sixty days (the Dow's decade stands in): calm stretches, then storms
const _FS = (() => { const v = []; for (let i = 60; i <= N_DAYS; i += 6) { let s = 0; for (let j = i - 60; j < i; j++) s += RET[j] * RET[j]; v.push(Math.sqrt(s / 60)); } return { v, lo: Math.min(...v), hi: Math.max(...v) }; })();
const _FUND_ROWS = [['Volatility (annualized)', '15.8%'], ['Average return', '9.4%'], ['Compound return', '8.2%'], ['Beta to the market', '0.92'], ['Sharpe ratio', '0.54'], ['Worst drop', '−34.2%'], ['Value at risk · 1 day', '−2.3%']];
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  const sl = clamp(ch.slip === undefined ? 1 : ch.slip), lp = clamp(ch.loop || 0), nt = clamp(ch.note || 0), bl = clamp(ch.bell || 0), ar = clamp(ch.arrow || 0), dv = clamp(ch.div || 0), wr = clamp(ch.worst || 0), hs = clamp(ch.hist || 0), cm = clamp(ch.calm || 0);
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  // other funds' sheets, sliding out from under this one: the same row at the top of each
  { const mr = ch.more || 0; [[2, 1250, 640, .085, 'RETIREMENT', ['9.8%', '6.1%', '5.6%', '0.55', '0.47', '−21.0%', '−1.4%']], [1, 1130, 604, .04, 'INDEX FUND', ['17.2%', '10.3%', '8.8%', '1.00', '0.51', '−50.9%', '−2.6%']]].forEach(([i, x2, y2, rt, nm, vals]) => { const k = 1 - Math.pow(1 - clamp(mr - (i - 1)), 3); if (k <= .002) return; sheet(c, 846 + (x2 - 846) * k, 560 + (y2 - 560) * k, 808, 970, { col: i === 1 ? '#EFE5CF' : '#E6DABF', lift: 12, rot: rt * k, a: clamp(k * 4), kx: { col: i === 1 ? '#F1ECDF' : '#E7E0CF' } }, (g) => { const R = 338; g.save(); g.font = SANS(40, 700); g.fillStyle = DESK.ink; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText(nm, R, -345); g.fillStyle = DESK.ink; g.fillRect(-338, -303, 676, 4); vals.forEach((v, r) => { const y = -185 + r * 74; g.globalAlpha = r ? .55 : 1; g.font = SANS(r ? 36 : 46, r ? 500 : 700); g.fillText(v, R, y); g.globalAlpha = .3; g.fillRect(-338, y - 41, 676, 1); }); g.restore(); }); }); }
  // what the number hides: a dark sheet under this one, with the fall on it
  { const hd = clamp(ch.hide || 0), k = hd < .5 ? 4 * hd * hd * hd : 1 - Math.pow(-2 * hd + 2, 3) / 2; if (k > 0) sheet(c, 960 + 330 * k, 566, 620, 820, { col: '#0B0F12', lift: 16, rot: .03 * k, edge: null, kx: { torn: 'rtb', dark: 1 } }, (g) => {
    // (in the second style it is the crash's slate again: its chalk lines at every 5%, no printed grid; the fall in red
    // chalk with its arrow, as on the opening's sheet)
    if (kxOn()) { for (let v = 0; v >= -20; v -= 5) chalkLine(g, [[-60, -300 - v / 22.61 * 590], [300, -300 - v / 22.61 * 590]], { col: '#E9E4DA', lw: 2.6, a: (v ? .42 : .58) * clamp(hd * 3 - .6), dash: v ? [16, 11] : null, dust: .4, seed: 30 - v }); }
    else { g.save(); g.strokeStyle = '#2E373D'; g.lineWidth = 1.5; g.beginPath(); for (let i = -2; i <= 2; i++) { g.moveTo(-40 + i * 80 + 100, -360); g.lineTo(-40 + i * 80 + 100, 360); } for (let i = -3; i <= 3; i++) { g.moveTo(-300, i * 100); g.lineTo(300, i * 100); } g.stroke(); g.restore(); }
    const pts = [[120, -300], [140, -286], [160, -304]]; for (let i = 0; i <= 40; i++) { const u = i / 40; pts.push([178 + 60 * u, -300 - crashAt(u) / 22.61 * 590]); } const lk = clamp(hd * 2 - .9); glowLine(g, pts, { lw: 8, glow: 30, k: lk });
    if (kxOn() && lk > .97) { const q = pts[pts.length - 1], q0 = pts[pts.length - 3]; chalkArrow(g, q[0], q[1] + 6, Math.atan2(q[1] - q0[1], q[0] - q0[0]), 26, { col: mixc(DESK.crimsonLit, '#EDE6DA', .1), lw: 7, a: clamp((lk - .97) * 34), seed: 9 }); } }); }
  // the sheet
  const sx = 846, sw = 808, sy = 560, sh = 970, L = -sw / 2 + 66, R = sw / 2 - 66, T = -sh / 2;
  sheet(c, sx, sy, sw, sh, { col: DESK.sheet, lift: 16, kx: { stack: 2, clip: [322, -474, .1, 1.35] } }, (g) => {
    caps2(g, 'Fact sheet', L, T + 78, { size: 31, w: 400, track: .5 });
    g.save(); g.font = SANS(64, 700); g.fillStyle = DESK.ink; g.textBaseline = 'middle'; try { g.letterSpacing = '.5px'; } catch (e) {} g.fillText('GLOBAL EQUITY FUND', L - 2, T + 138); g.restore();
    g.fillStyle = DESK.ink; g.fillRect(L, T + 182, R - L, 4);
    caps2(g, 'Metric', L, T + 222, { size: 29, w: 400 });
    { const tp = clamp(ch.top || 0); if (tp > 0) { g.save(); g.globalAlpha = .2 * tp; g.fillStyle = DESK.cobalt; g.fillRect(L - 22, T + 264, (R - L + 44) * (1 - Math.pow(1 - tp, 3)), 72); g.restore(); } }
    _FUND_ROWS.forEach((row, i) => {
      const y = T + 300 + i * 74;
      g.fillStyle = 'rgba(60,52,40,.3)'; g.fillRect(L, Math.round(y - 41) + .5 - .5, R - L, 1);
      caps2(g, row[0], L, y, { size: 29, w: 400, track: .3 });
      g.save(); g.font = SANS(36, 500); g.fillStyle = DESK.ink; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText(row[1], R, y); g.restore();
    });
  });
  // the slip of ordinary days, over the sheet's left edge
  if (sl > 0) sheet(c, 276 - 40 * (1 - sl), 512 - 84 * (1 - Math.pow(1 - cm, 3)), 344, 530, { rot: -.074, col: '#F3E9D3', lift: 18, a: sl, r: 8, kx: { pin: [0, -244] } }, (g) => {
    caps2(g, 'An ordinary day', 0, -214, { size: 29, align: 'center', w: 500 });
    g.save(); g.font = SANS(84, 700); g.fillStyle = DESK.cobalt; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('±1%', 0, -142); g.restore();
    caps2(g, '100 days of stock', 0, -72, { size: 27, align: 'center', w: 500 });
    g.strokeStyle = DESK.inkSoft; g.lineWidth = 1; g.globalAlpha = .5; g.beginPath(); g.moveTo(-140, -44.5); g.lineTo(140, -44.5); g.stroke(); g.globalAlpha = 1;
    // nine of the hundred days: day, close, the day's move (the Dow's own ordinary stretch)
    for (let i = 0; i < 9; i++) {
      const d = (i + 1) * 10 + (i === 8 ? 10 : 0), k = 1899 + d, r = RET[k], y = -14 + i * 29.5;
      g.save(); g.font = SANS(21, 400); g.fillStyle = DESK.ink; g.textBaseline = 'middle';
      g.textAlign = 'right'; g.fillText(String(d), -100, y); g.fillText(thou(Math.round(DOW[k + 1])), -28, y); g.fillText(sgn(r, 1), 62, y); g.fillText(sgn(RET[k + 1], 1), 146, y);
      g.restore();
    }
  });
  // the marker loop round 15.8%, and the notes on the desk beside the sheet
  const fy = sy - sh / 2 + 300;
  { const sk = clamp(ch.sketch || 0); if (sk > 0) { const pts = []; for (let i = 0; i <= 60; i++) { const z = -3 + i * .1; pts.push([960 + z * 46, fy - 46 - 62 * Math.exp(-z * z / 2)]); } c.save(); inkLine(c, pts, { col: DESK.cobalt, lw: 6, k: clamp(sk * 1.5) }); c.restore(); } const tl = clamp(ch.tell || 0); if (tl > 0) hand(c, '= ?', 1300, fy + 26, { size: 116, col: DESK.cobalt, k: tl }); }
  markerLoop(c, sx + sw / 2 - 66 - 54, fy - 2, 118, 52, lp, { col: DESK.cobalt, lw: 7.5, turns: 1.2 });
  handArrow(c, 1368, fy + 46, 1272, fy + 2, ar, { col: DESK.cobalt, lw: 5, bend: .3, head: 22 });
  if (dv > 0) { c.save(); c.globalAlpha *= dv; c.font = 'italic ' + SERIF(76, 500); c.fillStyle = DESK.cobalt; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('÷ 16', 1392, fy + 34 + 8 * (1 - dv)); c.restore(); }
  hand(c, '≈ 1.0%', 1300, fy + 118, { size: 92, col: DESK.cobalt, k: clamp(nt * 2) });
  hand(c, 'a day', 1322, fy + 184, { size: 86, col: DESK.cobalt, k: clamp(nt * 2 - 1) });
  hand(c, 'true only if days', 1232, fy + 258, { size: 44, col: '#8E1A2C', k: clamp(bl * 2.4) });
  hand(c, 'follow a bell curve', 1232, fy + 306, { size: 44, col: '#8E1A2C', k: clamp(bl * 2.4 - .9) });
  // the bell itself, sketched under the words
  if (bl > .55) { const k = clamp((bl - .55) / .45), pts = []; for (let i = 0; i <= 40; i++) { const z = -3 + i * .15; pts.push([1384 + z * 44, fy + 432 - 78 * Math.exp(-z * z / 2)]); } inkLine(c, pts, { col: '#8E1A2C', lw: 4, k }); }
  // the second thing to read: the worst drop it has lived through, looped in crimson
  if (wr > 0) { const wy = sy - sh / 2 + 300 + 5 * 74; markerLoop(c, sx + sw / 2 - 66 - 72, wy - 2, 132, 50, wr, { col: DESK.crimson, lw: 7.5, turns: 1.2, seed: 6 }); }
  { const dd = clamp(ch.dd || 0); if (dd > 0) { const pts = [], n = 46; for (let i = 0; i <= n; i++) { const u = i / n, v = u < .22 ? -2 + 5 * u + 3 * hash(i, 44) : u < .58 ? -34 * Math.pow((u - .22) / .36, 1.25) + 4 * (hash(i, 45) - .5) : -34 + 22 * (u - .58) / .42 + 5 * (hash(i, 46) - .5); pts.push([1300 + 270 * u, 612 - v * 2.6]); } inkLine(c, pts, { col: '#8E1A2C', lw: 6, k: dd }); c.save(); c.globalAlpha *= clamp(dd * 2 - 1); c.strokeStyle = 'rgba(60,52,40,.6)'; c.lineWidth = 2; c.setLineDash([8, 7]); c.beginPath(); c.moveTo(1296, 612); c.lineTo(1576, 612); c.stroke(); c.restore(); } }
  if (hs > 0) { const wy = sy - sh / 2 + 300 + 5 * 74; handArrow(c, 1322, wy + 14, 1256, wy + 2, clamp(hs * 2), { col: '#8E1A2C', lw: 5, bend: .2, head: 20 }); hand(c, 'what it', 1336, wy + 30, { size: 62, col: '#8E1A2C', k: clamp(hs * 2 - .4) }); hand(c, 'really did', 1336, wy + 86, { size: 62, col: '#8E1A2C', k: clamp(hs * 2 - 1) }); }
  // the third: calm does not last (its own sigma, month by month, on a slip)
  if (cm > 0) sheet(c, 286, 792 + 240 * Math.pow(1 - cm, 3), 400, 176, { rot: -.03, col: '#F3E9D3', lift: 14, a: cm, r: 6, kx: { torn: 'lr' } }, (g) => {
    const X = (i) => -170 + i / (_FS.v.length - 1) * 340, Y = (v) => 62 - (v - _FS.lo) / (_FS.hi - _FS.lo) * 96;
    let run = null; _FS.v.forEach((v, i) => { const hot = v > 1.08; if (hot && run === null) run = i; if ((!hot || i === _FS.v.length - 1) && run !== null) { if (i - run > 1) { g.fillStyle = 'rgba(180,35,58,' + (.34 * clamp(ch.clus === undefined ? 1 : ch.clus)).toFixed(3) + ')'; g.fillRect(X(run) - 5, -44, X(i) - X(run) + 10, 114 * clamp(ch.clus === undefined ? 1 : ch.clus)); } run = null; } });
    inkLine(g, _FS.v.map((v, i) => [X(i), Y(v)]), { col: '#211E1A', lw: 3.2, k: ch.draw === undefined ? 1 : clamp(ch.draw) });
    caps2(g, 'calm', -176, -64, { size: 26, w: 600, col: DESK.inkSoft }); caps2(g, 'storm', 176, -64, { size: 26, w: 600, col: '#8E1A2C', align: 'right' });
  });
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
