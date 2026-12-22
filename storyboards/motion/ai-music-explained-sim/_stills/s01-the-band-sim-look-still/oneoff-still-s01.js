// about: S01 in the Sim look: a crowd of listeners streams into The Velvet Sundown's artist tile (987,412 monthly listeners); its bio is struck in red, and red arrows run from the Suno tile into every track.
function build(p) {
  const g = new THREE.Group(), sh = simSheet(1600, 900, __draw, { at: [0, 0], order: 20, state: null });
  simLoad(sh.userData.sheet, { suno: '/scenes/assets/ai-music/suno-logo.png' });
  g.add(sh); g.userData.sh = sh;
  return g;
}
function update(o) { const sh = o.userData.sh; simRedraw(sh, { n: simLoaded(sh.userData.sheet) }); }
function __draw(c, s, sh) {
  // the listeners
  simText(c, '987,412', 96, 150, { size: 46, weight: 800 });
  simText(c, 'MONTHLY LISTENERS', 98, 182, { size: 21, weight: 700, col: P.mute, track: .6 });
  simCrowd(c, { ellipse: [300, 520, 200, 265], n: 330, gap: 22, seed: 4 });
  simDash(c, 615, 130, 615, 790);
  // streaming into the tracks
  for (let k = 0; k < 4; k++) simStream(c, [[470, 430 + k * 60], [600, 450 + k * 55], [716, 510 + k * 58]], { n: 5, spread: 9, seed: 20 + k, from: .05, to: .92 });
  // the artist tile
  simTile(c, 700, 232, 380, 520, { r: 22 });
  simText(c, 'ARTIST · SPOTIFY', 890, 272, { size: 20, weight: 600, col: P.mute, align: 'center', track: .6 });
  c.fillStyle = '#EDE8DD'; c.beginPath(); c.arc(890, 350, 62, 0, Math.PI * 2); c.fill(); c.strokeStyle = P.cardLine; c.lineWidth = 2; c.stroke();
  ['blue', 'amber', 'green', 'grey'].forEach((m, j) => { const [f, d] = SIM_COLS[m]; c.fillStyle = f; c.strokeStyle = d; c.lineWidth = 2; simRR(c, 853 + j * 25 - 9, 326, 18, 54, 9); c.fill(); c.stroke(); });
  simText(c, 'THE VELVET SUNDOWN', 890, 452, { size: 26, weight: 800, align: 'center' });
  c.strokeStyle = P.rule; c.lineWidth = 1.5; c.beginPath(); c.moveTo(720, 474); c.lineTo(1060, 474); c.stroke();
  const plays = ['306K', '217K', '168K', '128K', '99K', '69K'];
  for (let k = 0; k < 6; k++) {
    const y = 490 + k * 42, py = y + 17;
    simSlot(c, 722, y, 336, 34, { r: 9, fill: P.redFill, line: P.redLine });
    simText(c, String(k + 1), 742, py + 1, { size: 20, weight: 700, col: P.redInk, align: 'center', base: 'middle' });
    c.fillStyle = P.redInk; c.beginPath(); c.moveTo(760, py - 7); c.lineTo(771, py); c.lineTo(760, py + 7); c.closePath(); c.fill();
    c.globalAlpha = .55; c.fillStyle = P.redLine; simRR(c, 784, py - 4, [150, 112, 172, 96, 132, 120][k], 8, 4); c.fill(); c.globalAlpha = 1;
    simText(c, plays[k], 1044, py + 1, { size: 20, weight: 600, col: P.redInk, align: 'right', base: 'middle' });
  }
  // the bio, struck through
  const L1 = '“YES, WE ARE A REAL BAND &', L2 = 'WE NEVER USE AI #NEVERAI”';
  const [bx, by, bw, bh, pad, lh] = simTag(c, [L1, L2], 890, 140, { size: 21, weight: 600, kind: 'neutral' });
  simTag(c, 'BIO', bx - 34, 140, { size: 17, weight: 700, pad: 7 });
  c.strokeStyle = P.red; c.lineWidth = 3.4; c.lineCap = 'round';
  [L1, L2].forEach((t, i) => { const w = simTextWidth(c, t, 21, 600), yy = by + pad * .6 + lh * (i + .5) + 1; c.beginPath(); c.moveTo(890 - w / 2 - 6, yy); c.lineTo(890 + w / 2 + 6, yy); c.stroke(); });
  simLead(c, [[890, by + bh + 4], [890, 228]], { col: P.redLine });
  // where the songs come from
  simDash(c, 1165, 130, 1165, 790);
  simTile(c, 1262, 392, 150, 150, { r: 30, img: simImg(sh, 'suno'), cover: true, pad: 12 });
  simTag(c, 'SUNO', 1337, 578, { size: 21, weight: 700, kind: 'red' });
  for (let k = 0; k < 6; k++) { const ty = 430 + k * 17, ey = 507 + k * 42; simArrow(c, [[1258, ty], [1160, (ty + ey) / 2 - 10], [1066, ey]], { col: P.red, lw: 2.4, head: 9 }); }
  simStat(c, 'AI-MADE SONGS', '26 / 26', 1262, 660, { size: 44, col: P.redInk, lcol: P.redInk });
}
