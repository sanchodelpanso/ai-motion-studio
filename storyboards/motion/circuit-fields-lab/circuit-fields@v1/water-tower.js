// A lavender water tower: a round lavender tank on four thin pale legs; in raises it out of the ground.
function build(p) {
  const g = new THREE.Group();
  const h = (p && typeof p.h === 'number' && p.h > 0) ? p.h : 12;
  const tower = waterTower(h);
  g.add(tower);
  g.userData = { tower };
  rise(tower, 0);
  return g;
}
function update(g, p, ch) {
  const k = ch && typeof ch.in === 'number' ? Math.max(0, Math.min(1, ch.in)) : 0;
  rise(g.userData.tower, k);
}
