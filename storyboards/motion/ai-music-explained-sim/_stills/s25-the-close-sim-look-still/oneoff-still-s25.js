// about: S25 in the Sim look, the callbacks: the crowd that can't tell (97% "?"), Deezer's new uploads more than half AI, The Velvet Sundown tagged AI-generated, and a row of chips pouring out its wave with the comb along all of it: 9 words, 9,000 guesses, 36,000 tokens.
function build(p) {
  const g = new THREE.Group(), sh = simSheet(1600, 900, __draw, { at: [0, 0], order: 20, state: null });
  g.add(sh); g.userData.sh = sh;
  return g;
}
function update(o) { simRedraw(o.userData.sh, { v: 1 }); }
function __draw(c, s) {
  const r = simRng(99);
  // the listeners: almost all a "?"
  simText(c, '97 / 100', 110, 140, { size: 40, weight: 800 });
  const crowd = simCrowd(null, { ellipse: [270, 300, 170, 120], n: 170, gap: 17, seed: 98 });
  crowd.forEach(a => { if (r() < .04) simBlob(c, a.kind, a.x, a.y, a.col, { rot: a.rot, s: .8 }); else simText(c, '?', a.x, a.y + 1, { size: 20, weight: 800, col: '#ABA59A', align: 'center', base: 'middle' }); });
  simDash(c, 500, 110, 500, 470);
  // The Velvet Sundown, tagged
  simTile(c, 560, 120, 400, 300, { r: 20 });
  c.fillStyle = '#EDE8DD'; c.beginPath(); c.arc(760, 210, 50, 0, Math.PI * 2); c.fill(); c.strokeStyle = P.cardLine; c.lineWidth = 2; c.stroke();
  ['blue', 'amber', 'green', 'grey'].forEach((m, j) => { const [f, d] = SIM_COLS[m]; c.fillStyle = f; c.strokeStyle = d; c.lineWidth = 2; simRR(c, 730 + j * 20 - 7, 190, 14, 44, 7); c.fill(); c.stroke(); });
  simText(c, 'THE VELVET SUNDOWN', 760, 300, { size: 24, weight: 800, align: 'center' });
  simTag(c, 'AI-GENERATED', 760, 360, { size: 22, weight: 800, kind: 'red' });
  simDash(c, 1020, 110, 1020, 470);
  // Deezer's new uploads
  simTile(c, 1080, 120, 180, 64, { r: 14, text: 'DEEZER', size: 24 });
  simStat(c, 'NEW UPLOADS MADE BY AI', '50%+', 1080, 250, { size: 64 });
  c.fillStyle = P.slot; simRR(c, 1080, 360, 400, 26, 13); c.fill(); c.fillStyle = P.red; simRR(c, 1080, 360, 212, 26, 13); c.fill();
  c.strokeStyle = P.ink; c.lineWidth = 2; c.beginPath(); c.moveTo(1280, 350); c.lineTo(1280, 396); c.stroke();
  simText(c, 'ON ITS BUSIEST DAYS', 1080, 430, { size: 20, weight: 700, col: P.mute, track: .6 });
  // nine words, 9,000 guesses, 36,000 tokens, and the mark in every second
  for (let j = 0; j < 4; j++) for (let i = 0; i < 7; i++) simChip(c, 130 + i * 36, 590 + j * 36, SIM_ROWS[j], { w: 28 });
  simArrow(c, [[388, 644], [430, 644]], { col: SIM_LEAD, lw: 2, head: 8 });
  simWave(c, 450, 644, 1040, 190, { col: P.blue, step: 4, seed: 6, env: (u) => Math.min(1, u * 30, (1 - u) * 30) * (.55 + .45 * Math.sin(u * 17 + 1)) });
  c.strokeStyle = P.red; c.lineWidth = 2; c.globalAlpha = .75; for (let x = 470; x < 1480; x += 34) { c.beginPath(); c.moveTo(x, 644 - 106); c.lineTo(x, 644 - 120); c.stroke(); } c.globalAlpha = 1;
  [['9', 'WORDS'], ['9,000', 'GUESSES'], ['36,000', 'TOKENS']].forEach(([v, l], i) => { const x = [130, 600, 1080][i]; simText(c, v, x, 800, { size: 40, weight: 800 }); simText(c, l, x + simTextWidth(c, v, 40, 800) + 12, 800, { size: 20, weight: 700, col: P.mute, track: .6 }); });
}
