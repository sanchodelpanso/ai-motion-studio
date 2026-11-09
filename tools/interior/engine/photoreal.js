// The photoreal interior (tools/interior): the room lit by its light map baked in Cycles, the furniture by a probe of
// the empty room, the garden through the windows, AgX at Blender's exposure, furniture shadows from a soft window key
// onto a shadow-catching floor, and each frame the average of several jittered draws (clean edges, soft shadows).
var INTERIOR = { want: null, have: null, env: null, bg: null, key: null };
const PR = { samples: 8, exposure: .2, ao: .5, bloom: .04, bloomThreshold: 8, contrast: .55, saturation: 1.1, shadow: .3, keyAt: [760, 620, -720], keyTarget: [150, 0, -120] };
function __halton(i, b) { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; }
setup = function (scene, renderer) {
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.toneMappingExposure = Math.pow(2, PR.exposure);
  scene.background = new THREE.Color('#d8d3ca');
  const key = new THREE.DirectionalLight('#fff4e4', PR.shadow);
  key.position.set(...PR.keyAt); key.target.position.set(...PR.keyTarget);
  key.castShadow = true; key.shadow.mapSize.set(4096, 4096);
  const s = key.shadow.camera; s.left = -650; s.right = 650; s.top = 650; s.bottom = -650; s.near = 50; s.far = 3000;
  key.shadow.bias = -.0003; key.shadow.normalBias = 1.0; key.shadow.radius = 3;
  scene.add(key); scene.add(key.target); INTERIOR.key = key;
  const catcher = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1200), new THREE.ShadowMaterial({ opacity: .32 }));
  catcher.rotation.x = -Math.PI / 2; catcher.position.set(0, .4, 0); catcher.receiveShadow = true; catcher.userData.flat = true;
  scene.add(catcher);
};
let __acc = null;
function __accum(w, h) {
  if (__acc && __acc.w === w && __acc.h === h) return __acc;
  if (__acc) __acc.rt.dispose();
  const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType });
  const add = __quad({ tMap: { value: null }, weight: { value: 1 } }, 'uniform sampler2D tMap; uniform float weight; varying vec2 vUv;\nvoid main() { vec3 c = texture2D(tMap, vUv).rgb; if (any(isnan(c)) || any(isinf(c))) c = vec3(0.0); gl_FragColor = vec4(c * weight, 1.0); }');
  add.m.material.blending = THREE.AdditiveBlending; add.m.material.transparent = true;
  const fin = __quad({ tColor: { value: null }, tAO: { value: null }, tBloom: { value: null }, aoAmt: { value: PR.ao }, bloomAmt: { value: PR.bloom }, contrast: { value: PR.contrast }, sat: { value: PR.saturation } },
    'uniform sampler2D tColor, tAO, tBloom; uniform float aoAmt, bloomAmt, contrast, sat; varying vec2 vUv;\nvoid main() {\n  vec3 c = texture2D(tColor, vUv).rgb;\n  c *= mix(1.0, texture2D(tAO, vUv).r, aoAmt);\n  c += texture2D(tBloom, vUv).rgb * bloomAmt;\n  gl_FragColor = vec4(c, 1.0);\n  #include <tonemapping_fragment>\n  #include <colorspace_fragment>\n  vec3 d = clamp(gl_FragColor.rgb, 0.0, 1.0);\n  d = mix(d, d * d * (3.0 - 2.0 * d), contrast);   // AgX - Medium High Contrast, near enough\n  gl_FragColor.rgb = clamp(mix(vec3(dot(d, vec3(.2126, .7152, .0722))), d, sat), 0.0, 1.0);\n}');
  fin.m.material.toneMapped = true;
  __acc = { w, h, rt, add, fin };
  return __acc;
}
render = function (renderer, scene, camera) {
  // the probe and the sky, once the shell has asked for them and they have loaded
  const want = INTERIOR.want;
  if (want && INTERIOR.have !== want) {
    INTERIOR.have = want;
    if (want.probe) MODELS.track(MODELS.hdr(want.probe).then(t => { const pm = new THREE.PMREMGenerator(renderer); INTERIOR.env = pm.fromEquirectangular(t).texture; pm.dispose(); }));
    if (want.background) MODELS.track(MODELS.hdr(want.background).then(t => { INTERIOR.bg = t; }));
  }
  if (INTERIOR.env) { scene.environment = INTERIOR.env; scene.environmentIntensity = want.envIntensity; }
  if (INTERIOR.bg) { scene.background = INTERIOR.bg; scene.backgroundIntensity = want.bgIntensity; scene.backgroundRotation.set(0, want.bgRotation * Math.PI / 180, 0); }
  const pp = __post(renderer), A = __accum(pp.w, pp.h), hidden = [], bg = scene.background;
  // 1. normals and distance of solid surfaces, for the ambient occlusion (one undisturbed view)
  scene.traverseVisible(o => { if ((o.isMesh || o.isPoints || o.isLine) && !__solid(o)) hidden.push(o); });
  for (const o of hidden) o.visible = false;
  renderer.shadowMap.autoUpdate = false;
  scene.overrideMaterial = pp.normals; scene.background = null;
  renderer.setRenderTarget(pp.nd); renderer.setClearColor(0x8080ff, 0); renderer.clear(); renderer.render(scene, camera);
  scene.overrideMaterial = null; scene.background = bg;
  for (const o of hidden) o.visible = true;
  // 2. the picture, drawn several times with the view moved by less than a pixel and the key light by a little,
  //    and averaged: clean edges and soft shadows
  const n = Math.max(1, PR.samples | 0), key = INTERIOR.key, kp = key ? key.position.clone() : null;
  renderer.setRenderTarget(A.rt); renderer.setClearColor(0x000000, 1); renderer.clear();
  for (let i = 0; i < n; i++) {
    if (n > 1 && camera.setViewOffset) camera.setViewOffset(pp.w, pp.h, __halton(i + 1, 2) - .5, __halton(i + 1, 3) - .5, pp.w, pp.h);
    if (key) { key.position.set(kp.x + (__halton(i + 1, 5) - .5) * 90, kp.y, kp.z + (__halton(i + 1, 7) - .5) * 90); renderer.shadowMap.needsUpdate = true; }
    renderer.setRenderTarget(pp.color); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera);
    A.add.u.tMap.value = pp.color.texture; A.add.u.weight.value = 1 / n;
    const auto = renderer.autoClear; renderer.autoClear = false;
    renderer.setRenderTarget(A.rt); renderer.render(A.add.s, pp.cam);
    renderer.autoClear = auto;
  }
  if (camera.clearViewOffset) camera.clearViewOffset();
  if (key) key.position.copy(kp);
  // 3. ambient occlusion, light: the light map already holds the room's own
  const ortho = !!camera.isOrthographicCamera, AO = pp.aoQ.u;
  AO.tanHalf.value = ortho ? 0 : Math.tan(camera.fov * Math.PI / 360); AO.aspect.value = pp.w / pp.h; AO.radius.value = 22;
  AO.ortho.value = ortho ? 1 : 0; AO.span.value = ortho ? (camera.top - camera.bottom) / camera.zoom : 1;
  renderer.setRenderTarget(pp.ao); renderer.render(pp.aoQ.s, pp.cam);
  for (const [src, dst, dx, dy] of [[pp.ao, pp.aoB, 1, 0], [pp.aoB, pp.ao, 0, 1], [pp.ao, pp.aoB, 1, 0]]) {
    pp.aoBlur.u.tAO.value = src.texture; pp.aoBlur.u.dir.value.set(dx * 1.5 / pp.hw, dy * 1.5 / pp.hh);
    renderer.setRenderTarget(dst); renderer.render(pp.aoBlur.s, pp.cam);
  }
  // 4. a little glow round the lamps
  pp.brightQ.u.tColor.value = A.rt.texture; pp.brightQ.u.threshold.value = PR.bloomThreshold;
  renderer.setRenderTarget(pp.bright); renderer.render(pp.brightQ.s, pp.cam);
  let src = pp.bright;
  for (let i = 0; i < 2; i++) for (const [dst, dx, dy] of [[pp.blurA, 1, 0], [pp.blurB, 0, 1]]) {
    pp.blur.u.tMap.value = src.texture; pp.blur.u.dir.value.set(dx * (1 + i * 1.5) / pp.bw, dy * (1 + i * 1.5) / pp.bh);
    renderer.setRenderTarget(dst); renderer.render(pp.blur.s, pp.cam); src = dst;
  }
  // 5. to the canvas: AgX at the exposure Blender renders with
  const F = A.fin.u;
  F.tColor.value = A.rt.texture; F.tAO.value = pp.aoB.texture; F.tBloom.value = pp.blurB.texture; F.aoAmt.value = PR.ao; F.bloomAmt.value = PR.bloom; F.contrast.value = PR.contrast; F.sat.value = PR.saturation;
  renderer.toneMapping = THREE.AgXToneMapping; renderer.toneMappingExposure = Math.pow(2, PR.exposure);
  renderer.setRenderTarget(null); renderer.render(A.fin.s, pp.cam);
};
