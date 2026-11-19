// A small typed paper table lying on the desk: a title, a header row, rows. params.title, params.cols (headers),
// params.rows ([[cells]]), params.w, params.d (mm). Channel typed (0 → 1): the title, then the header, then each row.
// Channel hi (0 → 1): one column (params.hicol, an index) outlined in ink.
function build(p) {
  const W = Number(p.w) || 230, D = Number(p.d) || 150, title = String(p.title || ''), cols = Array.isArray(p.cols) ? p.cols.map(String) : [], rows = Array.isArray(p.rows) ? p.rows : [];
  const k0 = W / 230, cwf = Array.isArray(p.colw) && p.colw.length === cols.length ? p.colw.map(Number) : null;
  const draw = (c, w, h, s) => {
    c.fillStyle = '#f7f4ec'; c.fillRect(0, 0, w, h); VOX.grain(c, w, h, DS.seed(title) * 31, .04);
    c.strokeStyle = 'rgba(120,104,82,.35)'; c.lineWidth = 1; c.strokeRect(.6, .6, w - 1.2, h - 1.2);
    const ty = s?.typed ?? 1, parts = 2 + rows.length, k = ty * parts;
    // (review: sized for the frame) title 36, header 26, rows 22 mm at a 300 mm sheet, scaled with the sheet
    if (k > 0) DS.text(c, title, 12 * k0, 26 * k0, 24 * k0, { face: 'strong', col: P.ink });
    const pad = 12 * k0, top = 44 * k0, rh = (h - top - 8 * k0) / (1 + rows.length), tw = w - 2 * pad;
    const cws = cwf ? cwf.map(f => f * tw / cwf.reduce((a, b) => a + b, 0)) : cols.map(() => tw / Math.max(1, cols.length)), cx = cws.map((_, i) => pad + cws.slice(0, i).reduce((a, b) => a + b, 0));
    const hp = Math.min(17 * k0, rh * .5), rp = Math.min(15 * k0, rh * .46);
    if (k > 1) { cols.forEach((cname, i) => DS.text(c, cname, cx[i] + 4, top + rh / 2, hp, { face: 'code', col: '#55504a', base: 'middle' })); c.strokeStyle = 'rgba(40,38,35,.55)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(pad, top + rh); c.lineTo(w - pad, top + rh); c.stroke(); }
    rows.forEach((r, j) => { if (k <= 2 + j) return; (r || []).forEach((cell, i) => DS.text(c, String(cell), cx[i] + 4, top + rh * (j + 1.5), rp, { face: 'code', col: P.ink, base: 'middle' })); });
    const hi = s?.hi ?? 0, hc = Number(p.hicol);
    if (hi > 0 && hc >= 0) { c.save(); c.globalAlpha = hi; c.strokeStyle = '#2a2622'; c.lineWidth = 3; DS.rr(c, cx[hc], top - 2, cws[hc], h - top - 6, 6); c.stroke(); c.restore(); }
  };
  const piece = VOX.piece(W, D, draw, { color: '#f7f4ec', ppu: 6, t: .5, lift: .3, state: { typed: -1, hi: -1 } });
  piece.traverse(m => { if (m.isMesh && m.name === 'paper') m.castShadow = true; });
  const o = new THREE.Group(); o.add(DS.named(piece, 'table')); o.userData.k = { print: piece.userData.print };
  return o;
}
function update(o, p, ch) { DS.reprint(o.userData.k.print, { typed: Math.round(DS.clamp01(ch.typed ?? 1) * 30) / 30, hi: Math.round(DS.clamp01(ch.hi ?? 0) * 10) / 10 }); }
