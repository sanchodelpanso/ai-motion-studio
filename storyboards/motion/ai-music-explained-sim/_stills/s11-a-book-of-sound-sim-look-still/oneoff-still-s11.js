// about: S11 in the Sim look: the rows of chips fold into an open book, lines of tokens like lines of text; 32,000 numbers a second became 200 tokens a second, and the whole song is 36,000 tokens.
function build(p) {
  const g = new THREE.Group(), sh = simSheet(1600, 900, __draw, { at: [0, 0], order: 20, state: null });
  g.add(sh); g.userData.sh = sh;
  return g;
}
function update(o) { simRedraw(o.userData.sh, { v: 1 }); }
function __draw(c, s) {
  const r = simRng(21);
  // the rate, before and after
  simText(c, '32,000 / S', 110, 210, { size: 30, weight: 800, col: P.mute });
  c.strokeStyle = P.red; c.lineWidth = 3; c.beginPath(); c.moveTo(104, 200); c.lineTo(110 + simTextWidth(c, '32,000 / S', 30, 800) + 6, 200); c.stroke();
  simText(c, '200 / S', 110, 272, { size: 54, weight: 800 });
  // the rows streaming in
  for (let j = 0; j < 4; j++) for (let i = 0; i < 9; i++) { const x = 110 + i * 40, y = 430 + j * 44; simChip(c, x, y, SIM_ROWS[j], { w: 28, a: .35 + .65 * (i / 8) }); }
  simArrow(c, [[480, 496], [585, 496]], { col: SIM_LEAD, lw: 2.2, head: 9 });
  // the book: two pages, lines of tokens
  const bx = 620, by = 170, pw = 400, ph = 590;
  for (const k of [0, 1]) {
    const x = bx + k * pw;
    c.fillStyle = '#FFFFFF'; c.strokeStyle = '#C9C3B7'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(x, by + 10); c.quadraticCurveTo(x + pw / 2, by - (k ? -6 : 6) - 6, x + pw, by + 10); c.lineTo(x + pw, by + ph); c.quadraticCurveTo(x + pw / 2, by + ph - 14, x, by + ph); c.closePath(); c.fill(); c.stroke();
    for (let line = 0; line < 15; line++) {
      const y = by + 54 + line * 35, n = line % 5 === 4 ? 6 + Math.floor(r() * 4) : 11;
      for (let i = 0; i < n; i++) simChip(c, x + 40 + i * 30, y, SIM_ROWS[line % 4], { w: 20 });
    }
  }
  c.strokeStyle = '#BDB7AB'; c.lineWidth = 2; c.beginPath(); c.moveTo(bx + pw, by + 4); c.lineTo(bx + pw, by + ph + 4); c.stroke();
  // how long it is
  simText(c, '36,000', 110, 700, { size: 54, weight: 800 });
  simText(c, 'TOKENS · THE WHOLE SONG', 110, 738, { size: 20, weight: 700, col: P.mute, track: .6 });
}
