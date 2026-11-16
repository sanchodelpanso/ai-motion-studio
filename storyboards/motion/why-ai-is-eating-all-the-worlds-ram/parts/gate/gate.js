// A barrier gate across a path (cxmt): a dark post with a striped arm that comes down, and a small paper tag on the post
// (params.text). params.len the arm's length (mm). Channel close: the arm down, 0 (up) → 1 (shut; .5 half closed);
// on: the gate rises into place, 0 → 1.
function build(p) {
  const len = Number(p.len) || 420, o = new THREE.Group(), g = DS.named(new THREE.Group(), 'gate'); o.add(g);
  const foot = DS.box(60, 8, 60, 'graphite.700', { bevel: 1 }); g.add(foot);
  const post = DS.box(34, 150, 34, 'graphite.800', { bevel: 2 }); g.add(post);
  const pivot = DS.named(new THREE.Group(), 'gate-arm'); pivot.position.set(0, 128, 20); g.add(pivot);
  const stripes = DS.print(len, 18, (c, cw, cd) => { for (let x = 0; x < cw; x += 40) { c.fillStyle = (x / 40) % 2 ? '#f1ece2' : '#d9421a'; c.fillRect(x, 0, 40, cd); } }, { ppu: 3 });
  const arm = DS.box(len, 18, 10, '#f1ece2', { bevel: 1 }); arm.position.set(len / 2, -9, 0); pivot.add(arm);
  stripes.rotation.x = Math.PI / 2; stripes.position.set(len / 2, 0, 5.2); pivot.add(stripes);
  const tag = DS.printFront(150, 40, (c, cw, chh) => { c.fillStyle = '#f4efe4'; DS.rr(c, 0, 0, cw, chh, 3); c.fill(); DS.text(c, String(p.text || 'US DEFENSE DEPT'), cw / 2, 14, 7.5, { face: 'strong', col: 'ink', align: 'center', base: 'middle', track: .06 }); DS.text(c, String(p.sub || '1260H LIST'), cw / 2, 29, 9, { face: 'numeral', col: 'loss', align: 'center', base: 'middle' }); }, { ppu: 10 });
  tag.position.set(0, 70, 17.5); g.add(tag);
  o.userData.k = { g, pivot };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, c = DS.clamp01(ch.close ?? 0), on = DS.ease.out(DS.clamp01(ch.on ?? 1));
  k.g.visible = on > .002; k.g.scale.setScalar(Math.max(.001, on));
  k.pivot.rotation.set(0, 0, (1 - DS.ease.inOut(c)) * Math.PI / 2 * .95);
}
