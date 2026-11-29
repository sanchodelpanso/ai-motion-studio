// What a coin predicts: how often a coin day (20 flips of ±0.2%) falls 1%, 2%, 3% or more, computed exactly.
const _coC = (n, k) => { let r = 1; for (let i = 1; i <= k; i++) r = r * (n - k + i) / i; return r; };
const _coP = pct => { const hm = Math.floor(10 - pct / .4 + 1e-9); let s = 0; for (let k = 0; k <= hm; k++) s += _coC(20, k); return s / Math.pow(2, 20); };
const _coRows = [[1, 'Down 1% or more'], [2, 'Down 2% or more'], [3, 'Down 3% or more']].map(([v, t]) => { const n = 1 / _coP(v); return [t, n < 100 ? '1 day in ' + Math.round(n) : '1 day in ' + thou(Math.round(n / 100) * 100), n / 252 > 5 ? 'about once in ' + Math.round(n / 252) + ' years' : '']; });
function draw(c, p, ch, x) {
  const a = eout(clamp(ch.in || 0)); if (a <= 0) return;
  const w = 600, h = 190;
  c.save(); c.globalAlpha *= a; c.translate(0, (1 - a) * 16);
  slip(c, 0, 0, w, h, {});
  caps(c, 'A coin day predicts', -w / 2 + 28, -h / 2 + 34, { size: 16, col: P.muted, track: 2.5, w: 700 });
  _coRows.forEach(([t, odds, yrs], i) => {
    const r = clamp((ch.rows || 0) - i); if (r <= 0) return; const y = -h / 2 + 76 + i * 40;
    caps(c, t, -w / 2 + 28, y, { size: 17, col: P.ink, track: 1.5, w: 700, a: r });
    num(c, odds, 70, y, { size: 22, col: P.cobalt, align: 'left', w: 600, a: r });
    if (yrs) caps(c, yrs, w / 2 - 24, y + 22, { size: 12, col: P.muted, align: 'right', track: 1.5, a: r });
  });
  c.restore();
}
