// The five-day standard deviation, worked on one slip: tiles, dots, average, distances, squares, root, band.
const _sdD = [2, 0, 4, -2, 1], _sdU = 60, _sdAx = v => (v - 1) * _sdU, _sdAY = -190, _sdCX = i => -380 + i * 190;
const _sdL = ['(2 + 0 + 4 − 2 + 1) ÷ 5 = +1', '+1 − 1 + 3 − 3 + 0 = 0', '1 + 1 + 9 + 9 + 0 = 20', '20 ÷ 5 = 4', '√4 = 2'];
function _sdSgn(v) { return (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v); }
function draw(c, p, ch, x) {
  const a = clamp(ch.in || 0); if (a <= 0) return;
  const fo = eio(clamp(ch.fold || 0)), e = eout(a);
  c.save(); c.translate((1 - e) * 120, 0); c.globalAlpha *= clamp(a * 1.4);
  slip(c, 0, 0, 1080, 740, {});
  c.save(); c.globalAlpha *= 1 - fo;
  const nt = ch.tiles || 0, mean = clamp(ch.mean || 0), dist = eout(clamp(ch.dist || 0)), cn = ch.cancel || 0, sq = eout(clamp(ch.square || 0)), rt = eout(clamp(ch.root || 0)), bd = eout(clamp(ch.band || 0)), nm = clamp(ch.name || 0);
  caps(c, 'Five days · each day’s return in %', -510, -340, { size: 15, col: P.muted, track: 2.5 });
  // the short axis
  if (nt > 0) {
    rule(c, _sdAx(-3) - 20, _sdAY, _sdAx(5) + 20, _sdAY, { col: P.muted, lw: 1.2 });
    for (let v = -3; v <= 5; v++) { rule(c, _sdAx(v), _sdAY - 6, _sdAx(v), _sdAY + 6, { col: P.muted, lw: 1 }); num(c, _sdSgn(v), _sdAx(v), _sdAY - 22, { size: 17, col: P.muted, align: 'center' }); }
  }
  if (bd > 0) { c.save(); c.globalAlpha *= .2 * bd; c.fillStyle = P.cobalt; c.fillRect(_sdAx(-1), _sdAY - 30, _sdAx(3) - _sdAx(-1), 60); c.restore(); rule(c, _sdAx(-1), _sdAY - 30, _sdAx(-1), _sdAY + 30, { col: P.cobalt, lw: 2, p: bd }); rule(c, _sdAx(3), _sdAY - 30, _sdAx(3), _sdAY + 30, { col: P.cobalt, lw: 2, p: bd }); caps(c, '±2', _sdAx(3) + 12, _sdAY - 18, { size: 16, col: P.cobalt, track: 1, w: 700, a: bd }); }
  // tiles over their columns, dots on the axis
  _sdD.forEach((d, i) => {
    const ta = clamp(nt - i); if (ta <= 0) return;
    const tx = _sdCX(i), ty = -290;
    c.save(); c.globalAlpha *= ta; c.fillStyle = P.slip; c.fillRect(tx - 54, ty - 26, 108, 52); c.strokeStyle = P.stoneDark; c.lineWidth = 1.5; c.strokeRect(tx - 53.5, ty - 25.5, 107, 51); c.restore();
    num(c, _sdSgn(d), tx, ty + 1, { size: 32, col: P.stoneDark, align: 'center', a: ta });
    dot(c, _sdAx(d), _sdAY, 9, { fill: P.stoneDark, shadow: false, a: ta });
  });
  if (mean > 0) { rule(c, _sdAx(1), _sdAY - 44, _sdAx(1), 6, { col: P.cobalt, lw: 3, p: eout(mean) }); caps(c, 'average  μ = +1', _sdAx(1) + 10, _sdAY - 52, { size: 17, col: P.cobalt, track: 1.5, w: 700, a: mean }); }
  // each day's distance on its own row; cancel brings the pairs onto one row
  if (dist > 0 && sq < 1) {
    const ca = eio(clamp(cn)) * (1 - eio(clamp(cn - 1)));
    _sdD.forEach((d, i) => {
      const dd = d - 1, rowY = _sdAY + 40 + i * 32, pairY = _sdAY + 70 + (Math.abs(dd) === 1 ? 0 : Math.abs(dd) === 3 ? 44 : 88), y = lerp(rowY, pairY, ca), aa = (1 - sq) * dist;
      if (!dd) { dot(c, _sdAx(1), y, 6, { fill: P.ink, shadow: false, a: aa }); num(c, '0', _sdAx(1) + 14, y, { size: 20, col: P.ink, align: 'left', a: aa }); return; }
      c.save(); c.globalAlpha *= aa; arrow(c, _sdAx(1), y, _sdAx(1) + (_sdAx(d) - _sdAx(1)) * dist, y, 1, { col: P.ink, lw: 2.6, head: true }); c.restore();
      num(c, _sdSgn(dd), _sdAx(d) + (dd > 0 ? 14 : -14), y, { size: 20, col: P.ink, align: dd > 0 ? 'left' : 'right', a: aa * (1 - .6 * ca) });
    });
    if (ca > .4) { num(c, 'they cancel:  = 0', _sdAx(5) + 60, _sdAY + 114, { size: 24, col: P.ink, align: 'left', a: (ca - .4) / .6 * (1 - sq) }); }
  }
  // the squares, each in its column, bottom on y 250
  if (sq > 0) _sdD.forEach((d, i) => {
    const s = Math.abs(d - 1) * _sdU * sq, cx = _sdCX(i), by = 250, aa = sq * (1 - rt);
    if (aa <= 0) return;
    if (s > 0) { c.save(); c.globalAlpha *= aa; c.fillStyle = P.stoneLight; c.globalAlpha *= .5; c.fillRect(cx - s / 2, by - s, s, s); c.globalAlpha /= .5; c.strokeStyle = P.stoneDark; c.lineWidth = 1.6; c.strokeRect(cx - s / 2, by - s, s, s); c.restore(); }
    else dot(c, cx, by - 4, 5, { fill: P.ink, shadow: false, a: aa });
    num(c, String((d - 1) * (d - 1)), cx, by + 26, { size: 26, col: P.ink, align: 'center', a: aa });
  });
  if (rt > 0) {
    const s = 2 * _sdU, x0 = -s / 2, by = 250;
    c.save(); c.globalAlpha *= rt; c.fillStyle = P.stoneLight; c.globalAlpha *= .5; c.fillRect(x0, by - s * rt, s, s * rt); c.globalAlpha /= .5; c.strokeStyle = P.stoneDark; c.lineWidth = 1.6; c.strokeRect(x0, by - s * rt, s, s * rt); c.restore();
    num(c, 'area 4', 0, by - s / 2, { size: 22, col: P.inkSoft, align: 'center', a: rt });
    rule(c, x0, by + 16, x0 + s, by + 16, { col: P.ink, lw: 2.5, p: rt }); num(c, 'side 2', 0, by + 40, { size: 24, col: P.ink, align: 'center', a: rt });
  }
  // one ledger line at a time along the bottom, then the name
  const nl = ch.lines || 0;
  _sdL.forEach((t, i) => { const la = clamp(nl - i) * clamp(i + 2 - nl) * (1 - nm); if (la > 0) num(c, t, 0, 316, { size: 32, col: P.ink, align: 'center', a: la }); });
  if (nm > 0) { sym(c, 'σ', -250, 330, { size: 50, col: P.ink, under: P.cobalt, a: nm }); num(c, '= 2%', -212, 316, { size: 40, col: P.ink, align: 'left', a: nm }); caps(c, 'Standard deviation', -60, 316, { size: 24, col: P.cobalt, track: 4, w: 700, a: clamp(nm * 2 - .5) }); }
  c.restore(); c.restore();
}
