// One day's return made of many small pushes: independent, they cancel; lined up, they drive the day far into the left tail.
const _lAx = v => 1380 + v * 44, _lY = 600;
const _lDirN = (N, i) => ((i * (N === 12 ? 5 : 7)) % N) < N / 2 ? -1 : 1;
const _lRightN = N => { const o = []; for (let i = 0; i < N; i++) if (_lDirN(N, i) > 0) o.push(i); return o.sort((a, b) => hash(93, a) - hash(93, b)); };
function draw(c, p, ch, x) {
  const ink = P.ink, mut = P.muted, cr = P.crimson, ay = _lY, wy = eout(clamp(ch.why || 0));
  if (wy > 0) serif(c, 'Why does the bell fail out here?', 800, 170, { size: 52, col: ink, align: 'center', w: 700, a: wy });
  const a = eout(clamp(ch.in || 0)); if (a <= 0) return;
  c.save(); c.globalAlpha *= a;
  // the strip: one day's return, 0 … −25%
  rule(c, _lAx(2), ay, _lAx(-25), ay, { col: mut, lw: 1.4 });
  for (const v of [0, -5, -10, -15, -20, -25]) { rule(c, _lAx(v), ay, _lAx(v), ay + 7, { col: mut, lw: 1.2 }); num(c, v === 0 ? '0%' : sgn(v, 0), _lAx(v), ay + 26, { size: 17, col: mut, align: 'center' }); }
  caps(c, "One day's return", _lAx(-12.5), ay + 60, { size: 15, col: P.inkSoft, align: 'center', track: 3 });
  // the pushes
  const fl = clamp(ch.flip || 0), sm = eio(clamp(ch.sum || 0)), n = clamp(ch.n || 0), _LN = p.n || 24, _lRight = _lRightN(_LN), _lDir = i => _lDirN(_LN, i), row = !!p.row;
  let net = 0;
  for (let i = 0; i < _LN; i++) {
    const j = _lRight.indexOf(i), fa = j >= 0 ? eio(clamp(fl * _lRight.length - j)) : 0, d = _lDir(i) > 0 ? lerp(1, -1, fa) : -1;
    net += d;
    const show = clamp(n * _LN - i); if (show <= 0) continue;
    const gx = row ? 260 + i * (1080 / (_LN - 1)) : 360 + (i % 12) * 80, gy = row ? 420 : 330 + Math.floor(i / 12) * 84, col = _lDir(i) > 0 ? mixc(ink, cr, fa) : mixc(ink, cr, clamp(fl * 1.4));
    const X = lerp(gx, lerp(_lAx(0), _lAx(-22.6), (i + .5) / _LN), sm), Y = lerp(gy, ay - 70, sm), len = row ? 36 : 28;
    c.save(); c.globalAlpha *= show * (1 - sm);
    if (Math.abs(d) > .15) arrow(c, X - len * d, Y, X + len * d, Y, 1, { col, lw: 3.6, head: true }); else rule(c, X - 5, Y, X + 5, Y, { col, lw: 3.6 });
    c.restore();
  }
  caps(c, 'Small pushes', 800, row ? 330 : 262, { size: 26, col: ink, align: 'center', track: 3, w: 700, a: clamp(n * 2) * (1 - sm) });
  // the day they make
  const jg = ch.jig || 0, r = (net / _LN) * 22.61 + .7 * Math.sin(jg * Math.PI * 6) * (1 - fl), tx = _lAx(r);
  if (n > 0) {
    const hot = clamp((-r - 3) / 3);
    rule(c, tx, ay - 14, tx, ay, { col: mixc(P.stoneDark, cr, hot), lw: 2 });
    c.save(); c.fillStyle = P.slip; c.fillRect(tx - 66, ay - 62, 132, 48); c.strokeStyle = mixc(P.stoneDark, cr, hot); c.lineWidth = 1.6; c.strokeRect(tx - 65.5, ay - 61.5, 131, 47); c.restore();
    num(c, sgn(r, 1), tx, ay - 38, { size: 30, col: mixc(ink, cr, hot), align: 'center', w: 600 });
  }
  if (sm > 0) arrow(c, _lAx(0), ay - 92, _lAx(0) + (_lAx(-22.6) - _lAx(0)) * sm, ay - 92, 1, { col: cr, lw: 8, head: true });
  // what the day should have been, and what it became
  const rp = eout(clamp(ch.ripple || 0)), ck = eout(clamp(ch.crash || 0));
  if (rp > 0) {
    c.save(); c.globalAlpha *= rp * .6; c.fillStyle = P.stoneLight; c.fillRect(_lAx(1), ay - 40 * rp, _lAx(-1) - _lAx(1), 40 * rp); c.globalAlpha /= .6; c.strokeStyle = P.stoneDark; c.lineWidth = 1.2; c.strokeRect(_lAx(1) + .5, ay - 40 * rp + .5, _lAx(-1) - _lAx(1) - 1, 40 * rp); c.restore();
    caps(c, 'A normal day ±1%', _lAx(0) + 30, ay + 64, { size: 20, col: P.stoneDark, align: 'center', track: 2.5, w: 700, a: rp });
  }
  if (ck > 0) caps(c, 'A crash', _lAx(-22.6), ay + 64, { size: 26, col: cr, align: 'center', track: 3, w: 700, a: ck });
  // the labels
  const id = eout(clamp(ch.indep || 0)), ln = eout(clamp(ch.lined || 0));
  caps(c, 'Independent: they cancel', 800, 462, { size: 28, col: ink, align: 'center', track: 3, w: 700, a: id * (1 - ln) });
  caps(c, 'Selling because others sell', 800, 462, { size: 28, col: cr, align: 'center', track: 3, w: 700, a: eout(clamp(ch.selling || 0)) * (1 - ln) });
  caps(c, 'Not independent: they line up', 800, 462, { size: 28, col: cr, align: 'center', track: 3, w: 700, a: ln });
  c.restore();
}
