// The Dow's ten years before the crash: its real closes as one jagged warm-stone line.
const _ppX = i => 170 + i / 2528 * 1260, _ppY = v => 760 - (v - 600) / 2200 * 560;
function draw(c, p, ch, x) {
  const vis = (1 - eio(clamp(ch.out || 0))) * (1 - .92 * eio(clamp(ch.dim || 0)));
  if (vis <= 0) return;
  const dr = clamp(ch.draw || 0), ax = eout(clamp(ch.axis || 0)), n = Math.round(dr * 2528);
  c.save(); c.globalAlpha *= vis;
  if (ax > 0) {
    c.save(); c.globalAlpha *= ax;
    rule(c, 170, _ppY(2800), 170, _ppY(600), { col: P.muted, lw: 1.2 });
    for (const v of [1000, 1500, 2000, 2500]) { rule(c, 162, _ppY(v), 170, _ppY(v), { col: P.muted, lw: 1.2 }); num(c, thou(v), 152, _ppY(v), { size: 16, col: P.muted }); }
    caps(c, 'Dow Jones index', 186, _ppY(2800) + 4, { size: 16, col: P.inkSoft, track: 2.5 });
    for (let yr = 1978; yr <= 1987; yr++) { const i = Math.round((yr - 1977.79) * 252.8); if (i > 0 && i < 2528) caps(c, String(yr), _ppX(i), _ppY(600) + 26, { size: 14, col: P.muted, align: 'center', track: 1 }); }
    c.restore();
  }
  if (n > 0) {
    c.save(); c.strokeStyle = P.stoneDark; c.lineWidth = 2; c.lineJoin = 'round';
    c.beginPath(); for (let i = 0; i <= n; i++) { const X = _ppX(i), Y = _ppY(DOW[i]); i ? c.lineTo(X, Y) : c.moveTo(X, Y); } c.stroke(); c.restore();
  }
  const co = clamp(ch.counter || 0);
  if (co > 0 && n > 0) {
    const X = _ppX(n), Y = _ppY(DOW[n]);
    dot(c, X, Y, 4.5, { fill: P.stoneDark, shadow: false, a: co });
    const right = X > 1240, al = right ? 'right' : 'left', dx = right ? -14 : 14;
    caps(c, dateText(n), X + dx, Y - (right ? 74 : 44), { size: 14, col: P.muted, align: al, track: 1.5, a: co });
    num(c, thou(Math.floor(DOW[n])) + '.' + String(Math.round(DOW[n] * 100) % 100).padStart(2, '0'), X + dx, Y - (right ? 52 : 22), { size: 22, col: P.ink, align: al, a: co });
    caps(c, 'Day ' + thou(n), X + dx, Y + (right ? -32 + 0 : 24), { size: 13, col: P.muted, align: al, track: 1.5, a: co });
  }
  const rg = clamp(ch.ring || 0);
  if (rg > 0) {
    const lo = 89, hi = 2475, i = Math.round(lerp(lo, hi, eio(clamp(ch.trace || 0))));
    c.save(); c.globalAlpha *= rg; c.strokeStyle = P.ink; c.lineWidth = 1.6; c.beginPath(); c.arc(_ppX(i), _ppY(DOW[i]), 11, 0, Math.PI * 2); c.stroke(); c.restore();
  }
  c.restore();
}
