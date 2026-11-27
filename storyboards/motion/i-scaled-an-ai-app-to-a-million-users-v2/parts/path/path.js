// A flow (the experiment and rate-limit pictures): a dashed line curving across the paper through p.points [[x, z]…]
// (mm from the node), an arrowhead at its end (p.head 0: none), beads riding along it. p.color ink (P.inkSoft), teal or coral; p.beads
// how many; p.bead the beads' colour (the line's by default). draw (0 → 1) the line runs out; flow (loops) the beads
// ride along, one way; beads (0 → 1) how many of them show.
function build(p) {
  const pts = Array.isArray(p.points) && p.points.length > 1 ? p.points : [[-200, 60], [0, -20], [200, 40]], col = String(p.color || P.inkSoft);
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 1.2, z)), false, 'centripetal'), L = curve.getLength(), o = new THREE.Group();
  const dash = Number(p.dash) || 14, gap = dash * .7, segs = [];
  const N = Math.max(40, Math.round(L / 3)), at = (u) => curve.getPointAt(Math.min(1, Math.max(0, u)));
  o.userData.k = { curve, L, segs, dash, gap, beads: [], drawn: -1, line: null, head: null, col };
  const g = new LINES.LineSegmentsGeometry(); g.setPositions([0, 0, 0, 0, 0, 0]);
  const m = new LINES.LineMaterial({ color: col, linewidth: 1.8, worldUnits: false }); m.userData.px = 1.8;
  const line = new LINES.LineSegments2(g, m); line.isLine2 = true; line.userData.noInk = true; line.userData.noAO = true; o.add(line); o.userData.k.line = line;
  const hg = new LINES.LineSegmentsGeometry(); hg.setPositions([0, 0, 0, 0, 0, 0]); const head = new LINES.LineSegments2(hg, m); head.isLine2 = true; head.userData.noInk = true; head.userData.noAO = true; o.add(head); o.userData.k.head = head;
  const nb = Number(p.beads ?? 2), bc = String(p.bead || (col === P.inkSoft ? P.teal : col));
  for (let i = 0; i < nb; i++) { const b = ball(Number(p.beadR) || 7, mat(bc)); b.name = 'path-bead'; o.add(b); o.userData.k.beads.push(b); }
  o.userData.k.at = at; o.userData.k.N = N;
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, dr = Math.round(clamp01(ch.draw ?? 1) * 100) / 100, fl = ch.flow ?? .35, bs = clamp01(ch.beads ?? 1);
  if (dr !== k.drawn) {
    k.drawn = dr; const arr = [], upto = k.L * dr;
    for (let s = 0; s < upto; s += k.dash + k.gap) { const a = k.at(s / k.L), b = k.at(Math.min(upto, s + k.dash) / k.L); arr.push(a.x, a.y, a.z, b.x, b.y, b.z); }
    k.line.geometry.setPositions(arr.length ? arr : [0, 0, 0, 0, 0, 0]); k.line.visible = arr.length > 0;
    if (dr > .05 && p.head !== 0) { const e = k.at(dr), t = k.curve.getTangentAt(Math.min(1, Math.max(0, dr - .001))).normalize(), n = new THREE.Vector3(-t.z, 0, t.x), hl = 16; const l1 = e.clone().addScaledVector(t, -hl).addScaledVector(n, hl * .6), l2 = e.clone().addScaledVector(t, -hl).addScaledVector(n, -hl * .6); k.head.geometry.setPositions([l1.x, l1.y, l1.z, e.x, e.y, e.z, l2.x, l2.y, l2.z, e.x, e.y, e.z]); k.head.visible = true; } else k.head.visible = false;
  }
  const n = k.beads.length;
  k.beads.forEach((b, i) => { const u = ((fl + i / n) % 1 + 1) % 1, on = i < Math.round(bs * n) && u <= dr; b.visible = on; if (on) { const q = k.at(u); b.position.set(q.x, 0, q.z); } });
}
