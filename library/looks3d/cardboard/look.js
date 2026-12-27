/* RECIPE — Cardboard (3D)
   An architect's cardboard model city on a table in a warm studio (the rent-vs-buy look, picked 2026-12-13:
   docs/sandbox/rent-vs-buy/look-reference.jpg). Everything is grey-beige card with a fibre texture: houses are hollow
   shells with real window openings and a lit card inside, streets and lots are thin card, trees are flat cut-outs.
   The only colour is light from inside: amber (P.amber) = an owner, cool blue (P.blue) = a renter, a dim ember
   (P.ember) = an owner who owes more than the house is worth, no light and grey card = the home was lost. Brightness =
   net worth against the pair's start. Numbers live on cardboard plates standing on the table, printed in dark ink.
   Units: 1 unit = 1 mm of the model (a house is 100 wide); y is up, the table is y = 0.
   Blender: parts name what moves (o.name); houses are plain meshes (no instancing) so the round trip keys each one.
   Three.js add-ons come as ADD. */
const P = {
  wall: '#ddd0be', wallRent: '#d8d6d2', wallUnder: '#c6bdb2', wallDark: '#9a948c', table: '#c4b5a0', street: '#dfd3c2', lot: '#e2d7c6',
  backdrop: '#6d5c50', bg: '#463a32', plate: '#e8dcc6', ink: '#3e2c1f', inkSoft: '#7a6654', cut: '#3b2c21', tree: '#b9a189',
  amber: '#ffa94d', ember: '#8f4a22', blue: '#5c9ee0', door: '#33251b', glass: '#eef3f5',
};
// TUNE: light (key, rim, hemi, exposure), the window glow (glow: how bright a full window is, bloom), the finish
// (vignette, grain), ao.
const TUNE = {
  exposure: 1.12, key: 1.7, keyColor: '#fff0de', keyYaw: -40, keyPitch: 48, rim: 1.1, rimColor: '#ffe9d2', hemi: .5, sky: '#f1e9df', ground: '#5a4b3f',
  shadowSoft: 6, glow: 1.7, glowBase: .75, bloom: .7, bloomRadius: .55, bloomThreshold: 1.0, vignette: .3, grain: .016, ao: .85, aoRadius: 45,
};

function rng(seed) { let a = seed | 0; return () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function ease(k) { const e = Math.max(0, Math.min(1, k)); return 1 - Math.pow(1 - e, 3); }
function eio(k) { const e = Math.max(0, Math.min(1, k)); return e < .5 ? 4 * e * e * e : 1 - Math.pow(-2 * e + 2, 3) / 2; }
function smooth(k) { const e = Math.max(0, Math.min(1, k)); return e * e * (3 - 2 * e); }
function named(o, name) { o.name = name; return o; }
const k$ = v => `${v < 0 ? '−' : ''}$${Math.abs(v) >= 1e6 ? `${(Math.abs(v) / 1e6).toFixed(2)}M` : `${Math.round(Math.abs(v) / 1000).toLocaleString('en-US')}K`}`;

// ---- cardboard: one procedural fibre texture, the same paper in every tint ----
const __tex = {};
function __cardTex(kind) {
  if (__tex[kind]) return __tex[kind];
  const R = rng(kind === 'bump' ? 7 : 20261213), size = kind === 'bump' ? 256 : 512, rough = kind === 'bump' ? 1.6 : 1;
  const cv = document.createElement('canvas'); cv.width = cv.height = size; const g = cv.getContext('2d');
  g.fillStyle = '#d2d2d2'; g.fillRect(0, 0, size, size);
  const img = g.getImageData(0, 0, size, size), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const n = (R() - .5) * 30 * rough; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  g.putImageData(img, 0, 0);
  for (let k = 0; k < 900 * rough; k++) {
    const x = R() * size, y = R() * size, l = 3 + R() * 14, a = R() * Math.PI;
    g.strokeStyle = R() < .5 ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.09)'; g.lineWidth = .6 + R();
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  for (let k = 0; k < 60; k++) { g.fillStyle = `rgba(90,75,60,${.03 + R() * .04})`; g.beginPath(); g.arc(R() * size, R() * size, 4 + R() * 18, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = kind === 'bump' ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = 8;
  return __tex[kind] = t;
}
const __mats = new Map();
// a card material: color, and how many times the fibre repeats per 100 mm
function card(color, repeat = 1) {
  const key = `${color}|${repeat}`; if (__mats.has(key)) return __mats.get(key);
  const map = __cardTex('map').clone(), bump = __cardTex('bump').clone(); map.repeat.set(repeat / 100, repeat / 100); bump.repeat.set(repeat / 100, repeat / 100); map.needsUpdate = bump.needsUpdate = true;
  const m = new THREE.MeshStandardMaterial({ color, map, bumpMap: bump, bumpScale: .6, roughness: .97, metalness: 0 });
  __mats.set(key, m); return m;
}
function inkMat() { return __mats.get('ink') ?? (__mats.set('ink', new THREE.MeshStandardMaterial({ color: P.ink, roughness: .8 })), __mats.get('ink')); }
const ni = g => (g.index ? g.toNonIndexed() : g);
// world-space UVs (mm) for a geometry, so the fibre is the same size on every face
function boxUV(g) {
  g = ni(g); g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)); const [u, v] = ax >= ay && ax >= az ? [p.getZ(i), p.getY(i)] : ay >= az ? [p.getX(i), p.getZ(i)] : [p.getX(i), p.getY(i)]; uv[2 * i] = u; uv[2 * i + 1] = v; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}
function merge(parts) { return boxUV(ADD.mergeGeometries ? ADD.mergeGeometries(parts.map(ni)) : __merge(parts.map(ni))); }
function __merge(gs) {
  const pos = [], nor = []; for (const g of gs) { g.computeVertexNormals(); pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return out;
}
function box(w, h, d, x, y, z) { const b = new THREE.BoxGeometry(w, h, d); b.translate(x || 0, y || 0, z || 0); return b; }

// ---- a house (100 wide, 90 deep, walls 82, roof peak 42 above): hollow, real openings, a lit card inside ----
const HOUSE = { W: 100, D: 90, WALL: 82, PEAK: 42, T: 4, INSET: 20,
  windows: [{ x: 0, y: 95, w: 26, h: 22 }, { x: -18, y: 40, w: 42, h: 34, cross: true }, { x: 25, y: 64, w: 16, h: 16 }], door: { x: 25, y: 19.5, w: 17, h: 36 } };
const __geo = {};
function __pent() { const { W, WALL, PEAK } = HOUSE; return new THREE.Shape([new THREE.Vector2(-W / 2, 0), new THREE.Vector2(W / 2, 0), new THREE.Vector2(W / 2, WALL), new THREE.Vector2(0, WALL + PEAK), new THREE.Vector2(-W / 2, WALL)]); }
const __rect = (x, y, w, h) => new THREE.Path([new THREE.Vector2(x - w / 2, y - h / 2), new THREE.Vector2(x - w / 2, y + h / 2), new THREE.Vector2(x + w / 2, y + h / 2), new THREE.Vector2(x + w / 2, y - h / 2)]);
function houseGeo() {
  if (__geo.house) return __geo.house;
  const { W, D, WALL, PEAK, T, windows, door } = HOUSE, parts = [];
  const front = __pent(); for (const w of windows) front.holes.push(__rect(w.x, w.y, w.w, w.h)); front.holes.push(__rect(door.x, door.y, door.w, door.h));
  const fg = new THREE.ExtrudeGeometry(front, { depth: T, bevelEnabled: false }); fg.translate(0, 0, D / 2 - T); parts.push(fg);
  const bg = new THREE.ExtrudeGeometry(__pent(), { depth: T, bevelEnabled: false }); bg.translate(0, 0, -D / 2); parts.push(bg);
  for (const s of [-1, 1]) parts.push(box(T, WALL, D, s * (W / 2 - T / 2), WALL / 2, 0));
  parts.push(box(W, T, D, 0, T / 2, 0));                                                       // a floor, so no light leaks under
  const run = W / 2 + 7, drop = PEAK + 6, slope = Math.hypot(run, drop), ang = Math.atan2(drop, run);
  for (const s of [-1, 1]) { const slab = new THREE.BoxGeometry(slope, 3.5, D + 12); slab.rotateZ(-s * ang); slab.translate(s * run / 2, WALL + PEAK - drop / 2 + 2.4, 0); parts.push(slab); }
  for (const w of windows) { parts.push(box(w.w + 6, 2.4, 5, w.x, w.y - w.h / 2 - 1.2, D / 2 + 1.5)); if (w.cross) { parts.push(box(2, w.h, 2, w.x, w.y, D / 2 - T / 2)); parts.push(box(w.w, 2, 2, w.x, w.y + w.h * .18, D / 2 - T / 2)); } }
  parts.push(box(30, 3.5, 14, door.x, 1.75, D / 2 + 7));
  return __geo.house = merge(parts);
}
function glowGeo() {
  if (__geo.glow) return __geo.glow;
  const { W, D, WALL, PEAK, INSET } = HOUSE, g = new THREE.ShapeGeometry(__pent()); g.scale(.9, .95, 1); g.translate(0, 2, D / 2 - INSET);
  const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / W + .5, p.getY(i) / (WALL + PEAK));
  return __geo.glow = g;
}
function doorGeo() { if (__geo.door) return __geo.door; const { D, T, door } = HOUSE, g = new THREE.PlaneGeometry(door.w, door.h); g.translate(door.x, door.y, D / 2 - T * .7); return __geo.door = g; }
function lotGeo() { if (__geo.lot) return __geo.lot; return __geo.lot = boxUV(box(HOUSE.W + 20, 3, HOUSE.D + 30, 0, 1.5, 5)); }
function __glowTex() {
  if (__tex.glow) return __tex.glow;
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d');
  g.fillStyle = '#8a8a8a'; g.fillRect(0, 0, 128, 128);
  for (const [x, y, r] of [[41, 87, 60], [64, 30, 34], [96, 62, 28]]) { const gr = g.createRadialGradient(x, y, 2, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }
  g.fillStyle = 'rgba(30,30,30,0.45)'; g.fillRect(0, 106, 128, 22);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return __tex.glow = t;
}
function __poolTex() {
  if (__tex.pool) return __tex.pool;
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return __tex.pool = new THREE.CanvasTexture(cv);
}
// The colour a window's light takes: state 1 owner, 2 renter, 4 buyer renting between homes, 6 owner under water,
// 0 / 3 / 5 none; bright 0–255 = net worth against the start.
const __c = new THREE.Color();
function lightOf(state, bright, out) {
  out = out || __c;
  if (state === 0 || state === 3 || state === 5) return out.setRGB(0, 0, 0);
  if (state === 6) return out.set(P.ember).multiplyScalar(.55);
  return out.set(state === 2 || state === 4 ? P.blue : P.amber).multiplyScalar(TUNE.glowBase + TUNE.glow * Math.pow((bright ?? 128) / 255, 1.2));
}
// One house as plain meshes: shell (wall card), glow (the lit card inside), door, light pool on the street.
// h.set(state, bright, rise) updates it; tenure 'rent' tints the card a little cooler.
function house(tenure, o = {}) {
  const g = new THREE.Group();
  const wall = new THREE.MeshStandardMaterial().copy(card(tenure === 'rent' ? P.wallRent : P.wall, 1)); wall.userData.cardboard = true;
  const shell = named(new THREE.Mesh(houseGeo(), wall), 'shell'); shell.castShadow = shell.receiveShadow = true;
  const glowM = new THREE.MeshBasicMaterial({ color: '#000000', map: __glowTex() }), glow = named(new THREE.Mesh(glowGeo(), glowM), 'glow');
  const doorM = new THREE.MeshBasicMaterial({ color: P.door }), door = named(new THREE.Mesh(doorGeo(), doorM), 'door');
  const body = named(new THREE.Group(), 'body'); body.add(shell, glow, door); g.add(body);
  let pool = null;
  if (o.pool !== false) {
    const pg = new THREE.PlaneGeometry(170, 150); pg.rotateX(-Math.PI / 2); pg.translate(-5, 3.6, HOUSE.D / 2 + 55);
    const pm = new THREE.MeshBasicMaterial({ map: __poolTex(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, color: '#000000' });
    pool = named(new THREE.Mesh(pg, pm), 'pool'); pool.userData.add = true; g.add(pool);
  }
  const base = new THREE.Color(tenure === 'rent' ? P.wallRent : P.wall), under = new THREE.Color(P.wallUnder), dark = new THREE.Color(P.wallDark);
  let last = '';
  g.userData.set = (state, bright, rise = 1) => {
    const key = `${state}|${bright}|${rise.toFixed(3)}`; if (key === last) return; last = key;
    body.scale.set(1, Math.max(.0001, rise), 1); body.visible = rise > .001;
    wall.color.copy(state === 0 ? dark : state === 6 ? under : base);
    lightOf(state, bright, glowM.color);
    doorM.color.set(state === 4 ? P.amber : state === 0 ? '#000000' : P.door); if (state === 4) doorM.color.multiplyScalar(1.8);
    if (pool) { lightOf(state, bright, pm_c); pool.material.color.copy(pm_c).multiplyScalar(.3 * rise); pool.visible = rise > .001 && state !== 0; }
  };
  return g;
}
const pm_c = new THREE.Color();
function lot() { const m = new THREE.Mesh(lotGeo(), card(P.lot, 1)); m.receiveShadow = true; return m; }
function treeGeo() {
  if (__geo.tree) return __geo.tree;
  const trunk = box(5, 50, 3, 0, 25, 0), crown = new THREE.CylinderGeometry(28, 28, 3, 24); crown.rotateX(Math.PI / 2); crown.translate(0, 72, 0);
  return __geo.tree = merge([trunk, crown]);
}
function tree(s = 1) { const m = new THREE.Mesh(treeGeo(), card(P.tree, .5)); m.scale.setScalar(s); m.castShadow = true; return m; }

// ---- cardboard plates with printed text: plate(w, h, lines) → mesh; mesh.userData.text(lines) reprints ----
const FONT = '"Avenir Next", "Helvetica Neue", Arial, sans-serif';
function __fit(g, text, weight, px, x, y, maxW) { g.font = `${weight} ${px}px ${FONT}`; const w = g.measureText(text).width; if (w > maxW) g.font = `${weight} ${px * maxW / w}px ${FONT}`; g.fillText(text, x, y); }
// lines: [big], [big, small], [head, line, line] or four even lines; o: {depth, foot (a bent-back foot so it stands), dark (ink on a darker card)}
function plate(w, h, lines, o = {}) {
  const cv = document.createElement('canvas'); cv.width = Math.round(512 * w / h); cv.height = 512; const g = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const face = new THREE.MeshStandardMaterial({ map: tex, roughness: .95 }), side = card(P.plate, 1);
  const m = named(new THREE.Mesh(new THREE.BoxGeometry(w, h, o.depth ?? 3), [side, side, side, side, face, side]), o.name ?? 'plate'); m.castShadow = m.receiveShadow = true;
  let last = null, st = { bg: o.bg ?? 'rgba(238,225,204,0.86)', ink: o.ink ?? P.ink };
  // userData.style(bg, ink): reprint on another card (a red UNDERWATER plate)
  m.userData.style = (bg, ink) => { if (bg === st.bg && ink === st.ink) return; st = { bg, ink }; const L = last && JSON.parse(last); last = null; if (L) m.userData.text(L); };
  m.userData.text = (L) => {
    const key = JSON.stringify(L); if (key === last) return; last = key;
    g.drawImage(__cardTex('map').image, 0, 0, cv.width, cv.height); g.fillStyle = st.bg; g.fillRect(0, 0, cv.width, cv.height);
    g.fillStyle = st.ink; g.textAlign = 'center'; g.textBaseline = 'middle';
    const [a, b, c] = L; if (L.length > 3) { const n = L.length, hh = .9 / n; L.forEach((x, i) => __fit(g, x, 500, i ? 112 : 124, cv.width / 2, cv.height * (.07 + hh * (i + .5)), cv.width * .9)); }
    else if (c) { __fit(g, a, 500, 150, cv.width / 2, cv.height * .21, cv.width * .88); __fit(g, b, 500, 128, cv.width / 2, cv.height * .52, cv.width * .9); __fit(g, c, 500, 128, cv.width / 2, cv.height * .8, cv.width * .9); }
    else if (b) { __fit(g, a, 500, 250, cv.width / 2, cv.height * .34, cv.width * .88); __fit(g, b, 400, 170, cv.width / 2, cv.height * .76, cv.width * .88); }
    else if (a) __fit(g, a, 500, 300, cv.width / 2, cv.height / 2, cv.width * .88);
    tex.needsUpdate = true;
  };
  m.userData.text(lines);
  return m;
}
// a plate standing on the table on its lower edge, leaning back `lean` radians: a group with its foot at y = 0
function standing(w, h, lines, lean = .12, o = {}) {
  const g = new THREE.Group(), p = plate(w, h, lines, o); p.position.set(0, h / 2 * Math.cos(lean), -h / 2 * Math.sin(lean)); p.rotation.x = -lean; g.add(p);
  const foot = new THREE.Mesh(box(w * .9, 3, h * .3, 0, 1.5, -h * .3), card(P.plate, 1)); foot.castShadow = true; g.add(foot);
  g.userData.text = p.userData.text; g.userData.style = p.userData.style; g.userData.plate = p; return g;
}

// ---- the studio ----
// STAGE: what a stage part (cut 3) sets each frame: key / rim / hemi multipliers, the key's colour, the background.
// (one object for the page: each part is compiled with its own copy of the look, so it lives on globalThis)
const STAGE = (globalThis.__cardboardStage ??= { key: 1, rim: 1, hemi: 1, keyColor: null, bg: null, exposure: 1 });
const __S = { key: null, rim: null, hemi: null, comp: null, size: [0, 0] };
function setup(scene, renderer) {
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = TUNE.exposure;
  scene.background = new THREE.Color(P.bg);
  scene.add(__S.hemi = new THREE.HemisphereLight(TUNE.sky, TUNE.ground, TUNE.hemi));
  const key = __S.key = new THREE.DirectionalLight(TUNE.keyColor, TUNE.key); key.castShadow = true;
  key.shadow.mapSize.set(4096, 4096); key.shadow.bias = -.0004; key.shadow.normalBias = 2; key.shadow.radius = TUNE.shadowSoft;
  scene.add(key, key.target);
  const rim = __S.rim = new THREE.DirectionalLight(TUNE.rimColor, TUNE.rim); scene.add(rim, rim.target);
}
const __v = new THREE.Vector3(), __d = new THREE.Vector3();
function __aim(camera) {
  camera.getWorldDirection(__d);
  const t = __d.y < -.05 ? -camera.position.y / __d.y : 2000, aim = __v.copy(camera.position).addScaledVector(__d, Math.min(t, 20000));
  const half = Math.max(300, Math.min(9000, t * Math.tan((camera.fov || 30) * Math.PI / 360) * 2.2));
  const y = TUNE.keyYaw * Math.PI / 180, p = TUNE.keyPitch * Math.PI / 180, R = half * 3;
  const k = __S.key, s = k.shadow.camera;
  k.position.set(aim.x + Math.sin(y) * Math.cos(p) * R, aim.y + Math.sin(p) * R, aim.z + Math.cos(y) * Math.cos(p) * R); k.target.position.copy(aim);
  s.left = -half; s.right = half; s.top = half; s.bottom = -half; s.near = R * .2; s.far = R * 2.2; s.updateProjectionMatrix();
  k.intensity = TUNE.key * STAGE.key; k.color.set(STAGE.keyColor ?? TUNE.keyColor); k.shadow.radius = TUNE.shadowSoft; k.shadow.normalBias = Math.max(.5, half / 600);
  __S.rim.position.set(aim.x + R * .5, aim.y + R * .35, aim.z - R * .6); __S.rim.target.position.copy(aim); __S.rim.intensity = TUNE.rim * STAGE.rim;
  return half;
}
function render(renderer, scene, camera) {
  const half = __aim(camera);
  __S.hemi.intensity = TUNE.hemi * STAGE.hemi; renderer.toneMappingExposure = TUNE.exposure * STAGE.exposure;
  if (STAGE.bg) { if (scene.background?.isColor) scene.background.set(STAGE.bg); else scene.background = new THREE.Color(STAGE.bg); }
  const size = renderer.getSize(new THREE.Vector2());
  if (!__S.comp || __S.size[0] !== size.x || __S.size[1] !== size.y) {
    __S.comp?.dispose?.();
    const c = __S.comp = new ADD.EffectComposer(renderer); c.setPixelRatio(1); c.setSize(size.x, size.y);
    c.addPass(__S.rp = new ADD.RenderPass(scene, camera));
    c.addPass(__S.ao = new ADD.GTAOPass(scene, camera, size.x, size.y));
    c.addPass(__S.bloom = new ADD.UnrealBloomPass(new THREE.Vector2(size.x, size.y), TUNE.bloom, TUNE.bloomRadius, TUNE.bloomThreshold));
    c.addPass(__S.fin = new ADD.ShaderPass({
      uniforms: { tDiffuse: { value: null }, uV: { value: TUNE.vignette }, uG: { value: TUNE.grain }, uT: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform sampler2D tDiffuse; uniform float uV, uG, uT; varying vec2 vUv;
        float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + uT) * 43758.5453); }
        void main(){ vec4 c = texture2D(tDiffuse, vUv); vec2 d = vUv - 0.5; float v = smoothstep(0.95, 0.3, length(d * vec2(1.0, 0.8)));
          c.rgb *= mix(1.0 - uV, 1.0, v); c.rgb += (h(vUv * 1000.0) - 0.5) * uG; gl_FragColor = c; }`,
    }));
    c.addPass(new ADD.OutputPass());
    __S.size = [size.x, size.y];
  }
  __S.rp.camera = camera; __S.ao.camera = camera;
  const r = Math.max(4, Math.min(TUNE.aoRadius * 4, TUNE.aoRadius * half / 600));
  __S.ao.updateGtaoMaterial({ radius: r, distanceExponent: 1.4, thickness: r * 1.4, scale: 1.0, samples: 16 }); __S.ao.blendIntensity = TUNE.ao;
  __S.bloom.strength = TUNE.bloom; __S.fin.uniforms.uV.value = TUNE.vignette; __S.fin.uniforms.uG.value = TUNE.grain; __S.fin.uniforms.uT.value = (__S.fin.uniforms.uT.value + .37) % 100;
  __S.comp.render();
}
