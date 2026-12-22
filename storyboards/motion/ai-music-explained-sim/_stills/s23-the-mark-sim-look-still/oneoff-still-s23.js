// about: S23 in the Sim look: the song as its spectrum, low to high; a comb of tiny red spikes at evenly spaced frequencies, a ruler showing the gaps are equal; Deezer's research paper, "A Fourier Explanation of AI-music Artifacts".
function build(p) {
  const g = new THREE.Group(), sh = simSheet(1600, 900, __draw, { at: [0, 0], order: 20, state: null });
  g.add(sh); g.userData.sh = sh;
  return g;
}
function update(o) { simRedraw(o.userData.sh, { v: 1 }); }
function __draw(c, s) {
  const X = 130, W = 1000, B = 600, r = simRng(80);
  // the spectrum: loud lows, quiet highs
  const lvl = (u) => 330 * Math.exp(-u * 2.6) + 40 + 18 * Math.sin(u * 40) * Math.exp(-u * 1.5);
  c.fillStyle = 'rgba(78,127,186,0.22)'; c.strokeStyle = P.blue; c.lineWidth = 2.4;
  c.beginPath(); c.moveTo(X, B);
  for (let px = 0; px <= W; px += 3) c.lineTo(X + px, B - lvl(px / W) - r() * 10);
  c.lineTo(X + W, B); c.closePath(); c.fill(); c.stroke();
  c.strokeStyle = P.ink; c.lineWidth = 2; c.beginPath(); c.moveTo(X, B); c.lineTo(X + W + 20, B); c.stroke();
  simText(c, 'LOW', X, B + 36, { size: 20, weight: 700, col: P.mute, track: .6 });
  simText(c, 'HIGH', X + W, B + 36, { size: 20, weight: 700, col: P.mute, align: 'right', track: .6 });
  simText(c, 'FREQUENCY', X + W / 2, B + 36, { size: 20, weight: 700, col: P.mute, align: 'center', track: .6 });
  // the comb: tiny spikes, evenly spaced
  const gap = 90;
  c.strokeStyle = P.red; c.lineWidth = 3; c.lineCap = 'round';
  for (let x = X + 80; x < X + W; x += gap) { const top = B - lvl((x - X) / W) - 46; c.beginPath(); c.moveTo(x, top + 34); c.lineTo(x, top); c.stroke(); c.fillStyle = P.red; c.beginPath(); c.arc(x, top, 4, 0, Math.PI * 2); c.fill(); }
  // the ruler: every gap the same
  const ry = 130;
  c.strokeStyle = SIM_LEAD; c.lineWidth = 1.8;
  for (let x = X + 80; x < X + W; x += gap) { c.beginPath(); c.moveTo(x, ry - 10); c.lineTo(x, ry + 10); c.stroke(); c.save(); c.setLineDash([3, 5]); c.strokeStyle = 'rgba(214,113,106,0.6)'; c.beginPath(); c.moveTo(x, ry + 14); c.lineTo(x, B - lvl((x - X) / W) - 54); c.stroke(); c.restore(); }
  c.beginPath(); c.moveTo(X + 80, ry); c.lineTo(X + 80 + gap * Math.floor((W - 81) / gap), ry); c.stroke();
  for (let x = X + 80; x + gap < X + W; x += gap) simText(c, '=', x + gap / 2, ry - 16, { size: 22, weight: 800, col: P.redInk, align: 'center' });
  // the paper
  simTile(c, 1230, 140, 260, 90, { r: 16, text: 'DEEZER', size: 30 });
  simDoc(c, 1230, 260, 260, 320, { caption: 'ISMIR 2025', title: ['A Fourier', 'Explanation of', 'AI-music', 'Artifacts'], titleSize: 24, lines: 4 });
  simTag(c, 'AI-MADE SONG', X + 560, B - 70, { size: 22, weight: 800, kind: 'red' });
}
