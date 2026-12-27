// Logo cards (sorting video): a row of cream cards facing the viewer, each holding one of the board's accepted logo
// files (the board's assets, by id), the same cards as the race's. They hop in one after another.
//   params: ids (asset ids, comma-separated, in order), size (a card's side, 150), gap (between cards, 30)
//   in 0…N     how many cards show (2.5: two, the third half in)
const __lg = (v) => Math.max(0, Math.min(1, v));
function build(p, x) {
  const g = new THREE.Group(), ids = String(p.ids || '').split(',').map(s => s.trim()).filter(Boolean), LS = p.size || 150, gap = p.gap ?? 30;
  const cards = ids.map((id, k) => {
    const m = DS.printFront(LS, LS, (c, w, h, st) => {
      c.save(); c.translate(w / 2 + 3, h / 2 + 5); c.fillStyle = KIT2D.tx('hatch', { col: DS.color('line'), gap: 3, lw: 1.2, angle: -0.5 }); c.globalAlpha *= 0.45; KIT2D.wobRR(c, w - 10, h - 10, 12, 80 + k, 0.5); c.fill(); c.restore();
      c.save(); c.translate(w / 2, h / 2); c.fillStyle = DS.color('cream'); KIT2D.wobRR(c, w - 10, h - 10, 12, 80 + k, 0.5); c.fill(); c.strokeStyle = DS.color('line'); c.lineWidth = 1.6; c.stroke(); c.restore();
      c.save(); c.globalAlpha *= 0.94; KIT2D.pic(c, id, w / 2, h / 2, w * 0.6, h * 0.6); c.restore();
    }, { ppu: 4, solid: true, state: { ready: DS.picReady(id) } });
    m.position.set((k - (ids.length - 1) / 2) * (LS + gap), LS / 2, 0); m.userData.face = 'camera'; m.userData.y0 = m.position.y; m.visible = false; g.add(m); return [m, id];
  });
  g.userData.lg = { cards };
  return g;
}
function update(o, p, ch, x) {
  const e = (q) => 1 - Math.pow(1 - q, 3);
  o.userData.lg.cards.forEach(([m, id], k) => { const q = __lg((ch.in ?? 1) - k); m.visible = q > 0.01; m.material.opacity = q; m.scale.setScalar(0.7 + 0.3 * e(q)); m.position.y = m.userData.y0 + DS.hop(q, 20); DS.reprint(m, { ready: DS.picReady(id) }); });
}
