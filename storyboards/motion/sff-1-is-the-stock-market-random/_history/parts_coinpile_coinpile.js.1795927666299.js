// Where a bell comes from: one flip gives two piles; twenty flips a day, added, pile into a bell.
const _cpX = v => 800 + v * 38, _cpB = 720, _cpBH = 4.2, _cpSH = 14;
function draw(c, p, ch, x) {
  const out = 1 - eio(clamp(ch.out || 0)); if (out <= 0) return;
  c.save(); c.globalAlpha *= out;
  const ax = eout(clamp(ch.axis || 0)), seed = p.seed || 77, nd = Math.max(0, Math.min(600, ch.drop || 0));
  if (ax > 0) {
    c.save(); c.globalAlpha *= ax;
    rule(c, _cpX(-10.5), _cpB, _cpX(10.5), _cpB, { col: P.muted, lw: 1.2 });
    const dayMode = nd > 0 || clamp(ch.demo || 0) > 0, ticks = dayMode ? [-10, -5, 0, 5, 10] : [-.5, .5], TX = v => dayMode ? _cpX(v) : 800 + v * 240;
    for (const v of ticks) { rule(c, TX(v), _cpB, TX(v), _cpB + 7, { col: P.muted, lw: 1.2 }); num(c, v === 0 ? '0' : (v > 0 ? '+' : '−') + (Math.abs(v) === .5 ? '½' : Math.abs(v)), TX(v), _cpB + 24, { size: 17, col: P.muted, align: 'center' }); }
    caps(c, nd > 0 || clamp(ch.demo || 0) > 0 ? 'A day’s total, in $' : 'One flip, in $', 800, _cpB + 52, { size: 15, col: P.inkSoft, align: 'center', track: 2.5 });
    c.restore();
  }
  // two stacks of single flips
  const ns = Math.floor(ch.single || 0), sa = clamp(ch.stacks == null ? 1 : ch.stacks);
  if (ns > 0 && sa > 0) {
    let hN = 0, tN = 0;
    for (let i = 0; i < ns; i++) { const up = flip(seed + 999, i) > 0, n = up ? hN++ : tN++, xx = 800 + (up ? 120 : -120); c.save(); c.globalAlpha *= sa; c.fillStyle = P.stone; c.fillRect(xx - 40, _cpB - (n + 1) * _cpSH + 1, 80, _cpSH - 2); c.restore(); }
    caps(c, '1 flip = only 2 piles', 800, _cpB - Math.max(hN, tN) * _cpSH - 34, { size: 18, col: P.ink, align: 'center', track: 2.5, w: 700, a: sa * clamp(ns / 4) });
  }
  // one day's twenty flips, summed
  const dm = clamp(ch.demo || 0);
  if (dm > 0) {
    const shown = Math.floor(dm * 24), y = 300; let tot = 0;
    for (let k = 0; k < Math.min(20, shown); k++) { const s = flip(seed, k); tot += s * .5; const xx = 553 + k * 26; arrow(c, xx, y + (s > 0 ? 12 : -12), xx, y + (s > 0 ? -12 : 12), 1, { col: P.stoneDark, lw: 2.4, head: true }); }
    caps(c, '1 day = 20 flips of ±½', 800, y - 46, { size: 18, col: P.ink, align: 'center', track: 2.5, w: 700, a: clamp(dm * 3) });
    if (shown >= 21) num(c, '= ' + (tot > 0 ? '+' : tot < 0 ? '−' : '') + Math.abs(tot), 1070, y, { size: 30, col: P.ink, align: 'left', a: clamp((dm * 24 - 21) / 2) });
  }
  // the coin-days' pile
  if (nd > 0) {
    const h = {}; const n = Math.floor(nd);
    for (let d = 0; d < n; d++) { const v = coinDay(seed, d, 20) * .5; h[v] = (h[v] || 0) + 1; }
    c.fillStyle = P.stone;
    for (const v in h) { const xx = _cpX(+v), ht = h[v] * _cpBH; c.fillRect(xx - 17, _cpB - ht, 34, ht); }
    // the next few in the air
    for (let d = n; d < Math.min(600, n + 6); d++) { const f = clamp(nd - d + 1); if (f <= 0 || f >= 1) continue; const v = coinDay(seed, d, 20) * .5; c.save(); c.fillStyle = P.stoneDark; c.fillRect(_cpX(v) - 8, lerp(320, _cpB - ((h[v] || 0) + 1) * _cpBH, f * f) - 4, 16, 8); c.restore(); }
    const ol = eout(clamp(ch.outline || 0));
    if (ol > 0) {
      c.save(); c.strokeStyle = P.cobalt; c.lineWidth = 3; c.beginPath(); let first = true;
      const xs = []; for (let v = -10; v <= 10; v++) xs.push(v); const m = Math.round(xs.length * ol);
      for (let i = 0; i < m; i++) { const v = xs[i], y = _cpB - (h[v] || 0) * _cpBH; if (first) { c.moveTo(_cpX(v) - 19, _cpB); first = false; } c.lineTo(_cpX(v) - 19, y); c.lineTo(_cpX(v) + 19, y); }
      c.stroke(); c.restore();
    }
    caps(c, '20-flip coin · ' + thou(n) + ' days', 800, _cpB - 470, { size: 17, col: P.ink, align: 'center', track: 2.5, w: 700, a: clamp(ch.label || 0) });
  }
  c.restore();
}
