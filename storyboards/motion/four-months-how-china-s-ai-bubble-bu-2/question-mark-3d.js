// A question mark bent from one thick charcoal wire on a thin needle stalk, with a round charcoal card dot pinned beneath.
// in: the stalk stands up, the wire draws on from the hook's top end down to the stem's foot, then the dot pops in.
// sway: seconds of rocking on the stalk (about 1.4 s a cycle), the dot trembling slightly.
function build(p, x) {
  const g = new THREE.Group(), pivot = new THREE.Group();
  g.add(pivot);
  const R = 1.0, RAD = 8, SEG = 120;
  // the '?' path in the xy plane, facing +z: hook from its top-left end, over the top, down into the stem
  const pts = [
    [-16, 41], [-14.5, 50], [-8.5, 57.5], [0, 60], [9, 58], [15.5, 52], [17, 45],
    [14.5, 38.5], [8.5, 33.5], [3, 29.5], [0.6, 25], [0, 20.5], [0, 16]
  ].map(([a, b]) => new THREE.Vector3(a, b, 0));
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const wireGeo = new THREE.TubeGeometry(curve, SEG, R, RAD, false);
  const wireMat = mat(P.charcoal);
  const wire = new THREE.Mesh(wireGeo, wireMat);
  pivot.add(wire);
  // rounded ends: one at the start, one riding the drawing head
  const capGeo = new THREE.SphereGeometry(R, 10, 8);
  const cap0 = new THREE.Mesh(capGeo, wireMat); cap0.position.copy(curve.getPointAt(0)); pivot.add(cap0);
  const tip = new THREE.Mesh(capGeo, wireMat); pivot.add(tip);
  // the needle stalk from the board up into the stem's foot
  const stalkH = 16.5;
  const stalkGeo = new THREE.CylinderGeometry(.22, .32, stalkH, 6); stalkGeo.translate(0, stalkH / 2, 0);
  const stalk = new THREE.Mesh(stalkGeo, flat(P.steel));
  pivot.add(stalk);
  // a small washer where the needle meets the board
  const footGeo = new THREE.CylinderGeometry(1.6, 1.8, .4, 14); footGeo.translate(0, .2, 0);
  const foot = new THREE.Mesh(footGeo, flat(P.steel));
  g.add(foot);
  // the dot: a round charcoal card 6 across, pinned on the stalk, its face to the camera
  const dotGrp = new THREE.Group(); dotGrp.position.set(0, 6.5, 1.0);
  const dotGeo = new THREE.CylinderGeometry(3, 3, .7, 28); dotGeo.rotateX(Math.PI / 2);
  const dot = new THREE.Mesh(dotGeo, [mat(P.charcoal), mat(P.charcoal), mat(P.charcoal)].length ? mat(P.charcoal) : mat(P.charcoal));
  dotGrp.add(dot);
  // a fine paper edge ring so the card reads as cut card
  const rimGeo = new THREE.TorusGeometry(3, .12, 4, 28);
  const rim = new THREE.Mesh(rimGeo, flat(P.muted)); rim.position.z = .36; dotGrp.add(rim);
  pivot.add(dotGrp);
  hand(pivot, 23, .4);
  g.userData = { pivot, wire, cap0, tip, stalk, foot, dotGrp, curve, SEG, RAD, baseRotY: pivot.rotation.y, baseRotZ: pivot.rotation.z };
  return g;
}

function update(obj, p, ch, x) {
  const u = obj.userData, k = Math.max(0, Math.min(1, ch.in ?? 1));
  // stalk stands up first
  const ks = Math.max(0, Math.min(1, k / .12));
  rise(u.stalk, ks); u.foot.visible = ks > .001;
  // wire draws on along its length
  const kw = Math.max(0, Math.min(1, (k - .1) / .68));
  const segs = Math.floor(ease(kw) * u.SEG + 1e-6);
  const n = segs * u.RAD * 6;
  u.wire.geometry.setDrawRange(0, n);
  u.wire.visible = n > 0;
  u.cap0.visible = kw > .001;
  u.tip.visible = kw > .001;
  if (kw > .001) u.tip.position.copy(u.curve.getPointAt(Math.max(.001, segs / u.SEG)));
  // the dot pops in with a short overshoot
  const kd = Math.max(0, Math.min(1, (k - .8) / .2));
  pop(u.dotGrp, kd);
  // sway: rocking on the stalk, timed by the channel's seconds
  const s = Math.max(0, ch.sway ?? 0);
  const env = Math.min(1, s / .3);
  const ang = Math.sin(s * Math.PI * 2 / 1.4) * .065 * env;
  u.pivot.rotation.z = u.baseRotZ + ang;
  u.pivot.rotation.y = u.baseRotY + Math.sin(s * Math.PI * 2 / 1.4 + .9) * .02 * env;
  const tr = Math.sin(s * Math.PI * 2 * 5.5) * .05 * env;
  u.dotGrp.rotation.z = tr;
  u.dotGrp.position.x = Math.sin(s * Math.PI * 2 * 4.3 + 1.3) * .15 * env;
}
