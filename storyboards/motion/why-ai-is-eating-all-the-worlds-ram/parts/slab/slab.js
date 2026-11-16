// A fall as a thing (sheet A, panel 1): a thick coral slab (230 × 120 × 46 mm) with the figure across its face in cream,
// that drops from above onto the plinth and comes to rest leaning on the cap's broken corner. params.text (−28.6%).
// The node stands at the plinth's foot (its centre); the slab knows the plinth's height. Channel drop: 0 (held high
// above, out of frame) → 1 (landed: it strikes at .82, rocks once and settles).
const SW = 230, SH = 120, ST = 46, TOP = 244;
function build(p) {
  const o = new THREE.Group(), slab = DS.named(new THREE.Group(), 'slab'); o.add(slab);
  const body = DS.box(SW, SH, ST, 'loss', { bevel: 2.4 }); body.position.set(0, -SH / 2, 0); slab.add(body);
  const text = DS.say(String(p.text || '−28.6%'));
  const face = DS.printFront(SW - 16, SH - 16, (c, cw, chh) => {
    let px = chh * .62; while (px > 4 && DS.textWidth(text, px, { face: 'numeral' }) > cw - 6) px -= .5;
    DS.text(c, text, cw / 2, chh / 2, px, { face: 'numeral', col: '#f6eadb', align: 'center', base: 'middle' });
  }, { ppu: 8 });
  face.position.set(0, 0, ST / 2 + .3); slab.add(DS.named(face, 'slab-figure'));
  o.userData.k = { slab };
  return o;
}
// where it rests: over the cap's front-right corner, tipped down to the right and turned a little to the camera
const REST = { x: 92, y: TOP + 52, z: 70, rz: -.36, ry: -.18, rx: .05 };
function update(o, p, ch) {
  const k = o.userData.k, d = DS.clamp01(ch.drop ?? 1);
  // it falls as a weight does, strikes at .82, rocks up a little and settles
  const fall = DS.clamp01(d / .82), y = REST.y + (1 - fall * fall) * 900;
  const rock = d > .82 ? Math.sin(Math.PI * (d - .82) / .18) * .07 : 0;
  k.slab.visible = d > .001;
  k.slab.position.set(REST.x, y + rock * 30, REST.z);
  k.slab.rotation.set(REST.rx, REST.ry, REST.rz * (d < .82 ? .4 + .6 * fall : 1) + rock);
}
