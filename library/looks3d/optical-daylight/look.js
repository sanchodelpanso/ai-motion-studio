/* RECIPE — Optical Daylight (3D): the look of the e-learning showcases' lessons (showcases/photography/design-system.md).
   A calm daylight studio: an endless cool-white sweep, one large soft key from the upper left, a cool fill, a room's
   reflections and soft contact shadows (the design's rgba(30, 41, 59, .14)), never a harsh black. Hardware is matte
   charcoal and anodized slate with cyan glass glints (P.charcoal, P.slate, P.glint); the interface's colours stay in
   the interface, the world only shows what the lesson is about.
   Units: 1 unit = 1 mm; y is up, the floor is y = 0 and things rest on it.
   FX: the picture as a whole, set by a part from its channels (lensfx): blur 0 (sharp) … 1 (the most): a depth of
   field round what the camera looks at, or `focus` mm from the camera when above 0; exposure, a multiplier; coc, the
   largest circle of confusion (at blur 1, for what is far behind the focus) as a fraction of the picture's width.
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
const FX = { on: false, blur: 0, focus: 0, exposure: 1, coc: .024 };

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
const __S = { key: null, fill: null, hemi: null, floor: null };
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
// The depth of field: the scene drawn once into a picture with its depth (antialiased), then every pixel gathered from
// the pixels round it whose circles of confusion reach it (scatter as gather). A circle grows with the opening (FX.blur)
// and with how far a pixel is from the focus (|1 - focus / distance|). A sample behind a pixel spreads over it no more
// than the pixel's own blur, so a sharp subject keeps its edge and the blurred background never takes on its colour.
const __D = { rt: null, size: new THREE.Vector2(), at: [0, 0], mat: null, scene: null, cam: null };
function __dof() {
  if (__D.mat) return __D.mat;
  __D.mat = new THREE.ShaderMaterial({
    uniforms: { tColor: { value: null }, tDepth: { value: null }, near: { value: 1 }, far: { value: 1000 }, focus: { value: 300 }, cocMax: { value: 20 }, blur: { value: 0 }, texel: { value: new THREE.Vector2() } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `#include <packing>
      uniform sampler2D tColor; uniform sampler2D tDepth;
      uniform float near; uniform float far; uniform float focus; uniform float cocMax; uniform float blur; uniform vec2 texel;
      varying vec2 vUv;
      float dist(vec2 uv) { return -perspectiveDepthToViewZ(texture2D(tDepth, uv).x, near, far); }
      // under a pixel and a half a circle is sharp: it neither gathers nor spreads (a few stray samples would speckle an edge)
      float coc(float z) { float c = cocMax * blur * abs(1.0 - focus / max(z, 1.0)); return c < 1.5 ? 0.0 : min(cocMax, c); }
      void main() {
        // a pixel is as near as the nearest of it and its neighbours: an antialiased edge (its colour half the subject's,
        // its depth one sample's) belongs to the subject, so the outline is never eaten into by the blur behind it
        float zc = dist(vUv);
        for (int dy = -1; dy <= 1; dy++) for (int dx = -1; dx <= 1; dx++) zc = min(zc, dist(vUv + vec2(float(dx), float(dy)) * texel));
        float cc = coc(zc);
        vec3 c0 = texture2D(tColor, vUv).rgb;
        float w0 = 1.0 / max(cc * cc, 1.0);
        vec3 acc = c0 * w0; float wsum = w0;
        // 16 samples within 4 px, where a slightly blurred edge decides what a pixel takes, and 48 over the rest of the
        // circle; each weighs the area it stands for (64 spread evenly left an edge's few px to chance: speckle)
        float R = cocMax * blur, r0 = min(4.0, R);
        float spin = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831853;
        for (int i = 0; i < 64; i++) {
          float fi = float(i);
          bool inner = i < 16;
          float r = inner ? sqrt((fi + 0.5) / 16.0) * r0 : sqrt(r0 * r0 + (R * R - r0 * r0) * (fi - 15.5) / 48.0);
          float area = inner ? r0 * r0 / 16.0 : (R * R - r0 * r0) / 48.0, a = fi * 2.39996323 + spin;
          vec2 uv = vUv + vec2(cos(a), sin(a)) * r * texel;
          float zs = dist(uv), cs = coc(zs);
          float ce = zs > zc ? min(cs, cc) : cs;
          float w = area * smoothstep(r - 1.0, r + 0.5, ce) / max(ce * ce, 1.0);
          acc += texture2D(tColor, uv).rgb * w; wsum += w;
        }
        gl_FragColor = vec4(acc / wsum, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    depthTest: false, depthWrite: false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), __D.mat); quad.frustumCulled = false;
  __D.scene = new THREE.Scene(); __D.scene.add(quad);
  __D.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  return __D.mat;
}
function render(renderer, scene, camera) {
  const dist = __fit(camera);
  scene.environmentIntensity = TUNE.env; __S.hemi.intensity = TUNE.hemi;
  renderer.toneMappingExposure = TUNE.exposure * FX.exposure;
  if (!(FX.on && FX.blur > .002)) { renderer.render(scene, camera); return; }
  const size = renderer.getDrawingBufferSize(__D.size);
  if (!__D.rt || __D.at[0] !== size.x || __D.at[1] !== size.y) {
    __D.rt?.dispose();
    __D.rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(size.x, size.y) });
    __D.at = [size.x, size.y];
  }
  const u = __dof().uniforms;
  renderer.setRenderTarget(__D.rt); renderer.render(scene, camera); renderer.setRenderTarget(null);
  u.tColor.value = __D.rt.texture; u.tDepth.value = __D.rt.depthTexture;
  u.near.value = camera.near; u.far.value = camera.far;
  u.focus.value = FX.focus > 0 ? FX.focus : dist; u.blur.value = FX.blur;
  u.cocMax.value = FX.coc * size.x; u.texel.value.set(1 / size.x, 1 / size.y);
  renderer.render(__D.scene, __D.cam);
}
