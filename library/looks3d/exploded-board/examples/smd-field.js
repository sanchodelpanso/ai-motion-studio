// A field of small parts over w × d (board level): rows of black resistors, cream capacitors, small dark chips and orange pads; in brings them up in a wave spreading from the field's middle.
function build(p) {
  const w = p.w || 120, d = p.d || 80, k = p.density || 1, f = field([
    { size: [1.6, .5, .8], col: P.black, count: Math.round(140 * k) },
    { size: [1, .6, .5], col: P.cream, count: Math.round(90 * k) },
    { size: [1.2, .12, 1.2], col: P.orange, count: Math.round(26 * k) },
    { size: [5, 1, 5], col: P.chip, count: Math.round(10 * k) },
    { size: [2.4, 1.6, 2.4], col: P.greyDark, count: Math.round(14 * k) },
  ], w, d, p.seed || 3);
  const g = new THREE.Group(); g.add(f.group);
  g.userData = { parts: f.parts, reach: Math.max(w, d) / 2 };
  return g;
}
function update(g, p, ch) {
  wave(g.userData.parts, ch.in, [0, 0], g.userData.reach);
}
