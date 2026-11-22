// A clipping: a page of a real document as a photocopy (the Vox references' scanned report with its marker
// highlights), cut out and laid into the collage. A source line, a heading, then a chart (params.points, its ticks
// [[x, label, highlighted]], the fall after params.cliff in the salmon marker, 2026-11-16) and/or a paragraph (params.body) in which the
// phrases in params.hi are marked in yellow highlighter. Lying on the floor; at.rx = π/2 hangs it on a wall.
// params.w, params.d (mm), params.source, params.title, params.unit (the chart's small heading), params.logo.
// Channels: draw (the chart's line, 0 → 1), mark (the highlighter, 0 → 1).
function build(p) {
  const W = Number(p.w) || 400, D = Number(p.d) || 300, u = W / 100, pts = p.points || [], ticks = p.ticks || [], body = DS.say(String(p.body || '')), hi = (p.hi || []).map(s => DS.say(String(s)).toLowerCase().split(/\s+/));
  const logo = String(p.logo || '');
  const draw = (c, w, d, s) => {
    const kd = s?.d ?? 1, km = s?.m ?? 1, L = 7 * u, R = w - 7 * u;
    c.fillStyle = VOX.scan; c.fillRect(0, 0, w, d);
    // the copier's light: darker toward one edge, a few faint streaks
    const g = c.createLinearGradient(0, 0, w, d * .3); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(40,40,40,.07)'); c.fillStyle = g; c.fillRect(0, 0, w, d);
    const r = DS.rng(DS.seed(p.title || 'clip') * 1000);
    for (let i = 0; i < 5; i++) { c.fillStyle = `rgba(60,60,60,${.015 + r() * .02})`; c.fillRect(0, r() * d, w, .4 + r() * 1.2); }
    let y = 6 * u;
    if (logo && DS.logo(c, logo, L, y, 20 * u, 5.5 * u, { align: 'left', tint: '#2a2a2a' })) y += 8 * u;
    if (p.source) { DS.text(c, String(p.source), L, y, 1.75 * u, { face: 'strong', col: '#6c6a66', base: 'top', track: .14, caps: true }); y += 4.4 * u; }
    if (p.title) { DS.text(c, DS.say(String(p.title)), L, y, 3.5 * u, { face: 'strong', col: '#2a2928', base: 'top' }); y += 6.6 * u; }
    c.fillStyle = '#3a3937'; c.fillRect(L, y, R - L, .22 * u); y += 3 * u;
    if (pts.length > 1) {
      const bodyH = body ? Math.min(d * .3, 26 * u) : 0, x0 = L + 2 * u, x1 = R - 2 * u, y0 = y + (p.unit ? 5 * u : 1 * u), y1 = d - 12 * u - bodyH;
      if (p.unit) DS.text(c, String(p.unit), L, y, 1.9 * u, { face: 'label', col: '#55534f', base: 'top' });
      c.strokeStyle = 'rgba(70,68,64,.28)'; c.lineWidth = .14 * u; for (let i = 0; i <= 4; i++) { const yy = y0 + (y1 - y0) * i / 4; c.beginPath(); c.moveTo(x0, yy); c.lineTo(x1, yy); c.stroke(); }
      c.strokeStyle = '#3a3937'; c.lineWidth = .3 * u; c.beginPath(); c.moveTo(x0, y1); c.lineTo(x1, y1); c.stroke();
      const X = (v) => x0 + v * (x1 - x0), Y = (v) => y1 - v * (y1 - y0), cliff = Number(p.cliff ?? -1);
      // the line as far as it is drawn
      const fine = []; for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < 12; k++) fine.push([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k / 12, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k / 12, i]);
      fine.push([...pts[pts.length - 1], pts.length - 1]);
      const n = Math.max(2, Math.round(fine.length * kd));
      c.beginPath(); c.moveTo(X(fine[0][0]), y1); fine.slice(0, n).forEach(q => c.lineTo(X(q[0]), Y(q[1]))); c.lineTo(X(fine[n - 1][0]), y1); c.closePath(); c.fillStyle = 'rgba(70,68,64,.16)'; c.fill();
      const a = cliff >= 0 ? fine.findIndex(q => q[2] >= cliff) : fine.length;
      c.strokeStyle = '#262524'; c.lineWidth = .62 * u; c.beginPath(); fine.slice(0, Math.min(n, a + 1)).forEach((q, i) => i ? c.lineTo(X(q[0]), Y(q[1])) : c.moveTo(X(q[0]), Y(q[1]))); c.stroke();
      if (cliff >= 0 && n > a) { c.strokeStyle = VOX.salmon; c.lineWidth = 1.2 * u; c.beginPath(); fine.slice(a, n).forEach((q, i) => i ? c.lineTo(X(q[0]), Y(q[1])) : c.moveTo(X(q[0]), Y(q[1]))); c.stroke(); }
      for (const [tx, label, mark] of ticks) {
        const px = 2.3 * u, tw = DS.textWidth(String(label), px, { face: 'strong' }), cx = X(tx), cy = y1 + 3.2 * u;
        c.fillStyle = '#3a3937'; c.fillRect(cx - .12 * u, y1, .24 * u, 1.2 * u);
        if (mark && km > 0) { c.save(); c.fillStyle = VOX.hi; c.globalAlpha = .9; c.beginPath(); c.moveTo(cx - tw / 2 - 1.6 * u, cy - .6 * u); c.lineTo(cx - tw / 2 - 1.6 * u + (tw + 3.4 * u) * km, cy - 1 * u); c.lineTo(cx - tw / 2 - 1.8 * u + (tw + 3.4 * u) * km, cy + px + 1.3 * u); c.lineTo(cx - tw / 2 - 1.2 * u, cy + px + 1 * u); c.closePath(); c.fill(); c.restore(); }
        DS.text(c, String(label), cx, cy, px, { face: 'strong', col: '#2a2928', align: 'center', base: 'top' });
      }
      y = y1 + 10 * u;
    }
    if (body) {
      const px = Number(p.bodyPx) || 2.1 * u, lh = px * 1.75, words = body.split(/\s+/), sp = px * .32; let x = L, row = 0;
      const marked = words.map(() => false);
      for (const ph of hi) for (let i = 0; i + ph.length <= words.length; i++) if (ph.every((q, j) => words[i + j].toLowerCase().replace(/[.,;:]$/, '') === q.replace(/[.,;:]$/, ''))) for (let j = 0; j < ph.length; j++) marked[i + j] = true;
      words.forEach((wd, i) => {
        const tw = DS.textWidth(wd, px, { face: 'label' });
        if (x + tw > R) { x = L; row++; }
        const yy = y + row * lh; if (yy + lh > d - 3 * u) return;
        if (marked[i] && km > 0) { c.fillStyle = VOX.hi; c.globalAlpha = .9; c.fillRect(x - sp * .55, yy - px * .3, tw + sp * 1.1, px * 1.6); c.globalAlpha = 1; }
        DS.text(c, wd, x, yy, px, { face: marked[i] ? 'strong' : 'label', col: '#3a3937', base: 'top' });
        x += tw + sp;
      });
    }
    if (p.foot) DS.text(c, String(p.foot), R, d - 3.6 * u, 1.5 * u, { face: 'label', col: '#8a8782', align: 'right', track: .1, caps: true });
    VOX.grain(c, w, d, DS.seed(p.title || 'clip') * 1000 + 3, Math.min(.5, 5200 / (w * d)));
  };
  const o = new THREE.Group(), piece = VOX.piece(W, D, draw, { lift: Number(p.lift) || 0, ppu: Math.min(10, 3600 / Math.max(W, D)), color: VOX.scan, state: { d: 1, m: 1, r: '' } });
  o.add(DS.named(piece, 'clip')); o.userData.k = { piece, logo };
  return o;
}
function update(o, p, ch) { DS.reprint(o.userData.k.piece.userData.print, { d: Math.round(DS.clamp01(ch.draw ?? 1) * 60) / 60, m: Math.round(DS.clamp01(ch.mark ?? 1) * 30) / 30, r: DS.ready(o.userData.k.logo) }); }
