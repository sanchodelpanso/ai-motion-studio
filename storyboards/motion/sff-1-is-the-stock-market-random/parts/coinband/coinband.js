// The coin's ten years as a dim band on obsidian, at the ten-year charts' scale (13 px a percent), its worst day ringed.
const _cbDays = (() => { const o = []; for (let d = 0; d < 2528; d++) o.push(coinDay(31, d, 20) * .2); return o; })();
const _cbWorst = (() => { let m = 0; for (let i = 0; i < _cbDays.length; i++) if (_cbDays[i] < _cbDays[m]) m = i; return m; })();
function draw(c, p, ch, x) {
  const a = eout(clamp(ch.in || 0)); if (a <= 0) return;
  const x0 = p.x0 || 140, w = p.w || 480, zy = p.zero || 660, s = 13, n = _cbDays.length, col = P.cobaltNight, dim = P.ivoryDim;
  c.save(); c.globalAlpha *= a;
  rule(c, x0, zy, x0 + w, zy, { col: dim, lw: 1 });
  c.save(); c.globalAlpha *= .75; c.strokeStyle = col; c.lineWidth = 1; c.beginPath();
  for (let q = 0; q < w * clamp(a * 1.3); q++) { let lo = 0, hi = 0; for (let d = Math.floor(q * n / w); d < Math.floor((q + 1) * n / w); d++) { lo = Math.min(lo, _cbDays[d]); hi = Math.max(hi, _cbDays[d]); } c.moveTo(x0 + q + .5, zy - hi * s); c.lineTo(x0 + q + .5, zy - lo * s); }
  c.stroke(); c.restore();
  const rg = eout(clamp(ch.ring || 0)), xw = x0 + _cbWorst / n * w, yw = zy - _cbDays[_cbWorst] * s;
  if (rg > 0) { c.save(); c.globalAlpha *= rg; c.strokeStyle = col; c.lineWidth = 2.4; c.beginPath(); c.arc(xw, yw, 14, 0, Math.PI * 2); c.stroke(); c.restore(); }
  caps(c, 'A coin · ten years', x0, zy + 74, { size: 18, col: dim, track: 3, w: 700, a: rg });
  caps(c, 'Worst day ' + sgn(_cbDays[_cbWorst], 1), x0, zy + 104, { size: 22, col: P.ivory, track: 3, w: 700, a: rg });
  c.restore();
}
