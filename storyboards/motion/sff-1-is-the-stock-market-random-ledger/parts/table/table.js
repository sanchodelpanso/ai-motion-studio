// A ledger table.
function draw(c, p, ch, x) {
  const a = clamp(chv(ch.in, 1)); if (a <= 0) return;
  const rows = Array.isArray(p.rows) ? p.rows : [], w = p.w || 760, rh = p.rowH || 64, fs = p.size || 34, h = rows.length * rh + 28, x0 = -w / 2, y0 = -h / 2, shown = Math.min(rows.length, chv(ch.rows, 99));
  frame(c, x0, y0, w, h, { p: eio(a) });
  const pk = clamp(chv(ch.pick, 0)), pf = chv(ch.row, -1) < 0 ? (p.pick === undefined ? -1 : p.pick) : ch.row, pi = Math.round(pf), FT = Array.isArray(p.figTones) ? p.figTones : [], HD = Array.isArray(p.heads) ? p.heads : [];
  if (p.title) caps(c, p.title, x0, y0 - 26, { size: fs * .6, w: 700, col: P.inkSoft, a });
  if (pk > 0 && pi >= 0 && pi < rows.length) { c.save(); c.fillStyle = alpha(P.cobalt, .16 * pk); c.fillRect(x0, y0 + 14 + rh * pf, w * eout(pk), rh); c.restore(); }
  { const c0 = x0 + w * .52, c1 = x0 + w - 78; HD.forEach((t, k) => caps(c, t, HD.length > 1 ? c0 + (c1 - c0) * k / (HD.length - 1) : c1, y0 - 28, { size: fs * .62, w: 700, col: FT[k] ? tone(FT[k]) : P.inkSoft, align: 'right', a })); }
  rows.forEach((r, i) => {
    const q = clamp(shown - i) * clamp(a * 2 - .6); if (q <= 0) return;
    const y = y0 + 14 + rh * (i + .5), tn = r[1] || 'ink', figs = r.slice(2, r.length - 1), dir = r[r.length - 1], fc = tn === 'crimson' ? P.crimson : P.ink, e = eout(q);
    if (i > 0) hrule(c, x0 + 18, x0 + w - 18, y - rh / 2, { col: P.ink, lw: 1.5, p: e });
    c.save(); c.beginPath(); c.rect(x0, y - rh / 2, w, rh); c.clip(); c.translate(0, rh * .6 * (1 - e)); c.globalAlpha *= e * (pk > 0 && pi >= 0 && i !== pi ? 1 - .62 * pk : 1);
    const nw = put(c, up(r[0]), x0 + 24, y + 2, SERIF(fs, 800), { col: P.ink, track: fs * .02 });
    disc(c, x0 + 24 + nw + fs * .6, y, fs * .2, tone(tn));
    const c0 = x0 + w * .52, c1 = x0 + w - 78; figs.forEach((f, k) => clamp(chv(ch.cells, 999) - i * figs.length - k) > 0 && mono(c, f, figs.length > 1 ? c0 + (c1 - c0) * k / (figs.length - 1) : c1, y + 1, { size: fs * .94, w: FT[k] ? 700 : 500, col: FT[k] ? tone(FT[k]) : fc, align: 'right' }));
    if (dir === 'up' || dir === 'down') { const ax = x0 + w - 36, s = dir === 'up' ? -1 : 1, t = fs * .42; c.strokeStyle = fc; c.lineWidth = 3.5; c.beginPath(); c.moveTo(ax, y - s * t); c.lineTo(ax, y + s * t * .5); c.stroke(); arrowHead(c, ax, y + s * t, s * Math.PI / 2, fs * .4, fc); }
    c.restore();
  });
  if (pk > 0 && pi >= 0 && pi < rows.length) strokeOn(c, [[x0, y0 + 14 + rh * pf], [x0 + w, y0 + 14 + rh * pf], [x0 + w, y0 + 14 + rh * (pf + 1)], [x0, y0 + 14 + rh * (pf + 1)], [x0, y0 + 14 + rh * pf]], pk, { col: P.cobalt, lw: 5, join: 'miter' });
}

// ink: its drawing is printed on the page of Ledger's world (scripts/ledger/world3d.js)
function build(p, x) { return ldStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { ldPlay(o, p, ch, x); }
