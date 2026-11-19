// A small cream paper tag lying on the desk, its words typed in ink (the typewriter face): an outage's name, on one
// line or two ("DATABASE / MELTED": a " / " breaks the line). params.text, params.fit (the longest line of its set,
// so every tag of a set types one size), params.w, params.d (mm). Channel typed: 0 → 1.
function build(p) {
  const W = Number(p.w) || 240, D = Number(p.d) || 60, s0 = String(p.text || '').toUpperCase();
  const draw = (c, w, h, s) => {
    c.fillStyle = P.card; c.fillRect(0, 0, w, h);
    VOX.grain(c, w, h, DS.seed(s0) * 991, .05);
    c.strokeStyle = 'rgba(120,104,82,.38)'; c.lineWidth = 1; c.strokeRect(.6, .6, w - 1.2, h - 1.2);
    // (2026-11-19, review 3) two lines, one size for every tag of a set: the size fits the longest line
    const lines = s0.split(' / '), long = [...lines, String(p.fit || '')].reduce((a, b) => (b.length > a.length ? b : a), ''), all = lines.join('').length;
    const px = Math.min(h * .78 / lines.length / 1.25, (w - 28) / Math.max(1, DS.textWidth(long, 1, { face: 'code' })));
    let left = Math.round((s?.typed ?? 1) * all);
    lines.forEach((ln, i) => { const str = ln.slice(0, Math.max(0, left)); left -= ln.length; const y = h / 2 + (i - (lines.length - 1) / 2) * px * 1.3;
      if (str) DS.text(c, str, w / 2 - DS.textWidth(ln, px, { face: 'code' }) / 2, y, px, { face: 'code', col: P.ink, base: 'middle' }); });
  };
  const piece = VOX.piece(W, D, draw, { color: P.card, ppu: 5, t: .6, lift: .3, state: { typed: -1 } });
  piece.traverse(m => { if (m.isMesh && m.name === 'paper') m.castShadow = true; });
  const o = new THREE.Group(); o.add(DS.named(piece, 'outage'));
  o.userData.k = { print: piece.userData.print };
  return o;
}
function update(o, p, ch) { DS.reprint(o.userData.k.print, { typed: Math.round(DS.clamp01(ch.typed ?? 1) * 20) / 20 }); }
