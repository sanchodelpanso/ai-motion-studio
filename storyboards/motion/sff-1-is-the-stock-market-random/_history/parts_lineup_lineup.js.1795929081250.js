// One day's return made of many small pushes: independent, they cancel; lined up, they drive the day far into the left tail.
const _LN = 24, _lAx = v => 1380 + v * 44, _lDir = i => ((i * 7) % 24) < 12 ? -1 : 1;
const _lRight = (() => { const o = []; for (let i = 0; i < _LN; i++) if (_lDir(i) > 0) o.push(i); return o.sort((a, b) => hash(93, a) - hash(93, b)); })();
function draw(c, p, ch, x) {
  const a = eout(clamp(ch.in || 0)); if (a <= 0) return;
  const ink = P.ink, mut = P.muted, cr = P.crimson, ay = 660;
  c.save(); c.globalAlpha *= a;
  // the strip: one day's return, 0 … −25%
  rule(c, _lAx(2), ay, _lAx(-25), ay, { col: mut, lw: 1.4 });
  for (const v of [0, -5, -10, -15, -20, -25]) { rule(c, _lAx(v), ay, _lAx(v), ay + 7, { col: mut, lw: 1.2 }); num(c, v === 0 ? '0%' : sgn(v, 0), _lAx(v), ay + 26, { size: 17, col: mut, align: 'center' }); }
  caps(c, "One day's return", _lAx(-12.5), ay + 60, { size: 15, col: P.inkSoft, align: 'center', track: 3 });
  // the pushes
  const fl = clamp(ch.flip || 0), sm = eio(clamp(ch.sum || 0)), n = clamp(ch.n || 0);
  let net = 0;
  for (let i = 0; i < _LN; i++) {
    const j = _lRight.indexOf(i), fa = j >= 0 ? eio(clamp(fl * _lRight.length - j)) : 0, d = _lDir(i) > 0 ? lerp(1, -1, fa) : -1;
    net += d;
    const show = clamp(n * _LN - i); if (show <= 0) continue;
    const gx = 560 + (i % 12) * 60, gy = 400 + Math.floor(i / 12) * 64, col = _lDir(i) > 0 ? mixc(ink, cr, fa) : mixc(ink, cr, clamp(fl * 1.4));
    const X = lerp(gx, lerp(_lAx(0), _lAx(-22.6), (i + .5) / _LN), sm), Y = lerp(gy, 590, sm), len = 18;
    c.save(); c.globalAlpha *= show * (1 - sm);
    if (Math.abs(d) > .15) arrow(c, X - len * d, Y, X + len * d, Y, 1, { col, lw: 2.6, head: true }); else rule(c, X - 4, Y, X + 4, Y, { col, lw: 2.6 });
    c.restore();
  }
  caps(c, 'Small pushes', 890, 344, { size: 18, col: ink, align: 'center', track: 3, w: 700, a: clamp(n * 2) * (1 - sm) });
  // the day they make
  const jg = ch.jig || 0, r = (net / _LN) * 22.61 + .7 * Math.sin(jg * Math.PI * 6) * (1 - fl), tx = _lAx(r);
  if (n > 0) {
    const hot = clamp((-r - 3) / 3);
    rule(c, tx, ay - 14, tx, ay, { col: mixc(P.stoneDark, cr, hot), lw: 2 });
    c.save(); c.fillStyle = P.slip; c.fillRect(tx - 54, ay - 56, 108, 42); c.strokeStyle = mixc(P.stoneDark, cr, hot); c.lineWidth = 1.6; c.strokeRect(tx - 53.5, ay - 55.5, 107, 41); c.restore();
    num(c, sgn(r, 1), tx, ay - 35, { size: 22, col: mixc(ink, cr, hot), align: 'center', w: 600 });
  }
  if (sm > 0) arrow(c, _lAx(0), 590, _lAx(0) + (_lAx(-22.6) - _lAx(0)) * sm, 590, 1, { col: cr, lw: 7, head: true });
  // the labels
  const id = eout(clamp(ch.indep || 0)), ln = eout(clamp(ch.lined || 0));
  caps(c, 'Independent: they cancel', 890, 532, { size: 22, col: ink, align: 'center', track: 3, w: 700, a: id * (1 - ln) });
  caps(c, 'Not independent: they line up', 890, 532, { size: 22, col: cr, align: 'center', track: 3, w: 700, a: ln });
  c.restore();
}
