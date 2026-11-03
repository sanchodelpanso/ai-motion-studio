// Memory sticks (board level): count sticks standing on their edges along x, side by side, each a thin dark board with black chips and orange contacts; in drops them into their slots one after another.
function build(p) {
  const n = p.count || 2, len = p.len || 130, h = p.h || 30, gap = p.gap || 9, g = new THREE.Group(), sticks = [];
  for (let i = 0; i < n; i++) { const s = stick(len, h); s.position.z = (i - (n - 1) / 2) * gap; g.add(s); sticks.push(s); }
  g.userData = { sticks, h };
  return g;
}
function update(g, p, ch) {
  const u = g.userData;
  u.sticks.forEach((s, i) => settle(s, ch.in * (u.sticks.length + 1) - i, u.h * 2));
}
