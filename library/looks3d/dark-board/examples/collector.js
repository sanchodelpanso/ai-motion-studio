// The garbage collector (board or die level, about 25 long, 19 wide and 15 tall to its lamp): a small toylike sweeping
// robot facing +x, its origin the middle of where it stands on the paper. A rounded white body, a little lidded bin, on
// two dark wheels; a cream lamp on its lid; two ink dot eyes on a light face; a little charcoal scoop in front on two
// arms hinged at the body's sides, a light blade along its lip. label: a number the carried box prints in ink ('' for
// none). in raises it out of the paper, its lamp last. sweep is a number: each whole turn one sweep: the scoop swings
// down flat onto the paper and back up, the body dips and nods into it and the lamp blinks orange once. At a half turn
// the scoop lies on the paper, its seat 7 in front of the origin, and the lamp is lit: hold it there and drive the
// robot forward to scoop up a box standing in its way. carry 0: the scoop empty; 1: a small grey box (5.4 across) held
// in its seat, as when it takes away a memory box nothing points to.
// the scoop's lift at rest (rad), how far the body dips into a sweep and nods (rad), the scoop's hinge on the body [x, y]
const UP = .45, DIP = .8, NOD = .06, HINGE = [.6, 6.4];
// plate(profile, t, colour, edge): a flat part cut to a side profile [[x, y], …], t thick across z, centred on z = 0
function plate(pts, t, col, edge) {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), { depth: t, bevelEnabled: false, curveSegments: 4 });
  g.translate(0, 0, -t / 2);
  return new THREE.Mesh(g, [mat(col), mat(edge || col)]);
}
// bar(len, w, t, colour, edge): a flat bar with round ends from (0, 0) along +x, w wide, t thick across z
function bar(len, w, t, col, edge) {
  const pts = [];
  for (let i = 0; i <= 6; i++) { const a = -Math.PI / 2 + i / 6 * Math.PI; pts.push([len + Math.cos(a) * w / 2, Math.sin(a) * w / 2]); }
  for (let i = 0; i <= 6; i++) { const a = Math.PI / 2 + i / 6 * Math.PI; pts.push([Math.cos(a) * w / 2, Math.sin(a) * w / 2]); }
  return plate(pts, t, col, edge);
}
// axle(r, len, colour, seg): a short cylinder lying along z, centred: a wheel, a hub, a hinge pin
function axle(r, len, col, seg) {
  const g = new THREE.CylinderGeometry(r, r, len, seg || 16); g.rotateX(Math.PI / 2);
  return new THREE.Mesh(g, mat(col));
}
function build(p) {
  const g = new THREE.Group(), all = new THREE.Group(), body = new THREE.Group(), top = new THREE.Group(), shell = new THREE.Group();
  const scoop = new THREE.Group(), load = new THREE.Group(), lamp = new THREE.Group();
  // two dark wheels with light hubs: round, so they read the same however far they have turned
  for (const s of [-1, 1]) {
    all.add(at(axle(3.5, 2.4, P.black, 20), -5.6, 3.5, s * 7.75));
    all.add(at(axle(1.6, .3, P.light, 14), -5.6, 3.5, s * 9.05));
    all.add(at(axle(.6, .3, P.greyDark, 10), -5.6, 3.5, s * 9.3));
  }
  // the body: a rounded white bin with a lid, its light face and ink eyes, nodding about the scoop's hinge
  top.position.set(HINGE[0], HINGE[1], 0); shell.position.set(-HINGE[0], -HINGE[1], 0); top.add(shell); body.add(top);
  shell.add(at(rbox(14.4, 8.1, 12.8, P.white, { r: 2.8, bevel: 1, side: P.whiteSide }), -5, 1.9, 0));
  shell.add(at(rbox(15, 2, 13.4, P.white, { r: 3.1, bevel: .8, side: P.whiteSide }), -5, 10, 0));
  const face = rbox(4.2, .35, 6.8, P.white, { r: 1.4, side: P.grey }); face.rotation.z = -Math.PI / 2;
  shell.add(at(face, 2.15, 6.95, 0));
  for (const s of [-1, 1]) {
    const e = axle(.95, .3, P.ink, 14), glint = axle(.28, .1, P.white, 8); e.rotation.y = glint.rotation.y = Math.PI / 2;
    shell.add(at(e, 2.65, 7.25, s * 1.8), at(glint, 2.84, 7.6, s * 1.8 + .32));
  }
  // the lamp: a cream beacon on a dark collar, lit orange (and haloed) as it blinks
  lamp.add(cyl(2, .6, P.board, 14));
  const prof = [[0, 0], [1.6, 0], [1.6, 1]];
  for (let i = 1; i <= 4; i++) { const a = i / 4 * Math.PI / 2; prof.push([1.6 * Math.cos(a), 1 + 1.6 * Math.sin(a)]); }
  const lit = new THREE.MeshLambertMaterial({ color: new THREE.Color(P.latch), emissive: new THREE.Color(0, 0, 0), flatShading: true });
  const beacon = at(new THREE.Mesh(new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), 12), lit), 0, .6, 0);
  lit.userData = { owner: beacon.uuid, base: 1 };
  const halo = at(new THREE.Mesh(new THREE.SphereGeometry(2.8, 16, 10), glow(P.signal, .22)), 0, 1.8, 0); halo.userData.flat = true;
  lamp.add(beacon, halo);
  shell.add(at(lamp, -7, 12, 0));
  // the hinge pins at the body's sides
  for (const s of [-1, 1]) { body.add(at(axle(.55, 2.2, P.greyDark, 10), HINGE[0], HINGE[1], s * 7.1)); body.add(at(axle(1, .4, P.grey, 14), HINGE[0], HINGE[1], s * 7.9)); }
  // the scoop, from its hinge, drawn lying flat on the paper as it is when the body has dipped into a sweep
  const y0 = DIP - HINGE[1];
  scoop.position.set(HINGE[0], HINGE[1], 0);
  scoop.add(at(rbox(8.4, .6, 13.6, P.board, { r: .5, side: P.boardSide }), 6.8, y0, 0));
  scoop.add(at(rbox(.7, 4.4, 13.6, P.board, { r: .3, side: P.boardSide }), 2.95, y0, 0));
  scoop.add(at(rbox(1.1, .35, 12.2, P.light, { r: .3, side: P.grey }), 10.35, y0 + .6, 0));
  for (const s of [-1, 1]) {
    scoop.add(at(plate([[2.6, y0], [11, y0], [11, y0 + .9], [3.6, y0 + 4.4], [2.6, y0 + 4.4]], .7, P.boardSide, P.board), 0, 0, s * 6.45));
    const arm = at(bar(4.9, 1.8, 1, P.board, P.boardSide), 0, 0, s * 7.3); arm.rotation.z = Math.atan2(-2.6, 4); scoop.add(arm);
  }
  // the carried box, in the seat against the scoop's back
  load.add(rbox(5.4, 4.4, 5.4, P.grey, { r: .9, bevel: .35, side: P.pinSide }));
  const label = String(p.label ?? ''), print = label ? printed(4.2, 4.2, label, { color: P.ink }) : null;
  if (print) { print.position.y = 4.42; load.add(print); }
  scoop.add(at(load, 6.35, y0 + .6, 0));
  body.add(scoop);
  all.add(body);
  g.add(all);
  g.userData = { all, body, top, scoop, load, lamp, lit, halo, print, off: new THREE.Color(P.latch), on: new THREE.Color(P.signal) };
  return g;
}
function update(g, p, ch) {
  const u = g.userData;
  rise(u.all, ch.in / .8);
  grow(u.lamp, (ch.in - .55) / .45);
  // a sweep each whole turn: the scoop down over its first 45%, a beat flat on the paper, up again over the last 45%
  const k = ch.sweep - Math.floor(ch.sweep), down = k < .45 ? eio(k / .45) : k <= .55 ? 1 : eio((1 - k) / .45), bob = Math.sin(Math.PI * k) ** 2;
  u.scoop.rotation.z = UP * (1 - down);
  u.body.position.y = -DIP * bob;
  u.top.rotation.z = -NOD * bob;
  // the lamp blinks orange once, brightest while the scoop lies on the paper
  const b = k > .28 && k < .72 ? Math.sin(Math.PI * (k - .28) / .44) ** 2 : 0;
  u.lit.color.copy(u.off).multiplyScalar(1 - b);
  u.lit.emissive.copy(u.on).multiplyScalar(b);
  u.halo.visible = b > .02; u.halo.scale.setScalar(Math.max(.001, b));
  const c = eio(ch.carry); u.load.visible = c > .001; u.load.scale.setScalar(Math.max(.001, c));
  if (u.print) reprint(u.print);
}
