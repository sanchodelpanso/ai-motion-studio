// about: S09 in the Sim look: four tables in a line; table 1 gives the first chip, what it misses (the leftover, orange) goes to table 2, then 3, then 4, the leftover smaller each time; the four chips stack into one column, 1-4.
function build(p) {
  const g = new THREE.Group(), sh = simSheet(1600, 900, __draw, { at: [0, 0], order: 20, state: null });
  g.add(sh); g.userData.sh = sh;
  return g;
}
function update(o) { simRedraw(o.userData.sh, { v: 2 }); }
const __TINT = { blue: [[228, 235, 244], [150, 178, 212]], green: [[224, 239, 230], [140, 195, 165]], amber: [[249, 238, 214], [234, 196, 120]], grey: [[236, 233, 227], [180, 175, 166]] };
function __leftover(c, x, y, w, amp, seed) {
  // what the table's best entry missed: the gap between the slice and the entry's shape, in orange
  const f = (u) => Math.sin(u * 6.283 * 1.3 + seed) * .7 + Math.sin(u * 6.283 * 3.1 + seed * 2) * .3;
  c.save(); c.fillStyle = 'rgba(232,146,58,0.5)'; c.strokeStyle = '#C8751F'; c.lineWidth = 2.2;
  c.beginPath(); c.moveTo(x, y); for (let i = 0; i <= 40; i++) { const u = i / 40; c.lineTo(x + u * w, y - f(u) * amp); } c.lineTo(x + w, y); c.closePath(); c.fill();
  c.beginPath(); for (let i = 0; i <= 40; i++) { const u = i / 40; if (i) c.lineTo(x + u * w, y - f(u) * amp); else c.moveTo(x, y - f(0) * amp); } c.stroke();
  c.strokeStyle = 'rgba(95,91,84,0.5)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y); c.stroke();
  c.restore();
}
function __table(c, x, y, row, k) {
  const [a, b] = __TINT[row];
  simGrid(c, x, y, 15, 15, { cw: 9.6, ch: 9.6, gap: 2.4, paint: (i) => { if (i === 7 * 15 + 9) return row; const v = simRng(i * 13 + k * 101)(); return `rgb(${a.map((q, j) => Math.round(q + (b[j] - q) * v)).join(',')})`; } });
}
function __draw(c, s) {
  const rows = ['blue', 'green', 'amber', 'grey'], TY = 330, T = 180, GAP = 112, X = 100;
  rows.forEach((row, i) => {
    const x = X + i * (T + GAP);
    simText(c, String(i + 1), x + T / 2, TY - 28, { size: 34, weight: 800, col: SIM_COLS[row][1], align: 'center' });
    __table(c, x, TY, row, i);
    // its chip drops out under it
    for (const k of [2, 1]) simChip(c, x + T / 2, 640 - k * 30, row, { w: 42, a: k === 2 ? .14 : .3 });
    simChip(c, x + T / 2, 640, row, { w: 42 });
    // what it missed goes on to the next table, smaller each time
    if (i < 3) {
      const lx = x + T + 14;
      __leftover(c, lx, TY + T / 2, GAP - 46, [44, 26, 12][i], 1 + i);
      simArrow(c, [[lx + GAP - 42, TY + T / 2], [lx + GAP - 20, TY + T / 2]], { col: SIM_LEAD, lw: 2, head: 7 });
    }
  });
  simTag(c, 'LEFTOVER', X + T + 14 + (GAP - 46) / 2, TY - 30, { size: 20, weight: 800, kind: 'orange' });
  // four tokens a slice, stacked in one column
  const cx = 1390, top = 330;
  simText(c, '4', 1300, 260, { size: 54, weight: 800 });
  simText(c, 'TOKENS A SLICE', 1340, 260, { size: 21, weight: 700, col: P.mute, track: .6 });
  rows.forEach((row, i) => { simChip(c, cx, top + i * 84, row, { w: 64 }); simText(c, String(i + 1), cx - 64, top + i * 84 + 1, { size: 24, weight: 800, col: SIM_COLS[row][1], align: 'center', base: 'middle' }); });
  c.strokeStyle = SIM_LEAD; c.lineWidth = 1.8; c.beginPath(); c.moveTo(cx + 46, top - 26); c.lineTo(cx + 58, top - 26); c.lineTo(cx + 58, top + 278); c.lineTo(cx + 46, top + 278); c.stroke();
  simLead(c, [[X + 3 * (T + GAP) + T / 2 + 40, 650], [1230, 700], [1330, 600]]);
}
