// What a coin predicts: how often a coin day (20 flips of ±0.2%) falls 1%, 2%, 3% or more, computed exactly.
const _coC = (n, k) => { let r = 1; for (let i = 1; i <= k; i++) r = r * (n - k + i) / i; return r; };
const _coP = pct => { const hm = Math.floor(10 - pct / .4 + 1e-9); let s = 0; for (let k = 0; k <= hm; k++) s += _coC(20, k); return s / Math.pow(2, 20); };
const _coRows = [[1, 'Down 1% or more'], [2, 'Down 2% or more'], [3, 'Down 3% or more']].map(([v, t]) => { const n = 1 / _coP(v); return [t, '1 in ' + (n < 100 ? Math.round(n) : thou(Math.round(n / 100) * 100))]; });
function draw(c, p, ch, x) {
  const a = eout(clamp(ch.in || 0)); if (a <= 0) return;
  const w = p.w || 600, h = p.h || 190;   // the Monday card's height: the two lie side by side
  c.save(); c.globalAlpha *= a; c.translate(0, (1 - a) * 16);
  card(c, 0, 0, w, h, { lift: 1 });
  // three levels: the title in small caps (as on the Monday card beside it), then per fall a small label over one large figure
  caps(c, 'A coin day predicts', -w / 2 + 28, -h / 2 + 38, { size: 18, col: P.ink, track: 3, w: 700 });
  const xs = [0, .34, .66].map(f => -w / 2 + 28 + f * (w - 56));   // the last column is the widest: 1 in 5,000
  _coRows.forEach(([t, odds], i) => {
    const r = eout(clamp((ch.rows || 0) - i)); if (r <= 0) return; const x0 = xs[i], dy = (1 - r) * 8;
    if (i) rule(c, x0 - 18, -h / 2 + 72, x0 - 18, h / 2 - 22, { col: P.faint, lw: 1, p: r });
    caps(c, t, x0, -h / 2 + 84 + dy, { size: 14, col: P.inkSoft, track: 1.6, w: 600, a: r });
    num(c, odds, x0, -h / 2 + 122 + dy, { size: 34, col: P.ink, align: 'left', w: 600, a: r });
    caps(c, 'days', x0, -h / 2 + 156 + dy, { size: 13, col: P.inkSoft, track: 2.4, w: 600, a: r });
  });
  c.restore();
}
