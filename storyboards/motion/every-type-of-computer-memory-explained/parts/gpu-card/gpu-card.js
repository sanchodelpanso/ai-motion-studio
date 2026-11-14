// A graphics card, bare (a model of one, 176 × 96 mm): a charcoal board, the graphics processor in the middle (its
// substrate and die), eight black memory chips round it (VRAM), the power stages and their chokes and capacitors to one
// side, gold contacts along its bottom edge and a brushed steel bracket with its display ports at its end. Parts named
// for the Blender round trip; pale turns it to an unlit model.
const W = 176, D = 96, T = 1.6;

function build(p) {
  const o = new THREE.Group(), root = named(new THREE.Group(), 'gpu-card'); o.add(root);
  root.add(named(pcb(W, D, { col: P.char, seed: 41, t: T }), 'board'));
  // the processor: substrate, die and its capacitors
  const gx = 18, gz = -6, gpu = named(new THREE.Group(), 'gpu'); gpu.position.set(gx, T, gz); root.add(gpu);
  gpu.add(rbox(42, 2.2, 42, mat('#3a3f47', { rough: .48, env: .7 }), { r: .8 }));
  gpu.add(at(rbox(25, 1.1, 25, mat('#1c1f25', { rough: .2, metal: .45, env: 1.1 }), { r: .25 }), 0, 2.2, 0));
  gpu.add(passives(30, -20, -20, 20, 20, 43, 2.2, .9));
  // its memory: eight chips round it
  const vram = named(new THREE.Group(), 'vram'); root.add(vram);
  for (const [x, z, r] of [[-13, -38, 0], [9, -38, 0], [31, -38, 0], [53, -38, 0], [-13, 26, 0], [9, 26, 0], [53, 26, 0], [62, -6, Math.PI / 2]]) {
    const c = at(chip(14, 12, 1.1, { mark: ['G7', '2GB'], ppu: 10 }), x, T, z); c.rotation.y = r; vram.add(c);
  }
  // power: chokes, stages and solid capacitors in a row
  const power = named(new THREE.Group(), 'power'); root.add(power);
  for (let i = 0; i < 6; i++) {
    power.add(at(rbox(7, 5, 7, mat('#4a4f57', { rough: .45, metal: .3 }), { r: .8 }), -60 + i * 8.6, T, -28));
    power.add(at(rbox(5, 1, 5, P.epoxy, { r: .3 }), -60 + i * 8.6, T, -18));
    power.add(at(cyl(2.6, 7, metal('#b6bbc2', .3), { seg: 24 }), -60 + i * 8.6, T, -8));
  }
  root.add(named(passives(60, -70, 0, 0, 30, 44, T, 1), 'board-parts'));
  // the gold contacts along its bottom edge (+z), a gap for the key
  const pins = [];
  for (let i = 0; i < 82; i++) { const x = -50 + i * 1.0; if (Math.abs(x + 39) < .9) continue; pins.push([x, T, D / 2 - 4, .6, .05, 6.5]); }
  root.add(named(boxes(pins, GOLD()), 'contacts'));
  // the bracket: brushed steel standing at its end, with its ports
  const br = named(new THREE.Group(), 'bracket'); br.position.set(-W / 2 - .8, 0, 0); root.add(br);
  br.add(at(rbox(1.2, 22, D + 8, metal('#c3c7cc', .3), { r: .3 }), 0, -6, 0));
  for (let i = 0; i < 4; i++) br.add(at(rbox(7, 7, 13, mat('#15171a', { rough: .6 }), { r: 1 }), 4, T, -30 + i * 18));
  return o;
}

function update(o, p, ch) { paleTo(o, ch.pale || 0); }
