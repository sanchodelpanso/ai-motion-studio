// The five-day standard deviation, worked on a slip: tiles, dots, average, distances, squares, root.
const _sdD = [2, 0, 4, -2, 1], _sdAx = v => -280 + (v + 3) * 70, _sdAY = -165, _sdU = 36;
const _sdL = ['(2 + 0 + 4 − 2 + 1) ÷ 5 = +1', '+1 − 1 + 3 − 3 + 0 = 0', '1 + 1 + 9 + 9 + 0 = 20', '20 ÷ 5 = 4', '√4 = 2'];
function draw(c, p, ch, x) {
  const a = clamp(ch.in || 0); if (a <= 0) return;
  const fo = eio(clamp(ch.fold || 0)), e = eout(a);
  c.save(); c.translate(0, (1 - e) * 30);
  slip(c, 0, 0, 760, 680, { a: clamp(a * 1.6) });
  c.save(); c.globalAlpha *= 1 - fo; c.translate(0, -60 * fo); c.scale(1 - .15 * fo, 1 - .15 * fo);
  const nt = ch.tiles || 0, mean = clamp(ch.mean || 0), dist = eout(clamp(ch.dist || 0)), cn = ch.cancel || 0, sq = eout(clamp(ch.square || 0)), rt = eout(clamp(ch.root || 0)), bd = eout(clamp(ch.band || 0)), nm = clamp(ch.name || 0);
  // the short axis
  if (nt > 0) {
    rule(c, _sdAx(-3), _sdAY, _sdAx(5), _sdAY, { col: P.muted, lw: 1.2 });
    for (let v = -3; v <= 5; v++) { rule(c, _sdAx(v), _sdAY - 5, _sdAx(v), _sdAY + 5, { col: P.muted, lw: 1 }); num(c, v === 0 ? '0' : (v > 0 ? '+' : '−') + Math.abs(v), _sdAx(v), _sdAY + 22, { size: 15, col: P.muted, align: 'center' }); }
    caps(c, 'Five days · return in %', -340, -312, { size: 14, col: P.muted, track: 2.5 });
  }
  // the band of one sigma
  if (bd > 0) { c.save(); c.globalAlpha *= .2 * bd; c.fillStyle = P.cobalt; c.fillRect(_sdAx(-1), _sdAY - 34, _sdAx(3) - _sdAx(-1), 68); c.restore(); rule(c, _sdAx(-1), _sdAY - 34, _sdAx(-1), _sdAY + 34, { col: P.cobalt, lw: 1.5, p: bd }); rule(c, _sdAx(3), _sdAY - 34, _sdAx(3), _sdAY + 34, { col: P.cobalt, lw: 1.5, p: bd }); }
  // tiles and dots
  _sdD.forEach((d, i) => {
    const ta = clamp(nt - i); if (ta <= 0) return;
    const tx = -240 + i * 120, ty = -262;
    c.save(); c.globalAlpha *= ta; c.fillStyle = P.slip; c.fillRect(tx - 46, ty - 22, 92, 44); c.strokeStyle = P.stoneDark; c.lineWidth = 1.4; c.strokeRect(tx - 45.5, ty - 21.5, 91, 43); c.restore();
    num(c, (d > 0 ? '+' : d < 0 ? '−' : '') + Math.abs(d), tx, ty + 1, { size: 26, col: P.stoneDark, align: 'center', a: ta });
    dot(c, _sdAx(d), _sdAY, 8, { fill: P.stoneDark, shadow: false, a: ta });
    // its distance under the tile
    if (dist > 0) { const dd = d - 1; num(c, (dd > 0 ? '+' : dd < 0 ? '−' : '') + Math.abs(dd), tx, ty + 40, { size: 20, col: P.ink, align: 'center', a: dist * (1 - sq) }); }
  });
  // the average mark
  if (mean > 0) { rule(c, _sdAx(1), _sdAY - 40, _sdAx(1), _sdAY + 40, { col: P.cobalt, lw: 3, p: eout(mean) }); caps(c, 'μ = +1', _sdAx(1), _sdAY + 56, { size: 16, col: P.cobalt, align: 'center', track: 1.5, w: 700, a: mean }); }
  // the arrows: from the mark to each dot, each on its own row; cancel slides them onto one row
  if (dist > 0 && sq < 1) {
    const ca = eio(clamp(cn)) * (1 - eio(clamp(cn - 1)));
    _sdD.forEach((d, i) => {
      const dd = d - 1; if (!dd) return;
      const row = _sdAY - 40 - i * 0, y = lerp(_sdAY + 70 + i * 20, _sdAY + 90 + (Math.abs(dd) === 1 ? 0 : 26), ca);
      c.save(); c.globalAlpha *= (1 - sq) * (1 - .55 * ca);
      arrow(c, _sdAx(1), y, _sdAx(1) + (_sdAx(d) - _sdAx(1)) * dist, y, 1, { col: P.ink, lw: 2.4, head: true });
      c.restore();
    });
    if (ca > .5) num(c, '= 0', _sdAx(4.6), _sdAY + 104, { size: 24, col: P.ink, align: 'left', a: (ca - .5) * 2 });
  }
  // the squares in a row, bottom on y 150
  if (sq > 0) {
    let xx = 22; const by = 150;
    _sdD.forEach((d, i) => {
      const s = Math.abs(d - 1) * _sdU * sq, aa = sq * (1 - rt);
      if (aa > 0) {
        c.save(); c.globalAlpha *= aa; c.fillStyle = P.stoneLight; c.globalAlpha *= .55; c.fillRect(xx, by - s, s, s); c.globalAlpha /= .55; c.strokeStyle = P.stoneDark; c.lineWidth = 1.4; c.strokeRect(xx, by - s, s, s); c.restore();
        num(c, String((d - 1) * (d - 1)), xx + Math.max(s, 18) / 2, by + 18, { size: 18, col: P.ink, align: 'center', a: aa });
      }
      xx += Math.abs(d - 1) * _sdU + 18;
    });
  }
  if (rt > 0) {
    const s = 2 * _sdU * 1.6 * rt, x0 = 150, by = 150;
    c.save(); c.globalAlpha *= rt; c.fillStyle = P.stoneLight; c.globalAlpha *= .55; c.fillRect(x0, by - s, s, s); c.globalAlpha /= .55; c.strokeStyle = P.stoneDark; c.lineWidth = 1.4; c.strokeRect(x0, by - s, s, s); c.restore();
    num(c, 'area 4', x0 + s / 2, by - s / 2, { size: 18, col: P.inkSoft, align: 'center', a: rt });
    rule(c, x0, by + 14, x0 + s, by + 14, { col: P.ink, lw: 2, p: rt }); num(c, 'side 2', x0 + s / 2, by + 34, { size: 20, col: P.ink, align: 'center', a: rt });
  }
  // the working, right-aligned at the left
  const nl = ch.lines || 0;
  _sdL.forEach((t, i) => { const la = clamp(nl - i); if (la > 0) num(c, t, -20, -20 + i * 38, { size: 21, col: i === 4 ? P.ink : P.inkSoft, align: 'right', a: la }); });
  // the name
  if (nm > 0) { sym(c, 'σ', -320, 262, { size: 46, col: P.ink, under: P.cobalt, a: nm }); num(c, '= 2%', -284, 250, { size: 36, col: P.ink, align: 'left', a: nm }); caps(c, 'Standard deviation', -120, 250, { size: 20, col: P.cobalt, track: 3.5, w: 700, a: clamp(nm * 2 - .5) }); }
  c.restore();
  c.restore();
}
