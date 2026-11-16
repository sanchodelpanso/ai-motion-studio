// Magnetic core memory, the memory Intel's 1103 replaced: a hand-sized panel (120 mm square) — a brown phenolic frame round
// a woven grid of tiny ferrite rings, each threaded on crossing copper wires and turned alternately left and right.
// Channel pale: an unlit model (it goes pale as it is replaced), 0 → 1.
const S = 120, N = 16;
function build(p) {
  const o = new THREE.Group(), g = DS.named(new THREE.Group(), 'core-panel'); o.add(g);
  const frame = DS.slab([[-S / 2, -S / 2], [S / 2, -S / 2], [S / 2, S / 2], [-S / 2, S / 2]], 4, '#6a4a2c', '#4d3520', []);
  g.add(frame);
  // the window the rings hang in: a darker square lying a hair above the frame
  const win = DS.box(S - 22, .4, S - 22, '#2a1d12', { bevel: .1 }); win.position.y = 4; g.add(win);
  const pitch = (S - 30) / (N - 1), x0 = -(S - 30) / 2, y = 5.4;
  // the wires: copper, across and along
  const wires = [];
  for (let i = 0; i < N; i++) { const t = x0 + i * pitch; wires.push([t, y - .15, 0, .25, .25, S - 26], [0, y - .15, t, S - 26, .25, .25]); }
  g.add(DS.named(DS.boxes(wires.map(([x, yy, z, w, h, d]) => [x, yy, z, w, h, d]), '#b8743e'), 'core-wires'));
  // the rings
  const ringG = DS.shared('coreRing', () => new THREE.TorusGeometry(1.7, .62, 8, 18));
  const rings = new THREE.InstancedMesh(ringG, DS.mat('#2b2522', { material: 'satinDark' }), N * N), m = new THREE.Object3D();
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    m.position.set(x0 + i * pitch, y + .3, x0 + j * pitch); m.rotation.set(Math.PI / 2 - .5, 0, ((i + j) % 2 ? 1 : -1) * Math.PI / 4); m.updateMatrix(); rings.setMatrixAt(i * N + j, m.matrix);
  }
  rings.castShadow = true; g.add(DS.named(rings, 'core-rings'));
  o.userData.k = { g };
  return o;
}
function update(o, p, ch) { DS.state(o.userData.k.g, { pale: DS.clamp01(ch.pale ?? 0) }); }
