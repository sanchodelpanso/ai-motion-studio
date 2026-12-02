// Counted day by day: 64% a year is about 4% a day; a year of 252 days, half up 4% and half down 4%, walks from $100 down to
// $82; with 20% a year put into every day the same days only come back to $100.
const _DY = { x0: 240, x1: 1330, y0: 676, dx: 4.32, u: 3.6, lo: 40 };
const _DY_P = (() => { for (let sd = 5; sd < 400; sd++) { const a = Array.from({ length: 252 }, (_, i) => i).sort((p, q) => hash(p, sd) - hash(q, sd)), s = new Array(252).fill(0); a.slice(0, 126).forEach(i => { s[i] = 1; }); let v = 100, w = 100, mn = 100, mx = 100; const A = [100], B = [100]; s.forEach(h => { v *= h ? 1.04 : .96; w *= (h ? 1.04 : .96) + .0007997; A.push(v); B.push(w); mn = Math.min(mn, v); mx = Math.max(mx, w); }); if (mx < 150 && mn > 58 && mx > 118) return { A, B }; } return null; })();
const _dyY = (v) => _DY.y0 - (v - _DY.lo) * _DY.u * 1.28;
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return; const K = _DY;
  const eq = clamp(ch.eq || 0), wk = clamp(ch.walk || 0), l82 = clamp(ch.l82 || 0), up = clamp(ch.up || 0), l100 = clamp(ch.l100 || 0), tag = clamp(ch.tag || 0), need = clamp(ch.need || 0);
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  sheet(c, 800, 448, 1340, 730, { lift: 15, kx: { col: '#F8F4E9', stack: 2 } }, (g) => { g.translate(-800, -448); g.strokeStyle = 'rgba(96,88,70,.26)'; g.lineWidth = 1.3; g.beginPath(); for (let m = 0; m <= 12; m++) { g.moveTo(K.x0 + m * 21 * K.dx, 190); g.lineTo(K.x0 + m * 21 * K.dx, K.y0); } for (let v = 60; v <= 140; v += 20) { g.moveTo(K.x0, _dyY(v)); g.lineTo(K.x0 + 252 * K.dx, _dyY(v)); } g.stroke(); g.strokeStyle = 'rgba(30,26,20,.85)'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(K.x0, 176); g.lineTo(K.x0, K.y0); g.lineTo(K.x0 + 252 * K.dx + 10, K.y0); g.stroke(); for (let v = 60; v <= 140; v += 20) e2T(g, '$' + v, K.x0 - 16, _dyY(v), { size: 33, w: v === 100 ? 700 : 500, align: 'right' }); e2T(g, 'one year, 252 days', K.x0 + 126 * K.dx, K.y0 + 40, { size: 34, w: 500 }); e2T(g, 'COUNTED DAY BY DAY', K.x0 + 6, 140, { size: 36, w: 600, align: 'left', col: E2.soft, a: tag }); });
  e2Dash(c, [[K.x0, _dyY(100)], [K.x0 + 252 * K.dx, _dyY(100)]], { lw: 3, dash: [12, 9], a: .8, k: 1 });
  if (wk > 0) inkLine(c, _DY_P.A.map((v, i) => [K.x0 + i * K.dx, _dyY(v)]), { col: up > 0 ? mixc('#25221D', '#A79A82', up) : '#25221D', lw: 4.6, k: wk });
  if (up > 0) inkLine(c, _DY_P.B.map((v, i) => [K.x0 + i * K.dx, _dyY(v)]), { col: E2.cobalt, lw: 5, k: up });
  const d = pdAbove(c, .4), X = K.x0 + 252 * K.dx;
  if (wk > 0 && wk < 1) { const n = wk * 252, i = Math.floor(n); ball3(d, K.x0 + n * K.dx, _dyY(_DY_P.A[i]), 13, 'stone', {}); } if (wk >= 1) ball3(d, X, _dyY(81.73), 13, 'crimson', {}); if (up >= 1) ball3(d, X, _dyY(100), 13, 'cobalt', {});
  if (l82 > 0) e2T(d, '$82', X + 28, _dyY(81.73) + 6, { size: 60, w: 700, col: E2.crimson, align: 'left', a: l82 });
  if (l100 > 0) e2T(d, '$100', X + 28, _dyY(100) - 8, { size: 60, w: 700, col: E2.cobalt, align: 'left', a: l100 });
  if (eq > 0) { const k = e2Out(eq); e2Slip(d, 1090 + 260 * (1 - k), 176, 560, 120, { rot: .012, a: clamp(eq * 4), lift: 12 }, (g) => e2Run(g, [['64% ÷ 16', { w: 500 }], ['  ≈  ', { w: 500 }], ['±4% a day', { w: 700 }]], 0, 3, { size: 52, k: 1 + clamp(eq * 2 - 1) * 2 })); }
  if (need > 0) { const k = e2Out(need); e2Paper(d, 620, 250 - 60 * (1 - k), 420, 84, { col: '#DCE6F3', lift: 10, rot: -.015, a: clamp(need * 3) }, (g) => e2T(g, '+20% a year in it', 0, 2, { size: 46, w: 700, col: E2.cobalt })); }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
