/* RECIPE — Optical Daylight (3D): the look of the e-learning showcases' lessons (showcases/photography/design-system.md).
   A calm daylight studio: an endless cool-white sweep, one large soft key from the upper left, a cool fill, a room's
   reflections and soft contact shadows (the design's rgba(30, 41, 59, .14)), never a harsh black. Hardware is matte
   charcoal and anodized slate with cyan glass glints (P.charcoal, P.slate, P.glint); the interface's colours stay in
   the interface, the world only shows what the lesson is about.
   Units: 1 unit = 1 mm; y is up, the floor is y = 0 and things rest on it.
   FX: the picture as a whole, set by a part from its channels (lensfx): blur 0 (sharp) … 1 (the most): a depth of
   field round what the camera looks at, or `focus` mm from the camera when above 0; exposure, a multiplier.
   Three.js add-ons come as ADD (RoundedBoxGeometry, RoomEnvironment, EffectComposer, RenderPass, BokehPass, OutputPass…);
   models and pictures as MODELS (load, texture), paths relative to the lesson's asset folder. */
const P = {
  // the interface's tokens, for the rare world part that shows one (a lit index mark)
  canvas: '#E8EEF2', surface: '#FFFFFF', subtle: '#F4F7FA', border: '#D9E2EC', ink: '#1E293B', inkSoft: '#52606D',
  teal: '#3B9AA9', mint: '#57B192', amber: '#EC9F5E', coral: '#E58074', blue: '#7E97BF',
  // optical hardware
  charcoal: '#2B323B', slate: '#454F5B', glint: '#64D2C6', black: '#14181D', rubber: '#1B2026', chrome: '#C9CED4',
  engrave: '#E8EEF2', light: '#F3FFFD',
};
// TUNE: exposure; key (strength), keyYaw/keyPitch (where it comes from), fill, hemi, env (the room's reflections);
// shadow (how dark the floor's shadow is), shadowSoft (its blur).
const TUNE = { exposure: 1, key: 2.3, keyYaw: -44, keyPitch: 56, fill: .55, hemi: .85, env: .9, shadow: .16, shadowSoft: 22 };
const FX = { on: false, blur: 0, focus: 0, exposure: 1, maxblur: .015, strength: 2.2e-5 };

// ---- materials, each made once ----
const __mats = new Map();
function mat(col, o) {
  o = o || {};
  const key = col + JSON.stringify(o);
  if (!__mats.has(key)) __mats.set(key, new THREE.MeshStandardMaterial({ color: col, roughness: o.rough ?? .6, metalness: o.metal ?? 0, envMapIntensity: o.env ?? .7, side: o.side ?? THREE.FrontSide, ...(o.transparent && { transparent: true, opacity: o.opacity ?? 1, depthWrite: o.depthWrite ?? true }) }));
  return __mats.get(key);
}
const metal = (col, rough) => mat(col, { metal: .8, rough: rough ?? .34, env: 1 });

// ---- shapes ----
// a solid turned round the z axis (a lens's axis): its profile [[r, z], …] in mm, both sides drawn
function turned(profile, material, seg) {
  const g = new THREE.LatheGeometry(profile.map(([r, z]) => new THREE.Vector2(r, z)), seg ?? 128);
  g.rotateX(Math.PI / 2);
  const m = new THREE.Mesh(g, material); m.castShadow = true; m.receiveShadow = true;
  return m;
}
// a ring of a turned part as a band: r0 inside, r1 outside, from z0 to z1, its outer edges bevelled b
function band(r0, r1, z0, z1, material, b) {
  b = b ?? .8;
  return turned([[r0, z0], [r1 - b, z0], [r1, z0 + b], [r1, z1 - b], [r1 - b, z1], [r0, z1], [r0, z0]], material);
}
function rbox(w, h, d, material, r) {
  const g = new ADD.RoundedBoxGeometry(w, h, d, 3, Math.max(.01, Math.min(r ?? Math.min(w, h, d) * .15, w / 2 - .01, h / 2 - .01, d / 2 - .01)));
  const m = new THREE.Mesh(g, material); m.castShadow = true; m.receiveShadow = true;
  return m;
}
function named(o, name) { o.name = name; o.userData.part = name; return o; }
// a canvas texture, drawn in px
function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
// a picture by id (the lesson's assets, loaded before the stage draws): {img, w, h} or null
const asset = (id) => (globalThis.__ASSETS || {})[id] || null;
// a soft dark ellipse lying on the floor under a thing: its contact shadow (w across x, d along z)
function contact(w, d, strength) {
  const t = canvasTexture(256, 256, (x) => {
    const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, `rgba(30, 41, 59, ${strength ?? .14})`); g.addColorStop(.55, `rgba(30, 41, 59, ${(strength ?? .14) * .45})`); g.addColorStop(1, 'rgba(30, 41, 59, 0)');
    x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = .2; m.userData.flat = true; m.renderOrder = -1;
  return m;
}

// ---- the studio ----
const __S = { key: null, fill: null, hemi: null, floor: null, comp: null, rp: null, bokeh: null, size: [0, 0] };
function __sweep() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 576;
  const x = c.getContext('2d'), g = x.createRadialGradient(512, 230, 0, 512, 300, 720);
  g.addColorStop(0, '#FBFCFD'); g.addColorStop(.55, P.subtle); g.addColorStop(1, '#E3E9EE');
  x.fillStyle = g; x.fillRect(0, 0, 1024, 576);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function setup(scene, renderer) {
  renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = TUNE.exposure;
  scene.background = __sweep();
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new ADD.RoomEnvironment(), .04).texture; scene.environmentIntensity = TUNE.env; pm.dispose();
  scene.add(__S.hemi = new THREE.HemisphereLight('#FFFFFF', '#D9E2EC', TUNE.hemi));
  const key = __S.key = new THREE.DirectionalLight('#FFFDF8', TUNE.key); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.radius = TUNE.shadowSoft; key.shadow.blurSamples = 20; key.shadow.bias = -.0004; key.shadow.normalBias = .2;
  scene.add(key, key.target);
  scene.add(__S.fill = new THREE.DirectionalLight('#EEF4FF', TUNE.fill), __S.fill.target);
  const fl = __S.floor = new THREE.Mesh(new THREE.PlaneGeometry(40000, 40000), new THREE.ShadowMaterial({ color: P.ink, opacity: TUNE.shadow }));
  fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; fl.userData.flat = true; fl.name = 'floor'; scene.add(fl);
}
// the key, the fill and the shadow's box follow what the camera looks at, sized to how much of the floor it sees
const __v = new THREE.Vector3(), __d = new THREE.Vector3();
function __fit(camera) {
  camera.getWorldDirection(__d);
  const aim = __v.set(...(camera.userData.target || [0, 0, 0]));
  const dist = camera.position.distanceTo(aim), half = Math.max(80, dist * Math.tan((camera.fov || 30) * Math.PI / 360) * 2.2);
  const y = TUNE.keyYaw * Math.PI / 180, p = TUNE.keyPitch * Math.PI / 180, R = half * 4;
  const k = __S.key, s = k.shadow.camera;
  k.position.set(aim.x + Math.sin(y) * Math.cos(p) * R, aim.y + Math.sin(p) * R, aim.z + Math.cos(y) * Math.cos(p) * R); k.target.position.copy(aim);
  s.left = -half; s.right = half; s.top = half; s.bottom = -half; s.near = R * .2; s.far = R * 2; s.updateProjectionMatrix();
  k.shadow.radius = TUNE.shadowSoft; k.intensity = TUNE.key;
  __S.fill.position.set(aim.x + R * .7, aim.y + R * .25, aim.z + R * .3); __S.fill.target.position.copy(aim); __S.fill.intensity = TUNE.fill;
  __S.floor.position.x = aim.x; __S.floor.position.z = aim.z; __S.floor.material.opacity = TUNE.shadow;
  return dist;
}
function render(renderer, scene, camera) {
  const dist = __fit(camera);
  scene.environmentIntensity = TUNE.env; __S.hemi.intensity = TUNE.hemi;
  renderer.toneMappingExposure = TUNE.exposure * FX.exposure;
  if (!(FX.on && FX.blur > .002)) { renderer.render(scene, camera); return; }
  // a depth of field: the scene drawn, then blurred by how far each pixel is from the focus (three's BokehPass)
  const size = renderer.getSize(new THREE.Vector2());
  if (!__S.comp || __S.size[0] !== size.x || __S.size[1] !== size.y) {
    __S.comp?.dispose?.();
    const c = __S.comp = new ADD.EffectComposer(renderer); c.setPixelRatio(1); c.setSize(size.x, size.y);
    c.addPass(__S.rp = new ADD.RenderPass(scene, camera));
    c.addPass(__S.bokeh = new ADD.BokehPass(scene, camera, { focus: dist, aperture: 0, maxblur: FX.maxblur }));
    c.addPass(new ADD.OutputPass());
    __S.size = [size.x, size.y];
  }
  __S.rp.camera = camera; __S.bokeh.camera = camera;
  const u = __S.bokeh.uniforms;
  u.focus.value = FX.focus > 0 ? FX.focus : dist; u.aperture.value = FX.blur * FX.strength; u.maxblur.value = FX.maxblur * Math.min(1, FX.blur * 1.6);
  __S.comp.render();
}
