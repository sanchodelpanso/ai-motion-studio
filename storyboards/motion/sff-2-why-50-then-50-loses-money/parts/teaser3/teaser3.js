// The bridge to episode 3: on the black torn sheet, as episode 1 showed episode 2, a red sheet and on it a ruled cream card with
// a warm header strip. Two ink paths that each swing 20%, and their mix, 14%, all on the same dashed average. `out` draws the
// card back to the upper right (its middle at page (1226, 250)), where a link to the next video goes over it.
const _T3 = (() => { for (let sd = 11; sd < 900; sd++) { const a = [], b = []; for (let i = 0; i < 34; i++) { a.push(hash(i, sd) + hash(i, sd + 1) - 1); b.push(hash(i, sd + 2) + hash(i, sd + 3) - 1); } const mean = (v) => v.reduce((p, q) => p + q, 0) / v.length, ma = mean(a), mb = mean(b), A = a.map(v => v - ma), B = b.map(v => v - mb), sdv = (v) => Math.sqrt(v.reduce((p, q) => p + q * q, 0) / v.length), cr = A.reduce((s, v, i) => s + v * B[i], 0) / A.length / sdv(A) / sdv(B); if (Math.abs(cr) < .012) { const u = A.map(v => v / sdv(A)), w = B.map(v => v / sdv(B)); return { a: u, b: w, m: u.map((v, i) => (v + w[i]) / 2) }; } } return null; })();
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  const bs = clamp(ch.base || 0), ep = clamp(ch.ep || 0), pa = clamp(ch.pathA || 0), pb = clamp(ch.pathB || 0), mx = clamp(ch.mix || 0), pm = clamp(ch.pathM || 0), l1 = clamp(ch.labA || 0), l2 = clamp(ch.labB || 0), l3 = clamp(ch.labM || 0), av = clamp(ch.avg || 0), nd = clamp(ch.out || 0), en = nd < .5 ? 4 * nd * nd * nd : 1 - Math.pow(-2 * nd + 2, 3) / 2;
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  const k = clamp(bs * 1.6), kk = e2Out(k); if (k <= 0) { c.restore(); return; }
  sheet(c, 830 + 1900 * (1 - kk), 470, 1560, 960, { lift: 14, rot: .006, kx: { torn: 'l', dark: 1 } });
  { const s = lerp(.9, .455, en); c.translate(lerp(858, 1226, en), lerp(470, 250, en)); c.scale(s, s); c.translate(-800, -462); }
  sheet(c, 820 + 2100 * (1 - kk), 470, 1400, 800, { lift: 12, rot: .02, kx: { col: '#B5303B' } });
  const ox = 2300 * (1 - kk);
  sheet(c, 800 + ox, 462, 1380, 800, { lift: 14, rot: -.008, kx: { col: '#F7F1E2', clip: [600, -396, .12, 1.5] } }, (g) => {
    g.strokeStyle = 'rgba(120,110,88,.3)'; g.lineWidth = 1.4; g.beginPath(); for (let yy = -220; yy <= 360; yy += 72) { g.moveTo(-640, yy); g.lineTo(640, yy); } g.stroke();
    g.fillStyle = 'rgba(206,172,124,' + (.75 * ep).toFixed(2) + ')'; g.fillRect(-690, -400, 1380, 108); if (ep > 0) e2T(g, 'EPISODE 3', 0, -346, { size: 72, w: 700, font: 'serif', track: 4, col: '#2B2824', a: ep });
  });
  c.translate(ox, 0);
  // two paths on one rise, and their mix between them
  const X = (i) => 210 + i * 25.5, rise = 2.1, A = (i, v, y0) => [X(i), y0 - i * rise - v * 44], yA = 322, yB = 690, yM = 506, m = e2IO(mx);
  const path = (v, y0) => v.map((q, i) => A(i, q, y0)), ya = lerp(yA, yM, m * .0), yb = lerp(yB, yM, m * .0);
  for (const [y0, kA] of [[yA, pa], [yB, pb], [yM, pm]]) if (av > 0 && kA > 0) e2Dash(c, [[X(0), y0], [X(33), y0 - 33 * rise]], { col: E2.cobalt, lw: 4, dash: [16, 12], k: av });
  inkLine(c, path(_T3.a, yA), { col: '#2B2824', lw: 6, k: pa, a: 1 - .45 * pm }); inkLine(c, path(_T3.b, yB), { col: '#2B2824', lw: 6, k: pb, a: 1 - .45 * pm });
  if (pm > 0) inkLine(c, path(_T3.m, yM), { col: E2.cobalt, lw: 9, k: pm });
  if (mx > 0) { for (const [y0, s] of [[yA + 62, 1], [yB - 130, -1]]) handArrow(c, X(33) + 30, y0 - 33 * rise * .6, X(33) + 60, yM - 33 * rise + s * -34, mx, { col: E2.ink, lw: 5, bend: s * .25, head: 20, a: .9 }); }
  e2T(c, '20%', X(33) + 64, yA - 33 * rise, { size: 84, w: 600, font: 'serif', align: 'left', a: l1 }); e2T(c, '20%', X(33) + 64, yB - 33 * rise, { size: 84, w: 600, font: 'serif', align: 'left', a: l2 }); e2T(c, '14%', X(33) + 104, yM - 33 * rise, { size: 120, w: 700, font: 'serif', col: E2.cobalt, align: 'left', a: l3 });
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
