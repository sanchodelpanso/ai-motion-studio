// A caption in technical typography: a title in light sans capitals over a small mono line, lying flat on the board
// beside what it names (or standing, its face to the front, when stand is "yes"); col tints the title
const MONO = '"JetBrains Mono", Menlo, monospace';
function build(p) {
  const g = new THREE.Group(), W = Number(p.w) || 90, title = String(p.text || ''), sub = String(p.sub || '');
  const inner = new THREE.Group(); g.add(inner);
  const t = printed(W, 12, title, { color: p.col || P.chalk, size: 8, weight: 600 }); t.position.set(0, .3, 0); inner.add(t);
  if (sub) { const s = printed(W, 7, sub, { color: P.chalkSoft, size: 4.2, weight: 500, font: MONO }); s.position.set(0, .3, 9); inner.add(s); }
  if (p.stand === 'yes') { inner.rotation.x = Math.PI / 2; inner.position.y = 18; }
  g.userData.solid = true;   // words stay readable under the x-ray
  return g;
}
function update() {}
