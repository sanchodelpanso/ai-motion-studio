// A memory box for the collector's scene only (staging, not an example): a plain rounded block standing on the paper,
// size across and h tall (default about half its size), white, or light grey (shade 'grey') when nothing points to it,
// its number (label) printed in ink on top. link draws its pointer, a thin ink line on the paper from a dot at its +x
// side across the gap of that many units into the next box (0 for none). in raises it and then draws its pointer on;
// an exit sinks it back into the paper.
function build(p) {
  const s = p.size || 14, h = p.h || s * .55, grey = p.shade === 'grey', g = new THREE.Group(), body = new THREE.Group();
  body.add(rbox(s, h, s, grey ? P.grey : P.white, { r: s * .14, bevel: Math.min(.8, h * .1), side: grey ? P.pinSide : P.whiteSide }));
  let print = null;
  if (p.label) { print = printed(s * .8, s * .8, p.label, { color: P.ink }); print.position.y = h + .02; body.add(print); }
  g.add(body);
  let link = null, dot = null;
  if (p.link > 0) {
    link = inkLine([[s / 2 + .8, 0], [s / 2 + p.link + 1, 0]], { width: .45, end: 'none' });
    dot = at(new THREE.Mesh(new THREE.CircleGeometry(.65, 16).rotateX(-Math.PI / 2), glow(P.ink)), s / 2 + .8, .04, 0); dot.userData.flat = true;
    g.add(link.group, dot);
  }
  g.userData = { body, print, link, dot };
  return g;
}
function update(g, p, ch) {
  const u = g.userData;
  rise(u.body, ch.in);
  if (u.print) reprint(u.print);
  if (u.link) { const k = (ch.in - .4) / .6; u.link.draw(k); u.dot.visible = k > 0; }
}
