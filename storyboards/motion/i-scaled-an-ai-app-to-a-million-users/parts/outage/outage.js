// A small cream paper tag lying on the desk, its words typed in ink (the HUD's typewriter face): an outage's name.
// params.text, params.w, params.d (mm). Channel typed: 0 → 1, the words typed in.
function build(p) {
  const W = Number(p.w) || 240, D = Number(p.d) || 60, s0 = String(p.text || '').toUpperCase();
  const draw = (c, w, h, s) => {
    c.fillStyle = P.card; c.fillRect(0, 0, w, h);
    VOX.grain(c, w, h, DS.seed(s0) * 991, .05);
    c.strokeStyle = 'rgba(120,104,82,.38)'; c.lineWidth = 1; c.strokeRect(.6, .6, w - 1.2, h - 1.2);
    const n = Math.round((s?.typed ?? 1) * s0.length), str = s0.slice(0, n);
    const px = Math.min(h * .5, (w - 24) / Math.max(1, DS.textWidth(s0, 1, { face: 'code' })));
    if (str) DS.text(c, str, w / 2 - DS.textWidth(s0, px, { face: 'code' }) / 2, h / 2, px, { face: 'code', col: P.ink, base: 'middle' });
  };
  const piece = VOX.piece(W, D, draw, { color: P.card, ppu: 5, t: .6, lift: .3, state: { typed: 1 } });
  piece.traverse(m => { if (m.isMesh && m.name === 'paper') m.castShadow = true; });
  const o = new THREE.Group(); o.add(DS.named(piece, 'outage'));
  o.userData.k = { print: piece.userData.print };
  return o;
}
function update(o, p, ch) { DS.reprint(o.userData.k.print, { typed: Math.round(DS.clamp01(ch.typed ?? 1) * 20) / 20 }); }
