// about: S08 in the Sim look: one slice's 640 numbers funnel into a short bar, then into the first table of 2,048 entries (each a blue tint); a sweep lights one entry and its number, 1,409, drops out as a token chip.
function build(p) {
  const g = new THREE.Group(), sh = simSheet(1600, 900, __draw, { at: [0, 0], order: 20, state: null });
  g.add(sh); g.userData.sh = sh;
  return g;
}
function update(o) { simRedraw(o.userData.sh, { v: 2 }); }
function __draw(c, s) {
  const r = simRng(8);
  // one slice: 640 numbers as a dense line of dots
  simText(c, '640', 96, 250, { size: 46, weight: 800 });
  simText(c, 'NUMBERS', 190, 250, { size: 21, weight: 700, col: P.mute, track: .6 });
  simText(c, 'ONE SLICE', 98, 282, { size: 20, weight: 600, col: P.mute, track: .6 });
  for (let i = 0; i < 640; i++) {
    const u = i / 639, x = 100 + u * 300, y = 500 - (Math.sin(u * 6.283 * 2.2 + .5) * .7 + Math.sin(u * 6.283 * 6.1) * .3) * 95 + (r() - .5) * 7;
    c.fillStyle = '#8F8A80'; c.beginPath(); c.arc(x, y, 2.3, 0, Math.PI * 2); c.fill();
  }
  // squeezed: a funnel, then a short bar of a few values
  c.strokeStyle = '#8A857C'; c.lineWidth = 2.2;
  c.beginPath(); c.moveTo(428, 370); c.bezierCurveTo(500, 380, 520, 470, 566, 480); c.stroke();
  c.beginPath(); c.moveTo(428, 630); c.bezierCurveTo(500, 620, 520, 530, 566, 520); c.stroke();
  for (let i = 0; i < 30; i++) { const u = r(), x = 440 + u * 118, half = 118 * (1 - u) + 12, y = 500 + (r() - .5) * 2 * half; c.fillStyle = '#8F8A80'; c.beginPath(); c.arc(x, y, 2.3, 0, Math.PI * 2); c.fill(); }
  ['#5E7FA8', '#A9BDD6', '#3A659C', '#C9D5E4', '#6F8FB7', '#8FAACB', '#4E7FBA', '#DCE4EE'].forEach((col, i) => { c.fillStyle = col; c.strokeStyle = '#3A659C'; c.lineWidth = 1.3; simRR(c, 580 + i * 15, 476, 12, 48, 3.5); c.fill(); c.stroke(); });
  simArrow(c, [[708, 500], [738, 500]], { col: SIM_LEAD, lw: 2, head: 8 });
  // the first table: 2,048 entries, each a little sound shape (a blue tint); a sweep across it, one entry lit
  const X = 756, Y = 300, CW = 9, CH = 9, G = 2.6, P2 = CW + G, hit = 13 * 64 + 41;
  simText(c, '2,048', X, 250, { size: 46, weight: 800 });
  simText(c, 'ENTRIES', X + 136, 250, { size: 21, weight: 700, col: P.mute, track: .6 });
  simText(c, 'TABLE 1', X + 742, 250, { size: 20, weight: 700, col: P.blueD, align: 'right', track: .6 });
  const tint = (k) => { const v = simRng(k * 7 + 3)(); const a = [228, 235, 244], b = [150, 178, 212]; return `rgb(${a.map((x, i) => Math.round(x + (b[i] - x) * v)).join(',')})`; };
  c.fillStyle = 'rgba(232,146,58,0.16)'; c.fillRect(X + 30 * P2 - 4, Y - 8, 14 * P2 + 6, 32 * P2 + 12);
  simGrid(c, X, Y, 64, 32, { cw: CW, ch: CH, gap: G, paint: (k) => k === hit ? [P.orange, '#B5651C'] : tint(k) });
  simArrow(c, [[X + 30 * P2, Y - 24], [X + 44 * P2, Y - 24]], { col: P.orange, lw: 2.4, head: 9 });
  const hx = X + 41 * P2 + CW / 2, hy = Y + 13 * P2 + CH / 2;
  simReticle(c, hx, hy, 16, { lw: 2.6 });
  // its number drops out of the table: the token
  for (const k of [2, 1]) simChip(c, hx, 806 - k * 30, 'blue', { w: 72, h: 72, a: k === 2 ? .14 : .3 });
  simChip(c, hx, 806, 'blue', { w: 72, h: 72, text: '1,409', size: 20 });
  simTag(c, 'TOKEN', hx - 140, 806, { size: 21, weight: 700 });
  c.strokeStyle = SIM_LEAD; c.lineWidth = 1.8; c.beginPath(); c.moveTo(hx - 86, 806); c.lineTo(hx - 44, 806); c.stroke();
}
