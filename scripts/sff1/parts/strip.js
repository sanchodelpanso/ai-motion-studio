// The returns read in order: a band of up/down ticks, emptying from the left as days fall into the bins.
const _stX = i => 170 + i / 2528 * 1260, _HAND = [2, 3, 4, 5], _TX = [470, 690, 910, 1130], _TY = 180, _PX = 20;
const _BIG = (() => { let hi = 0, lo = 0; RET.forEach((r, i) => { if (r > RET[hi]) hi = i; if (r < RET[lo]) lo = i; }); return [hi, lo]; })();
function draw(c, p, ch, x) {
  const PXS = p.px || _PX, TYS = p.tileDy || _TY, LDY = p.labelDy || 38;
  const vis = clamp(ch.in || 0) * (1 - eio(clamp(ch.out || 0))); if (vis <= 0) return;
  const tv = 1 - .75 * eio(clamp(ch.dim || 0)), left = clamp((2528 - (ch.gone || 0)) / 60);
  const e = eout(clamp(ch.in || 0)), gone = ch.gone || 0, sc = eout(clamp(ch.scale || 0)), bg = eout(clamp(ch.big || 0)), nt = ch.tiles || 0;
  c.save(); c.globalAlpha *= clamp(vis * 2) * tv * left;
  rule(c, 170, 0, 1430, 0, { col: P.muted, lw: 1 });
  if (sc > 0) for (const v of [1, -1]) { c.save(); c.globalAlpha *= sc; c.setLineDash([3, 5]); rule(c, 170, -v * PXS, 1430, -v * PXS, { col: P.faint, lw: 1 }); c.restore(); caps(c, (v > 0 ? '+' : '−') + '1%', 160, -v * PXS, { size: 13, col: P.muted, align: 'right', track: 1, a: sc }); }
  c.strokeStyle = P.stoneDark; c.lineWidth = p.lw || 1; c.beginPath();
  const sw = clamp(ch.in || 0) * 1.25;
  for (let i = Math.ceil(gone); i < 2528; i++) { const f = eout(clamp((sw - i / 2528 * .25 * 4) * 4)); if (f <= 0) break; const X = _stX(i), h = -RET[i] * PXS * f; c.moveTo(X, 0); c.lineTo(X, h); }
  c.stroke(); c.restore();
  if (nt > 0 && gone < 3) { const a4 = clamp(nt) * vis * clamp(3 - gone); c.save(); c.globalAlpha *= a4; c.strokeStyle = P.ink; c.lineWidth = 1.4; c.strokeRect(_stX(2) - 5, -30, _stX(5) - _stX(2) + 10, 60); c.restore(); caps(c, 'These four days', p.labelDy ? 170 : _stX(5) + 14, -LDY, { size: p.labelDy ? 17 : 13, col: P.ink, track: 1.5, a: a4 }); }
  // the two largest days
  if (bg > 0) _BIG.forEach((i, j) => {
    if (gone > i) return;
    const X = _stX(i), Y = -RET[i] * PXS, up = RET[i] > 0, ty = up ? Y - 34 : Y + 34;
    c.save(); c.globalAlpha *= bg * vis; c.strokeStyle = P.ink; c.lineWidth = 1.5; c.beginPath(); c.arc(X, Y, 9, 0, Math.PI * 2); c.stroke(); c.restore();
    caps(c, dateText(i + 1), X + 14, ty - 9, { size: 13, col: P.muted, track: 1.5, a: bg * vis });
    num(c, sgn(RET[i], 2), X + 14, ty + 10, { size: 22, col: P.ink, align: 'left', a: bg * vis });
  });
  // the four tiles under it, landing one by one
  _HAND.forEach((i, j) => {
    const ta = clamp(nt - j) * vis; if (ta <= 0 || gone > i) return;
    const tx = _TX[j], ty = TYS, ee = eout(clamp(nt - j)), dy = (1 - ee) * -24;
    c.save(); c.globalAlpha *= ta; c.translate(0, dy); c.fillStyle = P.slip; c.fillRect(tx - 100, ty - 75, 200, 150); c.strokeStyle = P.stoneDark; c.lineWidth = 1.5; c.strokeRect(tx - 99.5, ty - 74.5, 199, 149); c.restore();
    caps(c, dateText(i + 1), tx, ty - 42 + dy, { size: 15, col: P.muted, align: 'center', track: 2, a: ta });
    num(c, sgn(RET[i], 1), tx, ty + 14 + dy, { size: 50, col: P.stoneDark, align: 'center', a: ta });
  });
}
