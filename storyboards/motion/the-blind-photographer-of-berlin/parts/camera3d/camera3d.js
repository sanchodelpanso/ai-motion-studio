// A 1940s 35 mm rangefinder camera built in 3D (black vulcanite body with rounded ends, chrome top and base plates,
// a collapsible lens with a knurled focusing ring, the rangefinder windows, the shutter dial, release and rewind knob),
// lying on the desk or mounted on a heavy wooden tripod. Its lens looks along the node's +z (turn it with at.rot).
// params.tripod (1: on its tripod), params.legs (a leg's length, mm), params.scale (1: a real camera, 134 mm wide),
// params.from / params.away ([dx, dz] mm). Channels: in (set down: it drops onto its feet), out (slid away), pan
// (degrees round the vertical, on the tripod's head), tilt (degrees, lens down), shot (0 → 1 → 0: the release goes
// down and the lens glints, a frame taken).
function stadium(w, d) {
  // a rectangle with half-round ends (the body seen from above), in the x–y plane
  const s = new THREE.Shape(), r = d / 2, a = w / 2 - r;
  s.moveTo(-a, -r); s.lineTo(a, -r); s.absarc(a, 0, r, -Math.PI / 2, Math.PI / 2, false); s.lineTo(-a, r); s.absarc(-a, 0, r, Math.PI / 2, Math.PI * 1.5, false);
  return s;
}
function slab(w, d, h, mat, bevel) {
  // the stadium extruded up by h, standing on y = 0
  const g = new THREE.ExtrudeGeometry(stadium(w, d), { depth: h, bevelEnabled: !!bevel, bevelThickness: bevel || 0, bevelSize: bevel || 0, bevelSegments: 3, curveSegments: 24 });
  g.rotateX(-Math.PI / 2); g.translate(0, bevel || 0, 0);
  const m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; return m;
}
function lathe(profile, seg) { return new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(Math.max(0, x), y)), seg || 48); }
function build(p) {
  const s = Number(p.scale) || 1, tri = Number(p.tripod) === 1, L = Number(p.legs) || 330;
  const black = new THREE.MeshStandardMaterial({ color: '#1c1b1a', roughness: .78, metalness: 0, envMapIntensity: .5 });
  const chrome = new THREE.MeshStandardMaterial({ color: '#e4e3de', roughness: .3, metalness: .6, envMapIntensity: 1.3 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: '#2e2e2e', roughness: .4, metalness: .5, envMapIntensity: 1 });
  const glass = new THREE.MeshPhysicalMaterial({ color: '#10161c', roughness: .05, metalness: 0, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: 1.6, emissive: new THREE.Color('#fff6e0'), emissiveIntensity: 0 });
  const wood = new THREE.MeshStandardMaterial({ color: '#6b4527', roughness: .55, metalness: 0, envMapIntensity: .6 });
  const o = new THREE.Group(), body = new THREE.Group(); o.add(body);
  const head = new THREE.Group(); body.add(head);
  const cam = new THREE.Group(); cam.scale.setScalar(s); head.add(cam);
  // the body: vulcanite between chrome plates; the lens on its front (+z)
  const W = 134, D = 31, H = 52;
  cam.add(DS.named(slab(W, D, 6, chrome, .8), 'base'));
  const cover = slab(W - 1.2, D - 1.2, H - 10, black); cover.position.y = 6; cam.add(DS.named(cover, 'body'));
  const top = slab(W, D, 14, chrome, .8); top.position.y = H - 4; cam.add(DS.named(top, 'top'));
  // the rangefinder housing's windows on the front of the top plate
  for (const [x, r] of [[-44, 5.5], [-20, 4], [30, 5.5]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 2, 24), glass); w.rotation.x = Math.PI / 2; w.position.set(x, H + 3, D / 2 + .6); cam.add(w); }
  // the shutter dial, its release, the rewind knob, the accessory shoe
  const knob = (x, r, h, m) => { const k = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 32), m); k.position.set(x, H + 10 + h / 2, 0); k.castShadow = true; cam.add(k); return k; };
  knob(42, 9, 5, chrome); knob(-44, 9.5, 7, chrome); knob(-44, 6, 9, darkMetal);
  const release = knob(56, 3.5, 6, chrome);
  const shoe = new THREE.Mesh(new THREE.BoxGeometry(20, 3, 18), chrome); shoe.position.set(4, H + 11.5, 0); cam.add(shoe);
  // the lens: a mount, a knurled focusing ring, the barrel, the front ring and its glass
  const lens = new THREE.Group(); lens.position.set(0, H / 2 + 4, D / 2); cam.add(lens);
  const along = (g) => { g.rotateX(Math.PI / 2); return g; };
  lens.add(new THREE.Mesh(along(lathe([[0, 0], [21, 0], [21, 4], [19, 5], [19, 11], [0, 11]], 48)), chrome));
  const knurl = new THREE.Mesh(along(new THREE.CylinderGeometry(22, 22, 8, 64, 1, true).translate(0, 15, 0)), darkMetal); lens.add(knurl);
  for (let i = 0; i < 40; i++) { const r = new THREE.Mesh(new THREE.BoxGeometry(1.1, 8, 1.2), darkMetal), a = i / 40 * Math.PI * 2; r.position.set(Math.cos(a) * 22.2, Math.sin(a) * 22.2, 15); r.rotation.z = a; lens.add(r); }
  lens.add(new THREE.Mesh(along(lathe([[0, 19], [17.5, 19], [17.5, 33], [19, 34], [19, 38], [14, 38.6], [0, 38.6]], 48)), chrome));
  const front = new THREE.Mesh(new THREE.CircleGeometry(14, 40), glass); front.position.z = 38.7; lens.add(DS.named(front, 'lens-glass'));
  lens.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  // on a tripod: a pan head on three wooden legs splayed 22° from upright; else lying on its base plate
  let rise = 0;
  if (tri) {
    const sp = 22 * Math.PI / 180, hh = L * Math.cos(sp);
    for (let i = 0; i < 3; i++) {
      const a = i / 3 * Math.PI * 2 + Math.PI / 6, leg = new THREE.Mesh(new THREE.BoxGeometry(15, L, 11), wood);
      // its long side along the line from its foot up to the head
      leg.position.set(Math.cos(a) * L * Math.sin(sp) / 2, hh / 2, Math.sin(a) * L * Math.sin(sp) / 2);
      leg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-Math.cos(a) * Math.sin(sp), Math.cos(sp), -Math.sin(a) * Math.sin(sp)));
      leg.castShadow = true; leg.receiveShadow = true; body.add(leg);
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(4, 6, 10, 12), darkMetal); foot.position.set(Math.cos(a) * L * Math.sin(sp), 5, Math.sin(a) * L * Math.sin(sp)); body.add(foot);
    }
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(26, 30, 16, 32), darkMetal); plate.position.y = hh + 8; plate.castShadow = true; body.add(plate);
    const screw = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 14, 20), chrome); screw.position.y = hh + 23; body.add(screw);
    rise = hh + 30;
  }
  head.position.y = rise;
  o.userData.k = { body, head, cam, release, glass, rise, tri, from: Array.isArray(p.from) && p.from.length === 2 ? p.from : [0, 0], away: Array.isArray(p.away) && p.away.length === 2 ? p.away : [0, 900] };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, e = DS.ease.out(DS.clamp01(ch.in ?? 1)), out = DS.ease.inOut(DS.clamp01(ch.out ?? 0));
  k.body.visible = e > .002 && out < .999;
  k.body.position.set(k.from[0] * (1 - e) + k.away[0] * out, (1 - e) * 70, k.from[1] * (1 - e) + k.away[1] * out);
  k.head.rotation.set(0, (Number(ch.pan) || 0) * Math.PI / 180, 0);
  // tilting the lens down about the body's middle
  k.cam.rotation.x = (Number(ch.tilt) || 0) * Math.PI / 180;
  const shot = DS.clamp01(ch.shot ?? 0);
  k.release.position.y = 52 + 10 + 3 - shot * 2.5;
  k.glass.emissiveIntensity = shot * 1.4;
}
