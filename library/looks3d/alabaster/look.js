/* RECIPE — Alabaster Atlas (3D): Varden Freight v2 (showcases/logistics/PLAN-v2.md; the creator's concept screens in
   showcases/logistics/concepts-v2/). A photoreal daylight world:
   - baked(): surfaces whose light is baked into their texture (the terrain, the sea, a model's light map) are drawn
     unlit, in their exact colours, never tone-mapped;
   - lit(), metal(), glass(): models in soft north-west daylight, a bright sky fill and a studio's reflections, through
     neutral tone mapping;
   - glowing(o): signal amber that glows (routes, live pins, the shipment): drawn in its true colour and also into a
     glow layer that alone is bloomed and added over the picture, so its hue stays amber and nothing else glows.
   Units: 1 unit = 1 km on the map; y is up; north is -z. Models at toy scale stand on the map; a diorama sets its own.
   Three.js add-ons come as ADD (RoomEnvironment, EffectComposer, RenderPass, UnrealBloomPass, OutputPass, GTAOPass…);
   models and pictures as MODELS (load, texture, hdr), paths relative to the lesson's asset folder. */
const P = {
  alabaster: '#F4F6F9', land: '#D0D9DE', navy: '#0B1220', deep: '#000D22', ink: '#1E2733', inkSoft: '#5B6573',
  amber: '#F59E0B', amberCore: '#FFD48A', emerald: '#10B981', white: '#FBFCFD', steel: '#9AA4AE', charcoal: '#2B323B',
  truck: '#EEF1F4', cab: '#1C2A3F', glass: '#9FB4C8',
};
// TUNE: exposure; key (sun strength), keyYaw/keyPitch (where it comes from), hemi (sky fill), env (reflections);
// bloom (strength), bloomRadius, bloomThreshold (only amber's glow is over it); shadow (how dark), shadowSoft.
const TUNE = { exposure: 1, key: 1.5, keyYaw: -38, keyPitch: 48, hemi: .85, env: .7, bloom: .5, bloomRadius: .25, shadow: .22, shadowSoft: 6 };
// the layer of what glows
const GLOW = 1;
// the layer drawn over the bloom, crisp (trucks on the glowing routes)
const OVER = 2;
// 1 while the glow layer is drawn for the bloom: a route's grey (dimmed or not yet travelled) stretch gives no glow
const __GU = { value: 0 };

// ---- materials, each made once ----
const __mats = new Map();
const __once = (key, make) => { if (!__mats.has(key)) __mats.set(key, make()); return __mats.get(key); };
/** A surface lit by daylight: colour, roughness, metalness. */
function lit(col, o) {
  o = o || {};
  return __once('lit' + col + JSON.stringify(o), () => new THREE.MeshStandardMaterial({ color: col, roughness: o.rough ?? .55, metalness: o.metal ?? 0, envMapIntensity: o.env ?? .8, side: o.side ?? THREE.FrontSide }));
}
const metal = (col, rough) => lit(col, { metal: .85, rough: rough ?? .32, env: 1 });
/** Clear glass: tinted, a little reflective, see-through. */
function glass(col, opacity) {
  return __once('glass' + col + opacity, () => new THREE.MeshPhysicalMaterial({ color: col ?? P.glass, roughness: .08, metalness: 0, transmission: 0, transparent: true, opacity: opacity ?? .32, envMapIntensity: 1.2, depthWrite: false, side: THREE.DoubleSide }));
}
/** Light baked into a texture: drawn as it is (no lights, no tone mapping). */
function baked(map, o) {
  o = o || {};
  const m = new THREE.MeshBasicMaterial({ map, toneMapped: false, ...(o.alphaMap && { alphaMap: o.alphaMap, alphaTest: o.alphaTest ?? .5 }), ...(o.color && { color: o.color }), ...(o.vertexColors && { vertexColors: true }) });
  if (map) map.colorSpace = THREE.SRGBColorSpace;
  return m;
}
/** Signal amber, unlit (`k` times its colour, kept under 1 so it never clips to yellow). */
function glow(k, col) {
  return __once('glow' + k + (col || ''), () => { const c = new THREE.Color(col ?? P.amber).multiplyScalar(k ?? 1); return new THREE.MeshBasicMaterial({ color: c, toneMapped: false }); });
}
/** Puts a thing (and all it holds) in the glow layer as well: it is drawn as it is, and its bloom added round it. */
function glowing(o) { o.traverse(c => c.layers.enable(GLOW)); return o; }

// ---- shapes ----
function named(o, name) { o.name = name; o.userData.part = name; return o; }
function at(o, x, y, z, turn) { o.position.set(x, y, z); if (turn) o.rotation.y = turn; return o; }
function group(...kids) { const g = new THREE.Group(); for (const k of kids) g.add(k); return g; }
/** A box with rounded edges standing on y = 0: w along x, h up, d along z, r the rounding. */
function rbox(w, h, d, material, r) {
  const g = new ADD.RoundedBoxGeometry(w, h, d, 2, Math.min(r ?? .08, w / 2, h / 2, d / 2)).translate(0, h / 2, 0);
  const m = new THREE.Mesh(g, material); m.castShadow = true; m.receiveShadow = true; return m;
}
/**
 * A glowing route: a tube along points [[x, y, z], …] (a smooth curve through them), its own shader: amber at rest, light
 * pulses running along it in its direction (the clock, 0 → 1 a lap), dimmed by `dim` (0 lit … 1 off).
 */
function route(pts, radius, o) {
  o = o || {};
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'centripetal', .5);
  const len = curve.getLength(), seg = Math.max(16, Math.round(len / 4));
  const geo = new THREE.TubeGeometry(curve, seg, radius, 8, false);
  const mat = new THREE.ShaderMaterial({
    toneMapped: false, transparent: true,
    uniforms: { uTime: { value: 0 }, uLen: { value: len }, uDim: { value: 0 }, uBase: { value: new THREE.Color('#EDBA6E').multiplyScalar(o.base ?? 1) }, uCore: { value: new THREE.Color('#FFE6C0').multiplyScalar(o.core ?? 1.1) }, uOff: { value: new THREE.Color('#9AA4AF') }, uSpacing: { value: o.spacing ?? 160 }, uSpeed: { value: o.speed ?? 90 }, uCut: { value: 1 }, uGlow: __GU },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform float uTime, uLen, uDim, uSpacing, uSpeed, uCut, uGlow; uniform vec3 uBase, uCore, uOff; varying vec2 vUv;\n' +
      'void main() { float s = vUv.x * uLen - uTime * uSpeed; float ph = fract(s / uSpacing); float pulse = smoothstep(.0, .06, ph) * (1.0 - smoothstep(.06, .34, ph));\n' +
      '  float off = max(uDim, step(uCut, vUv.x)); vec3 c = mix(uBase, uCore, pulse); gl_FragColor = vec4(mix(c, uOff, off) * (1.0 - uGlow * off), mix(1.0, .45, off)); }',
  });
  const m = glowing(new THREE.Mesh(geo, mat)); m.userData.route = { curve, len, mat };
  return m;
}
/** A soft amber disc lying on the ground, `r` across its glow, in the glow layer (under a hub's marker, where routes meet). */
function halo(r) {
  const tex = __once('halo-tex', () => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,214,150,.62)'); g.addColorStop(.3, 'rgba(240,176,90,.42)'); g.addColorStop(.65, 'rgba(237,170,80,.1)'); g.addColorStop(1, 'rgba(237,170,80,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
  m.renderOrder = 2;
  return glowing(m);
}
/** A map pin: an amber drop, a white dot in its head (toward the camera's side, +z), `h` tall, its tip on y = 0. */
function pin(h) {
  h = h ?? 30;
  const g = new THREE.Group(), r = h * .23;
  const prof = [];
  for (let i = 0; i <= 24; i++) { const a = -Math.PI / 2 + Math.PI * 1.35 * i / 24; prof.push(new THREE.Vector2(Math.max(0, Math.cos(a) * r), h - r + Math.sin(a) * r)); }
  prof.push(new THREE.Vector2(0, 0));
  // lit, but kept under the bloom's threshold: only the routes glow
  const head = new THREE.Mesh(new THREE.LatheGeometry(prof.reverse(), 36), lit('#C67A06', { rough: .4, env: .6 }));
  head.castShadow = true;
  const dot = new THREE.Mesh(new THREE.CylinderGeometry(r * .5, r * .5, r * .1, 28), lit(P.white, { rough: .4 }));
  dot.rotation.x = Math.PI / 2; dot.position.set(0, h - r, r * .96);
  g.add(head, dot);
  return g;
}
/**
 * A map marker that always stands upright toward the camera and keeps its size on the screen (`px` tall in a picture
 * 1000 px high): an amber drop lit from the upper left, a white dot in its head, a soft shadow at its tip; its tip on the
 * point it marks.
 */
function marker(px) {
  const tex = __once('marker-tex', () => {
    const c = document.createElement('canvas'); c.width = 128; c.height = 176;
    const x = c.getContext('2d'), cx = 64, r = 46, cy = 58;
    // the shadow at the tip
    const sh = x.createRadialGradient(cx, 166, 0, cx, 166, 26); sh.addColorStop(0, 'rgba(11,18,32,.38)'); sh.addColorStop(1, 'rgba(11,18,32,0)');
    x.fillStyle = sh; x.beginPath(); x.ellipse(cx, 166, 26, 8, 0, 0, Math.PI * 2); x.fill();
    // the drop: a circle drawn into a point at the bottom
    x.beginPath(); x.arc(cx, cy, r, Math.PI * .8, Math.PI * .2); x.quadraticCurveTo(cx + r * .55, cy + r * 1.25, cx, 164); x.quadraticCurveTo(cx - r * .55, cy + r * 1.25, cx - r * Math.cos(Math.PI * .2), cy + r * Math.sin(Math.PI * .2)); x.closePath();
    const g = x.createLinearGradient(cx - r, cy - r, cx + r, cy + r * 1.6); g.addColorStop(0, '#FFC15A'); g.addColorStop(.45, '#F59E0B'); g.addColorStop(1, '#C77400');
    x.fillStyle = g; x.fill(); x.lineWidth = 3; x.strokeStyle = 'rgba(150,84,0,.55)'; x.stroke();
    // a highlight, the white dot
    x.fillStyle = 'rgba(255,255,255,.28)'; x.beginPath(); x.ellipse(cx - 16, cy - 20, 18, 11, -.6, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#FFFFFF'; x.beginPath(); x.arc(cx, cy, r * .42, 0, Math.PI * 2); x.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  });
  const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, sizeAttenuation: false, toneMapped: false, depthTest: true }));
  // a sprite of fixed size spans scale x the lens's 1 / tan(fov / 2) of the picture's half height: sized for the map's 20° lens
  const k = (px ?? 30) / 1000 * .55;
  m.scale.set(k * 128 / 176, k, 1); m.center.set(.5, 0); m.renderOrder = 5;
  return m;
}
/**
 * A toy tractor-trailer for the map, `L` long along +x, standing on y = 0: a white trailer on dark wheels, a slate cab
 * with its hood; drawn over the bloom (the OVER layer) so the routes' glow never washes it out, a soft shadow under it
 * drawn with the ground.
 */
function truck(L) {
  L = L ?? 16;
  const g = new THREE.Group(), body = new THREE.Group(), w = L * .19, hT = L * .22, slate = lit('#3B4656', { rough: .38, env: .9 }), dark = lit('#1E2530', { rough: .6 });
  body.add(at(rbox(L * .7, hT, w, lit(P.truck, { rough: .42 }), L * .018), -L * .12, L * .05, 0));
  body.add(at(rbox(L * .66, L * .045, w * .8, dark, L * .01), -L * .12, L * .012, 0));
  body.add(at(rbox(L * .17, hT * .95, w * .96, slate, L * .03), L * .33, L * .035, 0));
  body.add(at(rbox(L * .1, hT * .5, w * .9, slate, L * .025), L * .45, L * .035, 0));
  body.traverse(c => c.layers.set(OVER));
  const shTex = __once('truck-shadow', () => {
    const c = document.createElement('canvas'); c.width = 128; c.height = 32;
    const x = c.getContext('2d'), gr = x.createRadialGradient(64, 16, 0, 64, 16, 64); gr.addColorStop(0, 'rgba(11,18,32,.42)'); gr.addColorStop(1, 'rgba(11,18,32,0)');
    x.setTransform(1, 0, 0, .25, 0, 12); x.fillStyle = gr; x.fillRect(0, -48, 128, 128);
    return new THREE.CanvasTexture(c);
  });
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(L * 1.25, w * 2.2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false, toneMapped: false }));
  sh.position.set(-L * .02, .05, w * .15); sh.renderOrder = 1;
  g.add(sh, body);
  return g;
}

/**
 * A model whose light Blender baked (showcases/logistics/v2/blender/kit.py): its big surfaces lit by a light map (the
 * second UV map), its many small things by the light at their corners (vertex colours), each times its own colour,
 * unlit and never tone-mapped; its glass drawn as glass. `info`: the bake's numbers (light.intensity, vertex.scale);
 * `light`: the light map, once loaded; `o.gain` and `o.tint` ([r, g, b]) grade it toward the concept's whites.
 */
// a diorama's grade: the light on each surface (what it shows over its own colour) pushed away from full daylight,
// so shadows deepen and the lit sides stay as they are; a navy trailer stays navy, never black
function __graded(m, k, pivot, floor) {
  m.onBeforeCompile = sh => {
    sh.uniforms.uGradeK = { value: k }; sh.uniforms.uGradeP = { value: pivot }; sh.uniforms.uGradeF = { value: floor };
    sh.fragmentShader = 'uniform float uGradeK, uGradeP, uGradeF;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\n  { vec3 base = max(diffuse, vec3(0.02)), L = gl_FragColor.rgb / base; L = max(max(uGradeP + (L - uGradeP) * uGradeK, L * 0.55), vec3(uGradeF)); gl_FragColor.rgb = clamp(base * L, 0.0, 1.0); }');
  };
  m.customProgramCacheKey = () => `grade${k}_${pivot}_${floor}`;
  return m;
}
function diorama(model, info, light, o_) {
  o_ = o_ || {};
  const gk = o_.contrast ?? 1, gp = o_.pivot ?? 1, lf = o_.lightFloor ?? 0, grade = m => gk === 1 && !lf ? m : __graded(m, gk, gp, lf);
  const tint = new THREE.Color().setRGB(...(o_.tint || [1, 1, 1])).multiplyScalar(o_.gain ?? 1);
  if (light) { light.channel = 1; light.flipY = false; light.colorSpace = THREE.SRGBColorSpace; light.needsUpdate = true; }
  model.traverse(o => {
    if (!o.isMesh) return;
    const src = o.material, col = src && src.color ? src.color.clone() : new THREE.Color(1, 1, 1);
    o.castShadow = o.receiveShadow = false;
    if (/glass/i.test((src && src.name) || '') || /glass/i.test(o.name)) { if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals(); o.material = glass(o_.glass || '#C9DAE8', o_.glassOpacity ?? .34); o.renderOrder = 3; return; }
    if (o.geometry.attributes.color) {
      // light baked at corners that touch or sit inside other pieces comes out black (stacked boxes, a crane's foot on
      // the quay): raised to a floor, so a shadow stays a shadow and never a black speck
      const ca = o.geometry.attributes.color, fl = o_.floor ?? .3;
      if (fl > 0 && !ca.userData?.floored) { for (let i = 0; i < ca.count; i++) for (let c = 0; c < 3; c++) { const v = ca.getComponent(i, c); if (v < fl) ca.setComponent(i, c, fl + (v - fl) * .25 < fl * .8 ? fl * .8 : fl + (v - fl) * .25); } ca.userData = { ...(ca.userData || {}), floored: true }; ca.needsUpdate = true; }
      o.material = grade(new THREE.MeshBasicMaterial({ color: col.multiplyScalar(info.vertex.scale).multiply(tint), vertexColors: true, toneMapped: false }));
    }
    else if (light && o.geometry.attributes.uv1) o.material = grade(new THREE.MeshBasicMaterial({ color: col.multiply(tint), lightMap: light, lightMapIntensity: info.light.intensity, toneMapped: false }));
    else return;
    src?.dispose?.();
  });
  return model;
}
/**
 * Water for a diorama (a river at a port): navy, a little lighter along the quay, slow fine ripples catching the sky,
 * its edges away from the quay fading into the plate so it never ends as a cut slab. `box`: its rectangle in the
 * mesh's own frame [x0, x1, z0, z1]; `quay`: which side the quay is on ('x0' | 'x1' | 'z0' | 'z1').
 */
function water(box, quay) {
  return new THREE.ShaderMaterial({
    transparent: true, toneMapped: false, depthWrite: false,
    uniforms: { uBox: { value: new THREE.Vector4(...box) }, uQ: { value: ['x0', 'x1', 'z0', 'z1'].indexOf(quay || 'z1') }, uTime: { value: 0 } },
    vertexShader: 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec4 uBox; uniform float uQ, uTime; varying vec3 vP;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
void main() {
  vec2 u = vec2((vP.x - uBox.x) / (uBox.y - uBox.x), (vP.z - uBox.z) / (uBox.w - uBox.z));
  float q = uQ < 0.5 ? u.x : uQ < 1.5 ? 1.0 - u.x : uQ < 2.5 ? u.y : 1.0 - u.y;   // 0 at the quay, 1 across
  float along = uQ < 1.5 ? u.y : u.x;
  vec3 c = mix(vec3(0.11, 0.21, 0.34), vec3(0.035, 0.08, 0.16), smoothstep(0.0, 0.8, q));
  float r = noise(vec2(along * 60.0, q * 14.0 + uTime * 0.05)) * noise(vec2(along * 23.0 + 3.0, q * 40.0));
  c += vec3(0.32, 0.42, 0.55) * smoothstep(0.42, 0.62, r) * 0.22;
  float edge = smoothstep(0.0, 0.16, min(along, 1.0 - along)) * (1.0 - smoothstep(0.62, 1.0, q));
  gl_FragColor = vec4(c, edge);
}`,
  });
}

/**
 * A white studio plate (the ground round a diorama, a turntable's floor): a fine grid every `cell` units, a heavier one
 * every five, faint contour lines, its rim fading out from 62% of `r`. Its opacity uniform is what a tier fades.
 */
function plate(r, o) {
  o = o || {};
  const mat = new THREE.ShaderMaterial({
    transparent: true, toneMapped: false,
    uniforms: { uOpacity: { value: 1 }, uR: { value: r }, uCell: { value: o.cell ?? 2 }, uSeed: { value: o.seed ?? 3.1 }, uScale: { value: o.contourScale ?? 40 }, uBase: { value: new THREE.Color(o.base ?? '#E8ECF0') }, uLine: { value: new THREE.Color(o.line ?? '#D2D9E0') }, uContour: { value: new THREE.Color(o.contour ?? '#C3CCD5') }, uFade: { value: o.fade ?? .62 } },
    vertexShader: 'varying vec2 vP; void main() { vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uOpacity, uR, uCell, uSeed, uScale, uFade; uniform vec3 uBase, uLine, uContour; varying vec2 vP;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }
float grid(vec2 p, float c, float w) { vec2 g = abs(fract(p / c - 0.5) - 0.5) * c; vec2 l = 1.0 - smoothstep(vec2(0.0), fwidth(p) * w, g); return max(l.x, l.y); }
void main() {
  float d = length(vP);
  vec3 c = uBase;
  c = mix(c, uLine, grid(vP, uCell, 1.0) * 0.5);
  c = mix(c, uLine * 0.97, grid(vP, uCell * 5.0, 1.4) * 0.55);
  float h = fbm(vP / uScale + uSeed) * 9.0, e = abs(fract(h + 0.5) - 0.5);
  c = mix(c, uContour, (1.0 - smoothstep(0.0, fwidth(h) * 1.2, e)) * 0.5);
  gl_FragColor = vec4(c, (1.0 - smoothstep(uR * uFade, uR, d)) * uOpacity);
}`,
  });
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 96).rotateX(-Math.PI / 2), mat);
  m.renderOrder = -1;
  return m;
}

/**
 * A model lit live (the fleet on its turntable): its paint clear-coated, its chrome and aluminium metal, its occlusion
 * (baked by Blender at its corners) darkening the folds; glass see-through; what is named a glow glowing amber.
 */
function studio(model) {
  model.traverse(c => {
    if (!c.isMesh) return;
    const src = c.material, name = (src && src.name) || '', col = src && src.color ? src.color.clone() : new THREE.Color(1, 1, 1);
    c.castShadow = c.receiveShadow = true;
    if (name === 'glass') { c.material = new THREE.MeshPhysicalMaterial({ color: '#C9DDEE', roughness: .05, metalness: 0, transparent: true, opacity: .27, envMapIntensity: 1.4, depthWrite: false, side: THREE.DoubleSide }); c.castShadow = false; c.renderOrder = 4; return; }
    if (name === 'zoneglow') { c.material = new THREE.MeshBasicMaterial({ color: new THREE.Color('#FFB547').multiplyScalar(.95), toneMapped: false }); glowing(c); c.castShadow = false; c.userData.zone = true; return; }
    const paint = /^(navy|amber|white|cont|contdk|car[wsdbr])$/.test(name);
    c.material = new THREE.MeshPhysicalMaterial({ color: col, roughness: src.roughness ?? .5, metalness: src.metalness ?? 0, vertexColors: !!c.geometry.attributes.color, clearcoat: paint ? .8 : 0, clearcoatRoughness: .18, envMapIntensity: paint ? 1.1 : .9, side: name === 'cabglass' || name === 'carglass' ? THREE.DoubleSide : THREE.FrontSide });
  });
  return model;
}
// places whose sun comes from elsewhere (a studio lit from the camera's side): x, z, radius, the key's yaw and pitch
const __Z = new Map();
function lightZone(key, x, z, r, yaw, pitch) { __Z.set(key, { x, z, r, yaw, pitch }); }

// ---- tiers: what shows at what distance the camera stands from what it looks at (km on the map) ----
const __T = [];
/**
 * `o` shown as the camera comes near ('near': whole closer than a, gone past b) or as it goes far ('far': gone closer
 * than a, whole past b); 'show' switches it at the middle, 'fade' fades it (its materials' opacity), 'grow' raises it
 * out of the ground (its height). Kept until its part is built again.
 */
function tier(o, kind, a, b, how) { __T.push({ o, kind, a, b, how: how || 'show' }); return o; }
/** `o` kept the size on screen it has when the camera stands `ref` away (a truck on the map, near or far). */
const __F = [];
function fixed(o, ref) { __F.push({ o, ref }); return o; }
function __tiers(camera) {
  const reach = camera.position.distanceTo(__v.set(...(camera.userData.target || [0, 0, 0])));
  for (let i = __F.length - 1; i >= 0; i--) { const f = __F[i]; let r = f.o; while (r.parent) r = r.parent; if (!r.isScene) { if (f.seen) __F.splice(i, 1); continue; } f.seen = true; f.o.scale.setScalar(Math.max(.05, Math.min(1.5, reach / f.ref))); }
  for (let i = __T.length - 1; i >= 0; i--) {
    const t = __T[i];
    let root = t.o; while (root.parent) root = root.parent;
    if (!root.isScene) { if (t.seen) __T.splice(i, 1); continue; }
    t.seen = true;
    const s = THREE.MathUtils.smoothstep(reach, t.a, t.b), k = t.kind === 'near' ? 1 - s : s;
    if (t.how === 'show') { t.o.visible = k > .5; continue; }
    t.o.visible = k > .003;
    if (!t.o.visible) continue;
    if (t.how === 'grow') { if (t.sy === undefined) t.sy = t.o.scale.y; t.o.scale.y = Math.max(.002, k) * t.sy; continue; }
    t.o.traverse(c => {
      const ms = c.material ? (Array.isArray(c.material) ? c.material : [c.material]) : [];
      for (const m of ms) {
        if (m.uniforms && m.uniforms.uOpacity) { m.uniforms.uOpacity.value = k; continue; }
        if (m.userData.op === undefined) { m.userData.op = m.opacity; m.userData.tr = m.transparent; }
        m.opacity = m.userData.op * k; m.transparent = m.userData.tr || k < .999;
      }
    });
  }
}

// ---- the world: daylight ----
const __S = { key: null, hemi: null, glow: null, final: null, glowPass: null, pass: null, bloom: null, size: [0, 0] };
function setup(scene, renderer) {
  // no tone mapping: the baked terrain keeps its exact colours; the lights are kept low enough that models do not clip
  renderer.toneMapping = THREE.NoToneMapping; renderer.toneMappingExposure = TUNE.exposure;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  scene.background = new THREE.Color(P.deep);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new ADD.RoomEnvironment(), .04).texture; scene.environmentIntensity = TUNE.env; pm.dispose();
  scene.add(__S.hemi = new THREE.HemisphereLight('#F4F8FF', '#8E99A6', TUNE.hemi));
  __S.hemi.layers.enable(OVER);   // lights light only the layers they are on: the crisp overlay too
  const key = __S.key = new THREE.DirectionalLight('#FFF8EE', TUNE.key); key.castShadow = true; key.layers.enable(OVER);
  key.shadow.mapSize.set(2048, 2048); key.shadow.radius = TUNE.shadowSoft; key.shadow.bias = -.0004; key.shadow.normalBias = .02;
  scene.add(key, key.target);
}
// the sun and its shadow's box follow what the camera looks at, sized to the ground it sees
const __v = new THREE.Vector3();
function __fit(camera) {
  const aim = __v.set(...(camera.userData.target || [0, 0, 0]));
  const dist = camera.position.distanceTo(aim);
  const half = camera.isOrthographicCamera ? (camera.top - camera.bottom) / camera.zoom : Math.max(1, dist * Math.tan((camera.fov || 30) * Math.PI / 360) * 1.8);
  let zn = null; for (const q of __Z.values()) if (Math.hypot(aim.x - q.x, aim.z - q.z) < q.r) zn = q;
  const y = (zn ? zn.yaw : TUNE.keyYaw) * Math.PI / 180, p = (zn ? zn.pitch : TUNE.keyPitch) * Math.PI / 180, R = half * 4;
  const k = __S.key, s = k.shadow.camera;
  k.position.set(aim.x + Math.sin(y) * Math.cos(p) * R, aim.y + Math.sin(p) * R, aim.z - Math.cos(y) * Math.cos(p) * R); k.target.position.copy(aim);
  s.left = -half; s.right = half; s.top = half; s.bottom = -half; s.near = R * .1; s.far = R * 2.2; s.updateProjectionMatrix();
  k.intensity = TUNE.key; k.shadow.radius = TUNE.shadowSoft;
}
// The picture, and over it the bloom of the glow layer alone (three.js's selective bloom): amber keeps its hue and the
// white land, brighter than amber, never glows.
function render(renderer, scene, camera) {
  __fit(camera);
  __tiers(camera);
  scene.environmentIntensity = TUNE.env; __S.hemi.intensity = TUNE.hemi; renderer.toneMappingExposure = TUNE.exposure;
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  if (!__S.final || __S.size[0] !== size.x || __S.size[1] !== size.y) {
    __S.glow?.dispose?.(); __S.final?.dispose?.();
    const gc = __S.glow = new ADD.EffectComposer(renderer, new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType }));
    gc.renderToScreen = false; gc.setPixelRatio(1); gc.setSize(size.x, size.y);
    gc.addPass(__S.glowPass = new ADD.RenderPass(scene, camera));
    __S.glowPass.clearColor = new THREE.Color(0x000000); __S.glowPass.clearAlpha = 1;
    gc.addPass(__S.bloom = new ADD.UnrealBloomPass(new THREE.Vector2(size.x, size.y), TUNE.bloom, TUNE.bloomRadius, 0));
    const fc = __S.final = new ADD.EffectComposer(renderer, new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: 4 }));
    fc.setPixelRatio(1); fc.setSize(size.x, size.y);
    fc.addPass(__S.pass = new ADD.RenderPass(scene, camera));
    fc.addPass(new ADD.ShaderPass(new THREE.ShaderMaterial({
      uniforms: { baseTexture: { value: null }, bloomTexture: { value: gc.renderTarget2.texture } },
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      // added, and where the sum passes white it is scaled down whole (not clipped channel by channel), so amber stays amber
      fragmentShader: 'uniform sampler2D baseTexture, bloomTexture; varying vec2 vUv; void main() { vec3 c = texture2D(baseTexture, vUv).rgb + texture2D(bloomTexture, vUv).rgb; float m = max(max(c.r, c.g), c.b); if (m > 1.0) c /= m; gl_FragColor = vec4(c, 1.0); }',
    }), 'baseTexture'));
    // what is on the OVER layer, drawn over the picture and its bloom (crisp)
    fc.addPass({ enabled: true, needsSwap: false, clear: false, renderToScreen: false, setSize() {}, dispose() {},
      render(r, writeBuffer, readBuffer) {
        const sc = __S.pass.scene, cam = __S.pass.camera, mask = cam.layers.mask, bg = sc.background, ac = r.autoClear;
        r.setRenderTarget(readBuffer); r.autoClear = false; sc.background = null; cam.layers.set(OVER);
        r.clearDepth(); r.render(sc, cam);
        cam.layers.mask = mask; sc.background = bg; r.autoClear = ac;
      } });
    fc.addPass(new ADD.OutputPass());
    __S.size = [size.x, size.y];
  }
  __S.glowPass.scene = scene; __S.glowPass.camera = camera; __S.pass.scene = scene; __S.pass.camera = camera;
  __S.bloom.strength = TUNE.bloom; __S.bloom.radius = TUNE.bloomRadius;
  // a tight glow: mostly the two finest blurs, little of the wide ones (they tinted the navy sea brown round the routes)
  __S.bloom.compositeMaterial.uniforms.bloomFactors.value = [1, .82, .42, .13, .03];
  // the glow layer alone, over black
  const bg = scene.background, mask = camera.layers.mask;
  scene.background = null; camera.layers.set(GLOW);
  __GU.value = 1; __S.glow.render(); __GU.value = 0;
  scene.background = bg; camera.layers.mask = mask;
  __S.final.render();
}
