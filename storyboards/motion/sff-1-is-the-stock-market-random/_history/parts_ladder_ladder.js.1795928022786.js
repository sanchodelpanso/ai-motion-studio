// The bell's waiting times, one rung a sigma, bars on a log scale.
const _LR = [['2σ', 'once a month', 1 / 12], ['3σ', 'once in 1.5 years', 1.5], ['4σ', 'once in 63 years', 63], ['5σ', 'once in 7,000 years', 7000], ['6σ', 'once in 2,000,000 years', 2e6], ['7σ', 'once in 1,500,000,000 years', 1.5e9]];
const _lBar = y => 14 + (Math.log10(y) + 1.5) / 10.7 * 250;
function draw(c, p, ch, x) {
  const a = clamp(ch.in || 0); if (a <= 0) return;
  const k = clamp(ch.k || 0), nr = p.rows || 6, rh = 52, w = 310, h = 52 + nr * rh + 30, rows = ch.rows || 0, cob = role('cobalt', k), ink = role('ink', k), mut = role('muted', k);
  c.save(); c.globalAlpha *= clamp(a * 1.6); c.translate(0, (1 - eout(a)) * 20);
  slip(c, w / 2, h / 2, w, h, { k });
  caps(c, 'A day beyond …  the bell says', 18, 26, { size: 13, col: mut, track: 2 });
  _LR.slice(0, nr).forEach((r, i) => {
    const ra = clamp(rows - i); if (ra <= 0) return;
    const y = 52 + i * rh;
    num(c, r[0], 18, y + 14, { size: 22, col: ink, align: 'left', a: ra });
    const bl = _lBar(r[2]) * eout(clamp((rows - i) * 1.5));
    c.save(); c.globalAlpha *= ra; c.fillStyle = cob; c.fillRect(56, y + 8, bl, 12); c.restore();
    caps(c, r[1], 56, y + 36, { size: 12, col: ink, track: 1.2, w: 700, a: ra });
    if (i === 3) { const wr = clamp(ch.writing || 0); if (wr > 0) { const xw = 56 + _lBar(5000); rule(c, xw, y + 2, xw, y + 26, { col: ink, lw: 2, p: wr }); caps(c, 'writing ≈ 5,000 yrs', xw - 6, y - 4, { size: 10, col: ink, align: 'right', track: 1, w: 700, a: wr }); } }
  });
  caps(c, 'Log scale', w - 16, h - 14, { size: 10, col: mut, align: 'right', track: 2 });
  const md = clamp(ch.model || 0);
  if (md > 0) caps(c, 'The standard model', w / 2, -18, { size: 16, col: cob, align: 'center', track: 3, w: 700, a: md });
  c.restore();
}
