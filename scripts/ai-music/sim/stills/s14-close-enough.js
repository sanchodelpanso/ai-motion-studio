// about: S14 in the Sim look: the row of chips (row 1) with the first chorus far back and the new chorus being laid in exactly the same pattern; a solid green arc of 3,000 steps reaches back to it, the old snapped arc of 2,646,000 numbers faded behind.
function build(p) {
  const g = new THREE.Group(), sh = simSheet(1600, 900, __draw, { at: [0, 0], order: 20, state: null });
  g.add(sh); g.userData.sh = sh;
  return g;
}
function update(o) { simRedraw(o.userData.sh, { v: 2 }); }
function __draw(c, s) {
  const r = simRng(24), Y = 600, X0 = 130, STEP = 40, N = 34, C0 = 3, C1 = 25, L = 8;
  // row 1 in four shades of blue: the chorus is the same eight shades both times
  const shades = ['#2F5E96', '#4E7FBA', '#86A8D2', '#C3D4EA'], chorus = [0, 2, 1, 3, 0, 2, 2, 1];
  const at = (i) => X0 + i * STEP;
  for (const k of [C0, C1]) { c.save(); c.fillStyle = 'rgba(78,127,186,0.12)'; simRR(c, at(k) - 26, Y - 30, STEP * L + 12, 60, 12); c.fill(); c.restore(); simTag(c, 'CHORUS', at(k) + STEP * (L - 1) / 2, Y + 70, { size: 21, weight: 800 }); }
  for (let i = 0; i < N; i++) {
    const inC0 = i >= C0 && i < C0 + L, inC1 = i >= C1 && i < C1 + L;
    if (i > C1 + 6) continue;
    const sh = inC0 ? chorus[i - C0] : inC1 ? chorus[i - C1] : Math.floor(r() * 4);
    c.fillStyle = shades[sh]; c.strokeStyle = '#2B4F7D'; c.lineWidth = 1.6; simRR(c, at(i) - 15, Y - 15, 30, 30, 7); c.fill(); c.stroke();
  }
  // the chip being laid now, ringed
  c.save(); c.strokeStyle = P.orange; c.lineWidth = 2.4; c.setLineDash([6, 4]); simRR(c, at(C1 + 6) - 21, Y - 21, 42, 42, 10); c.stroke(); c.restore();
  // the old reach, too far: faded and struck
  const far = [[at(C1 + 6), Y - 40], [(at(C0) + at(C1)) / 2, -170], [at(C0 + 4), Y - 40]];
  c.save(); c.globalAlpha = .35; c.strokeStyle = P.red; c.lineWidth = 3; c.setLineDash([10, 8]);
  c.beginPath(); for (let i = 0; i <= 40; i++) { const [x, y] = simAlong(far, i / 40); if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); c.restore();
  const [ox, oy] = simAlong(far, .5);
  c.save(); c.globalAlpha = .6; simTag(c, '2,646,000', ox, oy + 36, { size: 22, weight: 800, kind: 'red' }); c.restore();
  const tw = simTextWidth(c, '2,646,000', 22, 800); c.strokeStyle = P.redInk; c.lineWidth = 2.6; c.beginPath(); c.moveTo(ox - tw / 2 - 8, oy + 36); c.lineTo(ox + tw / 2 + 8, oy + 36); c.stroke();
  // the new reach: 3,000 steps, solid
  const near = [[at(C1 + 6), Y - 40], [(at(C0) + at(C1)) / 2, 150], [at(C0 + 4), Y - 40]];
  c.save(); c.strokeStyle = P.green; c.lineWidth = 5; c.lineCap = 'round';
  c.beginPath(); for (let i = 0; i <= 40; i++) { const [x, y] = simAlong(near, i / 40); if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); c.restore();
  simArrow(c, [simAlong(near, .94), near[2]], { col: P.green, lw: 5, head: 14 });
  const [gx, gy] = simAlong(near, .5);
  simTag(c, '3,000 STEPS', gx, gy + 50, { size: 30, weight: 800, kind: 'green' });
}
