// A small dial gauge standing on its foot (altman): a cream face with ticks round a half circle, a dark needle, and the
// value in big figures under the needle when params.show is set (the PC's 5%; the server's has none). params.r its
// radius (mm). Channel v: the needle, 0 → 1; on: it stands up, 0 → 1.
function build(p) {
  const R = Number(p.r) || 60, o = new THREE.Group(), stand = DS.named(new THREE.Group(), 'gauge'); o.add(stand);
  const foot = DS.box(R * 1.4, 3, R * .6, 'graphite.700', { bevel: .6 }); foot.position.z = -R * .2; stand.add(foot);
  const card = new THREE.Group(); card.rotation.x = -.16; stand.add(card);
  const body = DS.box(R * 2.3, R * 1.55, 3, 'card', { bevel: .8 }); body.position.z = -1.5; card.add(body);
  const face = DS.printFront(R * 2.2, R * 1.45, (c, cw, chh, s) => {
    const cx = cw / 2, cy = chh * .78, r = R * .92;
    c.strokeStyle = DS.color('ink'); c.lineWidth = R * .025;
    for (let i = 0; i <= 10; i++) { const a = Math.PI + Math.PI * i / 10; c.beginPath(); c.moveTo(cx + Math.cos(a) * r * .82, cy + Math.sin(a) * r * .82); c.lineTo(cx + Math.cos(a) * r * (i % 5 ? .92 : .98), cy + Math.sin(a) * r * (i % 5 ? .92 : .98)); c.stroke(); }
    c.strokeStyle = DS.color('ai'); c.lineWidth = R * .05; c.beginPath(); c.arc(cx, cy, r * .72, Math.PI * 1.8, Math.PI * 2); c.stroke();
    if (p.show) DS.text(c, String(p.show), cx, chh * .62, R * .3, { face: 'numeral', col: 'ink', align: 'center', base: 'middle' });
  }, { ppu: Math.max(4, 300 / R) });
  face.position.set(0, R * .775, .05); card.add(face);
  const needle = DS.named(new THREE.Group(), 'gauge-needle'); needle.position.set(0, R * .775 - R * 1.45 / 2 + R * 1.45 * .22, 1.2); card.add(needle);
  const nm = new THREE.Mesh(new THREE.BoxGeometry(R * .05, R * .82, 1.2).translate(0, R * .41, 0), DS.mat('ink')); needle.add(nm);
  const hub = DS.cyl(R * .07, 2, 'ink'); hub.rotation.x = Math.PI / 2; needle.add(hub);
  o.userData.k = { stand, needle };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, v = DS.clamp01(ch.v ?? 0), on = DS.ease.out(DS.clamp01(ch.on ?? 1));
  k.stand.visible = on > .002; k.stand.scale.setScalar(Math.max(.001, on));
  k.needle.rotation.set(0, 0, Math.PI / 2 - Math.PI * v);
}
