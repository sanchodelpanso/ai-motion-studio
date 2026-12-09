/* RECIPE — Deep Space HUD (3D)
   The Roman Space Telescope explainer (board roman-telescope), from the creator's keyframes (scenes/refs/roman-ref-01…08,
   2026-12-08): rendered hardware and NASA's real pictures in a deep navy void, read through a thin cyan HUD.
   - Ground: deep navy #060C17, lifting to #0B1626 behind the subject and falling to near-black at the frame's edges.
     Where hardware stands, a faint cyan floor grid (LIVE.floor 0 → 1, LIVE.cell its major rule in metres) fading out
     with distance. No stars in the void: stars come only from the pictures.
   - Light: a cool key from the upper left, a pale-cyan rim from behind, a studio of soft boxes in the reflections, so
     metal reads as silver. Metals grey-teal (#3C5454 … #6C9CB4), highlights pale cyan. Warm colour only from the
     pictures and from gold or copper parts.
   - Hardware: the Blender models (blender/models/roman/kit.py → models/roman-*.glb), repainted by material name (SKIN).
   - Pictures: NASA's images as planes that show their own colours (photo()): no light, no tone curve below 0.8.
   - The HUD is drawn flat over the picture by each take's overlay (HUD.draw(c, s, EV)): frosted dark-glass boxes with
     a thin cyan outline and corner brackets, white heavy semi-condensed caps (Archivo), pale-cyan small-caps values,
     leaders ending in a dot on the thing named. Cyan is Roman and the HUD; amber #FFB347 is Hubble; grey #8FA3B8 the
     earlier telescopes, red #FF4F4A their time where it is beaten (scene 01, the creator's keyframe of 2026-12-09);
     heat orange #FF6A3D and ice #7FD4FF only for temperature. Nothing within 96 px of an edge.
   - Mirrors are chrome: the studio's reflections are light above the horizon and dark below it, with a streak; the
     floor is faintly glossy (TUNE.reflect), so what stands on it shows mirrored below it.
   Helpers: mat(col, o) · metal(col, rough, o) · filmMat() a detector's face · glowMat(col, k) · model(src, o) ·
     photo(id, w, o) a picture plane (o.curve degrees of arc: a screen bending toward the camera) · fadeTo(o, a) ·
     ease, eio, snap, clamp01, rng(seed).
   HUD (overlay code, in frame px of 1600 × 900): HUD.at(pt) where a point shows (pt a world [x, y, z], or {id, p} a
     point of a node in its own frame: parts register their objects as HUD.obj[p.hud], so a tag follows what it names);
     HUD.draw(c, s, EV) draws timed events (see HUD below); HUD.text, HUD.glass, HUD.brackets, HUD.leader for one-offs.
   Units: 1 unit = 1 mm (U = 1000 a metre); y is up; the floor is y = 0. The renderer's near plane is never under one
     unit, so a world in metres clipped every close-up; the models are in metres and are scaled by U as they load. */
const P = {
  ground: '#060C17', lift: '#0E1B2E', edge: '#020409',
  grid: '#1F4766', gridMinor: '#163550',
  metal: '#6C9CB4', metalDeep: '#3C5454', hi: '#B4CCCC',
  cyan: '#42C8F5', cyanSoft: '#9FE3FF', cyanWhite: '#CFF6FF', white: '#F4FAFF',
  amber: '#FFB347', amberSoft: '#FFD9A0', old: '#8FA3B8', oldSoft: '#C3CFDB',
  heat: '#FF6A3D', ice: '#7FD4FF', red: '#FF4F4A', redSoft: '#FFB4AE',
  glass: 'rgba(9,22,38,0.74)', glassHi: 'rgba(111,211,255,0.22)', ink: '#04080F',
};
// TUNE: key (strength, colour, yaw/pitch: yaw 0 from +z, -90 from -x), rim (from behind), hemi (sky/ground), env (the
// soft boxes in the reflections), shadow (how dark on the floor), grid (rule strength), fade (cells: where the floor's
// grid is gone), bloom (above bloomAt), vignette, shoulder (where the tone curve starts to bend: below it colour is exact).
const TUNE = {
  exposure: 1.0, key: 2.4, keyColor: '#EEF4FF', keyYaw: -55, keyPitch: 38, rim: 1.0, rimColor: '#9FDCFF', rimYaw: 160, rimPitch: 24,
  hemi: .45, sky: '#3A5778', groundCol: '#04070C', env: 1.0, shadow: .62, shadowSoft: 6,
  grid: .45, fade: 12, bloom: .55, bloomRadius: .5, bloomAt: 1.3, vignette: .42, shoulder: .82, reflect: .26, reflectFade: 1100,
};
const U = 1000;   // units a metre
// set by the studio part every frame: floor (the grid and the shadows, 0 → 1), cell (the grid's major rule, mm), lift
// (the vignette, 0 → 1)
const LIVE = { floor: 0, cell: U, lift: 1 };
function rng(seed) { let a = seed | 0; return () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function clamp01(k) { return Math.max(0, Math.min(1, k)); }
function ease(k) { const e = clamp01(k); return 1 - Math.pow(1 - e, 3); }
function snap(k) { const e = clamp01(k); return 1 - Math.pow(1 - e, 5); }
function eio(k) { const e = clamp01(k); return e < .5 ? 4 * e * e * e : 1 - Math.pow(-2 * e + 2, 3) / 2; }
function named(o, name) { o.name = name; return o; }
function group(...kids) { const g = new THREE.Group(); kids.forEach(k => k && g.add(k)); return g; }
function __ownMat(mm) { if (mm.userData.faded) return mm; const c = mm.clone(); c.userData = { ...mm.userData, faded: true }; return c; }
function fadeTo(o, a) { o.traverse(m => { if (!m.isMesh && !m.isSprite) return; m.material = Array.isArray(m.material) ? m.material.map(__ownMat) : __ownMat(m.material); for (const mm of Array.isArray(m.material) ? m.material : [m.material]) { if (mm.userData.base === undefined) { mm.userData.base = mm.opacity; mm.userData.clear = mm.transparent; } mm.transparent = a < 1 || mm.userData.clear; mm.opacity = mm.userData.base * a; } }); o.visible = a > .001; }
const __noShadow = (() => { const m = new THREE.MeshDepthMaterial(); m.colorWrite = false; m.depthWrite = false; return m; })();
function noShadow(o) { o.traverse(m => { if (m.isMesh) m.customDepthMaterial = __noShadow; }); o.userData.noShadow = true; return o; }

// ---- materials (each made once; o.own: a fresh one to animate) ----
const __mats = new Map();
function mat(col, o) {
  o = o || {};
  const make = () => {
    const m = new THREE.MeshStandardMaterial({ color: col, roughness: o.rough ?? .5, metalness: o.metal ?? 0, envMapIntensity: o.env ?? 1,
      ...(o.emissive && { emissive: o.emissive, emissiveIntensity: o.ei ?? 1 }) });
    // cap: the most a light's own highlight may add, so a polished face's glint stays a glint (a sharp metal under the
    // key gives a spot ~50× white that blooms into a star, on whichever disc happens to catch it)
    if (o.cap != null) {
      m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n  reflectedLight.directSpecular = min(reflectedLight.directSpecular, vec3(${(+o.cap).toFixed(3)}));`); };
      m.customProgramCacheKey = () => 'cap' + o.cap;
    }
    return m;
  };
  if (o.own) return make();
  const key = col + JSON.stringify(o);
  if (!__mats.has(key)) __mats.set(key, make());
  return __mats.get(key);
}
function metal(col, rough, o) { return mat(col, { metal: 1, rough: rough ?? .3, env: 1.25, ...(o || {}) }); }
// a detector's face: deep blue under a thin film, its sheen running violet to teal as the light turns (the keyframes)
function filmMat(o) {
  o = o || {};
  const make = () => new THREE.MeshPhysicalMaterial({ color: o.col || '#2556B8', metalness: .3, roughness: .17, envMapIntensity: 1.35, iridescence: 1, iridescenceIOR: 1.75,
    iridescenceThicknessRange: [260, 540], clearcoat: .7, clearcoatRoughness: .08, ...(o.emissive && { emissive: o.emissive, emissiveIntensity: o.ei ?? 1 }) });
  if (o.own) return make();
  const key = 'film' + JSON.stringify(o); if (!__mats.has(key)) __mats.set(key, make()); return __mats.get(key);
}
function glowMat(col, k) { return new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k ?? 1), toneMapped: false }); }

// ---- models: built in Blender (blender/models/roman/kit.py), kept as GLBs in the mesh library (scenes/models), in
// metres; each Blender material is repainted here by its name ----
const SKIN = {
  // a mirror reads as silver (the keyframes): a fine polish, so its concave face shows the studio's front wall as a
  // soft gradient (a disc tilted back 10–14° and seen from a little above shows the wall's brighter upper half); its
  // glass body darker and satin, so the face reads against its edge and the rim never flashes
  // chrome, as in the creator's keyframe of 2026-12-09: the face shows the studio, light above the horizon and dark
  // floor below it; the body and its bevels a softer metal, so the rim and the hole catch light as bright edges
  'mirror': () => metal('#C6CED6', .035, { env: 1.7, cap: .8 }),
  'mirror-glass': () => metal('#7C8894', .16, { env: .95, cap: .8 }),
  'steel': () => metal('#8E9DA9', .32),
  'anodized': () => metal('#5C7B8D', .36, { env: 1.1 }),
  'gold': () => metal('#E2B35C', .24),
  'brass': () => metal('#C69F5E', .3),
  'moly': () => metal('#9CA7B1', .36),
  'detector': () => filmMat(),
  'detector-edge': () => mat('#1A2029', { rough: .42, metal: .5 }),
  'ceramic-dark': () => mat('#1C2128', { rough: .55 }),
  'copper': () => metal('#D88B5D', .26),
  'braid': () => metal('#C99C76', .48),
  'white': () => mat('#E2E8EE', { rough: .42, metal: .04 }),
  'solar': () => mat('#132748', { rough: .26, metal: .45, env: 1.2 }),
  'screen': () => mat('#0A0E14', { rough: .14, metal: .2, env: 1.2 }),
  'black': () => mat('#0B0D11', { rough: .5 }),
};
// src: the file as the mesh library names it ("models/<name>.glb"); o.skin {material name: material or () => material}
// over SKIN; o.scale (over the metres-to-mm U); o.ready(group, model) once it has loaded (its named objects are then
// in group.userData.parts)
// The renderer fades a node through its meshes' materials when its opacity changes, and a model's meshes arrive after
// that: a node shown faded from its first frame showed whole until its opacity next changed (Roman in 02, 2026-12-09).
// So the group holds a stand-in with no shape that takes the fade until then, and the meshes take its opacity when
// they come, as the renderer's own fade would have left them.
function model(src, o) {
  o = o || {};
  const g = new THREE.Group(); g.userData.ready = false; g.userData.parts = {};
  const stand = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial()); g.add(stand);
  g.add(MODELS.load('/scenes/' + src, (m) => {
    m.scale.setScalar(U * (o.scale || 1));
    m.traverse(q => {
      if (q.name) g.userData.parts[q.name] = q;
      if (!q.isMesh) return;
      const name = String((q.material && q.material.name) || '').replace(/\.\d+$/, ''), mk = (o.skin && o.skin[name]) || SKIN[name];
      if (mk) q.material = typeof mk === 'function' ? mk(q) : mk;
      q.castShadow = true; q.receiveShadow = true;
    });
    g.userData.ready = true; if (o.ready) o.ready(g, m);
    const a = stand.material.opacity;
    if (a < 1) m.traverse(q => {
      if (!q.isMesh || !q.material) return;
      q.userData.castBase = q.castShadow; q.userData.takeBase = q.receiveShadow;
      q.castShadow = q.castShadow && a > .35; q.receiveShadow = q.receiveShadow && a > .35;
      const one = (mt) => { const c = mt.clone(); c.onBeforeCompile = mt.onBeforeCompile; c.customProgramCacheKey = mt.customProgramCacheKey; c.userData = { ...mt.userData, owner: q.uuid, base: mt.opacity, seeThrough: mt.transparent }; c.transparent = true; c.opacity = mt.opacity * a; return c; };
      q.material = Array.isArray(q.material) ? q.material.map(one) : one(q.material);
    });
  }));
  return g;
}

// ---- pictures: one of the board's assets on a plane (w metres wide, its height from the picture), unlit; o.curve the
// degrees of arc of a screen bending toward the camera (its middle at the origin, facing +z) ----
function __tex(id) {
  const it = (globalThis.__ASSETS || {})[id]; if (!it || !it.img) return null;
  const k = 'tex:' + id; if (__mats.has(k)) return __mats.get(k);
  const t = new THREE.Texture(it.img); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true;
  __mats.set(k, t); return t;
}
// o.crop [u0, v0, u1, v1]: the part of the picture shown (fractions, v down from the top: a mosaic's ragged black
// border left out); the plane takes that part's shape
function photo(id, w, o) {
  o = o || {};
  const it = (globalThis.__ASSETS || {})[id], cr = o.crop || [0, 0, 1, 1], asp = it ? (it.w * (cr[2] - cr[0])) / (it.h * (cr[3] - cr[1])) : (o.aspect || 16 / 9), h = w / asp, arc = (o.curve || 0) * Math.PI / 180;
  let geo;
  if (arc > 1e-3) { const R = w / arc; geo = new THREE.CylinderGeometry(R, R, h, 120, 1, true, Math.PI - arc / 2, arc); geo.translate(0, 0, R); }
  else geo = new THREE.PlaneGeometry(w, h);
  const m = new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, m); mesh.userData.flat = true; mesh.userData.photo = { id, flip: arc > 1e-3, crop: cr }; mesh.castShadow = false; mesh.receiveShadow = false;
  const g = group(mesh); g.userData.noShadow = true; g.userData.size = [w, h];
  __photoMap(mesh);
  return g;
}
// the picture onto its plane once it has loaded (a page opened before the asset arrives draws it on a later frame)
function __photoMap(mesh) {
  const ph = mesh.userData.photo; if (!ph || mesh.material.map) return;
  const t = __tex(ph.id); if (!t) return;
  const [u0, v0, u1, v1] = ph.crop || [0, 0, 1, 1];
  let map = t;
  if (ph.flip || u0 > 0 || v0 > 0 || u1 < 1 || v1 < 1) {
    map = t.clone();
    // (an image texture's v runs up from the picture's bottom); seen from inside an arc, it runs right to left
    map.repeat.set((u1 - u0) * (ph.flip ? -1 : 1), v1 - v0); map.offset.set(ph.flip ? u1 : u0, 1 - v1); map.needsUpdate = true;
  }
  mesh.material.map = map; mesh.material.needsUpdate = true;
}

// ---- the studio: a navy void, soft boxes in the reflections, a cool key, a cyan rim, the floor's grid ----
const __S = { key: null, rim: null, hemi: null, floor: null, catcher: null, bg: null };
function __room() {
  const room = new THREE.Scene(), R = 100;
  room.add(new THREE.Mesh(new THREE.BoxGeometry(R * 2, R * 2, R * 2), new THREE.MeshBasicMaterial({ color: new THREE.Color('#060B14'), side: THREE.BackSide })));
  const panel = (yaw, pitch, w, h, col, k) => { const y = yaw * Math.PI / 180, p = pitch * Math.PI / 180, d = R * .8; const m = new THREE.Mesh(new THREE.PlaneGeometry(w * d, h * d), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(Math.sin(y) * Math.cos(p) * d, Math.sin(p) * d, Math.cos(y) * Math.cos(p) * d); m.lookAt(0, 0, 0); room.add(m); };
  // a soft wall round the camera's side, from 4° above the horizon to 50°, brighter toward its top and dimmer toward
  // its sides; below it the dark. A flat face reflects only a ~10° window of this (its tilt sets where), so the wall's
  // lit edge at 4° is what makes a face read as chrome, light over a dark band (the creator's keyframe of 2026-12-09):
  // a disc tilted back 7.5° seen from 10° above shows 0–10°, the edge low on its face
  const d = R * .85, lo = Math.tan(4 * Math.PI / 180) * d, hi = Math.tan(50 * Math.PI / 180) * d;
  const wall = new THREE.CylinderGeometry(d, d, hi - lo, 72, 10, true, -110 * Math.PI / 180, 220 * Math.PI / 180); wall.translate(0, (hi + lo) / 2, 0);
  const top = new THREE.Color('#D4DEE8').multiplyScalar(1.1), foot = new THREE.Color('#8E9CAA').multiplyScalar(1.5), cols = [], pos = wall.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const yaw = Math.abs(Math.atan2(pos.getX(i), pos.getZ(i))) * 180 / Math.PI, side = .35 + .65 * Math.pow(clamp01(1 - yaw / 110), 1.3);
    const c = foot.clone().lerp(top, Math.pow(clamp01((pos.getY(i) - lo) / (hi - lo)), .8)).multiplyScalar(side); cols.push(c.r, c.g, c.b);
  }
  wall.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  room.add(new THREE.Mesh(wall, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })));
  panel(0, 82, 1.4, 1.0, '#ffffff', 1.7);        // the big soft box overhead
  panel(150, 20, .35, 1.2, '#9FDCFF', 2.0);     // the rim strip behind, right
  // two narrow strips in front of the wall, 59° either side of the axis and above the horizon: a face reflects one as
  // a streak (a mirror is known by its streak) when its reflected yaw (about the view's yaw + twice its own) is near
  // ±59°: two discs toed out 25° side by side reflect about ±58° at their centres, so each shows a thin streak near its
  // middle, as does one turned 35° toward the middle from the right of the frame. A flat face spans only ±3–5° of
  // reflection, so a wide strip would fill it (it read as plastic)
  for (const y of [-59, 59]) panel(y, 30, .022, .9, '#F2F7FF', 2.2);
  return room;
}
function __bgTex() {
  const c = document.createElement('canvas'); c.width = 640; c.height = 360; const x = c.getContext('2d');
  const g = x.createRadialGradient(320, 175, 10, 320, 180, 380); g.addColorStop(0, P.lift); g.addColorStop(.55, P.ground); g.addColorStop(1, P.edge);
  x.fillStyle = g; x.fillRect(0, 0, 640, 360);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// the floor: clear but for its grid (major rules each LIVE.cell metres, four minors a cell), fading out with distance
function __grid() {
  const m = new THREE.MeshBasicMaterial({ color: P.grid, transparent: true, depthWrite: false, toneMapped: false });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { gMinor: { value: new THREE.Color(P.gridMinor) }, cell: { value: 1 }, k: { value: 0 }, fadeR: { value: TUNE.fade }, centre: { value: new THREE.Vector2() },
      tRef: { value: null }, tH: { value: null }, res: { value: new THREE.Vector2(1, 1) }, rk: { value: 0 } });
    m.userData.u = s.uniforms;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\nvW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform vec3 gMinor; uniform float cell; uniform float k; uniform float fadeR; uniform vec2 centre; uniform sampler2D tRef; uniform sampler2D tH; uniform vec2 res; uniform float rk;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 gq = vW.xz / cell; vec2 fw = max(fwidth(gq), vec2(1e-5));
        vec2 gf = abs(fract(gq - 0.5) - 0.5) / fw; float major = 1.0 - min(min(gf.x, gf.y), 1.0);
        vec2 fw2 = fw * 4.0; vec2 g2 = abs(fract(gq * 4.0 - 0.5) - 0.5) / fw2; float minor = (1.0 - min(min(g2.x, g2.y), 1.0)) * 0.45;
        float far = clamp(max(fw.x, fw.y) * 4.0 - 0.4, 0.0, 1.0), far2 = clamp(max(fw2.x, fw2.y) * 4.0 - 0.4, 0.0, 1.0);
        float away = 1.0 - smoothstep(fadeR * 0.35, fadeR, length(vW.xz - centre));
        float a = max(major * (1.0 - far), minor * (1.0 - far2)) * away * k;
        vec3 gc = mix(gMinor, diffuseColor.rgb, major);
        // the floor is faintly glossy: what stands on it shows below it, mirrored (render() draws that, see __mirror)
        vec2 ruv = gl_FragCoord.xy / res;
        vec4 Rf = rk > 0.0 ? texture2D(tRef, ruv) : vec4(0.0);
        float fall = rk > 0.0 ? 1.0 - texture2D(tH, ruv).r : 0.0;
        float ra = Rf.a * rk * away * fall * fall * fall, oa = a + ra * (1.0 - a);
        diffuseColor.rgb = (gc * a + Rf.rgb * ra * (1.0 - a)) / max(oa, 1e-4);
        diffuseColor.a = oa;`);
  };
  return m;
}
function setup(scene, renderer) {
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.toneMapping = THREE.NoToneMapping; renderer.toneMappingExposure = TUNE.exposure;
  scene.background = __S.bg = __bgTex();
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(__room(), .006).texture; scene.environmentIntensity = TUNE.env;
  // (blurred only 0.3°: a polished face reflects a ~10° window, so more blur smeared the wall's lit edge into a grey
  // gradient; rough materials read the PMREM's blurred levels anyway)
  // the studio upside down, for the floor's reflection pass (the mirrored world sees it the right way up)
  const flip = __room(); flip.scale.y = -1; flip.updateMatrixWorld(true); __S.envFlip = pm.fromScene(flip, .006).texture;
  scene.add(__S.hemi = new THREE.HemisphereLight(TUNE.sky, TUNE.groundCol, TUNE.hemi));
  const key = __S.key = new THREE.DirectionalLight(TUNE.keyColor, TUNE.key); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.radius = TUNE.shadowSoft; key.shadow.blurSamples = 16; key.shadow.bias = -.0004; key.shadow.normalBias = .02;
  scene.add(key, key.target);
  scene.add(__S.rim = new THREE.DirectionalLight(TUNE.rimColor, TUNE.rim)); scene.add(__S.rim.target);
  const fl = __S.floor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), __grid());
  fl.scale.set(4000 * U, 1, 4000 * U); fl.position.y = .5; fl.userData.flat = true; fl.name = 'floor-grid'; fl.renderOrder = -10; fl.receiveShadow = false; scene.add(fl);
  const sc = __S.catcher = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: '#000000', opacity: 0, depthWrite: false }));
  sc.scale.set(400 * U, 1, 400 * U); sc.position.y = 0; sc.receiveShadow = true; sc.userData.flat = true; sc.name = 'shadow-catcher'; sc.renderOrder = -9; scene.add(sc);
}
const __v = new THREE.Vector3(), __d = new THREE.Vector3();
function __fit(camera) {
  camera.getWorldDirection(__d);
  const tg = camera.userData.target, reach = tg ? camera.position.distanceTo(__v.set(tg[0], tg[1], tg[2])) : 20;
  const aim = __v.copy(camera.position).addScaledVector(__d, reach); aim.y = Math.max(0, aim.y * .5);
  const half = Math.max(5, reach * Math.tan(camera.fov * Math.PI / 360) * (camera.aspect || 1.78) * 1.4);
  const place = (light, yaw, pitch, R) => { const y = yaw * Math.PI / 180, p = pitch * Math.PI / 180; light.position.set(aim.x + Math.sin(y) * Math.cos(p) * R, aim.y + Math.sin(p) * R, aim.z + Math.cos(y) * Math.cos(p) * R); light.target.position.copy(aim); };
  const R = half * 4, k = __S.key, s = k.shadow.camera;
  place(k, TUNE.keyYaw, TUNE.keyPitch, R); place(__S.rim, TUNE.rimYaw, TUNE.rimPitch, R);
  s.left = -half; s.right = half; s.top = half; s.bottom = -half; s.near = R * .05; s.far = R * 2.4; s.updateProjectionMatrix();
  k.shadow.normalBias = half * .0015;
  k.intensity = TUNE.key; __S.rim.intensity = TUNE.rim; __S.hemi.intensity = TUNE.hemi;
  const f = clamp01(LIVE.floor), u = __S.floor.material.userData.u;
  __S.floor.visible = f > .002; __S.catcher.visible = f > .002; __S.catcher.material.opacity = TUNE.shadow * f;
  __S.catcher.position.x = aim.x; __S.catcher.position.z = aim.z;
  if (u) { u.cell.value = Math.max(1, LIVE.cell); u.k.value = TUNE.grid * f; u.fadeR.value = TUNE.fade * Math.max(1, LIVE.cell); u.centre.value.set(aim.x, aim.z); }
}

// ---- the picture: rendered in linear light, what glows blooming, a tone curve that bends only near white, the
// edges falling off ----
const __D = { a: null, at: [0, 0], size: new THREE.Vector2(), finish: null, quad: null, qs: null, bloom: null, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1) };
function __finish() {
  return new THREE.ShaderMaterial({
    uniforms: { tColor: { value: null }, vignette: { value: 0 }, aspect: { value: 1.78 }, expo: { value: 1 }, sh: { value: .82 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform sampler2D tColor; uniform float vignette; uniform float aspect; uniform float expo; uniform float sh; varying vec2 vUv;
      vec3 bend(vec3 c) { vec3 o = c - sh; return mix(c, sh + (1.0 - sh) * (1.0 - exp(-o / max(1.0 - sh, 1e-3))), step(sh, c)); }
      void main() {
        vec3 c = bend(max(texture2D(tColor, vUv).rgb * expo, 0.0));
        vec2 q = (vUv - .5) * vec2(aspect, 1.0);
        c *= 1.0 - vignette * smoothstep(.42, 1.12, length(q));
        gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
        #include <colorspace_fragment>
      }`,
    depthTest: false, depthWrite: false, toneMapped: false,
  });
}
// the floor's reflection: while the floor shows, the world is drawn once more mirrored in it (scaled −1 in y, the
// camera as it is), without the floor, the pictures or the void, at half size; the floor's shader lays that under its
// grid at TUNE.reflect, fading with the grid (the shadow maps are the last frame's: wrong in the mirror, unseen at 20%)
const __mc = new THREE.Color();
function __mirror(renderer, scene, camera, size) {
  const u = __S.floor.material.userData.u; if (!u) return;
  u.rk.value = 0;
  if (!(TUNE.reflect > 0) || !__S.floor.visible) return;
  const rw = Math.max(1, size.x >> 1), rh = Math.max(1, size.y >> 1);
  if (!__D.r || __D.r.width !== rw || __D.r.height !== rh) { __D.r?.dispose(); __D.rh?.dispose(); __D.r = new THREE.WebGLRenderTarget(rw, rh, { type: THREE.HalfFloatType }); __D.rh = new THREE.WebGLRenderTarget(rw, rh); }
  // how far below the floor a mirrored point is (red: 0 at the floor → 1 at TUNE.reflectFade): the reflection fades
  // with it, as a glossy floor's does
  if (!__S.hMat) __S.hMat = new THREE.ShaderMaterial({ uniforms: { F: { value: 1 } }, vertexShader: 'varying float vY; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vY = w.y; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: 'uniform float F; varying float vY; void main() { gl_FragColor = vec4(clamp(-vY / F, 0.0, 1.0), 0.0, 0.0, 1.0); }' });
  __S.hMat.uniforms.F.value = TUNE.reflectFade;
  const hid = []; scene.traverse(o => { if (o.visible && (o === __S.floor || o === __S.catcher || (o.isMesh && o.userData.photo))) { hid.push(o); o.visible = false; } });
  const bg = scene.background, env = scene.environment, au = renderer.shadowMap.autoUpdate, ca = renderer.getClearAlpha(); renderer.getClearColor(__mc);
  // the mirrored world lit by the studio upside down: a face seen from below the floor shows what is above it, so a
  // disc's reflection is its face catching the wall, as on a glossy floor (the falloff with depth keeps it fainter)
  scene.background = null; scene.environment = __S.envFlip || env; renderer.shadowMap.autoUpdate = false; renderer.setClearColor(0x000000, 0);
  scene.scale.y = -1; scene.updateMatrixWorld(true);
  renderer.setRenderTarget(__D.r); renderer.clear(); renderer.render(scene, camera);
  scene.overrideMaterial = __S.hMat; renderer.setRenderTarget(__D.rh); renderer.clear(); renderer.render(scene, camera); scene.overrideMaterial = null;
  scene.scale.y = 1; scene.updateMatrixWorld(true);
  scene.background = bg; scene.environment = env; renderer.shadowMap.autoUpdate = au; renderer.setClearColor(__mc, ca);
  hid.forEach(o => { o.visible = true; });
  u.tRef.value = __D.r.texture; u.tH.value = __D.rh.texture; u.res.value.set(size.x, size.y); u.rk.value = TUNE.reflect * clamp01(LIVE.floor);
}
function render(renderer, scene, camera) {
  HUD.cam = camera;
  scene.traverse(o => { if (o.isMesh && o.userData.photo && !o.material.map) __photoMap(o); });
  const size = renderer.getDrawingBufferSize(__D.size);
  if (!__D.a || __D.at[0] !== size.x || __D.at[1] !== size.y) {
    __D.a?.dispose(); __D.bloom?.dispose?.();
    __D.a = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: 4 });
    __D.bloom = new ADD.UnrealBloomPass(new THREE.Vector2(size.x, size.y), TUNE.bloom, TUNE.bloomRadius, TUNE.bloomAt);
    __D.at = [size.x, size.y];
  }
  if (!__D.quad) { __D.finish = __finish(); __D.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), __D.finish); __D.quad.frustumCulled = false; __D.qs = new THREE.Scene(); __D.qs.add(__D.quad); }
  __fit(camera);
  scene.environmentIntensity = TUNE.env;
  __mirror(renderer, scene, camera, size);
  renderer.setRenderTarget(__D.a); renderer.clear(); renderer.render(scene, camera);
  if (TUNE.bloom > 0) { const b = __D.bloom; b.strength = TUNE.bloom; b.radius = TUNE.bloomRadius; b.threshold = TUNE.bloomAt; b.render(renderer, null, __D.a); }
  const f = __D.finish.uniforms; f.tColor.value = __D.a.texture; f.vignette.value = TUNE.vignette * LIVE.lift; f.aspect.value = size.x / size.y; f.expo.value = TUNE.exposure; f.sh.value = TUNE.shoulder;
  renderer.setRenderTarget(null); renderer.render(__D.qs, __D.cam);
}

// ---- the HUD: drawn by a take's overlay over the picture, in frame px (1600 × 900) ----
const HUD = {
  cam: null, W: 1600, H: 900, M: 96, obj: {},
  FONT: '"Archivo Variable", Archivo, "Arial Narrow", sans-serif',
  col: { cyan: P.cyan, amber: P.amber, old: P.old, white: P.white, heat: P.heat, ice: P.ice, red: P.red },
  soft: { cyan: P.cyanSoft, amber: P.amberSoft, old: P.oldSoft, white: P.cyanSoft, heat: '#FFC2A8', ice: '#CDEFFF', red: P.redSoft },
  fig: { cyan: P.cyanWhite, amber: P.amberSoft, old: P.oldSoft, white: P.white, heat: '#FFD0BC', ice: '#E2F6FF', red: '#FF6A62' },
};
/** a point in the world: [x, y, z] as it is, or {id, p} the point p of node id's object in its own frame (null when
 *  that node has not been drawn yet, or is hidden) */
HUD.P = (p) => {
  if (!p) return null;
  if (Array.isArray(p)) return __v.set(p[0], p[1], p[2]);
  const o = HUD.obj[p.id]; if (!o || !o.visible || !o.parent) return null;
  o.updateWorldMatrix(true, false); const q = p.p || [0, 0, 0]; return o.localToWorld(__v.set(q[0], q[1], q[2]));
};
/** where a point (see HUD.P) shows: [x, y] in frame px, or null behind the camera */
HUD.at = (p) => { if (!HUD.cam || !p) return null; const w = HUD.P(p); if (!w) return null; const v = w.project(HUD.cam); if (v.z > 1 || v.z < -1) return null; return [(v.x + 1) / 2 * HUD.W, (1 - v.y) / 2 * HUD.H]; };
HUD.font = (c, px, w) => { c.font = `${w || 700} ${px}px ${HUD.FONT}`; c.fontStretch = 'semi-condensed'; };   // (setting font resets the stretch)
HUD.width = (c, s, px, w, sp) => { HUD.font(c, px, w); c.letterSpacing = `${sp || 0}px`; const m = c.measureText(s).width; c.letterSpacing = '0px'; return m; };
HUD.text = (c, s, x, y, px, o) => {
  o = o || {}; if (!s || (o.a ?? 1) <= 0) return;
  c.save(); c.globalAlpha *= o.a ?? 1; HUD.font(c, px, o.w); c.letterSpacing = `${o.sp || 0}px`; c.textAlign = o.align || 'left'; c.textBaseline = o.base || 'alphabetic';
  if (o.glow) { c.shadowColor = o.glow; c.shadowBlur = o.blur ?? px * .35; }
  c.fillStyle = o.col || P.white; c.fillText(s, x, y); c.restore();
};
/** a frosted dark-glass box with a thin outline and corner brackets; k 0 → 1 draws it on (outline first, then the fill) */
HUD.glass = (c, x, y, w, h, o) => {
  o = o || {}; const k = o.k ?? 1, a = o.a ?? 1, col = o.col || P.cyan; if (k <= 0 || a <= 0) return;
  c.save(); c.globalAlpha *= a;
  const fillA = clamp01((k - .35) / .65);
  if (fillA > 0) { c.fillStyle = P.glass; c.save(); c.globalAlpha *= fillA; c.fillRect(x, y, w, h); c.fillStyle = P.glassHi; c.fillRect(x + 1, y + 1, w - 2, 1.2); c.restore(); }
  // the outline draws round from the top-left corner
  const per = 2 * (w + h), L = per * clamp01(k / .6);
  c.strokeStyle = col; c.lineWidth = 1.5; c.globalAlpha *= .8; c.beginPath();
  const pts = [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]]; let left = L; c.moveTo(x, y);
  for (let i = 1; i < pts.length && left > 0; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], seg = Math.hypot(bx - ax, by - ay), f = Math.min(1, left / seg); c.lineTo(ax + (bx - ax) * f, ay + (by - ay) * f); left -= seg; }
  c.stroke(); c.globalAlpha /= .8;
  if (k > .5) HUD.brackets(c, x, y, w, h, { col, a: clamp01((k - .5) / .5), arm: o.arm ?? 16, out: 4 });
  c.restore();
};
/** four corner brackets round a box (out: px outside it) */
HUD.brackets = (c, x, y, w, h, o) => {
  o = o || {}; const a = o.a ?? 1, arm = o.arm ?? 16, d = o.out ?? 4, lw = o.lw ?? 2.2; if (a <= 0) return;
  c.save(); c.globalAlpha *= a; c.strokeStyle = o.col || P.cyan; c.lineWidth = lw; c.lineCap = 'square';
  if (o.glow !== false) { c.shadowColor = o.col || P.cyan; c.shadowBlur = 6; }
  const X0 = x - d, Y0 = y - d, X1 = x + w + d, Y1 = y + h + d;
  c.beginPath();
  c.moveTo(X0, Y0 + arm); c.lineTo(X0, Y0); c.lineTo(X0 + arm, Y0);
  c.moveTo(X1 - arm, Y0); c.lineTo(X1, Y0); c.lineTo(X1, Y0 + arm);
  c.moveTo(X1, Y1 - arm); c.lineTo(X1, Y1); c.lineTo(X1 - arm, Y1);
  c.moveTo(X0 + arm, Y1); c.lineTo(X0, Y1); c.lineTo(X0, Y1 - arm);
  c.stroke(); c.restore();
};
/** a leader from a box's edge to a point, ending in a dot; k draws it out from the box */
HUD.leader = (c, from, to, o) => {
  o = o || {}; const k = o.k ?? 1, a = o.a ?? 1; if (!from || !to || k <= 0 || a <= 0) return;
  const ex = from[0] + (to[0] - from[0]) * k, ey = from[1] + (to[1] - from[1]) * k;
  c.save(); c.globalAlpha *= a; c.strokeStyle = o.col || P.cyan; c.lineWidth = 1.6; c.globalAlpha *= .9;
  c.beginPath(); c.moveTo(from[0], from[1]); c.lineTo(ex, ey); c.stroke();
  if (k >= 1) { c.globalAlpha /= .9; c.fillStyle = P.ink; c.beginPath(); c.arc(to[0], to[1], 6.5, 0, Math.PI * 2); c.fill(); c.fillStyle = o.col || P.cyan; c.beginPath(); c.arc(to[0], to[1], 4.2, 0, Math.PI * 2); c.fill(); }
  c.restore();
};
/** the point on a box's edge facing p */
HUD.edge = (x, y, w, h, p) => { const cx = x + w / 2, cy = y + h / 2, dx = p[0] - cx, dy = p[1] - cy; if (!dx && !dy) return [cx, cy]; const s = Math.min(Math.abs((w / 2) / (dx || 1e-9)), Math.abs((h / 2) / (dy || 1e-9))); return [cx + dx * s, cy + dy * s]; };
/** a number as the HUD writes it: thousands with commas, d decimals */
HUD.num = (v, d) => { const s = Math.abs(v).toFixed(d || 0), [i, f] = s.split('.'); return (v < 0 ? '−' : '') + i.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (f ? '.' + f : ''); };
// how far an event has come in (0 → 1 over its draw-on) and out (1 → 0 after t1)
const __inout = (s, e, dur) => { const din = e.din ?? dur ?? .35, dout = e.dout ?? .3; const k = clamp01((s - e.t0) / din); const out = e.t1 == null ? 1 : 1 - clamp01((s - e.t1) / dout); return [k, out]; };
// a word, or a figure that rolls: e.roll [t0, t1, from, to, decimals, 'lin'?] fills "#" in e.text; it eases out unless
// 'lin', which runs it at an even pace like a stopwatch (its last digit turns just before t1)
const __rollK = (e, k) => e.roll[5] === 'lin' ? clamp01(k) : ease(k);
const __figure = (e, s) => { if (!e.roll) return e.text; const [r0, r1, a, b, d] = e.roll, v = a + (b - a) * __rollK(e, (s - r0) / Math.max(.01, r1 - r0)); return e.text.replace('#', HUD.num(s < r0 ? a : v, d)); };
/**
 * The timed HUD events of a take (EV), each with t0 (when it starts to draw on), t1 (when it starts to leave; null: it
 * stays) and a kind:
 *   tag     a name box: name (white caps), value (small caps), col ('cyan' | 'amber' | 'old' | 'red' …), px / vpx
 *           (34 / 24), at [x, y] its top-left in frame px (align 'right' | 'center': x is that side), or near (a
 *           point, see HUD.P) + place ('above' | 'below' | 'left' | 'right' | 'nw' | 'ne', gap px) or off [dx, dy];
 *           to (a point) a leader to it; dock {t0, t1, near, place, gap, to} where it moves to as its object moves;
 *           tv (when the value line appears), vt [[t, text]…] a value that changes (a count rolling up).
 *   figure  a big figure in a glass box (the counter): text with "#" for a rolling number (roll [t0, t1, from, to, d];
 *           it flashes as it locks), unit (small, after it), label (small caps above), at [cx, cy] its centre (anchor
 *           'tr' | 'tl' | 'br': that corner), drop (falls into place), px (its size, 104), col, minW, tt (when the
 *           figure comes after its label), stamp (it slams down at tt), strike (when a slash crosses it out), bar
 *           {of, v, t0, t1} (a time bar on a scale two boxes share).
 *   loupe   a magnifier: spot (two opposite world corners on a picture), src + crop (that spot in the image), box
 *           [x, y, w, h] the inset it grows into (gt: when), label (in a glass strip under the inset).
 *   slot    a goal-note slot: text, at [cx, cy], w, tick (when its box ticks), lit (when it lights), sub [[t, text]].
 *   dim     a dimension line between two world points a, b (or pa, pb in px), label at its middle, off (px, square
 *           to the line), col.
 *   frame   brackets round a world box (corners: four [x, y, z]) or a px rect, col.
 *   label   loose words: text, at [x, y], px, col, align.
 */
HUD.draw = (c, s, EV) => {
  for (const e of EV) {
    if (s < e.t0) continue;
    const [k, out] = __inout(s, e, e.kind === 'figure' ? .3 : .35); if (out <= 0) continue;
    const col = HUD.col[e.col || 'cyan'] || e.col, soft = HUD.soft[e.col || 'cyan'] || P.cyanSoft, fig = HUD.fig[e.col || 'cyan'] || P.cyanWhite;
    c.save(); c.globalAlpha *= out;
    if (e.kind === 'tag') {
      const npx = e.px || 34, vpx = e.vpx || 24, vtext = e.vt ? (e.vt.filter(q => s >= q[0]).pop() || [0, e.value])[1] : e.value;
      const showV = vtext && s >= (e.tv ?? e.t0);
      const w = Math.max(HUD.width(c, e.name || '', npx, 700, .5) + 40, vtext ? HUD.width(c, vtext, vpx, 600, 1.4) + 40 : 0, e.minW || 0), h = (vtext || e.vt) ? npx + vpx + 34 : npx + 28;
      // beside a point (place: above, below, left, right of it, or nw / ne: above it and off to that side, gap px
      // away), or off [dx, dy] from it
      const beside = (near, place, gap, off) => {
        const q = HUD.at(near); if (!q) return null; gap = gap ?? 18;
        if (place === 'above') return [q[0] - w / 2, q[1] - h - gap];
        if (place === 'below') return [q[0] - w / 2, q[1] + gap];
        if (place === 'left') return [q[0] - w - gap, q[1] - h / 2];
        if (place === 'right') return [q[0] + gap, q[1] - h / 2];
        if (place === 'nw') return [q[0] - w - gap, q[1] - h - gap * .5];
        if (place === 'ne') return [q[0] + gap, q[1] - h - gap * .5];
        return [q[0] + (off ? off[0] : 30), q[1] + (off ? off[1] : -h - 30)];
      };
      // dock {t0, t1, near, place, gap, to}: the tag moves from its first place to this one as what it names moves
      const dk = e.dock ? eio((s - e.dock.t0) / Math.max(.01, e.dock.t1 - e.dock.t0)) : 0;
      let x, y;
      if (e.near) {
        let q = beside(e.near, e.place, e.gap, e.off); if (!q) { c.restore(); continue; }
        if (dk > 0) { const q2 = beside(e.dock.near || e.near, e.dock.place, e.dock.gap ?? e.gap, e.dock.off); if (q2) q = [q[0] + (q2[0] - q[0]) * dk, q[1] + (q2[1] - q[1]) * dk]; }
        [x, y] = q;
      }
      else { [x, y] = e.at; if (e.align === 'right') x -= w; else if (e.align === 'center') x -= w / 2; }
      x = Math.max(HUD.M, Math.min(HUD.W - HUD.M - w, x)); y = Math.max(HUD.M, Math.min(HUD.H - HUD.M - h, y));
      let to = e.to ? HUD.at(e.to) : null;
      if (to && dk > 0 && e.dock.to) { const t2 = HUD.at(e.dock.to); if (t2) to = [to[0] + (t2[0] - to[0]) * dk, to[1] + (t2[1] - to[1]) * dk]; }
      if (to) HUD.leader(c, HUD.edge(x, y, w, h, to), to, { k: clamp01((s - e.t0 - .12) / .3), col });
      HUD.glass(c, x, y, w, h, { k, col });
      const ta = clamp01((s - e.t0 - .15) / .25);
      HUD.text(c, e.name, x + 20, y + 14 + npx * .82, npx, { col: P.white, a: ta, sp: .5 });
      if (showV) HUD.text(c, vtext, x + 20, y + 14 + npx + 8 + vpx * .8, vpx, { col: soft, w: 600, sp: 1.4, a: clamp01((s - (e.tv ?? e.t0) - .1) / .25) });
    } else if (e.kind === 'figure') {
      // the box is sized by the figure it lands on, so it holds still while the number rolls; the number stands
      // right-aligned in it, the unit after it. anchor: 'tr' / 'tl' / 'br' puts at on that corner (else its centre);
      // drop: it falls into place as it draws on; minW: its least width (boxes that compare share one); tt: when the
      // figure itself comes (the label comes at t0); bar: a time bar along its foot on a shared scale (bar.of fills
      // the track): with a roll it follows the rolling figure, else it grows to bar.v from bar.t0 to bar.t1
      const px = e.px || 104, text = __figure(e, s), lpx = e.lpx || 28, upx = Math.round(px * .42), bh = e.bar ? 26 : 0;
      const full = e.roll ? e.text.replace('#', HUD.num(e.roll[3], e.roll[4])) : text;
      const tw = HUD.width(c, full, px, 800, 1), uw = e.unit ? HUD.width(c, e.unit, upx, 700, 1) + 14 : 0, lw = e.label ? HUD.width(c, e.label, lpx, 600, 1.6) : 0;
      const w = Math.max(Math.max(tw + uw, lw) + 56, e.minW || 0), h = px * .92 + (e.label ? lpx + 18 : 0) + 30 + bh;
      let x = e.at[0] - w / 2, y = e.at[1] - h / 2;
      if (e.anchor === 'tr') { x = e.at[0] - w; y = e.at[1]; } else if (e.anchor === 'tl') { x = e.at[0]; y = e.at[1]; } else if (e.anchor === 'br') { x = e.at[0] - w; y = e.at[1] - h; }
      if (e.drop) y -= 26 * (1 - ease(k));
      // stamp: the figure slams down at tt (from 1.7× its size in 0.14 s) and the box jolts; a roll's figure flashes
      // as it locks on its value
      const st = e.stamp && s >= (e.tt ?? e.t0) ? s - (e.tt ?? e.t0) : -1;
      if (st >= 0 && st < .35) x += 5 * Math.sin(st * 95) * (1 - st / .35);
      const lock = e.roll && s >= e.roll[1] ? 1 - clamp01((s - e.roll[1]) / .45) : 0;
      HUD.glass(c, x, y, w, h, { k, col, arm: 20 });
      if (lock > 0) { c.save(); c.globalAlpha *= .16 * lock; c.fillStyle = P.white; c.fillRect(x, y, w, h); c.restore(); }
      const ta = clamp01((s - e.t0 - .1) / .2), tf = e.stamp ? (st >= 0 ? 1 : 0) : clamp01((s - (e.tt ?? e.t0) - .1) / .2);
      if (e.label) HUD.text(c, e.label, x + 28, y + 16 + lpx * .8, lpx, { col: soft, w: 600, sp: 1.6, a: ta });
      const by = y + h - 22 - bh + (e.tt != null && !e.stamp ? 12 * (1 - ease(tf)) : 0);
      const sk = st >= 0 ? 1 + .7 * (1 - snap(st / .14)) : 1;
      c.save();
      if (sk !== 1) { const cx = x + 28 + (tw + uw) / 2, cy = by - px * .36; c.translate(cx, cy); c.scale(sk, sk); c.translate(-cx, -cy); c.globalAlpha *= clamp01(st / .06); }
      HUD.text(c, text, x + 28 + tw, by, px, { col: fig, w: 800, sp: 1, a: tf, glow: col, blur: px * (.22 + .6 * lock), align: 'right' });
      if (e.unit) HUD.text(c, e.unit, x + 28 + tw + 14, by, upx, { col: fig, w: 700, sp: 1, a: e.stamp ? tf : clamp01((s - (e.ut ?? e.tt ?? e.t0) - .05) / .2) });
      c.restore();
      // strike: a straight line drawn across the figure's middle at that time, light on a dark halo (a slanted one
      // ran into a leading ">" and read as an arrow)
      if (e.strike != null && s >= e.strike) {
        const sk2 = snap((s - e.strike) / .2), x0 = x + 20, x1 = x + 28 + tw + uw + 8, ym = by - px * .34, xe = x0 + (x1 - x0) * sk2, lw = Math.max(3, px * .05);
        c.save(); c.lineCap = 'round';
        c.strokeStyle = 'rgba(4,8,16,.7)'; c.lineWidth = lw + 6; c.beginPath(); c.moveTo(x0, ym); c.lineTo(xe, ym); c.stroke();
        c.strokeStyle = P[e.col + 'Soft'] || P.white; c.lineWidth = lw; c.shadowColor = col; c.shadowBlur = 10; c.beginPath(); c.moveTo(x0, ym); c.lineTo(xe, ym); c.stroke();
        c.restore();
      }
      if (e.bar && ta > 0) {
        const L = w - 56, bx = x + 28, yb = y + h - 24, b = e.bar;
        let f;
        if (e.roll) { const [r0, r1, a0, a1] = e.roll; f = (s < r0 ? a0 : a0 + (a1 - a0) * __rollK(e, (s - r0) / Math.max(.01, r1 - r0))) / b.of; }
        else { const b0 = b.t0 ?? e.t0, b1 = b.t1 ?? b0 + .6; f = (b.v / b.of) * eio((s - b0) / Math.max(.01, b1 - b0)); }
        f = clamp01(f);
        c.save(); c.globalAlpha *= ta; c.fillStyle = col;
        c.save(); c.globalAlpha *= .25; c.fillRect(bx, yb + 1, L, 2); c.restore();
        if (f > 0) { c.shadowColor = col; c.shadowBlur = 8; c.fillRect(bx, yb - 2, Math.max(4, L * f), 8); }
        c.restore();
      }
    } else if (e.kind === 'slot') {
      const w = e.w || 340, h = 74, x = e.at[0] - w / 2, y = e.at[1] - h / 2, lit = e.lit != null && s >= e.lit, ticked = e.tick != null && s >= e.tick;
      HUD.glass(c, x, y, w, h, { k, col: lit ? P.cyan : P.cyanSoft, arm: 12 });
      const bx = x + 18, by = y + h / 2 - 15, ta = clamp01((s - e.t0 - .12) / .25);
      c.save(); c.globalAlpha *= ta; c.strokeStyle = lit ? P.cyan : P.old; c.lineWidth = 2; c.strokeRect(bx, by, 30, 30);
      if (ticked) { const tk = clamp01((s - e.tick) / .3); c.strokeStyle = P.cyan; c.lineWidth = 4; c.lineCap = 'round'; c.lineJoin = 'round'; c.shadowColor = P.cyan; c.shadowBlur = 8; c.beginPath(); c.moveTo(bx + 6, by + 16); const m1 = clamp01(tk / .4), m2 = clamp01((tk - .4) / .6); c.lineTo(bx + 6 + 7 * m1, by + 16 + 7 * m1); if (m2 > 0) c.lineTo(bx + 13 + 12 * m2, by + 23 - 17 * m2); c.stroke(); }
      c.restore();
      const sub = e.sub ? (e.sub.filter(q => s >= q[0]).pop() || [0, ''])[1] : '';
      HUD.text(c, e.text, bx + 46, y + (sub ? 34 : 47), sub ? 28 : 30, { col: lit ? P.white : P.oldSoft, a: ta, sp: .6 });
      if (sub) HUD.text(c, sub, bx + 46, y + 60, 20, { col: P.cyanSoft, w: 600, sp: 1.4, a: ta });
    } else if (e.kind === 'dim') {
      const a = e.pa || HUD.at(e.a), b = e.pb || HUD.at(e.b); if (!a || !b) { c.restore(); continue; }
      const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, off = e.off ?? -28;
      const A = [a[0] + nx * off, a[1] + ny * off], B = [b[0] + nx * off, b[1] + ny * off], kk = ease(k), mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2;
      c.save(); c.strokeStyle = col; c.lineWidth = 2; c.shadowColor = col; c.shadowBlur = 5;
      c.beginPath(); c.moveTo(mx - (mx - A[0]) * kk, my - (my - A[1]) * kk); c.lineTo(mx + (B[0] - mx) * kk, my + (B[1] - my) * kk); c.stroke();
      if (kk > .98) { for (const [px, py] of [A, B]) { c.beginPath(); c.moveTo(px - nx * 12, py - ny * 12); c.lineTo(px + nx * 12, py + ny * 12); c.stroke(); } }
      c.restore();
      // the label stands beyond the line, away from what it measures
      const lp = e.lpx || 38, lo = Math.sign(off || -1) * (lp * .75 + 10);
      if (e.label) HUD.text(c, e.label, mx + nx * lo, my + ny * lo + lp * .36, lp, { col: fig, w: 800, align: 'center', a: clamp01((k - .5) / .5), glow: col, blur: 8 });
    } else if (e.kind === 'frame') {
      let r = e.rect;
      if (e.corners) { const q = e.corners.map(HUD.at).filter(Boolean); if (q.length < 2) { c.restore(); continue; } const xs = q.map(p => p[0]), ys = q.map(p => p[1]); r = [Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)]; }
      HUD.brackets(c, r[0], r[1], r[2], r[3], { col, a: k, arm: e.arm ?? 28, out: e.out ?? 8 });
    } else if (e.kind === 'label') {
      HUD.text(c, e.text, e.at[0], e.at[1], e.px || 26, { col: e.white ? P.white : soft, w: e.w || 700, align: e.align || 'center', a: k, sp: 1.2 });
    } else if (e.kind === 'loupe') {
      // brackets round a spot of a picture (spot: two opposite corners, see HUD.P), then an inset grows out of it to
      // box [x, y, w, h] showing that spot of the board's picture src at its own pixels (crop [u0, v0, u1, v1] of the
      // image, v down: keep it the box's shape), joined to the spot corner to corner
      const A = HUD.at(e.spot[0]), B = HUD.at(e.spot[1]); if (!A || !B) { c.restore(); continue; }
      const sx = Math.min(A[0], B[0]), sy = Math.min(A[1], B[1]), sw = Math.max(2, Math.abs(B[0] - A[0])), sh = Math.max(2, Math.abs(B[1] - A[1]));
      HUD.brackets(c, sx, sy, sw, sh, { col, a: k, arm: Math.max(6, Math.min(14, sw / 3)), out: 3, lw: 2 });
      const it = (globalThis.__ASSETS || {})[e.src], g = ease(clamp01((s - (e.gt ?? e.t0 + .25)) / .4));
      if (it && it.img && g > 0) {
        const [bx, by, bw, bhh] = e.box, ix = sx + (bx - sx) * g, iy = sy + (by - sy) * g, iw = sw + (bw - sw) * g, ih = sh + (bhh - sh) * g;
        c.save(); c.strokeStyle = col; c.lineWidth = 1.3; c.globalAlpha *= .7; c.beginPath();
        for (const [px0, py0, px1, py1] of [[sx, sy, ix, iy], [sx + sw, sy, ix + iw, iy], [sx, sy + sh, ix, iy + ih], [sx + sw, sy + sh, ix + iw, iy + ih]]) { c.moveTo(px0, py0); c.lineTo(px1, py1); }
        c.stroke(); c.restore();
        const [u0, v0, u1, v1] = e.crop, IW = it.w || it.img.width, IH = it.h || it.img.height;
        c.save(); c.beginPath(); c.rect(ix, iy, iw, ih); c.clip(); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
        c.drawImage(it.img, u0 * IW, v0 * IH, (u1 - u0) * IW, (v1 - v0) * IH, ix, iy, iw, ih); c.restore();
        c.save(); c.strokeStyle = col; c.lineWidth = 1.5; c.globalAlpha *= .9; c.strokeRect(ix, iy, iw, ih); c.restore();
        HUD.brackets(c, ix, iy, iw, ih, { col, a: g, arm: 22, out: 6 });
        // its label in a glass strip under it
        if (e.label && g > .7) {
          const la = clamp01((g - .7) / .3), lp = e.lpx || 25, lh = lp + 22;
          HUD.glass(c, ix, iy + ih + 10, iw, lh, { k: la, col, arm: 10 });
          HUD.text(c, e.label, ix + iw / 2, iy + ih + 10 + lh / 2 + lp * .36, lp, { col: P.white, w: 700, sp: 1.2, align: 'center', a: la });
        }
      }
    }
    c.restore();
  }
};
