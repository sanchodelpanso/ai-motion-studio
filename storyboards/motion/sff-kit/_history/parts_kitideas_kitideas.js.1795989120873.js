// A concept sheet: four other pictures for "the pushes stop being independent, they line up" (episode 1, SC 09),
// each as an ordinary day beside the crash day. Sketches for choosing one, not finished staging.
function _iCell(c, x, y, letter, title, line) {
  serif(c, letter, x, y + 30, { size: 46, w: 800, col: P.cobalt });
  serif(c, title, x + 52, y + 22, { size: 27, w: 700 });
  caps(c, line, x + 54, y + 54, { size: 12.5, col: P.inkSoft, track: 2 });
  caps(c, 'An ordinary day', x + 185, y + 96, { size: 12, col: P.muted, align: 'center', track: 2.4 });
  caps(c, 'The crash day', x + 565, y + 96, { size: 12, col: P.crimson, align: 'center', track: 2.4 });
  rule(c, x + 375, y + 86, x + 375, y + 388, { col: P.faint });
}
function _iTotal(c, x, y, text, crash) { num(c, text, x, y, { size: 26, col: crash ? P.crimson : P.ink, align: 'center', w: 700 }); }
// A: a day is twenty flips. A coin never knows the last flip; on the crash day each coin copies the one before it.
function _iCoins(c, x, y) {
  _iCell(c, x, y, 'A', 'The coins start to copy', 'A coin never knows the last flip. People do.');
  const faces = [0, 1, 1, 0, 1, 0, 0, 1, 0, 0];
  for (let s = 0; s < 2; s++) for (let i = 0; i < 10; i++) {
    const cx = x + (s ? 430 : 50) + (i % 5) * 68, cy = y + 170 + Math.floor(i / 5) * 84, tails = s ? true : !!faces[i];
    coin3(c, cx, cy, 27, { turn: tails ? .5 : 0 });
    num(c, tails ? '−' : '+', cx, cy + 43, { size: 17, col: tails ? P.crimson : P.cobalt, align: 'center', w: 700 });
    // on the crash day each coin looks at the one before it: a small hook from neighbour to neighbour
    if (s && i % 5) { c.save(); c.strokeStyle = P.crimson; c.lineWidth = 1.8; c.beginPath(); c.arc(cx - 34, cy - 30, 16, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); c.beginPath(); c.moveTo(cx - 20, cy - 37); c.lineTo(cx - 19, cy - 47); c.lineTo(cx - 29, cy - 43); c.closePath(); c.fillStyle = P.crimson; c.fill(); c.restore(); }
  }
  _iTotal(c, x + 185, y + 362, '6 up · 4 down  =  +0.2%', false); _iTotal(c, x + 565, y + 362, '0 up · 10 down  =  −22.6%', true);
}
// B: the model's own machine. Every nail is a coin; on the crash day every nail tips the same way.
function _iNails(c, x, y) {
  _iCell(c, x, y, 'B', 'Every nail tips one way', 'The board that made the bell, with its nails in step.');
  for (let s = 0; s < 2; s++) {
    const ox = x + (s ? 610 : 185), oy = y + 128, rows = 6, pitch = 40, gap = 34, pts = [[ox, oy - 22]]; let xi = 0;
    for (let r = 0; r < rows; r++) for (let i = 0; i <= r; i++) peg3(c, ox + (i - r / 2) * pitch, oy + r * gap, .85);
    const tips = s ? [-1, -1, -1, -1, -1, -1] : [1, -1, -1, 1, 1, -1];
    for (let r = 0; r < rows; r++) { pts.push([ox + xi * pitch, oy + r * gap - 12]); xi += tips[r] * .5; pts.push([ox + xi * pitch, oy + r * gap + 12]); }
    const end = [ox + xi * pitch, oy + rows * gap + 28]; pts.push(end);
    linePath(c, pts, { col: s ? P.crimson : P.cobalt, lw: 3, dash: [7, 6] });
    // the bins under the board, and where the ball lands
    for (let b = 0; b <= rows; b++) { const bx = ox + (b - rows / 2) * pitch; rule(c, bx - pitch / 2, oy + rows * gap + 42, bx + pitch / 2, oy + rows * gap + 42, { col: P.inkSoft, lw: 1.5 }); }
    ball3(c, end[0], end[1], 11, s ? 'crimson' : 'cobalt');
    if (s) caps(c, 'off the edge', end[0] - 4, end[1] + 44, { size: 11, col: P.crimson, align: 'center', track: 1.6 });
  }
  _iTotal(c, x + 185, y + 362, 'left, right, right …  lands mid', false); _iTotal(c, x + 565, y + 362, 'left, left, left …', true);
}
// C: dominoes. Standing apart, one falls and nothing follows; standing in a row, one takes all the rest.
function _iDomino(c, x, y, lean, col) {
  // an upright tile seen leaning back: its face, its near edge and its shade; `lean` 0 standing … 1 lying to the left
  c.save(); c.translate(x, y);
  const h = 46, w = 13, a = -lean * 1.45;
  c.save(); c.globalAlpha *= .28; c.fillStyle = 'rgb(52,44,34)'; c.filter = 'blur(2px)'; c.beginPath(); c.moveTo(-w / 2, 0); c.lineTo(w / 2, 0); c.lineTo(w / 2 + (38 - 30 * lean), 30 - 10 * lean); c.lineTo(-w / 2 + (38 - 30 * lean), 30 - 10 * lean); c.closePath(); c.fill(); c.restore();
  c.rotate(a); c.fillStyle = col; c.fillRect(-w / 2, -h, w, h); c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(-w / 2, -h, 3, h); c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(w / 2 - 3, -h, 3, h);
  c.restore();
}
function _iDominoes(c, x, y) {
  _iCell(c, x, y, 'C', 'Dominoes in a row', 'Apart, one falls alone. In a row, one takes them all.');
  const spots = [[60, 190], [120, 250], [200, 180], [270, 260], [330, 200], [90, 320], [180, 330], [300, 330], [230, 250]];
  spots.forEach((p, i) => _iDomino(c, x + p[0], y + p[1], i === 2 || i === 6 ? 1 : 0, i === 2 || i === 6 ? P.stoneDark : P.stone));
  for (let i = 0; i < 13; i++) _iDomino(c, x + 700 - i * 22, y + 270, clamp(1.15 - i * .11), i < 9 ? P.crimson : P.stone);
  rule(c, x + 410, y + 290, x + 730, y + 290, { col: P.inkSoft, lw: 1.5 });
  _iTotal(c, x + 185, y + 362, 'two fall, nothing spreads', false); _iTotal(c, x + 565, y + 362, 'one falls, all fall', true);
}
// D: pendulums. Out of step their pulls cancel; in step they add into one swing.
function _iSwing(c, x, y) {
  _iCell(c, x, y, 'D', 'Pendulums fall into step', 'Out of step the pulls cancel. In step they add.');
  for (let s = 0; s < 2; s++) {
    const ox = x + (s ? 410 : 30), oy = y + 122, n = 8, len = 96, tone = s ? 'crimson' : 'stone'; let sum = 0;
    rule(c, ox, oy, ox + 310, oy, { col: P.ink, lw: 3 });
    for (let i = 0; i < n; i++) {
      const px = ox + 22 + i * 38, ang = s ? -.62 : [.5, -.35, .1, -.55, .42, -.12, .3, -.4][i], bx = px + Math.sin(ang) * len, by = oy + Math.cos(ang) * len; sum += Math.sin(ang);
      rule(c, px, oy, bx, by, { col: P.inkSoft, lw: 1.5 }); ball3(c, bx, by, 12, tone);
    }
    // their total pull as one bar from the middle
    const mx = ox + 155, by2 = oy + 178, wbar = sum * 26;
    rule(c, ox, by2, ox + 310, by2, { col: P.faint }); rule(c, mx, by2 - 12, mx, by2 + 12, { col: P.ink, lw: 1.5 });
    c.fillStyle = s ? P.crimson : P.stone; c.fillRect(Math.min(mx, mx + wbar), by2 - 8, Math.abs(wbar), 16);
    caps(c, 'Total pull', ox, by2 - 22, { size: 11, col: P.muted, track: 2 });
  }
  _iTotal(c, x + 185, y + 362, 'pulls cancel', false); _iTotal(c, x + 565, y + 362, 'one big swing', true);
}
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  c.save(); c.globalAlpha *= a; c.translate(-W / 2, -H / 2);
  serif(c, 'Four other pictures for "the pushes line up"', 40, 44, { size: 30, w: 800 });
  caps(c, 'Sketches to choose from · each: an ordinary day beside the crash day', 42, 76, { size: 12, col: P.inkSoft, track: 2.6 });
  _iCoins(c, 30, 96); _iNails(c, 820, 96); _iDominoes(c, 30, 496); _iSwing(c, 820, 496);
  rule(c, 800, 104, 800, 884, { col: P.slipEdge }); rule(c, 30, 494, 1570, 494, { col: P.slipEdge });
  c.restore();
}
