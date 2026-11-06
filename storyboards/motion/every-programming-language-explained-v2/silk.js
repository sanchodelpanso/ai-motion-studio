// The board's silkscreen, as a real board carries it: thin pale outlines round component footprints (boxes: [[x, z, w,
// d, turn], …]), corner ticks for the bigger ones, and their reference labels (labels: [[x, z, text, size, turn], …])
// printed small in a dim grey: legible up close, gone from far off.
function build(p) {
  const g = new THREE.Group(), frames = [], ink = '#5d636b';
  for (const [x, z, w, d, rot] of p.boxes || []) {
    const c = Math.cos(rot || 0), s = Math.sin(rot || 0), t = .28;
    const edge = (ox, oz, lw, ld) => frames.push([x + ox * c + oz * s, z - ox * s + oz * c, lw, ld, rot || 0]);
    if (w * d > 900) {
      // a big footprint gets corner ticks only, as boards mark sockets and slots
      const k = Math.min(w, d) * .18;
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { edge(sx * (w / 2 - k / 2), sz * d / 2, k, t); edge(sx * w / 2, sz * (d / 2 - k / 2), t, k); }
    } else { edge(0, -d / 2, w, t); edge(0, d / 2, w, t); edge(-w / 2, 0, t, d); edge(w / 2, 0, t, d); }
  }
  if (frames.length) {
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: new THREE.Color(ink), roughness: .8, metalness: 0 }), frames.length);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), sc = new THREE.Vector3();
    frames.forEach(([x, z, w, d, r], i) => { q.setFromAxisAngle(up, r); im.setMatrixAt(i, m4.compose(v.set(x, .1, z), q, sc.set(w, .04, d))); });
    im.instanceMatrix.needsUpdate = true; im.userData.flat = true; g.add(im);
  }
  for (const [x, z, text, size, rot] of p.labels || []) {
    const sz = Number(size) || 2.4, pr = printed(String(text).length * sz * .66 + 1, sz * 1.4, String(text), { color: '#666c74', size: sz, weight: 500, font: '"JetBrains Mono", Menlo, monospace' });
    pr.position.set(x, .12, z); pr.rotation.y = Number(rot) || 0; g.add(pr);
  }
  return g;
}
function update() {}
