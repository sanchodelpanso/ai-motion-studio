// about: S02 in the Sim look: two speaker tiles, A and B, play into a field of 9,000 listeners; 97 of every 100 have turned to a grey "?", a few stay lit.
function build(p) {
  const g = new THREE.Group(), sh = simSheet(1600, 900, __draw, { at: [0, 0], order: 20, state: null });
  g.add(sh); g.userData.sh = sh;
  return g;
}
function update(o) { simRedraw(o.userData.sh, { v: 1 }); }
function __speaker(c, x, y, letter) {
  simTile(c, x - 62, y - 62, 124, 124, { r: 22 });
  c.fillStyle = P.ink; c.beginPath(); c.moveTo(x - 34, y - 12); c.lineTo(x - 20, y - 12); c.lineTo(x - 2, y - 28); c.lineTo(x - 2, y + 28); c.lineTo(x - 20, y + 12); c.lineTo(x - 34, y + 12); c.closePath(); c.fill();
  c.strokeStyle = P.ink; c.lineWidth = 3; c.lineCap = 'round';
  for (const k of [1, 2]) { c.beginPath(); c.arc(x + 2, y, 12 * k, -.75, .75); c.stroke(); }
  simText(c, letter, x + 44, y - 36, { size: 22, weight: 800, align: 'center', base: 'middle' });
}
function __draw(c, s) {
  // the two songs: one is made by AI, nobody says which
  __speaker(c, 620, 190, 'A');
  __speaker(c, 860, 190, 'B');
  simText(c, '?', 740, 192, { size: 40, weight: 800, col: P.mute, align: 'center', base: 'middle' });
  for (const [x, d] of [[620, -1], [860, 1]]) for (const k of [1, 2, 3]) { c.strokeStyle = 'rgba(95,91,84,0.35)'; c.lineWidth = 2; c.beginPath(); c.arc(x, 262, 30 + k * 26, Math.PI * .25 + d * .1, Math.PI * .75 + d * .1); c.stroke(); }
  // the listeners: 9,000 of them, almost all now a "?"
  simText(c, '9,000', 110, 150, { size: 34, weight: 800 });
  simText(c, 'LISTENERS', 110, 180, { size: 20, weight: 700, col: P.mute, track: .6 });
  simText(c, '97 / 100', 1490, 170, { size: 84, weight: 800, align: 'right' });
  const qw = simTextWidth(c, '97 / 100', 84, 800);
  simText(c, '?', 1490 - qw - 30, 166, { size: 72, weight: 800, col: P.greyD, align: 'right' });
  const list = simCrowd(null, { rect: [110, 360, 1380, 430], n: 1300, gap: 17, seed: 9, dots: .5 });
  const r = simRng(31);
  list.forEach(a => {
    if (r() < .03) simBlob(c, a.kind, a.x, a.y, a.col, { rot: a.rot, s: .8 });
    else simText(c, '?', a.x, a.y + 1, { size: 21, weight: 800, col: '#ABA59A', align: 'center', base: 'middle' });
  });
}
