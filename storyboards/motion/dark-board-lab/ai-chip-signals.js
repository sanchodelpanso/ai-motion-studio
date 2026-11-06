// The AI chip's signals (board level, 1 unit = 1 mm, on the motherboard's top: at.y 3): three orange lines leaving the
// middle socket's back edge, each bending at 45° like a trace, running along the board just in front of the main bus
// to the Rust, TypeScript and Python sockets (ending at the front of their chips' frames). rust, ts, py draw each line
// on with a spark at its head; flow then sends a spark along every line already drawn (each whole turn one spark).
const AI_PATHS = {
  rust: [[-10, 40], [-10, 26], [-22, 14], [-87, 14], [-99, 2], [-99, -4]],
  ts: [[8, 40], [8, 26], [20, 14], [153, 14], [165, 2], [165, -4]],
  py: [[18, 40], [18, 34], [30, 22], [219, 22], [231, 10], [231, -4]],
};
function __along(pts, s) {
  let left = s;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], l = Math.hypot(x1 - x0, z1 - z0);
    if (left <= l) return [x0 + (x1 - x0) * left / l, z0 + (z1 - z0) * left / l];
    left -= l;
  }
  return pts[pts.length - 1];
}
function build(p) {
  const g = new THREE.Group(), w = p.width || 1.6, lines = {};
  for (const k of Object.keys(AI_PATHS)) {
    const run = wire(AI_PATHS[k], { width: w, y: .06 });
    const spark = new THREE.Mesh(new THREE.SphereGeometry(w * 1.15, 12, 8), glow(P.signalHot));
    spark.userData.flat = true; spark.visible = false;
    g.add(run.group, spark);
    lines[k] = { run, spark };
  }
  g.userData = { lines, w };
  return g;
}
function update(g, p, ch) {
  const u = g.userData, turn = ch.flow > 0 ? ch.flow - Math.floor(ch.flow) : 0;
  for (const k of Object.keys(u.lines)) {
    const L = u.lines[k], kk = Math.max(0, Math.min(1, ch[k] || 0));
    L.run.draw(kk);
    L.spark.visible = kk >= 1 && ch.flow > 0;
    if (L.spark.visible) { const [x, z] = __along(AI_PATHS[k], eio(turn) * L.run.length); L.spark.position.set(x, .06 + .3, z); }
  }
}
