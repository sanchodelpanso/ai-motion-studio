// One reference pointing at a memory box (die level, 1 unit = 1 µm): a chunky arrow as the look draws its pointer (a
// square shaft and a four-sided head), its tip at the origin, standing over what it points at: place it on a box's top
// (a memory box on a die's pad: y 24). lean tips it over about its tip (degrees, + leans its tail to +x), so two can
// point at one box from either side. It comes in orange (the signal: a reference being taken), turns red when it is
// wrong and green when it is right. in drops it onto what it points at; red turns it red; ok turns it green (ok wins
// over red); away lifts it off and shrinks it to nothing, as a reference that is let go.
const C = { signal: new THREE.Color(P.signal), wrong: new THREE.Color(P.wrong), right: new THREE.Color(P.right), white: new THREE.Color('#ffffff') };
// a flat-shaded material of a mesh's own, for a colour that changes as it plays (the engine's fade keeps it)
function own(mesh, col) {
  const m = new THREE.MeshLambertMaterial({ color: new THREE.Color(col), flatShading: true });
  m.userData = { owner: mesh.uuid, base: 1 };
  return m;
}
const clamp = (k) => Math.max(0, Math.min(1, k));

function build(p) {
  const len = Number(p.len) || 30, hw = len * .32, g = new THREE.Group(), lean = new THREE.Group(), body = new THREE.Group();
  const head = new THREE.Mesh(new THREE.ConeGeometry(hw, len * .38, 4), null);
  head.material = own(head, P.signal);
  head.rotation.set(Math.PI, Math.PI / 4, 0); head.position.y = len * .19;
  const shaft = rbox(len * .15, len * .64, len * .15, P.signal, { r: len * .03, bevel: len * .02 });
  shaft.material = own(shaft, P.signal);
  shaft.position.y = len * .36;
  // a little lighter cap on the tail, so it reads as a solid toy part from above
  const cap = rbox(len * .19, len * .05, len * .19, P.signalHot, { r: len * .04 });
  cap.material = own(cap, P.signalHot);
  cap.position.y = len;
  body.add(head, shaft, cap);
  lean.rotation.z = -(Number(p.lean) || 0) * Math.PI / 180;
  lean.add(body);
  g.add(lean);
  g.userData = { len, body, mats: [head.material, shaft.material], cap: cap.material, c: new THREE.Color() };
  return g;
}

function update(g, p, ch) {
  const u = g.userData, len = u.len;
  // in: dropped from above onto what it points at; away: lifted off again and shrunk away
  const e = ease(ch.in || 0), off = eio(ch.away || 0);
  u.body.visible = e > .001 && off < .999;
  u.body.position.y = (1 - e) * len * 1.2 + off * len * .9;
  u.body.scale.setScalar(Math.max(.001, Math.min(1, .4 + .6 * e) * (1 - off)));
  // its colour: the signal, turning red when wrong, green when right
  const red = clamp(ch.red || 0) * (1 - clamp(ch.ok || 0)), ok = clamp(ch.ok || 0);
  u.c.copy(C.signal).lerp(C.wrong, red).lerp(C.right, ok);
  for (const m of u.mats) { m.color.copy(u.c); m.emissive.copy(u.c).multiplyScalar(.12); }
  u.cap.color.copy(u.c).lerp(C.white, .45);
}
