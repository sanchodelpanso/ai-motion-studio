// Scene 6's clusters (reference 6c): the Dow's own sigma over a rolling sixty days, between 0.5% CALM and 1.7% STORM,
// with a crimson wash over the storms.
const _ST = (() => { const v = []; for (let i = 60; i <= N_DAYS; i += 3) { let s = 0; for (let j = i - 60; j < i; j++) s += RET[j] * RET[j]; v.push(Math.sqrt(s / 60)); } return { v, lo: Math.min(...v), hi: Math.max(...v) }; })();
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  const ln = clamp(ch.line || 0), cm = clamp(ch.calm || 0), sm = clamp(ch.storm || 0), ws = clamp(ch.wash || 0), X = (i) => 150 + i / (_ST.v.length - 1) * 1300, Y = (v) => 690 - (v - _ST.lo) / (_ST.hi - _ST.lo) * 470;
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  // the storms, washed
  if (ws > 0) { let run = null; const runs = []; _ST.v.forEach((v, i) => { if (v > 1.08) { if (!run) run = [i, i]; run[1] = i; } else if (run) { if (run[1] - run[0] > 3) runs.push(run); run = null; } }); if (run) runs.push(run);
    runs.forEach((r, n) => { const x0 = X(r[0]) - 16, w = X(r[1]) - X(r[0]) + 32; wash(c, (g) => g.rect(x0, Y(_ST.hi) - 4, w, (Y(.95) - Y(_ST.hi) + 4)), DESK.crimson, { a: .34 * ws, seed: 30 + n, box: [x0, Y(_ST.hi) - 4, w, Y(.95) - Y(_ST.hi) + 4], streak: false }); }); }
  if (sm > 0) { c.save(); c.globalAlpha *= sm; c.strokeStyle = DESK.crimson; c.lineWidth = 4; c.beginPath(); c.moveTo(150, Y(_ST.hi)); c.lineTo(150 + 1300 * sm, Y(_ST.hi)); c.stroke(); c.restore(); caps2(c, '1.7% storm', 150, Y(_ST.hi) - 38, { size: 42, w: 500, a: sm, col: DESK.crimson, track: .8 }); }
  if (cm > 0) { c.save(); c.globalAlpha *= cm; c.strokeStyle = '#211E1A'; c.lineWidth = 4; c.beginPath(); c.moveTo(150, Y(_ST.lo) + 6); c.lineTo(150 + 1300 * cm, Y(_ST.lo) + 6); c.stroke(); c.restore(); caps2(c, '0.5% calm', 150, Y(_ST.lo) + 48, { size: 42, w: 500, a: cm, track: .8 }); }
  inkLine(c, _ST.v.map((v, i) => [X(i), Y(v)]), { col: '#2B2824', lw: 4.5, k: ln });
  c.restore();
}
