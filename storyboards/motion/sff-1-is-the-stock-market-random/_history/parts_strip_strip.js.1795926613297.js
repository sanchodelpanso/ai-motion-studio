// The returns read in order: a band of up/down ticks, emptying from the left as days fall into the bins.
const _stX = i => 170 + i / 2528 * 1260, _HAND = [2, 3, 4, 5], _TX = [440, 640, 840, 1040], _TY = 140, _PX = 20;
const _BIG = (() => { let hi = 0, lo = 0; RET.forEach((r, i) => { if (r > RET[hi]) hi = i; if (r < RET[lo]) lo = i; }); return [hi, lo]; })();
function draw(c, p, ch, x) {
  const vis = clamp(ch.in || 0) * (1 - eio(clamp(ch.out || 0))) * (1 - .7 * eio(clamp(ch.dim || 0))); if (vis <= 0) return;
  const e = eout(clamp(ch.in || 0)), gone = ch.gone || 0, sc = eout(clamp(ch.scale || 0)), bg = eout(clamp(ch.big || 0)), nt = ch.tiles || 0;
  c.save(); c.globalAlpha *= clamp(vis * 2);
  rule(c, 170, 0, 1430, 0, { col: P.muted, lw: 1 });
  if (sc > 0) for (const v of [1, -1]) { c.save(); c.globalAlpha *= sc; c.setLineDash([3, 5]); rule(c, 170, -v * _PX, 1430, -v * _PX, { col: P.faint, lw: 1 }); c.restore(); caps(c, (v > 0 ? '+' : '−') + '1%', 160, -v * _PX, { size: 13, col: P.muted, align: 'right', track: 1, a: sc }); }
  c.strokeStyle = P.stoneDark; c.lineWidth = 1; c.beginPath();
  for (let i = Math.ceil(gone); i < 2528; i++) { const X = _stX(i), h = -RET[i] * _PX * e; c.moveTo(X, 0); c.lineTo(X, h); }
  c.stroke(); c.restore();
  // the two largest days
  if (bg > 0) _BIG.forEach((i, j) => {
    if (gone > i) return;
    const X = _stX(i), Y = -RET[i] * _PX, up = RET[i] > 0, ty = up ? Y - 34 : Y + 34;
    c.save(); c.globalAlpha *= bg * vis; c.strokeStyle = P.ink; c.lineWidth = 1.5; c.beginPath(); c.arc(X, Y, 9, 0, Math.PI * 2); c.stroke(); c.restore();
    caps(c, dateText(i + 1), X + 14, ty - 9, { size: 13, col: P.muted, track: 1.5, a: bg * vis });
    num(c, sgn(RET[i], 2), X + 14, ty + 10, { size: 22, col: P.ink, align: 'left', a: bg * vis });
  });
  // the four tiles under it, each tied to its tick
  _HAND.forEach((i, j) => {
    const ta = clamp(nt - j) * vis; if (ta <= 0 || gone > i) return;
    const tx = _TX[j], ty = _TY, ee = eout(clamp(nt - j));
    c.save(); c.globalAlpha *= ta; c.strokeStyle = P.faint; c.lineWidth = 1; c.beginPath(); c.moveTo(_stX(i), 4); c.lineTo(tx, ty - 55); c.stroke(); c.restore();
    c.save(); c.globalAlpha *= ta; c.translate(0, (1 - ee) * -20); c.fillStyle = P.slip; c.fillRect(tx - 75, ty - 55, 150, 110); c.strokeStyle = P.stoneDark; c.lineWidth = 1.4; c.strokeRect(tx - 74.5, ty - 54.5, 149, 109); c.restore();
    caps(c, dateText(i + 1), tx, ty - 30 + (1 - ee) * -20, { size: 13, col: P.muted, align: 'center', track: 1.5, a: ta });
    num(c, sgn(RET[i], 1), tx, ty + 14 + (1 - ee) * -20, { size: 40, col: P.stoneDark, align: 'center', a: ta });
  });
}
