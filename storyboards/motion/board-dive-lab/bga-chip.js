// A chip (board level, 1 unit = 1 mm): a dark package with its faint grid on an olive substrate, a gold corner mark, solder balls under it; in drops it into place, lift raises it off the board and its lid off the substrate (an exploded view).
function build(p) {
  const s = p.size || 40, h = p.h || 4, g = new THREE.Group(), pkg = chipPackage(s, h, { lid: p.lid || .72, grid: p.grid || 18, balls: p.balls || 14 });
  g.add(pkg.group);
  g.userData = { pkg, s, h };
  return g;
}
function update(g, p, ch) {
  const u = g.userData;
  settle(u.pkg.group, ch.in, u.s * 1.5);
  if (ch.in >= 1) lift(u.pkg.group, ch.lift, u.s * .35);
  lift(u.pkg.lid, ch.lift, u.s * .55, u.h * .24);
}
