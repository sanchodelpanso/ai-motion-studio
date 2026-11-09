// A black swing-arm wall lamp: a round black wall plate at 150 cm with a short bracket and a knuckle, a thin curved
// steel arm about 60 cm long that rises a little and dips to a black cone shade tilted down, a warm opal diffuser
// inside it, and a black fabric cord looping from the plate and running straight down the wall to the floor with a
// small inline switch. The wall is behind it (−z); the arm swings out over the room (+z).
// in: the plate and cord grow on at the start, the arm swings out 90° from flat along the wall (eased); hidden at 0.
// lit: the shade's mouth glows warm and its light washes down the wall.
function build(p) {
  const g = new THREE.Group(), WZ = -10, PY = 150;
  const cordMat = cached('lampCord', () => new THREE.MeshStandardMaterial({ color: P.black, roughness: .92 }));
  // the shade's shell seen from both sides (a turned cone shows its inside at the mouth)
  const shellMat = cached('lampShell', () => new THREE.MeshStandardMaterial({ color: P.black, roughness: .4, metalness: .5, side: THREE.DoubleSide }));
  // everything grows round the plate's centre at the start of its entrance
  const base = new THREE.Group(); base.position.set(0, PY, WZ); g.add(base);
  const inner = new THREE.Group(); inner.position.set(0, -PY, -WZ); base.add(inner);

  // the round wall plate, a cap, and the bracket out to the knuckle
  const plate = cyl(6.2, 1.8, steel, 32); plate.rotation.x = Math.PI / 2; plate.position.set(0, PY, WZ); inner.add(plate);
  const cap = cyl(2.6, 1.6, steel, 20); cap.rotation.x = Math.PI / 2; cap.position.set(0, PY, WZ + 1.8); inner.add(cap);
  const bracket = rod([[0, PY, WZ + 3], [0, PY, -1.2]], .8, steel); inner.add(bracket);
  const PZ = -1;
  const knuckle = cyl(1.5, 5.5, steel, 16); knuckle.position.set(0, PY - 2.75, PZ); inner.add(knuckle);
  const pin = cyl(.7, 1.2, steel, 12); pin.position.set(0, PY + 2.75, PZ); inner.add(pin);

  // the arm, laid along its own +x from the knuckle: rising, then curving down to the shade
  const arm = new THREE.Group(); arm.position.set(0, PY, PZ); inner.add(arm);
  const tip = [59, 5, 0];
  const armRod = rod([[0, 0, 0], [6, 2.5, 0], [18, 9, 0], [34, 13.5, 0], [48, 12.5, 0], [56, 8.5, 0], tip], .55, steel, true);
  arm.add(armRod);
  const collar = cyl(1, 2.2, steel, 12); collar.position.set(tip[0], tip[1] - 1.2, 0); arm.add(collar);

  // the cone shade, its apex at the arm's tip, its mouth tilted down and forward
  const shade = new THREE.Group(); shade.position.set(tip[0], tip[1] - 1, 0); shade.rotation.z = .45; arm.add(shade);
  const outer = lathe([[7.6, -14], [7.2, -13], [3, -2.4], [2.4, -1.2], [1.4, 0]], shellMat, 40); shade.add(outer);
  const topCap = cyl(1.4, .6, shellMat, 20); topCap.position.y = -.3; shade.add(topCap);
  const gm = glowMat(P.glow); gm.side = THREE.DoubleSide;
  const diffuser = lathe([[0, -6.2], [2.6, -6.8], [4.8, -8.4], [6.6, -11.2]], gm, 40); shade.add(diffuser);
  const light = lampLight(P.glow, 250); light.position.set(0, -15, 0); shade.add(light);

  // the cord: a loop out of the plate's foot, then straight down the wall to the floor, with its switch
  const cx = 7, cz = WZ + .9;
  const loop = rod([[0, PY - 6, WZ + 1], [.5, PY - 11, WZ + 3.5], [3.5, PY - 21, WZ + 4.5], [6.5, PY - 30, WZ + 2.5], [cx, PY - 38, cz], [cx, PY - 46, cz]], .4, cordMat, true);
  inner.add(loop);
  const down = rod([[cx, PY - 46, cz], [cx, 2.5, cz]], .4, cordMat); inner.add(down);
  const foot = rod([[cx, 2.5, cz], [cx + .6, .7, cz + 1.2], [cx + 4, .45, cz + 4], [cx + 9, .45, cz + 5.5]], .4, cordMat, true); inner.add(foot);
  const sw = rbox(2.6, 6.5, 1.9, .8, steel); sw.position.set(cx, 68, cz + .4); inner.add(sw);
  const swBtn = rbox(1.2, 1.8, .6, .25, cordMat); swBtn.position.set(cx, 70.5, cz + 1.4); inner.add(swBtn);

  g.userData = { base, arm, gm, light };
  return g;
}
function update(g, p, ch, x) {
  const u = g.userData, k = clamp01(ch.in);
  g.visible = k > .001;
  u.base.visible = k > .001;
  // plate and cord grow on in the first fifth of the entrance
  const s = Math.max(.001, ease(Math.min(1, k / .2)));
  u.base.scale.set(s, s, s);
  // the arm swings from flat along the wall (+x) out over the room (+z)
  const sw = eio(Math.max(0, (k - .1) / .9));
  u.arm.rotation.y = -sw * Math.PI / 2;
  glow(u.gm, ch.lit ?? 0, u.light);
}
