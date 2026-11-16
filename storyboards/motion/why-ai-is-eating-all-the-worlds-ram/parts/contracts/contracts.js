// The biggest buyers' contracts (who-gets-the-trays): params.n sealed folders standing on small stands in a row
// (params.gap apart), each a manila folder with a coral wax seal and the year it runs to printed on its front.
// Channels: n how many stand (rising one after another, 0 → n), years (the printed year running 2027 → 2028 → 2029, 0 → 2).
function build(p) {
  const n = Math.max(1, Number(p.n) || 14), gap = Number(p.gap) || 86, o = new THREE.Group(), items = [];
  const front = DS.print(54, 40, (c, cw, cd, s) => {
    DS.text(c, 'CONTRACT', cw / 2, cd * .28, 5.2, { face: 'strong', col: 'ink', align: 'center', base: 'middle', track: .12 });
    c.fillStyle = 'rgba(40,30,20,.25)'; for (let i = 0; i < 3; i++) c.fillRect(cw * .14, cd * .45 + i * 4, cw * .72, 1.2);
    DS.text(c, `TO ${s?.y ?? 2027}`, cw / 2, cd * .86, 6.4, { face: 'numeral', col: 'ai', align: 'center', base: 'middle' });
  }, { ppu: 14, state: { y: 2027 } });
  const tex = front.material;
  for (let i = 0; i < n; i++) {
    const it = DS.named(new THREE.Group(), `contract-${i + 1}`); it.position.x = i * gap; o.add(it);
    const stand = DS.box(64, 4, 30, 'graphite.700', { bevel: .6 }); it.add(stand);
    const folder = new THREE.Group(); folder.position.set(0, 4, 0); folder.rotation.x = -.18; it.add(folder);
    const body = DS.box(60, 82, 3, '#d9b77e', { bevel: .5 }); body.position.z = -1.5; folder.add(body);
    const tab = DS.box(20, 6, 3, '#d9b77e', { bevel: .4 }); tab.position.set(-14, 82, -1.5); folder.add(tab);
    const seal = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 1.6, 24), DS.mat('coral.600', { material: 'satin' })); seal.rotation.x = Math.PI / 2; seal.position.set(0, 26, .6); folder.add(seal);
    const f = new THREE.Mesh(front.geometry, tex); f.rotation.x = Math.PI / 2; f.position.set(0, 58, .2); folder.add(f);
    items.push({ it });
  }
  o.userData.k = { items, front };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, n = ch.n ?? k.items.length, y = Math.round(Math.max(0, Math.min(2, ch.years ?? 0)));
  DS.reprint(k.front, { y: 2027 + y });
  k.items.forEach((q, i) => { const f = DS.ease.out(DS.clamp01(n - i)); q.it.visible = f > .002; q.it.position.y = -(1 - f) * 40; q.it.scale.setScalar(Math.max(.001, f)); });
}
