// The Dow's edges against the bell: tail days as dots on the axis, sigma ticks ±3σ/±4σ/±5σ, the bell's ~7 against the market's 20, 8 and 3, the Friday before the crash, the taller middle, fat tails.
const _tX = v => 800 + v * 105, _tB = 770, _tBH = 500 / 650;
const _tBell = v => _tB - N_DAYS * BIN_W * npdf((v - MU) / SIG) / SIG * _tBH;
const _TD = (() => {
  const ids = []; for (let i = 0; i < RET.length; i++) if (RET[i] <= -2.5 || RET[i] >= 2.5) ids.push(i);
  ids.sort((a, b) => RET[a] - RET[b] || a - b);
  const placed = [], at = {};
  for (const i of ids) { const x = _tX(RET[i]); let lv = 0; while (placed.some(q => q.lv === lv && Math.abs(q.x - x) < 15)) lv++; placed.push({ x, lv }); at[i] = { x, y: _tB - 9 - lv * 15 }; }
  const z = i => Math.abs(RET[i] - MU) / SIG, t3 = ids.filter(i => z(i) > 3).sort((a, b) => z(a) - z(b));
  return { ids, at, z, t3 };
})();
const _TD3 = (() => { const placed = [], at = {}; for (const i of _TD.t3.slice().sort((a, b) => RET[a] - RET[b] || a - b)) { const x = _tX(RET[i]); let lv = 0; while (placed.some(q => q.lv === lv && Math.abs(q.x - x) < 15)) lv++; placed.push({ x, lv }); at[i] = { x, y: _tB - 9 - lv * 15 }; } return at; })();
const _FRI = 2527, _Y82 = (() => { let m = 0; for (let i = 0; i < RET.length; i++) if (RET[i] > RET[m]) m = i; return m; })(), _Y86 = (() => { let m = 0; for (let i = 0; i < RET.length - 1; i++) if (RET[i] < RET[m]) m = i; return m; })();
const _GHOST = [-3.55, -3.22, -3.05, 3.04, 3.17, 3.36, 3.75];
const _RO = [null, ['Beyond 3σ', '~7 days', '20 days'], ['Beyond 4σ', '1 in 63 years', '8 days'], ['Beyond 5σ', '1 in 7,000 years', '3 days'], ['Within ±1σ', '1,726 days', '1,846 days']];
function draw(c, p, ch, x) {
  const out = 1 - eio(clamp(ch.out || 0)); if (out <= 0) return;
  c.save(); c.globalAlpha *= out;
  const cob = P.cobalt, cr = P.crimson, ink = P.ink, mut = P.muted;
  // sigma ticks under the axis and dashed hairlines over it
  [3, 4, 5].forEach(n => {
    const a0 = eout(clamp(ch['t' + n] || 0)); if (a0 <= 0) return; const a = a0 * (1 - .7 * eout(clamp(ch['t' + (n + 1)] || 0)));
    for (const s of [-1, 1]) {
      const xx = _tX(MU + s * n * SIG);
      rule(c, xx, _tB + 30, xx, _tB + 40, { col: cob, lw: 2, p: a });
      num(c, (s > 0 ? '+' : '−') + n + 'σ', xx, _tB + 56, { size: 18, col: cob, align: 'center', w: 500, a });
      c.save(); c.globalAlpha *= .5 * a * (1 - .85 * clamp(ch.fri || 0)); c.setLineDash([5, 5]); rule(c, xx, _tB, xx, _tB - 190 * a, { col: cob, lw: 1.4 }); c.restore();
    }
  });
  // fat tails: both edges beyond ±3σ as soft crimson zones, under the dots and the bell's outlines
  const ft = eout(clamp(ch.fat || 0)), fh = p.fatH || 120;
  if (ft > 0) for (const [a0, a1] of [[_tX(-5.5), _tX(MU - 3 * SIG)], [_tX(MU + 3 * SIG), _tX(5.5)]]) {
    c.save(); c.beginPath(); c.rect(a0, _tB - fh, a1 - a0, fh); hatchFill(c, cr, { gap: 9, lw: 2, a: (p.fatH ? .2 : .35) * ft }); c.restore();
    c.save(); c.globalAlpha *= ft; c.strokeStyle = cr; c.lineWidth = 1.4; c.strokeRect(a0 + .5, _tB - fh + .5, a1 - a0 - 1, fh - 1); c.restore();
  }
  // the bell's share beyond 3σ: dashed outlines on a lane over the dots
  const gh = clamp(ch.ghost || 0);
  if (gh > 0) _GHOST.forEach((z, j) => { const a = clamp(gh * 7 - j); if (a <= 0) return; c.save(); c.globalAlpha *= a; c.strokeStyle = cob; c.lineWidth = 1.6; c.beginPath(); c.arc(_tX(MU + z * SIG), 560, 8, 0, Math.PI * 2); c.stroke(); c.restore(); });
  // tail days as dots
  const dt = clamp(ch.dots || 0), cm = clamp(ch.crim || 0), n4 = eio(clamp(ch.n4 || 0)), n5 = eio(clamp(ch.n5 || 0));
  if (dt > 0) {
    const n = _TD.ids.length;
    _TD.ids.forEach((i, j) => {
      const q = p.t3only ? _TD3[i] : _TD.at[i]; if (!q) return; const f = eout(clamp(dt * 2 - (Math.abs(RET[i]) - 2.5) / 3)), y = lerp(_tB - 80, q.y, f), z = _TD.z(i);
      const rk = _TD.t3.indexOf(i), on = rk >= 0 ? clamp(cm * 20 - rk) : 0;
      let hot = on; if (z <= 4) hot *= 1 - n4; else if (z <= 5) hot *= 1 - n5;
      const fadeOld = rk >= 0 && z <= 5 ? 1 - .75 * n5 : 1;
      // a ceramic ball like the pile's: dark stone while it is only a tail day, crimson once counted (paler when passed over)
      const a0 = clamp(f * 2) * fadeOld;
      if (on < 1) { ball(c, q.x, y, 8, 'stone', a0 * (1 - on), false); c.save(); c.globalAlpha *= a0 * (1 - on) * .5; c.fillStyle = '#2E2A24'; c.beginPath(); c.arc(q.x, y, 7.8, 0, Math.PI * 2); c.fill(); c.restore(); }
      if (on > 0) ball(c, q.x, y, 8, 'crimson', a0 * Math.min(1, on) * (on >= 1 ? lerp(.36, 1, hot) : 1), false);
      const ring = z > 4 ? n4 * (z <= 5 ? 1 - n5 : 1) : 0;
      if (ring > 0) { c.save(); c.globalAlpha *= ring; c.strokeStyle = cr; c.lineWidth = 2.4; c.beginPath(); c.arc(q.x, y, 14, 0, Math.PI * 2); c.stroke(); c.restore(); }
    });
  }
  // the three days beyond 5σ: dates, the Friday
  const ds = ch.dates || 0;
  if (ds > 0) {
    const a1 = clamp(ds), a2 = clamp(ds - 1), q1 = _TD.at[_Y82], q2 = _TD.at[_Y86];
    if (q1) caps(c, dateText(_Y82 + 1), q1.x, 860, { size: 15, col: mut, align: 'center', track: 1.5, w: 700, a: a1 });
    if (q2) caps(c, dateText(_Y86 + 1), q2.x, 860, { size: 15, col: mut, align: 'center', track: 1.5, w: 700, a: a2 });
  }
  const fr = eout(clamp(ch.fri || 0)), qf = _TD.at[_FRI];
  if (fr > 0 && qf) {
    const pu = 1 + .6 * Math.sin(Math.PI * clamp(ch.pulse || 0));
    c.save(); c.globalAlpha *= fr; c.strokeStyle = cr; c.lineWidth = 2.6; c.beginPath(); c.arc(qf.x, qf.y, 12 * pu, 0, Math.PI * 2); c.stroke(); c.restore();
    rule(c, qf.x, qf.y - 16, qf.x, qf.y - 16 - (qf.y - 16 - 322) * fr, { col: cr, lw: 1.8 });
    const ls = eout(clamp(ch.last || 0)), dtx = eout(clamp(ch.date || 0));
    caps(c, 'Last day of our data', qf.x + 16, 306, { size: 30, col: ink, track: 2.5, w: 700, a: fr * ls * (1 - dtx) });
    num(c, 'Fri 16 Oct 1987', qf.x + 16, 300, { size: 40, col: cr, align: 'left', w: 600, a: fr * dtx });
    num(c, sgn(RET[_FRI], 1) + ' in one day', qf.x + 16, 350, { size: 30, col: cr, align: 'left', w: 500, a: fr * dtx });
  }
  // Monday: an empty dashed ring one slot past the Friday, no value
  const mo = eout(clamp(ch.mon || 0));
  if (mo > 0 && qf) { c.save(); c.globalAlpha *= mo; c.strokeStyle = ink; c.lineWidth = 2; c.setLineDash([5, 4]); c.beginPath(); c.arc(qf.x + 40, _tB - 9, 18, 0, Math.PI * 2); c.stroke(); c.restore(); caps(c, 'Mon 19 Oct', qf.x + 40, _tB - 46, { size: 24, col: ink, align: 'center', track: 2, w: 700, a: mo }); }
  // the middle above the bell (crimson) and the shoulders below it (cobalt)
  const md = eout(clamp(ch.mid || 0)), sh = eout(clamp(ch.shoulder || 0));
  for (let b = 0; b < BINS; b++) {
    const lo = BIN_LO + b * BIN_W, mc = lo + BIN_W / 2, x0 = _tX(lo), x1 = _tX(lo + BIN_W), top = _tB - BIN_N[b] * _tBH;
    const isMid = Math.abs(mc) < 1, isSh = Math.abs(mc) > 1 && Math.abs(mc) < 2.6, a = isMid ? md : isSh ? sh : 0; if (a <= 0) continue;
    c.save(); c.beginPath(); isMid ? c.rect(x0 + 2, top, x1 - x0 - 4, _tB - top) : c.rect(x0 + 2, 0, x1 - x0 - 4, top); c.clip();
    c.beginPath(); c.moveTo(x0, top); c.lineTo(x1, top); for (let v = lo + BIN_W; v >= lo - 1e-9; v -= .02) c.lineTo(_tX(v), _tBell(v)); c.closePath();
    hatchFill(c, isMid ? (p.midStone ? P.stoneDark : cr) : cob, { gap: 7, lw: 2, a: a * (isMid ? .9 : .7) }); c.restore();
  }
  caps(c, '← More quiet days', 912, 352, { size: 22, col: p.midStone ? P.ink : cr, track: 2, w: 700, a: eout(clamp(ch.midTag || 0)) });
  caps(c, 'Fewer in between', _tX(1.9) + 14, _tBell(1.9) - 42, { size: 22, col: cob, track: 2, w: 700, a: eout(clamp(ch.shTag || 0)) });
  const fn = eout(clamp(ch.fatName || 0));
  if (fn > 0) { serif(c, 'Fat tails', 800, 150, { size: 64, col: ink, align: 'center', w: 700, a: fn }); caps(c, 'More days at the edges than the bell allows', 800, 194, { size: 17, col: cr, align: 'center', track: 2.5, w: 700, a: fn }); }
  // the readout: big numerals at the top right, the bell over the market
  const ro = ch.ro || 0, idx = Math.round(ro), ra = clamp(1 - Math.abs(ro - idx) * 2);
  if (idx >= 1 && idx <= 3 && ra > 0) {
    const R = [null, ['Beyond 3σ', '~7', 'expected in these ten years', '20'], ['Beyond 4σ', '1 in 63 yrs', 'most decades: none', '8'], ['Beyond 5σ', '1 in 7,000 yrs', 'longer than writing exists', '3']][idx], xr = p.rx || 1400, mk = clamp(ch.mk || 0);
    num(c, R[0].toUpperCase().replace('Σ', 'σ'), xr, 128, { size: 26, col: ink, align: 'center', w: 600, a: ra });
    caps(c, 'The bell', xr, 172, { size: 18, col: cob, align: 'center', track: 3, w: 700, a: ra });
    num(c, R[1], xr, 230, { size: idx === 1 ? 96 : 52, col: cob, align: 'center', w: 600, a: ra });
    caps(c, R[2], xr, 282, { size: 15, col: cob, align: 'center', track: 2, w: 700, a: ra });
    caps(c, 'The market had', xr, 336, { size: 20, col: cr, align: 'center', track: 3, w: 700, a: ra * mk });
    const mv = idx === 1 && clamp(ch.crim || 0) < 1 ? String(Math.floor(clamp(ch.crim || 0) * 20)) : R[3];
    num(c, mk > 0 ? mv : '?', xr, 432, { size: 150, col: cr, align: 'center', w: 600, a: ra * Math.max(mk, clamp(ch.ask || 0)) });
  }
  c.restore();
}
