// The bridge to episode 4: on the black torn sheet, a red sheet and on it a ruled cream card with a warm header strip.
// Fifteen blue paper squares in a row, 1991 to 2005: a fund that beat the market every year; two dashed empty places
// for 2006 and 2007; then one long red strip, −55% in 2008; and the question, skill or luck? `out` draws the card back to the upper right (its middle at page
// (1226, 250)), where a link to the next video goes over it.
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  const bs = clamp(ch.base || 0), ep = clamp(ch.ep || 0), yrs = ch.years || 0, lab = clamp(ch.lab || 0), fl = clamp(ch.fall || 0), fg = clamp(ch.fig || 0), y8 = clamp(ch.y08 || 0), qn = clamp(ch.ask || 0), nd = clamp(ch.out || 0), en = nd < .5 ? 4 * nd * nd * nd : 1 - Math.pow(-2 * nd + 2, 3) / 2;
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  const k = clamp(bs * 1.6), kk = e2Out(k); if (k <= 0) { c.restore(); return; }
  sheet(c, 830 + 1900 * (1 - kk), 470, 1560, 960, { lift: 14, rot: .006, kx: { torn: 'l', dark: 1 } });
  { const s = lerp(.9, .455, en); c.translate(lerp(858, 1226, en), lerp(470, 250, en)); c.scale(s, s); c.translate(-800, -462); }
  sheet(c, 820 + 2100 * (1 - kk), 470, 1400, 800, { lift: 12, rot: .02, kx: { col: '#B5303B' } });
  const ox = 2300 * (1 - kk);
  sheet(c, 800 + ox, 462, 1380, 800, { lift: 14, rot: -.008, kx: { col: '#F7F1E2', clip: [600, -396, .12, 1.5] } }, (g) => {
    g.strokeStyle = 'rgba(120,110,88,.3)'; g.lineWidth = 1.4; g.beginPath(); for (let yy = -220; yy <= 360; yy += 72) { g.moveTo(-640, yy); g.lineTo(640, yy); } g.stroke();
    g.fillStyle = 'rgba(206,172,124,' + (.75 * ep).toFixed(2) + ')'; g.fillRect(-690, -400, 1380, 108); if (ep > 0) e2T(g, 'EPISODE 4', 0, -346, { size: 72, w: 700, font: 'serif', track: 4, col: '#2B2824', a: ep });
  });
  c.translate(ox, 0);
  // fifteen years above the market, and then one year
  const X = (i) => 236 + i * 54, Y0 = 392, list = [];
  for (let i = 0; i < 15; i++) { const q = clamp(yrs - i); if (q > 0) list.push({ x: X(i), y: Y0, s: 46 * e2Back(q), h: 8, col: E3.up, id: i, lift: 26 * (1 - q) }); }
  if (list.length) e2Tiles(c, list, { pool: 't4' });
  if (fl > 0) e2Strips(c, [{ x: X(17) - 23, w: 46, y0: Y0 - 23, y1: Y0 - 23 + 55 * 6.6 * e2Out(fl), col: E3.down }], { thick: 10 });
  const d = pdAbove(c, .4);
  if (fl > 0) [15, 16].forEach((i) => e2Dash(d, [[X(i) - 23, Y0 - 23], [X(i) + 23, Y0 - 23], [X(i) + 23, Y0 + 23], [X(i) - 23, Y0 + 23], [X(i) - 23, Y0 - 23]], { col: E2.soft, lw: 2.6, dash: [8, 7], k: clamp(fl * 4 - (i - 15) * .6), a: .7 }));   // 2006 and 2007, left empty
  if (lab > 0) { e2T(d, '1991', X(0), Y0 + 58, { size: 28, w: 600, col: E2.soft, a: lab }); e2T(d, '2005', X(14), Y0 + 58, { size: 28, w: 600, col: E2.soft, a: lab }); brace(d, X(0) - 26, X(14) + 26, Y0 - 46, { col: E2.ink, lw: 4, h: 20, k: lab }); e2T(d, '15 YEARS', (X(0) + X(14)) / 2, Y0 - 100, { size: 34, w: 700, col: E2.soft, track: 3, a: lab }); }
  if (fg > 0) e2T(d, '−55%', X(17) + 44, Y0 + 170, { size: 84, w: 700, font: 'serif', col: E2.crimson, align: 'left', a: fg, rise: 10 });
  if (y8 > 0) e2T(d, '2008', X(17), Y0 - 23 + 55 * 6.6 + 36, { size: 28, w: 600, col: E2.soft, a: y8 });
  if (qn > 0) e2T(d, 'Skill or luck?', 610, 650, { size: 112, w: 700, font: 'serif', a: qn, rise: 14 });
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
