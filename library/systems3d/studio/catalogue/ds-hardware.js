// The system's hardware: a logic board (natural edges, plated holes and notches, a quad chip, memory chips, small parts
// kept clear of them), a memory stick in the memory role with its gold fingers, and the loose pieces side by side.
function build() {
  const g = new THREE.Group();
  // the logic board
  const board = DS.pcb(200, 1.6, 130, { role: 'board', notches: [[-60, 1, 3.5], [60, 1, 3.5]], holes: [[-92, -57, 2.6], [92, -57, 2.6], [-92, 57, 2.6], [92, 57, 2.6]] });
  board.position.set(-120, 0, 0); g.add(board);
  const top = 1.6, chips = [{ x: -30, z: -8, w: 40, d: 40 }, { x: 45, z: -30, w: 30, d: 15 }, { x: 45, z: 10, w: 30, d: 15 }];
  const cpu = DS.chip(40, 40, 3.4, { pins: 'quad', pitch: 1.7, label: 'CPU' }); cpu.position.set(-30, top, -8); board.add(cpu);
  for (const c of chips.slice(1)) { const m = DS.chip(c.w, c.d, 2.2, { pins: 'two', pitch: 1.5 }); m.position.set(c.x, top, c.z); board.add(m); }
  const free = (x, z, u) => !chips.some(c => Math.abs(x - c.x) < c.w / 2 + u * 2.4 && Math.abs(z - c.z) < c.d / 2 + u * 2.4) && Math.hypot(Math.abs(x) - 92, Math.abs(z) - 57) > 9;
  const parts = DS.parts(200, 130, 5, 7, free, 46); parts.position.y = top; board.add(parts);
  // the memory stick: the memory role's board, its chips on the two long sides, the gold fingers along its near edge
  const stick = DS.pcb(133, 1.2, 31, { role: 'boardMemory', notches: [[-18, 1, 1.4]], r: 1 });
  stick.position.set(125, 0, -40); g.add(stick);
  const fingers = DS.fingers(122, 64, 4.2, .2); fingers.position.set(0, 1.2, 31 / 2 - 2.6); stick.add(fingers);
  for (let i = 0; i < 4; i++) { const m = DS.chip(15, 10, 1.3, { pins: 'two', pitch: 1.1 }); m.position.set(-46 + i * 31, 1.2, -3); stick.add(m); }
  // the loose pieces: the three small parts, a bare package
  [['cap', 7], ['res', 7], ['ind', 8]].forEach(([k, u], i) => { const p = DS.smd(k, u); p.scale.setScalar(2.2); p.position.set(84 + i * 26, 0, 26); g.add(p); });
  const bare = DS.chip(22, 22, 2.6, { pins: 'none', label: 'SSD' }); bare.position.set(164, 0, 30); g.add(bare);
  return g;
}
