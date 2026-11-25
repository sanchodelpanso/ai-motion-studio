// A toy diorama to judge depth of field by (the spike's stage 7), shot as toy photography is, from the car's own
// height: a vintage toy car on a road close to the camera, a second car and model pines behind it, and the valley
// photograph (the lesson's picture "valley", by id) as the far layer, facing the camera. The ground is a grass texture
// (MODELS.texture, a path relative to the lesson). Near, middle and far are what the blur is judged on: the car at the
// world's origin, the second car 0.5 m behind, the pines 0.4–2.6 m, the photograph 3.9 m.
function __car(color, trim) {
  const g = new THREE.Group(), paint = mat(color, { rough: .35, metal: .1, env: 1.1 }), chrome = metal(P.chrome, .2), tyre = mat('#22262B', { rough: .85, env: .2 });
  const body = rbox(78, 16, 34, paint, 6); body.position.y = 14; g.add(body);
  const cab = rbox(40, 16, 30, paint, 7); cab.position.set(-4, 29, 0); g.add(cab);
  const glassMat = mat('#BFD9E2', { rough: .08, env: 1.4 });
  const ws = rbox(1.6, 11, 26, glassMat, .6); ws.position.set(15.6, 30, 0); g.add(ws);
  const side = rbox(30, 9, 30.6, glassMat, 2); side.position.set(-4, 30.5, 0); g.add(side);
  for (const [x, z] of [[24, 16], [24, -16], [-24, 16], [-24, -16]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 7, 32), tyre); w.rotation.x = Math.PI / 2; w.position.set(x, 9, z); g.add(w);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 7.4, 24), chrome); hub.rotation.x = Math.PI / 2; hub.position.set(x, 9, z); g.add(hub);
  }
  for (const x of [39.5, -39.5]) { const b = rbox(2.4, 4, 34, chrome, 1); b.position.set(x, 9, 0); g.add(b); }
  const stripe = rbox(60, 1, 34.6, mat(trim, { rough: .4 }), .4); stripe.position.y = 18.5; g.add(stripe);
  return g;
}
function __pine(h, seed) {
  const g = new THREE.Group(), r = rng(seed), green = mat(['#3E6B4E', '#456F4A', '#365E47'][Math.floor(r() * 3)], { rough: .85, env: .3 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(h * .025, h * .03, h * .25, 8), mat('#6B5444', { rough: .9 })); trunk.position.y = h * .12; g.add(trunk);
  for (let i = 0; i < 4; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(h * (.24 - i * .045), h * .36, 10), green); c.position.y = h * (.3 + i * .17); c.rotation.y = r() * 3; g.add(c); }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}
function rng(seed) { let a = seed | 0; return () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function build() {
  const g = new THREE.Group();
  // the ground: grass, tiled
  const groundMat = new THREE.MeshStandardMaterial({ color: '#C9D8B6', roughness: .95, envMapIntensity: .3 });
  MODELS.texture('assets/textures/grass.png').then(t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(40, 40); t.colorSpace = THREE.SRGBColorSpace; groundMat.map = t; groundMat.needsUpdate = true; });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), groundMat); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; ground.userData.flat = true; g.add(ground);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(110, 5200), mat('#B9B2A6', { rough: .9, env: .2 })); road.rotation.x = -Math.PI / 2; road.rotation.z = -.06; road.position.set(-60, .4, -2500); road.receiveShadow = true; road.userData.flat = true; g.add(road);
  // near: the subject, turned three-quarter on; middle: a second car and the pines; far: the photograph
  const car = __car(P.coral, P.surface); car.rotation.y = .72; g.add(named(car, 'car'));
  const car2 = __car(P.amber, P.ink); car2.position.set(-150, 0, -560); car2.rotation.y = 1.4; g.add(car2);
  const r = rng(7);
  for (let i = 0; i < 34; i++) {
    const z = -380 - r() * 2300, side = r() < .5 ? -1 : 1, x = -60 + side * (130 + r() * 900) - z * .06, t = __pine(70 + r() * 110 + (-z) * .02, i + 3);
    t.position.set(x, 0, z); g.add(t);
  }
  // the far layer: the valley photograph, filling a wide canvas (cover), its horizon at the ground's (the picture by
  // id, drawn once it has loaded; a sky gradient until then)
  const pic = asset('valley');
  const back = canvasTexture(2048, 788, (x, W, H) => {
    const sky = x.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#B9D3E6'); sky.addColorStop(1, '#DCE8EF'); x.fillStyle = sky; x.fillRect(0, 0, W, H);
    if (pic && pic.img) { const k = W / pic.w, h = pic.h * k; x.drawImage(pic.img, 0, (H - h) / 2, W, h); }
  });
  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(5200, 2000), new THREE.MeshBasicMaterial({ map: back, toneMapped: false }));
  backdrop.position.set(-400, 320, -3900); g.add(backdrop);
  g.add(contact(120, 90, .22));
  return g;
}
