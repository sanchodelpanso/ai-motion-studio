// Scene 6's clusters (reference 6c): the Dow's own sigma over a rolling sixty days, between 0.5% CALM and 1.7% STORM,
// with a crimson wash over the storms.
const _ST = (() => { const v = []; for (let i = 60; i <= N_DAYS; i += 3) { let s = 0; for (let j = i - 60; j < i; j++) s += RET[j] * RET[j]; v.push(Math.sqrt(s / 60)); } return { v, lo: Math.min(...v), hi: Math.max(...v) }; })();
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  const ln = clamp(ch.line || 0), cm = clamp(ch.calm || 0), sm = clamp(ch.storm || 0), ws = clamp(ch.wash || 0), X = (i) => 150 + i / (_ST.v.length - 1) * 1300, Y = (v) => 700 - (v - _ST.lo) / (_ST.hi - _ST.lo) * 440;
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  if (kxOn()) sheet(c, 800, 462, 1560, 800, { lift: 9, rot: -.004, kx: { torn: 'lr', col: '#F6F0E2' } });
  // its frame: the ten years along the foot
  c.save(); c.strokeStyle = 'rgba(60,52,40,.55)'; c.lineWidth = 2; c.beginPath(); c.moveTo(150, 790); c.lineTo(1450, 790); for (let y = 0; y <= 10; y++) { c.moveTo(150 + y * 130, 790); c.lineTo(150 + y * 130, 802); } c.stroke(); c.restore();
  // (the years and the chart's name larger and in deeper ink: polish note #107–113)
  for (let y = 0; y <= 10; y += 2) caps2(c, String(1977 + y), 150 + y * 130 + (y === 0 ? 0 : -6), 830, { size: 33, w: 600, align: y === 0 ? 'left' : y === 10 ? 'right' : 'center', col: '#3A342B' });
  caps2(c, 'The Dow\'s sigma, sixty days at a time', 1450, 138, { size: 36, w: 700, align: 'right', col: '#2B2824', track: .5 });
  // the storms, washed
  if (ws > 0) { let run = null; const runs = []; _ST.v.forEach((v, i) => { if (v > 1.08) { if (!run) run = [i, i]; run[1] = i; } else if (run) { if (run[1] - run[0] > 3) runs.push(run); run = null; } }); if (run) runs.push(run);
    runs.forEach((r, n) => { const x0 = X(r[0]) - 16, w = X(r[1]) - X(r[0]) + 32; const y0 = Y(_ST.hi) - 6, hh = Y(_ST.lo) - y0; hatch(c, (g) => g.rect(x0 + 6, y0, w - 12, hh), DESK.crimson, { a: .55 * ws, gap: 15, lw: 2.2, box: [x0, y0, w, hh], k: ws, edge: 0 }); }); }
  if (sm > 0) { c.save(); c.globalAlpha *= sm; c.strokeStyle = DESK.crimson; c.lineWidth = 4; c.beginPath(); c.moveTo(150, Y(_ST.hi) - 20); c.lineTo(150 + 1300 * sm, Y(_ST.hi) - 20); c.stroke(); c.restore(); caps2(c, '1.7% storm', 150, Y(_ST.hi) - 68, { size: 56, w: 500, a: sm, col: DESK.crimson, track: .8 }); }
  if (cm > 0) { c.save(); c.globalAlpha *= cm; c.strokeStyle = '#211E1A'; c.lineWidth = 4; c.beginPath(); c.moveTo(150, Y(_ST.lo) + 6); c.lineTo(150 + 1300 * cm, Y(_ST.lo) + 6); c.stroke(); c.restore(); caps2(c, '0.5% calm', 150, Y(_ST.lo) + 58, { size: 56, w: 500, a: cm, track: .8 }); }
  if (kxOn()) { const n = Math.max(1, Math.round((_ST.v.length - 1) * ln)); for (let i = 0; i < n; i++) { const v = (_ST.v[i] + _ST.v[i + 1]) / 2, q = clamp((v - .78) / .34); c.save(); c.strokeStyle = mixc('#2450A6', '#B4293C', q); c.lineWidth = 6.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(X(i), Y(_ST.v[i])); c.lineTo(X(i + 1), Y(_ST.v[i + 1])); c.stroke(); c.restore(); } }
  else inkLine(c, _ST.v.map((v, i) => [X(i), Y(v)]), { col: '#211E1A', lw: 5.5, k: ln });
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
