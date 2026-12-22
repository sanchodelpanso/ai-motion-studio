// about: S03 in the Sim look: four rows of chips laid left to right, the next one dropping into its slot under a few tall odds bars; a sound wave pours out of the rows' end, with a faint red comb of evenly spaced spikes glinting along it.
function build(p) {
  const g = new THREE.Group(), sh = simSheet(1600, 900, __draw, { at: [0, 0], order: 20, state: null });
  g.add(sh); g.userData.sh = sh;
  return g;
}
function update(o) { simRedraw(o.userData.sh, { v: 1 }); }
function __draw(c, s) {
  const r = simRng(12), X0 = 150, STEP = 36, Y0 = 400, ROW = 58, N = 20;
  // four rows of chips, each a step behind the one above
  for (let j = 0; j < 4; j++) for (let i = 0; i < N - j; i++) simChip(c, X0 + i * STEP, Y0 + j * ROW, SIM_ROWS[j], { w: 28 });
  // the next guess: odds over the slot, one chip dropping in
  const sx = X0 + N * STEP, sy = Y0;
  const vals = Array.from({ length: 46 }, (_, i) => Math.pow(r(), 5) * .5 + (i === 31 ? .95 : 0) + (i === 12 ? .5 : 0) + (i === 40 ? .35 : 0));
  const bw = simBars(c, sx - 120, sy - 92, 190, vals, { bw: 3.2, gap: 2, hi: { 31: P.orange } });
  void bw;
  simChip(c, sx, sy, 'blue', { w: 28, ring: true });
  for (const k of [2, 1]) simChip(c, sx, sy - k * 16, 'blue', { w: 28, a: k === 2 ? .14 : .3 });
  // the wave pours out of the end of the rows
  simArrow(c, [[sx + 40, 489], [sx + 90, 489]], { col: SIM_LEAD, lw: 2, head: 8 });
  const wx = sx + 110, ww = 1490 - wx;
  simWave(c, wx, 489, ww, 300, { col: P.blue, step: 4, seed: 6, env: (u) => Math.min(1, u * 14, (1 - u) * 14) * (.55 + .45 * Math.sin(u * 17 + 1)) });
  // the fingerprint: for a moment, a faint comb of evenly spaced red spikes glints along the wave
  c.save(); c.strokeStyle = P.red; c.lineWidth = 1.8; c.lineCap = 'round';
  for (let x = wx + 26; x < wx + ww - 10; x += 34) { const h = 158; c.globalAlpha = .5; c.beginPath(); c.moveTo(x, 489 - h - 22); c.lineTo(x, 489 - h - 6); c.moveTo(x, 489 + h + 6); c.lineTo(x, 489 + h + 22); c.stroke(); c.globalAlpha = .8; c.fillStyle = P.red; c.beginPath(); c.arc(x, 489 - h - 26, 2.6, 0, Math.PI * 2); c.fill(); }
  c.restore();
}
