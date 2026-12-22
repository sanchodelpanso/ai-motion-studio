// about: S07 in the Sim look: three model cards (OpenAI Jukebox 2020, Google MusicLM 2023, Meta MusicGen 2023), MusicGen opened; the ribbon flows into its CODEC at 32,000 numbers a second, and one second comes out cut into 50 slices.
function build(p) {
  const g = new THREE.Group(), sh = simSheet(1600, 900, __draw, { at: [0, 0], order: 20, state: null });
  simLoad(sh.userData.sheet, { openai: '/scenes/assets/ai-music/openai-logo.svg', google: '/scenes/assets/ai-music/google-logo.svg', meta: '/scenes/assets/ai-music/meta-logo.svg' });
  g.add(sh); g.userData.sh = sh;
  return g;
}
function update(o) { const sh = o.userData.sh; simRedraw(sh, { n: simLoaded(sh.userData.sheet) }); }
function __draw(c, s, sh) {
  const r = simRng(16);
  // three models, one after another
  const cards = [['openai', 'JUKEBOX', '2020'], ['google', 'MUSICLM', '2023'], ['meta', 'MUSICGEN', '2023']];
  cards.forEach(([logo, name, year], i) => {
    const x = 250 + i * 390, y = 110;
    simTile(c, x, y, 330, 150, { r: 18 });
    const im = simImg(sh, logo);
    if (im) { const h = 34, w = Math.min(150, im.width / im.height * h); c.drawImage(im, x + 24, y + 26, w, w / (im.width / im.height)); }
    simText(c, name, x + 24, y + 112, { size: 26, weight: 800 });
    simText(c, year, x + 306, y + 112, { size: 22, weight: 700, col: P.mute, align: 'right' });
    if (i < 2) simArrow(c, [[x + 340, y + 75], [x + 380, y + 75]], { col: P.dash, lw: 2, head: 7 });
  });
  c.save(); c.strokeStyle = P.orange; c.lineWidth = 2.6; c.setLineDash([10, 7]); simRR(c, 250 + 2 * 390 - 10, 100, 350, 170, 24); c.stroke(); c.restore();
  simTag(c, 'OPEN', 250 + 2 * 390 + 165, 300, { size: 20, weight: 700, kind: 'orange' });
  c.save(); c.strokeStyle = 'rgba(232,146,58,0.75)'; c.lineWidth = 2; c.setLineDash([7, 6]); c.beginPath(); c.moveTo(1195, 322); c.bezierCurveTo(1195, 400, 680, 380, 680, 470); c.stroke(); c.restore();
  // the ribbon of numbers into the codec
  simText(c, '32,000 / S', 110, 520, { size: 26, weight: 800 });
  for (let i = 0; i < 520; i++) { const u = i / 519, x = 110 + u * 440, y = 600 + Math.sin(u * 40) * 10 * Math.sin(u * 5 + 1) + (r() - .5) * 8; c.fillStyle = '#9A958B'; c.beginPath(); c.arc(x, y, 1.7, 0, Math.PI * 2); c.fill(); }
  simBox(c, 570, 490, 230, 220, { title: 'CODEC', icon: (k, x, y) => { k.strokeStyle = P.ink; k.lineWidth = 3; k.lineCap = 'round'; for (const d of [-1, 1]) { k.beginPath(); k.moveTo(x + d * 34, y - 14); k.lineTo(x + d * 12, y); k.lineTo(x + d * 34, y + 14); k.stroke(); } } });
  simArrow(c, [[806, 600], [846, 600]], { col: SIM_LEAD, lw: 2, head: 8 });
  // one second of it, cut into 50 slices
  const wx = 860, ww = 620;
  simWave(c, wx, 600, ww, 190, { style: 'line', col: P.blue, lw: 2.4, freq: 9, seed: 2, env: (u) => .75 + .25 * Math.sin(u * 7) });
  c.strokeStyle = 'rgba(31,31,31,0.32)'; c.lineWidth = 1.2;
  for (let k = 0; k <= 50; k++) { const x = wx + ww * k / 50; c.beginPath(); c.moveTo(x, 500); c.lineTo(x, 700); c.stroke(); }
  c.strokeStyle = SIM_LEAD; c.lineWidth = 1.8; c.beginPath(); c.moveTo(wx, 744); c.lineTo(wx, 756); c.lineTo(wx + ww, 756); c.lineTo(wx + ww, 744); c.stroke();
  simText(c, '1 SECOND', wx + ww / 2, 790, { size: 21, weight: 700, col: P.mute, align: 'center', track: .6 });
  simTag(c, '50 SLICES', wx + ww - 78, 470, { size: 21, weight: 700 });
}
