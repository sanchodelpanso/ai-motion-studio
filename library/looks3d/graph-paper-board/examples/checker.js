// A checker (board level, 1 unit = 1 mm, about 60 × 44): a checkpoint gate standing in front of a program's run
// switch, inspecting code before it may run. It stands on y = 0 (on the motherboard, set at.y to its top: 3). The
// gate faces +z, its line at z = 12: a light grey sill, a tall post with a status lamp on top and the arm's hub, a
// short post with a fork, and a white barrier arm with charcoal bands hinged on the hub and resting in the fork; just
// behind it (z = -11) the run switch, a chunky black block on silver legs (a big tactile switch) with a grey collar and
// a big round white button printed with a ▶. side: which way the gate slides aside (-1, the default, to -x; 1 to +x).
// in raises it out of the paper part by part, the arm reaching across and the lamp last; reject turns the lamp red,
// flashes a red frame once round the gate's base and keeps the arm down (at 1 held red); pass turns the lamp green,
// lifts the arm and lights the run button green (pass wins over reject: a program fixed and checked again passes);
// aside slides the gate out of the way and dims it into the paper.
const ZG = 12, ZS = -11, SLIDE = 46, LIFT = 82 * Math.PI / 180;
const C = { paper: new THREE.Color(P.paper), unlit: new THREE.Color(P.greyDark), wrong: new THREE.Color(P.wrong), right: new THREE.Color(P.right), white: new THREE.Color(P.white), ink: new THREE.Color(P.ink), print: new THREE.Color(P.print) };

// own(mesh, list): the mesh given materials of its own, cloned from the shared ones, so update may tint them without
// touching anyone else's; each remembers its first colour, and the engine's fade keeps it on the mesh (owner)
function own(mesh, list) {
  const one = (m) => { const c = m.clone(); c.userData = { owner: mesh.uuid, base: c.opacity, col: c.color.clone() }; list.push(c); return c; };
  mesh.material = Array.isArray(mesh.material) ? mesh.material.map(one) : one(mesh.material);
  return mesh;
}
// mine(mesh): a mesh whose material was made for it alone (update sets its colour), marked as its own for the fade
function mine(mesh) { mesh.material.userData = { owner: mesh.uuid, base: mesh.material.opacity }; return mesh; }
// shine(mesh, f): a glowing mesh of our own shown at f of full strength; f is kept as the material's base, so the
// engine's fade (base × the node's opacity) still applies to it
function shine(mesh, f) {
  const m = mesh.material, a = m.opacity / (m.userData.base || 1), k = Math.max(1e-4, f);
  m.userData.base = k; m.opacity = k * a; mesh.visible = f > .002;
}
// play(s): the run button's ▶, a rounded triangle s across lying flat on y = 0, pointing +x
function play(s) {
  const pts = [[s * .52, 0], [-s * .34, s * .5], [-s * .34, -s * .5]], r = s * .13, sh = new THREE.Shape();
  pts.forEach(([cx, cy], i) => {
    const [ax, ay] = pts[(i + 2) % 3], [bx, by] = pts[(i + 1) % 3], la = Math.hypot(ax - cx, ay - cy), lb = Math.hypot(bx - cx, by - cy);
    const x0 = cx + (ax - cx) / la * r, y0 = cy + (ay - cy) / la * r, x1 = cx + (bx - cx) / lb * r, y1 = cy + (by - cy) / lb * r;
    if (i) sh.lineTo(x0, y0); else sh.moveTo(x0, y0);
    sh.quadraticCurveTo(cx, cy, x1, y1);
  });
  sh.closePath();
  const g = new THREE.ShapeGeometry(sh, 4); g.rotateX(-Math.PI / 2);
  return g;
}
const span = (v, a, b) => Math.max(0, Math.min(1, ((v || 0) - a) / (b - a)));

function build(p) {
  const g = new THREE.Group(), gate = new THREE.Group(), sw = new THREE.Group(), tint = [];
  const part = (o) => { o.traverse(m => { if (m.isMesh) own(m, tint); }); return o; };
  // the gate: the sill, the tall post with the arm's hub, the short post with its fork
  const sill = part(rbox(58, 2.2, 10, P.whiteSide, { r: 2.6, bevel: .5, side: P.grey }));
  const post = new THREE.Group();
  post.add(rbox(11, 22, 10, P.light, { r: 2.2, bevel: .8, side: P.whiteSide }));
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 4.8, 12).rotateX(Math.PI / 2), mat(P.greyDark));
  hub.position.set(7, 14.7, 0); post.add(hub);
  post.position.set(-21, 2.2, 0); part(post);
  const rest = new THREE.Group();
  rest.add(rbox(6, 13, 6, P.light, { r: 1.6, bevel: .6, side: P.whiteSide }));
  for (const z of [-2.4, 2.4]) rest.add(at(rbox(5, 3, 1.2, P.light, { r: .5, side: P.whiteSide }), 0, 13, z));
  rest.position.set(21, 2.2, 0); part(rest);
  // the arm: hinged on the hub just off the tall post (lifted, it stands clear of the lamp), its middle at the fork's
  // height; reach holds it so in can extend it
  const hinge = new THREE.Group(), reach = new THREE.Group();
  reach.add(at(rbox(40, 3.4, 3.4, P.white, { r: 1.1, bevel: .5, side: P.whiteSide }), 20, -1.7, 0));
  for (const x of [10, 20, 30]) reach.add(at(rbox(2.6, 3.8, 3.8, P.board, { r: 1.2, bevel: .5, side: P.boardSide }), x, -1.9, 0));
  hinge.add(part(reach)); hinge.position.set(-14, 16.9, 0);
  // the status lamp: a dark collar and a low-poly dome, unlit grey until a verdict lights it
  const lamp = new THREE.Group();
  lamp.add(part(cyl(4.4, 1.6, P.black, 14)));
  const lens = mine(new THREE.Mesh(new THREE.SphereGeometry(3.8, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: P.greyDark, flatShading: true })));
  lens.position.y = 1.6; lamp.add(lens);
  lamp.position.set(-21, 24.2, 0);
  // reject's red frames round the gate's base: a bold one that flashes in, a fine one that stays
  // (on a board they lie just over its print, which is see-through and pulled toward the camera: so they are drawn
  // after it and pulled further, as printed() is, or the print hides them)
  const held = outline(66, 18, 1.4, { col: P.wrong, r: 5, y: .1 }), flash = outline(67.4, 19.4, 2.8, { col: P.wrong, r: 5.7, y: .14 });
  for (const f of [held, flash]) { f.renderOrder = 1; Object.assign(f.material, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); }
  gate.add(sill, post, rest, hinge, lamp, flash, held);
  gate.position.z = ZG;

  // the run switch: a black block on four silver legs (black, as the look's chips are, so it shows on a board too), a
  // grey collar, the big round button with its ▶ in ink
  const body = new THREE.Group(), button = new THREE.Group();
  body.add(rbox(28, 10, 24, P.blackTop, { r: 3.6, bevel: 1.1, side: P.black }));
  for (const sx of [-1, 1]) for (const z of [-7, 7]) body.add(at(rbox(3.6, 1.2, 2.6, P.pin, { r: .5, side: P.pinSide }), sx * 14.6, 0, z));
  body.add(at(cyl(11, 1.2, P.greyDark, 26), 0, 10, 0));
  const capGeo = new THREE.CylinderGeometry(9, 9, 3.6, 24); capGeo.translate(0, 1.8, 0);
  const cap = mine(new THREE.Mesh(capGeo, new THREE.MeshLambertMaterial({ color: P.white, flatShading: true })));
  const tri = mine(new THREE.Mesh(play(8.6), new THREE.MeshLambertMaterial({ color: P.ink, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })));
  tri.position.y = 3.62; tri.userData.flat = true;
  button.add(cap, tri); button.position.y = 11.2;
  sw.add(body, button); sw.position.z = ZS;

  g.add(gate, sw);
  g.userData = { gate, sill, post, rest, hinge, reach, lamp, lens, flash, held, body, button, cap, tri, tint, side: p.side > 0 ? 1 : -1, lampCol: new THREE.Color() };
  return g;
}

function update(g, p, ch) {
  const u = g.userData, rj = ch.reject || 0, ps = ch.pass || 0, as = ch.aside || 0, dim = .5 * eio(as);
  // in: the switch rises, then the sill and the posts; the button comes up, the arm reaches across, the lamp tops it
  rise(u.body, span(ch.in, 0, .45)); rise(u.sill, span(ch.in, .08, .4)); rise(u.post, span(ch.in, .14, .55)); rise(u.rest, span(ch.in, .22, .6));
  rise(u.button, span(ch.in, .4, .78));
  const r = ease(span(ch.in, .5, .9)); u.reach.visible = r > .001; u.reach.scale.x = Math.max(.001, r);
  grow(u.lamp, span(ch.in, .62, 1));
  // the verdict on the lamp: it switches on red for reject; for pass it goes out and switches on green
  const red = span(rj, 0, .12) * (1 - span(ps, 0, .1)), green = span(ps, .1, .22), lit = Math.max(red, green);
  u.lampCol.copy(C.unlit).lerp(C.wrong, red).lerp(C.right, green).lerp(C.paper, dim);
  u.lens.material.color.copy(u.lampCol); u.lens.material.emissive.copy(u.lampCol).multiplyScalar(.45 * lit * (1 - dim));
  // reject: a bold red frame flashes in once round the gate's base and thins, as it lands, into the fine frame that
  // holds (pass clears them)
  const shown = span(ch.in, .6, 1) * (1 - dim);
  shine(u.flash, .92 * span(rj, .12, .2) * (1 - span(rj, .45, .7)) * shown);
  u.flash.scale.setScalar(1 + .3 * (1 - ease(span(rj, .12, .5))));
  shine(u.held, .85 * span(rj, .4, .62) * (1 - green) * shown);
  // pass: the arm lifts, then the run button lights green
  u.hinge.rotation.z = LIFT * eio(span(ps, .22, .8));
  const b = ease(span(ps, .66, 1));
  u.cap.material.color.copy(C.white).lerp(C.right, b); u.cap.material.emissive.copy(C.right).multiplyScalar(.3 * b);
  u.tri.material.color.copy(C.ink).lerp(C.print, b);
  // aside: the gate slides out of the way and dims
  u.gate.position.x = u.side * SLIDE * eio(as);
  for (const m of u.tint) m.color.copy(m.userData.col).lerp(C.paper, dim);
}
