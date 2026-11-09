function _pc(keys, fb) {
  if (typeof P !== 'undefined' && P) {
    for (const k of keys) if (P[k]) return P[k];
  }
  return fb;
}

function _cloud(c, x, y, s, fill, lw) {
  c.beginPath();
  c.moveTo(x - 46 * s, y + 14 * s);
  c.arc(x - 30 * s, y + 2 * s, 18 * s, Math.PI * 0.75, Math.PI * 1.6);
  c.arc(x - 2 * s, y - 10 * s, 24 * s, Math.PI * 1.1, Math.PI * 1.95);
  c.arc(x + 28 * s, y + 2 * s, 18 * s, Math.PI * 1.4, Math.PI * 0.25);
  c.lineTo(x - 46 * s, y + 20 * s);
  c.closePath();
  inkFill(c, fill, lw);
}

function draw(c, p, ch, x) {
  const vin = (ch && typeof ch.in === 'number') ? ch.in : 1;
  if (vin <= 0) return;

  const WALL = _pc(['wall', 'peach'], '#f8cfb6');
  const CREAM = _pc(['cream', 'paper', 'tagFill'], '#fff3dc');
  const SKY = _pc(['sky', 'skyBlue'], '#bfe4f3');
  const FLOOR = _pc(['floor', 'wood'], '#dca674');
  const FLOOR2 = _pc(['floorDark', 'woodDark'], '#c88e5d');
  const TEAL = _pc(['teal', 'rug'], '#8ed4c7');
  const SHELF = _pc(['shelf', 'woodLight', 'floor', 'wood'], '#e7b58c');
  const T1 = _pc(['accent'], '#f39a4b');
  const T2 = _pc(['checked'], '#9bd68b');
  const T3 = _pc(['madeup'], '#b79be6');
  const T4 = _pc(['clue'], '#6fd6ee');

  const lw = lineW(1);

  c.save();
  c.globalAlpha *= clamp(vin, 0, 1);
  c.translate(-800, -450);
  c.lineJoin = 'round';
  c.lineCap = 'round';

  // wall
  c.beginPath();
  c.rect(-4, -4, 1608, 628);
  inkFill(c, WALL, 0);

  // round-cornered pane showing sky, upper right
  const gx = 1060, gy = 100, gw = 300, gh = 270;
  c.beginPath();
  rr(c, gx - 18, gy - 18, gw + 36, gh + 36, 52);
  inkFill(c, CREAM, lw);
  c.beginPath();
  rr(c, gx, gy, gw, gh, 38);
  inkFill(c, SKY, lw);
  c.save();
  c.beginPath();
  rr(c, gx, gy, gw, gh, 38);
  c.clip();
  _cloud(c, gx + 80, gy + 80, 0.9, CREAM, lw * 0.8);
  _cloud(c, gx + 220, gy + 170, 0.75, CREAM, lw * 0.8);
  c.restore();
  // frame bars
  c.beginPath();
  rr(c, gx + gw / 2 - 7, gy, 14, gh, 6);
  inkFill(c, CREAM, lw);
  c.beginPath();
  rr(c, gx, gy + gh / 2 - 7, gw, 14, 6);
  inkFill(c, CREAM, lw);
  // sill
  c.beginPath();
  rr(c, gx - 34, gy + gh + 14, gw + 68, 22, 11);
  inkFill(c, CREAM, lw);

  // faint low toy shelf at the left
  c.save();
  c.globalAlpha *= 0.5;
  const sx = 80, sy = 430, sw = 250, sh = 190;
  c.beginPath();
  rr(c, sx, sy, sw, sh, 18);
  inkFill(c, SHELF, lw);
  c.beginPath();
  rr(c, sx + 16, sy + 18, sw - 32, 70, 10);
  inkFill(c, WALL, lw * 0.8);
  c.beginPath();
  rr(c, sx + 16, sy + 104, sw - 32, 70, 10);
  inkFill(c, WALL, lw * 0.8);
  // toys: blocks, a ball, a little stack
  c.beginPath(); rr(c, sx + 32, sy + 52, 34, 34, 6); inkFill(c, T1, lw * 0.8);
  c.beginPath(); rr(c, sx + 72, sy + 58, 28, 28, 6); inkFill(c, T4, lw * 0.8);
  c.beginPath(); rr(c, sx + 50, sy + 26, 30, 28, 6); inkFill(c, T2, lw * 0.8);
  c.beginPath(); c.arc(sx + 170, sy + 66, 20, 0, Math.PI * 2); inkFill(c, T3, lw * 0.8);
  c.beginPath(); rr(c, sx + 40, sy + 128, 22, 46, 5); inkFill(c, T2, lw * 0.8);
  c.beginPath(); rr(c, sx + 66, sy + 120, 22, 54, 5); inkFill(c, T1, lw * 0.8);
  c.beginPath(); rr(c, sx + 92, sy + 134, 22, 40, 5); inkFill(c, T3, lw * 0.8);
  c.beginPath(); oval(c, sx + 178, sy + 160, 34, 14, 0); inkFill(c, T4, lw * 0.8);
  c.beginPath(); oval(c, sx + 178, sy + 146, 22, 10, 0); inkFill(c, T1, lw * 0.8);
  c.restore();

  // floor
  c.beginPath();
  c.rect(-4, 620, 1608, 284);
  inkFill(c, FLOOR, 0);
  c.save();
  c.globalAlpha *= 0.45;
  c.strokeStyle = FLOOR2;
  c.lineWidth = lw * 0.9;
  [690, 790].forEach(function (yy) {
    c.beginPath(); c.moveTo(-4, yy); c.lineTo(1604, yy); c.stroke();
  });
  c.restore();

  // skirting board where wall meets floor (y 620)
  c.beginPath();
  c.rect(-10, 602, 1620, 18);
  inkFill(c, CREAM, lw);

  // rug: teal oval with a cream border, centred at 820, 720
  groundShadow(c, 822, 728, 470, 104);
  c.beginPath();
  oval(c, 820, 720, 460, 96, 0);
  inkFill(c, CREAM, lw);
  c.beginPath();
  oval(c, 820, 720, 424, 80, 0);
  inkFill(c, TEAL, lw);
  c.save();
  c.globalAlpha *= 0.7;
  c.beginPath();
  oval(c, 820, 720, 370, 62, 0);
  c.strokeStyle = CREAM;
  c.lineWidth = lw * 1.4;
  c.stroke();
  c.restore();

  c.restore();
}
