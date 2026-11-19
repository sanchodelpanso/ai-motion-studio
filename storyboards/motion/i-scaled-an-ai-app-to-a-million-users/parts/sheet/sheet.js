// A typed paper sheet lying on the desk: a heading and lines typed in. params.title, params.lines, params.w, params.d
// (mm). Channel typed: 0 → 1 (the lines typed in, in order).
function build(p) {
  const W = Number(p.w) || 260, D = Number(p.d) || 330, title = String(p.title || ''), lines = Array.isArray(p.lines) ? p.lines.map(String) : [];
  const k = W / 260;
  const draw = (c, w, h, s) => {
    c.fillStyle = '#f7f4ec'; c.fillRect(0, 0, w, h); VOX.grain(c, w, h, 13, .04);
    c.strokeStyle = 'rgba(120,104,82,.35)'; c.lineWidth = 1; c.strokeRect(.6, .6, w - 1.2, h - 1.2);
    if ((s?.typed ?? 1) <= 0) return;
    DS.text(c, title, 22 * k, 40 * k, 22 * k, { face: 'strong', col: P.ink });
    c.strokeStyle = 'rgba(40,38,35,.5)'; c.lineWidth = .9 * k; c.beginPath(); c.moveTo(22 * k, 54 * k); c.lineTo(w - 22 * k, 54 * k); c.stroke();
    const all = lines.join('').length; let left = Math.round((s?.typed ?? 1) * all);
    // (frames) the lines sized to fit the sheet's width
    const long = lines.reduce((a, b) => (b.length > a.length ? b : a), ''), lp = Math.min(11.5 * k, (w - 44 * k) / Math.max(1, DS.textWidth(long, 1, { face: 'code' })));
    lines.forEach((ln, i) => { const str = ln.slice(0, Math.max(0, left)); left -= ln.length; if (str) DS.text(c, str, 22 * k, (90 + i * 46) * k, lp, { face: 'code', col: '#3a3631' }); });
  };
  const piece = VOX.piece(W, D, draw, { color: '#f7f4ec', ppu: 5, t: .5, lift: .3, state: { typed: -1 } });
  piece.traverse(m => { if (m.isMesh && m.name === 'paper') m.castShadow = true; });
  const o = new THREE.Group(); o.add(DS.named(piece, 'sheet')); o.userData.k = { print: piece.userData.print };
  return o;
}
function update(o, p, ch) { DS.reprint(o.userData.k.print, { typed: Math.round(DS.clamp01(ch.typed ?? 1) * 30) / 30 }); }
