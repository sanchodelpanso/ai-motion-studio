// about: S04 in the Sim look: the prompt box with its nine words numbered 1-9; paper planes fly from it to the music model's tile, and three minutes of waveform come out.
function build(p) {
  const g = new THREE.Group(), sh = simSheet(1600, 900, __draw, { at: [0, 0], order: 20, state: null });
  g.add(sh); g.userData.sh = sh;
  return g;
}
function update(o) { simRedraw(o.userData.sh, { v: 2 }); }
function __draw(c, s) {
  const words = [['AN', 'EIGHTIES', 'SYNTHPOP'], ['SEA', 'SHANTY', 'ABOUT'], ['LOSING', 'THE', 'WI-FI']];
  // the prompt: nine words, each numbered
  simText(c, '9', 104, 200, { size: 54, weight: 800 });
  simText(c, 'WORDS IN', 146, 200, { size: 22, weight: 700, col: P.mute, track: .6 });
  simTile(c, 96, 230, 520, 470, { r: 24 });
  let n = 1;
  words.forEach((row, j) => {
    let x = 130; const y = 340 + j * 130;
    for (const w of row) {
      const tw = simTextWidth(c, w, 26, 700);
      const [bx, , bw] = simTag(c, w, x + tw / 2 + 16, y, { size: 26, weight: 700 });
      simText(c, String(n++), bx + bw / 2, y - 42, { size: 22, weight: 800, col: P.orange, align: 'center' });
      x = bx + bw + 14;
    }
  });
  // the words fly to the music model
  for (let k = 0; k < 5; k++) { const u = .1 + k * .19, [x, y, an] = simAlong([[636, 470], [720, 380], [800, 465]], u); simPlane(c, x, y + (k % 2 ? 18 : -16), an, { s: 1.3 }); }
  simTile(c, 820, 380, 180, 180, { r: 30 });
  c.save(); c.strokeStyle = P.blue; c.lineWidth = 4; c.lineCap = 'round';
  for (let i = 0; i < 5; i++) { const x = 870 + i * 20, h = [22, 42, 58, 38, 20][i]; c.beginPath(); c.moveTo(x, 470 - h); c.lineTo(x, 470 + h); c.stroke(); }
  c.restore();
  // three minutes of song out
  simArrow(c, [[1012, 470], [1050, 470]], { col: SIM_LEAD, lw: 2.2, head: 9 });
  simWave(c, 1066, 470, 424, 360, { col: P.blue, step: 4, seed: 6, env: (u) => Math.min(1, u * 14, (1 - u) * 14) * (.55 + .45 * Math.sin(u * 17 + 1)) });
  simText(c, '3:00', 1490, 200, { size: 54, weight: 800, align: 'right' });
  simText(c, 'OUT', 1490 - simTextWidth(c, '3:00', 54, 800) - 14, 200, { size: 22, weight: 700, col: P.mute, align: 'right', track: .6 });
  c.strokeStyle = P.dash; c.lineWidth = 1.6; c.beginPath(); c.moveTo(1066, 690); c.lineTo(1490, 690); c.stroke();
  ['0:00', '1:00', '2:00', '3:00'].forEach((t, i) => { const x = 1066 + i * 424 / 3; c.beginPath(); c.moveTo(x, 684); c.lineTo(x, 696); c.stroke(); simText(c, t, x, 726, { size: 20, weight: 600, col: P.mute, align: 'center' }); });
}
