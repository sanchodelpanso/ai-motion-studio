// about: S12 in the Sim look: above, ChatGPT writing a sentence one word at a time, the next word an empty slot; below, the same trick on music: the TRANSFORMER reads the row of chips and gives odds for all 2,048 entries over the empty slot, a few tall.
function build(p) {
  const g = new THREE.Group(), sh = simSheet(1600, 900, __draw, { at: [0, 0], order: 20, state: null });
  simLoad(sh.userData.sheet, { gpt: '/scenes/assets/ai-music/openai-mark.svg' });
  g.add(sh); g.userData.sh = sh;
  return g;
}
function update(o) { const sh = o.userData.sh; simRedraw(sh, { n: simLoaded(sh.userData.sheet), v: 2 }); }
function __draw(c, s, sh) {
  const r = simRng(22);
  // text: a sentence, one word at a time
  simLabel(c, 'TEXT', 110, 150, { size: 22, col: P.mute });
  simTile(c, 110, 176, 120, 120, { r: 24, img: simImg(sh, 'gpt'), pad: 24 });
  simText(c, 'CHATGPT', 170, 326, { size: 20, weight: 700, col: P.mute, align: 'center', track: .6 });
  const words = ['THE', 'SHIP', 'LOST', 'ITS', 'SIGNAL'];
  let x = 290;
  words.forEach((w) => { const tw = simTextWidth(c, w, 26, 700); simTag(c, w, x + tw / 2 + 15, 236, { size: 26, weight: 700 }); x += tw + 48; });
  c.save(); c.strokeStyle = P.orange; c.lineWidth = 2.4; c.setLineDash([7, 5]); simRR(c, x, 212, 104, 48, 10); c.stroke(); c.restore();
  simText(c, '?', x + 52, 237, { size: 26, weight: 800, col: P.orange, align: 'center', base: 'middle' });
  simDash(c, 110, 390, 1490, 390);
  // music: the same trick
  simLabel(c, 'MUSIC', 110, 440, { size: 22, col: P.mute });
  const Y = 770, X0 = 140, N = 16, STEP = 38, sx = X0 + N * STEP;
  for (let i = 0; i < N; i++) simChip(c, X0 + i * STEP, Y, 'blue', { w: 30 });
  simChip(c, sx, Y, '#FFFFFF', { w: 32, ring: true });
  simText(c, '?', sx, Y + 1, { size: 22, weight: 800, col: P.orange, align: 'center', base: 'middle' });
  // odds for every entry, over the empty slot
  const n = 130, bw = 2.6, gap = 1.4, W = n * (bw + gap) - gap, bx = sx - W / 2, base = Y - 56;
  const vals = Array.from({ length: n }, (_, i) => Math.pow(r(), 7) * .42 + ({ 61: .96, 22: .58, 100: .44, 118: .3 }[i] ?? 0));
  simBars(c, bx, base, 230, vals, { bw, gap });
  c.strokeStyle = P.dash; c.lineWidth = 1.4; c.beginPath(); c.moveTo(bx - 6, base + 1); c.lineTo(bx + W + 6, base + 1); c.stroke();
  simText(c, '2,048', sx, 486, { size: 46, weight: 800, align: 'right' });
  simText(c, 'ODDS', sx + 14, 486, { size: 21, weight: 700, col: P.mute, track: .6 });
  // the transformer reads the row and writes the odds
  simBox(c, 1150, 560, 300, 140, { title: 'TRANSFORMER' });
  simArrow(c, [[sx + 30, Y], [1050, Y + 10], [1220, 708]], { col: SIM_LEAD, lw: 2, head: 9 });
  simArrow(c, [[1150, 600], [1060, 560], [bx + W + 16, 600]], { col: SIM_LEAD, lw: 2, head: 9 });
}
