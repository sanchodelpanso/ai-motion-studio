// about: S20 in the Sim look: Universal, Sony and Warner sued Suno in June 2024; Warner has left the labels' side for Suno's, licensing it with BMG and Believe for v6 (Sep 2026), the older versions retired; Universal and Sony stay in court.
function build(p) {
  const g = new THREE.Group(), sh = simSheet(1600, 900, __draw, { at: [0, 0], order: 20, state: null });
  simLoad(sh.userData.sheet, { suno: '/scenes/assets/ai-music/suno-logo.png', umg: '/scenes/assets/ai-music/universal-logo.png', sony: '/scenes/assets/ai-music/sony-logo.svg', wmg: '/scenes/assets/ai-music/warner-logo.png' });
  g.add(sh); g.userData.sh = sh;
  return g;
}
function update(o) { const sh = o.userData.sh; simRedraw(sh, { n: simLoaded(sh.userData.sheet), v: 2 }); }
function __draw(c, s, sh) {
  // the labels' side
  simText(c, 'THE LABELS', 260, 160, { size: 22, weight: 800, col: P.mute, align: 'center', track: .8 });
  simTile(c, 180, 190, 160, 140, { r: 18, img: simImg(sh, 'umg'), pad: 14, crop: [82, 118, 236, 114] });
  simTile(c, 180, 350, 160, 140, { r: 18, img: simImg(sh, 'sony'), pad: 12 });
  c.save(); c.strokeStyle = 'rgba(159,153,141,0.8)'; c.lineWidth = 2; c.setLineDash([8, 6]); simRR(c, 180, 510, 160, 140, 18); c.stroke(); c.restore();
  simText(c, 'WARNER', 260, 586, { size: 20, weight: 700, col: '#ABA59A', align: 'center', track: .6 });
  // the complaint, still open between Universal and Sony and Suno
  simDoc(c, 500, 170, 280, 330, { caption: 'JUN 2024', title: ['UMG RECORDINGS', 'v. SUNO, INC.'], titleSize: 22, lines: 7 });
  c.save(); c.strokeStyle = P.red; c.lineWidth = 2.6; c.setLineDash([9, 7]);
  c.beginPath(); c.moveTo(350, 340); c.lineTo(490, 340); c.moveTo(790, 340); c.lineTo(1020, 300); c.stroke(); c.restore();
  simTag(c, 'IN COURT', 640, 550, { size: 24, weight: 800, kind: 'red' });
  // Suno, its new version, the old ones retired
  simDash(c, 920, 130, 920, 800);
  simTile(c, 1040, 180, 170, 170, { r: 34, img: simImg(sh, 'suno'), cover: true, pad: 10 });
  simTag(c, 'V6 · SEP 2026', 1125, 390, { size: 22, weight: 800, kind: 'green' });
  ['V3', 'V4', 'V4.5', 'V5'].forEach((v, i) => { const x = 1250, y = 190 + i * 44; c.save(); c.globalAlpha = .6; simTag(c, v, x + 40, y, { size: 20, weight: 800 }); c.restore(); c.strokeStyle = P.mute; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x + 12, y); c.lineTo(x + 68, y); c.stroke(); });
  simText(c, 'RETIRED', 1340, 370, { size: 20, weight: 700, col: P.mute, track: .6 });
  // licensed: Warner, BMG, Believe feed v6
  simTile(c, 980, 560, 140, 120, { r: 18, img: simImg(sh, 'wmg'), cover: true, pad: 10 });
  simTile(c, 1140, 560, 140, 120, { r: 18, text: 'BMG', size: 30 });
  simTile(c, 1300, 560, 140, 120, { r: 18, text: 'Believe', size: 24 });
  c.strokeStyle = P.greenD; c.lineWidth = 2.4; c.beginPath(); c.moveTo(1050, 548); c.lineTo(1050, 530); c.lineTo(1370, 530); c.lineTo(1370, 548); c.moveTo(1210, 530); c.lineTo(1210, 470); c.stroke();
  simArrow(c, [[1210, 470], [1210, 420]], { col: P.greenD, lw: 2.4, head: 9 });
  simTag(c, 'LICENSED', 1210, 720, { size: 24, weight: 800, kind: 'green' });
  // Warner crossed over
  simArrow(c, [[350, 600], [600, 760], [970, 640]], { col: P.greenD, lw: 2.6, head: 11 });
}
