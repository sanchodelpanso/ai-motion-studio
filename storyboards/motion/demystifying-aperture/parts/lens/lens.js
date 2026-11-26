// The lens (the aperture lesson): a 50 mm prime lying on its side on the studio floor, its front towards +z, built as a
// real one is: a chrome mount, a slate barrel, the aperture ring with its f-numbers (it turns so the number set sits under
// the teal index mark), a ribbed rubber focus ring, the front with its engraving and its glass. Inside, the iris: nine
// charcoal diaphragm blades over a light, the opening they leave a nine-sided hole.
// aperture 0 → 1: the blades close from f/1.4 (wide open) to f/22, an eighth of the way per full stop. The opening's
// area halves each stop (its radius × 1/√2) and its polygon turns a little as it closes, as a real iris does. A spring
// may carry it a little past either end; it is drawn there as it is.
// breathe −1 → 1: added to the aperture, a quarter of the scale either way (the blades breathing while the lens is
// hovered, a move of the lesson's own, so the learner's knob keeps the aperture channel). glow 0 → 1: the aperture
// ring lit mint round its edges (a task done on it).
// Anchors (userData.anchors, mm in its own frame) for what the lesson pins to it: blades (just inside the iris's rim,
// lower left, at the middle of a blade's edge wide open: on a blade at every stop), ring (the aperture ring's top),
// axis (the middle of the aperture ring, on the lens's axis: what the ring turns round).
const R_OUT = 36, CY = R_OUT + .6;          // the barrel's radius; its axis this high above the floor
const R_OPEN = 24.8, R_BLADE = 28.6;        // the opening wide open (a thin edge of blade still shows); how far the blades reach (under the iris's rim)
const Z_IRIS = 9, TILT = .045;              // the blades' plane; how much each leans along its edge
const NUMBERS = ['1.4', '2', '2.8', '4', '5.6', '8', '11', '16', '22'], STEP = 15 * Math.PI / 180;

// one blade: the part of a disc beyond a straight edge r from the middle, leaning along that edge (z = x × TILT) so
// that wherever blades overlap, the one that starts last going round lies on top: the iris's pinwheel
function __bladeGeometry(r) {
  const w = Math.sqrt(Math.max(0, R_BLADE * R_BLADE - r * r)), a0 = Math.atan2(r, w);
  const s = new THREE.Shape(); s.moveTo(w, r); s.absarc(0, 0, R_BLADE, a0, Math.PI - a0, false); s.lineTo(w, r);
  const g = new THREE.ShapeGeometry(s, 28), pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setZ(i, pos.getX(i) * TILT);
  g.computeVertexNormals();
  return g;
}
// text round a circle on a canvas: centred on angle `at` (radians, CCW from +x), on the top (reading outward) or the
// bottom (reading inward), so both read upright from the front
function __arcText(x, text, cx, cy, r, at, top) {
  const widths = [...text].map(ch => x.measureText(ch).width), total = widths.reduce((a, b) => a + b, 0) / r;
  let a = top ? at + total / 2 : at - total / 2;
  [...text].forEach((ch, i) => {
    const half = widths[i] / 2 / r;
    a += top ? -half : half;
    x.save(); x.translate(cx + r * Math.cos(a), cy - r * Math.sin(a)); x.rotate(top ? Math.PI / 2 - a : -Math.PI / 2 - a);
    x.fillText(ch, 0, 0); x.restore();
    a += top ? -half : half;
  });
}
function __ribs(count, r, z, w, h, d, material) {
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(w, h, d), material, count), m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < count; i++) {
    const a = i / count * Math.PI * 2;
    q.setFromAxisAngle(new THREE.Vector3(0, 0, 1), a - Math.PI / 2);
    im.setMatrixAt(i, m.compose(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, z), q, s));
  }
  im.castShadow = true; im.receiveShadow = true;
  return im;
}

function build() {
  const g = new THREE.Group(), body = named(new THREE.Group(), 'lens'); body.position.y = CY; g.add(body);
  const slate = mat(P.slate, { rough: .5, metal: .35, env: .9 }), char = mat(P.charcoal, { rough: .55, metal: .3, env: .8 });
  const rubber = mat(P.rubber, { rough: .92, env: .3 }), black = mat(P.black, { rough: 1, env: .05, side: THREE.DoubleSide });
  // the mount and the back
  body.add(named(band(21, 29.5, -33, -27, metal(P.chrome, .28), .6), 'mount'));
  const cap = new THREE.Mesh(new THREE.CircleGeometry(21.2, 64), black); cap.position.z = -32.6; cap.rotation.y = Math.PI; body.add(cap);
  body.add(named(band(27, 33.6, -27, -8.2, slate, 1), 'barrel'));
  // the index mark the aperture ring's numbers turn to
  const mark = rbox(2.4, 1.2, 6, new THREE.MeshBasicMaterial({ color: new THREE.Color(P.teal).multiplyScalar(2.2) }), .4); mark.position.set(0, 33.9, -10.6); body.add(named(mark, 'index'));
  // the aperture ring: its numbers (one turn of a canvas round it, read from above the front) and a ribbed grip
  const ring = named(new THREE.Group(), 'aperture-ring'); body.add(ring);
  ring.add(band(30, 34.8, -7.6, 3.6, char, .8));
  const nums = canvasTexture(4096, 128, (x, W, H) => {
    x.fillStyle = P.charcoal; x.fillRect(0, 0, W, H);
    x.font = '600 78px "Lesson Jakarta", system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = P.engrave;
    NUMBERS.forEach((n, k) => x.fillText(n, (.5 - k * STEP / (Math.PI * 2)) * W, H / 2 + 4));
  });
  nums.center.set(.5, .5); nums.rotation = Math.PI;
  const band2 = new THREE.CylinderGeometry(34.86, 34.86, 5.6, 192, 1, true); band2.rotateX(Math.PI / 2);
  const numbers = new THREE.Mesh(band2, new THREE.MeshStandardMaterial({ map: nums, roughness: .55, metalness: .25, envMapIntensity: .8 })); numbers.position.z = -3.9; ring.add(numbers);
  ring.add(__ribs(72, 35, 1.9, 1.1, .7, 2.6, char));
  // its glow: a bright band round the ring's front edge and round the lens's front rim (what shows from the front), and a
  // soft halo round the rim, shown only while lit
  const glowMat = new THREE.MeshBasicMaterial({ color: P.mint, transparent: true, opacity: 0, toneMapped: false, depthWrite: false });
  const haloMat = new THREE.MeshBasicMaterial({ color: P.mint, transparent: true, opacity: 0, toneMapped: false, depthWrite: false, side: THREE.DoubleSide });
  const glow = new THREE.Group(); glow.visible = false; glow.userData.noPick = true;
  for (const [r, z, w] of [[34.9, 3.9, .55], [35.4, 31.2, .7]]) { const t = new THREE.Mesh(new THREE.TorusGeometry(r, w, 8, 160), glowMat); t.position.z = z; glow.add(t); }
  const halo = new THREE.Mesh(new THREE.RingGeometry(35.6, 41, 160), haloMat); halo.position.z = 31.3; glow.add(halo);
  body.add(glow);
  // the focus ring, ribbed rubber
  body.add(named(band(30, 35.2, 4.2, 21, rubber, .9), 'focus-ring'));
  body.add(__ribs(96, 35.4, 12.6, 1.5, .9, 14.6, rubber));
  // the front: its barrel, the engraved face, the black tube inside, the iris's rim, the glass
  body.add(named(band(31, 35.2, 21.6, 31, char, 1.2), 'front'));
  const face = canvasTexture(1024, 1024, (x, W) => {
    x.fillStyle = P.charcoal; x.fillRect(0, 0, W, W);
    const k = W / 2 / 34.7; x.fillStyle = 'rgba(232, 238, 242, .86)'; x.textBaseline = 'middle'; x.textAlign = 'center';
    x.font = '600 25px "Lesson Jakarta", system-ui, sans-serif'; __arcText(x, 'ASPHERICAL  ·  50 mm  1:1.4', W / 2, W / 2, 33.1 * k, Math.PI / 2, true);
    x.font = '500 22px "Lesson Jakarta", system-ui, sans-serif'; __arcText(x, 'Ø58 mm  ·  LENS FOR LEARNING', W / 2, W / 2, 33.1 * k, -Math.PI / 2, false);
  });
  const faceRing = new THREE.Mesh(new THREE.RingGeometry(31.4, 34.7, 160), new THREE.MeshStandardMaterial({ map: face, roughness: .5, metalness: .3, envMapIntensity: .7 }));
  faceRing.position.z = 31.02; body.add(faceRing);
  const tube = new THREE.CylinderGeometry(30.8, 30.8, 21, 96, 1, true); tube.rotateX(Math.PI / 2);
  const inside = new THREE.Mesh(tube, black); inside.position.z = 20.5; body.add(inside);
  const rim = new THREE.Mesh(new THREE.RingGeometry(26.3, 30.9, 128), mat(P.black, { rough: .8, env: .2 })); rim.position.z = 10.6; body.add(named(rim, 'iris-rim'));
  const glassGeo = new THREE.SphereGeometry(120, 96, 8, 0, Math.PI * 2, 0, Math.asin(30.7 / 120)); glassGeo.rotateX(Math.PI / 2);
  const glass = new THREE.Mesh(glassGeo, new THREE.MeshPhysicalMaterial({ color: '#141A1E', roughness: .02, metalness: 0, transparent: true, opacity: .3, envMapIntensity: 2.4, clearcoat: 1, clearcoatRoughness: .02, iridescence: .7, iridescenceIOR: 1.6, iridescenceThicknessRange: [380, 640], depthWrite: false }));
  glass.position.z = 26.4 - 120 * Math.cos(Math.asin(30.7 / 120)); glass.renderOrder = 2; glass.userData.noPick = true; body.add(named(glass, 'glass'));
  const glint = new THREE.Mesh(new THREE.TorusGeometry(30.55, .32, 8, 128), new THREE.MeshBasicMaterial({ color: P.glint, transparent: true, opacity: .6 })); glint.position.z = 26.5; body.add(glint);
  // the light behind the iris, and the blades over it
  const light = new THREE.Mesh(new THREE.CircleGeometry(27.6, 96), new THREE.MeshBasicMaterial({ color: P.light, toneMapped: false })); light.position.z = 4.4; body.add(named(light, 'light'));
  const blades = named(new THREE.Group(), 'blades'); blades.position.z = Z_IRIS; body.add(blades);
  // satin blades whose edges catch the softboxes, so nine of them read sliding over each other
  const bladeMat = new THREE.MeshStandardMaterial({ color: '#5A5F67', roughness: .3, metalness: .75, envMapIntensity: 1.7, side: THREE.DoubleSide });
  const list = [];
  for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(__bladeGeometry(R_OPEN), bladeMat); b.name = `blade-${i + 1}`; b.userData.part = 'blades'; b.castShadow = false; blades.add(b); list.push(b); }
  // the beam (step 2): the light the lens takes in, from the scene in front to its glass, as wide there as the opening
  const beamMat = new THREE.ShaderMaterial({
    uniforms: { k: { value: 0 }, col: { value: new THREE.Color(P.glint) } },
    vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main() { vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform float k; uniform vec3 col; varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main() { float edge = pow(abs(dot(vN, vV)), 1.6); float along = smoothstep(0.0, .55, vUv.y) * (1.0 - smoothstep(.92, 1.0, vUv.y)); gl_FragColor = vec4(col * k * edge * along, 1.0); }',
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: true,
  });
  const beamGeo = new THREE.CylinderGeometry(1, 1, 1, 64, 1, true); beamGeo.translate(0, .5, 0); beamGeo.rotateX(Math.PI / 2);
  // (tilted up and to the side, as the low sun comes in, so the camera sees it from the side, not end on)
  const beam = new THREE.Mesh(beamGeo, beamMat); beam.position.z = Z_IRIS; beam.rotation.set(-.42, -.62, 0); beam.visible = false; beam.userData.noPick = true; beam.renderOrder = 3; body.add(beam);
  g.add(contact(56, 86, .2));
  g.userData = { body, ring, blades: list, glow, glowMat, haloMat, beam, beamMat, light, a: null, lit: -1, anchors: { blades: [-15.6, CY - 9, 9.6], ring: [0, CY + 35.2, -3.9], axis: [0, CY, -2] } };
  update(g, {}, { aperture: 0 });
  return g;
}

function update(g, p, ch) {
  const u = g.userData, lit = Math.max(0, Math.min(1, ch.glow ?? 0));
  if (Math.abs(u.lit - lit) > 1e-3) { u.lit = lit; u.glow.visible = lit > .005; u.glowMat.opacity = .95 * lit; u.haloMat.opacity = .35 * lit; }
  const a = Math.max(-.08, Math.min(1.08, (ch.aperture ?? 0) + .25 * (ch.breathe ?? 0))), beam = Math.max(0, Math.min(1, ch.beam ?? 0));
  const s = a * 8, r = R_OPEN * Math.pow(2, -s / 2);
  // the beam: as wide at the glass as the opening, flaring out toward the scene; its light all through the opening, so
  // a narrow one is brighter per area but carries less (each stop halves what reaches the sensor)
  u.beam.visible = beam > .01;
  if (u.beam.visible) { u.beam.scale.set(r * 1.02, r * 1.02, 230); u.beamMat.uniforms.k.value = beam * (.55 + .45 * (1 - r / R_OPEN)); }
  u.light.material.color.set(P.light).multiplyScalar(.35 + .65 * Math.pow(r / R_OPEN, 2) * (1 + beam * .8));
  if (u.a !== null && Math.abs(u.a - a) < 1e-4) return;
  u.a = a;
  const twist = s * 2.2 * Math.PI / 180, geo = __bladeGeometry(r);
  u.blades.forEach((b, i) => { if (b.geometry !== geo) b.geometry.dispose(); b.geometry = geo; b.rotation.z = i * Math.PI * 2 / 9 + twist; });
  u.ring.rotation.z = -s * STEP;
}
