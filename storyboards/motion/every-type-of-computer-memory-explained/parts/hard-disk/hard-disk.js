// The hard disk: a 3.5" drive (147 × 101.6 mm), its lid able to lift off and lie beside it; inside a mirror platter
// under its clamp and six screws, an arm with lightening holes and a slider at its tip, the coral voice coil behind the
// pivot between steel magnet plates, the parking ramp, the flex cable, the connector and the air filter.
// Built in quarter millimetres (the key frame's units) inside a group scaled to mm. The parts that move are named —
// lid, platter, arm — and so is every other piece, so the Blender round trip keeps them (scripts/model-trip): with
// params.model set, the drive is that GLB (polished in Blender) and the same channels move its named parts.
const L = 588, D = 406, BASE = 10, WALL = 70, PCX = -84, PCZ = 0, PR = 190, PY = 40, PX = 168, PZ = 70, HEADR = 138;
const hx = PCX + Math.cos(1.1) * HEADR, hz = PCZ + Math.sin(1.1) * HEADR;
const ARM = Math.atan2(hz - PZ, hx - PX), ARM_LEN = Math.hypot(hx - PX, hz - PZ);
const RAMP_A = .5, rampX = PCX + Math.cos(RAMP_A) * (PR + 14), rampZ = PCZ + Math.sin(RAMP_A) * (PR + 14);
const PARK = Math.atan2(rampZ - PZ, rampX - PX);

function drive() {
  const root = new THREE.Group();
  const caseMat = mat(P.char, { rough: .5, metal: .25, env: .8 });
  // the case: a cast floor and a rim wall round a pocket shaped to the platter and the arm
  const body = named(new THREE.Group(), 'case'); root.add(body);
  body.add(named(extrude(rrect(new THREE.Shape(), -L / 2, -D / 2, L / 2, D / 2, 26), BASE, caseMat), 'case-floor'));
  const wall = rrect(new THREE.Shape(), -L / 2, -D / 2, L / 2, D / 2, 26), pocket = new THREE.Path();
  pocket.absarc(PCX, -PCZ, PR + 9, Math.PI * .28, Math.PI * 1.72, false);
  pocket.lineTo(L / 2 - 24, -(D / 2 - 20)); pocket.lineTo(L / 2 - 24, -(-D / 2 + 20)); pocket.closePath();
  wall.holes.push(pocket);
  body.add(named(at(extrude(wall, WALL - BASE, caseMat, 2), 0, BASE, 0), 'case-wall'));
  body.add(named(print(L - 40, D - 30, (x, w, d) => {
    x.fillStyle = '#3B4047'; x.fillRect(0, 0, w, d);
    x.strokeStyle = 'rgba(255,255,255,.035)'; x.lineWidth = .8; for (let r = 20; r < 420; r += 3.2) { x.beginPath(); x.arc(PCX + w / 2, PCZ + d / 2, r, 0, 7); x.stroke(); }
  }, { y: BASE + .2, ppu: 4 }), 'case-pocket'));
  const screws = named(new THREE.Group(), 'screws'); body.add(screws);
  for (const [x, z] of [[-L / 2 + 26, -D / 2 + 24], [L / 2 - 26, -D / 2 + 24], [-L / 2 + 26, D / 2 - 24], [L / 2 - 26, D / 2 - 24]]) {
    screws.add(at(cyl(9, 3.2, metal('#b8bcc2', .35)), x, WALL, z));
    screws.add(at(rbox(11.7, 1.2, 2.7, P.charDeep, { r: .3 }), x, WALL + 3.2, z, .6)); screws.add(at(rbox(2.7, 1.2, 11.7, P.charDeep, { r: .3 }), x, WALL + 3.2, z, .6));
  }
  for (const [x, z] of [[-L / 2 + 14, 0], [PCX, -D / 2 + 9], [PCX, D / 2 - 9], [150, -D / 2 + 11], [150, D / 2 - 11]]) screws.add(at(cyl(6.5, .6, '#16181b', { cast: false }), x, WALL + .05, z));

  // the platter: a mirror disk, its written band of bits, the clamp and its six screws; it turns as one
  const platter = named(new THREE.Group(), 'platter'); platter.position.set(PCX, 0, PCZ); root.add(platter);
  platter.add(named(at(cyl(PR, 4, new THREE.MeshStandardMaterial({ color: '#F3EFE6', metalness: .78, roughness: .2, envMapIntensity: 1.5 }), { seg: 128 }), 0, PY, 0), 'platter-disk'));
  platter.add(named(print(PR * 2, PR * 2, (x, w) => {
    const c = w / 2; x.translate(c, c);
    for (let r = 70; r < PR - 3; r += 2.2) { x.beginPath(); x.arc(0, 0, r, 0, 7); x.strokeStyle = `rgba(60,55,45,${r % 11 < 2.2 ? .1 : .035})`; x.lineWidth = .7; x.stroke(); }
    const R = rng(7);
    for (const [r, n] of [[128, 56], [138, 60], [148, 64]]) for (let i = 0; i < n; i++) { const a0 = .2 + i * .028, a1 = a0 + .021; x.beginPath(); x.arc(0, 0, r, a0, a1); x.strokeStyle = R() < .55 ? P.blue : P.coral; x.lineWidth = 7; x.globalAlpha = Math.max(0, 1 - i / n * .9); x.stroke(); x.globalAlpha = 1; }
  }, { y: PY + 4.05, ppu: 6, rough: .2, metal: .4 }), 'platter-band'));
  platter.add(named(at(cyl(62, 7, metal('#c4c8cd', .28), { seg: 96 }), 0, PY + 4, 0), 'clamp'));
  platter.add(at(cyl(46, 2.5, metal('#aeb3b9', .38), { seg: 96 }), 0, PY + 11, 0));
  platter.add(named(at(cyl(16, 4, P.blue, { rough: .45 }), 0, PY + 11, 0), 'spindle-cap'));
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + .3, x = Math.cos(a) * 33, z = Math.sin(a) * 33; platter.add(at(cyl(4.6, 3, metal('#9ea3a9', .3), { seg: 16 }), x, PY + 13, z)); platter.add(at(rbox(6, .8, 1.6, P.charDeep, { r: .2 }), x, PY + 16, z, a)); }

  // the actuator: magnet plates, the arm (blade, suspension, slider, coil) turning on its pivot, the bearing
  const bx = -Math.cos(ARM), bz = -Math.sin(ARM);
  root.add(named(at(rbox(96, 12, 120, P.steel, { r: 6, metal: .6, rough: .4, env: .9 }), PX + bx * 62, BASE, PZ + bz * 62, -ARM), 'magnet'));
  const arm = named(new THREE.Group(), 'arm'); arm.position.set(PX, 0, PZ); arm.rotation.y = -ARM; root.add(arm);
  const blade = new THREE.Shape(); blade.moveTo(0, 30); blade.lineTo(ARM_LEN - 8, 7); blade.quadraticCurveTo(ARM_LEN + 4, 0, ARM_LEN - 8, -7); blade.lineTo(0, -30); blade.absarc(0, 0, 30, -Math.PI / 2, Math.PI / 2, true);
  for (const [cx, rx, ry] of [[70, 26, 9], [128, 20, 6.5]]) { const h = new THREE.Path(); h.absellipse(cx, 0, rx, ry, 0, Math.PI * 2, false); blade.holes.push(h); }
  const bladeG = new THREE.ExtrudeGeometry(blade, { depth: 4, bevelEnabled: true, bevelThickness: .8, bevelSize: .8, bevelSegments: 2, curveSegments: 24 }); bladeG.rotateX(-Math.PI / 2);
  const bladeM = named(new THREE.Mesh(bladeG, metal('#d0d3d7', .3)), 'arm-blade'); bladeM.position.y = PY + 12; arm.add(bladeM);
  arm.add(named(at(rbox(44, 2, 12, metal('#e3e5e8', .25), { r: .8 }), ARM_LEN - 18, PY + 10, 0), 'suspension'));
  arm.add(named(at(rbox(12, 5, 10, P.charDeep, { r: 1.2 }), ARM_LEN - 4, PY + 5.2, 0), 'head'));
  const coil = new THREE.Shape(); coil.moveTo(-18, 34); coil.lineTo(-92, 58); coil.quadraticCurveTo(-112, 0, -92, -58); coil.lineTo(-18, -34); coil.quadraticCurveTo(-30, 0, -18, 34);
  const hole = new THREE.Path(); hole.moveTo(-30, 18); hole.lineTo(-80, 34); hole.quadraticCurveTo(-92, 0, -80, -34); hole.lineTo(-30, -18); hole.quadraticCurveTo(-38, 0, -30, 18); coil.holes.push(hole);
  const coilG = new THREE.ExtrudeGeometry(coil, { depth: 12, bevelEnabled: true, bevelThickness: 1.2, bevelSize: 1.2, bevelSegments: 2, curveSegments: 20 }); coilG.rotateX(-Math.PI / 2);
  const coilM = named(new THREE.Mesh(coilG, mat(P.coral, { rough: .42, env: .7 })), 'coil'); coilM.position.y = PY + 2; arm.add(coilM);
  arm.add(named(at(print(120, 140, (x, w, d) => { x.strokeStyle = 'rgba(120,30,15,.35)'; x.lineWidth = .7; for (let i = 0; i < 9; i++) { x.beginPath(); x.ellipse(w - 64, d / 2, 22 + i * 1.5, 40 + i * 2.2, 0, 0, 7); x.stroke(); } }, { y: PY + 14.5, ppu: 6 }), -60, undefined, 0), 'coil-windings'));
  root.add(named(at(cyl(30, PY + 12 - BASE, metal('#b9bdc3', .3)), PX, BASE, PZ), 'pivot'));
  root.add(at(cyl(22, 8, metal('#a3a8ae', .35)), PX, PY + 16, PZ));
  root.add(at(cyl(9, 3, P.blue, { rough: .5 }), PX, PY + 24, PZ));

  // the parking ramp, the flex cable to the connector, the air filter
  root.add(named(at(rbox(26, PY + 14 - BASE, 50, '#2B2F35', { r: 3 }), rampX, BASE, rampZ, -RAMP_A), 'ramp'));
  const flex = named(print(150, 24, (x, w, d) => { x.fillStyle = P.gold; x.beginPath(); x.roundRect(0, 0, w, d, 4); x.fill(); x.strokeStyle = 'rgba(120,80,20,.5)'; x.lineWidth = .9; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(4, 4 + i * 3.2); x.lineTo(w - 4, 4 + i * 3.2); x.stroke(); } }, { y: BASE + 1, ppu: 6, rough: .35, metal: .5 }), 'flex');
  flex.rotation.z = -.9; root.add(at(flex, 214, undefined, -60));
  root.add(named(at(rbox(30, 16, 70, '#1E2125', { r: 3 }), 262, BASE, -150), 'connector'));
  root.add(at(print(22, 64, (x, w) => { x.fillStyle = P.gold; for (let i = 0; i < 12; i++) x.fillRect(4, 3 + i * 5, w - 8, 2.4); }, { y: BASE + 16.2, ppu: 10, metal: .6, rough: .3 }), 262, undefined, -150));
  root.add(named(at(rbox(52, 16, 34, P.white, { r: 4, rough: .85 }), -L / 2 + 70, BASE, D / 2 - 56), 'filter'));

  // the lid: a brushed aluminium plate with a plain white label, sitting on the rim until it lifts off
  const lid = named(new THREE.Group(), 'lid'); root.add(lid);
  lid.add(named(at(extrude(rrect(new THREE.Shape(), -L / 2 + 4, -D / 2 + 4, L / 2 - 4, D / 2 - 4, 22), 6, metal('#cfd2d6', .38), 1.2), 0, WALL + .2, 0), 'lid-plate'));
  lid.add(named(at(print(300, 200, (x, w, d) => {
    x.fillStyle = '#fbfaf6'; x.beginPath(); x.roundRect(0, 0, w, d, 10); x.fill();
    x.fillStyle = P.ink; x.font = `700 34px ${FONT}`; x.fillText('3.5" HARD DISK', 24, 60);
    x.font = `600 24px ${FONT}`; x.fillStyle = P.inkSoft; x.fillText('20 TB · 7,200 RPM', 24, 100);
    x.fillStyle = P.blue; x.fillRect(24, 130, 120, 6); x.fillStyle = P.coral; x.fillRect(150, 130, 60, 6);
    x.fillStyle = 'rgba(34,37,42,.55)'; for (let i = 0; i < 40; i++) x.fillRect(24 + i * 6.4, 156, i % 3 ? 2.2 : 3.6, 30);
  }, { y: WALL + 6.4, ppu: 3 }), 40, undefined, -10), 'lid-label'));
  return root;
}

// the platter, clamp and screws are polished metal: where the key light mirrors in them, the highlight would run far past
// the bloom's threshold and white out the drive and its tag for a few frames as the camera passes. Each surface of the
// drive is given its own copy of its material whose light is held under the threshold, so a glint stays a glint.
const GLINT_MAX = 1.25;
function tame(root) {
  root.traverse((m) => {
    if (!m.isMesh || !m.material || m.userData.tamed) return;
    const one = (x) => { if (x.emissive && x.emissiveIntensity > 0 && x.emissive.getHex() !== 0) return x;   // what glows keeps its bloom
      const c = x.clone(); c.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n  gl_FragColor.rgb = min(gl_FragColor.rgb, vec3(' + GLINT_MAX.toFixed(2) + '));'); }; c.customProgramCacheKey = () => 'glint-max'; return c; };
    m.material = Array.isArray(m.material) ? m.material.map(one) : one(m.material); m.userData.tamed = true;
  });
}

function build(p) {
  const o = new THREE.Group(), inner = new THREE.Group();
  inner.scale.setScalar(.25); o.add(inner);
  const parts = o.userData.parts = {};
  const keep = (m) => { tame(m); m.traverse(n => { if (n.name && !parts[n.name]) parts[n.name] = n; }); };
  if (p.model) inner.add(MODELS.load(p.model, m => { keep(m); o.userData.modelRoot = m.getObjectByName('hard-disk') || m; }));
  else { const d = named(drive(), 'hard-disk'); inner.add(d); keep(d); o.userData.modelRoot = d; }
  return o;
}

function update(o, p, ch) {
  const { platter, arm, lid } = o.userData.parts;
  // whole rotations set, never rotation.y alone: a GLB's node turned past 90° reads back as a flipped Euler
  if (platter) platter.rotation.set(0, -(ch.spin || 0) * Math.PI * 2, 0);
  if (arm) arm.rotation.set(0, -(PARK + (ARM - PARK) * eio(ch.arm || 0)), 0);
  if (lid) {
    // up off the rim, across to lie on the paper beside the drive (toward -z), turned a little
    const k = eio(ch.lid || 0), up = Math.sin(Math.PI * Math.min(1, k * 1.15)) * 160;
    lid.position.set(0, up - (WALL + .2) * k, -k * (D + 40));
    lid.rotation.set(0, k * .12, 0);
    // gone: hidden, and shrunk to nothing too (the Blender round trip records each part's matrix, not whether it shows)
    const gone = (ch.lid || 0) >= 1.5;
    lid.visible = !gone; lid.scale.setScalar(gone ? .0001 : 1);
  }
  paleTo(o, ch.pale || 0);
}
