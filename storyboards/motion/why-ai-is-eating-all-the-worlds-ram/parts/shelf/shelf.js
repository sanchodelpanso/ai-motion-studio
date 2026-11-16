// A small shop shelf with one boxed kit of RAM on it (the-trays-move): a pale wood shelf on two brackets, the box
// standing on it, the brand's logo (params.logo) on its front. Channel empty: the box slides back off the shelf and is
// gone, 0 → 1.
function build(p) {
  const o = new THREE.Group(), g = DS.named(new THREE.Group(), 'shelf'); o.add(g);
  const board = DS.box(300, 12, 140, '#d8c3a0', { bevel: 1.2 }); board.position.y = 120; g.add(board);
  for (const s of [-1, 1]) { const leg = DS.box(14, 120, 120, '#bfa784', { bevel: .8 }); leg.position.set(s * 130, 0, 0); g.add(leg); }
  const id = String(p.logo || 'crucial-logo'), box = DS.named(new THREE.Group(), 'shelf-box'); box.position.y = 132; g.add(box);
  const b = DS.box(120, 150, 26, '#1d2c4a', { bevel: 1 }); box.add(b);
  const face = DS.printFront(114, 144, (c, cw, chh) => {
    c.fillStyle = '#f2ece0'; DS.rr(c, 8, 10, cw - 16, 44, 3); c.fill();
    if (!DS.logo(c, id, 12, 14, cw - 24, 36)) DS.text(c, 'Crucial', cw / 2, 32, 14, { face: 'strong', col: '#1d2c4a', align: 'center', base: 'middle' });
    DS.text(c, '32 GB', cw / 2, 92, 18, { face: 'numeral', col: '#f2ece0', align: 'center', base: 'middle' });
    DS.text(c, 'DDR5 DESKTOP MEMORY', cw / 2, 116, 5.5, { face: 'strong', col: '#cfd6e2', align: 'center', base: 'middle', track: .08 });
  }, { ppu: 10, state: { r: '' } });
  face.position.set(0, 75, 13.2); box.add(face);
  o.userData.k = { box, face, id };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, e = DS.clamp01(ch.empty ?? 0);
  DS.reprint(k.face, { r: DS.ready(k.id) });
  k.box.visible = e < .98; k.box.position.z = -DS.ease.inOut(e) * 160; k.box.position.y = 132 - Math.max(0, e - .6) * 300;
}
