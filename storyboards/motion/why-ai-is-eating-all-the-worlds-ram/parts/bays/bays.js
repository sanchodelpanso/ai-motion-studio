// Where the memory goes (the-oven on): four bays along the front of the table, each a low cream stand with small models
// of what it makes (everything else: a console, a car, a television; PCs: a laptop and a desktop; phones: three phones;
// servers: a server rack), its name on the stand's front and a flap counter of how many of the ten trays feed it.
// params.at [[x, z] × 4] from the node. Channels: n0…n3 (the counters, 0 … 10), dim0…dim3 (its models go dark: starved,
// 0 → 1), ask0…ask3 (a coral question mark rises over it, 0 → 1), up (the bays rise into place one after another, 0 → 1).
const NAMES = ['EVERYTHING ELSE', 'PCs', 'PHONES', 'SERVERS'];
function models(i) {
  const g = new THREE.Group();
  if (i === 0) {
    const con = DS.rbox(80, 18, 60, 'graphite.600', { r: 8 }); con.position.set(-60, 0, 0); g.add(con);
    const tv = DS.box(110, 66, 6, 'graphite.900', { bevel: 1.2 }); tv.position.set(30, 12, -20); g.add(tv); const st = DS.box(30, 12, 22, 'graphite.700'); st.position.set(30, 0, -20); g.add(st);
    const car = DS.rbox(70, 22, 34, 'cobalt.700', { r: 10 }); car.position.set(30, 0, 38); g.add(car); const cab = DS.rbox(40, 14, 28, 'cobalt.700', { r: 8 }); cab.position.set(26, 22, 38); g.add(cab);
  } else if (i === 1) {
    const lap = RAM.laptop(110); lap.position.set(-40, 0, 10); g.add(lap);
    const tower = DS.rbox(42, 96, 90, 'graphite.700', { r: 4 }); tower.position.set(60, 0, -10); g.add(tower);
  } else if (i === 2) {
    for (let j = 0; j < 3; j++) { const ph = RAM.phone(92); ph.rotation.y = -.2 + j * .2; ph.position.set(-55 + j * 55, 0, (j % 2) * 18); g.add(ph); }
  } else {
    const rack = DS.rbox(70, 150, 70, 'oven', { r: 4 }); g.add(rack);
    for (let j = 0; j < 8; j++) { const u = DS.box(60, 10, 2, 'graphite.950', { bevel: .4 }); u.position.set(0, 14 + j * 16, 35.5); g.add(u); }
  }
  return g;
}
function build(p) {
  const at = Array.isArray(p.at) && p.at.length === 4 ? p.at : [[0, 0], [420, 0], [840, 0], [1260, 0]];
  const o = new THREE.Group(), bays = [];
  at.forEach(([x, z], i) => {
    const b = DS.named(new THREE.Group(), `bay-${i + 1}`); b.position.set(x, 0, z); o.add(b);
    const stand = DS.rbox(320, 14, 200, 'card', { r: 10 }); b.add(stand);
    const name = DS.printFront(300, 12, (c, cw, chh) => DS.text(c, NAMES[i], cw / 2, chh / 2, 7.5, { face: 'strong', col: 'ink', align: 'center', base: 'middle', track: .1 }), { ppu: 10 });
    name.position.set(0, 7, 100.4); b.add(name);
    const m = models(i); m.position.set(0, 14, -10); b.add(m);
    const flaps = DS.flaps({ readings: Array.from({ length: 11 }, (_, v) => [String(v)]), h: 62, face: 'numeral' }); flaps.position.set(112, 14, 62); flaps.rotation.x = -.18; b.add(flaps);
    const ask = DS.printFront(70, 90, (c, cw, chh) => DS.text(c, '?', cw / 2, chh / 2, chh * .7, { face: 'numeral', col: 'ai', align: 'center', base: 'middle' }), { ppu: 6, lit: false });
    ask.material.transparent = true; ask.position.set(0, 230, 0); b.add(ask);
    bays.push({ b, m, flaps, ask });
  });
  o.userData.k = { bays };
  return o;
}
function update(o, p, ch, x) {
  const k = o.userData.k, t = x?.t ?? 0, up = DS.clamp01(ch.up ?? 1);
  k.bays.forEach((q, i) => {
    const u = DS.ease.out(DS.clamp01(up * 1.6 - i * .2)); q.b.visible = u > .002; q.b.scale.setScalar(Math.max(.001, u)); q.b.position.y = -(1 - u) * 60;
    DS.flapsSet(q.flaps, Math.max(0, Math.min(10, ch[`n${i}`] ?? 0)));
    DS.state(q.m, { pale: 0, show: 1 - DS.clamp01(ch[`dim${i}`] ?? 0) * .55 });
    const a = DS.clamp01(ch[`ask${i}`] ?? 0); q.ask.visible = a > .01; q.ask.material.opacity = a; q.ask.position.y = 200 + a * 30 + Math.sin(t * 2 + i) * 4 * a;
  });
}
