// I Scaled an AI App From 1 to 1,000,000 Users: the board's turn of the cream-studio look. EDIT THIS FILE: look/patch.json
// is built from it by `node scripts/ai-app-takes.mjs look` (its code is this file's text).
// (2026-11-19) Written while staging scene 1 (the creator: no look step before staging). The creator's two style frames
// (docs/ai-app-million-users/style-queue.png, style-vector.png): clay blocks and paper cards on cream dotted
// paper, ink notes, a pinned paper card. The studio (soft key, PCF shadows, drop-shadow twins for flat pieces, grade,
// grain) is RAM v2's look/patch.src.js as it stood on 2026-11-19; the desk is one sheet of cream paper with a dot grid
// at y = 0, lit from the top left. VOX (cut paper, grain) and COL (marker, pencil, rounded paths) are RAM v2's too.
// ── the palette and the studio's settings ──
// sampled from the creator's two style frames (2026-11-19): paper #f3f0e6 lit at the top left to #e5e2d7 at the bottom
// right, its dots a soft warm grey; sand clay ~#d9c8ae, terracotta clay ~#c8664a, concrete grey, charcoal GPU cubes,
// mustard tickets ~#e3b23c, lilac ~#b9a6d6, sage ~#9db58f. Meanings (scripts/ai-app-board.mjs legend): teal beads are live
// requests, mustard tickets queued jobs, lilac the AI layer, cobalt containers and DevOps, sage healthy, red marker a fault.
Object.assign(P, {
  paper: '#f0ede6', paperFar: '#e6e3db', card: '#f6f4ef', cardSide: '#e4e0d8', ink: '#1f1d1a', char: '#2f2f31',
  sand: '#e0d4bf', clay: '#a85d48', concrete: '#c7c6c1', mustard: '#e1aa3c', lilac: '#b9a6d6', sage: '#a7b796', slate: '#7d8ea3', teal: '#5fa3b8', cobalt: '#3d6fb6', red: '#c0392b',
});
Object.assign(TUNE, {
  exposure: 1.0, key: 3.0, keyColor: '#fffaf2',
  // the key from the frame's top left (the camera looks straight down, the frame's top is −z): its shadows fall toward
  // the bottom right, short and soft
  // (2026-11-19, the creator's sticks reference) lower and tighter: flat cards 1–3 mm off the paper throw a visible soft
  // shadow down-right; at pitch 52 with a 14 mm blur their shadows had blurred away
  // (2026-11-19, the creator: "current design far from reference"; style-rules.md) the frames' light: high and soft,
  // short contact shadows just under each piece toward the bottom right, an even bright desk
  keyYaw: -135, keyPitch: 64, shadowSoft: 18,
  penumbra: 8, penumbraK: .0015, shadowDark: .72, biasMm: .35,
  room: .7, roomColor: '#f6efe2', softKey: 1.0, softKeySize: 1.25, softTop: .55, softTopSize: 1.4,
  ao: 0, aoRadius: 5, bloom: .12, bloomRadius: .4, bloomThreshold: 1.4,
  vignette: .07, vignetteColor: '#a49d92', vignetteX: .36, vignetteY: .64, dof: 0, aperture: .000012, maxBlur: .006, focusK: 1, focusY: 0,
  sat: .94, lift: .012, liftColor: '#6e6a64', clarity: .3,
});
// (2026-11-19) the grade a take can turn: the grade part writes its channels here each frame
DS.grade = DS.grade || { past: 0, t: 0 };
// the desk: one sheet of cream paper with a dot grid (the style frames: a dot every ~1/45 of the frame's width), larger
// than any frame (2026-11-19, measured: rendered at #f4ecdc against the frames' #f3f0e6, so cooler), lit top left and only a little darker toward the bottom right (no lamp pool: the frames' light is even)
// (2026-11-19, the creator: "I asked for bg paper roughness only, no change in texture colour") the paper's colour and
// its dots as they were before; only its surface changed (the grain's bump and the roughness map, in setup)
const DESK = { w: 9000, d: 6000, cell: 40, dot: 1.3, frame: [2200, 1240], lit: '#f6f5f1', shade: '#eeede8',
  lamp: { u: -.3, v: -.4, ru: 1.6, rv: 2.2, inner: .7, outer: 2.6, edge: '#d9d2c4' } };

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
// the paper's roughness (G channel, × the material's 1): matte (~.8), soft blotches smoother or duller (.6 … 1) and
// fibres glossier, on the same 400 mm tile as the grain, drawn wrapped so it repeats with no seam
function __paperRough() {
  const N = 1024, cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d'), r = rng(31);
  x.fillStyle = 'rgb(205,205,205)'; x.fillRect(0, 0, N, N);
  const wrap = (f) => { for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) f(dx, dy); };
  for (let i = 0; i < 70; i++) {
    const cx = r() * N, cy = r() * N, rad = 40 + r() * 160, v = 205 + (r() - .5) * 36;   // blotches barely there: paper is even
    wrap((dx, dy) => { const g = x.createRadialGradient(cx + dx, cy + dy, 0, cx + dx, cy + dy, rad); g.addColorStop(0, `rgba(${v},${v},${v},.55)`); g.addColorStop(1, `rgba(${v},${v},${v},0)`); x.fillStyle = g; x.fillRect(cx + dx - rad, cy + dy - rad, rad * 2, rad * 2); });
  }
  // (the creator: the fibre strokes "do not look like paper") no glossier strokes: an even fine speckle only
  // (the creator's export: specks that sparkled) no single-pixel speckle: it glinted at a low angle and flickered
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; return t;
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
  const grid = __gridTex(), grain = __paperGrain(), rough = __paperRough(); rough.anisotropy = grid.anisotropy = renderer.capabilities.getMaxAnisotropy();
  grid.repeat.set(DESK.w / 400, DESK.d / 400); grain.repeat.set(DESK.w / 400, DESK.d / 400); rough.repeat.set(DESK.w / 400, DESK.d / 400);
  // (2026-11-19, the creator: "bg paper still has no roughness texture") the desk is paper like the pieces on it: a
  // roughness map (sheen that varies with the fibres and soft blotches, read in wide shots too) and, once it loads, the
  // pieces' paper normal map (make_paper.py), its tiles 220 mm here so the tooth still reads in a wide shot, in place of the canvas bump (three.js uses one or the other)
  const dm = new THREE.MeshStandardMaterial({ map: grid, vertexColors: true, roughness: 1, roughnessMap: rough, metalness: 0, bumpMap: grain, bumpScale: .55, envMapIntensity: .9 });
  MODELS.texture('/scenes/models/ai-paper-tooth.png').then(t0 => {
    const t = t0.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; // (the creator's two pictures: fibre strokes "do not look like paper"; paper is a fine even pebbly tooth) the tooth
    // only (make_paper.py), its tile 200 mm here so its grains are a pixel or two in a wide shot, gentle
    // (2026-11-20, the creator's export: "artifacts on paper as parallel lines", flicker) seen at a low angle the tooth
    // was squeezed into horizontal streaks that shimmered as the camera moved: it is filtered along that squeeze now
    // (the renderer's full anisotropy), and gentler
    t.repeat.set(DESK.w / 200, DESK.d / 200); t.anisotropy = renderer.capabilities.getMaxAnisotropy(); t.needsUpdate = true;
    dm.normalMap = t; dm.normalScale.set(1.3, 1.3); dm.bumpMap = null; dm.needsUpdate = true;
  });
  const desk = __S.desk = new THREE.Mesh(g, dm); desk.receiveShadow = true; desk.userData.flat = true; desk.name = 'desk'; desk.position.y = -.05;
  scene.add(desk);
}
// the dot tile: 400 mm square, a soft warm-grey dot every DESK.cell mm, each a little uneven in its ink
function __gridTex() {
  const N = 2048, k = N / 400, cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d'), r = rng(19);
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, N, N);
  const n = 400 / DESK.cell;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    x.fillStyle = `rgba(120,110,96,${.34 + r() * .1})`; x.beginPath(); x.arc((i + .5) * DESK.cell * k, (j + .5) * DESK.cell * k, DESK.dot * k * (.9 + r() * .2), 0, 6.283); x.fill();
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
    // (2026-11-19) non-enumerable: Blender's recorder clones userData as JSON, and the twin points back into the scene
    Object.defineProperty(src.userData, 'drop', { value: p, enumerable: false, writable: true, configurable: true }); src.parent.add(p);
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
  // (2026-11-20, the creator: "paper still has horizontal lines") seen low, the paper's tooth is squeezed into streaks
  // whatever the filtering: its strength follows the camera's angle to the desk (full from above, a third at 25°)
  if (__S.desk && __S.desk.material.normalMap) { const d = new THREE.Vector3(); camera.getWorldDirection(d); const g = Math.min(1, Math.max(0, (-d.y - .38) / .45)), k = .35 + .95 * g * g * (3 - 2 * g); __S.desk.material.normalScale.set(k, k); }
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

// ── hand-made clay (2026-11-19, the creator: "all cubes or cylinders … shaped like hand made with uneven surfaces"): the
// same pressing as blender/models/ai-clay/kit.py handmade(). A form is pushed by soft low noise (big lumps, a finer
// ripple) from its middle, its top leaning a little and never quite level; the base stays on the desk. Displacement is
// a function of position only, so vertices shared by two faces move together (no cracks), then normals are averaged
// over equal positions so the seams shade smooth. mode 'radial' pushes only sideways (a lid meets its body).
COL.handmade = (geo, size, o = {}) => {
  const seed = o.seed ?? 1, amt = o.amt ?? .042, lean = o.lean ?? .02, top = o.top ?? .45, radial = o.mode === 'radial', yoff = o.yoff ?? 0;
  const R = DS.rng(seed), ph = Array.from({ length: 12 }, () => R() * 6.283), dirs = Array.from({ length: 6 }, () => { const a = R() * 6.283, b = Math.acos(R() * 2 - 1); return [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)]; });
  const f1 = 6.283 * .5 / size, f2 = 6.283 * 1.4 / size;
  const nz = (x, y, z) => { let k = 0; for (let i = 0; i < 4; i++) { const d = dirs[i]; k += Math.sin((x * d[0] + y * d[1] + z * d[2]) * f1 + ph[i]) * .22; } for (let i = 4; i < 6; i++) { const d = dirs[i]; k += Math.sin((x * d[0] + y * d[1] + z * d[2]) * f2 + ph[i]) * .1; } return k; };
  const sx = (R() * 2 - 1) * lean * size, sz = (R() * 2 - 1) * lean * size, tx = (R() * 2 - 1) * .85 * lean, tz = (R() * 2 - 1) * .85 * lean;
  geo.computeBoundingBox(); const bb = geo.boundingBox, y0 = bb.min.y, y1 = bb.max.y, H = Math.max(1e-3, y1 - y0), cx = (bb.min.x + bb.max.x) / 2, cz = (bb.min.z + bb.max.z) / 2, cy = (y0 + y1) / 2, hx = Math.max(1e-3, (bb.max.x - bb.min.x) / 2), hy = Math.max(1e-3, H / 2), hz = Math.max(1e-3, (bb.max.z - bb.min.z) / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    let dx = x - cx, dy = radial ? 0 : y - cy, dz = z - cz, l = Math.hypot(dx, dy, dz), fall = 1;
    if (radial) fall = Math.min(1, l / (size * .35));
    else { const bx = dx / hx, by = dy / hy, bz = dz / hz, bl = Math.hypot(bx, by, bz), t = bl > 1e-6 ? by / bl : 1; if (t > .7) fall = top + (1 - top) * Math.max(0, 1 - (t - .7) / .2); }   // the top face by the form's proportions
    if (l > 1e-6) { const k = nz(x, y + yoff, z) * amt * size * fall / l; x += dx * k; y += dy * k; z += dz * k; }
    const h = (y - y0) / H; x += sx * h; z += sz * h; y += (x * tx + z * tz) * h;
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true; geo.computeVertexNormals();
  const nrm = geo.attributes.normal, key = i => `${Math.round(pos.getX(i) * 50)},${Math.round(pos.getY(i) * 50)},${Math.round(pos.getZ(i) * 50)}`, acc = new Map();
  for (let i = 0; i < pos.count; i++) { const k = key(i), a = acc.get(k) ?? [0, 0, 0]; a[0] += nrm.getX(i); a[1] += nrm.getY(i); a[2] += nrm.getZ(i); acc.set(k, a); }
  for (let i = 0; i < pos.count; i++) { const a = acc.get(key(i)), l = Math.hypot(...a) || 1; nrm.setXYZ(i, a[0] / l, a[1] / l, a[2] / l); }
  nrm.needsUpdate = true; geo.computeBoundingBox(); geo.computeBoundingSphere();
  geo.userData.hand = { sx, sz };   // where its top went: a print on the top follows
  return geo;
};
// (2026-11-19, the creator's Kafka tile) the pressed-clay surface on a code-built piece: the same seamless normal map the
// Blender clay carries (blender/models/ai-clay/make_press.py → /scenes/models/ai-clay-press.png), on UVs in real size
// (one tile per 120 mm, as the Blender pieces' box projection), so finger marks are the same size on every piece
COL.PRESS_MM = 120;
COL.press = (mat, strength = .8) => {
  // (the creator: "less reflective, closer to pottery clay") dry fired clay: fully rough, almost no room reflection
  mat.roughness = .98; mat.metalness = 0; mat.envMapIntensity = .22; if ('specularIntensity' in mat) mat.specularIntensity = .08;
  MODELS.texture('/scenes/models/ai-clay-press.png').then(t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; mat.normalMap = t; mat.normalScale.set(strength, strength); mat.needsUpdate = true; });
  return mat;
};
// UVs by box projection (each vertex by its dominant direction from the centre), in tiles of COL.PRESS_MM
COL.boxUV = (geo) => {
  geo.computeBoundingBox(); const bb = geo.boundingBox, c = [(bb.min.x + bb.max.x) / 2, (bb.min.y + bb.max.y) / 2, (bb.min.z + bb.max.z) / 2], hs = [(bb.max.x - bb.min.x) / 2 || 1, (bb.max.y - bb.min.y) / 2 || 1, (bb.max.z - bb.min.z) / 2 || 1];
  const p = geo.attributes.position, uv = new Float32Array(p.count * 2), T = COL.PRESS_MM;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ax = Math.abs((x - c[0]) / hs[0]), ay = Math.abs((y - c[1]) / hs[1]), az = Math.abs((z - c[2]) / hs[2]);
    const [u, v] = ax >= ay && ax >= az ? [z, y] : ay >= az ? [x, z] : [x, y];
    uv[i * 2] = u / T; uv[i * 2 + 1] = v / T;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return geo;
};
// a lathe's own UVs (round, along the profile) put in real size
COL.latheUV = (geo, r, len) => { const a = geo.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * 6.283 * r / COL.PRESS_MM, a.getY(i) * len / COL.PRESS_MM); a.needsUpdate = true; return geo; };
// ── paper pieces (style-rules.md §8; the creator 2026-11-19: "cut out", "layered paper", "text on a button cut out",
// "remove outline", "paper borders closer to this", and normal maps so paper looks real) ──
// The paper's surface: a seamless normal map (blender/models/ai-clay/make_paper.py: fibres, tooth, a faint cockle) in
// tiles of COL.PAPER_MM on UVs in mm; each material its own copy of the texture (its own repeat).
COL.PAPER_MM = 80;
COL.paperMat = (col, o = {}) => {
  const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(col), roughness: o.rough ?? .93, metalness: 0, envMapIntensity: .55 });
  if (o.emissive) { m.emissive = new THREE.Color(col); m.emissiveIntensity = o.emissive; }
  const rep = o.repeat ?? [1 / COL.PAPER_MM, 1 / COL.PAPER_MM], s = o.normal ?? .3;
  MODELS.texture('/scenes/models/ai-paper-tooth.png').then(t0 => { const t = t0.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.repeat.set(rep[0], rep[1]); t.needsUpdate = true; m.normalMap = t; m.normalScale.set(s, s); m.needsUpdate = true; });
  return m;
};
// a shade of a paper colour for its cut edges
COL.edgeOf = (col, k = .84) => new THREE.Color(col).multiplyScalar(k);
// card stock: w × d (mm), t thick, its foot on y = 0; square-cut, the cut edges a shade darker, no outline
COL.cardStock = (w, d, t, col, o = {}) => {
  const g = new THREE.BoxGeometry(w, t, d); g.translate(0, t / 2, 0);
  const top = COL.paperMat(col, { repeat: [w / COL.PAPER_MM, d / COL.PAPER_MM], ...o }), side = new THREE.MeshStandardMaterial({ color: COL.edgeOf(col, o.edge ?? .84), roughness: .95, metalness: 0 });
  const m = new THREE.Mesh(g, [side, side, top, side, side, side]); m.castShadow = true; m.receiveShadow = true; return m;
};
// a sheet with real holes: w × d × t (mm), foot on y = 0. o.holes: [[x, z, w, d, r]] windows cut through (fields);
// o.cut(c, w, d): what to cut out of it drawn in black on its own canvas (letters), (0, 0) its far-left corner, mm
COL.cutSheet = (w, d, t, col, o = {}) => {
  const rr = (s, x, y, ww, hh, r) => { r = Math.min(r, ww / 2, hh / 2); s.moveTo(x + r, y); s.lineTo(x + ww - r, y); s.quadraticCurveTo(x + ww, y, x + ww, y + r); s.lineTo(x + ww, y + hh - r); s.quadraticCurveTo(x + ww, y + hh, x + ww - r, y + hh); s.lineTo(x + r, y + hh); s.quadraticCurveTo(x, y + hh, x, y + hh - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); };
  const shape = new THREE.Shape(); rr(shape, -w / 2, -d / 2, w, d, o.r ?? 0);
  for (const [x, z, hw, hd, r] of o.holes ?? []) { const h = new THREE.Path(); rr(h, x - hw / 2, -z - hd / 2, hw, hd, r ?? 1.2); shape.holes.push(h); }
  const g = new THREE.ExtrudeGeometry(shape, { depth: t, bevelEnabled: false, curveSegments: 6 }); g.rotateX(-Math.PI / 2);
  const cap = COL.paperMat(col, o), side = new THREE.MeshStandardMaterial({ color: COL.edgeOf(col, o.edge ?? .82), roughness: .95, metalness: 0 });
  if (o.cut) {
    const k = 12, cv = document.createElement('canvas'); cv.width = Math.round(w * k); cv.height = Math.round(d * k);
    const c = cv.getContext('2d'); c.scale(k, k); c.fillStyle = '#fff'; c.fillRect(0, 0, w, d); o.cut(c, w, d);
    const a = new THREE.CanvasTexture(cv); a.colorSpace = THREE.NoColorSpace; a.repeat.set(1 / w, 1 / d); a.offset.set(.5, .5); a.needsUpdate = true;
    cap.alphaMap = a; cap.alphaTest = .5; cap.side = THREE.DoubleSide;
  }
  const m = new THREE.Mesh(g, [cap, side]); m.castShadow = true; m.receiveShadow = true; return m;
};
// (the creator's comments 9–11, 2026-11-19: "fields also like paper stacked on top", "make it look like paper not a
// button", "form paper itself should look like this": a thin white sheet, gently bent) a thin sheet of paper: w × d
// (mm), lying at y 0, its shape given by bend(x, z) in the parent's space (so stacked sheets bend together), offset by
// [ox, oz]; o.cut draws what is cut out of it (black on white, mm, (0, 0) its far-left corner)
COL.paperSheet = (w, d, col, o = {}) => {
  const [ox, oz] = o.at ?? [0, 0], bend = o.bend ?? (() => 0), g = new THREE.PlaneGeometry(w, d, Math.max(4, Math.round(w / 8)), Math.max(3, Math.round(d / 8))); g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position; for (let i = 0; i < pos.count; i++) pos.setY(i, bend(pos.getX(i) + ox, pos.getZ(i) + oz));
  g.computeVertexNormals();
  const m = COL.paperMat(col, { repeat: [w / COL.PAPER_MM, d / COL.PAPER_MM], normal: o.normal ?? .35, emissive: o.emissive }); m.side = THREE.DoubleSide;
  if (o.cut) {
    // (2026-11-20, the creator: "on Blender text cutouts on paper are invisible") the cut is in the sheet's own colour
    // map, which every renderer carries: the letters show the layer under the sheet (o.under) and, along their upper
    // left edges, the shadow the sheet's cut edge throws onto it. (An alpha map cut real holes here but glTF has none.)
    const k = 14, mk = () => { const cv = document.createElement('canvas'); cv.width = Math.round(w * k); cv.height = Math.round(d * k); const c = cv.getContext('2d'); c.scale(k, k); return [cv, c]; };
    const [mask, mc] = mk(); o.cut(mc, w, d);                                   // the letters, opaque on clear
    const [lay, lc] = mk(); lc.drawImage(mask, 0, 0, w, d); lc.globalCompositeOperation = 'source-in'; lc.fillStyle = 'rgba(46,36,26,1)'; lc.fillRect(0, 0, w, d);   // the hole, all in shadow …
    const [lit, tc] = mk(); tc.drawImage(mask, 0, 0, w, d); tc.globalCompositeOperation = 'source-in'; tc.fillStyle = String(o.under ?? '#c9c1b2'); tc.fillRect(0, 0, w, d);
    lc.globalCompositeOperation = 'source-atop'; lc.globalAlpha = 1; lc.drawImage(lit, .32, .38, w, d);                                                                // … but where the light reaches the layer below
    lc.globalAlpha = .28; lc.fillStyle = String(o.under ?? '#c9c1b2'); lc.fillRect(0, 0, w, d);                                                                        // the shadow soft, not black
    const [cv, c] = mk(); c.fillStyle = '#' + new THREE.Color(col).getHexString(); c.fillRect(0, 0, w, d); c.drawImage(lay, 0, 0, w, d);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; m.map = tex; m.color.set('#ffffff');
  }
  // (comment 15, "artifact") a bent sheet took hard wedges of its own shadow: it takes none (contact shadows stand in)
  const mesh = new THREE.Mesh(g, m); mesh.position.set(ox, 0, oz); mesh.castShadow = true; mesh.receiveShadow = false; return mesh;
};
// (the creator, 2026-11-19: "make sure everything casts shadows, even the smallest object like the red sphere") the
// soft key washes out what is smaller than its penumbra: a contact shadow laid under small and thin pieces. A soft
// dark shape w × d (mm; o.round: an ellipse), pushed toward where the key's shadows fall (down-right of the frame),
// bent with its surface when given o.bend (as COL.paperSheet), o.at its place, o.y its height.
COL.SHADOW_DIR = [.62, .78];
COL.softShadow = (w, d, o = {}) => {
  const blur = o.blur ?? Math.max(1.2, Math.min(w, d) * .22), off = o.off ?? blur * .9, pad = blur * 2.4, W = w + 2 * pad, D = d + 2 * pad, k = Math.min(10, 1400 / Math.max(W, D));
  const cv = document.createElement('canvas'); cv.width = Math.max(4, Math.round(W * k)); cv.height = Math.max(4, Math.round(D * k));
  const c = cv.getContext('2d'); c.scale(k, k); c.filter = `blur(${(blur * k * .55).toFixed(1)}px)`; c.fillStyle = `rgba(52,38,24,${o.alpha ?? .34})`;
  if (o.round) { c.beginPath(); c.ellipse(W / 2, D / 2, w / 2, d / 2, 0, 0, 6.283); c.fill(); } else c.fillRect(pad, pad, w, d);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const [ox, oz] = o.at ?? [0, 0], bend = o.bend ?? (() => o.y ?? .12), g = new THREE.PlaneGeometry(W, D, o.bend ? Math.max(4, Math.round(W / 8)) : 1, o.bend ? Math.max(3, Math.round(D / 8)) : 1); g.rotateX(-Math.PI / 2);
  const sx = ox + COL.SHADOW_DIR[0] * off, sz = oz + COL.SHADOW_DIR[1] * off, pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, bend(pos.getX(i) + sx, pos.getZ(i) + sz));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  m.position.set(sx, 0, sz); m.renderOrder = 1; m.userData.flat = true; return m;
};
// the ink ribbon's edge (parts/ink): alpha across its width, full over the stroke in its middle and feathered to
// nothing at its two edges; one small texture shared by every arrow (mipmapped, so a thin far line softens, not steps)
COL.inkEdge = () => {
  if (COL.__inkEdge) return COL.__inkEdge;
  const N = 64, cv = document.createElement('canvas'); cv.width = N; cv.height = 4; const c = cv.getContext('2d'), g = c.createLinearGradient(0, 0, N, 0);
  // (2026-11-20) white with the profile in its ALPHA, used as the material's map: glTF (the Blender export) carries a
  // colour map's alpha, not a separate alpha map, so an arrow is as thin and soft in the final render as here
  for (const [t, a] of [[0, 0], [.2, 0], [.3, .55], [.36, 1], [.64, 1], [.7, .55], [.8, 0], [1, 0]]) g.addColorStop(t, `rgba(255,255,255,${a})`);
  c.clearRect(0, 0, N, 4); c.fillStyle = g; c.fillRect(0, 0, N, 4);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = 8; return (COL.__inkEdge = t);
};
// the pen's ink along a stroke (parts/ink): across (u) the feathered edge as COL.inkEdge; along (v, repeating every
// 90 mm) what makes a line read as drawn: lengthwise streaks where the tip ran dry (a few narrow tracks whose ink
// thins and comes back), the whole line's density drifting slowly, and a fine grain. One texture for every arrow.
COL.inkBrush = () => {
  if (COL.__inkBrush) return COL.__inkBrush;
  const NU = 64, NV = 512, cv = document.createElement('canvas'); cv.width = NU; cv.height = NV; const c = cv.getContext('2d'), R = rng(77), im = c.createImageData(NU, NV);
  const edge = (u) => { const d = Math.abs(u - .5); return d < .14 ? 1 : d > .3 ? 0 : 1 - (d - .14) / .16; };
  const tracks = Array.from({ length: 7 }, () => ({ u: .3 + R() * .4, w: .012 + R() * .03, f: 1 + Math.floor(R() * 4), ph: R() * 6.283, d: .18 + R() * .26 }));
  const drift = [R() * 6.283, R() * 6.283];
  for (let j = 0; j < NV; j++) { const v = j / NV, dens = .86 + .09 * Math.sin(v * 6.283 + drift[0]) + .05 * Math.sin(v * 6.283 * 3 + drift[1]);
    for (let i = 0; i < NU; i++) { const u = (i + .5) / NU; let a = edge(u) * dens;
      for (const t of tracks) { const k = Math.max(0, 1 - Math.abs(u - t.u) / t.w), dry = Math.max(0, Math.sin(v * 6.283 * t.f + t.ph)) ** 2; a *= 1 - t.d * k * dry; }
      a *= .9 + R() * .1; const g = Math.round(Math.max(0, Math.min(1, a)) * 255), o = (j * NU + i) * 4; im.data[o] = im.data[o + 1] = im.data[o + 2] = 255; im.data[o + 3] = g; } }   // white, the ink in its alpha (as COL.inkEdge)
  c.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.premultiplyAlpha = false; t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; return (COL.__inkBrush = t);
};
// (2026-11-20, the creator's comments 31–32: "flickering here", "fully cut, seems like some layer on top covers it")
// a contact shadow is a child of its piece: when the piece lifted (the login card pulled 70 mm up and three times its
// size) its shadow rose with it, a dark see-through sheet over the tiles and arrows below. A part's update calls this
// each frame: the shadow goes back down to the desk under the piece (o: the part's root, placed by the engine), slides
// away from the light and thins as the piece rises.
COL.keepOnDesk = (sh, o) => {
  if (!sh) return; const h = Math.max(0, o.position.y), sc = o.scale.y || 1, home = sh.userData.home ?? (sh.userData.home = sh.position.clone()), ry = o.rotation.y, c = Math.cos(ry), sn = Math.sin(ry);
  const dx = COL.SHADOW_DIR[0] * h * .5, dz = COL.SHADOW_DIR[1] * h * .5;       // on the desk, away from the light (world)
  sh.position.set(home.x + (dx * c - dz * sn) / sc, home.y - h / sc, home.z + (dx * sn + dz * c) / sc);
  sh.material.opacity = 1 / (1 + h / 70);
};
// a rounded box, dense enough to press: w × h × d (mm), its base on y = 0, every edge rounded by r, then hand-made
COL.clayBox = (w, h, d, r, o = {}) => {
  const n = o.seg ?? 22, g = new THREE.BoxGeometry(w, h, d, n, Math.max(6, Math.round(n * h / Math.max(w, d))), n), p = g.attributes.position;
  const hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r, cl = (v, m) => Math.max(-m, Math.min(m, v));
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ix = cl(x, hx), iy = cl(y, hy), iz = cl(z, hz), dx = x - ix, dy = y - iy, dz = z - iz, l = Math.hypot(dx, dy, dz) || 1;
    p.setXYZ(i, ix + dx / l * r, iy + dy / l * r + h / 2, iz + dz / l * r);
  }
  COL.boxUV(g);
  return o.flat ? (g.computeVertexNormals(), g) : COL.handmade(g, Math.max(w, h, d), o);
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


// ── engraving (2026-11-19, the creator: "on top of clay like shapes use intruded labels or logos"): a name, a line
// icon or a logo pressed into a clay face. draw(c, col) paints the mark's shapes in col; it is painted three times: a
// light lip on its lower right, a dark inner edge on its upper left, then the floor a little darker than the clay ──
COL.engrave = (c, draw, o) => {
  const q = o || {}, d = q.depth ?? 1.1;
  c.save(); c.translate(d, d); draw(c, q.lip ?? 'rgba(255,252,244,.75)'); c.restore();
  c.save(); c.translate(-d * .8, -d * .8); draw(c, q.edge ?? 'rgba(70,58,44,.42)'); c.restore();
  draw(c, q.floor ?? 'rgba(80,66,50,.16)');
};
// line icons for engraving, centred on (x, y), s across: server (a window), db (a cylinder), bucket, chip, globe
COL.icon = (c, kind, x, y, s, col, lw) => {
  c.save(); c.strokeStyle = col; c.fillStyle = col; c.lineWidth = lw ?? s * .07; c.lineJoin = 'round'; c.lineCap = 'round';
  const h = s / 2;
  if (kind === 'server') { DS.rr(c, x - h, y - h * .8, s, s * .8, s * .1); c.stroke(); c.beginPath(); c.moveTo(x - h, y - h * .45); c.lineTo(x + h, y - h * .45); c.stroke(); for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(x - h * .7 + i * h * .22, y - h * .62, s * .025, 0, 6.283); c.fill(); } }
  else if (kind === 'db') { c.beginPath(); c.ellipse(x, y - h * .62, h * .8, h * .26, 0, 0, 6.283); c.stroke(); c.beginPath(); c.moveTo(x - h * .8, y - h * .62); c.lineTo(x - h * .8, y + h * .62); c.ellipse(x, y + h * .62, h * .8, h * .26, 0, Math.PI, 0, true); c.lineTo(x + h * .8, y - h * .62); c.stroke(); }
  else if (kind === 'bucket') { c.beginPath(); c.ellipse(x, y - h * .6, h * .85, h * .25, 0, 0, 6.283); c.stroke(); c.beginPath(); c.moveTo(x - h * .85, y - h * .6); c.lineTo(x - h * .6, y + h * .75); c.lineTo(x + h * .6, y + h * .75); c.lineTo(x + h * .85, y - h * .6); c.stroke(); }
  else if (kind === 'chip') { c.strokeRect(x - h * .55, y - h * .55, s * .55, s * .55); for (let i = 0; i < 3; i++) { const t = -h * .3 + i * h * .3; c.beginPath(); c.moveTo(x + t, y - h * .55); c.lineTo(x + t, y - h * .85); c.moveTo(x + t, y + h * .55); c.lineTo(x + t, y + h * .85); c.moveTo(x - h * .55, y + t); c.lineTo(x - h * .85, y + t); c.moveTo(x + h * .55, y + t); c.lineTo(x + h * .85, y + t); c.stroke(); } }
  else if (kind === 'image') { DS.rr(c, x - h, y - h * .78, s, h * 1.56, s * .07); c.stroke(); c.beginPath(); c.moveTo(x - h * .78, y + h * .58); c.lineTo(x - h * .3, y - h * .02); c.lineTo(x + h * .02, y + h * .3); c.lineTo(x + h * .34, y + h * .02); c.lineTo(x + h * .78, y + h * .58); c.stroke(); c.beginPath(); c.arc(x - h * .42, y - h * .38, h * .14, 0, 6.283); c.stroke(); c.beginPath(); c.arc(x - h * .02, y - h * .4, h * .1, 0, 6.283); c.stroke(); }
  else if (kind === 'globe') { c.beginPath(); c.arc(x, y, h * .8, 0, 6.283); c.stroke(); c.beginPath(); c.ellipse(x, y, h * .35, h * .8, 0, 0, 6.283); c.stroke(); c.beginPath(); c.moveTo(x - h * .8, y); c.lineTo(x + h * .8, y); c.stroke(); }
  c.restore();
};
