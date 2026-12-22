// about: S21 in the Sim look: the rows of tokens feed S10's DECODER, which stretches them back into a wave in stages, each longer and finer, from 50 slices a second to 32,000 numbers a second, out to a speaker.
function build(p) {
  const g = new THREE.Group(), sh = simSheet(1600, 900, __draw, { at: [0, 0], order: 20, state: null });
  g.add(sh); g.userData.sh = sh;
  return g;
}
function update(o) { simRedraw(o.userData.sh, { v: 1 }); }
function __draw(c, s) {
  const Y = 470;
  // the tokens in
  for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) simChip(c, 120 + i * 36, Y - 54 + j * 36, SIM_ROWS[j], { w: 28 });
  simArrow(c, [[300, Y], [340, Y]], { col: SIM_LEAD, lw: 2, head: 8 });
  simBox(c, 352, Y - 95, 230, 190, { title: 'DECODER' });
  simArrow(c, [[590, Y], [630, Y]], { col: SIM_LEAD, lw: 2, head: 8 });
  // stretched back, stage by stage: each stage longer and finer
  const stages = [[650, 110, 22], [800, 170, 12], [1010, 220, 6], [1270, 220, 3]];
  stages.forEach(([x, w, step], i) => {
    simWave(c, x, Y, w, 150 + i * 30, { col: P.blue, step, bw: Math.max(1.4, step * .55), seed: 7, env: (u) => .55 + .45 * Math.sin(u * 5 + 1) });
    if (i < 3) simDash(c, x + w + 20, Y - 140, x + w + 20, Y + 140);
  });
  simText(c, '50 / S', 650, 260, { size: 30, weight: 800 });
  simText(c, '32,000 / S', 1490, 260, { size: 30, weight: 800, align: 'right' });
  simArrow(c, [[780, 252], [1290, 252]], { col: P.dash, lw: 2, head: 9 });
  // to the speaker
  const sx = 1380, sy = 720;
  simTile(c, sx - 60, sy - 60, 120, 120, { r: 22 });
  c.fillStyle = P.ink; c.beginPath(); c.moveTo(sx - 32, sy - 12); c.lineTo(sx - 18, sy - 12); c.lineTo(sx, sy - 28); c.lineTo(sx, sy + 28); c.lineTo(sx - 18, sy + 12); c.lineTo(sx - 32, sy + 12); c.closePath(); c.fill();
  c.strokeStyle = P.ink; c.lineWidth = 3; c.lineCap = 'round'; for (const k of [1, 2]) { c.beginPath(); c.arc(sx + 4, sy, 12 * k, -.75, .75); c.stroke(); }
  simLead(c, [[1380, Y + 150], [1390, 600], [1380, 652]]);
}
