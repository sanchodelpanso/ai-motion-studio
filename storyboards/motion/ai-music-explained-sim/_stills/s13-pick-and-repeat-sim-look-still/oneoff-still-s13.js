// about: S13 in the Sim look: four rows of chips fill together on a staircase, each a step behind the row above; over the next slot the tallest odds bar wins and its chip drops in; 50 guesses a second, 9,000 for a three-minute song.
function build(p) {
  const g = new THREE.Group(), sh = simSheet(1600, 900, __draw, { at: [0, 0], order: 20, state: null });
  g.add(sh); g.userData.sh = sh;
  return g;
}
function update(o) { simRedraw(o.userData.sh, { v: 1 }); }
function __draw(c, s) {
  const r = simRng(23), X0 = 130, STEP = 40, Y0 = 520, ROW = 58, N = 22;
  // four rows, a staircase at the end
  for (let j = 0; j < 4; j++) {
    simText(c, String(j + 1), X0 - 46, Y0 + j * ROW + 1, { size: 24, weight: 800, col: SIM_COLS[SIM_ROWS[j]][1], align: 'center', base: 'middle' });
    for (let i = 0; i < N - j; i++) simChip(c, X0 + i * STEP, Y0 + j * ROW, SIM_ROWS[j], { w: 30 });
    c.save(); c.strokeStyle = 'rgba(159,153,141,0.7)'; c.lineWidth = 1.6; c.setLineDash([5, 5]); simRR(c, X0 + (N - j) * STEP - 16, Y0 + j * ROW - 16, 32, 32, 7); c.stroke(); c.restore();
  }
  // the guess over row 1's next slot
  const sx = X0 + N * STEP, sy = Y0;
  const vals = Array.from({ length: 60 }, (_, i) => Math.pow(r(), 6) * .4 + ({ 37: .95, 14: .5, 50: .32 }[i] ?? 0));
  const bw = 60 * 5.2 - 2, bx = sx - 37 * 5.2 - 1.6;
  simBars(c, bx, sy - 110, 220, vals, { bw: 3.2, gap: 2, hi: { 37: P.orange } });
  c.strokeStyle = P.dash; c.lineWidth = 1.4; c.beginPath(); c.moveTo(bx - 6, sy - 109); c.lineTo(bx + bw + 6, sy - 109); c.stroke();
  for (const k of [2, 1]) simChip(c, sx, sy - k * 26, 'blue', { w: 30, a: k === 2 ? .14 : .3 });
  simChip(c, sx, sy, 'blue', { w: 30, ring: true });
  simLead(c, [[sx - 112, sy - 300], [sx - 50, sy - 330], [sx - 8, sy - 318]], { col: P.orange });
  simTag(c, 'PICKED', sx - 160, sy - 300, { size: 20, weight: 700, kind: 'orange' });
  // the count
  simStat(c, 'A SECOND OF MUSIC', '50', 1190, 310, { size: 54 });
  simStat(c, 'A THREE-MINUTE SONG', '9,000', 1190, 530, { size: 84 });
  simText(c, 'GUESSES', 1190, 670, { size: 22, weight: 700, col: P.mute, track: .6 });
}
