// ── Pencil (3D): Pencil drawing v2 as a world (docs/channel-design-system-plan.md, PS-05; picked 2026-12-11) ──
// The look is the renderer. What is drawn and how much of it, the system says (library/systems3d/pencil, as DS).
//
// A frame is drawn in four layers, back to front:
//   1. paper: v2's own paper (KIT2D.background, still), then the marks that lie under things, at their places in the
//      world: the ruled ground line and a hatched smudge under each thing (v2's pline and smudge), then v2's grain
//   2. the colour of the world: each form's faces filled with v2's pencil recipe in a shader (strokes on the face, a
//      finer level fading in as the camera comes closer, so a stroke keeps its pencil size), prints over them
//   3. the outline: an edge in an id pass (another thing always; another face of the same thing as both turn to the
//      camera), wobbled by noise anchored in the world, drawn twice, the second fainter and set down-right
//   4. the marks over things: arrows, loops, brackets, leaders, drawn by v2's code at their places in the world
// Colours stay sRGB numbers from paper to screen (as a canvas has them): no lights, no tone mapping.
//
// KIT2D is v2's own code (look.json kit2d): its palette P and TONES, and its helpers.

const P = KIT2D.P, TONES = KIT2D.TONES;
// the look's knobs; the system's line tokens set them (pencilTune)
const TUNE = {
  line: 2.4,          // the outline, frame px
  wobble: 1.3,        // how far it wanders, frame px
  second: 0.4,        // the fainter second pass, set down-right
  offset: [0.7, 0.9], // where the second pass is, frame px right and down
  crease: 0.25,       // how square-on two faces of one thing must be before the line between them shows
  boil: 8,            // how often a thing's line changes while it acts, a second
  light: [-0.6, 0.8, 0.45], // where the light comes from: upper left, a little in front
  lit: 0.5, shade: -0.2,    // a face turned to the light past lit is drawn in its lit tone, away past shade in its shade tone
};

// ── colours ──
const pencilRGB = (hex) => new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace);   // the sRGB numbers as they are
const __mix = (a, b, k) => '#' + pencilRGB(a).lerp(pencilRGB(b), k).getHexString(THREE.LinearSRGBColorSpace).toUpperCase();
const __hex = (x) => String(x).toUpperCase();
// pencilTones(hex) → [shade, lit]: v2's own pairs, or (a colour v2 has none for) a darker and a lighter pencil of it
function pencilTones(hex) {
  const h = __hex(hex);
  if (!TONES[h]) TONES[h] = [__mix(h, P.line, 0.3), __mix(h, P.cream, 0.38)];
  return TONES[h];
}
// a fill's three tones (front, lit, shade), each with its own shade and lit strokes: 9 colours, as the shader takes them
function pencilTriples(hex) {
  const h = __hex(hex), [sh, lit] = pencilTones(h);
  return [h, lit, sh].flatMap(t => [t, ...pencilTones(t)]).map(pencilRGB);
}
// the lane's hero colour (the system's theme): the one bright colour, its lit and shade pencil
function pencilLane(hero, heroLit, heroShade) {
  const h = __hex(hero), l = __hex(heroLit), s = __hex(heroShade);
  P.hero = P.accent = h; P.heroLit = l;
  TONES[h] = [s, l]; TONES[l] = [h, __hex(P.cream)]; TONES[s] = [__hex(P.line), h];
}
function pencilTune(t) { if (t) Object.assign(TUNE, t); }

// ── geometry: every vertex knows its face (which, its normal, its size, whether it is flat) ──
const __shared = new Map();
const pencilShared = (key, make) => { if (!__shared.has(key)) { const v = make(); if (v && v.userData) v.userData.shared = true; __shared.set(key, v); } return __shared.get(key); };
function pencilFaces(g, faceOf) {
  const n = g.attributes.position.count, face = new Float32Array(n), fn = new Float32Array(n * 3), fs = new Float32Array(n * 2), flat = new Float32Array(n);
  const nrm = g.attributes.normal;
  for (let i = 0; i < n; i++) {
    const f = faceOf(i);
    face[i] = f.id; fs[i * 2] = f.size[0]; fs[i * 2 + 1] = f.size[1]; flat[i] = f.flat ? 1 : 0;
    const v = f.n ?? [nrm.getX(i), nrm.getY(i), nrm.getZ(i)];
    fn[i * 3] = v[0]; fn[i * 3 + 1] = v[1]; fn[i * 3 + 2] = v[2];
  }
  g.setAttribute('aFace', new THREE.BufferAttribute(face, 1));
  g.setAttribute('aFaceN', new THREE.BufferAttribute(fn, 3));
  g.setAttribute('aFaceSize', new THREE.BufferAttribute(fs, 2));
  g.setAttribute('aFlat', new THREE.BufferAttribute(flat, 1));
  return g;
}
// a rounded box: six flat faces (0 +x, 1 −x, 2 +y, 3 −y, 4 +z, 5 −z), each with v2's bands
const __FACE_N = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
function pencilBoxGeo(w, h, d, r) {
  r = Math.max(0.5, Math.min(r, w / 2 - 0.01, h / 2 - 0.01, d / 2 - 0.01));
  return pencilShared(`box|${w}|${h}|${d}|${r}`, () => {
    const g = new ADD.RoundedBoxGeometry(w, h, d, 4, r), per = g.attributes.position.count / 6;
    const size = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    return pencilFaces(g, i => { const f = Math.floor(i / per); return { id: f, n: __FACE_N[f], size: size[f], flat: true }; });
  });
}
// a drum standing on its foot: the round side (its tone from the light where it turns), the top and the bottom
function pencilCylGeo(r, h, seg = 40) {
  return pencilShared(`cyl|${r}|${h}|${seg}`, () => {
    const g = new THREE.CylinderGeometry(r, r, h, seg, 1, false), side = (seg + 1) * 2, cap = (g.attributes.position.count - side) / 2;
    return pencilFaces(g, i => i < side ? { id: 0, size: [Math.PI * r, h], flat: false } : i < side + cap ? { id: 1, n: [0, 1, 0], size: [2 * r, 2 * r], flat: true } : { id: 2, n: [0, -1, 0], size: [2 * r, 2 * r], flat: true });
  });
}
// a capsule along x (a pill, a token on its side)
function pencilPillGeo(r, len) {
  return pencilShared(`pill|${r}|${len}`, () => {
    const g = new THREE.CapsuleGeometry(r, Math.max(0.01, len - 2 * r), 8, 32); g.rotateZ(Math.PI / 2);
    return pencilFaces(g, () => ({ id: 0, size: [len, Math.PI * r], flat: false }));
  });
}
// a pipe along points
function pencilTubeGeo(points, r) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)), false, 'centripetal');
  const g = new THREE.TubeGeometry(curve, Math.max(8, points.length * 12), r, 16, false), len = curve.getLength();
  return pencilFaces(g, () => ({ id: 0, size: [len, Math.PI * r], flat: false }));
}

// ── the fill: v2's pfill recipe (lay-in streaks, a lit strip, ragged shade bands, hand strokes, tooth, dark edges) ──
const __FILL_VS = `
attribute float aFace; attribute vec3 aFaceN; attribute vec2 aFaceSize; attribute float aFlat;
#ifdef USE_INSTANCING
attribute float aIK; attribute float aISeed;
#endif
varying vec2 vUv; varying float vFace; varying vec2 vSize; varying float vFlat; varying vec3 vN; varying float vK; varying float vSeed;
uniform float uK; uniform float uSeed;
void main() {
  mat4 m = modelMatrix;
  vK = uK; vSeed = uSeed;
#ifdef USE_INSTANCING
  m = modelMatrix * instanceMatrix; vK = max(uK, aIK); vSeed = uSeed + aISeed;
#endif
  vUv = uv; vFace = aFace; vSize = aFaceSize; vFlat = aFlat;
  vN = normalize(mat3(m) * aFaceN);
  gl_Position = projectionMatrix * viewMatrix * m * vec4(position, 1.0);
}`;
const __FILL_FS = `precision highp float;
uniform vec3 uT[9]; uniform vec3 uW[9]; uniform float uWash; uniform float uA; uniform float uDsf; uniform float uPpu;
uniform vec3 uLight; uniform float uLit; uniform float uShade;
varying vec2 vUv; varying float vFace; varying vec2 vSize; varying float vFlat; varying vec3 vN; varying float vK; varying float vSeed;
float h11(float x) { return fract(sin(x * 127.1 + 311.7) * 43758.5453); }
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn1(float x) { float i = floor(x), f = fract(x); return mix(h11(i), h11(i + 1.0), f); }
float cover(float d, float lw, float aa) { return 1.0 - smoothstep(lw * 0.5 - aa, lw * 0.5 + aa, d); }
float hatch(vec2 t, float gap, float lw, float aa) { float s = (t.x + t.y) / gap; float d = abs(fract(s + 0.5) - 0.5) * gap * 0.7071; return cover(d, lw, max(aa, 0.55)) * 0.85; }
float grain(vec2 t, float size, float dens, float seed) { vec2 c = floor(t / size); float on = step(h21(c + seed * 1.7), dens); return on * (0.35 + 0.65 * h21(c + 31.0 + seed)); }
float seg(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h); }
// one level of pencil: f the place on the face (face units, y down, centred), t the texture place (pencil px), tk pencil
// px per face unit; bands: v2's ragged shade bands right and below (a flat face; a round one is toned by the light)
vec3 pencil(vec2 f, vec2 t, float tk, vec2 sz, vec3 base, vec3 sh, vec3 lit, float seedF, float seed, float aa, float bands) {
  float w = sz.x, h = sz.y, mn = min(w, h), big = step(2600.0, w * h);
  vec2 u = f / sz + 0.5;
  vec3 c = base;
  c = mix(c, sh, 0.26 * hatch(t, 5.0, 1.2, aa));
  float litA = bands * (step(f.x, -w * 0.5 + w * 0.2) + big * step(f.y, -h * 0.5 + h * 0.1));
  c = mix(c, lit, 0.6 * min(litA, 1.0) * hatch(t, 4.0, 1.4, aa));
  float bw = min(w * 0.17, 44.0), bh = min(h * 0.15, 30.0), jg = min(5.0, mn * 0.05), fa = aa / tk;
  float xb = w * 0.5 - bw + (vn1(f.y / 16.0 + seedF * 3.1) - 0.5) * 2.0 * jg;
  float inR = bands * smoothstep(xb - fa, xb + fa, f.x);
  c = mix(c, sh, 0.5 * inR); c = mix(c, sh, 0.5 * inR * hatch(t, 3.0, 1.3, aa));
  float yb = h * 0.5 - bh + (vn1(f.x / 18.0 + seedF * 5.7) - 0.5) * 2.0 * jg;
  c = mix(c, sh, 0.3 * bands * smoothstep(yb - fa, yb + fa, f.y));
  c = mix(c, lit, 0.3 * grain(t, 2.0, 0.22, seed));
  c = mix(c, sh, 0.22 * big * grain(t, 2.0, 0.16, seed + 9.0));
  // hand-laid strokes: short diagonals gathering lower-right, lighter flat ones upper-left
  if (mn > 14.0) {
    float L = clamp(mn * 0.14, 4.0, 15.0), cs = L * 2.2;
    vec2 cell = floor(t / cs);
    float dS = 1e9, dL = 1e9;
    float pS = clamp(cs * cs / 420.0 * 2.0 * u.x * 1.33 * pow(max(u.y, 0.02), 0.33), 0.0, 0.95);
    float pL = clamp(cs * cs / 840.0 * 0.5 / sqrt(max(u.x * u.y, 0.01)), 0.0, 0.9) * step(u.x, 0.9) * step(u.y, 0.9);
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec2 cc = cell + vec2(float(i), float(j));
      float g = h21(cc + seed * 2.3), an = -0.95 + (g - 0.5) * 0.5, l = L * (0.6 + g);
      vec2 m = (cc + vec2(h21(cc + 5.1), h21(cc + 9.7))) * cs, dir = vec2(cos(an), sin(an)) * l * 0.5;
      if (h21(cc + 17.3 + seed) < pS) dS = min(dS, seg(t, m - dir, m + dir));
      vec2 m2 = (cc + vec2(h21(cc + 41.1), h21(cc + 43.7))) * cs; float ml = l * 0.65;
      if (h21(cc + 23.9 + seed) < pL) dL = min(dL, seg(t, m2 + vec2(-ml, 0.8), m2 + vec2(ml, -0.8)));
    }
    c = mix(c, sh, 0.5 * cover(dS, 1.1, aa));
    c = mix(c, lit, 0.55 * cover(dL, 1.3, aa));
  }
  // long lay-in streaks on a big face, placed on the face
  if (big > 0.5) {
    float ns = clamp(floor(h / 26.0 + 0.5), 2.0, 6.0);
    for (int j = 0; j < 6; j++) {
      if (float(j) >= ns) break;
      float fj = float(j), yy = -h * 0.5 + h * (fj + 0.5 + (h11(seedF + 31.0 + fj) - 0.5) * 0.5) / ns;
      float xa = -w * 0.5 + w * h11(seedF + 32.0 + fj) * 0.15, xe = w * 0.5 - w * (0.18 + h11(seedF + 33.0 + fj) * 0.2);
      float k = clamp((f.x - xa) / max(xe - xa, 1.0), 0.0, 1.0), ye = yy + (h11(seedF + 34.0 + fj) - 0.5) * 3.0 * k;
      float d = length(vec2(f.x - clamp(f.x, xa, xe), f.y - ye)) * tk;
      float odd = mod(fj, 2.0);
      c = mix(c, odd > 0.5 ? sh : lit, (odd > 0.5 ? 0.5 : 0.55) * cover(d, odd > 0.5 ? 1.1 : 1.3, aa));
    }
  }
  // darker strokes hugging the edge
  float de = min(w * 0.5 - abs(f.x), h * 0.5 - abs(f.y)) * tk;
  c = mix(c, sh, 0.32 * (1.0 - smoothstep((big > 0.5 ? 3.0 : 1.5) - aa, (big > 0.5 ? 3.0 : 1.5) + aa, de)));
  return c;
}
// strokes on the face, a finer level fading in as the camera comes closer, so a stroke keeps its pencil size on screen
vec3 levels(vec2 f, vec2 sz, vec3 base, vec3 sh, vec3 lit, float seed, float bands) {
  float lz = log2(max(uPpu, 0.25)), k = floor(lz), fr = smoothstep(0.15, 0.85, lz - k);
  float s0 = exp2(k), s1 = exp2(k + 1.0), aa = 0.75 / uDsf;
  vec3 c0 = pencil(f, f * s0, s0, sz, base, sh, lit, seed, seed + 101.0 * k, aa, bands);
  return fr > 0.001 ? mix(c0, pencil(f, f * s1, s1, sz, base, sh, lit, seed, seed + 101.0 * (k + 1.0), aa, bands), fr) : c0;
}
void main() {
  vec2 sz = max(vSize, vec2(1.0));
  vec2 f = vec2(vUv.x - 0.5, 0.5 - vUv.y) * sz;
  float seed = vSeed + floor(vFace + 0.5) * 7.0;
  // the tone: front, lit or shade, by how the face turns to the light (a round face by where it turns, with a ragged edge)
  float dl = dot(normalize(vN), uLight) + (1.0 - vFlat) * (vn1(f.x / 9.0 + f.y / 23.0 + seed) - 0.5) * 0.16;
  int ti = dl > uLit ? 1 : dl < uShade ? 2 : 0;
  vec3 base = uT[ti * 3], sh = uT[ti * 3 + 1], lit = uT[ti * 3 + 2];
  if (uWash > 0.5 && vK > 0.001) { base = mix(base, uW[ti * 3], vK); sh = mix(sh, uW[ti * 3 + 1], vK); lit = mix(lit, uW[ti * 3 + 2], vK); }
  vec3 c = levels(f, sz, base, sh, lit, seed, vFlat);
  gl_FragColor = vec4(c, uA);
}`;
// pencilMaterial(o): the fill of a thing in fill (a colour), washed toward wash by k; seed picks its strokes
function pencilMaterial(o) {
  const m = new THREE.ShaderMaterial({
    vertexShader: __FILL_VS, fragmentShader: __FILL_FS,
    uniforms: {
      uT: { value: pencilTriples(o.fill) }, uW: { value: pencilTriples(o.wash ?? o.fill) }, uWash: { value: o.wash ? 1 : 0 }, uK: { value: o.k ?? 0 },
      uSeed: { value: o.seed ?? 1 }, uA: { value: 1 }, uDsf: { value: 1 }, uPpu: { value: 1 },
      uLight: { value: new THREE.Vector3(...TUNE.light).normalize() }, uLit: { value: TUNE.lit }, uShade: { value: TUNE.shade },
    },
  });
  m.userData.pencil = 'fill';
  return m;
}
// pencilMesh(geo, o): a thing's mesh, in the pencil fill
function pencilMesh(geo, o) {
  const mesh = new THREE.Mesh(geo, pencilMaterial(o));
  mesh.userData.pencil = 'fill';
  return mesh;
}
const pencilBox = (w, h, d, r, o) => pencilMesh(pencilBoxGeo(w, h, d, r), o);
const pencilCyl = (r, h, o) => pencilMesh(pencilCylGeo(r, h), o);
const pencilPill = (r, len, o) => pencilMesh(pencilPillGeo(r, len), o);
const pencilTube = (points, r, o) => pencilMesh(pencilTubeGeo(points, r), o);
// pencilMany(geo, n, o): one unit drawn n times as instances; o.place(i) → {x, y, z, k (wash), seed}
function pencilMany(geo, n, o) {
  const g = geo.clone();
  g.setAttribute('aIK', new THREE.InstancedBufferAttribute(new Float32Array(n), 1));
  g.setAttribute('aISeed', new THREE.InstancedBufferAttribute(new Float32Array(n), 1));
  const mesh = new THREE.InstancedMesh(g, pencilMaterial(o), n);
  mesh.userData.pencil = 'fill';
  const mx = new THREE.Matrix4();
  mesh.userData.setUnit = (i, u) => {
    mx.makeTranslation(u.x ?? 0, u.y ?? 0, u.z ?? 0); mesh.setMatrixAt(i, mx); mesh.instanceMatrix.needsUpdate = true;
    g.attributes.aIK.setX(i, u.k ?? 0); g.attributes.aIK.needsUpdate = true;
    g.attributes.aISeed.setX(i, u.seed ?? i * 3.7); g.attributes.aISeed.needsUpdate = true;
  };
  for (let i = 0; i < n; i++) mesh.userData.setUnit(i, o.place ? o.place(i) : {});
  mesh.computeBoundingBox(); mesh.computeBoundingSphere();
  return mesh;
}

// whether the board's picture `id` has loaded (a print that draws it with KIT2D.pic keys its state on this, so it is
// painted again once the picture is in)
function pencilPicReady(id) { const a = (globalThis.__ASSETS || {})[id]; return !!(a && a.img); }

// ── prints: canvas drawing on a face (eyes, code, a chart, a chip), its colours exact ──
const __PRINT_VS = `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const __PRINT_FS = `precision highp float; uniform sampler2D map; uniform float uA; varying vec2 vUv;
void main() { vec4 t = texture2D(map, vUv); if (t.a < 0.004) discard; gl_FragColor = vec4(t.rgb, t.a * uA); }`;
function pencilPrintMaterial(tex) {
  tex.colorSpace = THREE.NoColorSpace;
  const m = new THREE.ShaderMaterial({ vertexShader: __PRINT_VS, fragmentShader: __PRINT_FS, uniforms: { map: { value: tex }, uA: { value: 1 } }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  m.map = tex;   // (DS.reprint marks it changed as material.map)
  m.userData.pencil = 'print';
  return m;
}

// ── marks: v2's lines drawn at their places in the world, on the screen layer under things or over them ──
// pencilMark(layer, draw, state): an object that draws draw(c, m) on its layer every frame it shows; m.at(v) is where a
// point of its own space is in frame px, m.rect(obj) where a thing is ([x, y, w, h]), m.a its alpha (its node's fade).
// state is anything its drawing depends on besides where it is (the layer is drawn again when it changes).
const __NO_GEO = new THREE.BufferGeometry(); __NO_GEO.userData.shared = true;
function pencilMark(layer, draw, state) {
  const o = new THREE.Mesh(__NO_GEO, new THREE.MeshBasicMaterial({ visible: false }));
  o.userData.pencilMark = { layer, draw, state: state ?? null };
  o.frustumCulled = false;
  return o;
}

// ── the frame ──
const __ID_VS = `attribute float aFace; attribute vec3 aFaceN;
varying float vFace; varying float vFacing; varying float vInst;
void main() {
  mat4 m = modelMatrix; vInst = 0.0;
#ifdef USE_INSTANCING
  m = modelMatrix * instanceMatrix; vInst = float(gl_InstanceID);
#endif
  vec4 mv = viewMatrix * m * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
  vec3 n = normalize(mat3(viewMatrix) * normalize(mat3(m) * aFaceN));
  vec3 v = isOrthographic ? vec3(0.0, 0.0, 1.0) : normalize(-mv.xyz);
  vFacing = dot(n, v); vFace = aFace;
}`;
// a solid print (o.solid: a card standing in front of things) in the id pass: where its picture is, it hides what is
// behind from the outline and gets the look's own outline round its edge
const __ID_PRINT_FS = `precision highp float; uniform sampler2D map; uniform float uId; uniform float uA; varying vec2 vUv;
void main() { if (texture2D(map, vUv).a < 0.5) discard; gl_FragColor = vec4(uId, 0.0, 1.0, min(uA, 0.999)); }`;
const __ID_FS = `precision highp float; uniform float uId; uniform float uBoil; uniform float uA; varying float vFace; varying float vFacing; varying float vInst;
void main() { gl_FragColor = vec4(uId + floor(vInst + 0.5), vFace, vFacing, uBoil + min(uA, 0.999)); }`;
const __LINE_FS = `precision highp float;
uniform sampler2D tPaper; uniform sampler2D tCol; uniform sampler2D tOver; uniform highp sampler2D tId; uniform highp sampler2D tDepth;
uniform vec2 uRes; uniform mat4 uInvPV; uniform mat4 uPV; uniform vec3 uRight; uniform float uDsf; uniform float uFacingT; uniform vec3 uLine;
uniform float uLw; uniform float uWob; uniform float uLine2; uniform vec2 uOff;
varying vec2 vUv;
vec4 idAt(vec2 p) { return texelFetch(tId, clamp(ivec2(p), ivec2(0), ivec2(uRes) - 1), 0); }
float depthAt(vec2 p) { return texelFetch(tDepth, clamp(ivec2(p), ivec2(0), ivec2(uRes) - 1), 0).r; }
float alphaOf(vec4 s) { return s.x < 0.5 ? 0.0 : fract(s.w) > 0.0 ? fract(s.w) : 1.0; }
// how strongly two samples are split by a line: another thing always; another face of the same thing fades in as both
// faces turn to the camera, so a crease never pops on or off as the camera turns; as strong as the more opaque side
float differs(vec4 a, vec4 b) {
  float k = 0.0;
  if (abs(a.x - b.x) > 0.5) k = 1.0;
  else if (a.x > 0.5 && abs(a.y - b.y) > 0.5) k = smoothstep(uFacingT * 0.4, uFacingT * 1.4, min(a.z, b.z));
  return k * max(alphaOf(a), alphaOf(b));
}
float edge(vec2 q, float r) {
  vec4 c = idAt(q); float hit = 0.0;
  for (int k = 0; k < 12; k++) {
    float an = float(k) * 0.5236; vec2 o = vec2(cos(an), sin(an));
    hit = max(hit, differs(c, idAt(q + o * r)));
    hit = max(hit, differs(c, idAt(q + o * r * 0.5)));
  }
  return hit;
}
float h31(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float vnoise(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z); }
vec3 worldAt(vec2 p, float d) { vec4 w = uInvPV * vec4(p / uRes * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); return w.xyz / w.w; }
// the wobble at p: noise at the place in the world under it (the nearest surface), one size on screen at any zoom (the
// octave of the zoom, the next fading in), so a still thing never boils; a thing that acts steps its boil
vec2 wob(vec2 p, float amp, float seed) {
  float best = 2.0, boil = 0.0;
  vec2 taps[5] = vec2[5](vec2(0.0), vec2(5.0, 0.0), vec2(-5.0, 0.0), vec2(0.0, 5.0), vec2(0.0, -5.0));
  for (int k = 0; k < 5; k++) { vec2 q = p + taps[k] * uDsf; vec4 s = idAt(q); if (s.x > 0.5) { float d = depthAt(q); if (d < best) { best = d; boil = floor(s.w); } } }
  if (best > 1.5) return vec2(0.0);
  vec3 w = worldAt(p, best);
  vec4 a = uPV * vec4(w, 1.0), b = uPV * vec4(w + uRight, 1.0);
  float css = length((a.xy / a.w - b.xy / b.w) * 0.5 * uRes) / uDsf, lz = log2(max(css, 0.05)), k = floor(lz), fr = smoothstep(0.1, 0.9, lz - k);
  vec3 w0 = w * exp2(k) / 26.0, w1 = w * exp2(k + 1.0) / 26.0;
  float s0 = seed + boil * 17.1 + k * 7.3, s1 = seed + boil * 17.1 + (k + 1.0) * 7.3;
  vec2 n0 = vec2(vnoise(w0 + s0), vnoise(w0 + s0 + 31.7)), n1 = vec2(vnoise(w1 + s1), vnoise(w1 + s1 + 31.7));
  return (mix(n0, n1, fr) * 2.0 - 1.0) * amp * uDsf;
}
// the line's cover at p, antialiased: four samples on a rotated grid, only where a line is near (the renderer draws the
// picture at the size it is shown, with no supersampling of its own)
float line(vec2 p, float r) {
  if (edge(p, r + 1.0) <= 0.0) return 0.0;
  return 0.25 * (edge(p + vec2(0.125, 0.375), r) + edge(p + vec2(-0.375, 0.125), r) + edge(p + vec2(0.375, -0.125), r) + edge(p + vec2(-0.125, -0.375), r));
}
void main() {
  vec2 p = gl_FragCoord.xy;
  vec3 paper = texture2D(tPaper, vUv).rgb;
  vec4 col = texture2D(tCol, vUv);           // premultiplied
  vec4 over = texture2D(tOver, vUv);         // straight
  vec3 c = col.rgb + paper * (1.0 - col.a);
  float l1 = line(p + wob(p, uWob, 0.0), uLw * 0.5 * uDsf);
  vec2 off = uOff * uDsf;
  float l2 = line(p - off + wob(p - off, uWob * 1.45, 13.0), uLw * 0.55 * 0.5 * uDsf);
  float la = max(l1 * 0.9, l2 * uLine2);
  c = mix(c, uLine, la);
  c = mix(c, over.rgb, over.a);
  gl_FragColor = vec4(c, 1.0);
}`;

// what a renderer keeps between frames (its targets, its screen layers)
const __frames = new WeakMap();
function __state(renderer) {
  let s = __frames.get(renderer);
  if (s) return s;
  const layer = () => { const cv = document.createElement('canvas'); const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.NoColorSpace; tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = false; return { cv, c: cv.getContext('2d'), tex, key: '' }; };
  const line = new THREE.ShaderMaterial({
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: __LINE_FS, depthTest: false, depthWrite: false,
    uniforms: {
      tPaper: { value: null }, tCol: { value: null }, tOver: { value: null }, tId: { value: null }, tDepth: { value: null },
      uRes: { value: new THREE.Vector2() }, uInvPV: { value: new THREE.Matrix4() }, uPV: { value: new THREE.Matrix4() }, uRight: { value: new THREE.Vector3() },
      uDsf: { value: 1 }, uFacingT: { value: TUNE.crease }, uLine: { value: pencilRGB(P.line) }, uLw: { value: TUNE.line }, uWob: { value: TUNE.wobble }, uLine2: { value: TUNE.second }, uOff: { value: new THREE.Vector2() },
    },
  });
  const quad = new THREE.Scene(); quad.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), line));
  s = { w: 0, h: 0, rtId: null, rtCol: null, paper: layer(), under: layer(), over: layer(), base: null, line, quad, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), ids: new Map() };
  __frames.set(renderer, s);
  return s;
}
function __resize(s, w, h) {
  if (s.w === w && s.h === h) return;
  s.rtId?.dispose(); s.rtCol?.dispose();
  s.rtId = new THREE.WebGLRenderTarget(w, h, { type: THREE.FloatType, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: new THREE.DepthTexture(w, h, THREE.FloatType) });
  s.rtCol = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, samples: 4 });
  for (const l of [s.paper, s.under, s.over]) { l.cv.width = w; l.cv.height = h; l.key = ''; l.tex.dispose(); }
  s.base = null; s.w = w; s.h = h;
}
// the paper, still: v2's own, drawn once a size
function __paperBase(s, k) {
  if (s.base) return s.base;
  const cv = document.createElement('canvas'); cv.width = s.w; cv.height = s.h;
  const c = cv.getContext('2d'); c.setTransform(k, 0, 0, k, 0, 0);
  KIT2D.background(c, 0);
  return (s.base = cv);
}
// where the drawing's things are on the screen, for the marks
function __screen(camera, fw, fh) {
  const v = new THREE.Vector3(), box = new THREE.Box3();
  const at = (p, obj) => { v.set(p[0] ?? 0, p[1] ?? 0, p[2] ?? 0); if (obj) v.applyMatrix4(obj.matrixWorld); v.project(camera); return [(v.x + 1) / 2 * fw, (1 - v.y) / 2 * fh]; };
  const rect = (obj) => {
    box.setFromObject(obj); if (box.isEmpty()) return null;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let i = 0; i < 8; i++) { const [x, y] = at([i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z]); x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    return [x0, y0, x1 - x0, y1 - y0];
  };
  return { at, rect, box: (obj) => { box.setFromObject(obj); return box; } };
}
const __shown = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
const __alphaOf = (o) => { let a = null; o.traverse(m => { if (a === null && m.isMesh && m.material && !Array.isArray(m.material) && m.userData.pencil) a = m.material.opacity ?? 1; }); return a ?? 1; };
const __r2 = (x) => Math.round(x * 4) / 4;

function setup(scene, renderer) {
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = false;
  scene.background = null;
}

function render(renderer, scene, camera) {
  const s = __state(renderer), size = renderer.getDrawingBufferSize(new THREE.Vector2());
  const W2 = size.x, H2 = size.y, k = Math.max(W2, H2) / 1600, FW = W2 / k, FH = H2 / k;
  __resize(s, W2, H2);
  scene.updateMatrixWorld(); camera.updateMatrixWorld();
  // what always faces the camera (a tag): turned to it, in its parent's space
  const cq = new THREE.Quaternion(), pq = new THREE.Quaternion();
  camera.getWorldQuaternion(cq);
  scene.traverse(o => { if (o.userData.face === 'camera') { (o.parent ? o.parent.getWorldQuaternion(pq) : pq.identity()); o.quaternion.copy(pq.invert().multiply(cq)); o.updateMatrixWorld(true); } });
  const sc = __screen(camera, FW, FH), right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0).normalize();
  const fills = [], prints = [], others = [], marks = [], smudges = [];
  scene.traverse(o => {
    if (o.userData.smudge && __shown(o)) smudges.push(o);
    if (o.userData.pencilMark) { if (__shown(o)) marks.push(o); return; }
    if (!o.isMesh || !o.visible || o.isLineSegments2 || o.isLine2) return;
    const kind = o.userData.pencil ?? (o.material && o.material.userData && o.material.userData.pencil);
    if (kind === 'fill') fills.push(o); else if (kind === 'print' || o.userData.flat) prints.push(o); else others.push(o);
  });
  // the fill's strokes at the size this thing is seen at: frame px per unit of its own
  const cv = new THREE.Vector3(), wp = new THREE.Vector3(), ws = new THREE.Vector3();
  for (const m of fills) {
    const u = m.material.uniforms; if (!u) continue;
    if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
    m.getWorldPosition(wp); m.getWorldScale(ws);
    const a = sc.at([wp.x, wp.y, wp.z]), b = sc.at([wp.x + right.x, wp.y + right.y, wp.z + right.z]);
    u.uPpu.value = Math.max(0.05, Math.hypot(b[0] - a[0], b[1] - a[1]) * Math.max(ws.x, ws.y, ws.z));
    u.uDsf.value = k; u.uA.value = m.material.opacity ?? 1;
    u.uLight.value.set(...TUNE.light).normalize(); u.uLit.value = TUNE.lit; u.uShade.value = TUNE.shade;
  }
  // (a fading print's material is a copy: it draws the print's own canvas)
  for (const m of prints) { const u = m.material.uniforms; if (!u) continue; if (u.uA) u.uA.value = m.material.opacity ?? 1; if (u.map && m.userData.ds && m.userData.ds.tex) u.map.value = m.userData.ds.tex; }

  // 1. the id pass: what is where, its face, how square-on, its alpha and boil
  let next = 1;
  const keep = new Map();
  for (const m of [...fills, ...others]) {
    let im = m.userData.pencilId;
    if (!im) im = m.userData.pencilId = new THREE.ShaderMaterial({ vertexShader: __ID_VS, fragmentShader: __ID_FS, uniforms: { uId: { value: 0 }, uBoil: { value: 0 }, uA: { value: 1 } }, side: THREE.FrontSide });
    im.uniforms.uId.value = next; next += m.isInstancedMesh ? m.count : 1;
    im.uniforms.uBoil.value = Math.max(0, Math.floor(m.userData.boil ?? __boilOf(m)));
    im.uniforms.uA.value = (Array.isArray(m.material) ? 1 : m.material.opacity ?? 1);
    keep.set(m, m.material); m.material = im;
  }
  const hidden = [];
  for (const m of prints) {
    if (!m.userData.solid || !m.material.uniforms || (m.material.opacity ?? 1) < 0.02) { hidden.push(m); m.visible = false; continue; }
    let im = m.userData.pencilIdPrint;
    if (!im) im = m.userData.pencilIdPrint = new THREE.ShaderMaterial({ vertexShader: __PRINT_VS, fragmentShader: __ID_PRINT_FS, uniforms: { map: { value: null }, uId: { value: 0 }, uA: { value: 1 } }, side: THREE.DoubleSide });
    im.uniforms.map.value = m.material.uniforms.map.value; im.uniforms.uId.value = next++; im.uniforms.uA.value = m.material.opacity ?? 1;
    keep.set(m, m.material); m.material = im;
  }
  scene.traverse(o => { if ((o.isLine || o.isPoints || o.isSprite || o.isLineSegments2 || o.isLine2) && o.visible) { hidden.push(o); o.visible = false; } });
  const bg = scene.background; scene.background = null;
  renderer.setRenderTarget(s.rtId); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, camera);
  for (const [m, mat] of keep) m.material = mat;
  for (const o of hidden) o.visible = true;
  // 2. the colour of the world (others: a model not yet given the pencil finish draws as it is)
  renderer.setRenderTarget(s.rtCol); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, camera);
  scene.background = bg;

  // 3. the screen layers: paper with the marks under things, and the marks over them, drawn again when they change
  const under = [], over = [];
  for (const o of marks) (o.userData.pencilMark.layer === 'over' ? over : under).push(o);
  const camKey = [...camera.matrixWorld.elements, ...camera.projectionMatrix.elements].map(x => x.toFixed(3)).join(',');
  const markKey = (o) => JSON.stringify([o.matrixWorld.elements.map(__r2), o.userData.pencilMark.state, __r2(o.material.opacity ?? 1), (o.userData.pencilMark.track || []).map(t => t.matrixWorld.elements.map(__r2))]);
  const smudgeOf = (o) => {
    const b = sc.box(o); if (b.isEmpty()) return null;
    const pts = [[b.min.x, b.min.z], [b.max.x, b.min.z], [b.max.x, b.max.z], [b.min.x, b.max.z]].map(([x, z]) => sc.at([x, 0, z]));
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), bw = Math.max(...xs) - Math.min(...xs), bh = Math.max(...ys) - Math.min(...ys);
    const o2 = o.userData.smudge, lift = Math.max(0, b.min.y), a = (o2.a ?? 1) * __alphaOf(o) * Math.max(0, 1 - lift / (o2.reach ?? 240));
    const width = bw * (o2.spread ?? 1.15);
    return a > 0.01 && width > 1 ? [__r2((Math.min(...xs) + Math.max(...xs)) / 2), __r2((Math.min(...ys) + Math.max(...ys)) / 2 + 2), __r2(width), __r2(Math.max(5, width * 0.05, bh * 0.55)), __r2(a), o2.seed ?? 17] : null;
  };
  const smudged = smudges.map(smudgeOf).filter(Boolean);
  const draw = (l, list, key, paint) => {
    if (l.key === key) return;
    l.c.setTransform(1, 0, 0, 1, 0, 0); l.c.clearRect(0, 0, W2, H2); l.c.setTransform(k, 0, 0, k, 0, 0);
    paint(l.c);
    l.key = key; l.tex.needsUpdate = true;
  };
  const mark = (c, o) => {
    const pm = o.userData.pencilMark, a = o.material.opacity ?? 1; if (a <= 0.01) return;
    c.save(); c.globalAlpha = a;
    try { pm.draw(c, { at: (p) => sc.at(p, o), rect: sc.rect, a, state: pm.state }); } catch (e) { console.warn(`[pencil] a mark did not draw: ${e.message}`); }
    c.restore();
  };
  draw(s.paper, under, `${camKey}|${JSON.stringify(smudged)}|${under.map(markKey).join(';')}`, (c) => {
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(__paperBase(s, k), 0, 0); c.restore();
    for (const o of under) mark(c, o);
    smudged.forEach(([x, y, w, h, a, seed]) => KIT2D.smudge(c, x, y, w, { h, a, seed }));
    KIT2D.overlay(c, 0);
  });
  draw(s.over, over, `${camKey}|${over.map(markKey).join(';')}`, (c) => { for (const o of over) mark(c, o); });

  // 4. the outline over the colour, on the paper, the marks over all, to the screen
  const pv = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), u = s.line.uniforms;
  u.tPaper.value = s.paper.tex; u.tCol.value = s.rtCol.texture; u.tOver.value = s.over.tex; u.tId.value = s.rtId.texture; u.tDepth.value = s.rtId.depthTexture;
  u.uRes.value.set(W2, H2); u.uPV.value.copy(pv); u.uInvPV.value.copy(pv).invert(); u.uRight.value.copy(right);
  u.uDsf.value = k; u.uFacingT.value = TUNE.crease; u.uLine.value = pencilRGB(P.line); u.uLw.value = TUNE.line; u.uWob.value = TUNE.wobble; u.uLine2.value = TUNE.second;
  u.uOff.value.set(TUNE.offset[0], -TUNE.offset[1]);
  renderer.setRenderTarget(null); renderer.render(s.quad, s.cam);
}
// a thing's boil: set by what it is doing (DS.boil), inherited from the node it belongs to
function __boilOf(m) { for (let p = m; p; p = p.parent) if (p.userData.boil != null) return p.userData.boil; return 0; }
