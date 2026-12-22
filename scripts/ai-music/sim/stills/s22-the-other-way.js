// about: S22 in the Sim look: Stable Audio, the model that made our shanty, starts from pure noise the length of the song and cleans all of it at once, step by step, then the same decoder stretches it back into sound.
function build(p) {
  const g = new THREE.Group(), sh = simSheet(1600, 900, __draw, { at: [0, 0], order: 20, state: null });
  simLoad(sh.userData.sheet, { sa: '/scenes/assets/ai-music/stability-ai-logo.png' });
  g.add(sh); g.userData.sh = sh;
  return g;
}
function update(o) { const sh = o.userData.sh; simRedraw(sh, { n: simLoaded(sh.userData.sheet) }); }
function __draw(c, s, sh) {
  simTile(c, 100, 110, 120, 120, { r: 24, img: simImg(sh, 'sa'), cover: true, pad: 10 });
  simText(c, 'STABLE AUDIO', 244, 182, { size: 28, weight: 800 });
  // four steps, each the whole song: noise to music, everywhere at once
  const X = 300, W = 900, steps = [0, .4, .75, 1];
  steps.forEach((k, i) => {
    const y = 320 + i * 150, r = simRng(70 + i);
    simText(c, ['STEP 1', 'STEP 20', 'STEP 40', 'STEP 50'][i], X - 30, y + 7, { size: 20, weight: 700, col: P.mute, align: 'right', track: .6 });
    for (let px = 0; px < W; px += 4) {
      const u = px / W, clean = (.55 + .45 * Math.sin(u * 17 + 1)) * Math.min(1, u * 30, (1 - u) * 30) * (.45 + .55 * r());
      const a = (clean * k + (r() * .9) * (1 - k)) * 55;
      c.fillStyle = k === 1 ? P.blue : `rgba(${Math.round(150 - 72 * k)},${Math.round(146 - 19 * k)},${Math.round(138 + 48 * k)},1)`;
      simRR(c, X + px, y - a, 2.2, a * 2, 1.1); c.fill();
    }
    if (i < 3) simArrow(c, [[X + W / 2, y + 62], [X + W / 2, y + 88]], { col: P.dash, lw: 2, head: 7 });
  });
  // then the same decoder
  simArrow(c, [[X + W + 16, 770], [1250, 770]], { col: SIM_LEAD, lw: 2, head: 8 });
  simBox(c, 1262, 680, 230, 180, { title: 'DECODER' });
}
