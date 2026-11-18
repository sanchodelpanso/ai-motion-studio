// The board (the creator's board frame, 2026-11-17): a charcoal card with a cream deckled border like an old photo
// print and a fine halftone texture, lying on the desk; the diagram of ovens, trays and buyers is chalk drawn on it.
// Its top face is at y = 3.4 (chalk parts lie just above it). params.w, params.d (mm).
function build(p) {
  const W = Number(p.w) || 960, D = Number(p.d) || 660, T = 2.2, LIFT = 1.2, B = Math.min(22, W * .022);
  const o = new THREE.Group();
  const body = DS.box(W - 4, T, D - 4, '#2d2d2f', { bevel: 0 }); body.position.y = LIFT; body.castShadow = true; body.receiveShadow = true; o.add(DS.named(body, 'board-card'));
  const m = DS.print(W, D, (c, w, h) => {
    c.fillStyle = '#e8dfca'; COL.deckle(c, 1.2, 1.2, w - 2.4, h - 2.4, 2.4, 13); c.fill();
    VOX.grain(c, w, h, 61, .02);
    c.fillStyle = '#2f2f31'; c.fillRect(B, B, w - B * 2, h - B * 2);
    const g = c.createRadialGradient(w * .35, h * .3, 0, w * .5, h * .5, w * .7); g.addColorStop(0, 'rgba(255,255,255,.035)'); g.addColorStop(1, 'rgba(0,0,0,.12)'); c.fillStyle = g; c.fillRect(B, B, w - B * 2, h - B * 2);
    c.save(); c.beginPath(); c.rect(B, B, w - B * 2, h - B * 2); c.clip(); COL.halftone(c, B, B, w - B * 2, h - B * 2, 5.5, 'rgba(255,255,255,.045)'); c.restore();
    c.strokeStyle = 'rgba(30,28,26,.35)'; c.lineWidth = .8; c.strokeRect(B, B, w - B * 2, h - B * 2);
  }, { ppu: 2.4, y: LIFT + T + .02, rough: .95 });
  m.renderOrder = 1; o.add(DS.named(m, 'board'));
  o.userData.k = { body, m };
  return o;
}
// channel wx: the card stretched across (1 as built), for a scene that needs more room left to right
function update(o, p, ch) {
  const k = o.userData.k; if (!k) return;
  const sx = Math.max(.5, Number(ch.wx ?? 1) || 1);
  k.body.scale.x = sx; k.m.scale.x = sx;
}
