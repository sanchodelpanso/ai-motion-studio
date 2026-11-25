// A road on the paper: a dotted ink line along points [[x, z], …] (from the node's place), as the like's way from the
// phone's antenna to an inset; with dot over 0 the like's dot rides it, at k along it (0 the start, 1 the end).
// draw 0 → 1: how much of the line is drawn. col: the dots' colour ('' ink, signal, blue, wrong, right).
function build(p) {
  const pts = Array.isArray(p.points) && p.points.length > 1 ? p.points : [[0, 0], [100, 0]];
  const g = new THREE.Group(), line = dotted(pts, { r: Number(p.r) || .7, gap: Number(p.gap) || 3.2, col: ({ signal: P.signal, blue: P.blue, wrong: P.wrong, right: P.right })[p.col] || P.ink });
  g.add(line.group);
  const dot = likeDot(Number(p.dotR) || 2.4); g.add(dot);
  g.userData = { line, dot };
  return g;
}
function update(g, p, ch) {
  const u = g.userData;
  u.line.draw(ch.draw ?? 1);
  u.dot.visible = (ch.dot ?? 0) > 0;
  if (u.dot.visible) { const [x, z] = u.line.at(ch.k ?? 0); u.dot.position.set(x, .1, z); }
}
