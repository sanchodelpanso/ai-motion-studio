// Kubernetes' copies of one container (a Blender model drawn many times, p.src): p.cols a row, p.rows rows a layer,
// stacked in layers, p.dx / p.dz / p.dy apart (× p.sc). count: how many stand; they land in order, a row then a layer
// at a time. fresh: how many of p.pick ("3,17,…", in that order) are the new version: those turn teal.
function build(p) {
  const n = Number(p.n) || 96, k = { n, q: new THREE.Object3D(), im: null, col: new THREE.Color(), picks: String(p.pick || '').split(',').filter(t => t.length).map(Number) };
  const g = instanced(String(p.src), n, (im) => { k.im = im; for (let i = 0; i < n; i++) im.setColorAt(i, k.col.set('#ffffff')); });
  g.name = 'cluster'; g.userData.k = k; return g;
}
function update(g, p, ch) {
  const k = g.userData.k; if (!k.im) return;
  const n = k.n, cols = Number(p.cols) || 8, rows = Number(p.rows) || 4, S = Number(p.sc) || 1, dx = (Number(p.dx) || 205) * S, dz = (Number(p.dz) || 96) * S, dy = (Number(p.dy) || 88) * S, q = k.q;
  const count = ch.count || 0, fresh = Math.round(ch.fresh || 0), per = cols * rows;
  const order = k.order || (k.order = [...Array(cols).keys()].sort((x, y) => Math.abs(x - (cols - 1) / 2) - Math.abs(y - (cols - 1) / 2)));   // a row fills from its middle outward
  for (let i = 0; i < n; i++) {
    const layer = Math.floor(i / per), j = i % per, row = Math.floor(j / cols), col = order[j % cols], t = snap(clamp01(count - i));
    q.position.set((col - (cols - 1) / 2) * dx, layer * dy + (1 - t) * 110 * S, ((rows - 1) / 2 - row) * dz); q.scale.setScalar(Math.max(1e-4, t > .01 ? S : 0)); q.updateMatrix(); k.im.setMatrixAt(i, q.matrix);
    const f = k.picks.indexOf(i); k.im.setColorAt(i, k.col.set(f >= 0 && f < fresh ? P.teal : '#ffffff'));
  }
  k.im.instanceMatrix.needsUpdate = true; if (k.im.instanceColor) k.im.instanceColor.needsUpdate = true;
}
