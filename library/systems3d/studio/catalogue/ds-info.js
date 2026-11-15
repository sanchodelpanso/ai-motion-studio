// The system's information: tags flat to the screen (one with a second line, one on a part) and one standing in the
// world, values in pockets on a tape (one changing, one lit), a row of bits, a highlight outline round a chip.
function build() {
  const g = new THREE.Group(), U = g.userData;
  const board = DS.pcb(130, 1.6, 90, { role: 'board', holes: [[-58, -38, 2.2], [58, -38, 2.2], [-58, 38, 2.2], [58, 38, 2.2]] });
  board.position.set(-120, 0, 0); g.add(board);
  const chip = DS.chip(34, 34, 3, { pins: 'quad', pitch: 1.7, label: 'L2' }); chip.position.set(-20, 1.6, -6); board.add(chip);
  const ring = DS.outline(52, 52, 8, .8); ring.position.set(-140, 6, -6); g.add(ring);
  const mem = DS.chip(30, 15, 2.2, { pins: 'two', pitch: 1.5 }); mem.position.set(32, 1.6, 22); board.add(mem);
  // tags: placed above, each leader to its part (to: from the tag's place)
  const t1 = DS.tag({ text: 'Cache', to: [33, -24, 36] }); t1.position.set(-173, 30, -42); g.add(t1);
  const t2 = DS.tag({ text: 'Non-volatile', sub: 'Remembers at 0 V', to: [-46, -24, -10] }); t2.position.set(-42, 28, 32); g.add(t2);
  const t3 = DS.tag({ mount: 'world', text: 'RAM', size: 5, yaw: 30, to: [-24, 2, -14] }); t3.position.set(-50, 0, 52); g.add(t3);
  // values: a readout mid-change (0x0C sliding to 0x0D) and one lit
  const r1 = DS.readout(54, 24, { v: '0x0D' }); r1.position.set(40, 0, -44); g.add(r1);
  const r2 = DS.readout(54, 24, { v: '42' }); r2.position.set(40, 0, -6); g.add(r2);
  const cells = DS.cells('10110010', { size: 9, gap: 2.4 }); cells.position.set(70, 0, 34); g.add(cells);
  const r3 = DS.readout(38, 24, { v: '7' }); r3.position.set(118, 0, -26); g.add(r3);
  Object.assign(U, { t1, t2, t3, r1, r2, r3 });
  return g;
}
function update(g, p, ch, x) {
  const U = g.userData, t = (x && x.t) || 0;
  for (const tag of [U.t1, U.t2, U.t3]) DS.tagSet(tag, { on: 1, t });
  DS.readoutSet(U.r1, { v: '0x0D', prev: '0x0C', k: .45 });
  DS.readoutSet(U.r2, { v: '42', light: 1 });
  DS.readoutSet(U.r3, { v: '7' });
}
