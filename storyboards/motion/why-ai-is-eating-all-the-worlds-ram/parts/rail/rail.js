// The machines' road (a-new-oven): a small rail line across the paper from an outline map of the Netherlands printed at
// its start, a queue of empty flat cars waiting on a siding beside it, and one long crate (params.logo on its side) on a car arriving
// along it. params.len the line's length (mm, along +x). Channels: arrive (the crate's car runs from the map to the
// line's end, 0 → 1), on (the line and the map drawn, 0 → 1).
function build(p) {
  const len = Number(p.len) || 900, o = new THREE.Group(), g = DS.named(new THREE.Group(), 'rail'); o.add(g);
  const map = DS.print(220, 220, (c, cw, cd, s) => {
    const k = s?.k ?? 1;
    // the Netherlands, simplified: its coast and borders as one outline
    const pts = [[.42, .02], [.58, .04], [.7, .1], [.84, .06], [.95, .16], [.9, .32], [.98, .44], [.88, .56], [.86, .7], [.78, .78], [.72, .96], [.6, .9], [.5, .98], [.38, .86], [.18, .84], [.06, .72], [.14, .62], [.08, .5], [.22, .4], [.26, .26], [.34, .12]];
    c.strokeStyle = 'rgba(22,18,16,.8)'; c.lineWidth = 2; c.fillStyle = 'rgba(214,154,42,.18)';
    c.beginPath(); pts.slice(0, Math.max(2, Math.round(pts.length * k))).forEach(([x, y], i) => i ? c.lineTo(x * cw, y * cd) : c.moveTo(x * cw, y * cd)); if (k >= 1) c.closePath(); c.fill(); c.stroke();
    if (k >= 1) DS.text(c, 'NL', cw * .48, cd * .5, 22, { face: 'numeral', col: 'ink', align: 'center', base: 'middle' });
  }, { ppu: 3, state: { k: 0 } });
  map.position.set(-120, 0, 0); g.add(map);
  const railM = DS.mat('graphite.300', { material: 'alu' }), sleepers = [];
  for (const s of [-14, 14]) g.add(DS.line([0, 4, s], [len, 4, s], 4, railM));
  for (let x = 10; x < len; x += 34) sleepers.push([x, 0, 0, 10, 3, 46]);
  g.add(DS.boxes(sleepers, '#8a6a46'));
  const car = () => { const c = new THREE.Group(); const b = DS.box(120, 8, 50, 'graphite.700', { bevel: 1 }); b.position.y = 6; c.add(b); for (const x of [-40, 40]) for (const z of [-14, 14]) { const wh = DS.cyl(6, 4, 'graphite.900'); wh.rotation.x = Math.PI / 2; wh.position.set(x, 6, z + Math.sign(z) * 2); c.add(wh); } return c; };
  // the queue of empty cars waits on a siding beside the line
  for (const sz of [-84, -56]) g.add(DS.line([80, 4, sz], [len * .8, 4, sz], 4, railM));
  const cars = []; for (let i = 0; i < 4; i++) { const c = car(); c.position.set(140 + i * 135, 0, -70); g.add(c); cars.push(c); }
  const mover = car(); g.add(DS.named(mover, 'rail-crate-car'));
  const crate = DS.box(150, 70, 56, '#c9a46c', { bevel: 1.5 }); crate.position.y = 14; mover.add(crate);
  const id = String(p.logo || 'asml-logo');
  const side = DS.printFront(130, 50, (c, cw, chh) => { if (!DS.logo(c, id, 6, 6, cw - 12, chh - 12, { tint: '#1f2a52' })) DS.text(c, 'ASML', cw / 2, chh / 2, 18, { face: 'strong', col: '#1f2a52', align: 'center', base: 'middle' }); }, { ppu: 8, state: { r: '' } });
  side.position.set(0, 49, 28.3); mover.add(side);
  o.userData.k = { map, mover, side, id, len, cars };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, a = DS.ease.inOut(DS.clamp01(ch.arrive ?? 0)), on = DS.clamp01(ch.on ?? 1);
  DS.reprint(k.map, { k: Math.round(on * 20) / 20 });
  DS.reprint(k.side, { r: DS.ready(k.id) });
  k.mover.visible = (ch.arrive ?? 0) > .001; k.mover.position.x = -60 + a * (k.len - 30);
}
