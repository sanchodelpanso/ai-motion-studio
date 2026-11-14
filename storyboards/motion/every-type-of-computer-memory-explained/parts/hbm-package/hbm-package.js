// High-bandwidth memory beside its processor (a model of one package, 120 × 96 mm): a charcoal substrate, a silver
// silicon interposer, the processor's dark die in the middle and four towers of memory beside it, each eight thin cobalt
// dies stacked on a base die. Parts named for the Blender round trip (stack-1…4); pale turns it to an unlit model.
const SW = 120, SD = 96, ST = 3, IW = 96, ID = 70, IT = 1, LAYERS = 8, LT = .62, GAP = .16;

function tower(name) {
  const t = named(new THREE.Group(), name), W = 15, Dd = 21;
  t.add(rbox(W, .9, Dd, mat('#262a30', { rough: .4, metal: .3 }), { r: .2 }));
  const dies = [], gaps = [];
  for (let i = 0; i < LAYERS; i++) { const y = .9 + i * (LT + GAP); gaps.push([0, y, 0, W - .5, GAP, Dd - .5]); dies.push([0, y + GAP, 0, W, LT, Dd]); }
  t.add(boxes(dies, mat(P.blue, { rough: .32, env: .8 })));
  t.add(boxes(gaps, mat('#14161a', { rough: .8 })));
  return t;
}

function build(p) {
  const o = new THREE.Group(), root = named(new THREE.Group(), 'hbm'); o.add(root);
  root.add(named(rbox(SW, ST, SD, mat('#3a3f47', { rough: .48, env: .7 }), { r: 1.2 }), 'substrate'));
  root.add(named(passives(70, -58, -46, 58, 46, 61, ST, 1.1), 'capacitors'));
  root.add(named(at(rbox(IW, IT, ID, metal('#9aa0a8', .3), { r: .3 }), 0, ST, 0), 'interposer'));
  root.add(named(at(rbox(40, 1.6, 54, mat('#1c1f25', { rough: .2, metal: .45, env: 1.1 }), { r: .25 }), 0, ST + IT, 0), 'die'));
  [[-34, -15], [-34, 15], [34, -15], [34, 15]].forEach(([x, z], i) => root.add(at(tower(`stack-${i + 1}`), x, ST + IT, z)));
  return o;
}

function update(o, p, ch) { paleTo(o, ch.pale || 0); }
