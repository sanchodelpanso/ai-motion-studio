// A lavender water tower on its legs; in raises it.
function build(p) { const g = new THREE.Group(); g.add(waterTower(p.h || 9)); return g; }
function update(g, p, ch) { rise(g, ch.in); }
