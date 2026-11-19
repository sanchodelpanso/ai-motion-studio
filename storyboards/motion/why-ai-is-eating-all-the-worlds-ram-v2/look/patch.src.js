// Why AI Is Eating All the World's RAM, v2: the board's turn of the cream-studio look. EDIT THIS FILE: look/patch.json is
// built from it by `node scripts/ram2-takes.mjs look` (its code is this file's text).
// (2026-11-17) The creator's three style frames (docs/ram-story-v2/style-*.png): a flat paper collage on cream graph
// paper seen from straight above, with one object in 3D at a time. The studio's soft key, PCF shadows, grade and grain
// are the first video's (its look/patch.src.js); the table, floor and wall are gone: the desk is one sheet of graph
// paper at y = 0, lit by daylight from the top left that falls off toward the bottom right, as in the frames.
// Things parts share: RAM (a stick, a wafer), VOX (a cut piece of paper, grain) and COL (the collage's drawing: chalk,
// marker, pencil, deckled edges, halftone, the luggage tag's outline).

// ── the palette and the studio's settings ──
// sampled from the style frames (2026-11-17): paper #faf5e3 lit at the top left to #d4bd95 at the bottom right, the
// board #404042, the trays' dusty cobalt ~#4a5a85 and coral ~#b5604c, the tag's copper eyelet #ba9777
Object.assign(P, {
  paper: '#efe3c8', paperFar: '#e3d3b2', card: '#f4ead6', cardSide: '#e4d8c0', tile: '#2f2d2b',
  ink: '#1c1815', coral: '#b5604c', coralHot: '#d98a74', gold: '#c9a25e', blue: '#4a5a85', char: '#3c3c3e',
});
DS.T.color.coral['500'] = DS.T.color.coral['600'];
// a black memory board for the kit (2026-11-17: two bare black sticks, their chips showing)
DS.T.role.boardBlack = { color: '#34363b', material: DS.T.role.boardMemory?.material };
Object.assign(TUNE, {
  exposure: 1.0, key: 3.0, keyColor: '#fffaf2',
  // the key from the frame's top left (the camera looks straight down, the frame's top is −z): its shadows fall toward
  // the bottom right, short and soft
  // (2026-11-19, the creator's sticks reference) lower and tighter: flat cards 1–3 mm off the paper throw a visible soft
  // shadow down-right; at pitch 52 with a 14 mm blur their shadows had blurred away
  keyYaw: -135, keyPitch: 40, shadowSoft: 9,
  penumbra: 3, penumbraK: .0015, shadowDark: 1, biasMm: .35,
  room: .62, roomColor: '#f6efe2', softKey: 1.0, softKeySize: 1.25, softTop: .55, softTopSize: 1.4,
  ao: 0, aoRadius: 5, bloom: .12, bloomRadius: .4, bloomThreshold: 1.4,
  vignette: .22, vignetteColor: '#9a7a52', vignetteX: .36, vignetteY: .64, dof: 0, aperture: .000012, maxBlur: .006, focusK: 1, focusY: 0,
  sat: .96, lift: .02, liftColor: '#6b5238', clarity: .35,
});
// (2026-11-19) the grade a take can turn: the grade part writes its channels here each frame
DS.grade = DS.grade || { past: 0, t: 0 };
// the desk: one sheet of graph paper (cells of 40 mm, as the frames show about forty across), larger than any frame
// (2026-11-17, measured) the shade a little greyer: at #d6c09a the paper's shaded third measured s .32 against the
// frame's .21
const DESK = { w: 5200, d: 3200, cell: 20, frame: [1600, 900], lit: '#fffcf6', shade: '#ece6dc',   // (2026-11-19) cells 20 mm (the creator: a denser grid); later the same day lighter and less yellow, so the cream tags (#f2e5c9) stand off it
  // (2026-11-19) the lamp: centre (u, v) and radii (ru, rv) in frame halves, full light inside `inner`, `edge` (a warm
  // brown, sampled from the reference's dark corners against its lit paper) past `outer`
  lamp: { u: -.05, v: -.2, ru: .8, rv: 1.42, inner: .42, outer: 1.85, edge: '#857664' } };   // a round pool, 640 mm radius

// ── the studio (the memory video's, as it stood on 2026-11-15) ──
const __B = { comp: null, size: [0, 0], seen: new WeakSet() };
// what the room is (Blender's world and softboxes): a warm shell, the key's softbox and one overhead, seen by every
// surface as its ambient light and what it reflects
function __warmRoom() {
  const room = new THREE.Scene(), R = 100;
  room.add(new THREE.Mesh(new THREE.BoxGeometry(R * 2, R * 2, R * 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(TUNE.roomColor).multiplyScalar(TUNE.room), side: THREE.BackSide })));
  const panel = (yaw, pitch, size, strength, tall) => {
    if (!(strength > 0)) return;
    const y = yaw * Math.PI / 180, p = pitch * Math.PI / 180, d = R * .8;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(size * d, (tall ?? size) * d), new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff4e6').multiplyScalar(strength), side: THREE.DoubleSide }));
    m.position.set(Math.sin(y) * Math.cos(p) * d, Math.sin(p) * d, Math.cos(y) * Math.cos(p) * d); m.lookAt(0, 0, 0); room.add(m);
  };
  panel(TUNE.keyYaw, TUNE.keyPitch + 10, TUNE.softKeySize, TUNE.softKey);
  panel(0, 84, TUNE.softTopSize, TUNE.softTop);
  // (2026-11-16) what makes metal read as metal in the sheets: a darker floor under the room and two bright strip
  // lights at the sides, so gold and alu show light and dark along their edges (paper, facing up, barely sees either)
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(R * 2, R * 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(TUNE.roomColor).multiplyScalar(TUNE.room * (TUNE.roomFloor ?? .3)), side: THREE.DoubleSide }));
  fl.rotation.x = -Math.PI / 2; fl.position.y = -R * .15; room.add(fl);
  panel(78, 18, .16, TUNE.strips ?? 2.2, .9); panel(-150, 24, .14, (TUNE.strips ?? 2.2) * .8, .8);
  return room;
}
const __VIGNETTE = {
  uniforms: { tDiffuse: { value: null }, strength: { value: .45 }, tint: { value: new THREE.Color() }, center: { value: new THREE.Vector2(.56, .42) }, aspect: { value: 16 / 9 },
    sat: { value: 1 }, lift: { value: 0 }, liftColor: { value: new THREE.Color() }, texel: { value: new THREE.Vector2(1 / 1920, 1 / 1080) }, clarity: { value: 0 }, past: { value: 0 }, seed: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float strength; uniform vec3 tint; uniform vec2 center; uniform float aspect; uniform float sat; uniform float lift; uniform vec3 liftColor; uniform vec2 texel; uniform float clarity; uniform float past; uniform float seed; varying vec2 vUv;
    void main() {
      vec4 c = texture2D(tDiffuse, vUv);
      // (2026-11-19) a touch of micro-contrast: the paper's fibre and the chalk lines a little crisper (unsharp, 2 px)
      vec3 bl = (texture2D(tDiffuse, vUv + vec2(texel.x * 2.0, 0.0)).rgb + texture2D(tDiffuse, vUv - vec2(texel.x * 2.0, 0.0)).rgb + texture2D(tDiffuse, vUv + vec2(0.0, texel.y * 2.0)).rgb + texture2D(tDiffuse, vUv - vec2(0.0, texel.y * 2.0)).rgb) * .25;
      c.rgb = max(vec3(0.0), c.rgb + (c.rgb - bl) * clarity);
      // the grade, in linear light before the tone mapping (OutputPass comes after)
      float l = dot(c.rgb, vec3(.2126, .7152, .0722));
      c.rgb = mix(vec3(l), c.rgb, sat);
      c.rgb = liftColor * lift + c.rgb * (1.0 - lift);
      // (2026-11-19) the 1968–1985 flashback (channel past of the grade part): amber-sepia midtones, lower contrast
      float lp = dot(c.rgb, vec3(.2126, .7152, .0722));
      vec3 sep = vec3(lp * 1.12 + .02, lp * .97 + .008, lp * .68);
      c.rgb = mix(c.rgb, mix(c.rgb, sep, .72) * .87 + vec3(.055, .036, .01), past);
      vec2 d = (vUv - center) * vec2(aspect / 1.78, 1.0) / vec2(.62, .56);
      float k = smoothstep(.35, 1.25, length(d)) * strength;
      // a photograph's grain, which also keeps the long soft gradients from banding into rings
      float n = fract(sin(dot(gl_FragCoord.xy + seed * past * vec2(17.0, 31.0), vec2(12.9898, 78.233))) * 43758.5453) - .5;
      gl_FragColor = vec4(c.rgb * mix(vec3(1.0), tint, k) * (1.0 + n * (.018 + past * .07)), c.a);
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
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = TUNE.exposure;
  const far = new THREE.Color(DESK.shade);
  scene.background = far; scene.fog = new THREE.Fog(far, 20000, 40000);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(__warmRoom(), .02).texture; scene.environmentIntensity = 1;
  const key = __S.key = new THREE.DirectionalLight(TUNE.keyColor, TUNE.key); key.castShadow = true;
  key.shadow.mapSize.set(4096, 4096); key.shadow.radius = TUNE.shadowSoft; key.shadow.blurSamples = 25; key.shadow.bias = -.0004; key.shadow.normalBias = .12;
  key.shadow.intensity = TUNE.shadowDark;
  scene.add(key, key.target);
  scene.add(__S.fill = new THREE.DirectionalLight('#ffffff', 0));
  scene.add(__S.hemi = new THREE.HemisphereLight('#ffffff', '#ffffff', 0));
  // the library look's fit moves a floor under the aim: there is none here, so it moves a stand-in
  __S.floor = { position: new THREE.Vector3(), material: { opacity: 1 } };
  // the desk: a grid tile repeated, the daylight's falloff in the vertex colours (lit top left → shaded bottom right
  // of the frame), the paper's fibre as a bump
  const g = new THREE.PlaneGeometry(DESK.w, DESK.d, 52, 32); g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position, col = new Float32Array(pos.count * 3), a = new THREE.Color(DESK.lit), b = new THREE.Color(DESK.shade), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i) / (DESK.frame[0] / 2), v = pos.getZ(i) / (DESK.frame[1] / 2);
    // distance from the light's corner of the frame (top left: u −1.2, v −1.3), eased: the frames' paper stays bright
    // over most of its area and darkens into the far corner
    const t = Math.min(1, Math.max(0, (Math.hypot((u + 1.25) / 2.6, (v + 1.35) / 2.4) - .28) / 1.05));
    c.copy(a).lerp(b, t * t * (3 - 2 * t)); col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const grid = __gridTex(), grain = __paperGrain();
  grid.repeat.set(DESK.w / 400, DESK.d / 400); grain.repeat.set(DESK.w / 400, DESK.d / 400);
  const dm = new THREE.MeshStandardMaterial({ map: grid, vertexColors: true, roughness: .95, metalness: 0, bumpMap: grain, bumpScale: .3, envMapIntensity: .9 });
  const desk = __S.desk = new THREE.Mesh(g, dm); desk.receiveShadow = true; desk.userData.flat = true; desk.name = 'desk'; desk.position.y = -.05;
  scene.add(desk);
}
// the grid tile: 400 mm square, DESK.cell cells (twenty since 2026-11-19), fine warm-grey lines with a little wobble in their ink
function __gridTex() {
  const N = 2048, k = N / 400, cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d'), r = rng(19);
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, N, N);
  for (let i = 0; i < 400 / DESK.cell; i++) {
    const p = i * DESK.cell * k;
    x.fillStyle = `rgba(132,118,98,${.26 + r() * .05})`; x.fillRect(p, 0, .5 * k, N); x.fillRect(0, p, N, .5 * k);
  }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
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
		#elif UNROLLED_LOOP_INDEX == 1 && NUM_DIR_LIGHT_SHADOWS > 1
		// (the wide map's own light is dark: its shadow is only read through light 0 above)
		#else
		${__CAS_LINE}
		#endif`) : null;
// ── the soft key (2026-11-16): the sheets' shadows are a big softbox's, soft and pale ──
// three's PCF reads 5 taps a texel or two apart. Here: TUNE-sized penumbra (radius in texels set per frame from mm), 16
// taps on a Vogel disk turned per pixel, and each tap compared at the receiver's own plane (its depth slope in the
// light's view from screen derivatives), so a wide filter never shadows a flat surface by its own tilt.
const __SOFT_PCF = `float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
		float shadow = 1.0;
		shadowCoord.xyz /= shadowCoord.w;
		shadowCoord.z += shadowBias;
		vec3 rdx = dFdx( shadowCoord.xyz ), rdy = dFdy( shadowCoord.xyz );
		float det = rdx.x * rdy.y - rdx.y * rdy.x;
		vec2 dz = abs( det ) > 1e-16 ? vec2( rdy.y * rdx.z - rdx.y * rdy.z, rdx.x * rdy.z - rdy.x * rdx.z ) / det : vec2( 0.0 );
		float g = length( dz ); if ( g > 2.5 ) { dz *= 2.5 / g; g = 2.5; }
		bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
		bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
		if ( frustumTest ) {
			float radius = shadowRadius / shadowMapSize.x;
			float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
			float s = 0.0;
			for ( int i = 0; i < 16; i ++ ) {
				vec2 o = vogelDiskSample( i, 16, phi ) * radius;
				s += texture( shadowMap, vec3( shadowCoord.xy + o, shadowCoord.z + dot( o, dz ) - .06 * g * length( o ) ) );
			}
			shadow = s / 16.0;
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	`;
const __SOFT_PARS = (() => {
  const src = THREE.ShaderChunk.shadowmap_pars_fragment, a = src.indexOf('float getShadow( sampler2DShadow shadowMap'), b = src.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )', a);
  return a > 0 && b > a ? src.slice(0, a) + __SOFT_PCF + src.slice(b) : null;
})();
// ── the lamp (2026-11-19, the creator's reference picture): a warm pool of light on the desk from a lamp above the
// frame's top, falling off into brown corners. In the world, not the frame: every lit surface (paper, cards, the
// sticks) takes its light, direct and ambient, times the pool at its own position, so a thing moved into the corner
// darkens with the paper under it. The pool is an ellipse round DESK.lamp (frame halves), its edge colour warm brown.
const __LAMP = { c: { value: new THREE.Vector2() }, r: { value: new THREE.Vector2(1, 1) }, edge: { value: new THREE.Vector3(1, 1, 1) }, inner: { value: .3 }, outer: { value: 1.4 } };
function __lampSet() {
  const L = DESK.lamp, hx = DESK.frame[0] / 2, hz = DESK.frame[1] / 2;
  __LAMP.c.value.set(L.u * hx, L.v * hz); __LAMP.r.value.set(L.ru * hx, L.rv * hz);
  const e = new THREE.Color(L.edge); __LAMP.edge.value.set(e.r, e.g, e.b); __LAMP.inner.value = L.inner; __LAMP.outer.value = L.outer;
}
function __lampShader(sh) {
  if (!DESK.lamp || !sh.vertexShader.includes('#include <project_vertex>') || !sh.fragmentShader.includes('#include <lights_fragment_end>')) return;
  sh.uniforms.lampC = __LAMP.c; sh.uniforms.lampR = __LAMP.r; sh.uniforms.lampEdge = __LAMP.edge; sh.uniforms.lampIn = __LAMP.inner; sh.uniforms.lampOut = __LAMP.outer;
  sh.vertexShader = 'varying vec3 vLampW;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
    { vec4 lw = vec4( transformed, 1.0 );
      #ifdef USE_INSTANCING
      lw = instanceMatrix * lw;
      #endif
      vLampW = ( modelMatrix * lw ).xyz; }`);
  sh.fragmentShader = 'varying vec3 vLampW; uniform vec2 lampC; uniform vec2 lampR; uniform vec3 lampEdge; uniform float lampIn; uniform float lampOut;\n' + sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
    { float ld = length( ( vLampW.xz - lampC ) / lampR );
      vec3 lk = mix( vec3( 1.0 ), lampEdge, smoothstep( lampIn, lampOut, ld ) );
      reflectedLight.directDiffuse *= lk; reflectedLight.directSpecular *= lk;
      reflectedLight.indirectDiffuse *= lk; reflectedLight.indirectSpecular *= mix( vec3( 1.0 ), lk, .7 ); }`);
}
function __casMaterials(scene) {
  __lampSet();
  if (!__CAS_CHUNK) return;
  scene.traverse(o => {
    if (!o.isMesh) return;
    for (const m of [].concat(o.material)) {
      if (!m || m.isShaderMaterial || __CAS.seen.has(m)) continue;
      __CAS.seen.add(m);
      const was = m.onBeforeCompile, key = m.customProgramCacheKey;
      m.onBeforeCompile = function (sh, r) {
        was?.call(this, sh, r);
        sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_begin>', __CAS_CHUNK);
        __lampShader(sh);
        if (__SOFT_PARS) sh.fragmentShader = sh.fragmentShader.replace('#include <shadowmap_pars_fragment>', __SOFT_PARS);
      };
      m.customProgramCacheKey = function () { return (key ? key.call(this) : '') + '|cas3|lamp'; };
      m.needsUpdate = true;
    }
  });
}
function __wideShadow(scene, camera, half, box) {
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
  // on a set: a square round what the camera looks at, wide enough for the floor in front and the wall behind
  let cy = 0; if (box) { cx = box[0]; cy = box[1]; cz = box[2]; x0 = y0 = -half * 2.4; x1 = y1 = half * 2.4; }
  const size = Math.max(x1 - x0, y1 - y0, 2 * half), R = size * 1.5 + 1500, s = w.shadow.camera;
  w.position.set(cx, cy, cz).addScaledVector(L, R); w.target.position.set(cx, cy, cz); w.target.updateMatrixWorld();
  s.left = x0; s.right = x1; s.top = y1; s.bottom = y0; s.near = Math.max(1, R - size - 1200); s.far = R + size; s.updateProjectionMatrix();
  // (2026-11-16) both maps blur by the same penumbra in mm (the soft key's), turned into each one's texels
  const pen = (TUNE.penumbra ?? 12) + (TUNE.penumbraK ?? 0) * half;
  __S.key.shadow.radius = Math.max(1.5, pen * __S.key.shadow.mapSize.x / (2 * half));
  w.shadow.radius = Math.max(1.5, pen * w.shadow.mapSize.x / Math.max(1, (x1 - x0 + y1 - y0) / 2));
  __S.key.shadow.intensity = w.shadow.intensity = TUNE.shadowDark ?? 1;
  w.shadow.normalBias = (TUNE.normalBias ?? .03) * Math.max(1, size / (2 * half));
  // PCF lets light through under a step where the receiver's lookup is pushed far along its normal: the sharp map
  // keeps a small push too
  __S.key.shadow.normalBias = TUNE.normalBias ?? .03;
  // and a depth bias of a few units at most, whatever the box's depth (2026-11-19: 1.2 mm let nothing closer than that
  // to the paper shade it, the sticks' and the motherboard's boards among them; now TUNE.biasMm)
  __S.key.shadow.bias = -(TUNE.biasMm ?? 1.2) / Math.max(1, __S.key.shadow.camera.far - __S.key.shadow.camera.near);
  w.shadow.bias = -(TUNE.biasMm ?? 1.2) / Math.max(1, s.far - s.near);
  w.intensity = 0;
  __casMaterials(scene);
}
function render(renderer, scene, camera) { __render(renderer, scene, camera); }
// the key fitted round the middle of the desk, not round where the camera looks: the camera only drifts, and a key
// that followed it would move every shadow's texels (the first video's blinking shadows)
function __deskFit() {
  const half = 1300, tg = [0, 0, 0];
  const y = TUNE.keyYaw * Math.PI / 180, p = TUNE.keyPitch * Math.PI / 180, R = half * 4, k = __S.key, s = k.shadow.camera;
  k.position.set(tg[0] + Math.sin(y) * Math.cos(p) * R, tg[1] + Math.sin(p) * R, tg[2] + Math.cos(y) * Math.cos(p) * R); k.target.position.set(tg[0], tg[1], tg[2]); k.target.updateMatrixWorld();
  s.left = -half; s.right = half; s.top = half; s.bottom = -half; s.near = R * .2; s.far = R * 2; s.updateProjectionMatrix();
  return { half, tg };
}
// ── drop shadows for flat pieces (2026-11-19, the creator's sticks reference) ──
// A card, tag, the black board, a stick, the motherboard or the wafer lies 1–3 mm off the paper: even with a tight key
// its shadow showed 2–4 px, where the reference's things throw a clear soft one down-right. Every thin slab that casts
// (a mesh whose geometry is under DROP.thin mm one way and over DROP.wide mm the other two: boards, sticks, discs,
// cards, tags, die-cut photos) gets an unseen twin (no colour, no depth: only the shadow maps draw it, with the slab's
// own cut-out), DROP.sink mm below it so it never shades its own face, set DROP.off mm toward where the shadows fall.
// Its shadow is a real one: soft, under the lamp, on whatever lies beneath. It follows the slab's fade (render3d turns
// castShadow off under a third) and its turns; a slab tilted past ~20° (a tag flipping, a stick in flight) drops it.
const __DROP = { off: 8, sink: .6, thin: 4.5, wide: 18, b: new THREE.Vector3(), n: new THREE.Vector3(), q: new THREE.Quaternion(), size: new THREE.Vector3() };
function __isSlab(m) {
  if (!m.isMesh || m.isInstancedMesh || m === __S.desk || m.name === 'drop-proxy' || m.userData.flat || !m.castShadow || !m.geometry) return null;
  const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox();
  const d = g.boundingBox.getSize(__DROP.size).multiply(new THREE.Vector3(Math.abs(m.scale.x), Math.abs(m.scale.y), Math.abs(m.scale.z)));
  const v = [d.x, d.y, d.z], k = v.indexOf(Math.min(...v)), o = v.filter((_, i) => i !== k);
  return v[k] <= __DROP.thin && o[0] >= __DROP.wide && o[1] >= __DROP.wide ? k : null;
}
function __dropShadows(scene) {
  const add = [];
  scene.traverse(o => { if (o.userData.drop === undefined && o.isMesh && o.parent) { const k = __isSlab(o); if (k !== null) add.push([o, k]); else if (o.castShadow && !o.userData.flat) o.userData.drop = null; } });
  for (const [src, k] of add) {
    const sm = [].concat(src.material)[0] || {};
    const p = new THREE.Mesh(src.geometry, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, map: sm.map ?? null, alphaMap: sm.alphaMap ?? null, alphaTest: sm.alphaTest || 0, side: sm.side ?? THREE.FrontSide }));
    // the shadow pass draws a front-sided mesh's back faces: a board lying on the paper has its underside at the paper,
    // and cast nothing; the twin's top face is its shadow instead (DROP.sink below the slab's own top, above the paper's
    // bias)
    p.material.shadowSide = THREE.FrontSide;
    p.name = 'drop-proxy'; p.receiveShadow = false; p.frustumCulled = false; p.userData.src = src; p.userData.axis = k; p.userData.flat = true;
    src.userData.drop = p; src.parent.add(p);
  }
  const y = TUNE.keyYaw * Math.PI / 180, dx = -Math.sin(y) * __DROP.off, dz = -Math.cos(y) * __DROP.off;
  scene.traverse(o => {
    if (o.name !== 'drop-proxy') return;
    const src = o.userData.src;
    if (!src || src.parent !== o.parent) { o.visible = false; o.castShadow = false; return; }
    src.updateWorldMatrix(true, false);
    // the slab's thin axis in the world: lying flat it points up or down
    const n = __DROP.n.set(0, 0, 0).setComponent(o.userData.axis, 1).applyQuaternion(src.getWorldQuaternion(__DROP.q));
    o.visible = src.visible; o.castShadow = src.castShadow && Math.abs(n.y) > .94;
    o.quaternion.copy(src.quaternion); o.scale.copy(src.scale);
    const b = src.parent.localToWorld(__DROP.b.copy(src.position)); b.x += dx; b.y -= __DROP.sink; b.z += dz; src.parent.worldToLocal(b); o.position.copy(b);
  });
}
function __render(renderer, scene, camera) {
  TUNE.fill = 0; TUNE.shadow = 1;
  __fit(camera); const fit = __deskFit(); let half = fit.half, box = fit.tg;
  __wideShadow(scene, camera, half, box);
  __dropShadows(scene);
  __S.hemi.intensity = 0; __S.fill.intensity = 0;
  renderer.toneMappingExposure = TUNE.exposure;
  // every surface sees the room the way Blender's world lights it (a part's own env setting was the library studio's)
  scene.traverse(o => {
    // (2026-11-16) many copies of one thing are culled by where their first copy stands: never cull them
    if (o.isInstancedMesh) o.frustumCulled = false;
    // (2026-11-16) metals see more of it (gold reads as gold only by what it reflects: the sheets' coins and contacts)
    if (!o.isMesh || o === __S.desk) return; for (const m of [].concat(o.material)) if (m && 'envMapIntensity' in m && !__B.seen.has(m)) { __B.seen.add(m); m.envMapIntensity = m.userData.env ?? (m.metalness > .6 ? 1.7 : 1); }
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
  vu.texel.value.set(1 / size.x, 1 / size.y); vu.clarity.value = TUNE.clarity ?? 0; vu.past.value = DS.grade?.past ?? 0; vu.seed.value = ((DS.grade?.t ?? 0) * 24) % 97; if (DS.grade) DS.grade.past = 0;   // the grade part sets it again before the next frame; a take without one stays in the present
  vu.sat.value = TUNE.sat ?? 1; vu.lift.value = TUNE.lift ?? 0; vu.liftColor.value.set(TUNE.liftColor ?? '#000000');
  __B.comp.render();
}

// ── a sheet of paper on the table (the system's DS.sheet, owned here 2026-11-16, review) ──
// Its gentle wave ran ± around its height, and where it dipped below the table's top the table showed through the
// sheet as a tan blob (the "stains" on the charts). Here the wave only lifts: the sheet never goes under the paper.
DS.sheet = (w, d, draw, o) => {
  const q = o || {}, k = Math.min(q.ppu ?? 6, 4096 / Math.max(w, d)), cv = document.createElement('canvas');
  cv.width = Math.max(2, Math.round(w * k)); cv.height = Math.max(2, Math.round(d * k));
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const sx = Math.max(2, Math.round(w / 40)), sz = Math.max(2, Math.round(d / 40)), g = new THREE.PlaneGeometry(w, d, sx, sz);
  g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position, curl = q.curl ?? Math.min(w, d) * .012, seed = DS.rng(q.seed ?? 3), wob = [seed(), seed(), seed(), seed()];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) / (w / 2), z = pos.getZ(i) / (d / 2), e = Math.max(Math.abs(x), Math.abs(z));
    const corner = Math.pow(Math.max(0, e - .55) / .45, 2.2) * (x > 0 ? (z > 0 ? wob[0] : wob[1]) : (z > 0 ? wob[2] : wob[3]));
    const wave = .5 + .5 * Math.sin(x * 2.1 + wob[0] * 6) * Math.sin(z * 1.7 + wob[1] * 6);
    pos.setY(i, .6 + curl * corner + curl * .12 * wave);
  }
  g.computeVertexNormals();
  const paper = new THREE.Mesh(g, DS.mat(q.color ?? 'card', { material: 'ceramic' }));
  paper.receiveShadow = true; paper.castShadow = false;
  const print = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: .8, metalness: 0, envMapIntensity: .4, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, depthWrite: false }));
  print.material.userData.owner = print.uuid; print.receiveShadow = true; print.userData.flat = true;
  print.userData.ds = { cv, k, w, d, draw, want: null };
  DS.reprint(print, q.state ?? null);
  const grp = new THREE.Group(); grp.add(DS.named(paper, 'sheet'), DS.named(print, 'sheet-print'));
  grp.userData.print = print;
  return grp;
};

// ── things several parts build (each made once and shared where it can be) ──
const RAM = {};
// A DDR5 stick lying flat, chips up (133 × 31 mm): a cobalt board, eight black memory chips with the power chip between
// them, gold contacts along its near edge (+z) with the key notch. Its underside rests on y = 0.
RAM.stick = (seed, role) => {
  const g = new THREE.Group(), W = 133.35, D = 31.25, T = 1.2;
  g.add(DS.named(DS.pcb(W, T, D, { role: role ?? 'boardMemory', r: 1.2, notches: [[-W * .028, 1, 1.1]] }), 'stick-board'));
  // (2026-11-16, sheet B3's sticks) bigger chips, four each side of the key notch
  for (let i = 0; i < 8; i++) {
    const x = i < 4 ? -55.8 + i * 14.4 : 10.2 + (i - 4) * 14.4;
    const c = DS.chip(12.4, 14, 1.1, { pins: 'none' }); c.position.set(x, T, -3.8); g.add(c); (g.userData.chips ??= []).push(c);
  }
  const pw = DS.chip(6, 6, .9, { pins: 'none' }); pw.position.set(0, T, -6); g.add(pw);
  const parts = DS.named(DS.parts(120, 6, 1.4, seed || 5, (x) => Math.abs(x) > 5, 26), 'stick-parts'); parts.position.set(0, T, 6); g.add(parts);
  const f = DS.fingers(126, 82, 4.2, .08); f.position.set(0, T + .01, D / 2 - 2.6); g.add(f);
  const fb = DS.fingers(126, 82, 4.2, .08); fb.rotation.x = Math.PI; fb.position.set(0, -.01, D / 2 - 2.6); g.add(fb);
  g.userData.size = [W, D];
  return g;
};
// A wafer: a 300 mm silicon disc with its notch, printed (chips 0 → 1) with a grid of about a thousand dies.
// (2026-11-16, sheets B1/B2 "as close to image as possible") a patterned wafer reads as the sheets' do from any
// distance: a dark warm-grey disc, speckled, because each die differs a little in tone and carries a few bright
// marks; fine light scribe lines between the dies, a pale plain ring at the rim, a faint thin-film rainbow. A blank one
// is satin white, as the sheet's standing wafers.
RAM.waferTex = (chips) => DS.shared(`ramWaferTex${chips ? 'hd' : 0}`, () => {
  // (2026-11-17, review 1: "make it larger on screen with more details on cells") 2048 px, about a thousand dies (36
  // across), each drawn as a memory die is: four banks of cell arrays (fine rows), a lighter spine between them, a row
  // of bright pads, its own tone; fine scribe lines between dies, a pale rim, the notch, a faint thin-film rainbow
  const N = chips ? 2048 : 1024, cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d'), R = N / 2;
  const g = x.createRadialGradient(R * .72, R * .62, R * .05, R, R, R);
  if (chips) { g.addColorStop(0, '#9a948b'); g.addColorStop(1, '#827c74'); } else { g.addColorStop(0, '#fbfbfa'); g.addColorStop(.55, '#ecedee'); g.addColorStop(1, '#d6d8dc'); }
  x.fillStyle = g; x.beginPath(); x.arc(R, R, R, 0, 6.283); x.fill();
  if (chips) {
    const n = 36, m = 44, s = (N - 2 * m) / n, r = DS.rng(11);
    x.save(); x.beginPath(); x.arc(R, R, R - 30, 0, 6.283); x.clip();
    x.fillStyle = '#b9b3a8'; x.fillRect(0, 0, N, N);
    const tones = ['#2f2b27', '#36312c', '#3c3630', '#2a2622', '#433c35', '#332e29', '#3f3833'];
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const X = m + i * s, Y = m + j * s;
      if ([[0, 0], [1, 0], [0, 1], [1, 1]].some(([a, b]) => Math.hypot(X + a * s - R, Y + b * s - R) > R - 34)) continue;
      const d = s - 3.2, x0 = X + 1.6, y0 = Y + 1.6;
      x.fillStyle = tones[Math.floor(r() * tones.length)]; x.fillRect(x0, y0, d, d);
      // the four banks: dark arrays with fine rows of cells
      const bw = d * .4, bh = d * .33;
      for (const [bx, by] of [[.06, .07], [.54, .07], [.06, .5], [.54, .5]]) {
        const ax = x0 + d * bx, ay = y0 + d * by;
        x.fillStyle = 'rgba(14,13,12,.62)'; x.fillRect(ax, ay, bw, bh);
        x.fillStyle = 'rgba(150,160,190,.16)';
        for (let k = 1; k < 7; k++) x.fillRect(ax + 1, ay + k * bh / 7, bw - 2, .9);
        x.fillStyle = 'rgba(200,190,170,.12)'; x.fillRect(ax + bw * .48, ay + 1, .9, bh - 2);
      }
      // the spine between the banks, and the pads along its middle
      x.fillStyle = 'rgba(205,196,178,.22)'; x.fillRect(x0 + d * .06, y0 + d * .42, d * .88, d * .06);
      x.fillStyle = 'rgba(232,222,200,.85)';
      for (let k = 0; k < 7; k++) if (r() > .12) x.fillRect(x0 + d * (.1 + k * .12), y0 + d * .865, d * .055, d * .06);
      // a die now and then a little lighter or with a bright test mark (the speckle a real wafer shows)
      if (r() > .9) { x.fillStyle = 'rgba(255,248,230,.10)'; x.fillRect(x0, y0, d, d); }
    }
    // the rainbow: a faint sweep of hues
    x.globalCompositeOperation = 'soft-light';
    const rb = x.createLinearGradient(0, 0, N, N);
    ['#ff7a7a', '#ffd36b', '#7dffb0', '#6fd2ff', '#ff9ad1'].forEach((c, i, a) => rb.addColorStop(i / (a.length - 1), c));
    x.globalAlpha = .16; x.fillStyle = rb; x.fillRect(0, 0, N, N); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
    x.restore();
    // the bare rim ring
    x.strokeStyle = 'rgba(255,255,255,.18)'; x.lineWidth = 3; x.beginPath(); x.arc(R, R, R - 31, 0, 6.283); x.stroke();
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
// a patterned wafer: satin silicon with a faint thin-film rainbow (three's iridescence); a blank one polished silver-white
RAM.waferMat = (chips) => DS.shared(`ramWaferMat${chips ? 'hd' : 3}`, () => {
  const m = new THREE.MeshPhysicalMaterial(chips
    ? { map: RAM.waferTex(true), color: '#ffffff', metalness: .2, roughness: .42, clearcoat: .35, clearcoatRoughness: .18, iridescence: .35, iridescenceIOR: 1.6, iridescenceThicknessRange: [200, 480] }
    : { map: RAM.waferTex(false), color: '#ffffff', metalness: .05, roughness: .42, clearcoat: .7, clearcoatRoughness: .12 });
  m.userData.env = chips ? 1.2 : 1.6; return m;
});
RAM.wafer = (chips) => { const m = new THREE.Mesh(RAM.waferGeo(), RAM.waferMat(chips)); m.castShadow = true; m.receiveShadow = true; return m; };
// A tray (sheets B1/B2, 2026-11-16): a cobalt pan 340 mm square, a flat floor the wafer lies on and a low rounded rim
// round all four sides; its underside on y = 0.
RAM.trayGeo = () => DS.shared('ramTrayGeo2', () => {
  const S = 340, rim = 7, rH = 11, fl = 3, r = 18, parts = [];
  const floor = new THREE.ExtrudeGeometry(DS.rshape(S, S, r), { depth: fl - 1, bevelEnabled: true, bevelThickness: .5, bevelSize: .8, bevelSegments: 2, curveSegments: 10 });
  floor.rotateX(-Math.PI / 2); floor.translate(0, .5, 0); parts.push(floor);
  const ring = DS.rshape(S, S, r); ring.holes.push(new THREE.Path(DS.rshape(S - 2 * rim, S - 2 * rim, r - rim).getPoints(10)));
  const wall = new THREE.ExtrudeGeometry(ring, { depth: rH - 2, bevelEnabled: true, bevelThickness: 1.6, bevelSize: 1.2, bevelSegments: 3, curveSegments: 10 });
  wall.rotateX(-Math.PI / 2); wall.translate(0, 1.6, 0); parts.push(wall);
  const g = ADD.mergeGeometries ? ADD.mergeGeometries(parts) : __mergeTray(parts);
  g.userData.floorTop = fl; return g;
});
// (three's BufferGeometryUtils is not among the add-ons) two non-indexed copies laid end to end
function __mergeTray(parts) {
  const ps = parts.map(p => p.index ? p.toNonIndexed() : p), g = new THREE.BufferGeometry();
  for (const k of ['position', 'normal', 'uv']) {
    const n = ps.reduce((a, p) => a + p.attributes[k].array.length, 0), arr = new Float32Array(n); let o = 0;
    for (const p of ps) { arr.set(p.attributes[k].array, o); o += p.attributes[k].array.length; }
    g.setAttribute(k, new THREE.BufferAttribute(arr, k === 'uv' ? 2 : 3));
  }
  g.computeBoundingSphere(); return g;
}
// A laptop at any size (its width w): a graphite base, the lid open at about 110°, a dark screen with a faint glow.
RAM.laptop = (w, o) => {
  const q = o || {}, g = new THREE.Group(), d = w * .68, t = w * .04;
  // (2026-11-16) aluminium, as sheet B2's laptop
  g.add(DS.named(DS.rbox(w, t, d, q.body ?? 'alu', { r: w * .04 }), 'laptop-base'));
  const kb = DS.print(w * .86, d * .42, (c, cw, cd) => { c.fillStyle = 'rgba(15,16,18,.85)'; for (let i = 0; i < 14; i++) for (let j = 0; j < 5; j++) DS.rr(c, i * cw / 14 + .3, j * cd / 5 + .3, cw / 14 - .6, cd / 5 - .6, .4), c.fill(); }, { ppu: Math.max(1, 60 / w) * 4 });
  kb.position.set(0, t + .05, -d * .1); g.add(kb);
  const lid = DS.named(new THREE.Group(), 'laptop-lid'); lid.position.set(0, t, -d / 2); lid.rotation.x = -(q.open ?? 1.9) + Math.PI / 2; g.add(lid);
  const panel = DS.rbox(w, t * .7, d * .95, q.body ?? 'alu', { r: w * .04 }); panel.rotation.x = Math.PI / 2; panel.position.set(0, d * .475, 0); lid.add(panel);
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

// ── the collage layer (2026-11-16, the creator's Vox references: "closer to 2D 3D hybrid style of Vox") ──
// Flat paper pieces that lie on a set's floor or hang on its wall (a node's at.rx = π/2 stands a lying piece up,
// facing the camera): type strips, clippings, discs, ink arrows. Every one is cut paper: a thin body that casts a
// soft shadow, a little grain, never a clean vector. Parts: set, strip, clip, ink, disc.
// (2026-11-16, the creator: "colors are extremely saturated") measured against the references (scratchpad palette.py):
// Vox's frames are near greyscale (mean saturation .04–.14) with one muted accent, the RAM sheets .19–.27 with strong
// colour on 1–8% of the frame; orange only as a light salmon line (#e4846c rendered) and the one loss slab. So: neutral
// grounds, colour only where it means something, coral as a salmon marker, never a fill.
const VOX = {
  white: '#f5f2ea', scan: '#efeeea', hi: '#ecd65a', salmon: '#ea8a70',
  // a set's light and grade: the key lower and more from the front (the wall as bright as the floor), a tight
  // penumbra (paper lifted a few mm throws a drop shadow), little vignette, no warm wash
  // (2026-11-16, the creator's chapter 1 sheet) the key higher and softer, the shadows paler: an oven's shadow never
  // swallows what stands behind it
  // a set's grounds: base colour, grid line, heavier line every `major` cells
  ground: {
    cream: { base: '#ddcdb8', dot: 'rgba(110,92,72,.4)' },
    dark: { base: '#2a2a2a', line: 'rgba(200,200,196,.13)', strong: 'rgba(200,200,196,.24)' },
    mat: { base: '#5a8270', line: 'rgba(255,255,255,.5)', strong: 'rgba(255,255,255,.85)', dotted: 1 },
    grey: { base: '#e3e1da', line: 'rgba(60,56,50,.07)' },
  },
};
// paper grain over an area (mm): dark and light specks, a few fibres
VOX.grain = (c, w, h, seed, amt) => {
  const r = DS.rng(seed ?? 5), n = Math.min(14000, Math.round(w * h * (amt ?? .06)));
  for (let i = 0; i < n; i++) { const s = .2 + r() * .6; c.fillStyle = r() > .45 ? `rgba(24,18,12,${.03 + r() * .07})` : `rgba(255,255,255,${.06 + r() * .12})`; c.fillRect(r() * w, r() * h, s, s); }
  c.strokeStyle = 'rgba(40,30,20,.05)'; c.lineWidth = .12;
  for (let i = 0; i < n / 260; i++) { const x = r() * w, y = r() * h, a = r() * 6.283, l = 1 + r() * 3; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
};
// a cut piece of paper lying on y = 0, centred: a body t thick (it casts the shadow), its top printed by draw(c, w, d, state);
// o.lift mm above the ground (a paper that doesn't lie quite flat throws a wider shadow), o.color, o.ppu, o.state
VOX.piece = (w, d, draw, o) => {
  const q = o || {}, t = q.t ?? .9, g = new THREE.Group(), body = DS.box(w, t, d, q.color ?? VOX.white, { bevel: 0 });
  body.position.y = q.lift ?? 0; g.add(DS.named(body, 'paper'));
  const print = DS.print(w, d, draw, { ppu: q.ppu ?? 8, y: (q.lift ?? 0) + t, rough: .9, state: q.state ?? null, depthWrite: true });
  print.renderOrder = 1; g.add(DS.named(print, 'paper-print')); g.userData.print = print;
  return g;
};
// ── the collage's drawing (2026-11-17, the three style frames): shared by the paper parts ──
// Paths are lists of points [[x, y], …] in a print's mm (DS.print: (0, 0) its far-left corner, which is the frame's
// top left from straight above). A drawing is revealed by `frac` of its whole length, so chalk and ink draw on.
const COL = {
  chalk: '#f1ece2', ink: '#1c1815', pencil: 'rgba(78,72,66,.78)', red: '#c7432e', hi: 'rgba(240,214,92,.55)',
  cobalt: '#4a5a85', coral: '#b5604c', clip: '#f1ece1', tag: '#f2e5c9', card: '#f5ecda', copper: '#b98d68',
};
// a polyline's points along a rounded rectangle, a circle or an arc
COL.rrect = (x, y, w, h, r, n = 5) => {
  const k = Math.min(r, w / 2, h / 2), p = [], arc = (cx, cy, a0) => { for (let i = 0; i <= n; i++) { const a = a0 + i / n * Math.PI / 2; p.push([cx + Math.cos(a) * k, cy + Math.sin(a) * k]); } };
  arc(x + w - k, y + k, -Math.PI / 2); arc(x + w - k, y + h - k, 0); arc(x + k, y + h - k, Math.PI / 2); arc(x + k, y + k, Math.PI); p.push(p[0].slice());
  return p;
};
COL.circle = (cx, cy, r, n = 28, a0 = -Math.PI / 2, sweep = Math.PI * 2) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + i / n * sweep; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
COL.resample = (pts, step) => {
  const out = [pts[0]]; let carry = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]); let t = step - carry;
    while (t <= d) { out.push([a[0] + (b[0] - a[0]) * t / d, a[1] + (b[1] - a[1]) * t / d]); t += step; }
    carry = d - (t - step);
  }
  return out;
};
COL.len = (pts) => { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return L; };
// the first `len` mm of a polyline
COL.cut = (pts, len) => {
  const out = [pts[0]]; let left = len;
  for (let i = 1; i < pts.length && left > 0; i++) {
    const a = pts[i - 1], b = pts[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (d <= left) { out.push(b); left -= d; } else { const f = left / d; out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); left = 0; }
  }
  return out;
};
// strokes [[pts], …] revealed together by frac of their summed length, each drawn by stroke(c, pts)
COL.reveal = (c, strokes, frac, stroke) => {
  const total = strokes.reduce((a, s) => a + COL.len(s), 0); let left = Math.max(0, Math.min(1, frac)) * total;
  for (const s of strokes) { if (left <= 0) break; const L = COL.len(s); stroke(c, L <= left ? s : COL.cut(s, left)); left -= L; }
};
COL.path = (c, pts) => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); };
// chalk: a soft core, a second pass a hair off, then grain knocked out of it (the board's dust shows through)
COL.chalkStroke = (c, pts, o) => {
  const q = o || {}, w = q.w ?? 2.2, col = q.col ?? COL.chalk, r = DS.rng(q.seed ?? 7);
  if (pts.length < 2) return;
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; if (q.dash) c.setLineDash(q.dash);
  c.strokeStyle = col; c.globalAlpha = (q.alpha ?? 1) * .85; c.lineWidth = w; COL.path(c, pts); c.stroke();
  c.globalAlpha = (q.alpha ?? 1) * .35; c.lineWidth = w * .55; c.translate(w * .18, -w * .12); COL.path(c, pts); c.stroke();
  c.restore();
  // grain: little bites out of the line, at points spaced evenly along it
  c.save(); c.globalCompositeOperation = 'destination-out';
  const res = COL.resample(pts, Math.max(.6, w * .4)), n = Math.min(5000, Math.round(res.length * 2.2));
  for (let i = 0; i < n; i++) {
    const [x, y] = res[Math.floor(r() * res.length)], s = w * (.12 + r() * .3);
    c.fillStyle = `rgba(0,0,0,${.25 + r() * .55})`; c.fillRect(x + (r() - .5) * w * 1.1, y + (r() - .5) * w * 1.1, s, s);
  }
  c.restore();
};
// a chalk drawing: strokes revealed by frac, rubbed out by erase (0 → 1: fainter, with a smudge left behind)
COL.chalkDraw = (c, strokes, frac, o) => {
  const q = o || {}, er = Math.max(0, Math.min(1, q.erase ?? 0));
  if (er < 1) COL.reveal(c, strokes, frac, (cc, pts) => COL.chalkStroke(cc, pts, { ...q, alpha: (q.alpha ?? 1) * (1 - er * .94) }));
  if (er > 0 && q.box) COL.smudge(c, q.box, er, q.seed, q.smudge);
};
COL.smudge = (c, [x, y, w, h], k, seed, q2) => {
  const r = DS.rng(seed ?? 3); c.save();
  for (let i = 0; i < 7; i++) {
    const cx = x + w * (.2 + r() * .6), cy = y + h * (.2 + r() * .6), rx = w * (.25 + r() * .3), ry = h * (.12 + r() * .2);
    const g = c.createRadialGradient(cx, cy, 0, cx, cy, Math.max(rx, ry));
    g.addColorStop(0, `rgba(235,230,220,${(q2 ?? .07) * Math.min(1, k * 1.6)})`); g.addColorStop(1, 'rgba(235,230,220,0)');
    c.fillStyle = g; c.beginPath(); c.ellipse(cx, cy, rx, ry, r() * 3, 0, 6.283); c.fill();
  }
  c.restore();
};
// ink (marker or pen): one clean stroke, a touch of grain at its edges
COL.inkStroke = (c, pts, o) => {
  const q = o || {}; if (pts.length < 2) return;
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = q.col ?? COL.ink; c.lineWidth = q.w ?? 1.6; c.globalAlpha = q.alpha ?? 1;
  if (q.dash) c.setLineDash(q.dash); COL.path(c, pts); c.stroke(); c.restore();
};
// an arrowhead at a path's end, opened by k (0 → 1)
COL.head = (c, pts, size, o) => {
  if (pts.length < 2) return; const q = o || {}, b = pts[pts.length - 1];
  let a = pts[pts.length - 2]; for (let i = pts.length - 2; i >= 0 && Math.hypot(b[0] - pts[i][0], b[1] - pts[i][1]) < size * .8; i--) a = pts[i];
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]), s = size * (q.k ?? 1);
  COL.inkStroke(c, [[b[0] - Math.cos(ang - .5) * s, b[1] - Math.sin(ang - .5) * s], b, [b[0] - Math.cos(ang + .5) * s, b[1] - Math.sin(ang + .5) * s]], q);
};
// a smooth curve through points (Catmull-Rom), as a polyline
COL.curve = (pts, n = 10) => {
  if (pts.length < 3) return pts; const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let j = 0; j < n; j++) { const t = j / n, t2 = t * t, t3 = t2 * t; out.push([0, 1].map(k => .5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3))); }
  }
  out.push(pts[pts.length - 1]); return out;
};
// handwriting (the frames' notes: thin felt-tip capitals): Caveat, revealed left to right line by line by frac
COL.hand = (c, lines, x, y, px, frac, o) => {
  const q = o || {}, gap = px * (q.lead ?? 1.35), ws = lines.map(l => DS.textWidth(l, px, { font: 'hand', face: 'strong' })), total = ws.reduce((a, b) => a + b, 0);
  let left = Math.max(0, Math.min(1, frac)) * total;
  lines.forEach((l, i) => {
    if (left <= 0) return; const w = ws[i], show = Math.min(w, left), done = left >= w; left -= w;
    const x0 = q.align === 'center' ? x - w / 2 : q.align === 'right' ? x - w : x;
    // (review 3) the measured width runs short of Caveat's last glyph: the reveal's edge runs past it (w + .8 px), and a
    // finished line is drawn whole, unclipped
    c.save(); if (!done) { c.beginPath(); c.rect(x0 - px, y + i * gap - px * 1.3, px + show * (1 + px * .8 / Math.max(1, w)), px * 2.2); c.clip(); }
    DS.text(c, l, x0, y + i * gap, px, { font: 'hand', face: 'strong', col: q.col ?? COL.ink }); c.restore();
  });
  return { w: Math.max(...ws), h: gap * (lines.length - 1) + px };
};
// a deckled edge (the board's photo-print border): a rectangle whose sides wander a little
COL.deckle = (c, x, y, w, h, amp, seed) => {
  const r = DS.rng(seed ?? 9), step = 3.5, p = [];
  const side = (ax, ay, bx, by) => { const L = Math.hypot(bx - ax, by - ay), n = Math.max(2, Math.round(L / step)), nx = -(by - ay) / L, ny = (bx - ax) / L;
    for (let i = 0; i < n; i++) { const t = i / n, j = (r() - .5) * amp + (r() < .08 ? -amp * .8 : 0); p.push([ax + (bx - ax) * t + nx * j, ay + (by - ay) * t + ny * j]); } };
  side(x, y, x + w, y); side(x + w, y, x + w, y + h); side(x + w, y + h, x, y + h); side(x, y + h, x, y);
  COL.path(c, p); c.closePath();
};
// halftone dots over an area (the board's print texture), light dots on dark or dark on light
COL.halftone = (c, x, y, w, h, step, col, k) => {
  c.save(); c.fillStyle = col;
  for (let j = 0; j * step < h; j++) for (let i = 0; i * step < w; i++) {
    const cx = x + i * step + (j % 2) * step / 2, cy = y + j * step, r = step * .22 * (k ?? 1) * (.75 + .25 * Math.sin(cx * .013 + cy * .021));
    c.beginPath(); c.arc(cx, cy, r, 0, 6.283); c.fill();
  }
  c.restore();
};
// a luggage tag's outline (the frames' tags): W × H, its left end's corners clipped, a hole near the left end
COL.tagShape = (W, H, o) => {
  const q = o || {}, cut = q.cut ?? H * .26, r = q.r ?? 3, s = new THREE.Shape(), x0 = -W / 2, x1 = W / 2, y0 = -H / 2, y1 = H / 2;
  s.moveTo(x0 + cut, y0); s.lineTo(x1 - r, y0); s.quadraticCurveTo(x1, y0, x1, y0 + r); s.lineTo(x1, y1 - r); s.quadraticCurveTo(x1, y1, x1 - r, y1);
  s.lineTo(x0 + cut, y1); s.lineTo(x0, y1 - cut); s.lineTo(x0, y0 + cut); s.closePath();
  const hole = new THREE.Path(), hr = q.hole ?? H * .075, hx = x0 + (q.holeX ?? H * .3); hole.absarc(hx, 0, hr, 0, Math.PI * 2, true); s.holes.push(hole);
  return { shape: s, hole: [hx, hr] };
};
// lying-flat geometry from a shape (three's shapes are in x, y: laid on the desk with y as −z, the frame's up)
COL.flatShape = (shape, t, bevel) => {
  const g = new THREE.ExtrudeGeometry(shape, { depth: t, bevelEnabled: !!bevel, bevelThickness: bevel ?? 0, bevelSize: bevel ?? 0, bevelSegments: 1, curveSegments: 10 });
  g.rotateX(-Math.PI / 2); return g;
};

// ── the dark sheet (2026-11-17, review 1) ──
// The creator: "since we explain AI on schematics … make dark blueprint full screen and remove ovens", "use xray like
// schematics to explain HBM" (with a reference: thin light lines, glowing parts, a red dotted inspection box, monospace
// callouts). The board's own charcoal, full frame, drawn with crisp light lines; parts: blueprint (the sheet), aiscene
// (how a model uses memory), xray (HBM).
const BP = {
  ground: '#2d2e31', line: 'rgba(238,234,224,.92)', soft: 'rgba(238,234,224,.45)', faint: 'rgba(238,234,224,.10)',
  cyan: '#86dbe8', red: '#e2604c', coral: '#dd8f78', cobalt: '#93a6db', amber: '#e8b860',
};
// monospace (the theme's code face, JetBrains Mono): callouts, values
BP.mono = (c, s, x, y, px, o) => DS.text(c, String(s), x, y, px, { face: 'code', col: o?.col ?? BP.line, align: o?.align ?? 'left', base: o?.base });
// a crisp light line with a soft glow under it (shadowBlur is in device pixels: scaled by the print's own ppu)
BP.glow = (c, pts, o) => {
  const q = o || {}; if (pts.length < 2) return;
  const k = c.getTransform().a || 1;
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; if (q.dash) c.setLineDash(q.dash);
  c.strokeStyle = q.col ?? BP.line; c.globalAlpha = c.globalAlpha * (q.alpha ?? 1);
  if (q.glow !== 0) { c.shadowColor = q.glowCol ?? q.col ?? BP.line; c.shadowBlur = (q.glow ?? 6) * k; }
  c.lineWidth = q.w ?? 1.4; COL.path(c, pts); c.stroke();
  c.shadowBlur = 0; c.restore();
};
// a callout: a dot at the thing, a bent leader line, the words at its end (revealed by k)
BP.callout = (c, at, to, lines, px, k, o) => {
  if (k <= 0) return; const q = o || {}, col = q.col ?? BP.line;
  const elbow = [to[0] + (at[0] < to[0] ? -px : px) * .0, to[1]], path = [at, [at[0] + (elbow[0] - at[0]) * .55, elbow[1]], elbow];
  COL.reveal(c, [path], Math.min(1, k * 1.6), (cc, p) => BP.glow(cc, p, { col, w: q.w ?? 1.2, glow: 3 }));
  c.save(); c.fillStyle = col; c.beginPath(); c.arc(at[0], at[1], px * .16, 0, 6.283); c.fill(); c.restore();
  if (k > .55) { c.save(); c.globalAlpha = Math.min(1, (k - .55) / .45); [].concat(lines).forEach((l, i) => BP.mono(c, l, to[0] + (q.align === 'right' ? -px * .4 : px * .4), to[1] + px * .35 + i * px * 1.3, px, { col, align: q.align ?? 'left' })); c.restore(); }
};
