/* RECIPE — Cream Studio (3D)
   Product photography on warm cream paper (the creator's memory-video references, 2026-11-14, compare only): real
   hardware as detailed models (satin plastics, brushed and polished metal, glass, gold contacts, black epoxy chips),
   lying on an endless cream floor under one large soft key from the upper left, a cool fill, a room's reflections, soft
   contact shadows and ambient occlusion. Seen three-quarter from above with a long lens (orbit lens 18–30).
   Colour, one meaning each: coral (P.coral) is the bit, charge and data on the move; cobalt (P.blue) is memory itself;
   charcoal the processor, chips and cases; gold for contacts. Text lives on physical cards: white flip-clock cards
   (clock-card) and small boxed labels (label) standing in the world, never flat 2D pills; anything read reads with the
   frame 400 px wide.
   Units: 1 unit = 1 mm; y is up, the paper is y = 0 and things stand on it.
   Blender: every part a component names (o.name) is what the Blender round trip keeps and animates, so name the parts
   that move (scripts/model-trip).
   Three.js add-ons come as ADD: RoundedBoxGeometry, RoomEnvironment, EffectComposer, RenderPass, GTAOPass, OutputPass. */
const P = {
  // the studio
  paper: '#f2eddf', paperHi: '#fcfaf3', paperLo: '#e3dbc7', shadow: '#5a4320',
  ink: '#22252a', inkSoft: '#5c5f66', inkFaint: '#a39d8e',
  card: '#fbf8ef', cardSide: '#e4ddcc', tile: '#f6f3ea', tileLine: '#c9c2b2',
  // meaning
  coral: '#e2553a', coralHot: '#ff8a6a', blue: '#2c54c6', blueDeep: '#1f3e9a', sky: '#8fa6e6', gold: '#d9b45a', goldDeep: '#a88633',
  // hardware
  char: '#30343a', charDeep: '#24272c', epoxy: '#1f2226', board: '#2c54c6', boardDeep: '#1f3e9a',
  alu: '#c9ccd0', steel: '#9ea4ab', chrome: '#e6e8ea', white: '#fbf8ef', sand: '#ddd6c3', copper: '#c46a3a',
};
// TUNE: the look's settings (a look patch turns them). Light: key (the soft key's strength), keyColor, fill, hemi, env
// (the room's reflections), exposure. Shadow: shadow (how dark), shadowSoft (VSM blur radius). ao and aoRadius (mm):
// contact shadows. What metal reflects (the same as Blender's studio): softbox (the panels' brightness), room (the walls').
// The backdrop: a radial gradient from paperHi in the middle to paperLo at the corners (vignette).
const TUNE = {
  exposure: 1.05, key: 2.1, keyColor: '#fff6e8', fill: .35, fillColor: '#e8eeff', hemi: .9, sky: '#fffaf0', ground: '#d8ccb2', env: .9,
  shadow: .3, shadowSoft: 14, ao: .85, aoRadius: 4, vignette: 1, keyYaw: -60, keyPitch: 58, softbox: 2.5, room: .55,
};

function rng(seed) { let a = seed | 0; return () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---- materials: matte-satin by default, each made once ----
const __mats = new Map();
function mat(col, o) {
  o = o || {};
  const key = col + JSON.stringify(o);
  if (!__mats.has(key)) __mats.set(key, new THREE.MeshStandardMaterial({ color: col, roughness: o.rough ?? .62, metalness: o.metal ?? 0, envMapIntensity: o.env ?? .55, ...(o.transparent && { transparent: true, opacity: o.opacity ?? 1 }) }));
  return __mats.get(key);
}
const metal = (col, rough) => mat(col, { metal: .85, rough: rough ?? .32, env: 1 });
function glass(col, opacity) { return mat(col || '#eef3f5', { rough: .08, metal: 0, env: 1.2, transparent: true, opacity: opacity ?? .35 }); }

// ---- shapes: everything stands on y = 0, centred on x and z ----
function rbox(w, h, d, col, o) {
  o = o || {};
  const r = Math.min(o.r ?? Math.min(w, h, d) * .12, w / 2 - .01, h / 2 - .01, d / 2 - .01);
  const g = new ADD.RoundedBoxGeometry(w, h, d, o.seg ?? 3, Math.max(.01, r)); g.translate(0, h / 2, 0);
  const m = new THREE.Mesh(g, o.material ?? (typeof col === 'string' ? mat(col, o) : col));
  m.castShadow = o.cast ?? true; m.receiveShadow = true;
  return m;
}
function cyl(r, h, col, o) {
  o = o || {};
  const g = new THREE.CylinderGeometry(o.top ?? r, r, h, o.seg ?? 48); g.translate(0, h / 2, 0);
  const m = new THREE.Mesh(g, typeof col === 'string' ? mat(col, o) : col); m.castShadow = o.cast ?? true; m.receiveShadow = true;
  return m;
}
function at(o, x, y, z, ry) { o.position.set(x || 0, y ?? o.position.y, z || 0); if (ry !== undefined) o.rotation.y = ry; return o; }
function group(...kids) { const g = new THREE.Group(); kids.forEach(k => g.add(k)); return g; }
function named(o, name) { o.name = name; return o; }
// a rounded-rectangle outline on a THREE.Shape / Path, in (x, -z)
function rrect(S, x0, z0, x1, z1, r) { S.moveTo(x0 + r, -z0); S.lineTo(x1 - r, -z0); S.quadraticCurveTo(x1, -z0, x1, -z0 - r); S.lineTo(x1, -z1 + r); S.quadraticCurveTo(x1, -z1, x1 - r, -z1); S.lineTo(x0 + r, -z1); S.quadraticCurveTo(x0, -z1, x0, -z1 + r); S.lineTo(x0, -z0 - r); S.quadraticCurveTo(x0, -z0, x0 + r, -z0); return S; }
// a shape in (x, -z) extruded up h, its edges bevelled
function extrude(shape, h, col, bevel, o) {
  bevel = bevel ?? 1.6; o = o || {};
  const g = new THREE.ExtrudeGeometry(shape, { depth: Math.max(.01, h - bevel * 2), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: o.seg ?? 3, curveSegments: o.curve ?? 40 });
  g.rotateX(-Math.PI / 2); g.translate(0, bevel, 0);
  const m = new THREE.Mesh(g, typeof col === 'string' ? mat(col) : col); m.castShadow = m.receiveShadow = true; return m;
}
const FONT = '"Archivo Variable", Archivo, "Arial Narrow", sans-serif';
function font(x, weight, px, stretch, track) { x.font = `${weight} ${px}px ${FONT}`; x.fontStretch = stretch || 'semi-condensed'; x.letterSpacing = `${track || 0}px`; }
// a printed surface: a thin plane lying at height y, drawn on a canvas in world units (u along x, v along z)
function print(w, d, draw, o) {
  o = o || {};
  const ppu = o.ppu ?? 8, c = document.createElement('canvas'); c.width = Math.max(2, Math.round(w * ppu)); c.height = Math.max(2, Math.round(d * ppu));
  const x = c.getContext('2d'); x.scale(c.width / w, c.height / d); draw(x, w, d);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 16;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: o.rough ?? .6, metalness: o.metal ?? 0, envMapIntensity: .5, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.rotation.x = -Math.PI / 2; m.position.y = o.y ?? 0; m.receiveShadow = true; m.userData.flat = true;
  m.userData.redraw = (fn) => { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.scale(c.width / w, c.height / d); (fn || draw)(x, w, d); tex.needsUpdate = true; };
  return m;
}
// a print standing upright, facing +z (u along x, v down from its top)
function printFront(w, h, draw, o) { const m = print(w, h, draw, o); m.rotation.x = 0; m.position.set(0, h / 2 + (o?.y ?? 0), o?.z ?? 0); m.userData.flat = false; return m; }
// many copies of one mesh: items = [[x, y, z, ry?], …]
function many(geo, material, items) {
  const im = new THREE.InstancedMesh(geo, material, items.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1), e = new THREE.Euler();
  items.forEach(([x, y, z, ry], i) => { q.setFromEuler(e.set(0, ry || 0, 0)); im.setMatrixAt(i, m.compose(new THREE.Vector3(x, y, z), q, s)); });
  im.castShadow = true; im.receiveShadow = true; return im;
}
// a thin straight ink line between two points (a real mesh, so it renders in Blender too)
function inkLine(a, b, w, col) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), len = A.distanceTo(B);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(w / 2, w / 2, Math.max(.001, len), 6), mat(col || P.ink, { rough: .9 }));
  m.position.copy(A).add(B).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  m.castShadow = false; m.userData.flat = true; return m;
}
function ease(k) { const e = Math.max(0, Math.min(1, k)); return 1 - Math.pow(1 - e, 3); }
function eio(k) { const e = Math.max(0, Math.min(1, k)); return e < .5 ? 4 * e * e * e : 1 - Math.pow(-2 * e + 2, 3) / 2; }
function fadeTo(o, a) { o.traverse(m => { if (!m.isMesh) return; for (const mm of Array.isArray(m.material) ? m.material : [m.material]) { if (mm.userData.base === undefined) { mm.userData.base = mm.opacity; mm.userData.clear = mm.transparent; } mm.transparent = a < 1 || mm.userData.clear; mm.opacity = mm.userData.base * a; } }); o.visible = a > .001; }

// ---- the studio ----
const __S = { key: null, fill: null, hemi: null, floor: null, bg: null, comp: null, size: [0, 0], cam: null };
function __backdrop() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 576;
  const x = c.getContext('2d'), g = x.createRadialGradient(470, 230, 0, 512, 288, 760 * Math.max(.3, TUNE.vignette));
  g.addColorStop(0, P.paperHi); g.addColorStop(.6, P.paper); g.addColorStop(1, P.paperLo);
  x.fillStyle = g; x.fillRect(0, 0, 1024, 576);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// what polished metal reflects: the same studio as Blender's (scripts/model-trip/mtlib.py studio()): a warm room, the
// key's softbox, one large overhead and a strip behind the subject, each at the same direction and relative size
function __studioRoom() {
  const room = new THREE.Scene(), R = 100;
  const shell = new THREE.Mesh(new THREE.BoxGeometry(R * 2, R * 2, R * 2), new THREE.MeshBasicMaterial({ color: new THREE.Color('#f1eee8').multiplyScalar(TUNE.room), side: THREE.BackSide }));
  room.add(shell);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(R * 2, R * 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(P.paper).multiplyScalar(TUNE.room * .9) }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -R * .3; room.add(floor);
  const panel = (yaw, pitch, w, h, strength) => {
    const y = yaw * Math.PI / 180, p = pitch * Math.PI / 180, d = R * .8;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w * d, h * d), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .985, .96).multiplyScalar(strength), side: THREE.DoubleSide }));
    m.position.set(Math.sin(y) * Math.cos(p) * d, Math.sin(p) * d, Math.cos(y) * Math.cos(p) * d); m.lookAt(0, 0, 0); room.add(m);
  };
  panel(TUNE.keyYaw, TUNE.keyPitch - 8, 1.1, 1.1, TUNE.softbox);
  panel(0, 84, 1.5, 1.5, TUNE.softbox * .55);
  panel(216, 30, .5 * .35, .5 * 1.6, TUNE.softbox * .9);
  return room;
}
function setup(scene, renderer) {
  renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = TUNE.exposure;
  scene.background = __S.bg = __backdrop();
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(__studioRoom(), .02).texture; scene.environmentIntensity = TUNE.env;
  scene.add(__S.hemi = new THREE.HemisphereLight(TUNE.sky, TUNE.ground, TUNE.hemi));
  const key = __S.key = new THREE.DirectionalLight(TUNE.keyColor, TUNE.key); key.castShadow = true;
  key.shadow.mapSize.set(4096, 4096); key.shadow.radius = TUNE.shadowSoft; key.shadow.blurSamples = 24; key.shadow.bias = -.0005; key.shadow.normalBias = .15;
  scene.add(key, key.target);
  scene.add(__S.fill = new THREE.DirectionalLight(TUNE.fillColor, TUNE.fill));
  const fl = __S.floor = new THREE.Mesh(new THREE.PlaneGeometry(60000, 60000), new THREE.ShadowMaterial({ color: P.shadow, opacity: TUNE.shadow }));
  fl.rotation.x = -Math.PI / 2; fl.position.y = -.01; fl.receiveShadow = true; fl.userData.flat = true; fl.name = 'floor'; scene.add(fl);
}
// the key, fill and shadow box follow what the camera looks at, sized to how much of the paper it sees
const __v = new THREE.Vector3(), __d = new THREE.Vector3();
function __fit(camera) {
  camera.getWorldDirection(__d);
  const t = __d.y < -.05 ? -camera.position.y / __d.y : 400, aim = __v.copy(camera.position).addScaledVector(__d, t);
  const half = camera.isOrthographicCamera ? (camera.top - camera.bottom) * .9 : Math.max(60, t * Math.tan(camera.fov * Math.PI / 360) * 1.9);
  const y = TUNE.keyYaw * Math.PI / 180, p = TUNE.keyPitch * Math.PI / 180, R = half * 4;
  const k = __S.key, s = k.shadow.camera;
  k.position.set(aim.x + Math.sin(y) * Math.cos(p) * R, aim.y + Math.sin(p) * R, aim.z + Math.cos(y) * Math.cos(p) * R); k.target.position.copy(aim);
  s.left = -half; s.right = half; s.top = half; s.bottom = -half; s.near = R * .2; s.far = R * 2; s.updateProjectionMatrix();
  k.shadow.radius = TUNE.shadowSoft; k.intensity = TUNE.key;
  __S.fill.position.set(aim.x + R * .6, aim.y + R * .3, aim.z - R * .2); __S.fill.target.position.copy(aim); __S.fill.intensity = TUNE.fill;
  __S.floor.position.x = aim.x; __S.floor.position.z = aim.z; __S.floor.material.opacity = TUNE.shadow;
  return half;
}
function render(renderer, scene, camera) {
  const half = __fit(camera);
  scene.environmentIntensity = TUNE.env; __S.hemi.intensity = TUNE.hemi; renderer.toneMappingExposure = TUNE.exposure;
  const size = renderer.getSize(new THREE.Vector2());
  if (!(TUNE.ao > 0)) { renderer.render(scene, camera); return; }
  if (!__S.comp || __S.size[0] !== size.x || __S.size[1] !== size.y) {
    __S.comp?.dispose?.();
    const c = __S.comp = new ADD.EffectComposer(renderer); c.setPixelRatio(1); c.setSize(size.x, size.y);
    c.addPass(__S.rp = new ADD.RenderPass(scene, camera));
    c.addPass(__S.ao = new ADD.GTAOPass(scene, camera, size.x, size.y));
    c.addPass(new ADD.OutputPass());
    __S.size = [size.x, size.y];
  }
  __S.rp.camera = camera; __S.ao.camera = camera;
  // the occlusion's reach scales with how much of the paper is in view, so a close-up is not swallowed by it
  const r = Math.max(.4, Math.min(TUNE.aoRadius * 6, TUNE.aoRadius * half / 120));
  __S.ao.updateGtaoMaterial({ radius: r, distanceExponent: 1.4, thickness: r * 1.5, scale: 1.1, samples: 16 });
  __S.ao.blendIntensity = TUNE.ao;
  __S.comp.render();
}
