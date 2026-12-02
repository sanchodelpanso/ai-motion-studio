// Scene 6's count (reference 6d): a line from 1987 to today, and hanging from it the Dow's nine one-day falls of 7% or
// more since Black Monday, each to its own size; a dashed line where the bell's seven sigma lies.
const _DR = [[1987.82, 8.04, 1], [1997.82, 7.18, 0], [2001.71, 7.13, 0], [2008.77, 7.33, 0], [2008.79, 7.87, 1], [2008.92, 7.70, 2], [2020.19, 7.79, 0], [2020.20, 9.99, 1], [2020.21, 12.93, 2]];
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  const e = (v) => 1 - Math.pow(1 - clamp(v), 3), bm = clamp(ch.bm || 0), ln = clamp(ch.line || 0), lv = clamp(ch.level || 0), n = ch.drops || 0, tx = clamp(ch.text || 0), Y0 = 190, U = 36, X = (yr) => 170 + (yr - 1987.8) / (2026.9 - 1987.8) * 1260;
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  if (kxOn()) sheet(c, 800, 470, 1580, 840, { lift: 9, rot: .003, kx: { torn: 'lr', col: '#F6F0E2' } });
  c.save(); c.globalAlpha *= .5 * ln * (1 - clamp((ch.bellv || 0) * 2)); c.strokeStyle = DESK.gridInk; c.lineWidth = 1; c.beginPath(); for (let k = 1; k <= 5; k++) { c.moveTo(150, Y0 + k * 2 * U + .5); c.lineTo(1450, Y0 + k * 2 * U + .5); } c.stroke(); c.restore();
  c.save(); c.strokeStyle = '#211E1A'; c.lineWidth = 3; c.beginPath(); c.moveTo(150, Y0); c.lineTo(150 + 1300 * ln, Y0); c.stroke(); c.restore();
  c.save(); c.font = SERIF(50, 500); c.fillStyle = '#211E1A'; c.textBaseline = 'middle'; try { c.letterSpacing = '2px'; } catch (er) {} c.globalAlpha *= clamp(ln * 3); c.textAlign = 'left'; c.fillText('1987', 150, Y0 - 60); c.globalAlpha *= clamp(ln * 3 - 2); c.textAlign = 'right'; c.fillText('TODAY', 1450, Y0 - 60); c.restore();
  // where the bell's seven sigma lies: every fall crosses it
  if (lv > 0) { const y7 = Y0 + 7 * SIG * U; c.save(); c.globalAlpha *= lv; c.strokeStyle = DESK.cobalt; c.lineWidth = 2.6; c.setLineDash([12, 9]); c.beginPath(); c.moveTo(150, y7); c.lineTo(150 + 1300 * lv, y7); c.stroke(); c.restore(); if (!kxOn()) caps2(c, '7σ · 1.5 BILLION YEARS', 214, y7 - 32, { size: 40, w: 700, col: HTD.h, a: clamp(lv * 2 - 1), upper: false, track: .5 }); }
  // the bell over it, and the line of a 7% fall under the seven sigma one
  { const bl = clamp(ch.bellv || 0); if (bl > 0) for (let i = 1; i <= 6; i++) { const k = clamp(bl * 7 - i + 1); if (k <= 0) continue; const y = Y0 + i * SIG * U; c.save(); c.globalAlpha *= .5 * k; c.strokeStyle = DESK.cobalt; c.lineWidth = 2.4; c.beginPath(); c.moveTo(150, y); c.lineTo(150 + 1300 * k, y); c.stroke(); c.restore(); caps2(c, i + 'σ', 1464, y, { size: 28, w: 700, col: HTD.h, a: k, upper: false }); } const l7 = clamp(ch.l7 || 0); if (l7 > 0) { const y2 = Y0 + 7 * U; c.save(); c.globalAlpha *= l7; c.strokeStyle = '#8E1A2C'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(150, y2); c.lineTo(150 + 1300 * l7, y2); c.stroke(); c.restore(); caps2(c, '−7%', 1450, y2 + 30, { size: 34, w: 600, align: 'right', col: '#8E1A2C', a: clamp(l7 * 2 - 1) }); } }
  // Black Monday itself, running off the foot of the page
  if (bm > 0) { const px = X(1987.8), len = 22.61 * U * e(bm); const g = c.createLinearGradient(px - 13, 0, px + 13, 0); g.addColorStop(0, '#A8223A'); g.addColorStop(1, '#6E1223'); c.fillStyle = g; c.beginPath(); c.moveTo(px - 13, Y0); c.lineTo(px + 13, Y0); c.lineTo(px, Y0 + len); c.closePath(); c.fill(); c.save(); c.translate(px + 48, Y0 + 650); c.rotate(-Math.PI / 2); caps2(c, '19 Oct 1987 · −22.6%', 0, 0, { size: 32, w: 700, col: HTD.t, a: clamp(bm * 2 - 1) * (1 - clamp(n)) }); c.restore(); }
  _DR.forEach(([yr, f, off], i) => {
    const k = e(clamp(n - i)); if (k <= 0) return; const px = X(yr) + off * 26, len = f * U * k;
    c.save(); c.translate(-6, 8); c.globalAlpha *= .22; c.fillStyle = 'rgb(58,46,30)'; c.beginPath(); c.moveTo(px - 11, Y0); c.lineTo(px + 11, Y0); c.lineTo(px, Y0 + len); c.closePath(); c.fill(); c.restore();
    const g = c.createLinearGradient(px - 11, 0, px + 11, 0); g.addColorStop(0, '#C63349'); g.addColorStop(.5, DESK.crimson); g.addColorStop(1, '#8E1A2C'); c.fillStyle = g; c.beginPath(); c.moveTo(px - 11, Y0); c.lineTo(px + 11, Y0); c.lineTo(px, Y0 + len); c.closePath(); c.fill();
    if (!off) caps2(c, String(Math.floor(yr)), px + (i === 0 ? 30 : i === 6 ? 14 : 0), Y0 - 26, { size: 32, w: 600, align: i === 0 ? 'left' : i === 6 ? 'right' : 'center', col: DESK.ink, a: k * (i === 0 ? 0 : 1) });   // (2020's year ends at its first fall, clear of TODAY)
  });
  // the seven sigma's callout, larger and deeper (polish note #107–113): in the collage a slip in the clear band under the
  // falls' tips, its arrow up to the dashed line, so no fall runs through its words
  if (lv > 0 && kxOn()) { const y7 = Y0 + 7 * SIG * U, la = clamp(lv * 2 - 1), sx = 548, sy = 566;
    handArrow(c, sx - 150, sy - 42, sx - 178, y7 + 7, la, { col: HTD.h, lw: 3, bend: .2, head: 14 });
    sheet(c, sx, sy + 10 * (1 - la), 540, 80, { rot: -.012, lift: 9, a: la, kx: { torn: 'lr', col: KX.card } }, (g) => caps2(g, '7σ · 1.5 BILLION YEARS', 0, 2, { size: 40, w: 700, col: HTD.h, align: 'center', upper: false, track: .5 })); }
  if (tx > 0) { c.save(); c.globalAlpha *= tx; c.font = SERIF(88, 500); c.fillStyle = '#8E1A2C'; c.textAlign = 'left'; c.textBaseline = 'middle'; try { c.letterSpacing = '2px'; } catch (er) {} const w0 = c.measureText('9 DROPS OF −7% OR MORE').width, w1 = c.measureText('9 DROPS OF ').width, w2 = c.measureText('−7%').width, x0 = 800 - w0 / 2 + 30; c.fillText('9 DROPS OF −7% OR MORE', x0, 800 + 12 * (1 - e(tx))); c.strokeStyle = '#8E1A2C'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(x0 + w1 + 4, 848); c.quadraticCurveTo(x0 + w1 + w2 / 2, 854, x0 + w1 + w2 - 6, 847); c.stroke(); c.restore(); }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
