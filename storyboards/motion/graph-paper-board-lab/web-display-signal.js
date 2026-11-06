// Staging for the web-display hero scene: the signal along the board, the look's glowing wire along points [[x, z], …]
// at height y (3.06 on the motherboard's top), width wide. in draws it on from its first point, a spark at its head;
// at 1 it lies there whole and glowing. live sends pale sparks along the lit line (a number: each whole turn every
// spark runs it once; pulses of them, evenly spaced), so a held signal keeps moving.
function build(p) {
  const pts = Array.isArray(p.points) && p.points.length > 1 ? p.points : [[-60, 0], [60, 0]];
  const w = Number(p.width) || 1.8, y = Number(p.y) || .06, g = new THREE.Group();
  const line = wire(pts, { width: w, y });
  g.add(line.group);
  const segs = [];
  let L = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], l = Math.hypot(x1 - x0, z1 - z0);
    segs.push({ x0, z0, x1, z1, l, from: L }); L += l;
  }
  const pulses = [];
  for (let i = 0; i < (Number(p.pulses) || 3); i++) {
    const s = new THREE.Mesh(__shared(`sigPulse${w}`, () => new THREE.SphereGeometry(w * .95, 12, 8)), glow(P.signalHot));
    s.userData.flat = true; g.add(s); pulses.push(s);
  }
  g.userData = { line, segs, L, pulses, y };
  return g;
}
function update(g, p, ch) {
  const u = g.userData, k = Math.max(0, Math.min(1, ch.in || 0)), live = ch.live || 0;
  u.line.draw(k);
  u.pulses.forEach((s, i) => {
    const f = live - Math.floor(live) + i / u.pulses.length, e = f - Math.floor(f);
    s.visible = k >= 1 && live > 0;
    if (!s.visible) return;
    const d = e * u.L, sg = u.segs.find(q => d <= q.from + q.l) || u.segs[u.segs.length - 1], a = (d - sg.from) / (sg.l || 1);
    s.position.set(sg.x0 + (sg.x1 - sg.x0) * a, u.y + .3, sg.z0 + (sg.z1 - sg.z0) * a);
  });
}
