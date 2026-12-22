// about: S05 in the Sim look: our song's waveform with a magnifier ring; in the zoom, single measurements as dots on stems (44,100 a second); the whole song as a ribbon of dots, 7,938,000 numbers.
function build(p) {
  const g = new THREE.Group(), sh = simSheet(1600, 900, __draw, { at: [0, 0], order: 20, state: null });
  g.add(sh); g.userData.sh = sh;
  return g;
}
function update(o) { simRedraw(o.userData.sh, { v: 1 }); }
function __draw(c, s) {
  const r = simRng(14);
  // the song, as a wave
  simWave(c, 110, 190, 1380, 140, { col: P.blue, step: 4, seed: 6, env: (u) => Math.min(1, u * 30, (1 - u) * 30) * (.55 + .45 * Math.sin(u * 17 + 1)) });
  // the magnifier on one spot of it
  const mx = 470, my = 190;
  simReticle(c, mx, my, 34, { lw: 2.6 });
  c.strokeStyle = 'rgba(232,146,58,0.7)'; c.lineWidth = 1.8; c.setLineDash([6, 5]);
  c.beginPath(); c.moveTo(mx - 30, my + 26); c.lineTo(140, 330); c.moveTo(mx + 30, my + 26); c.lineTo(900, 330); c.stroke(); c.setLineDash([]);
  simTile(c, 120, 330, 800, 380, { r: 22 });
  simStems(c, 170, 540, 700, 30, { amp: 130, freq: 1.15, s: .95 });
  simTag(c, '44,100 / S', 820, 372, { size: 22, weight: 800, kind: 'orange' });
  // every measurement is a number: the whole song in a row
  simText(c, '7,938,000', 1210, 560, { size: 72, weight: 800, align: 'center' });
  simText(c, 'NUMBERS', 1210, 600, { size: 21, weight: 700, col: P.mute, align: 'center', track: .6 });
  c.strokeStyle = SIM_LEAD; c.lineWidth = 1.8; c.beginPath(); c.moveTo(120, 764); c.lineTo(120, 754); c.lineTo(1490, 754); c.lineTo(1490, 764); c.moveTo(1210, 754); c.lineTo(1210, 626); c.stroke();
  for (let i = 0; i < 1500; i++) {
    const u = i / 1499, x = 120 + u * 1370, y = 790 + Math.sin(u * 61) * 9 * Math.sin(u * 7 + 1) + (r() - .5) * 8;
    c.fillStyle = '#9A958B'; c.beginPath(); c.arc(x, y, 1.6, 0, Math.PI * 2); c.fill();
  }
}
