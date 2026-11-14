// An M.2 SSD lying flat (80 × 22 mm, drawn 1.5 times its size): a cobalt board, its controller and cache chip near the
// gold contacts (with the key gap), two flash packages, a scatter of tiny parts and the half-moon screw notch at its far
// end. Parts named for the Blender round trip; pale turns it to an unlit model.
const L = 80, W = 22, T = .8, S = 1.5;

function build(p) {
  const o = new THREE.Group(), inner = new THREE.Group(), root = named(new THREE.Group(), 'ssd');
  inner.scale.setScalar(S); inner.add(root); o.add(inner);
  root.add(named(pcb(L, W, { t: T, col: P.board, seed: 81, ink: 'rgba(170,195,255,.22)', ppu: 14, r: .4 }), 'board'));
  // the screw notch, a gold half-ring at the far end
  root.add(named(print(6, 8, (x, w, d) => { x.strokeStyle = P.gold; x.lineWidth = 1.1; x.beginPath(); x.arc(0, d / 2, 2.4, -Math.PI / 2, Math.PI / 2); x.stroke(); }, { ppu: 40, y: T + .02, rough: .3 }), 'notch'));
  root.children.at(-1).position.x = -L / 2 + 3;
  root.add(named(at(chip(12, 12, 1.1, { mark: ['NVMe', 'CTRL'] }), 26, T, 0), 'controller'));
  root.add(named(at(chip(8, 10, .9, { mark: false }), 13, T, 1), 'dram'));
  root.add(named(at(chip(14, 18, 1.2, { mark: ['NAND', '1TB'] }), -6, T, 0), 'flash-1'));
  root.add(named(at(chip(14, 18, 1.2, { mark: ['NAND', '1TB'] }), -23, T, 0), 'flash-2'));
  root.add(named(passives(36, -32, -10, 34, 10, 82, T, .55), 'parts'));
  // the gold contacts at the near end (+x), the key gap among them
  const pins = [];
  for (let i = 0; i < 37; i++) { const z = -9.6 + i * .53; if (Math.abs(z - 4.1) < .6) continue; pins.push([L / 2 - 2.2, T, z, 3.4, .05, .32]); }
  root.add(named(boxes(pins, GOLD()), 'contacts'));
  return o;
}

function update(o, p, ch) { paleTo(o, ch.pale || 0); }
