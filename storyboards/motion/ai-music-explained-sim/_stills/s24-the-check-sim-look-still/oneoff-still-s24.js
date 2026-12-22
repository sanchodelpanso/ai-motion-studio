// about: S24 in the Sim look: a scan passes over a floor of songs; behind it the AI-made ones have turned red and pour out like the reference's rejects; Suno's and Udio's tracks carry the comb; the check is right more than 99 times in 100.
function build(p) {
  const g = new THREE.Group(), sh = simSheet(1600, 900, __draw, { at: [0, 0], order: 20, state: null });
  simLoad(sh.userData.sheet, { suno: '/scenes/assets/ai-music/suno-logo.png', udio: '/scenes/assets/ai-music/udio-logo.png' });
  g.add(sh); g.userData.sh = sh;
  return g;
}
function update(o) { const sh = o.userData.sh; simRedraw(sh, { n: simLoaded(sh.userData.sheet) }); }
function __comb(c, x, y, w, col = P.red) { c.strokeStyle = col; c.lineWidth = 3.2; c.lineCap = 'round'; for (let i = 0; i < 5; i++) { const px = x + i * w / 4; c.beginPath(); c.moveTo(px, y); c.lineTo(px, y - 28); c.stroke(); } c.beginPath(); c.moveTo(x - 3, y); c.lineTo(x + w + 3, y); c.stroke(); }
function __draw(c, s, sh) {
  const scan = 700, r = simRng(90);
  // the floor of songs; behind the scan the AI-made ones are red
  const songs = simCrowd(null, { rect: [110, 160, 880, 440], n: 400, gap: 22, seed: 91, cols: { blue: .34, green: .3, amber: .24, grey: .12 } });
  const ai = new Set(); songs.forEach((a, i) => { if (r() < .42) ai.add(i); });
  songs.forEach((a, i) => {
    if (a.x < scan && ai.has(i)) { if (r() < .55) return; simBlob(c, a.kind, a.x, a.y, 'red', { rot: a.rot }); }
    else simBlob(c, a.kind, a.x, a.y, a.col, { rot: a.rot, a: a.x < scan ? 1 : .9 });
  });
  // the scan
  c.fillStyle = 'rgba(232,146,58,0.12)'; c.fillRect(scan - 40, 140, 40, 480);
  c.save(); c.strokeStyle = P.orange; c.lineWidth = 3; c.setLineDash([10, 7]); c.beginPath(); c.moveTo(scan, 130); c.lineTo(scan, 630); c.stroke(); c.restore();
  simArrow(c, [[scan + 10, 120], [scan + 70, 120]], { col: P.orange, lw: 2.4, head: 9 });
  // the flagged pour out
  for (let k = 0; k < 4; k++) simStream(c, [[260 + k * 110, 600], [300 + k * 80, 700], [520 + k * 20, 790]], { n: 9, spread: 14, seed: 95 + k, cols: { red: 1 }, kind: 'dot', trail: 7 });
  simTag(c, 'AI-MADE', 790, 740, { size: 22, weight: 800, kind: 'red' });
  simLead(c, [[725, 744], [680, 760], [640, 760]], { col: P.redLine });
  // the check, and who it catches
  simDash(c, 1040, 140, 1040, 800);
  simText(c, '99%', 1100, 300, { size: 84, weight: 800 });
  simText(c, 'CAUGHT', 1104, 340, { size: 22, weight: 700, col: P.mute, track: .6 });
  for (const [k, logo] of [[0, 'suno'], [1, 'udio']]) {
    const x = 1100 + k * 200, y = 420;
    simTile(c, x, y, 150, 150, { r: 30, img: simImg(sh, logo), cover: true, pad: 10 });
    __comb(c, x + 35, y + 220, 80);
  }
  simText(c, 'THE MARK, FOUND', 1100, 700, { size: 22, weight: 700, col: P.redInk, track: .6 });
}
