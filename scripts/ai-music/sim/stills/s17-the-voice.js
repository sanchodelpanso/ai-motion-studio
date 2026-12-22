// about: S17 in the Sim look: Suno's open speech model Bark: a typed line flies in as a paper plane and a row of voice chips comes out; below, a sung line sits over its voice chips, word by word.
function build(p) {
  const g = new THREE.Group(), sh = simSheet(1600, 900, __draw, { at: [0, 0], order: 20, state: null });
  simLoad(sh.userData.sheet, { suno: '/scenes/assets/ai-music/suno-logo.png' });
  g.add(sh); g.userData.sh = sh;
  return g;
}
function update(o) { const sh = o.userData.sh; simRedraw(sh, { n: simLoaded(sh.userData.sheet) }); }
function __draw(c, s, sh) {
  const r = simRng(27);
  // a typed line
  simTile(c, 100, 250, 380, 110, { r: 16 });
  simText(c, 'HELLO, IS ANYONE', 124, 296, { size: 24, weight: 700 });
  simText(c, 'OUT THERE?', 124, 330, { size: 24, weight: 700 });
  c.fillStyle = P.ink; c.fillRect(124 + simTextWidth(c, 'OUT THERE?', 24, 700) + 4, 310, 3, 26);
  simPlane(c, 540, 300, 0, { s: 1.4 });
  simArrow(c, [[575, 305], [640, 305]], { col: P.dash, lw: 2, head: 8 });
  // Bark, Suno's open speech model
  simBox(c, 660, 210, 270, 190, { title: 'BARK', size: 32 });
  simTile(c, 880, 160, 90, 90, { r: 18, img: simImg(sh, 'suno'), cover: true, pad: 8 });
  simArrow(c, [[938, 305], [990, 305]], { col: SIM_LEAD, lw: 2, head: 8 });
  // the voice, as tokens
  for (let j = 0; j < 4; j++) for (let i = 0; i < 12; i++) simChip(c, 1020 + i * 38, 250 + j * 38, SIM_ROWS[j], { w: 28 });
  simText(c, 'A VOICE, AS TOKENS', 1020 - 14, 200, { size: 20, weight: 700, col: P.mute, track: .6 });
  simDash(c, 110, 500, 1490, 500);
  // a sung line over its chips
  const sung = [['OH,', 2], ['THE', 2], ['SIGNAL', 4], ['IS', 2], ['GONE', 4], ['TONIGHT', 5]];
  let x = 170;
  sung.forEach(([w, n], k) => {
    const wd = n * 36;
    simText(c, w, x + wd / 2 - 18, 640, { size: 26, weight: 800, align: 'center' });
    c.strokeStyle = P.dash; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x - 14, 662); c.lineTo(x + wd - 22, 662); c.stroke();
    for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) simChip(c, x + i * 36, 700 + j * 32, SIM_ROWS[j], { w: 24, a: .9 });
    x += wd + 30;
  });
  simText(c, '♪', 110, 646, { size: 34, weight: 700, col: P.orange });
}
