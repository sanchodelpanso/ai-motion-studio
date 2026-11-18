// A company's real logo on a small cream card lying on the desk or the board's edge. params.logo (the asset), w, d.
function build(p) {
  const W = Number(p.w) || 160, D = Number(p.d) || 60, id = p.logo || '', edge = Number(p.edge) || 0, torn = Number(p.torn) || 0, band = Number(p.band) || 0, fill = edge || torn ? '#fbf6ea' : COL.card;
  // params.torn: a torn sheet (deckled edge, a strip of tape, a deeper shadow); params.band: the logo only along the top band (a fraction of the depth), the rest left free for what stands on the card
  // (review 4) params.edge: a card lying loose on the cream desk, lighter, with a thin warm edge, so it reads as paper
  const piece = VOX.piece(W, D, (c, w, h, s) => { if (torn) { c.fillStyle = '#d9c8a6'; c.fillRect(0, 0, w, h); c.fillStyle = fill; COL.deckle(c, 2.4, 2.4, w - 4.8, h - 4.8, 3.2, 23); c.fill(); c.strokeStyle = 'rgba(120,98,66,.4)'; c.lineWidth = 1.1; c.stroke(); } else { c.fillStyle = fill; c.fillRect(0, 0, w, h); } VOX.grain(c, w, h, 41, .04); if (edge) { c.strokeStyle = 'rgba(120,98,66,.45)'; c.lineWidth = 1.4; c.strokeRect(.9, .9, w - 1.8, h - 1.8); } if (band) DS.logo(c, id, w * .26, h * .06, w * .48, h * band); else { const lb = Array.isArray(p.lbox) && p.lbox.length === 4 ? p.lbox.map(Number) : [.12, .18, .76, .64]; DS.logo(c, id, w * lb[0], h * lb[1], w * lb[2], h * lb[3]); } if (torn) { c.save(); c.translate(w * .5, h * .012); c.rotate(-.05); c.fillStyle = 'rgba(232,220,186,.82)'; c.fillRect(-w * .09, -h * .03, w * .18, h * .07); c.strokeStyle = 'rgba(150,130,96,.25)'; c.lineWidth = .8; c.strokeRect(-w * .09, -h * .03, w * .18, h * .07); c.restore(); } const k = s?.x ?? 0; if (k > 0) COL.reveal(c, [[[w * .06, h * .78], [w * .94, h * .22]]], k, (cc, q) => COL.inkStroke(cc, q, { w: Math.max(2.4, h * .07), col: COL.red })); }, { color: fill, ppu: 6, lift: Number(p.lift) || (torn ? 3 : 1.2), state: { ready: DS.ready(id), x: 0 } });
  const o = new THREE.Group(); o.add(DS.named(piece, 'logocard'));
  piece.traverse(m => { if (m.isMesh && m.name === 'paper') m.castShadow = true; });
  o.userData.k = { print: piece.userData.print, id };
  return o;
}
function update(o, p, ch) { const k = o.userData.k; DS.reprint(k.print, { ready: DS.ready(k.id), x: Math.round(DS.clamp01(ch.strike ?? 0) * 30) / 30 }); }
