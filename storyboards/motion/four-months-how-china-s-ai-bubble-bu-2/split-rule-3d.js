// The contradiction frame's one vertical rule: a thin upright strip of charcoal-printed white card, 2 wide, 1 deep and
// p.height tall, standing on the board; its cut edges a shade darker. in stands it up out of the board (rise) and,
// leaving, sinks it back in.
function build(p) {
  const g = new THREE.Group(), H = Math.max(1, p.height ?? 180);
  const body = new THREE.Group();

  // the strip itself: charcoal print on its faces, its cut edges (the two narrow sides and the top) a shade lighter-darker grey
  const geo = new THREE.BoxGeometry(2, H, 1); geo.translate(0, H / 2, 0);
  const face = mat(P.charcoal), edge = mat(P.muted);
  // order: +x, -x, +y, -y, +z, -z
  const strip = new THREE.Mesh(geo, [edge, edge, edge, face, face, face]);
  body.add(strip);

  // a hair of white card core showing along the top cut, where the blade went through the print
  const core = box(1.9, .25, .4, P.card, P.dim);
  core.position.y = H - .05;
  body.add(core);

  // the foot where it meets the board: a slightly wider sliver of the same printed card, as if slotted in
  const foot = box(2.4, .5, 1.3, P.charcoal, P.muted);
  body.add(foot);

  g.add(body);
  g.userData = { body, H };
  return g;
}

function update(g, p, ch) {
  const u = g.userData, k = ch.in ?? 1;
  // 0: sunk flat into the board, not drawn; 1: standing whole
  rise(u.body, k);
}
