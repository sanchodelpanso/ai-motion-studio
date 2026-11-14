// ── Every Type of Computer Memory Explained: the board's own kit on top of the Cream Studio look ──
// scripts/memory-takes.mjs writes this file as the board's look patch (its code runs after the look's own, so every part
// of the board sees it): what the parts are built with, so a circuit board, a chip or a gold contact looks the same in
// every scene, and a part goes pale and back the same way everywhere (the Blender round trip reads the "pale" channel).

const PALE = new THREE.Color('#efe7d8');
// a material made a part's own → its own look before any pale (kept here, not in userData: a texture there would be
// written into every glTF the round trip exports)
const __paleOf = new WeakMap(), __ownOf = new WeakMap();
/** A part pale (an unlit model: only its form reads, k 1) or in its own colours (k 0). Its materials become its own the
 *  first time it turns (a shared material would turn every part pale); meshes that arrive later (a GLB) are caught too.
 *  A printed overlay fades out over its pale body; a texture on a solid gives way. */
function paleTo(o, k) {
  const u = o.userData;
  if (!u.__paled && !(k > 0)) return;
  let n = 0; o.traverse(m => { if (m.isMesh) n++; });
  if (u.__pale === k && u.__paleN === n) return;
  u.__paled = true; u.__pale = k; u.__paleN = n;
  const own = __ownOf.get(o) || new Map(); __ownOf.set(o, own);
  const one = (x) => {
    if (__paleOf.has(x)) return x;
    if (!own.has(x)) { const c = x.clone(); __paleOf.set(c, { c: x.color.clone(), m: x.metalness ?? 0, r: x.roughness ?? .6, e: x.emissiveIntensity ?? 1, map: x.map || null, op: x.opacity }); own.set(x, c); }
    return own.get(x);
  };
  o.traverse(m => {
    if (!m.isMesh || !m.material) return;
    m.material = Array.isArray(m.material) ? m.material.map(one) : one(m.material);
    for (const x of [].concat(m.material)) {
      const v = __paleOf.get(x); if (!v) continue;
      x.color.copy(v.c).lerp(PALE, k);
      if ('metalness' in x) x.metalness = v.m * (1 - k);
      if ('roughness' in x) x.roughness = v.r + (.82 - v.r) * k;
      if (x.emissive) x.emissiveIntensity = v.e * (1 - k);
      if (v.map && x.transparent) x.opacity = v.op * (1 - k);
      else if (v.map) { const want = k > .5 ? null : v.map; if (x.map !== want) { x.map = want; x.needsUpdate = true; } }
    }
  });
}

/** Many small pieces as one mesh (pads, pins, joints, wires): each [geometry, matrix]. */
function merged(list) {
  const pos = [], nor = [], uv = [];
  for (const [g0, m] of list) {
    const g = g0.index ? g0.toNonIndexed() : g0.clone();
    if (m) g.applyMatrix4(m);
    pos.push(g.attributes.position.array); nor.push(g.attributes.normal.array);
    uv.push(g.attributes.uv ? g.attributes.uv.array : new Float32Array(g.attributes.position.count * 2));
  }
  const cat = (a) => { const out = new Float32Array(a.reduce((s, x) => s + x.length, 0)); let i = 0; for (const x of a) { out.set(x, i); i += x.length; } return out; };
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(cat(pos), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(cat(nor), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(cat(uv), 2));
  return g;
}
const M4 = (x, y, z, ry, sx, sy, sz) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry || 0, 0)), new THREE.Vector3(sx ?? 1, sy ?? 1, sz ?? 1));
/** Small boxes as one mesh: items [[x, y, z, w, h, d, ry?]], each standing on its y. */
function boxes(items, material) {
  const g0 = new THREE.BoxGeometry(1, 1, 1); g0.translate(0, .5, 0);
  const m = new THREE.Mesh(merged(items.map(([x, y, z, w, h, d, ry]) => [g0, M4(x, y, z, ry, w, h, d)])), material);
  m.castShadow = m.receiveShadow = true; return m;
}
const GOLD = () => metal(P.gold, .22);

// ── type as outlines: Archivo's own glyphs baked at fixed instances (scripts/memory/glyphs.py → GLYPHS, which
// scripts/memory-takes.mjs writes in ahead of this kit) and drawn as paths, the same in every page and in Blender's
// record. Web fonts in the shared render page came out slanted and wide (other boards' italic Archivo in its caches).
// Faces: display (extra-condensed 800: the clock's tiles), text (semi-condensed 500), bold (semi-condensed 700),
// wide (normal width 330: titles).
const __glyphPaths = new Map();
function glyphFace(face) { return (typeof GLYPHS !== 'undefined' && (GLYPHS[face] || GLYPHS.text)) || null; }
/** The width of text set px high (its em) in a face, track px between letters. */
function textWidth(text, px, face, track) {
  const F = glyphFace(face); if (!F) return 0;
  const s = px / F.upm; let w = 0, prev = '';
  for (const ch of String(text)) { const g = F.g[ch]; if (prev) w += (F.k[prev + ch] || 0) * s + (track || 0); w += (g ? g[0] : F.upm * .3) * s; prev = ch; }
  return w;
}
/** Text drawn at (x, y) in the canvas's fill style: o.align left | center | right; y the baseline, or the capitals'
 *  middle with o.mid; o.track px between letters; o.punct scales commas and full stops (a thin face's comma reads as
 *  a stop far off). Returns its width. */
function drawText(c, text, x, y, px, face, o) {
  o = o || {}; const F = glyphFace(face); if (!F) return 0;
  const s = px / F.upm, w = textWidth(text, px, face, o.track);
  let cx = x - (o.align === 'center' ? w / 2 : o.align === 'right' ? w : 0), prev = '';
  const by = o.mid ? y + F.cap * s / 2 : y;
  for (const ch of String(text)) {
    const g = F.g[ch];
    if (prev) cx += (F.k[prev + ch] || 0) * s + (o.track || 0);
    if (g && g[1]) {
      const key = face + ch; let p = __glyphPaths.get(key);
      if (!p) { p = new Path2D(g[1]); __glyphPaths.set(key, p); }
      const k = o.punct && (ch === ',' || ch === '.') ? o.punct : 1;
      c.save(); c.translate(cx + (k - 1) * g[0] * s * .15, by); c.scale(s * k, -s * k); c.fill(p); c.restore();
    }
    cx += (g ? g[0] : F.upm * .3) * s; prev = ch;
  }
  return w;
}
const SOLDER = () => metal('#c9ccd0', .3);

/** Copper traces under the solder mask: short runs with 45° jogs, some in parallel buses, a via at each end. */
function traces(x, W, D, seed, col) {
  const R = rng(seed), n = Math.round(W * D / 220);
  x.lineCap = x.lineJoin = 'round'; x.strokeStyle = col; x.fillStyle = col; x.lineWidth = .3;
  for (let i = 0; i < n; i++) {
    const bus = R() < .3 ? 2 + Math.floor(R() * 4) : 1, horiz = R() < .5, sx = R() < .5 ? -1 : 1, sz = R() < .5 ? -1 : 1;
    const x0 = R() * W, z0 = R() * D, L1 = 3 + R() * 16, J = 2 + R() * 6, L2 = 3 + R() * 14;
    for (let b = 0; b < bus; b++) {
      const off = b * .85;
      let px = x0 + (horiz ? 0 : off), pz = z0 + (horiz ? off : 0);
      x.beginPath(); x.moveTo(px, pz);
      if (horiz) px += sx * L1; else pz += sz * L1; x.lineTo(px, pz);
      px += J * sx; pz += J * sz; x.lineTo(px, pz);
      if (horiz) px += sx * L2; else pz += sz * L2; x.lineTo(px, pz); x.stroke();
      x.beginPath(); x.arc(px, pz, .42, 0, 7); x.fill();
    }
  }
}
/** A printed circuit board: solder mask over glass fibre (o.col: cobalt for memory, charcoal for logic), its traces
 *  printed on top; standing on y = 0, o.t thick. */
function pcb(w, d, o) {
  o = o || {};
  const t = o.t ?? 1.6, g = new THREE.Group();
  g.add(named(rbox(w, t, d, mat(o.col ?? P.board, { rough: .36, env: .8 }), { r: Math.min(o.r ?? .8, t * .45) }), 'pcb'));
  if (o.traces !== false) g.add(named(print(w - 1.5, d - 1.5, (x, W, D) => traces(x, W, D, o.seed ?? 1, o.ink ?? 'rgba(255,255,255,.08)'), { ppu: o.ppu ?? 6, y: t + .015, rough: .3 }), 'pcb-traces'));
  return g;
}
/** A chip: black epoxy, its edges rounded a little, a dot at pin 1 and its marking faint on top (o.mark: lines). */
function chip(w, d, h, o) {
  o = o || {};
  const g = new THREE.Group();
  g.add(named(rbox(w, h, d, mat(o.col ?? P.epoxy, { rough: .55, env: .4 }), { r: Math.min(.6, h * .35) }), o.name ?? 'chip'));
  if (o.mark !== false) g.add(print(w * .88, d * .88, (x, W, D) => {
    x.fillStyle = 'rgba(232,230,222,.3)';
    x.beginPath(); x.arc(W * .1, D * .13, Math.min(W, D) * .045, 0, 7); x.fill();
    const lines = [].concat(o.mark || []), px = Math.min(W, D) * .13;
    font(x, 600, px, 'semi-condensed', px * .05); x.textAlign = 'center'; x.textBaseline = 'middle';
    lines.forEach((s, i) => x.fillText(s, W / 2, D / 2 + (i - (lines.length - 1) / 2) * px * 1.45));
  }, { ppu: o.ppu ?? 14, y: h + .015, rough: .6 }));
  return g;
}
/** Surface-mount passives scattered over an area (x0, z0)–(x1, z1): tan bodies and silver ends, two meshes. */
function passives(n, x0, z0, x1, z1, seed, y, size) {
  const R = rng(seed), s = size ?? 1, body = [], ends = [];
  for (let i = 0; i < n; i++) {
    const x = x0 + R() * (x1 - x0), z = z0 + R() * (z1 - z0), ry = R() < .5 ? 0 : Math.PI / 2, L = (1 + R() * .8) * s, W = .55 * s, H = .45 * s;
    const c = Math.cos(ry), sn = Math.sin(ry);
    body.push([x, y, z, L * .62, H, W, ry]);
    for (const e of [-1, 1]) ends.push([x + c * e * L * .4, y, z - sn * e * L * .4, L * .2, H * 1.05, W * 1.02, ry]);
  }
  return group(boxes(body, mat(R() < .5 ? '#b39a72' : '#8a7a62', { rough: .6 })), boxes(ends, SOLDER()));
}

// ── the studio as this board lights it ──
// The creator's references (2026-11-14): one low warm sun from the upper left, its soft shadows long across warm cream
// paper toward the lower right, the room's warm light in the shadows, and a photograph's finish: a soft bloom on what
// glows, the corners falling off to warm brown, focus on the middle of the frame. Blender builds the same studio from
// look/blender.json (scripts/model-trip/mtlib.py sunlit, finish), so keep the two together: the paper, the key's
// direction, strength and colour, the room's colour and strength, the exposure (0 both: Neutral and Khronos PBR Neutral).
Object.assign(P, { paper: '#ece8df', paperFar: '#efe6d4', card: '#f7f5f0', cardSide: '#e6e2d8', tile: '#f1efea', ink: '#1f1f21', coral: '#ef5c42', coralHot: '#ff8a6a', gold: '#d6b25e' });
Object.assign(TUNE, {
  exposure: 1.12, key: 3.2, keyColor: '#fffbf4', keyYaw: -100, keyPitch: 38, shadowSoft: 9,
  room: .6, roomColor: '#f6ead8', softKey: .5, softKeySize: .6, softTop: .25, softTopSize: 1,
  ao: .55, aoRadius: 4, bloom: .45, bloomRadius: .45, bloomThreshold: 1.5,
  vignette: .45, vignetteColor: '#8a6a44', vignetteX: .56, vignetteY: .42, dof: 1, aperture: .000012, maxBlur: .006, focusK: 1, focusY: -.35,
});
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
function setup(scene, renderer) {
  renderer.shadowMap.type = THREE.VSMShadowMap;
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
  const fl = __S.floor = new THREE.Mesh(new THREE.PlaneGeometry(80000, 80000), new THREE.MeshStandardMaterial({ color: P.paper, roughness: .92, metalness: 0 }));
  fl.rotation.x = -Math.PI / 2; fl.position.y = -.01; fl.receiveShadow = true; fl.userData.flat = true; fl.name = 'floor'; scene.add(fl);
}
function render(renderer, scene, camera) {
  TUNE.fill = 0; TUNE.shadow = 1;
  const half = __fit(camera);
  __S.hemi.intensity = 0; __S.fill.intensity = 0; __S.floor.material.opacity = 1;
  renderer.toneMappingExposure = TUNE.exposure;
  // every surface sees the room the way Blender's world lights it (a part's own env setting was the library studio's)
  scene.traverse(o => { if (!o.isMesh || o === __S.floor) return; for (const m of [].concat(o.material)) if (m && 'envMapIntensity' in m && !__B.seen.has(m)) { __B.seen.add(m); m.envMapIntensity = 1; } });
  // the haze far off from how far the camera stands from what it looks at; the focus on what it looks at (its orbit's
  // target, times TUNE.focusK: a scene's turn of the look can pull it nearer), or, with no target, where the frame's
  // lower third (TUNE.focusY) meets the paper; kept on the camera, so Blender's record takes the same focus
  camera.getWorldDirection(__d);
  const dist = __d.y < -.05 ? (5 - camera.position.y) / __d.y : 1500, tg = camera.userData.target;
  let focus;
  if (tg) focus = Math.max(50, Math.hypot(tg[0] - camera.position.x, tg[1] - camera.position.y, tg[2] - camera.position.z) * TUNE.focusK);
  else { const ray = __v.set(0, TUNE.focusY, .5).unproject(camera).sub(camera.position).normalize(); const hit = ray.y < -.02 ? (5 - camera.position.y) / ray.y : dist; focus = Math.max(50, hit * ray.dot(__d)); }
  camera.userData.focus = focus;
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
  const u = __B.dof.uniforms; u.focus.value = focus; u.aperture.value = TUNE.aperture; u.maxblur.value = TUNE.maxBlur; __B.dof.enabled = TUNE.dof > 0;
  __B.bloom.strength = TUNE.bloom; __B.bloom.radius = TUNE.bloomRadius; __B.bloom.threshold = TUNE.bloomThreshold; __B.bloom.enabled = TUNE.bloom > 0;
  const vu = __B.vig.uniforms; vu.strength.value = TUNE.vignette; vu.tint.value.set(TUNE.vignetteColor); vu.center.value.set(TUNE.vignetteX, TUNE.vignetteY); vu.aspect.value = size.x / size.y;
  __B.comp.render();
}
