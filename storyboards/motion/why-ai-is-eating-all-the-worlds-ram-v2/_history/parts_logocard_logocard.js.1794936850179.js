// A company's real logo on a small cream card lying on the desk or the board's edge. params.logo (the asset), w, d.
function build(p) {
  const W = Number(p.w) || 160, D = Number(p.d) || 60, id = p.logo || '', edge = Number(p.edge) || 0, fill = edge ? '#fbf6ea' : COL.card;
  // (review 4) params.edge: a card lying loose on the cream desk, lighter, with a thin warm edge, so it reads as paper
  const piece = VOX.piece(W, D, (c, w, h, s) => { c.fillStyle = fill; c.fillRect(0, 0, w, h); VOX.grain(c, w, h, 41, .04); if (edge) { c.strokeStyle = 'rgba(120,98,66,.45)'; c.lineWidth = 1.4; c.strokeRect(.9, .9, w - 1.8, h - 1.8); } DS.logo(c, id, w * .12, h * .18, w * .76, h * .64); const k = s?.x ?? 0; if (k > 0) COL.reveal(c, [[[w * .06, h * .78], [w * .94, h * .22]]], k, (cc, q) => COL.inkStroke(cc, q, { w: Math.max(2.4, h * .07), col: COL.red })); }, { color: fill, ppu: 6, lift: Number(p.lift) || 1.2, state: { ready: DS.ready(id), x: 0 } });
  const o = new THREE.Group(); o.add(DS.named(piece, 'logocard'));
  piece.traverse(m => { if (m.isMesh && m.name === 'paper') m.castShadow = true; });
  o.userData.k = { print: piece.userData.print, id };
  return o;
}
function update(o, p, ch) { const k = o.userData.k; DS.reprint(k.print, { ready: DS.ready(k.id), x: Math.round(DS.clamp01(ch.strike ?? 0) * 30) / 30 }); }
