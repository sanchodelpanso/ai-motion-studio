// Phase 0 of docs/channel-design-system-plan.md (PS-05): the Pencil drawing v2 look (library/looks/penil-drawing.json)
// drawn in 3D three ways, beside v2's own 2D drawing of the same scene. One test scene: the box mascot, a row of
// columns, a code card, a chip and the ground line.
//
//   ?mode=v2                         the scene drawn by v2's own canvas helpers (the target)
//   ?mode=v2scene&id=<app>&t=<s>     one of v2's own sample scenes
//   ?mode=3d&cand=A|B|C&shot=front|tq|plan|push|orbit&t=<0..1>&units=200
//
// A printed faces: v2's pfill paints each face of a box into a texture (strokes grow with the zoom, reprinted per shot)
// B object-space shader: the same recipe in GLSL on the face, strokes stay pencil-sized as the zoom changes
// C screen-space shader: strokes in screen pixels, pinned to each object's centre
//
// Common to all three: the outline is a pass over an id buffer (object, face, how square-on the face is), wobbled by
// noise anchored in the world and drawn twice (a fainter pass down-right); paper, the ground line and the contact
// smudges are v2's own canvas code on a screen-fixed layer under the 3D picture, at the projected places; eyes and the
// code are v2's canvas code printed on decals; the chip is v2's chip on a layer over everything.
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/dm-mono/500.css';
import '@fontsource/roboto-condensed/700.css';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { animaticSource } from '/src/storyboard/animatic.ts';

THREE.ColorManagement.enabled = false;
const Q = new URLSearchParams(location.search);
const W = 1600, H = 900, DSF = Number(Q.get('dsf') ?? 2);
const MODE = Q.get('mode') ?? '3d', CAND = (Q.get('cand') ?? 'A').toUpperCase(), UNITS = Number(Q.get('units') ?? 0);
const GY = 620; // the ground line's height in the home frame (css px from the top)

// ── v2's code, compiled as the app compiles it, with its helpers handed out ──
async function pencilKit() {
  const look = await (await fetch('/library/looks/penil-drawing.json')).json();
  const v2 = look.versions.find(v => v.id === 'v2');
  const names = ['pfill', 'pbox', 'wobRR', 'smudge', 'chip', 'mascot', 'block', 'ground', 'pline', 'tx', 'texture', 'P', 'TONES', 'hash', 'rr', 'FM', 'FD', 'title', 'caption', 'focus', 'paper', 'background', 'overlay', 'clamp', 'lerp'];
  const expose = `globalThis.__pencil = {${names.map(n => `${n}: typeof ${n} === 'undefined' ? null : ${n}`).join(', ')}};\nfunction draw(c, s, d) {}`;
  new Function(animaticSource(v2.sketch.style, expose, 'cut').source)();
  return { K: globalThis.__pencil, v2 };
}

const canvas = id => {
  const c = document.getElementById(id);
  c.width = W * DSF; c.height = H * DSF;
  return c;
};
const ctx2d = id => { const c = canvas(id).getContext('2d'); c.setTransform(DSF, 0, 0, DSF, 0, 0); return c; };

await Promise.all(['500 20px "JetBrains Mono"', '500 20px "DM Mono"', '700 40px "Roboto Condensed"'].map(f => document.fonts.load(f)));
const { K, v2 } = await pencilKit();
const PUTTY = K.P.putty, HERO = K.P.hero, CREAM = K.P.cream, RUST = K.P.rust;

// ── the scene, in world units: 1 unit = 1 px of the home frame; y up, the ground is y = 0 ──
const MASCOT = { x: -445, sc: 0.7 };
const COLS = { x0: -255, step: 62, w: 44, hs: [120, 205, 90, 250, 150, 64, 185, 225], hero: 3 };
const CARD = { x: 405, w: 220, h: 150, d: 14 };
const CODE = ['for i in range(n):', '  for j in range(n-1-i):', '    if a[j] > a[j+1]:', '      swap(a, j, j+1)'];

function drawFace(c) { // the mascot's eyes and cheeks, as v2's mascot() draws them; origin at the body's centre, y down
  c.save();
  c.lineCap = 'round';
  for (const side of [-1, 1]) {
    c.save();
    c.translate(side * 42, -12);
    c.fillStyle = K.P.line;
    K.wobRR(c, 18, 34, 7, 3 + 40 + side, 0.6); c.fill();
    c.fillStyle = K.P.cream; c.globalAlpha = 0.92;
    K.rr(c, -5, -13, 4.5, 7.5, 2); c.fill();
    c.restore();
  }
  c.strokeStyle = K.P.rust; c.lineWidth = 1.6; c.globalAlpha = 0.65;
  c.beginPath();
  for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
    const px = side * 66 + (i - 1) * 7, py = 20;
    c.moveTo(px - 3, py + 5); c.lineTo(px + 3, py - 5);
  }
  c.stroke();
  c.restore();
}
function drawCode(c) { // the card's print: a file name, four lines of code, the compare line washed orange; origin at the card's centre
  c.save();
  K.caption(c, 'bubble.py', -96, -56, { size: 10, spacing: 3 });
  c.save();
  c.translate(2, -2 + 26 * 2 - 30);
  K.wobRR(c, 206, 22, 6, 9, 0.6);
  c.globalAlpha = 0.85;
  K.pfill(c, 206, 22, HERO, RUST, K.P.heroLit, 5);
  c.restore();
  c.font = K.FM(13, 500); c.fillStyle = K.P.line; c.textBaseline = 'middle'; c.textAlign = 'left';
  CODE.forEach((l, i) => c.fillText(l, -96, -30 + 26 * i));
  c.restore();
}

// ── the target: the same scene drawn by v2 in 2D ──
function drawV2Scene(c) {
  K.background(c, 0);
  K.ground(c, GY, 1, { x0: 150, x1: 1450 });
  K.mascot(c, 800 + MASCOT.x, GY - 106 * MASCOT.sc, MASCOT.sc, { look: 'open', arms: 'down' });
  COLS.hs.forEach((h, i) => K.pbox(c, 800 + COLS.x0 + i * COLS.step, GY - h / 2, COLS.w, h, { fill: i === COLS.hero ? HERO : PUTTY, r: 8, smudge: true, seed: 10 + i }));
  K.pbox(c, 800 + CARD.x, GY - CARD.h / 2, CARD.w, CARD.h, { fill: CREAM, r: 10, smudge: true, seed: 50 });
  c.save(); c.translate(800 + CARD.x, GY - CARD.h / 2); drawCode(c); c.restore();
  K.overlay(c, 0);
}
function chips(c, text, sub) {
  K.chip(c, text, 96, 828, 1, { star: true, align: 'left', size: 22 });
  if (sub) K.caption(c, sub, 1504, 72, { align: 'right', size: 16, spacing: 5 });
}

if (MODE === 'v2' || MODE === 'v2scene') {
  document.getElementById('gl').style.display = 'none';
  const c = ctx2d('paper');
  if (MODE === 'v2') { drawV2Scene(c); chips(ctx2d('over'), 'v2 · canvas 2D', 'the target'); }
  else {
    const id = Q.get('id') ?? 'finding-row-4271', app = v2.applications.find(a => a.id === id);
    const made = new Function(animaticSource(v2.sketch.style, v2.sketch.scenes[id], 'cut').source)();
    const t = Number(Q.get('t') ?? 4);
    made.frame(c, t, app?.d ?? 8, null);
  }
  window.__ready = true;
} else {
  await run3d();
}

// ════════════════════════════════════════════════ 3D ════════════════════════════════════════════════
async function run3d() {
  const LIGHT = new THREE.Vector3(-0.6, 0.8, 0.45).normalize();
  const FACE_N = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map(a => new THREE.Vector3(...a));
  const tones = fill => K.TONES[fill] || [K.P.line, K.P.bg];
  const mixHex = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
  const col3 = hex => new THREE.Color(hex);

  const renderer = new THREE.WebGLRenderer({ canvas: canvas('gl'), antialias: false, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W * DSF, H * DSF, false);
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-W / 2, W / 2, H / 2, -H / 2, 1, 20000);
  const BW = W * DSF, BH = H * DSF;

  // ── geometry: a rounded box with each vertex knowing its face (0 +x, 1 −x, 2 +y, 3 −y, 4 +z, 5 −z) ──
  function boxGeo(w, h, d, r) {
    const g = new RoundedBoxGeometry(w, h, d, 4, r);
    const n = g.attributes.position.count, per = n / 6, face = new Float32Array(n), fn = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const f = Math.floor(i / per); face[i] = f; fn.set(FACE_N[f].toArray(), i * 3); }
    g.setAttribute('aFace', new THREE.BufferAttribute(face, 1));
    g.setAttribute('aFaceN', new THREE.BufferAttribute(fn, 3));
    return g;
  }
  const faceSize = (w, h, d, f) => f < 2 ? [d, h] : f < 4 ? [w, d] : [w, h];

  // ── the id pass: object id, face, how square-on the face is ──
  const ID_VS = `attribute float aFace; attribute vec3 aFaceN; uniform float uOrtho; varying float vFace; varying float vFacing;
void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
  vec3 n = normalize(normalMatrix * aFaceN); vec3 v = uOrtho > 0.5 ? vec3(0.0, 0.0, 1.0) : normalize(-mv.xyz);
  vFacing = dot(n, v); vFace = aFace; }`;
  const ID_FS = `uniform float uId; varying float vFace; varying float vFacing; void main() { gl_FragColor = vec4(uId, vFace, vFacing, 1.0); }`;
  const idMat = id => new THREE.ShaderMaterial({ vertexShader: ID_VS, fragmentShader: ID_FS, uniforms: { uId: { value: id }, uOrtho: { value: 1 } } });

  // ── the fill, candidate A: v2's pfill painted into a texture per face ──
  const faceCache = new Map();
  function paintFace(fw, fh, fill, wash, k, seed, res) {
    const key = [fw, fh, fill, wash, k, seed, res].join('|');
    if (faceCache.has(key)) return faceCache.get(key);
    const cv = document.createElement('canvas');
    cv.width = Math.max(4, Math.ceil(fw * res)); cv.height = Math.max(4, Math.ceil(fh * res));
    const c = cv.getContext('2d');
    c.scale(cv.width / fw, cv.height / fh); c.translate(fw / 2, fh / 2);
    const rect = () => { c.beginPath(); c.rect(-fw / 2 - 1, -fh / 2 - 1, fw + 2, fh + 2); };
    const [sh, lit] = tones(fill);
    rect(); K.pfill(c, fw, fh, fill, sh, lit, seed);
    if (wash && k > 0) { const [wsh, wlit] = tones(wash); c.globalAlpha = k; rect(); K.pfill(c, fw, fh, wash, wsh, wlit, seed + 3); }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.NoColorSpace; tex.anisotropy = 8;
    faceCache.set(key, tex);
    return tex;
  }

  // ── the fill, candidates B and C: pfill's recipe in GLSL ──
  const FILL_VS = `attribute float aFace; varying vec2 vUv; varying float vFace; void main() { vUv = uv; vFace = aFace; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
  const FILL_FS = `precision highp float;
uniform vec3 uBase[6]; uniform vec3 uSh[6]; uniform vec3 uLit[6]; uniform vec3 uSize; uniform float uSeed;
uniform int uMode; uniform vec2 uCentre; uniform float uDsf; uniform float uZoomPx;
varying vec2 vUv; varying float vFace;
float h11(float x) { return fract(sin(x * 127.1 + 311.7) * 43758.5453); }
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn1(float x) { float i = floor(x), f = fract(x); return mix(h11(i), h11(i + 1.0), f); }
float cover(float d, float lw, float aa) { return 1.0 - smoothstep(lw * 0.5 - aa, lw * 0.5 + aa, d); }
float hatch(vec2 t, float gap, float lw, float aa) { float s = (t.x + t.y) / gap; float d = abs(fract(s + 0.5) - 0.5) * gap * 0.7071; return cover(d, lw, max(aa, 0.55)) * 0.85; }
float grain(vec2 t, float size, float dens, float seed) { vec2 c = floor(t / size); float on = step(h21(c + seed * 1.7), dens); return on * (0.35 + 0.65 * h21(c + 31.0 + seed)); }
float seg(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h); }
// one level of pencil: f the place on the face (face units, y down, centred), t the texture place (pencil px), tk pencil px per face unit
vec3 pencil(vec2 f, vec2 t, float tk, vec2 sz, vec3 base, vec3 sh, vec3 lit, float seedF, float seed, float aa) {
  float w = sz.x, h = sz.y, mn = min(w, h), big = step(2600.0, w * h);
  vec2 u = f / sz + 0.5;
  vec3 c = base;
  c = mix(c, sh, 0.26 * hatch(t, 5.0, 1.2, aa));
  float litA = step(f.x, -w * 0.5 + w * 0.2) + big * step(f.y, -h * 0.5 + h * 0.1);
  c = mix(c, lit, 0.6 * min(litA, 1.0) * hatch(t, 4.0, 1.4, aa));
  float bw = min(w * 0.17, 44.0), bh = min(h * 0.15, 30.0), jg = min(5.0, mn * 0.05), fa = aa / tk;
  float xb = w * 0.5 - bw + (vn1(f.y / 16.0 + seedF * 3.1) - 0.5) * 2.0 * jg;
  float inR = smoothstep(xb - fa, xb + fa, f.x);
  c = mix(c, sh, 0.5 * inR); c = mix(c, sh, 0.5 * inR * hatch(t, 3.0, 1.3, aa));
  float yb = h * 0.5 - bh + (vn1(f.x / 18.0 + seedF * 5.7) - 0.5) * 2.0 * jg;
  c = mix(c, sh, 0.3 * smoothstep(yb - fa, yb + fa, f.y));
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
void main() {
  int fi = int(vFace + 0.5);
  vec2 sz = fi < 2 ? uSize.zy : fi < 4 ? uSize.xz : uSize.xy;
  vec2 f = vec2(vUv.x - 0.5, 0.5 - vUv.y) * sz;
  vec3 base = uBase[fi], sh = uSh[fi], lit = uLit[fi];
  float seed = uSeed + float(fi) * 7.0;
  vec3 c;
  if (uMode == 2) {
    // C: pencil px are screen px, measured from the object's centre
    vec2 t = (gl_FragCoord.xy / uDsf - uCentre) * vec2(1.0, -1.0);
    c = pencil(f, t, uZoomPx, sz, base, sh, lit, seed, seed, 0.75 / uDsf);
  } else {
    // B: pencil px on the face, a finer level fading in as the zoom grows, so strokes keep their size on screen
    float lz = log2(max(uZoomPx, 0.25)), k = floor(lz), fr = smoothstep(0.15, 0.85, lz - k);
    float s0 = exp2(k), s1 = exp2(k + 1.0), aa = 0.75 / uDsf;
    vec3 c0 = pencil(f, f * s0, s0, sz, base, sh, lit, seed, seed + 101.0 * k, aa);
    c = fr > 0.001 ? mix(c0, pencil(f, f * s1, s1, sz, base, sh, lit, seed, seed + 101.0 * (k + 1.0), aa), fr) : c0;
  }
  gl_FragColor = vec4(c, 1.0);
}`;
  const fillMats = [];
  function shaderFill(mesh, w, h, d, faces, seed) {
    const m = new THREE.ShaderMaterial({
      vertexShader: FILL_VS, fragmentShader: FILL_FS,
      uniforms: {
        uBase: { value: faces.map(f => col3(f.base)) }, uSh: { value: faces.map(f => col3(f.sh)) }, uLit: { value: faces.map(f => col3(f.lit)) },
        uSize: { value: new THREE.Vector3(w, h, d) }, uSeed: { value: seed }, uMode: { value: CAND === 'C' ? 2 : 1 },
        uCentre: { value: new THREE.Vector2() }, uDsf: { value: DSF }, uZoomPx: { value: 1 },
      },
    });
    m.extensions = { derivatives: true };
    fillMats.push(m);
    if (CAND === 'C') mesh.onBeforeRender = () => {
      const v = new THREE.Vector3().setFromMatrixPosition(mesh.matrixWorld).project(camera);
      m.uniforms.uCentre.value.set((v.x + 1) / 2 * W, (v.y + 1) / 2 * H);
    };
    return m;
  }

  // ── a thing: a rounded box with the fill of the candidate, its id material, its tones per face from the light ──
  const things = [];
  let nextId = 1;
  function box(parent, { w, h, d, r, fill, wash, k = 0, seed = 1, pos, rotZ = 0, res = DSF }) {
    const g = boxGeo(w, h, d, r);
    const mesh = new THREE.Mesh(g);
    mesh.position.set(...pos); mesh.rotation.z = rotZ;
    parent.add(mesh); mesh.updateMatrixWorld(true);
    const nm = new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld);
    const faces = FACE_N.map((n, f) => {
      const wn = n.clone().applyMatrix3(nm).normalize(), dl = wn.dot(LIGHT);
      const pick = fl => { const [sh, lit] = tones(fl); return dl > 0.5 ? lit : dl < -0.2 ? sh : fl; };
      const tone = pick(fill), wtone = wash ? pick(wash) : null;
      const [sh, lit] = tones(tone);
      if (!wtone) return { tone, wtone, base: tone, sh, lit };
      const [wsh, wlit] = tones(wtone);
      return { tone, wtone, base: mixHex(tone, wtone, k), sh: mixHex(sh, wsh, k), lit: mixHex(lit, wlit, k) };
    });
    if (CAND === 'A') mesh.material = faces.map((fc, f) => { const [fw, fh] = faceSize(w, h, d, f); return new THREE.MeshBasicMaterial({ map: paintFace(fw, fh, fc.tone, fc.wtone, k, seed + f * 7, res) }); });
    else mesh.material = shaderFill(mesh, w, h, d, faces, seed);
    mesh.userData.fill = mesh.material;
    mesh.userData.idMat = idMat(nextId++);
    things.push(mesh);
    return mesh;
  }
  function decal(parent, w, h, pos, draw, res) {
    const cv = document.createElement('canvas');
    cv.width = Math.ceil(w * res); cv.height = Math.ceil(h * res);
    const c = cv.getContext('2d'); c.scale(res, res); c.translate(w / 2, h / 2); draw(c);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.NoColorSpace; tex.anisotropy = 8;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
    m.position.set(...pos); m.userData.decal = true;
    parent.add(m);
    return m;
  }

  // ── the shots ──
  const SHOT = Q.get('shot') ?? 'front';
  const shots = {
    front: () => ({ yaw: 0, pitch: 5, zoom: 1, target: [0, 170, 0] }),
    tq: () => ({ yaw: 35, pitch: 24, zoom: 0.95, target: [-10, 150, 0] }),
    plan: () => ({ yaw: 0, pitch: 90, zoom: 1.15, target: [0, 0, 0] }),
    push: () => ({ yaw: 0, pitch: 5, zoom: 4, target: [-400, 80, 0] }),
    orbit: t => ({ yaw: -30 + 60 * t, pitch: 12, zoom: 1, target: [0, 160, 0] }),
    units: t => ({ yaw: 30 + 20 * t, pitch: 28, zoom: 0.62, target: [0, 40, 0] }),
  };
  function setCamera(s) {
    const y = THREE.MathUtils.degToRad(s.yaw), p = THREE.MathUtils.degToRad(Math.min(s.pitch, 89.99));
    const dir = new THREE.Vector3(Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p));
    const tg = new THREE.Vector3(...s.target);
    camera.position.copy(tg).addScaledVector(dir, 6000);
    camera.up.set(0, 1, 0);
    if (s.pitch >= 89.9) camera.up.set(-Math.sin(y), 0, -Math.cos(y));
    camera.zoom = s.zoom; camera.updateProjectionMatrix();
    camera.lookAt(tg); camera.updateMatrixWorld(true);
  }
  // printed faces are painted at the size the shot shows them (a push-in reprints them larger)
  const shotZoom = shots[SHOT === 'orbit' ? 'orbit' : SHOT](Number(Q.get('t') ?? 0)).zoom;
  const RES = DSF * Math.max(1, shotZoom);

  // ── build the scene ──
  const ground = [];  // [x, z, w, d, smudge width at the front] of each thing standing on the ground
  if (UNITS) {
    const n = UNITS, cols = 20, rows = Math.ceil(n / cols), hs = [40, 70, 100, 130, 160];
    for (let i = 0; i < n; i++) {
      const cx = (i % cols - (cols - 1) / 2) * 70, cz = (Math.floor(i / cols) - (rows - 1) / 2) * 70, h = hs[(i * 7) % 5];
      box(scene, { w: 40, h, d: 40, r: 7, fill: i % 23 === 5 ? HERO : PUTTY, seed: 11 + (i * 7) % 5, pos: [cx, h / 2, cz], res: RES });
      ground.push([cx, cz, 40, 40, 46]);
    }
  } else {
    // the mascot, in its own units (v2's mascot(): body 200 × 160 with its centre 106 above the feet)
    const m = new THREE.Group(); m.position.set(MASCOT.x, 0, 0); m.scale.setScalar(MASCOT.sc); scene.add(m); m.updateMatrixWorld(true);
    for (const side of [-1, 1]) box(m, { w: 26, h: 28, d: 26, r: 6, fill: HERO, wash: RUST, k: 0.45, seed: 8 + side, pos: [side * 46, 13, 0], res: RES / MASCOT.sc });
    box(m, { w: 200, h: 160, d: 150, r: 16, fill: HERO, seed: 3, pos: [0, 106, 0], res: RES / MASCOT.sc });
    for (const side of [-1, 1]) {
      const a = 0.25;
      box(m, { w: 30, h: 52, d: 30, r: 10, fill: HERO, seed: 23 + side, pos: [side * 96 + 24 * side * Math.sin(a), 112 - 24 * Math.cos(a), 68], rotZ: side * a, res: RES / MASCOT.sc });
    }
    decal(m, 200, 160, [0, 106, 75.6], c => { c.scale(1, 1); drawFace(c); }, RES / MASCOT.sc);
    ground.push([MASCOT.x, 0, 200 * MASCOT.sc, 150 * MASCOT.sc, 250 * MASCOT.sc]);
    COLS.hs.forEach((h, i) => {
      const x = COLS.x0 + i * COLS.step;
      box(scene, { w: COLS.w, h, d: COLS.w, r: 8, fill: i === COLS.hero ? HERO : PUTTY, seed: 10 + i, pos: [x, h / 2, 0], res: RES });
      ground.push([x, 0, COLS.w, COLS.w, COLS.w * 1.15]);
    });
    box(scene, { w: CARD.w, h: CARD.h, d: CARD.d, r: 6, fill: CREAM, seed: 50, pos: [CARD.x, CARD.h / 2, 0], res: RES });
    decal(scene, CARD.w, CARD.h, [CARD.x, CARD.h / 2, CARD.d / 2 + 0.3], drawCode, RES);
    ground.push([CARD.x, 0, CARD.w, CARD.d, CARD.w * 1.15]);
  }

  // ── render targets: the id buffer (with depth) and the colour ──
  const rtId = new THREE.WebGLRenderTarget(BW, BH, { type: THREE.FloatType, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: new THREE.DepthTexture(BW, BH, THREE.FloatType) });
  const rtCol = new THREE.WebGLRenderTarget(BW, BH, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });

  // ── the line: an edge in the id buffer, wobbled by noise anchored in the world, twice ──
  const LINE_FS = `precision highp float;
uniform sampler2D tCol; uniform highp sampler2D tId; uniform highp sampler2D tDepth;
uniform vec2 uRes; uniform mat4 uInvPV; uniform mat4 uPV; uniform vec3 uRight; uniform float uDsf; uniform float uFacingT; uniform vec3 uLine;
uniform float uLw; uniform float uWob; uniform float uLine2;
varying vec2 vUv;
vec4 idAt(vec2 p) { return texelFetch(tId, clamp(ivec2(p), ivec2(0), ivec2(uRes) - 1), 0); }
float depthAt(vec2 p) { return texelFetch(tDepth, clamp(ivec2(p), ivec2(0), ivec2(uRes) - 1), 0).r; }
// how strongly two samples are split by a line: another object always; another face of the same object fades in as
// both faces turn towards the camera, so a crease never pops on or off as the camera turns
float differs(vec4 a, vec4 b) {
  if (abs(a.x - b.x) > 0.5) return 1.0;
  if (a.x < 0.5 || abs(a.y - b.y) < 0.5) return 0.0;
  return smoothstep(uFacingT * 0.4, uFacingT * 1.4, min(a.z, b.z));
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
vec2 wob(vec2 p, float amp, float seed) {
  float best = 2.0; vec2 bp = p;
  vec2 taps[5] = vec2[5](vec2(0.0), vec2(5.0, 0.0), vec2(-5.0, 0.0), vec2(0.0, 5.0), vec2(0.0, -5.0));
  for (int k = 0; k < 5; k++) { vec2 q = p + taps[k] * uDsf; if (idAt(q).x > 0.5) { float d = depthAt(q); if (d < best) { best = d; bp = q; } } }
  if (best > 1.5) return vec2(0.0);
  // the depth of the nearest surface, at this pixel's own place: continuous along an edge, so the wobble is a smooth wave
  vec3 w = worldAt(p, best);
  vec4 a = uPV * vec4(w, 1.0), b = uPV * vec4(w + uRight, 1.0);
  // the wobble keeps one size on screen at any zoom (as v2's line keeps its width): noise at the octave of the zoom,
  // the next octave fading in as the zoom grows, each anchored in the world so a still thing never boils
  float css = length((a.xy / a.w - b.xy / b.w) * 0.5 * uRes) / uDsf, lz = log2(max(css, 0.05)), k = floor(lz), fr = smoothstep(0.1, 0.9, lz - k);
  vec3 w0 = w * exp2(k) / 26.0, w1 = w * exp2(k + 1.0) / 26.0;
  float s0 = seed + k * 7.3, s1 = seed + (k + 1.0) * 7.3; // a level keeps its seed whichever side of the blend it is on
  vec2 n0 = vec2(vnoise(w0 + s0), vnoise(w0 + s0 + 31.7)), n1 = vec2(vnoise(w1 + s1), vnoise(w1 + s1 + 31.7));
  vec2 n = mix(n0, n1, fr) * 2.0 - 1.0;
  return n * amp * uDsf;
}
void main() {
  vec2 p = gl_FragCoord.xy;
  vec4 col = texture2D(tCol, vUv);
  float l1 = edge(p + wob(p, uWob, 0.0), uLw * 0.5 * uDsf);
  vec2 off = vec2(0.7, -0.9) * uDsf;
  float l2 = edge(p - off + wob(p - off, uWob * 1.45, 13.0), uLw * 0.55 * 0.5 * uDsf);
  float la = max(l1 * 0.9, l2 * 0.4 * uLine2);
  // straight alpha in, premultiplied out: the line over the fill
  vec3 rgb = uLine * la + col.rgb * col.a * (1.0 - la);
  float a = la + col.a * (1.0 - la);
  gl_FragColor = vec4(rgb, a);
}`;
  const lineMat = new THREE.ShaderMaterial({
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: LINE_FS, depthTest: false, depthWrite: false, transparent: false,
    uniforms: {
      tCol: { value: rtCol.texture }, tId: { value: rtId.texture }, tDepth: { value: rtId.depthTexture },
      uRes: { value: new THREE.Vector2(BW, BH) }, uInvPV: { value: new THREE.Matrix4() }, uPV: { value: new THREE.Matrix4() }, uRight: { value: new THREE.Vector3() },
      uDsf: { value: DSF }, uFacingT: { value: 0.25 }, uLine: { value: col3(K.P.line) }, uLw: { value: 2.4 }, uWob: { value: Number(Q.get('wob') ?? 1.3) }, uLine2: { value: 1 },
    },
  });
  lineMat.extensions = { derivatives: true };
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), lineMat);
  const quadScene = new THREE.Scene(); quadScene.add(quad);
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  // ── the screen layers: paper, ground line and smudges under; the chip over ──
  const paperC = ctx2d('paper'), overC = ctx2d('over');
  const toCss = v => { const p = v.clone().project(camera); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H]; };
  function drawPaper() {
    paperC.save(); paperC.setTransform(DSF, 0, 0, DSF, 0, 0);
    K.background(paperC, 0);
    const span = UNITS ? 760 : 650;
    if (!UNITS) { const [x0, y0] = toCss(new THREE.Vector3(-span, 0, 0)), [x1, y1] = toCss(new THREE.Vector3(span, 0, 0)); K.pline(paperC, x0, y0, x1, y1, 1, { lw: 1.6, seed: 3, wob: 0.6 }); }
    ground.forEach(([x, z, w, d, sw], i) => {
      const pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => toCss(new THREE.Vector3(x + a * w / 2, 0, z + b * d / 2)));
      const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
      const bw = Math.max(...xs) - Math.min(...xs), bh = Math.max(...ys) - Math.min(...ys), zoomK = camera.zoom;
      const width = Math.max(sw * zoomK * Math.min(1, bw / (w * zoomK)), bw * 1.15);
      K.smudge(paperC, (Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2 + 2, width, { h: Math.max(5, width * 0.05, bh * 0.55), seed: 17 + i });
    });
    K.overlay(paperC, 0);
    paperC.restore();
  }
  const LABEL = { A: 'A · printed faces', B: 'B · object-space strokes', C: 'C · screen-space strokes' }[CAND];
  function drawOver(s) {
    overC.clearRect(0, 0, W, H);
    chips(overC, LABEL, s);
  }

  // ── a frame ──
  const pv = new THREE.Matrix4();
  function frame(t) {
    const s = shots[UNITS ? 'units' : SHOT](t);
    setCamera(s);
    for (const m of fillMats) m.uniforms.uZoomPx.value = camera.zoom;
    // the id pass
    for (const o of things) o.material = o.userData.idMat;
    scene.traverse(o => { if (o.userData.decal) o.visible = false; });
    renderer.setRenderTarget(rtId); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, camera);
    // the colour pass
    for (const o of things) o.material = o.userData.fill;
    scene.traverse(o => { if (o.userData.decal) o.visible = true; });
    renderer.setRenderTarget(rtCol); renderer.clear(); renderer.render(scene, camera);
    // the line over the colour, to the canvas
    pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    lineMat.uniforms.uPV.value.copy(pv); lineMat.uniforms.uInvPV.value.copy(pv).invert();
    lineMat.uniforms.uRight.value.setFromMatrixColumn(camera.matrixWorld, 0);
    renderer.setRenderTarget(null); renderer.clear(); renderer.render(quadScene, quadCam);
    drawPaper();
    drawOver(UNITS ? `${UNITS} units` : { front: 'front · home', tq: 'three-quarter', plan: 'plan', push: 'push-in 4×', orbit: 'orbit' }[SHOT]);
  }

  window.__frame = t => { frame(t); return true; };
  window.__perf = async (n = 90) => {
    const gl = renderer.getContext(), px = new Uint8Array(4);
    frame(0); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const t0 = performance.now();
    for (let i = 0; i < n; i++) { frame(i / n); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }
    const ms = (performance.now() - t0) / n;
    return { ms: +ms.toFixed(2), textures: renderer.info.memory.textures, faces: faceCache.size, calls: renderer.info.render.calls };
  };
  frame(Number(Q.get('t') ?? 0));
  window.__ready = true;
}
