// about: S10 in the Sim look: the codec's loop, a clip into the ENCODER, tokens out, the DECODER rebuilding a copy, and back again; below, the copy over the original, the gap between them shrinking turn by turn.
function build(p) {
  const g = new THREE.Group(), sh = simSheet(1600, 900, __draw, { at: [0, 0], order: 20, state: null });
  g.add(sh); g.userData.sh = sh;
  return g;
}
function update(o) { simRedraw(o.userData.sh, { v: 1 }); }
function __pair(c, x, y, w, amp, err) {
  const f = (u) => Math.sin(u * 6.283 * 2 + .4) * .75 + Math.sin(u * 6.283 * 5.1) * .25, g = (u) => f(u) + err * Math.sin(u * 6.283 * 3.3 + 1);
  c.save(); c.fillStyle = 'rgba(232,146,58,0.42)'; c.beginPath();
  for (let i = 0; i <= 80; i++) { const u = i / 80; c.lineTo(x + u * w, y - f(u) * amp); }
  for (let i = 80; i >= 0; i--) { const u = i / 80; c.lineTo(x + u * w, y - g(u) * amp); }
  c.closePath(); c.fill();
  for (const [fn, col] of [[f, P.ink], [g, P.blue]]) { c.strokeStyle = col; c.lineWidth = 2.4; c.beginPath(); for (let i = 0; i <= 80; i++) { const u = i / 80; if (i) c.lineTo(x + u * w, y - fn(u) * amp); else c.moveTo(x + u * w, y - fn(u) * amp); } c.stroke(); }
  c.restore();
}
function __draw(c, s) {
  const Y = 300;
  // the loop
  simTile(c, 100, Y - 80, 230, 160, { r: 18 });
  simWave(c, 122, Y, 186, 110, { style: 'line', col: P.ink, lw: 2.4, freq: 2.2, seed: 1, env: () => .9 });
  simArrow(c, [[338, Y], [378, Y]], { col: SIM_LEAD, lw: 2, head: 8 });
  simBox(c, 390, Y - 80, 230, 160, { title: 'ENCODER' });
  simArrow(c, [[628, Y], [668, Y]], { col: SIM_LEAD, lw: 2, head: 8 });
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) simChip(c, 700 + i * 34, Y - 51 + j * 34, SIM_ROWS[j], { w: 26 });
  simArrow(c, [[836, Y], [876, Y]], { col: SIM_LEAD, lw: 2, head: 8 });
  simBox(c, 888, Y - 80, 230, 160, { title: 'DECODER' });
  simArrow(c, [[1126, Y], [1166, Y]], { col: SIM_LEAD, lw: 2, head: 8 });
  simTile(c, 1178, Y - 80, 230, 160, { r: 18 });
  simWave(c, 1200, Y, 186, 110, { style: 'line', col: P.blue, lw: 2.4, freq: 2.2, seed: 1, env: () => .9 });
  // and round again: compare, adjust
  simArrow(c, [[1293, Y + 92], [800, 560], [505, Y + 92]], { col: P.orange, lw: 2.6, head: 10 });
  simTag(c, 'MILLIONS OF CLIPS', 215, Y - 118, { size: 20, weight: 700 });
  simTag(c, 'ADJUST', 800, 478, { size: 20, weight: 800, kind: 'orange' });
  // the copy over the original, closer each turn
  const turns = [['TURN 1', .55], ['TURN 1,000', .22], ['TURN 1,000,000', .05]];
  turns.forEach(([t, e], i) => {
    const x = 110 + i * 470;
    simText(c, t, x, 640, { size: 20, weight: 700, col: P.mute, track: .6 });
    __pair(c, x, 730, 360, 54, e);
    if (i < 2) simArrow(c, [[x + 380, 730], [x + 450, 730]], { col: P.dash, lw: 2, head: 8 });
    if (!i) simTag(c, 'DIFFERENCE', x + 180, 830, { size: 20, weight: 800, kind: 'orange' });
  });
}
