// The standard deviation as a formula card, fed the Dow's ten years.
function draw(c, p, ch, x) {
  const a = clamp(ch.in || 0); if (a <= 0) return;
  const e = eout(a), k = clamp(ch.k || 0), ink = role('ink', k), lit = ch.lit || 0;
  c.save(); c.translate(0, (1 - e) * 24);
  slip(c, 0, 0, 440, 330, { a: clamp(a * 1.6), k });
  c.save(); c.globalAlpha *= clamp(a * 1.6);
  // σ = √( Σ (x − μ)² ÷ N ), laid out piece by piece so each term can light
  const y = lerp(-6, -70, eio(clamp(ch.nshow || 0))), S = p.size || 40;
  const pieces = [['σ', 'it', 0, P.cobalt], [' = ', 'rm', 0], ['√', 'rm', 5], ['( ', 'rm', 5], ['Σ ', 'rm', 3], ['(', 'rm', 1], ['x', 'it', 1, P.stone], [' − ', 'rm', 1], ['μ', 'it', 1, P.cobalt], [')', 'rm', 1], ['²', 'rm', 2], [' ÷ ', 'rm', 4], ['N', 'it', 4], [' )', 'rm', 5]];
  c.font = SERIF(S, 500); let w = 0; const ws = pieces.map(q => { c.font = (q[1] === 'it' ? 'italic ' : '') + SERIF(q[0] === '²' ? S * .62 : S, 500); const m = c.measureText(q[0]).width; w += m; return m; });
  let xx = -w / 2;
  pieces.forEach((q, i) => {
    const on = lit > 0 && Math.round(lit) === q[2], sup = q[0] === '²';
    if (on) { c.save(); c.fillStyle = P.cobaltPale; c.globalAlpha *= .8; c.fillRect(xx - 3, y - S * .78, ws[i] + 6, S * 1.05); c.restore(); }
    c.save(); c.font = (q[1] === 'it' ? 'italic ' : '') + SERIF(sup ? S * .62 : S, 500); c.fillStyle = ink; c.textBaseline = 'alphabetic'; c.fillText(q[0], xx, sup ? y - S * .42 : y); c.restore();
    if (q[3]) rule(c, xx + 2, y + 12, xx + ws[i] - 2, y + 12, { col: q[3], lw: 3 });
    xx += ws[i];
  });
  // the stream into Σ
  const st = clamp(ch.stream || 0), fr = Array.isArray(p.from) ? p.from : [-700, 120];
  if (st > 0 && st < 1) for (let j = 0; j < 18; j++) {
    const f = (st * 3 + j / 18) % 1, tx = -w / 2 + ws[0] + ws[1] + ws[2] + ws[3] + 14, ty = y - 20, px = lerp(fr[0], tx, eio(f)), py = lerp(fr[1], ty, f) - Math.sin(Math.PI * f) * 80;
    c.save(); c.fillStyle = P.stone; c.globalAlpha *= Math.sin(Math.PI * f); c.fillRect(px - 5, py - 4, 10, 8); c.restore();
  }
  // N, top right, cleared once the result prints
  const rs = eout(clamp(ch.result || 0)), ns = clamp(ch.nshow || 0) * (1 - rs), nv = Math.round(lerp(5, 2528, eio(clamp(ch.n || 0))));
  if (ns > 0) { caps(c, 'N = ' + thou(nv) + ' days', 200, -134, { size: 18, col: ink, align: 'right', track: 2, w: 700, a: ns }); }
  if (rs > 0) { sym(c, 'σ', -120, 52, { size: 76, col: ink, under: role('cobalt', k), a: rs }); num(c, '= 0.92%', -72, 30, { size: 62, col: ink, align: 'left', a: rs }); }
  const ft = clamp(ch.footer || 0);
  if (ft > 0) { rule(c, -190, 92, 190, 92, { col: role('soft', k), lw: 1.2, p: eout(ft) }); caps(c, 'Volatility (standard deviation)', 0, 124, { size: 15, col: role('cobalt', k), align: 'center', track: 2.5, w: 700, a: clamp(ft * 2 - .4) }); }
  c.restore(); c.restore();
}
