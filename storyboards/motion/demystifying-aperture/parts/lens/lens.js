// The lens (the aperture lesson): a 50 mm prime lying on its side on the studio floor, its front towards +z, built as a
// real one is: a chrome mount, a slate barrel, the aperture ring with its f-numbers (it turns so the number set sits under
// the amber index mark), a ribbed rubber focus ring, the front with its engraving. Inside: two glass groups in their
// cells, the iris between them (nine satin diaphragm blades, the opening they leave a nine-sided hole), baffles, and
// behind the mount the camera's sensor.
// aperture 0 → 1: the blades close from f/1.4 (wide open) to f/22, an eighth of the way per full stop. The opening's
// area halves each stop (its radius × 1/√2) and its polygon turns a little as it closes, as a real iris does. A spring
// may carry it a little past either end; it is drawn there as it is.
// breathe −1 → 1: added to the aperture, a quarter of the scale either way (the blades breathing, a move of the
// lesson's own, so the learner's knob keeps the aperture channel). glow 0 → 1: the aperture ring lit amber round its
// edges (a task done on it). beam 0 → 1: the light the lens takes in as a beam from the low sun into its glass.
// cut 0 → 1: the barrel opened as a cutaway: a wedge of every shell taken away on the camera's side (two clipping planes
// through the axis, the cut faces closed with caps), the light behind the iris gone and the real path shown instead:
// light in through the front glass, narrowed by the opening, spread over the sensor, which glows as much as the opening
// lets through. caliper 0 → 1: a glowing measure across the opening, as wide as it is.
// Anchors (userData.anchors, mm in its own frame) for what the lesson pins to it: frontGlass, blades (on a blade at
// every stop), ring and ringTop (the aperture ring, on the sides the cutaway leaves), sensor, axis (the middle of the aperture ring,
// on the lens's axis: what the ring turns round), caliper (the measure's right end, moving with the opening).
const R_OUT = 36, CY = R_OUT + .6;          // the barrel's radius; its axis this high above the floor
const R_OPEN = 24.8, R_BLADE = 28.6;        // the opening wide open (a thin edge of blade still shows); how far the blades reach (under the iris's rim)
const Z_IRIS = 9, TILT = .045;              // the blades' plane; how much each leans along its edge
const Z_SENSOR = -45.5, R_SENSOR = 12.5;    // the sensor's face behind the mount; how wide the light lands on it
const CUT_MID = 46 * Math.PI / 180, CUT_HALF = 58 * Math.PI / 180;   // the cutaway's wedge: its middle (towards the camera, up and to +x), half its width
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
// a band's profile ([r, z] round the axis), as band() turns it
const __bandProfile = (r0, r1, z0, z1, b) => [[r0, z0], [r1 - b, z0], [r1, z0 + b], [r1, z1 - b], [r1 - b, z1], [r0, z1]];
// a glass element: flat-edged, its faces bulging sf towards the front and sb towards the back (negative: hollowed)
function __element(R, z0, z1, sf, sb, material) {
  const pts = [], N = 18;
  for (let i = 0; i <= N; i++) { const t = i / N; pts.push([R * t, z0 - sb * (1 - t * t)]); }
  for (let i = N; i >= 0; i--) { const t = i / N; pts.push([R * t, z1 + sf * (1 - t * t)]); }
  const m = turned(pts, material, 96); m.castShadow = false; m.receiveShadow = false; m.renderOrder = 2; m.userData.noPick = true;
  return m;
}
// a strip between two rings round the axis (a piece of the light's path), written again as the opening changes
function __cone() {
  const N = 56, g = new THREE.BufferGeometry(), pos = new Float32Array((N + 1) * 6), nor = new Float32Array((N + 1) * 6), uv = new Float32Array((N + 1) * 4), idx = [];
  for (let i = 0; i <= N; i++) { uv[i * 4] = i / N; uv[i * 4 + 1] = 0; uv[i * 4 + 2] = i / N; uv[i * 4 + 3] = 1; if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
  g.userData.N = N;
  return g;
}
function __setCone(g, z0, r0, z1, r1) {
  const N = g.userData.N, pos = g.attributes.position.array, nor = g.attributes.normal.array;
  for (let i = 0; i <= N; i++) {
    const a = i / N * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), o = i * 6;
    pos[o] = c * r0; pos[o + 1] = s * r0; pos[o + 2] = z0; pos[o + 3] = c * r1; pos[o + 4] = s * r1; pos[o + 5] = z1;
    nor[o] = nor[o + 3] = c; nor[o + 1] = nor[o + 4] = s; nor[o + 2] = nor[o + 5] = 0;
  }
  g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true;
  g.computeBoundingSphere();
}

function build() {
  const g = new THREE.Group(), body = named(new THREE.Group(), 'lens'); body.position.y = CY; g.add(body);
  // the cutaway: every shell's material is clipped where both planes clip (a wedge through the axis); closed, the
  // planes clip nowhere
  const planes = [new THREE.Plane(new THREE.Vector3(0, 1, 0), 1e6), new THREE.Plane(new THREE.Vector3(0, 1, 0), 1e6)];
  // (the lens is lit by the studio alone and stays clear of its haze, which drops the meadow round it into the dark)
  // (both sides drawn: cut open, a shell is seen from inside, where its walls face away)
  const cl = m => { const c = m.clone(); c.clippingPlanes = planes; c.clipIntersection = true; c.fog = false; c.side = THREE.DoubleSide; return c; };
  const nofog = m => { m.fog = false; return m; };
  const slate = cl(mat(P.slate, { rough: .5, metal: .35, env: .9 })), char = cl(mat(P.charcoal, { rough: .55, metal: .3, env: .8 }));
  const rubber = cl(mat(P.rubber, { rough: .92, env: .3 })), black = cl(mat('#16181C', { rough: .9, env: .3, side: THREE.DoubleSide }));
  const chrome = cl(metal(P.chrome, .28)), matte = cl(mat('#23262B', { rough: .8, env: .5 })), cell = cl(mat('#3A4048', { rough: .55, metal: .45, env: .9 }));
  // what lines the barrel inside takes a little of the light that passes through it once it is cut open (else the
  // inside of a black lens in a dark studio is black on black)
  const walls = [[matte, .16], [cell, .2], [black, .12]];
  // (and its outside takes more of the studio's light, so what is left of the barrel round the cut stays in the picture)
  const outer = [slate, char, rubber, chrome].map(m => [m, m.envMapIntensity]);
  walls.forEach(([m]) => { m.emissive = new THREE.Color(P.glint); m.emissiveIntensity = 0; });
  // the cut faces: each shell's profile as a flat cap on either side of the wedge, a little lighter than the shell (a
  // section through metal), an amber line round it
  const capA = new THREE.Group(), capB = new THREE.Group(); capA.visible = capB.visible = false; capA.userData.noPick = capB.userData.noPick = true; body.add(capA, capB);
  const edge = new THREE.LineBasicMaterial({ color: new THREE.Color(P.amber).multiplyScalar(1.3), transparent: true, opacity: .4, toneMapped: false, fog: false });
  const capMats = new Map();
  const section = (profile, col) => {
    if (!capMats.has(col)) capMats.set(col, new THREE.MeshStandardMaterial({ color: new THREE.Color(col).lerp(new THREE.Color('#8D949D'), .13), roughness: .75, metalness: .2, envMapIntensity: .2, side: THREE.DoubleSide, fog: false }));
    const s = new THREE.Shape(profile.map(([r, z]) => new THREE.Vector2(r, z))), geo = new THREE.ShapeGeometry(s);
    const line = new THREE.BufferGeometry().setFromPoints([...profile, profile[0]].map(([r, z]) => new THREE.Vector3(r, z, 0)));
    for (const cap of [capA, capB]) {
      const m = new THREE.Mesh(geo, capMats.get(col)); m.rotation.x = Math.PI / 2; cap.add(m);
      const l = new THREE.Line(line, edge); l.rotation.x = Math.PI / 2; l.position.z = 0; cap.add(l);
    }
  };
  const shell = (r0, r1, z0, z1, material, col, b, name) => {
    const m = band(r0, r1, z0, z1, material, b);
    section(__bandProfile(r0, r1, z0, z1, b ?? .8), col);
    return name ? named(m, name) : m;
  };
  // the mount and the back
  body.add(shell(21, 29.5, -33, -27, chrome, P.chrome, .6, 'mount'));
  const cap = new THREE.Mesh(new THREE.CircleGeometry(21.2, 64), black); cap.position.z = -32.6; cap.rotation.y = Math.PI; body.add(cap);
  body.add(shell(27, 33.6, -27, -8.2, slate, P.slate, 1, 'barrel'));
  // the index mark the aperture ring's numbers turn to
  const mark = rbox(2.4, 1.2, 6, new THREE.MeshBasicMaterial({ color: new THREE.Color(P.teal).multiplyScalar(2.2), clippingPlanes: planes, clipIntersection: true, fog: false }), .4); mark.position.set(0, 33.9, -10.6); body.add(named(mark, 'index'));
  // the aperture ring: its numbers (one turn of a canvas round it, read from above the front) and a ribbed grip
  const ring = named(new THREE.Group(), 'aperture-ring'); body.add(ring);
  ring.add(shell(30, 34.8, -7.6, 3.6, char, P.charcoal, .8));
  const nums = canvasTexture(4096, 128, (x, W, H) => {
    x.fillStyle = P.charcoal; x.fillRect(0, 0, W, H);
    x.font = '600 78px "Lesson Jakarta", system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = P.engrave;
    NUMBERS.forEach((n, k) => x.fillText(n, (.5 - k * STEP / (Math.PI * 2)) * W, H / 2 + 4));
  });
  nums.center.set(.5, .5); nums.rotation = Math.PI;
  const band2 = new THREE.CylinderGeometry(34.86, 34.86, 5.6, 192, 1, true); band2.rotateX(Math.PI / 2);
  const numbers = new THREE.Mesh(band2, new THREE.MeshStandardMaterial({ map: nums, roughness: .55, metalness: .25, envMapIntensity: .8, clippingPlanes: planes, clipIntersection: true, fog: false })); numbers.position.z = -3.9; ring.add(numbers);
  ring.add(__ribs(72, 35, 1.9, 1.1, .7, 2.6, char));
  // its glow: a bright band round the ring's front edge and round the lens's front rim (what shows from the front), and a
  // soft halo round the rim, shown only while lit
  const glowMat = new THREE.MeshBasicMaterial({ color: P.mint, transparent: true, opacity: 0, toneMapped: false, depthWrite: false, fog: false });
  const haloMat = new THREE.MeshBasicMaterial({ color: P.mint, transparent: true, opacity: 0, toneMapped: false, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const glow = new THREE.Group(); glow.visible = false; glow.userData.noPick = true;
  for (const [r, z, w] of [[34.9, 3.9, .55], [35.4, 31.2, .7]]) { const t = new THREE.Mesh(new THREE.TorusGeometry(r, w, 8, 160), glowMat); t.position.z = z; glow.add(t); }
  const halo = new THREE.Mesh(new THREE.RingGeometry(35.6, 41, 160), haloMat); halo.position.z = 31.3; glow.add(halo);
  body.add(glow);
  // the focus ring, ribbed rubber
  body.add(shell(30, 35.2, 4.2, 21, rubber, '#2A2E33', .9, 'focus-ring'));
  body.add(__ribs(96, 35.4, 12.6, 1.5, .9, 14.6, rubber));
  // the front: its barrel, the engraved face, the black tube inside, the iris's rim, the glass
  body.add(shell(31, 35.2, 21.6, 31, char, P.charcoal, 1.2, 'front'));
  const face = canvasTexture(1024, 1024, (x, W) => {
    x.fillStyle = P.charcoal; x.fillRect(0, 0, W, W);
    const k = W / 2 / 34.7; x.fillStyle = 'rgba(232, 238, 242, .86)'; x.textBaseline = 'middle'; x.textAlign = 'center';
    x.font = '600 25px "Lesson Jakarta", system-ui, sans-serif'; __arcText(x, 'ASPHERICAL  ·  50 mm  1:1.4', W / 2, W / 2, 33.1 * k, Math.PI / 2, true);
    x.font = '500 22px "Lesson Jakarta", system-ui, sans-serif'; __arcText(x, 'Ø58 mm  ·  LENS FOR LEARNING', W / 2, W / 2, 33.1 * k, -Math.PI / 2, false);
  });
  const faceRing = new THREE.Mesh(new THREE.RingGeometry(31.4, 34.7, 160), new THREE.MeshStandardMaterial({ map: face, roughness: .5, metalness: .3, envMapIntensity: .7, clippingPlanes: planes, clipIntersection: true, fog: false }));
  faceRing.position.z = 31.02; body.add(faceRing);
  const tube = new THREE.CylinderGeometry(30.8, 30.8, 21, 96, 1, true); tube.rotateX(Math.PI / 2);
  const inside = new THREE.Mesh(tube, black); inside.position.z = 20.5; body.add(inside);
  // what the shells hold, seen once the barrel is cut: the sleeve under the rings, the two groups' cells, baffles
  body.add(shell(27.2, 30, -8, 10.2, matte, '#1A1D21', .3));
  body.add(shell(22, 27, -25.4, -5, cell, '#2B3037', .5, 'rear-cell'));
  body.add(shell(26.6, 30.8, 12.4, 20.4, cell, '#2B3037', .4, 'front-cell'));
  body.add(shell(23.6, 27.2, .2, 1.6, matte, '#1A1D21', .2));
  // the iris's housing: a rim before the blades, a plate behind them (the blades slide between the two)
  const rimMat = nofog(mat(P.black, { rough: .8, env: .2 }).clone());
  const rim = new THREE.Mesh(new THREE.RingGeometry(26.3, 30.9, 128), rimMat); rim.position.z = 10.6; body.add(named(rim, 'iris-rim'));
  const plate = new THREE.Mesh(new THREE.RingGeometry(26.6, 30.9, 128), nofog(mat(P.black, { rough: .8, env: .2, side: THREE.DoubleSide }).clone())); plate.position.z = 7.3; plate.userData.part = 'iris-rim'; body.add(plate);
  // the glass: the front element (its coating a green-gold sheen), one behind it, the rear group's two
  // (the coating's green: the glass's depth a dark emerald, its rim and the softboxes' mirror in it brighter, one white highlight)
  const green = new THREE.ShaderMaterial({
    vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec3 vP; void main() { vP = position; vec4 w = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main() {
        vec3 n = normalize(vN), v = normalize(vV); if (dot(n, v) < 0.0) n = -n;
        vec3 r = reflect(-v, n); float f = pow(1.0 - abs(dot(n, v)), 2.2), rim = smoothstep(16.0, 30.6, length(vP.xy));
        // the top box mirrored green down one side of the bulge, and the small box's white highlight
        float box = smoothstep(.28, .85, r.y), low = smoothstep(.1, .9, -r.y);
        float hi = smoothstep(.985, .996, dot(r, normalize(vec3(.28, .62, .72))));
        vec3 col = vec3(.010, .075, .052) + vec3(.02, .34, .23) * (.75 * box + .28 * low + .5 * rim * f) + vec3(.9, 1.0, .96) * hi * .9;
        gl_FragColor = vec4(col, clamp(.12 + .3 * box + .22 * rim + .3 * f + hi, 0.0, .9));
      }`,
    transparent: true, depthWrite: false, side: THREE.FrontSide, fog: false, toneMapped: true,
  });
  const coat = (col, op) => new THREE.MeshPhysicalMaterial({ color: col, roughness: .02, metalness: 0, transparent: true, opacity: op, envMapIntensity: 2.4, clearcoat: 1, clearcoatRoughness: .02, iridescence: .7, iridescenceIOR: 1.6, iridescenceThicknessRange: [380, 640], depthWrite: false, side: THREE.DoubleSide, fog: false });
  const glassFront = coat('#141A1E', .3), glassIn = coat('#2A8478', .0);
  body.add(named(__element(30.6, 22.4, 24.6, 3.4, 1.2, glassFront), 'glass'));
  const sheen = __element(30.5, 24.2, 24.8, 3.6, 0, green); sheen.renderOrder = 3; body.add(sheen);
  const inner = [__element(26.4, 14.2, 16.6, 1.4, -1.6, glassIn), __element(21.8, -13.4, -8.6, 2.6, 2.2, glassIn), __element(21.8, -23.6, -19.4, -1.2, 2.4, glassIn)];
  inner.forEach(e => { e.visible = false; body.add(e); });
  const glint = new THREE.Mesh(new THREE.TorusGeometry(30.55, .32, 8, 128), new THREE.MeshBasicMaterial({ color: P.glint, transparent: true, opacity: .6, clippingPlanes: planes, clipIntersection: true, fog: false })); glint.position.z = 26.5; body.add(glint);
  // the light behind the iris (the lens whole), and the blades over it
  const light = new THREE.Mesh(new THREE.CircleGeometry(27.6, 96), new THREE.MeshBasicMaterial({ color: P.light, toneMapped: false, transparent: true, fog: false })); light.position.z = 4.4; body.add(named(light, 'light'));
  const blades = named(new THREE.Group(), 'blades'); blades.position.z = Z_IRIS; body.add(blades);
  // satin blades whose edges catch the softboxes, so nine of them read sliding over each other
  // (cut open, the blades take the light that reaches them: an iris seen as a lit disc with its hole)
  const bladeMat = new THREE.MeshStandardMaterial({ color: '#5A5F67', roughness: .3, metalness: .75, envMapIntensity: 1.7, side: THREE.DoubleSide, fog: false, emissive: new THREE.Color(P.glint), emissiveIntensity: 0 });
  const list = [];
  for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(__bladeGeometry(R_OPEN), bladeMat); b.name = `blade-${i + 1}`; b.userData.part = 'blades'; b.castShadow = false; blades.add(b); list.push(b); }
  // the sensor behind the mount: the camera's plate, and the light-sensitive face that glows with what reaches it
  const sensor = named(new THREE.Group(), 'sensor'); sensor.position.z = Z_SENSOR; sensor.visible = false; body.add(sensor);
  const board = rbox(46, 34, 2.4, nofog(mat('#15181C', { rough: .7, metal: .3, env: .6 }).clone()), 1.2); board.position.z = -1.5; sensor.add(board);
  const frame = rbox(33, 23, 1.2, nofog(mat('#2C3138', { rough: .45, metal: .6, env: .9 }).clone()), .5); frame.position.z = -.3; sensor.add(frame);
  const faceMat = new THREE.MeshBasicMaterial({ color: P.light, toneMapped: false, fog: false });
  const sface = new THREE.Mesh(new THREE.PlaneGeometry(30, 20), faceMat); sface.position.z = .36; sensor.add(sface);
  const haloS = new THREE.Mesh(new THREE.PlaneGeometry(52, 40), new THREE.MeshBasicMaterial({ map: canvasTexture(128, 128, (x) => { const gr = x.createRadialGradient(64, 64, 6, 64, 64, 64); gr.addColorStop(0, 'rgba(255, 190, 90, .7)'); gr.addColorStop(1, 'rgba(255, 190, 90, 0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); }), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }));
  haloS.position.z = .5; haloS.userData.noPick = true; sensor.add(haloS);
  // the light: a beam (step 2) from the low sun into the glass, as wide there as the opening; and, the barrel cut, its
  // path along the axis: in through the front glass, narrowed to the opening, spread over the sensor
  // (the sun's beam is brightest through its middle, a shaft of light; the path inside the barrel is brightest along its
  // edges, a sleeve of light, so the glass, the blades and the barrel it passes show through it)
  const beamMat = (sleeve) => new THREE.ShaderMaterial({
    uniforms: { k: { value: 0 }, col: { value: new THREE.Color('#FFAE50') }, lo: { value: .55 }, hi: { value: .92 }, sleeve: { value: sleeve ? 1 : 0 } },
    vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main() { vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform float k; uniform vec3 col; uniform float lo; uniform float hi; uniform float sleeve; varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main() { float f = abs(dot(normalize(vN), normalize(vV))); float edge = mix(pow(f, 1.6), .16 + .84 * pow(1.0 - f, 2.2), sleeve); float along = smoothstep(0.0, lo, vUv.y) * (1.0 - smoothstep(hi, 1.0, vUv.y)); gl_FragColor = vec4(col * k * edge * along, 1.0); }',
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: true,
  });
  const sunMat = beamMat();
  const beamGeo = new THREE.CylinderGeometry(1, 1, 1, 64, 1, true); beamGeo.translate(0, .5, 0); beamGeo.rotateX(Math.PI / 2);
  // (low and from the camera's side of the axis, as the last sun comes in over the table: seen from the side, not end on)
  const beam = new THREE.Mesh(beamGeo, sunMat); beam.position.z = Z_IRIS; beam.rotation.set(.12, -.5, 0); beam.visible = false; beam.userData.noPick = true; beam.renderOrder = 3; body.add(beam);
  const path = new THREE.Group(); path.visible = false; path.userData.noPick = true; body.add(path);
  const rays = [0, 1, 2].map(i => { const m = beamMat(true); m.uniforms.lo.value = i === 0 ? .5 : .001; m.uniforms.hi.value = .999; const c = new THREE.Mesh(__cone(), m); c.renderOrder = 3; c.frustumCulled = false; path.add(c); return c; });
  // the caliper: a glowing measure across the opening, just before the blades
  const calMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(P.amber).multiplyScalar(1.5), transparent: true, opacity: 0, toneMapped: false, depthWrite: false, fog: false });
  const caliper = new THREE.Group(); caliper.position.z = Z_IRIS + 1.1; caliper.visible = false; caliper.userData.noPick = true; caliper.renderOrder = 4; body.add(caliper);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(1, .46, .1), calMat); caliper.add(bar);
  const tri = new THREE.Shape(); tri.moveTo(0, 0); tri.lineTo(2.6, 1.3); tri.lineTo(2.6, -1.3); tri.lineTo(0, 0);
  const ends = [-1, 1].map(s => { const e = new THREE.Group(); const tick = new THREE.Mesh(new THREE.BoxGeometry(.46, 6.4, .1), calMat); const head = new THREE.Mesh(new THREE.ShapeGeometry(tri), calMat); head.scale.x = -s; e.add(tick, head); caliper.add(e); return e; });
  // the studio's table under it: dark satin that takes the softboxes' sheen and melts into the dark at its edge
  const tableMat = new THREE.MeshStandardMaterial({ color: '#111214', roughness: .4, metalness: .3, envMapIntensity: .6, transparent: true, fog: false, depthWrite: false,
    alphaMap: canvasTexture(256, 256, (x) => { const gr = x.createRadialGradient(128, 128, 20, 128, 128, 128); gr.addColorStop(0, '#fff'); gr.addColorStop(.3, '#fff'); gr.addColorStop(1, '#000'); x.fillStyle = gr; x.fillRect(0, 0, 256, 256); }) });
  g.add(studioFloor(body));
  const table = new THREE.Mesh(new THREE.CircleGeometry(170, 96), tableMat); table.rotation.x = -Math.PI / 2; table.position.y = .12; table.userData.noPick = true; table.userData.flat = true; table.renderOrder = -2; table.userData.outdoors = true; g.add(table);
  const shadow = contact(96, 132, .62); shadow.material.fog = false; g.add(shadow);
  const anchors = { frontGlass: [-12, CY + 13, 27.4], blades: [-7, CY - 5, 9.6], ring: [26.4, CY - 23, -2], ringTop: [-12.4, CY + 32.8, -2], sensor: [0, CY, Z_SENSOR + .4], axis: [0, CY, -2], caliper: [R_OPEN, CY, Z_IRIS + 1.1] };
  g.userData = { bladeMat, walls, outer, body, ring, blades: list, glow, glowMat, haloMat, beam, sunMat, light, planes, capA, capB, edge, cap, inner, glassIn, sensor, faceMat, haloS, path, rays, caliper, calMat, bar, ends, a: null, lit: -1, cutAt: -1, anchors };
  update(g, {}, { aperture: 0 });
  return g;
}

const __n = new THREE.Vector3(), __p = new THREE.Vector3(), __m3 = new THREE.Matrix3();
function update(g, p, ch) {
  const u = g.userData, lit = Math.max(0, Math.min(1, ch.glow ?? 0));
  if (Math.abs(u.lit - lit) > 1e-3) { u.lit = lit; u.glow.visible = lit > .005; u.glowMat.opacity = .95 * lit; u.haloMat.opacity = .35 * lit; }
  const a = Math.max(-.08, Math.min(1.08, (ch.aperture ?? 0) + .25 * (ch.breathe ?? 0))), beam = Math.max(0, Math.min(1, ch.beam ?? 0));
  const s = a * 8, r = R_OPEN * Math.pow(2, -s / 2), open = r / R_OPEN;
  const cut = Math.max(0, Math.min(1, ch.cut ?? 0)), cal = Math.max(0, Math.min(1, ch.caliper ?? 0));
  // the beam: as wide at the glass as the opening, flaring out toward the scene; its light all through the opening, so
  // a narrow one is brighter per area but carries less (each stop halves what reaches the sensor)
  u.beam.visible = beam > .01 && cut < .5;
  if (u.beam.visible) { u.beam.scale.set(r * 1.02, r * 1.02, 230); u.sunMat.uniforms.k.value = beam * (1 - cut * 2) * (.55 + .45 * (1 - open)); }
  u.light.visible = cut < .98;
  u.light.material.opacity = 1 - cut;
  u.light.material.color.set('#FFE2A6').multiplyScalar(.55 + 1.1 * open * open * (1 + beam * .8));
  // the cutaway: the wedge opens from its middle; the planes are the world's, so they follow the lens where it lies
  if (Math.abs(u.cutAt - cut) > 1e-4) {
    u.cutAt = cut;
    const e = cut * cut * (3 - 2 * cut), half = CUT_HALF * e, t0 = CUT_MID - half, t1 = CUT_MID + half, on = cut > .004;
    u.body.updateWorldMatrix(true, false);
    __m3.getNormalMatrix(u.body.matrixWorld); __p.setFromMatrixPosition(u.body.matrixWorld);
    if (on) {
      u.planes[0].setFromNormalAndCoplanarPoint(__n.set(Math.sin(t0), -Math.cos(t0), 0).applyMatrix3(__m3).normalize(), __p);
      u.planes[1].setFromNormalAndCoplanarPoint(__n.set(-Math.sin(t1), Math.cos(t1), 0).applyMatrix3(__m3).normalize(), __p);
    } else { u.planes[0].set(__n.set(0, 1, 0), 1e6); u.planes[1].set(__n.set(0, 1, 0), 1e6); }
    u.capA.visible = u.capB.visible = on; u.capA.rotation.z = t0; u.capB.rotation.z = t1;
    u.edge.opacity = .4 * e;
    u.cap.visible = !on;
    u.inner.forEach(el => { el.visible = on; }); u.glassIn.opacity = .24 * e;
    u.sensor.visible = on; u.sensor.scale.setScalar(.6 + .4 * e);
    u.path.visible = cut > .35;
  }
  // the light's path through the cut barrel: as wide as the opening lets it be, as bright as what gets through
  if (u.path.visible) {
    const k = Math.min(1, (cut - .35) / .5), rin = Math.min(27.5, r * 1.12 + 1.5);
    __setCone(u.rays[0].geometry, 170, rin, 23.5, rin); __setCone(u.rays[1].geometry, 23.5, rin, Z_IRIS, r); __setCone(u.rays[2].geometry, Z_IRIS, r, Z_SENSOR + .6, R_SENSOR);
    // (dimmer per width as it widens: a wide beam is seen through more of itself, and must not hide what it passes)
    u.rays[0].material.uniforms.k.value = u.rays[1].material.uniforms.k.value = k * (.38 - .27 * open);
    u.rays[2].material.uniforms.k.value = k * (.26 - .08 * open);
  }
  u.walls.forEach(([m, k]) => { m.emissiveIntensity = k * cut * (.4 + .6 * open); });
  u.outer.forEach(([m, k]) => { m.envMapIntensity = k * (1 + .8 * cut); });
  u.bladeMat.emissiveIntensity = .2 * cut;
  u.faceMat.color.set('#FFD089').multiplyScalar(cut * (.3 + 1.7 * open * open));
  u.haloS.material.opacity = cut * Math.min(1, .15 + open * open);
  // the caliper across the opening
  u.caliper.visible = cal > .01;
  if (u.caliper.visible) { u.calMat.opacity = cal; u.bar.scale.x = Math.max(.01, 2 * r - 4.4); u.ends[0].position.x = -r; u.ends[1].position.x = r; }
  u.anchors.caliper[0] = r;
  if (u.a !== null && Math.abs(u.a - a) < 1e-4) return;
  u.a = a;
  const twist = s * 2.2 * Math.PI / 180, geo = __bladeGeometry(r);
  u.blades.forEach((b, i) => { if (b.geometry !== geo) b.geometry.dispose(); b.geometry = geo; b.rotation.z = i * Math.PI * 2 / 9 + twist; });
  u.ring.rotation.z = -s * STEP;
}
