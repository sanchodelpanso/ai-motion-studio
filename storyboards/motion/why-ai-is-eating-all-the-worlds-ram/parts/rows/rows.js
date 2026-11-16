// Copies of Intel's 1103 in neat rows on the paper (memory-company: "It was Intel's first hit"): params.cols × params.rows
// small graphite chips with gold lids, params.dx × params.dz apart. Channel n: how far they have spread, 0 (none) → 1
// (all), filling row by row from the front-left one, each landing with a small drop.
function build(p) {
  const cols = Number(p.cols) || 8, rows = Number(p.rows) || 3, dx = Number(p.dx) || 78, dz = Number(p.dz) || 46, o = new THREE.Group();
  const bodyG = DS.shared('rowsBody', () => new ADD.RoundedBoxGeometry(46, 6, 15, 2, 1).translate(0, 6.5, 0));
  const lidG = DS.shared('rowsLid', () => new THREE.BoxGeometry(24, .6, 9).translate(0, 9.8, 0));
  const legG = DS.shared('rowsLegs', () => { const list = []; for (let i = 0; i < 9; i++) for (const s of [1, -1]) list.push([new THREE.BoxGeometry(1.6, 4, 1).translate(0, 2, 0), DS.M4(-19 + i * 4.75, 0, s * 8)]); return DS.merged(list); });
  const N = cols * rows, mk = (g, look) => { const m = new THREE.InstancedMesh(g, typeof look === 'string' ? DS.mat(look) : look, N); m.castShadow = true; m.receiveShadow = true; m.count = 0; o.add(m); return m; };
  const body = mk(bodyG, DS.mat('oldChip')), lid = mk(lidG, 'contact'), legs = mk(legG, 'contact');
  o.userData.k = { body, lid, legs, cols, rows, dx, dz, N, seen: '' };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, n = DS.clamp01(ch.n ?? 1) * k.N, key = n.toFixed(2);
  if (k.seen === key) return; k.seen = key;
  const m = new THREE.Matrix4(); let c = 0;
  for (let j = 0; j < k.rows; j++) for (let i = 0; i < k.cols; i++) {
    const idx = j * k.cols + i, f = DS.clamp01(n - idx); if (f <= 0) continue;
    m.makeTranslation(i * k.dx, (1 - DS.ease.out(f)) * 40, j * k.dz);
    k.body.setMatrixAt(c, m); k.lid.setMatrixAt(c, m); k.legs.setMatrixAt(c, m); c++;
  }
  for (const im of [k.body, k.lid, k.legs]) { im.count = c; im.instanceMatrix.needsUpdate = true; }
}
