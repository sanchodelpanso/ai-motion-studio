// The cache, as a shape on the road: a chip package (100 mm square) with three dies of static memory stacked in steps,
// the biggest (L3) at the bottom and the smallest (L1) on top, each dark silicon covered in cobalt arrays of identical
// cells, gold pads round each step. Parts named for the Blender round trip; pale turns it to an unlit model.
const SW = 100, ST = 3;
const TIERS = [[84, 3.2, 'l3', '#24408f'], [62, 3.2, 'l2', '#2c54c6'], [40, 3.2, 'l1', '#4f72d6']];

function arrays(x, w, d, col) {
  const n = w > 60 ? 4 : w > 50 ? 3 : 2, g = 1.4, cw = (w - g * (n + 1)) / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const x0 = g + i * (cw + g), z0 = g + j * (cw + g);
    x.fillStyle = col; x.fillRect(x0, z0, cw, cw);
    x.fillStyle = 'rgba(230,238,255,.2)';
    for (let k = x0 + .5; k < x0 + cw; k += .7) x.fillRect(k, z0, .14, cw);
    for (let k = z0 + .5; k < z0 + cw; k += .7) x.fillRect(x0, k, cw, .14);
  }
}

function build(p) {
  const o = new THREE.Group(), root = named(new THREE.Group(), 'cache-chip'); o.add(root);
  root.add(named(rbox(SW, ST, SW, mat('#3a3f47', { rough: .48, env: .7 }), { r: 1.1 }), 'substrate'));
  root.add(named(passives(48, -47, -47, 47, 47, 5, ST, 1.2), 'capacitors'));
  let y = ST;
  for (const [w, h, name, col] of TIERS) {
    const t = named(new THREE.Group(), name); t.position.y = y; root.add(t);
    t.add(rbox(w, h, w, mat('#1c1f25', { rough: .22, metal: .4, env: 1.1 }), { r: .3 }));
    t.add(print(w - 2, w - 2, (x, W, D) => arrays(x, W, D, col), { ppu: 12, y: h + .015, rough: .4 }));
    const pads = [];
    for (let i = -w / 2 + 2; i <= w / 2 - 2; i += 1.6) for (const s of [-1, 1]) { pads.push([i, h, s * (w / 2 - .9), .8, .05, .8]); pads.push([s * (w / 2 - .9), h, i, .8, .05, .8]); }
    t.add(named(boxes(pads, GOLD()), `${name}-pads`));
    y += h;
  }
  return o;
}

function update(o, p, ch) { paleTo(o, ch.pale || 0); }
