// The motherboard (1 unit = 1 mm): a notched slate-teal plate, its top etched with planes, traces and vias, long orange slots along its front edge, orange contacts on one side, mounting points at its corners; in settles it into place from above.
function build(p) {
  const w = p.w || 300, d = p.d || 220, t = 3, seed = p.seed || 1, g = new THREE.Group(), body = new THREE.Group();
  const outline = notched(w, d, [['n', .62, .8, 14], ['e', .12, .3, 10], ['s', .08, .2, 12], ['w', .55, .72, 9]]);
  const holes = [[-w / 2 + 9, -d / 2 + 9, 2.6], [w / 2 - 9, -d / 2 + 9, 2.6], [-w / 2 + 9, d / 2 - 9, 2.6], [w / 2 - 9, d / 2 - 9, 2.6]];
  body.add(slab(outline, t, P.board, P.boardSide, holes));
  // the etched top, cut to the outline
  const top = surface(w, d, `board-${w}x${d}-${seed}`, (c, W, D) => {
    c.beginPath(); outline.forEach(([x, z], i) => i ? c.lineTo(x + W / 2, z + D / 2) : c.moveTo(x + W / 2, z + D / 2)); c.closePath();
    for (const [x, z, r] of holes) { c.moveTo(x + W / 2 + r, z + D / 2); c.arc(x + W / 2, z + D / 2, r, 0, Math.PI * 2); }
    c.clip('evenodd');
    circuitry(c, W, D, seed, { planes: 60, traces: 140, vias: 420, pads: 50 });
  }, 12);
  top.position.y = t + .02; body.add(top);
  // long orange slots along the front, contacts down the right
  for (const [x, len] of [[-w * .22, w * .36], [w * .2, w * .3]]) body.add(at(box(len, .8, 4, P.orange), x, t, d / 2 - 12));
  const fingers = edge(d * .4, 3, P.orange); fingers.rotation.y = Math.PI / 2; fingers.position.set(w / 2 - 5, t, -d * .05); body.add(fingers);
  for (const [x, z] of holes) { const ring = new THREE.Mesh(new THREE.RingGeometry(2.8, 4.6, 24).rotateX(-Math.PI / 2), mat(P.grey)); ring.position.set(x, t + .05, z); ring.userData.flat = true; body.add(ring); }
  g.add(body);
  g.userData = { body };
  return g;
}
function update(g, p, ch) {
  settle(g.userData.body, ch.in, 60);
}
