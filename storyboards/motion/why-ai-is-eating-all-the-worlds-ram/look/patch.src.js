// Why AI Is Eating All the World's RAM: the board's turn of the cream-studio look. EDIT THIS FILE: look/patch.json is
// built from it by `node scripts/ram-takes.mjs look` (its code is this file's text).
// The studio is the Computer Memory video's (that board's look/patch.json, 2026-11-15: PCF shadows, the wide far-paper
// shadow, GTAO, bokeh, bloom, a warm vignette and grain, Neutral tone mapping, the warm room), with this video's
// paper and one long table on a darker floor (docs/ram-video-build-plan.md, section 3). The things parts share (a RAM
// stick, a laptop, a phone, a tray and its wafer) are here, under RAM; everything else repeated is the design system's
// (DS, library/systems3d/studio, theme "ram").

// ── the palette and the studio's settings ──
Object.assign(P, {
  paper: '#e6d6b8', paperFar: '#cbb590', floor: '#b39b76', card: '#f1e8d6', cardSide: '#e2d6bf', tile: '#f3eee4',
  ink: '#161210', coral: '#e2553a', coralHot: '#ff8a6a', gold: '#d4aa65', blue: '#2c54c6', char: '#3a3d43',
});
Object.assign(TUNE, {
  exposure: 1.08, key: 3.2, keyColor: '#fffbf4', keyYaw: -100, keyPitch: 38, shadowSoft: 9,
  room: .6, roomColor: '#f6ead8', softKey: .5, softKeySize: .6, softTop: .25, softTopSize: 1,
  ao: .55, aoRadius: 4, bloom: .45, bloomRadius: .45, bloomThreshold: 1.5,
  vignette: .5, vignetteColor: '#7d5c3a', vignetteX: .52, vignetteY: .44, dof: 1, aperture: .000012, maxBlur: .006, focusK: 1, focusY: -.35,
});
// the table: its top is the paper (y = 0), its front and left edges are real, the floor lies FLOOR below
const TABLE = { x0: -2750, x1: 3000, z0: -1550, z1: 1150, t: 40 }, FLOOR = -760;

// ── the studio (the memory video's, as it stood on 2026-11-15) ──
const __B = { comp: null, size: [0, 0], seen: new WeakSet() };
// what the room is (Blender's world and softboxes): a warm shell, the key's softbox and one overhead, seen by every
// surface as its ambient light and what it reflects
function __warmRoom() {
  const room = new THREE.Scene(), R = 100;
  room.add(new THREE.Mesh(new THREE.BoxGeometry(R * 2, R * 2, R * 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(TUNE.roomColor).multiplyScalar(TUNE.room), side: THREE.BackSide })));
  const panel = (yaw, pitch, size, strength) => {
    if (!(strength > 0)) return;
    const y = yaw * Math.PI / 180, p = pitch * Math.PI / 180, d = R * .8;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(size * d, size * d), new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff4e6').multiplyScalar(strength), side: THREE.DoubleSide }));
    m.position.set(Math.sin(y) * Math.cos(p) * d, Math.sin(p) * d, Math.cos(y) * Math.cos(p) * d); m.lookAt(0, 0, 0); room.add(m);
  };
  panel(TUNE.keyYaw, TUNE.keyPitch + 10, TUNE.softKeySize, TUNE.softKey);
  panel(0, 84, TUNE.softTopSize, TUNE.softTop);
  return room;
}
const __VIGNETTE = {
  uniforms: { tDiffuse: { value: null }, strength: { value: .45 }, tint: { value: new THREE.Color() }, center: { value: new THREE.Vector2(.56, .42) }, aspect: { value: 16 / 9 } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float strength; uniform vec3 tint; uniform vec2 center; uniform float aspect; varying vec2 vUv;
    void main() {
      vec4 c = texture2D(tDiffuse, vUv);
      vec2 d = (vUv - center) * vec2(aspect / 1.78, 1.0) / vec2(.62, .56);
      float k = smoothstep(.35, 1.25, length(d)) * strength;
      // a photograph's grain, which also keeps the long soft gradients from banding into rings
      float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5;
      gl_FragColor = vec4(c.rgb * mix(vec3(1.0), tint, k) * (1.0 + n * .018), c.a);
    }`,
};
// the paper's grain: a fibre texture that repeats every 400 mm, so the table reads as paper close up
function __paperGrain() {
  const N = 512, cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d'), r = rng(7);
  x.fillStyle = '#808080'; x.fillRect(0, 0, N, N);
  for (let i = 0; i < 9000; i++) { const v = 118 + (r() - .5) * 26; x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(r() * N, r() * N, 1 + r() * 2.5, 1); }
  for (let i = 0; i < 900; i++) { const v = 128 + (r() - .5) * 40; x.strokeStyle = `rgba(${v},${v},${v},.35)`; x.lineWidth = .6; x.beginPath(); const a = r() * N, b = r() * N, t = r() * 6.283; x.moveTo(a, b); x.lineTo(a + Math.cos(t) * 9, b + Math.sin(t) * 9); x.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; return t;
}
function setup(scene, renderer) {
  // PCF, not VSM (2026-11-15): VSM's blurred depth bled a ghost band of shadow out past the hard disk's walls, from
  // nothing in view; PCF casts only what is there, as Blender does
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = TUNE.exposure;
  const far = new THREE.Color(P.paperFar);
  scene.background = far; scene.fog = new THREE.Fog(far, 4000, 20000);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(__warmRoom(), .02).texture; scene.environmentIntensity = 1;
  const key = __S.key = new THREE.DirectionalLight(TUNE.keyColor, TUNE.key); key.castShadow = true;
  key.shadow.mapSize.set(4096, 4096); key.shadow.radius = TUNE.shadowSoft; key.shadow.blurSamples = 25; key.shadow.bias = -.0004; key.shadow.normalBias = .12;
  scene.add(key, key.target);
  // __fit (the look's) moves a fill and a hemisphere too: here they are there and dark, the room is the ambient light
  scene.add(__S.fill = new THREE.DirectionalLight('#ffffff', 0));
  scene.add(__S.hemi = new THREE.HemisphereLight('#ffffff', '#ffffff', 0));
  // the floor far below the table, darker, in the room's haze
  const fl = __S.floor = new THREE.Mesh(new THREE.PlaneGeometry(80000, 80000), new THREE.MeshStandardMaterial({ color: P.floor, roughness: .95, metalness: 0 }));
  fl.rotation.x = -Math.PI / 2; fl.position.y = FLOOR; fl.receiveShadow = true; fl.userData.flat = true; fl.name = 'floor'; scene.add(fl);
  // the table: one long slab of paper-covered board, its top the paper every part stands on
  const grain = __paperGrain(); grain.repeat.set((TABLE.x1 - TABLE.x0) / 400, (TABLE.z1 - TABLE.z0) / 400);
  const tg = new ADD.RoundedBoxGeometry(TABLE.x1 - TABLE.x0, TABLE.t, TABLE.z1 - TABLE.z0, 3, 5);
  const tm = new THREE.MeshStandardMaterial({ color: P.paper, roughness: .93, metalness: 0, bumpMap: grain, bumpScale: .35 });
  const table = new THREE.Mesh(tg, tm); table.position.set((TABLE.x0 + TABLE.x1) / 2, -TABLE.t / 2 - .01, (TABLE.z0 + TABLE.z1) / 2);
  table.receiveShadow = true; table.castShadow = true; table.name = 'table'; scene.add(table);
  __S.table = table;
}
// ── the key's shadow in two layers (2026-11-15) ──
// The look's key draws its shadow in a square round where the camera aims, sharp but small: in a pitched or low view
// everything past it stood shadowless. A second light, the key's direction at no strength, draws the shadow over all the
// paper the frame sees (far rays held to TUNE.shadowReach × the aim distance), coarser; every material takes the key's
// shadow from the sharp map where it reaches and from the wide one past it, blended over the square's last 6%.
const __CAS = { seen: new WeakSet(), wide: null, o: new THREE.Vector3(), r: new THREE.Vector3(), L: new THREE.Vector3(), X: new THREE.Vector3(), Y: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0), p: [] };
const __CAS_LINE = 'directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;';
const __CAS_SH = (n) => `getShadow( directionalShadowMap[ ${n} ], directionalLightShadows[ ${n} ].shadowMapSize, directionalLightShadows[ ${n} ].shadowIntensity, directionalLightShadows[ ${n} ].shadowBias, directionalLightShadows[ ${n} ].shadowRadius, vDirectionalShadowCoord[ ${n} ] )`;
const __CAS_CHUNK = THREE.ShaderChunk.lights_fragment_begin.includes(__CAS_LINE) ? THREE.ShaderChunk.lights_fragment_begin.replace(__CAS_LINE, `#if UNROLLED_LOOP_INDEX == 0 && NUM_DIR_LIGHT_SHADOWS > 1
		{ vec3 cc = vDirectionalShadowCoord[ 0 ].xyz / vDirectionalShadowCoord[ 0 ].w; vec2 ce = min( cc.xy, 1.0 - cc.xy );
		  float inA = smoothstep( 0.0, 0.06, min( ce.x, ce.y ) ) * step( cc.z, 1.0 );
		  float sA = ${__CAS_SH(0)}, sB = ${__CAS_SH(1)};
		  directLight.color *= ( directLight.visible && receiveShadow ) ? mix( sB, sA, inA ) : 1.0; }
		#else
		${__CAS_LINE}
		#endif`) : null;
function __casMaterials(scene) {
  if (!__CAS_CHUNK) return;
  scene.traverse(o => {
    if (!o.isMesh) return;
    for (const m of [].concat(o.material)) {
      if (!m || m.isShaderMaterial || __CAS.seen.has(m)) continue;
      __CAS.seen.add(m);
      const was = m.onBeforeCompile, key = m.customProgramCacheKey;
      m.onBeforeCompile = function (sh, r) { was?.call(this, sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_begin>', __CAS_CHUNK); };
      m.customProgramCacheKey = function () { return (key ? key.call(this) : '') + '|cas2'; };
      m.needsUpdate = true;
    }
  });
}
function __wideShadow(scene, camera, half) {
  let w = __CAS.wide;
  if (!w) {
    w = __CAS.wide = new THREE.DirectionalLight('#ffffff', 0); w.castShadow = true;
    w.shadow.mapSize.set(4096, 4096); w.shadow.blurSamples = 16; w.shadow.bias = -.0004;
    scene.add(w, w.target);
  }
  camera.updateMatrixWorld(); camera.getWorldDirection(__d);
  const o = __CAS.o.copy(camera.position), t = __d.y < -.05 ? -o.y / __d.y : 400;
  const y = TUNE.keyYaw * Math.PI / 180, p = TUNE.keyPitch * Math.PI / 180;
  const L = __CAS.L.set(Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p));
  const X = __CAS.X.crossVectors(__CAS.up, L).normalize(), Y = __CAS.Y.crossVectors(L, X);
  // the paper the frame sees: its edges every quarter, each ray to where it meets the paper or to the reach
  const reach = Math.max(t, 150) * (TUNE.shadowReach ?? 8), pts = __CAS.p; pts.length = 0;
  for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) {
    if (i % 4 && j % 4) continue;
    const r = __CAS.r.set(i / 2 - 1, j / 2 - 1, .5).unproject(camera).sub(o).normalize();
    const k = Math.min(r.y < -1e-4 ? -o.y / r.y : Infinity, reach);
    pts.push(o.x + r.x * k, o.z + r.z * k);
  }
  let cx = 0, cz = 0, x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (let i = 0; i < pts.length; i += 2) { cx += pts[i]; cz += pts[i + 1]; }
  cx /= pts.length / 2; cz /= pts.length / 2;
  for (let i = 0; i < pts.length; i += 2) {
    const dx = pts[i] - cx, dz = pts[i + 1] - cz, a = dx * X.x + dz * X.z, b = dx * Y.x + dz * Y.z;
    x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b);
  }
  const m = Math.max(20, (x1 - x0 + y1 - y0) * .03); x0 -= m; x1 += m; y0 -= m; y1 += m;
  const size = Math.max(x1 - x0, y1 - y0, 2 * half), R = size * 1.5 + 1500, s = w.shadow.camera;
  w.position.set(cx, 0, cz).addScaledVector(L, R); w.target.position.set(cx, 0, cz); w.target.updateMatrixWorld();
  s.left = x0; s.right = x1; s.top = y1; s.bottom = y0; s.near = Math.max(1, R - size - 1200); s.far = R + size; s.updateProjectionMatrix();
  // as soft in the world as the sharp map's blur, at least two texels; the self-shadow offset grows with the texels
  w.shadow.radius = Math.max(2, TUNE.shadowSoft * 2 * half / size);
  w.shadow.normalBias = (TUNE.normalBias ?? .03) * Math.max(1, size / (2 * half));
  // PCF lets light through under a step where the receiver's lookup is pushed far along its normal: the sharp map
  // keeps a small push too
  __S.key.shadow.normalBias = TUNE.normalBias ?? .03;
  // and a depth bias of a few units at most, whatever the box's depth
  __S.key.shadow.bias = -1.2 / Math.max(1, __S.key.shadow.camera.far - __S.key.shadow.camera.near);
  w.shadow.bias = -1.2 / Math.max(1, s.far - s.near);
  w.intensity = 0;
  __casMaterials(scene);
}
function render(renderer, scene, camera) {
  TUNE.fill = 0; TUNE.shadow = 1;
  const half = __fit(camera);
  __wideShadow(scene, camera, half);
  // the floor stays where setup laid it (the look's __fit moves it under the aim, at the paper's height)
  __S.hemi.intensity = 0; __S.fill.intensity = 0; __S.floor.material.opacity = 1; __S.floor.position.y = FLOOR;
  renderer.toneMappingExposure = TUNE.exposure;
  // every surface sees the room the way Blender's world lights it (a part's own env setting was the library studio's)
  scene.traverse(o => {
    // (2026-11-16) many copies of one thing are culled by where their first copy stands: never cull them
    if (o.isInstancedMesh) o.frustumCulled = false;
    if (!o.isMesh || o === __S.floor) return; for (const m of [].concat(o.material)) if (m && 'envMapIntensity' in m && !__B.seen.has(m)) { __B.seen.add(m); m.envMapIntensity = 1; }
  });
  // the haze far off from how far the camera stands from what it looks at; the focus on what it looks at (its orbit's
  // target, times TUNE.focusK), or, with no target, where the frame's lower third (TUNE.focusY) meets the paper; kept
  // on the camera, so Blender's record takes the same focus
  camera.getWorldDirection(__d);
  const dist = __d.y < -.05 ? (5 - camera.position.y) / __d.y : 1500, tg = camera.userData.target;
  let focus;
  if (tg) focus = Math.max(50, Math.hypot(tg[0] - camera.position.x, tg[1] - camera.position.y, tg[2] - camera.position.z) * TUNE.focusK);
  else { const ray = __v.set(0, TUNE.focusY, .5).unproject(camera).sub(camera.position).normalize(); const hit = ray.y < -.02 ? (5 - camera.position.y) / ray.y : dist; focus = Math.max(50, hit * ray.dot(__d)); }
  camera.userData.focus = focus;
  // (2026-11-16) the depth range from how far the camera stands: the whole table fits in a wide shot (the engine's far
  // plane is 6 m), and a close-up keeps its depth precision
  if (camera.isPerspectiveCamera) {
    const far = Math.max(6000, focus * 3.2), near = Math.max(1, Math.min(60, focus * .03));
    if (Math.abs(camera.far - far) > 1 || Math.abs(camera.near - near) > .1) { camera.far = far; camera.near = near; camera.updateProjectionMatrix(); }
  }
  scene.fog.near = Math.max(1500, dist * 3.2); scene.fog.far = Math.max(6000, dist * 9);
  const size = renderer.getSize(new THREE.Vector2());
  if (!__B.comp || __B.size[0] !== size.x || __B.size[1] !== size.y) {
    __B.comp?.dispose?.();
    const c = __B.comp = new ADD.EffectComposer(renderer); c.setPixelRatio(1); c.setSize(size.x, size.y);
    c.addPass(__B.rp = new ADD.RenderPass(scene, camera));
    c.addPass(__B.ao = new ADD.GTAOPass(scene, camera, size.x, size.y));
    c.addPass(__B.dof = new ADD.BokehPass(scene, camera, { focus: 700, aperture: TUNE.aperture, maxblur: TUNE.maxBlur }));
    c.addPass(__B.bloom = new ADD.UnrealBloomPass(new THREE.Vector2(size.x, size.y), TUNE.bloom, TUNE.bloomRadius, TUNE.bloomThreshold));
    c.addPass(__B.vig = new ADD.ShaderPass(__VIGNETTE));
    c.addPass(new ADD.OutputPass());
    __B.size = [size.x, size.y];
  }
  __B.rp.camera = camera; __B.ao.camera = camera; __B.dof.camera = camera;
  const r = Math.max(.4, Math.min(TUNE.aoRadius * 6, TUNE.aoRadius * half / 120));
  __B.ao.updateGtaoMaterial({ radius: r, distanceExponent: 1.4, thickness: r * 1.5, scale: 1.1, samples: 16 });
  __B.ao.blendIntensity = TUNE.ao; __B.ao.enabled = TUNE.ao > 0;
  // (2026-11-16) the blur as a camera's: shallow up close, almost none across the whole table
  const u = __B.dof.uniforms; u.focus.value = focus; u.aperture.value = TUNE.aperture * Math.min(1, Math.pow(650 / focus, 1.6)); u.maxblur.value = TUNE.maxBlur; __B.dof.enabled = TUNE.dof > 0;
  __B.bloom.strength = TUNE.bloom; __B.bloom.radius = TUNE.bloomRadius; __B.bloom.threshold = TUNE.bloomThreshold; __B.bloom.enabled = TUNE.bloom > 0;
  const vu = __B.vig.uniforms; vu.strength.value = TUNE.vignette; vu.tint.value.set(TUNE.vignetteColor); vu.center.value.set(TUNE.vignetteX, TUNE.vignetteY); vu.aspect.value = size.x / size.y;
  __B.comp.render();
}

// ── things several parts build (each made once and shared where it can be) ──
const RAM = {};
// A DDR5 stick lying flat, chips up (133 × 31 mm): a cobalt board, eight black memory chips with the power chip between
// them, gold contacts along its near edge (+z) with the key notch. Its underside rests on y = 0.
RAM.stick = (seed) => {
  const g = new THREE.Group(), W = 133.35, D = 31.25, T = 1.2;
  g.add(DS.named(DS.pcb(W, T, D, { role: 'boardMemory', r: 1.2, notches: [[-W * .028, 1, 1.1]] }), 'stick-board'));
  for (let i = 0; i < 8; i++) {
    const x = (i < 4 ? -60.5 + i * 13.2 : 21 + (i - 4) * 13.2) + 6;
    const c = DS.chip(10.4, 11.6, 1.0, { pins: 'none', label: 'D5', sub: '16Gb' }); c.position.set(x, T, -4.5); g.add(c);
  }
  const pw = DS.chip(6, 6, .9, { pins: 'none' }); pw.position.set(0, T, -6); g.add(pw);
  const parts = DS.named(DS.parts(120, 6, 1.4, seed || 5, (x) => Math.abs(x) > 5, 26), 'stick-parts'); parts.position.set(0, T, 6); g.add(parts);
  const f = DS.fingers(126, 82, 4.2, .08); f.position.set(0, T + .01, D / 2 - 2.6); g.add(f);
  const fb = DS.fingers(126, 82, 4.2, .08); fb.rotation.x = Math.PI; fb.position.set(0, -.01, D / 2 - 2.6); g.add(fb);
  g.userData.size = [W, D];
  return g;
};
// A wafer: a mirror-bright 300 mm silicon disc with its notch, printed (chips 0 → 1) with a grid of about a thousand dies.
RAM.waferTex = (chips) => DS.shared(`ramWaferTex${chips ? 1 : 0}`, () => {
  const N = 1024, cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d'), R = N / 2;
  const g = x.createRadialGradient(R * .8, R * .7, R * .1, R, R, R); g.addColorStop(0, '#f4f5f7'); g.addColorStop(.6, '#dfe2e7'); g.addColorStop(1, '#c6cbd3');
  x.fillStyle = g; x.beginPath(); x.arc(R, R, R, 0, 6.283); x.fill();
  if (chips) {
    const n = 36, s = (N - 40) / n, r = DS.rng(11);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const cx = 20 + (i + .5) * s, cy = 20 + (j + .5) * s; if (Math.hypot(cx - R, cy - R) > R - 26) continue;
      const v = r(); x.fillStyle = v > .5 ? '#c9ced8' : '#d5d9e1'; x.fillRect(20 + i * s + 1.5, 20 + j * s + 1.5, s - 3, s - 3);
      x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(20 + i * s + 3, 20 + j * s + 3, s * .45, s * .2);
      // the faint rainbow a patterned wafer throws back
      x.fillStyle = `hsla(${(i * 9 + j * 5) % 360}, 60%, 70%, .14)`; x.fillRect(20 + i * s + 1.5, 20 + j * s + 1.5, s - 3, s - 3);
    }
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
});
RAM.waferGeo = () => DS.shared('ramWaferGeo', () => {
  const s = new THREE.Shape(), R = 150, n = 96;
  for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + (i / n) * 6.283; const notch = Math.abs(((a + Math.PI / 2 + 3 * Math.PI) % 6.283) - Math.PI) < .02 ? 3 : 0; const r = R - notch; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  const g = new THREE.ExtrudeGeometry(s, { depth: 1.2, bevelEnabled: true, bevelThickness: .3, bevelSize: .4, bevelSegments: 2, curveSegments: 4 });
  g.rotateX(-Math.PI / 2);
  // the top face's uv across the whole disc
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + R) / (2 * R), (p.getZ(i) * -1 + R) / (2 * R));
  return g;
});
RAM.waferMat = (chips) => DS.shared(`ramWaferMat${chips ? 1 : 0}`, () => new THREE.MeshPhysicalMaterial({ map: RAM.waferTex(chips), color: '#ffffff', metalness: .5, roughness: .16, clearcoat: .8, clearcoatRoughness: .08, envMapIntensity: 1.25 }));
RAM.wafer = (chips) => { const m = new THREE.Mesh(RAM.waferGeo(), RAM.waferMat(chips)); m.castShadow = true; m.receiveShadow = true; return m; };
// A tray: a square cobalt plate (340 mm, 8 thick) with a round recess the wafer sits in (A3's trays, in cobalt).
RAM.trayGeo = () => DS.shared('ramTrayGeo', () => {
  const s = DS.rshape(340, 340, 22), h = new THREE.Path(); h.absarc(0, 0, 156, 0, Math.PI * 2, true); s.holes.push(h);
  const g = new THREE.ExtrudeGeometry(s, { depth: 6, bevelEnabled: true, bevelThickness: 1, bevelSize: 1, bevelSegments: 2, curveSegments: 32 });
  g.rotateX(-Math.PI / 2); g.translate(0, 1, 0); return g;
});
// A laptop at any size (its width w): a graphite base, the lid open at about 110°, a dark screen with a faint glow.
RAM.laptop = (w, o) => {
  const q = o || {}, g = new THREE.Group(), d = w * .68, t = w * .04;
  g.add(DS.named(DS.rbox(w, t, d, q.body ?? 'graphite.600', { r: w * .04 }), 'laptop-base'));
  const kb = DS.print(w * .86, d * .42, (c, cw, cd) => { c.fillStyle = 'rgba(15,16,18,.85)'; for (let i = 0; i < 14; i++) for (let j = 0; j < 5; j++) DS.rr(c, i * cw / 14 + .3, j * cd / 5 + .3, cw / 14 - .6, cd / 5 - .6, .4), c.fill(); }, { ppu: Math.max(1, 60 / w) * 4 });
  kb.position.set(0, t + .05, -d * .1); g.add(kb);
  const lid = DS.named(new THREE.Group(), 'laptop-lid'); lid.position.set(0, t, -d / 2); lid.rotation.x = -(q.open ?? 1.9) + Math.PI / 2; g.add(lid);
  const panel = DS.rbox(w, t * .7, d * .95, q.body ?? 'graphite.600', { r: w * .04 }); panel.rotation.x = Math.PI / 2; panel.position.set(0, d * .475, 0); lid.add(panel);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(w * .92, d * .86), DS.mat('#0d0f12', { material: 'glass', opacity: 1 })); scr.position.set(0, d * .475, t * .36); lid.add(scr);
  g.userData.lid = lid;
  return g;
};
// A phone (its height h, standing on its back): a graphite slab, rounded, its screen dark.
RAM.phone = (h, o) => {
  const q = o || {}, g = new THREE.Group(), w = h * .47, t = h * .055;
  g.add(DS.named(DS.rbox(w, t, h, q.body ?? 'graphite.700', { r: w * .16 }), 'phone-body'));
  const s = new THREE.Mesh(new THREE.PlaneGeometry(w * .9, h * .93), DS.mat('#0c0e11', { material: 'glass', opacity: 1 })); s.rotation.x = -Math.PI / 2; s.position.y = t + .05; g.add(s);
  return g;
};
