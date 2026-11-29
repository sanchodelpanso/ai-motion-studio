// The 19 Oct 1987 chart: the day's crimson plunge over a time axis, the A NORMAL DAY band, and its morph into the sting's S-curve.
const _idX = u => 170 + u * 880, _idY = v => 220 - v * 21;
// the sting's S-curve: param u along it, rising over the floor on the right
function _idS(u) { const x = 820 + u * 760, z = (x - 1290) / 95; return [x, 705 - 520 / (1 + Math.exp(-z))]; }
function _idTime(u) { const m = 570 + u * 390, h = Math.floor(m / 60), mm = Math.round(m % 60); return ((h - 1) % 12 + 1) + ':' + String(mm).padStart(2, '0') + (h >= 12 ? ' PM' : ' AM'); }
function draw(c, p, ch, x) {
  const out = 1 - eio(clamp(ch.out || 0)), mo = eio(clamp(ch.morph || 0)), dr = clamp(ch.draw || 0);
  const ax = eout(clamp(ch.axes || 0)) * out, bd = eout(clamp(ch.band || 0)) * out;
  // axes: percent on the left, time along the bottom
  if (ax > 0) {
    c.save(); c.globalAlpha *= ax;
    rule(c, 170, _idY(2), 170, _idY(-25), { col: P.muted, lw: 1.2 });
    rule(c, 170, _idY(-25), 1050, _idY(-25), { col: P.muted, lw: 1.2 });
    for (const v of [0, -5, -10, -15, -20, -25]) { rule(c, 162, _idY(v), 170, _idY(v), { col: P.muted, lw: 1.2 }); num(c, v === 0 ? '0%' : sgn(v, 0), 152, _idY(v), { size: 16, col: P.muted }); }
    rule(c, 170, _idY(0), 1050, _idY(0), { col: P.faint, lw: 1 });
    for (const [u, t] of [[0, '9:30 AM'], [1.5 / 6.5, '11 AM'], [3.5 / 6.5, '1 PM'], [5.5 / 6.5, '3 PM'], [1, '4:00 PM']]) { rule(c, _idX(u), _idY(-25), _idX(u), _idY(-25) + 7, { col: P.muted, lw: 1.2 }); caps(c, t, _idX(u), _idY(-25) + 26, { size: 15, col: P.muted, align: 'center', track: 1.5 }); }
    c.restore();
  }
  // the band of an ordinary day
  if (bd > 0) {
    c.save(); c.globalAlpha *= bd;
    const w = 880 * bd;
    c.fillStyle = P.cobalt; c.globalAlpha *= .13; c.fillRect(170, _idY(1), w, _idY(-1) - _idY(1)); c.globalAlpha /= .13;
    rule(c, 170, _idY(1), 170 + w, _idY(1), { col: P.cobalt, lw: 1.2 }); rule(c, 170, _idY(-1), 170 + w, _idY(-1), { col: P.cobalt, lw: 1.2 });
    caps(c, 'A normal day  ±1%', 1050, _idY(1) - 15, { size: 16, col: P.cobalt, align: 'right', track: 2.5 });
    c.restore();
  }
  if (dr <= 0 && mo <= 0) return;
  // the line's points, the day's path blended into the S-curve
  const n = 260, pts = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n; if (u > dr + 1e-9 && mo <= 0) break;
    const a = [_idX(u), _idY(crashAt(u))], b = _idS(u);
    pts.push([lerp(a[0], b[0], mo), lerp(a[1], b[1], mo)]);
  }
  if (dr < 1 && mo <= 0 && pts.length) { const a = [_idX(dr), _idY(crashAt(dr))]; pts.push(a); }
  // hatching between zero and the line
  const ha = clamp(ch.hatch || 0) * out * (1 - mo);
  if (ha > 0 && pts.length > 1) {
    c.save(); c.beginPath(); c.moveTo(pts[0][0], _idY(0)); for (const q of pts) c.lineTo(q[0], q[1]); c.lineTo(pts.at(-1)[0], _idY(0)); c.closePath();
    hatchFill(c, P.crimson, { gap: 12, lw: 3, a: .32 * ha }); c.restore();
  }
  c.save(); c.strokeStyle = mo > 0 ? mixc(P.crimson, P.cobalt, mo) : P.crimson; c.lineWidth = lerp(3.6, 4, mo); c.lineJoin = 'round'; c.lineCap = 'round';
  c.beginPath(); pts.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.stroke(); c.restore();
  // the live readout at the tip
  const ro = clamp(ch.readout || 0) * out * (1 - clamp(ch.ring || 0));
  if (ro > 0 && dr > 0 && dr < 1.0001) {
    const tip = pts.at(-1), v = crashAt(dr);
    c.save(); c.globalAlpha *= ro;
    dot(c, tip[0], tip[1], 5, { fill: P.crimson, shadow: false });
    caps(c, _idTime(dr), tip[0] + 16, tip[1] - 30, { size: 14, col: P.muted, track: 1.5 });
    num(c, sgn(v, 1), tip[0] + 16, tip[1] - 8, { size: 26, col: P.crimson, align: 'left', w: 500 });
    c.restore();
  }
  // the ring at 4 PM and its figure
  const rg = eout(clamp(ch.ring || 0)) * (1 - mo), end = [_idX(1), _idY(CRASH)];
  if (rg > 0) {
    const pu = clamp(ch.pulse || 0), pr = 14 + 10 * Math.sin(Math.PI * pu);
    c.save(); c.strokeStyle = P.crimson; c.lineWidth = 3; c.beginPath(); c.arc(end[0], end[1], pr * rg, 0, Math.PI * 2); c.stroke(); c.restore();
    dot(c, end[0], end[1], 5, { fill: P.crimson, shadow: false });
    num(c, '−22.6%', end[0] - 18, end[1] + 46, { size: 44, col: P.crimson, align: 'right', w: 500, a: rg * out });
  }
  // the dimension line: from the band of an ordinary day down to the ring
  const co = eout(clamp(ch.callout || 0)) * out;
  if (co > 0) {
    const xx = 1090, y0 = _idY(-1), y1 = end[1];
    c.save(); c.globalAlpha *= co;
    rule(c, xx - 10, y0, xx + 10, y0, { col: P.ink, lw: 1.2 }); rule(c, xx - 10, y1, xx + 10, y1, { col: P.ink, lw: 1.2 });
    rule(c, xx, y0, xx, y0 + (y1 - y0) * co, { col: P.ink, lw: 1.2 });
    rule(c, 1050, y0, xx - 12, y0, { col: P.faint, lw: 1 });
    caps(c, 'Expected once in:', xx + 26, (y0 + y1) / 2 - 26, { size: 16, col: P.muted, track: 2.5 });
    serif(c, 'longer than the universe', xx + 26, (y0 + y1) / 2 + 12, { size: 34, col: P.ink, w: 600 });
    c.restore();
  }
}
