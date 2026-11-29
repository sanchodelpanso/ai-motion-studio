// The returns read in order: a strip of up/down ticks, emptying from the left as days fall into the bins.
const _stX = i => 170 + i / 2528 * 1260, _stY = 150, _HAND = [2, 3, 4, 5];
function _stTileX(j) { return 260 + j * 150; }
function draw(c, p, ch, x) {
  const vis = clamp(ch.in || 0) * (1 - eio(clamp(ch.out || 0))); if (vis <= 0) return;
  const e = eio(clamp(ch.in || 0)), gone = ch.gone || 0, tl = clamp(ch.tiles || 0);
  c.save(); c.globalAlpha *= clamp(vis * 2);
  rule(c, 170, _stY, 1430, _stY, { col: P.faint, lw: 1, p: e });
  c.strokeStyle = P.stoneDark; c.lineWidth = 1; c.beginPath();
  for (let i = Math.ceil(gone); i < 2528; i++) {
    if (tl > 0 && _HAND.includes(i)) continue;
    const X = _stX(i), r = RET[i], y0 = lerp(760 - (DOW[i] - 600) / 2200 * 560, _stY, e);
    c.moveTo(X, y0); c.lineTo(X, y0 - r * 13 * e);
  }
  c.stroke(); c.restore();
  // the four hand days as tiles, while they wait their turn
  if (tl > 0) _HAND.forEach((i, j) => {
    if (gone > i) return;
    const tx = _stTileX(j), ty = _stY + 50, aa = eout(tl) * vis;
    c.save(); c.globalAlpha *= aa; c.strokeStyle = P.faint; c.lineWidth = 1; c.beginPath(); c.moveTo(_stX(i), _stY); c.lineTo(tx, ty - 22); c.stroke(); c.restore();
    c.save(); c.globalAlpha *= aa; c.fillStyle = P.slip; c.fillRect(tx - 54, ty - 20, 108, 40); c.strokeStyle = P.stoneDark; c.lineWidth = 1.4; c.strokeRect(tx - 53.5, ty - 19.5, 107, 39); c.restore();
    num(c, sgn(RET[i], 1), tx, ty + 1, { size: 22, col: P.stoneDark, align: 'center', a: aa });
  });
}
