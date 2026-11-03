// A valuation column (a market's price as a multiple of its earnings): a cardboard tower on the board, its height the multiple
// to scale (p.value units per times-earnings × p.k), its face printed with its name; the earnings slice at its foot in charcoal;
// in raises it out of the board, crack opens up to three charcoal fractures down its face.
function build(p) {
  const g = new THREE.Group(), w = p.w || 46, h = Math.max(8, (p.value || 30) * (p.k || 1.6)), hue = p.tone === 'calm' ? P.calm : p.tone === 'fail' ? P.fail : P.kraft;
  const tower = kraftTower(w, h, w, { face: hue }); g.add(tower);
  // the earnings: a thin charcoal slice at the foot, one year's worth
  const slice = box(w * 1.04, Math.max(1.2, p.k || 1.6), w * 1.04, P.charcoal); g.add(slice);
  // its name, printed on a paper label on the front
  const label = card(w * .9, 12, .5, P.card, { face: printed(`vt${p.name}`, w * .9, 12, (c, cw, ch) => type(c, p.name || 'STAR 50', cw / 2, ch / 2, 8, P.ink)) });
  label.position.set(0, 4, w / 2 + .6); g.add(label);
  // three fractures: crimson strips down the front, hidden until crack
  const cracks = [0, 1, 2].map(i => { const m = box(1.8, h * (.35 + i * .15), .8, P.charcoal); m.position.set((i - 1) * w * .28, h * (.45 - i * .1), w / 2 + .5); m.rotation.z = (i - 1) * .18; g.add(m); return m; });
  g.userData = { tower, cracks, label, h };
  return g;
}
function update(g, p, ch) {
  const u = g.userData;
  rise(u.tower, ch.in);
  u.label.visible = ch.in > .6;
  u.cracks.forEach((m, i) => rise(m, (ch.crack ?? 0) * 3 - i));
}
