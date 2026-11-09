// A round dark walnut coffee table: a 100 cm top 5 cm thick with a softly rounded edge, 35 cm high on three thick
// 16 cm cylinder legs set in from the edge; on it two loose, slightly crooked stacks of books and a shallow matte
// stoneware bowl. Centred on its origin, standing on y = 0.
// in: it lowers onto its legs from 20 cm above, the books and bowl riding on it (0 hidden, 1 standing).
function build(p, x) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const R = 50, T = 5, H = 35, legH = H - T;

  // walnut darkened well toward ink: a dark smoky brown rather than red, its grain laid in cm
  const dark = new THREE.Color(P.walnut).lerp(new THREE.Color(P.ink), .72), darkHex = '#' + dark.getHexString();
  const grainLight = '#' + new THREE.Color(P.walnut).lerp(new THREE.Color(P.taupe), .35).getHexString();
  const tone = new THREE.Color(P.paper).lerp(new THREE.Color(P.taupe), .25); // a neutral multiplier that pulls the red down
  const make = turn => () => {
    const t = grainTex('grainCoffeeInk', darkHex, P.walnutGrain, grainLight, 11);
    return new THREE.MeshStandardMaterial({ color: tone, map: tiled(t, 40, 120, turn), roughness: .5, bumpMap: tiled(t, 40, 120, turn), bumpScale: .3 });
  };
  const wood = cached('coffeeInk', make(false));
  const woodX = cached('coffeeInkX', make(true));

  // the top: a turned rim with a soft rounded edge, closed underneath
  const rim = lathe([[0, 0], [45, 0], [47.6, .3], [49.2, 1.1], [49.9, 2.5], [49.2, 3.9], [47.6, 4.7], [45, 5], [44, 5]], wood, 64);
  rim.position.y = legH; body.add(rim);
  // its flat face, grain running straight across in cm
  const faceGeo = keep('ctFace', () => {
    const c = new THREE.CircleGeometry(44.5, 64); c.rotateX(-Math.PI / 2);
    const pos = c.attributes.position, uv = c.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i), -pos.getZ(i));
    uv.needsUpdate = true; return c;
  });
  const face = new THREE.Mesh(faceGeo, woodX); face.position.y = legH + T - .02; body.add(face);

  // three thick cylinder legs, set in from the edge
  for (let i = 0; i < 3; i++) {
    const a = Math.PI / 2 + i * Math.PI * 2 / 3, leg = cyl(8, legH + .5, wood, 28);
    leg.position.set(Math.cos(a) * 27, 0, Math.sin(a) * 27); body.add(leg);
  }

  // two loose stacks of books, a little crooked
  const s1 = books(3, 7); s1.position.set(-13, H, 10); s1.rotation.y = .22; body.add(s1);
  const s2 = books(2, 12); s2.position.set(17, H, 4); s2.rotation.y = -.35; body.add(s2);

  // a shallow matte stoneware bowl toward the back
  const bowl = lathe([[0, 0], [5, 0], [6, .3], [9.5, 2.2], [12.4, 5.6], [13, 6.8], [12.4, 7], [11.6, 6.4], [8.8, 3.3], [5, 1.3], [0, 1.3]], ceramic(P.clay), 40);
  bowl.position.set(4, H, -24); body.add(bowl);

  g.userData.body = body;
  return g;
}
function update(g, p, ch, x) {
  settle(g.userData.body, ch.in ?? 0, 20);
}
