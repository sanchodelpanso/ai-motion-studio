// Scene 6's count (reference 6d): a line from 1987 to today, and hanging from it the Dow's nine one-day falls of 7% or
// more since Black Monday, each to its own size; a dashed line where the bell's seven sigma lies.
const _DR = [[1987.82, 8.04, 0], [1997.82, 7.18, 0], [2001.71, 7.13, 0], [2008.77, 7.33, 0], [2008.79, 7.87, 1], [2008.92, 7.70, 2], [2020.19, 7.79, 0], [2020.20, 9.99, 1], [2020.21, 12.93, 2]];
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  const e = (v) => 1 - Math.pow(1 - clamp(v), 3), ln = clamp(ch.line || 0), lv = clamp(ch.level || 0), n = ch.drops || 0, tx = clamp(ch.text || 0), Y0 = 190, U = 36, X = (yr) => 170 + (yr - 1987.8) / (2026.9 - 1987.8) * 1260;
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  c.save(); c.globalAlpha *= .5 * ln; c.strokeStyle = DESK.gridInk; c.lineWidth = 1; c.beginPath(); for (let k = 1; k <= 5; k++) { c.moveTo(150, Y0 + k * 2 * U + .5); c.lineTo(1450, Y0 + k * 2 * U + .5); } c.stroke(); c.restore();
  c.save(); c.strokeStyle = '#211E1A'; c.lineWidth = 3; c.beginPath(); c.moveTo(150, Y0); c.lineTo(150 + 1300 * ln, Y0); c.stroke(); c.restore();
  c.save(); c.font = SERIF(40, 500); c.fillStyle = '#211E1A'; c.textBaseline = 'middle'; try { c.letterSpacing = '2px'; } catch (er) {} c.globalAlpha *= clamp(ln * 3); c.textAlign = 'left'; c.fillText('1987', 150, Y0 - 44); c.globalAlpha *= clamp(ln * 3 - 2); c.textAlign = 'right'; c.fillText('TODAY', 1450, Y0 - 44); c.restore();
  // where the bell's seven sigma lies: every fall crosses it
  if (lv > 0) { const y7 = Y0 + 7 * SIG * U; c.save(); c.globalAlpha *= lv; c.strokeStyle = DESK.cobalt; c.lineWidth = 2.6; c.setLineDash([12, 9]); c.beginPath(); c.moveTo(150, y7); c.lineTo(150 + 1300 * lv, y7); c.stroke(); c.restore(); caps2(c, '7σ · once in 1.5 billion years', 1450, y7 - 26, { size: 27, w: 500, align: 'right', col: DESK.cobalt, a: clamp(lv * 2 - 1), upper: false, track: .5 }); }
  _DR.forEach(([yr, f, off], i) => {
    const k = e(clamp(n - i)); if (k <= 0) return; const px = X(yr) + off * 26, len = f * U * k;
    c.save(); c.translate(6, 8); c.globalAlpha *= .22; c.fillStyle = 'rgb(58,46,30)'; c.beginPath(); c.moveTo(px - 11, Y0); c.lineTo(px + 11, Y0); c.lineTo(px, Y0 + len); c.closePath(); c.fill(); c.restore();
    const g = c.createLinearGradient(px - 11, 0, px + 11, 0); g.addColorStop(0, '#C63349'); g.addColorStop(.5, DESK.crimson); g.addColorStop(1, '#8E1A2C'); c.fillStyle = g; c.beginPath(); c.moveTo(px - 11, Y0); c.lineTo(px + 11, Y0); c.lineTo(px, Y0 + len); c.closePath(); c.fill();
    if (!off) caps2(c, String(Math.floor(yr)), px + (i === 0 ? 30 : 0), Y0 - 22, { size: 22, w: 500, align: i === 0 ? 'left' : 'center', col: DESK.inkSoft, a: k * (i === 0 ? 0 : 1) });
  });
  if (tx > 0) { c.save(); c.globalAlpha *= tx; c.font = SERIF(88, 700); c.fillStyle = DESK.crimson; c.textAlign = 'center'; c.textBaseline = 'middle'; try { c.letterSpacing = '2px'; } catch (er) {} c.fillText('9 DROPS OF −7% OR MORE', 800, 792 + 12 * (1 - e(tx))); c.restore(); }
  c.restore();
}
