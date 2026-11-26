// The toy town the lens looks at (the aperture lesson's one tabletop stage): a model-railway diorama on a felt mat in
// front of the lens, +z away from it. A road curves from near left to far right with two vintage toy cars on it (the
// coral one close to the lens, the amber one farther); an orange-and-blue toy train stands on a loop of track at the
// left; small houses and pines stand in clusters; toy mountains with snow caps rise at the back before a painted sky
// that curves round the far side. Things are where depth of field shows best from the lens's place: the coral car
// about 0.3 m away, the train 0.8 m, the pines 0.4 to 2.2 m, the peaks 2.7 to 3 m.
// Its own world, in mm, the floor at y 0 (the mat's top at y 6); placed at the lens's origin. Pieces are named for pins,
// comments and picks (car, car2, train, houses, pines, track, road, mountains, sky); anchors (userData.anchors) mark what
// the lesson points at: car, car2, train, house, houseTeal (the teal-roofed house in the loop), pineNear (a foreground
// pine), peak (the middle mountain's snow).
const TOP = 6;
function __rng(seed) { let a = seed | 0; return () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function __shadows(o) { o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; }

// a vintage toy car, its nose to +x, 80 mm long
function __car(color, trim) {
  const g = new THREE.Group(), paint = mat(color, { rough: .32, metal: .1, env: 1.1 }), chrome = metal(P.chrome, .2), tyre = mat('#22262B', { rough: .85, env: .2 });
  const body = rbox(80, 15, 34, paint, 6); body.position.y = 13; g.add(body);
  const hood = rbox(26, 6, 30, paint, 3); hood.position.set(24, 22, 0); g.add(hood);
  const cab = rbox(38, 15, 30, paint, 7); cab.position.set(-6, 27, 0); g.add(cab);
  const glass = mat('#BFD9E2', { rough: .08, env: 1.4 });
  const ws = rbox(1.6, 10, 26, glass, .6); ws.position.set(12.6, 28, 0); g.add(ws);
  const side = rbox(28, 8, 30.6, glass, 2); side.position.set(-6, 28.5, 0); g.add(side);
  for (const [x, z] of [[24, 16], [24, -16], [-24, 16], [-24, -16]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 8.5, 7, 28), tyre); w.rotation.x = Math.PI / 2; w.position.set(x, 8.5, z); g.add(w);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 3.8, 7.4, 20), chrome); hub.rotation.x = Math.PI / 2; hub.position.set(x, 8.5, z); g.add(hub);
  }
  for (const x of [40.5, -40.5]) { const b = rbox(2.4, 4, 34, chrome, 1); b.position.set(x, 8.5, 0); g.add(b); }
  for (const z of [11, -11]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 1.2, 16), mat('#FFF6D9', { rough: .2, env: 1 })); l.rotation.z = Math.PI / 2; l.position.set(40.9, 14, z); g.add(l); }
  const stripe = rbox(62, 1, 34.6, mat(trim, { rough: .4 }), .4); stripe.position.y = 17.5; g.add(stripe);
  return __shadows(g);
}

// a toy steam engine (orange boiler, blue cab) and its wagons, nose to +x
function __engine() {
  const g = new THREE.Group(), orange = mat(P.amber, { rough: .34, metal: .08, env: 1 }), blue = mat('#4F6FA8', { rough: .36, metal: .08, env: 1 }), dark = mat('#2B323B', { rough: .5, metal: .3 }), red = mat(P.coral, { rough: .4 });
  const chassis = rbox(96, 7, 30, dark, 2); chassis.position.set(0, 10, 0); g.add(chassis);
  const boiler = new THREE.Mesh(new THREE.CylinderGeometry(13, 13, 56, 32), orange); boiler.rotation.z = Math.PI / 2; boiler.position.set(14, 27, 0); g.add(boiler);
  const front = new THREE.Mesh(new THREE.CylinderGeometry(13.6, 13.6, 3, 32), dark); front.rotation.z = Math.PI / 2; front.position.set(43, 27, 0); g.add(front);
  const chimney = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 3.4, 16, 20), dark); chimney.position.set(32, 46, 0); g.add(chimney);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(6, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), orange); dome.position.set(10, 39, 0); g.add(dome);
  const cab = rbox(30, 34, 32, blue, 3); cab.position.set(-30, 32, 0); g.add(cab);
  const roof = rbox(36, 3, 36, dark, 1.2); roof.position.set(-30, 50.5, 0); g.add(roof);
  const win = mat('#BFD9E2', { rough: .08, env: 1.4 });
  for (const z of [16.2, -16.2]) { const w = rbox(14, 11, .8, win, .6); w.position.set(-30, 38, z); g.add(w); }
  for (const x of [30, 8, -16]) for (const z of [15.5, -15.5]) {
    const wh = new THREE.Mesh(new THREE.CylinderGeometry(x === -16 ? 8 : 9, x === -16 ? 8 : 9, 4, 24), red); wh.rotation.x = Math.PI / 2; wh.position.set(x, 9, z); g.add(wh);
  }
  const cow = new THREE.Mesh(new THREE.ConeGeometry(10, 14, 4), dark); cow.rotation.z = -Math.PI / 2; cow.rotation.x = Math.PI / 4; cow.position.set(50, 9, 0); g.add(cow);
  return __shadows(g);
}
function __wagon(color, roofColor) {
  const g = new THREE.Group(), body = mat(color, { rough: .36, metal: .05, env: 1 }), dark = mat('#2B323B', { rough: .5, metal: .3 }), wheel = mat('#3A3F47', { rough: .5, metal: .4 });
  const chassis = rbox(76, 6, 28, dark, 2); chassis.position.y = 10; g.add(chassis);
  const box = rbox(70, 30, 30, body, 3); box.position.y = 29; g.add(box);
  const roof = rbox(74, 4, 34, mat(roofColor, { rough: .5 }), 2); roof.position.y = 46; g.add(roof);
  for (const x of [24, -24]) for (const z of [14.5, -14.5]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 4, 20), wheel); w.rotation.x = Math.PI / 2; w.position.set(x, 8, z); g.add(w); }
  return __shadows(g);
}
// a small toy house: walls, a pitched roof, a door, windows; its front to +z
function __house(wall, roofColor, w, d, h) {
  const g = new THREE.Group(), walls = mat(wall, { rough: .7, env: .6 }), roof = mat(roofColor, { rough: .55, env: .7 });
  const body = rbox(w, h, d, walls, 2); body.position.y = h / 2; g.add(body);
  const s = new THREE.Shape(); s.moveTo(-w / 2 - 5, 0); s.lineTo(0, h * .62); s.lineTo(w / 2 + 5, 0); s.lineTo(-w / 2 - 5, 0);
  const r = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: d + 10, bevelEnabled: false }), roof); r.position.set(0, h, -d / 2 - 5); g.add(r);
  const door = rbox(w * .22, h * .45, 1.2, mat('#7A5A48', { rough: .6 }), .8); door.position.set(0, h * .225, d / 2 + .3); g.add(door);
  const glass = mat('#CFE2EA', { rough: .1, env: 1.2 });
  for (const x of [-w * .3, w * .3]) { const win = rbox(w * .18, h * .22, 1.2, glass, .6); win.position.set(x, h * .6, d / 2 + .3); g.add(win); }
  return __shadows(g);
}

function build() {
  const g = new THREE.Group(), anchors = {};
  // the felt mat, its top at y TOP, from just in front of the lens to under the mountains
  const matSlab = rbox(2700, TOP, 3000, mat('#A8C29B', { rough: .97, env: .25 }), 3); matSlab.position.set(-50, TOP / 2, 1650); matSlab.castShadow = false; g.add(named(matSlab, 'mat'));

  // the road: a ribbon along a curve, a dashed cream line down its middle
  const curve = new THREE.CatmullRomCurve3([[-900, 210], [-420, 235], [-80, 300], [220, 470], [400, 760], [450, 1150], [360, 1600], [120, 2150]].map(([x, z]) => new THREE.Vector3(x, 0, z)));
  const N = 220, W = 96, pos = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const p = curve.getPointAt(i / N), t = curve.getTangentAt(i / N), nx = -t.z, nz = t.x;
    pos.push(p.x + nx * W / 2, TOP + .6, p.z + nz * W / 2, p.x - nx * W / 2, TOP + .6, p.z - nz * W / 2);
    if (i < N) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); rg.setIndex(idx); rg.computeVertexNormals();
  const road = new THREE.Mesh(rg, mat('#B7B1A7', { rough: .9, env: .25, side: THREE.DoubleSide })); road.receiveShadow = true; road.userData.flat = true; g.add(named(road, 'road'));
  const dashes = new THREE.InstancedMesh(new THREE.BoxGeometry(22, .6, 3), mat('#F4EBDD', { rough: .8 }), 60), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < 60; i++) { const u = (i + .5) / 60, p = curve.getPointAt(u), t = curve.getTangentAt(u); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(-t.z, t.x)); dashes.setMatrixAt(i, m4.compose(new THREE.Vector3(p.x, TOP + .95, p.z), q, one)); }
  dashes.userData.flat = true; g.add(dashes);
  // the cars on the road, along it
  const place = (o, u, side, lift) => { const p = curve.getPointAt(u), t = curve.getTangentAt(u); o.position.set(p.x - t.z * side, TOP + (lift ?? 0), p.z + t.x * side); o.rotation.y = Math.atan2(-t.z, t.x); return o; };
  const car = named(place(__car(P.coral, P.surface), .3, -20), 'car'); g.add(car);
  const car2 = named(place(__car(P.amber, P.ink), .51, 20), 'car2'); g.add(car2);
  anchors.car = [car.position.x, TOP + 24, car.position.z];
  anchors.car2 = [car2.position.x, TOP + 24, car2.position.z];

  // the railway: a loop of track (sleepers, two rails) with the train on its near side, heading right
  const loop = { x: -380, z: 1060, rx: 340, rz: 250 }, at = a => new THREE.Vector3(loop.x + Math.cos(a) * loop.rx, 0, loop.z + Math.sin(a) * loop.rz);
  const sleepers = new THREE.InstancedMesh(new THREE.BoxGeometry(10, 3, 46), mat('#8A6E5A', { rough: .85 }), 96);
  for (let i = 0; i < 96; i++) { const a = i / 96 * Math.PI * 2, p = at(a), t = at(a + .001).sub(p).normalize(); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(-t.z, t.x)); sleepers.setMatrixAt(i, m4.compose(new THREE.Vector3(p.x, TOP + 1.5, p.z), q, one)); }
  sleepers.receiveShadow = true; g.add(sleepers);
  const railMat = metal('#9AA3AD', .35);
  for (const off of [-15, 15]) {
    const pts = []; for (let i = 0; i <= 160; i++) { const a = i / 160 * Math.PI * 2, p = at(a), t = at(a + .001).sub(p).normalize(); pts.push(new THREE.Vector3(p.x - t.z * off, TOP + 4.2, p.z + t.x * off)); }
    const rail = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 320, 1.6, 6, true), railMat); rail.receiveShadow = true; g.add(rail);
  }
  const train = named(new THREE.Group(), 'train'); g.add(train);
  const onTrack = (o, a) => { const p = at(a), t = at(a + .001).sub(p).normalize(); o.position.set(p.x, TOP + 5, p.z); o.rotation.y = Math.atan2(-t.z, t.x); return o; };
  const engine = onTrack(__engine(), Math.PI * 1.5 + .02); train.add(named(engine, 'engine'));
  train.add(named(onTrack(__wagon('#4F6FA8', '#2B323B'), Math.PI * 1.5 - .28), 'wagon'));
  train.add(named(onTrack(__wagon(P.amber, '#4F6FA8'), Math.PI * 1.5 - .56), 'wagon'));
  anchors.train = [engine.position.x + 10, TOP + 32, engine.position.z];

  // houses: by the road, and inside the loop behind the train
  const houses = named(new THREE.Group(), 'houses'); g.add(houses);
  const hs = [[-560, 560, 0.3, '#F4EBDD', P.coral, 70, 56, 52], [-250, 1120, -0.2, '#EFE4D2', '#4F6FA8', 64, 52, 48], [-470, 1180, 0.4, '#F6EEE2', P.teal, 58, 48, 44], [-360, 1200, 0.1, '#F1E7DA', P.coral, 72, 58, 54],
    [560, 520, -0.6, '#F4EBDD', '#4F6FA8', 66, 54, 50], [620, 980, -0.9, '#EFE4D2', P.coral, 60, 50, 46], [180, 1500, -0.3, '#F6EEE2', P.teal, 56, 46, 44]];
  for (const [x, z, ry, wall, roof, w, d, h] of hs) { const o = __house(wall, roof, w, d, h); o.position.set(x, TOP, z); o.rotation.y = ry; houses.add(o); }
  anchors.house = [-360, TOP + 50, 1200];
  anchors.houseTeal = [-470, TOP + 40, 1180];

  // pines, all as one set of instanced tiers (5 draws however many): their places, heights and greens from a seed
  const r = __rng(11), pines = [];
  const add = (x, z, h) => pines.push([x, z, h, r()]);
  add(-250, 430, 210); add(-330, 470, 160);                                          // the near clump on the left (clear of the way out of the lens to the train)
  add(60, 520, 200); add(132, 585, 150);                                              // the near pines right of the road (the landscape's foreground, behind the coral car)
  for (let i = 0; i < 16; i++) add(-1150 + r() * 520, 900 + r() * 1300, 110 + r() * 170);   // the far left wood
  for (let i = 0; i < 14; i++) add(560 + r() * 560, 1250 + r() * 1100, 120 + r() * 180);     // the far right wood
  add(-640, 1000, 120); add(-610, 1130, 96); add(-140, 990, 110); add(-120, 1150, 130);        // inside the loop, clear of the houses
  for (let i = 0; i < 9; i++) add(-260 + r() * 640, 1750 + r() * 650, 140 + r() * 160);       // the back, before the peaks
  add(700, 420, 150); add(780, 470, 110); add(-760, 640, 170);
  const greens = ['#3E6B4E', '#456F4A', '#365E47', '#4A7656'].map(c => new THREE.Color(c));
  const tiers = [0, 1, 2, 3].map(i => { const im = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 10), new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: .85, envMapIntensity: .35 }), pines.length); im.castShadow = true; im.receiveShadow = true; return im; });
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(.03, .04, 1, 8), mat('#6B5444', { rough: .9 }), pines.length); trunks.castShadow = true;
  const qy = new THREE.Quaternion();
  pines.forEach(([x, z, h, k], n) => {
    qy.setFromAxisAngle(new THREE.Vector3(0, 1, 0), k * 6);
    trunks.setMatrixAt(n, m4.compose(new THREE.Vector3(x, TOP + h * .12, z), qy, new THREE.Vector3(h, h * .25, h)));
    tiers.forEach((im, i) => {
      const rad = h * (.25 - i * .047), tall = h * .36;
      im.setMatrixAt(n, m4.compose(new THREE.Vector3(x, TOP + h * (.3 + i * .17), z), qy, new THREE.Vector3(rad, tall, rad)));
      im.setColorAt(n, greens[Math.floor(k * greens.length)].clone().offsetHSL(0, 0, (i - 1.5) * .012));
    });
  });
  const pineSet = named(new THREE.Group(), 'pines'); pineSet.add(trunks, ...tiers); g.add(pineSet);
  anchors.pineNear = [60, TOP + 100, 520];

  // the mountains: faceted toy peaks, farther ones paler, each with a snow cap on the same facets
  const peaks = named(new THREE.Group(), 'mountains'); g.add(peaks);
  const ms = [[-1500, 2650, 820, 640, '#93A3B8'], [-820, 2900, 1180, 780, '#8798AF'], [-80, 2760, 1020, 700, '#7F91A9'], [640, 2960, 1320, 840, '#8899B0'], [1350, 2700, 900, 660, '#95A5BA'], [-1150, 2450, 520, 420, '#A0AFC1'], [1000, 2460, 560, 440, '#A3B1C3']];
  ms.forEach(([x, z, h, rad, col], i) => {
    const seg = 7 + (i % 3), rock = new THREE.MeshStandardMaterial({ color: col, roughness: .9, envMapIntensity: .35, flatShading: true });
    const m = new THREE.Mesh(new THREE.ConeGeometry(rad, h, seg, 1), rock); m.position.set(x, TOP + h / 2, z); m.rotation.y = i * .7; m.receiveShadow = true; peaks.add(m);
    const ch = h * .3, cap = new THREE.Mesh(new THREE.ConeGeometry(rad * .3 * 1.03, ch * 1.03, seg, 1), new THREE.MeshStandardMaterial({ color: '#F7F9FB', roughness: .7, envMapIntensity: .5, flatShading: true }));
    cap.position.set(x, TOP + h - ch / 2 + ch * .015, z); cap.rotation.y = i * .7; peaks.add(cap);
  });
  anchors.peak = [-80, TOP + 1020 * .86, 2760];

  // the painted sky: the inside of a curved panel round the far side, a soft gradient with a few clouds
  const sky = canvasTexture(2048, 640, (x, w, h) => {
    const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#BFD8EA'); gr.addColorStop(.62, '#DCEAF3'); gr.addColorStop(1, '#F1F5F8'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
    const cr = __rng(5);
    for (let i = 0; i < 14; i++) {
      const cx = cr() * w, cy = h * (.12 + cr() * .38), s = 40 + cr() * 70;
      x.fillStyle = 'rgba(255, 255, 255, .55)';
      for (let k = 0; k < 5; k++) { x.beginPath(); x.ellipse(cx + (k - 2) * s * .55, cy + (k % 2) * s * .12, s * (.6 + cr() * .4), s * .32, 0, 0, Math.PI * 2); x.fill(); }
    }
  });
  const panel = new THREE.Mesh(new THREE.CylinderGeometry(3400, 3400, 2300, 96, 1, true, -Math.PI * .36, Math.PI * .72), new THREE.MeshBasicMaterial({ map: sky, side: THREE.BackSide, toneMapped: false }));
  panel.position.set(0, 1150, 0); panel.userData.noPick = true; g.add(named(panel, 'sky'));

  g.userData.anchors = anchors;
  return g;
}
