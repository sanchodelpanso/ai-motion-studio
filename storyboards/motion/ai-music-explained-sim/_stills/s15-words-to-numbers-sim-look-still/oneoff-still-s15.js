// about: S15 in the Sim look: the row of chips waits at an empty slot; the prompt's nine words pass through a language model of their own and come out as nine short columns of numbers.
function build(p) {
  const g = new THREE.Group(), sh = simSheet(1600, 900, __draw, { at: [0, 0], order: 20, state: null });
  g.add(sh); g.userData.sh = sh;
  return g;
}
function update(o) { simRedraw(o.userData.sh, { v: 1 }); }
function __draw(c, s) {
  const words = ['AN', 'EIGHTIES', 'SYNTHPOP', 'SEA', 'SHANTY', 'ABOUT', 'LOSING', 'THE', 'WI-FI'];
  // the nine words in
  words.forEach((w, i) => { simTag(c, w, 220, 150 + i * 50, { size: 21, weight: 700 }); simText(c, String(i + 1), 112, 151 + i * 50, { size: 20, weight: 800, col: P.orange, align: 'center', base: 'middle' }); });
  for (let i = 0; i < 9; i++) simArrow(c, [[300, 150 + i * 50], [360, 150 + i * 50], [420, 350]], { col: P.dash, lw: 1.6, head: 0, upto: 1 });
  simBox(c, 430, 260, 260, 180, { title: 'LANGUAGE', sub: 'MODEL', size: 26 });
  // nine columns of numbers out
  const X0 = 790, CW = 74;
  words.forEach((w, i) => {
    const x = X0 + i * CW;
    simText(c, String(i + 1), x + 28, 168, { size: 22, weight: 800, col: P.orange, align: 'center' });
  });
  for (let i = 0; i < 9; i++) for (let k = 0; k < 7; k++) {
    const v = simRng(i * 31 + k * 7 + 1)(), x = X0 + i * CW, y = 190 + k * 34;
    const a = [238, 235, 229], b = [150, 145, 136], col = `rgb(${a.map((q, j) => Math.round(q + (b[j] - q) * v)).join(',')})`;
    c.fillStyle = col; c.strokeStyle = '#8F8A80'; c.lineWidth = 1.1; simRR(c, x, y, 56, 26, 5); c.fill(); c.stroke();
  }
  simArrow(c, [[700, 350], [770, 350]], { col: SIM_LEAD, lw: 2.2, head: 9 });
  // the music row waits for its steer
  simDash(c, 110, 610, 1490, 610);
  const Y = 740, X1 = 260;
  for (let i = 0; i < 22; i++) simChip(c, X1 + i * 38, Y, 'blue', { w: 28 });
  simChip(c, X1 + 22 * 38, Y, '#FFFFFF', { w: 30, ring: true });
  simText(c, '?', X1 + 22 * 38, Y + 1, { size: 22, weight: 800, col: P.orange, align: 'center', base: 'middle' });
  simArrow(c, [[1100, 440], [1220, 560], [X1 + 22 * 38 + 6, Y - 34]], { col: P.orange, lw: 2.4, head: 10 });
}
