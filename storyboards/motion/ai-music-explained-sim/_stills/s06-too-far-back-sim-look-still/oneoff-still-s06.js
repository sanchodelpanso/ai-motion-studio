// about: S06 in the Sim look: the song as a long ribbon of dots, chorus 1 marked far left; at the right end a cursor writes one number at a time; a red arc reaches back 2,646,000 numbers to the chorus and snaps.
function build(p) {
  const g = new THREE.Group(), sh = simSheet(1600, 900, __draw, { at: [0, 0], order: 20, state: null });
  g.add(sh); g.userData.sh = sh;
  return g;
}
function update(o) { simRedraw(o.userData.sh, { v: 1 }); }
function __draw(c, s) {
  const r = simRng(15), Y = 600, X0 = 110, X1 = 1420, C0 = 210, C1 = 390;
  // the ribbon: chorus 1 in blue, the rest grey
  for (let i = 0; i < 1700; i++) {
    const u = i / 1699, x = X0 + u * (X1 - X0), y = Y + Math.sin(u * 77) * 10 * Math.sin(u * 9 + 1) + (r() - .5) * 9, ch = x > C0 && x < C1;
    c.fillStyle = ch ? P.blue : '#9A958B'; c.beginPath(); c.arc(x, y, ch ? 2.2 : 1.7, 0, Math.PI * 2); c.fill();
  }
  simTag(c, 'CHORUS', (C0 + C1) / 2, Y + 60, { size: 20, weight: 700 });
  // the cursor, writing the next number
  simReticle(c, X1 + 18, Y, 24, { lw: 2.6 });
  simBlob(c, 'dot', X1 + 18, Y, 'grey', { s: .5 });
  // the time under it
  c.strokeStyle = P.dash; c.lineWidth = 1.6; c.beginPath(); c.moveTo(X0, 700); c.lineTo(X1 + 20, 700); c.stroke();
  [[C0, '0:30'], [X1 + 18, '1:30']].forEach(([x, t]) => { c.beginPath(); c.moveTo(x, 693); c.lineTo(x, 707); c.stroke(); simText(c, t, x, 736, { size: 20, weight: 600, col: P.mute, align: 'center' }); });
  // the reach back, too long: it snaps in the middle
  const arc = (u) => simAlong([[X1 + 10, Y - 34], [(X1 + C1) / 2, -280], [(C0 + C1) / 2 + 20, Y - 30]], u);
  c.save(); c.strokeStyle = P.red; c.lineWidth = 3.2; c.lineCap = 'round';
  for (const [a, b] of [[0, .44], [.56, 1]]) { c.beginPath(); for (let i = 0; i <= 30; i++) { const [x, y] = arc(a + (b - a) * i / 30); if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); }
  // frayed ends
  c.lineWidth = 1.6;
  for (const u of [.44, .56]) { const [x, y] = arc(u); for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + (u < .5 ? -1 : 1) * -14 + k * 3, y + k * 5 + 6); c.stroke(); } }
  const [ex, ey] = arc(1); c.beginPath(); c.moveTo(ex - 9, ey - 9); c.lineTo(ex, ey); c.lineTo(ex + 11, ey - 6); c.stroke();
  c.restore();
  const [tx, ty] = arc(.5);
  simTag(c, '2,646,000', tx, ty + 230, { size: 30, weight: 800, kind: 'red' });
  simText(c, 'NUMBERS BACK', tx, ty + 282, { size: 20, weight: 700, col: P.redInk, align: 'center', track: .6 });
}
