// A low pale oak sideboard on a recessed plinth, 180 wide × 65 high × 45 deep, its front facing +z: an open shelf at
// the left with books lying in it, three wide drawers at the right with routed finger pulls along their top edges.
// On top, a loose group of three matte ceramics (a tall pale jug-vase, a small clay bud vase, a wide sand bowl) and a
// small crooked stack of books. in: it settles onto its plinth from 20 cm above, ceramics with it; hidden at 0.
function build(p) {
  const W = 180, H = 65, D = 45, PL = 8, g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const oakV = oak(), oakX = oak(null, true), oakD = oak('deep'), oakDX = oak('deep', true);
  const put = (m, x, y, z, ry) => { m.position.set(x, y, z); if (ry) m.rotation.y = ry; body.add(m); return m; };

  // the recessed plinth, set back 4 cm at the front and sides, darker in its shadow
  put(box(W - 8, PL, D - 7, oakDX), 0, 0, -1.5);

  // the carcass: bottom, sides, top, back, the divider between shelf and drawers
  const y0 = PL + 2, topY = H - 3, inner = topY - y0;
  put(box(W, 2, D, oakX), 0, PL, 0);
  for (const sx of [-1, 1]) put(box(2, inner, D, oakV), sx * (W / 2 - 1), y0, 0);
  put(box(W, 3, D, oakX), 0, topY, 0);
  put(box(W - 4, inner, 1.5, oakV), 0, y0, -D / 2 + .75);
  const divX = -33;
  put(box(2, inner, D - 1.5, oakV), divX, y0, .75);

  // the open shelf at the left, a middle shelf and books lying in both bays
  const bayL = -W / 2 + 2, bayW = divX - 1 - bayL, bayC = bayL + bayW / 2, midY = y0 + inner / 2 - 1;
  put(box(bayW, 2, D - 3, oakX), bayC, midY, .5);
  put(books(4, 7), bayC - 2, y0, 3, .04);
  put(books(2, 12), bayC + 3, midY + 2, 4, -.06);

  // the drawer bay: a dark reveal behind three wide fronts, each with a routed pull along its top edge
  const dL = divX + 1, dR = W / 2 - 2, dW = dR - dL, dC = (dL + dR) / 2, gap = .4, fh = (inner - gap * 4) / 3, fz = D / 2 - 1;
  put(box(dW, inner, 1, oakD), dC, y0, D / 2 - 2.6);
  const fw = dW - gap * 2, pullW = 38, side = (fw - pullW) / 2, cut = 2.6;
  for (let i = 0; i < 3; i++) {
    const y = y0 + gap + i * (fh + gap);
    put(box(fw, fh - cut, 2, oakX), dC, y, fz);
    put(box(side, cut, 2, oakX), dC - fw / 2 + side / 2, y + fh - cut, fz);
    put(box(side, cut, 2, oakX), dC + fw / 2 - side / 2, y + fh - cut, fz);
    put(box(pullW, cut, .8, oakDX), dC, y + fh - cut, fz - .6);   // the routed finger pull, cut into the front
  }

  // on top: the ceramics in a loose group of three, and a small crooked stack of books
  const top = H;
  const jug = new THREE.Group();
  jug.add(lathe([[0, 0], [4.6, 0], [5.8, .8], [6.6, 6], [6.4, 12], [5.4, 18], [4, 23], [3.5, 26.5], [4.3, 29.4], [3.9, 29.8], [3.1, 27], [3.1, 23]], ceramic(P.ceramic)));
  jug.add(rod([[5.8, 21, 0], [9, 20.5, 0], [10, 15, 0], [6.6, 9.5, 0]], .85, ceramic(P.ceramic), true));
  put(jug, -66, top, -4, -2.3);
  put(lathe([[0, 0], [2.8, 0], [3.8, 1.6], [4.1, 5.5], [2.8, 9.5], [1.4, 12.2], [1.9, 13.4], [1.4, 13.6], [1, 11.2]], ceramic(P.clay)), -55, top, 4);
  put(lathe([[0, 0], [5.5, 0], [7.5, .6], [11.5, 2.8], [14.5, 6], [14, 6.3], [11, 3.6], [6, 1.5], [0, 1.4]], ceramic(P.sand)), -34, top, 1);
  const stack = books(3, 21); put(stack, 52, top, 2, .14);

  g.userData.body = body;
  return g;
}
function update(g, p, ch) {
  settle(g.userData.body, ch.in ?? 0, 20);
}
