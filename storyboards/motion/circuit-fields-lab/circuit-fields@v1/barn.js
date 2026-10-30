// A long barn: pale-ochre walls under a slate gable roof running along x; in raises it out of the ground.
function build(p) {
  const w = p.w || 14, d = p.d || 6, h = p.h || 5;
  const g = new THREE.Group();
  const b = barn(w, d, h);
  g.add(b);
  g.userData = { body: b };
  rise(b, 0);
  return g;
}
function update(g, p, ch) {
  const k = ch && typeof ch.in === 'number' && isFinite(ch.in) ? Math.max(0, Math.min(1, ch.in)) : 0;
  rise(g.userData.body, k);
}
