// The 19 Oct 1987 chart: the day's crimson plunge over a time axis, the band of an ordinary day, the model's verdict; then the sting's S-curve.
const _idX = u => 170 + u * 880, _idY = v => 220 - v * 21;
function _idS(u) { const x = 820 + u * 760, z = (x - 1290) / 95; return [x, 705 - 520 / (1 + Math.exp(-z))]; }
function _idTime(u) { const m = 570 + u * 390, h = Math.floor(m / 60), mm = Math.floor(m % 60); return ((h - 1) % 12 + 1) + ':' + String(mm).padStart(2, '0') + (h >= 12 ? ' PM' : ' AM'); }
function draw(c, p, ch, x) {
  const out = 1 - eio(clamp(ch.out || 0)), lo = 1 - eio(clamp(ch.lineout || 0)), dr = clamp(ch.draw || 0);
  const ax = eout(clamp(ch.axes || 0)) * out, bd = eout(clamp(ch.band || 0)) * out, md = eio(clamp(ch.model || 0));
  if (ax > 0) {
    c.save(); c.globalAlpha *= ax;
    rule(c, 170, _idY(2), 170, _idY(-25), { col: P.muted, lw: 1.2 });
    rule(c, 170, _idY(-25), 1050, _idY(-25), { col: P.muted, lw: 1.2 });
    for (const v of [0, -5, -10, -15, -20, -25]) { rule(c, 162, _idY(v), 170, _idY(v), { col: P.muted, lw: 1.2 }); num(c, v === 0 ? '0%' : sgn(v, 0), 152, _idY(v), { size: 17, col: P.muted }); }
    rule(c, 170, _idY(0), 1050, _idY(0), { col: P.faint, lw: 1 });
    for (const [u, t] of [[0, '9:30 AM'], [1.5 / 6.5, '11 AM'], [3.5 / 6.5, '1 PM'], [5.5 / 6.5, '3 PM'], [1, '4:00 PM']]) { rule(c, _idX(u), _idY(-25), _idX(u), _idY(-25) + 7, { col: P.muted, lw: 1.2 }); caps(c, t, _idX(u), _idY(-25) + 26, { size: 15, col: P.muted, align: 'center', track: 1.5 }); }
    c.restore();
  }
  if (bd > 0) {
    c.save(); c.globalAlpha *= bd;
    const w = 880 * bd;
    c.fillStyle = P.cobalt; c.globalAlpha *= .13 + .1 * md; c.fillRect(170, _idY(1), w, _idY(-1) - _idY(1)); c.globalAlpha /= .13 + .1 * md;
    rule(c, 170, _idY(1), 170 + w, _idY(1), { col: P.cobalt, lw: 1.2 + 1.3 * md }); rule(c, 170, _idY(-1), 170 + w, _idY(-1), { col: P.cobalt, lw: 1.2 + 1.3 * md });
    caps(c, 'A normal day  ±1%', 1050, _idY(1) - 15, { size: 16, col: P.cobalt, align: 'right', track: 2.5, a: 1 - md });
    caps(c, 'The model:  ±1% is normal', 1050, _idY(1) - 15, { size: 17, col: P.cobalt, align: 'right', track: 2.5, w: 700, a: md });
    c.restore();
  }
  // the day's line and its hatching
  const pts = [];
  if (dr > 0 && lo > 0) {
    const n = Math.max(2, Math.round(260 * dr));
    for (let i = 0; i <= n; i++) { const u = dr * i / n; pts.push([_idX(u), _idY(crashAt(u))]); }
    const ha = clamp(ch.hatch || 0) * out * lo;
    if (ha > 0) { c.save(); c.beginPath(); c.rect(170, _idY(-1) + 1, 880, 700); c.clip(); c.beginPath(); c.moveTo(pts[0][0], _idY(0)); for (const q of pts) c.lineTo(q[0], q[1]); c.lineTo(pts.at(-1)[0], _idY(0)); c.closePath(); hatchFill(c, P.crimson, { gap: 12, lw: 3, a: .32 * ha }); c.restore(); }
    c.save(); c.globalAlpha *= lo; c.strokeStyle = P.crimson; c.lineWidth = 3.6; c.lineJoin = 'round'; c.lineCap = 'round';
    c.beginPath(); pts.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.stroke(); c.restore();
  }
  // the live readout: a dot at the tip, the clock and percent large in the right third
  const ro = clamp(ch.readout || 0) * out;
  if (ro > 0 && dr > 0 && pts.length) {
    const tip = pts.at(-1), v = crashAt(dr);
    dot(c, tip[0], tip[1], 5, { fill: P.crimson, shadow: false, a: ro });
    caps(c, _idTime(dr), 1330, 380, { size: 26, col: P.ink, align: 'center', track: 3, w: 600, a: ro });
    num(c, sgn(v, 1), 1330, 456, { size: 88, col: P.crimson, align: 'center', w: 500, a: ro });
    caps(c, 'Dow Jones index', 1330, 522, { size: 15, col: P.muted, align: 'center', track: 3, a: ro });
  }
  // the ring at 4 PM
  const rg = eout(clamp(ch.ring || 0)) * lo, end = [_idX(1), _idY(CRASH)];
  if (rg > 0) {
    const pu = clamp(ch.pulse || 0), pr = 14 + 10 * Math.sin(Math.PI * pu);
    c.save(); c.globalAlpha *= rg; c.strokeStyle = P.crimson; c.lineWidth = 3; c.beginPath(); c.arc(end[0], end[1], pr, 0, Math.PI * 2); c.stroke(); c.restore();
    dot(c, end[0], end[1], 5, { fill: P.crimson, shadow: false, a: rg });
  }
  // ONE DAY: a bracket under the time axis, 9:30 AM to 4:00 PM
  const sp = eio(clamp(ch.span || 0)) * out;
  if (sp > 0) { const y = 806, xm = (_idX(0) + _idX(1)) / 2, hw = (_idX(1) - _idX(0)) / 2 * sp; rule(c, xm - hw, y, xm + hw, y, { col: P.ivoryDim, lw: 1.6 }); rule(c, xm - hw, y - 10, xm - hw, y, { col: P.ivoryDim, lw: 1.6 }); rule(c, xm + hw, y - 10, xm + hw, y, { col: P.ivoryDim, lw: 1.6 }); caps(c, 'One day', xm, y + 28, { size: 22, col: P.ivory, align: 'center', track: 4, w: 700, a: sp }); }
  // the one big figure, inside the chart under the falling line
  const bg = clamp(ch.big || 0) * out;
  if (bg > 0) num(c, sgn(-22.6 * eout(clamp(bg * 1.6)), 1), 640, 640, { size: 116, col: P.crimson, align: 'center', w: 500, a: clamp(bg * 12) });
  // the dimension line from the band down to the ring, and the verdict beside it
  const co = eout(clamp(ch.callout || 0)) * out, vd = ch.verdict || 0;
  if (co > 0) {
    const xx = 1050, y0 = _idY(-1), y1 = end[1] - 16;
    rule(c, xx - 10, y0, xx + 10, y0, { col: P.ink, lw: 1.4 });
    rule(c, xx, y0, xx, y0 + (y1 - y0) * co, { col: P.ink, lw: 1.4 });
    if (co >= .999) rule(c, xx - 10, y1, xx + 10, y1, { col: P.ink, lw: 1.4 });
  }
  if (vd > 0) {
    const va = clamp(vd) * out;
    rule(c, 1050, 448, 1070, 448, { col: P.ink, lw: 1.4, p: va });
    caps(c, 'Expected once in:', 1082, 448, { size: 21, col: P.cobalt, track: 2.5, w: 700, a: va });
    serif(c, 'longer than', 1082, 500, { size: 48, col: P.ink, w: 600, a: clamp(vd - 1) * out });
    serif(c, 'the universe', 1082, 556, { size: 48, col: P.ink, w: 600, a: clamp(vd - 1) * out });
  }
  // the sting's S-curve, drawn on from the floor
  const cv = clamp(ch.curve || 0);
  if (cv > 0) {
    c.save(); c.strokeStyle = P.cobalt; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath();
    const n = Math.max(2, Math.round(160 * cv)); for (let i = 0; i <= n; i++) { const q = _idS(cv * i / n); i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); }
    c.stroke(); c.restore();
  }
}
