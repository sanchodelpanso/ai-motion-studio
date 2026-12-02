// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// The paper desk as a world (Statistics for Finance, 2026-12-01: "move everything in 3d space").
//
// 1 unit = 1 px of the 1600 × 900 page. x runs right, z down the page, y up off the desk; the page's middle
// (800, 450) is the world's 0, 0, 0. A real camera looks at the desk (straight down by default, tilted for a close look).
//
// A part keeps its drawing code: draw(c, p, ch, x) in page pixels, played on a stage (pdStage / pdPlay). What it draws
// with ink (lines, type, washes, the hand) is printed on the desk. What is a thing is built: sheet() lays a real sheet
// with its shadow, slabBars() stands bars of card, lens() lays a glass disc that magnifies what is under it, coin3(),
// ball3(), sphere3() and brassRuler() place the props, peel() rolls the dark sheet away. Sun and shade lie in the
// world (the gobo), over everything.
//
// Order: flat things (prints, sheets, their shadows) are drawn in the order the drawing code names them, like paint;
// things with height are drawn with depth and lie over them. Ink that must lie on top of a thing: c = pdAbove(c).
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════
const PD = {
  SUN: new THREE.Vector3(.512, .616, -.599),         // towards the sun, at the upper right: shadows fall down-left (all the creator's frames agree), 38° up
  AMB: [.5, .47, .43],                               // the share of full light that reaches a shadow
  style: '', worldStyle: null,                        // '' the paper desk, 'collage' the second take's look (torn paper, wood, kraft, newsprint: scripts/sff3d/README)
  PPU: 2, order: 0, tick: null, cur: null, lenses: [], U: null, rt: null, scene: null, sun: null, lightKey: '', dark: 0,
  TONE: { cobalt: '#21529F', teal: '#6FA69C', stone: '#ACA69B', crimson: '#B0202E', ivory: '#E4DED0', brass: '#B79A54', jet: '#141416' },
};

// ── light ──
// the paper and its shade as measured on the creator's reference (2026-12-01): lit 245/232/207, shade 186/170/144
DESK.lit = '#F5E8CF'; DESK.shade = [157, 145, 129];
/**
 * The one window: a soft-edged band of sun across the desk from the upper right to the lower left, the same angle all
 * video. (x, y) the page point it lies on, size its width (px): wide for a whole picture, narrow to pick out one thing
 * (always a whole band: a band with ends reads as a spot, not as a window). k fades the shade round it out; t lets it breathe.
 */
function pdGoboDraw(x, y, size, k, t) {
  const n = [.62, .785], drift = Math.sin(t * .11) * 10, key = [x.toFixed(1), y.toFixed(1), size.toFixed(1), k.toFixed(3), drift.toFixed(1)].join('|');
  if (key === PD.lightKey) return; PD.lightKey = key;
  const cv = PD.goboCv, g = cv.getContext('2d'), q = cv.width / 3200, raw = PD.goboRaw, r = raw.getContext('2d');
  r.setTransform(1, 0, 0, 1, 0, 0); r.fillStyle = 'rgb(' + DESK.shade.map(s => Math.round(255 - (255 - s) * .62)).join(',') + ')'; r.fillRect(0, 0, raw.width, raw.height);
  r.translate((800 + x + n[0] * drift) * q, (450 + y + n[1] * drift) * q); r.rotate(Math.atan2(n[1], n[0])); r.fillStyle = '#fff';
  r.fillRect(-size / 2 * q, -3000 * q, size * q, 6000 * q);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.filter = 'none'; g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
  if (k > 0) { g.save(); g.globalAlpha = k; g.filter = 'blur(' + Math.max(5, Math.min(11, size / 95)).toFixed(1) + 'px)'; g.drawImage(raw, -14, -14, cv.width + 28, cv.height + 28); g.restore(); }
  PD.U.pdGobo.value.needsUpdate = true;
}
/** A lit material that lies in the desk's sun and shade (the gobo), whatever it is made of. */
function pdLit(m) {
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, PD.U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPdW;')
      .replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 pdw = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\npdw = instanceMatrix * pdw;\n#endif\nvPdW = (modelMatrix * pdw).xyz; }');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPdW;\nuniform sampler2D pdGobo; uniform vec4 pdRect; uniform vec2 pdSunK;')
      .replace('#include <opaque_fragment>', '#ifdef PD_MATTE\noutgoingLight = max(outgoingLight - totalSpecular * (1. - smoothstep(.02, .35, max(max(diffuseColor.r, diffuseColor.g), diffuseColor.b))), vec3(0.));\n#endif\n{ vec2 pq = vPdW.xz - vPdW.y * pdSunK; outgoingLight *= texture2D(pdGobo, (pq - pdRect.xy) * pdRect.zw).rgb; }\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'pd-lit' + (m.defines && 'PD_MATTE' in m.defines ? '-matte' : '');
  return m;
}
const pdHex = (h) => new THREE.Color(h);
// paper and print: matte, lit by the sun and the room only (the studio's reflections are for the things)
// (paper is matte: its little shine is taken off where it is dark, or a black sheet would stay grey under the sun: the
// creator, 2026-12-02, "the same deep blacks as on the ref")
const pdPaper = (o) => { const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, envMapIntensity: 0, ...o }); m.defines = { ...(m.defines || {}), PD_MATTE: '' }; return m; };
const __pdMats = new Map();
/** A thing's material by tone: ceramic (glazed), card (matte), metal, satin. */
function pdMat(col, kind = 'card') {
  const key = col + '|' + kind; if (__pdMats.has(key)) return __pdMats.get(key);
  const base = { color: pdHex(PD.TONE[col] || col), envMap: PD.env };
  const m = kind === 'ceramic' ? new THREE.MeshPhysicalMaterial({ ...base, roughness: .34, metalness: 0, clearcoat: .7, clearcoatRoughness: .22, envMapIntensity: .55 })
    : kind === 'metal' ? new THREE.MeshStandardMaterial({ ...base, roughness: .36, metalness: .92, envMapIntensity: 1.15 })
    : kind === 'satin' ? new THREE.MeshPhysicalMaterial({ ...base, roughness: .34, metalness: .15, sheen: 1, sheenRoughness: .35, sheenColor: pdHex('#9DB8FF'), clearcoat: .25, clearcoatRoughness: .4, envMapIntensity: .8, side: THREE.DoubleSide })
    : new THREE.MeshStandardMaterial({ ...base, roughness: .9, metalness: 0, envMapIntensity: .12 });
  __pdMats.set(key, pdLit(m)); return m;
}

// ── the world ──
function setup(scene, renderer) {
  PD.scene = scene; PD.renderer = renderer; PD.tick = null; PD.lightKey = '';
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.type = THREE.PCFShadowMap;   // (a VSM map draws what takes shadows into itself: a print lying over the bars shaded the whole desk)
  scene.background = pdHex(DESK.lit);
  // the room's reflections are given to the things only (a scene-wide environment lights paper too, whatever a material asks)
  const pm = new THREE.PMREMGenerator(renderer); PD.env = pm.fromScene(new ADD.RoomEnvironment(), .04).texture; PD.env.userData.shared = true; scene.environment = null; __pdMats.clear();
  PD.goboCv = _cv(400, 225); PD.goboRaw = _cv(400, 225);
  const gt = new THREE.CanvasTexture(PD.goboCv); gt.colorSpace = THREE.SRGBColorSpace; gt.flipY = false; gt.generateMipmaps = false; gt.minFilter = gt.magFilter = THREE.LinearFilter; gt.userData.shared = true;
  PD.kraft = { value: new THREE.DataTexture(new Uint8Array([168, 139, 102, 255]), 1, 1) }; PD.kraft.value.needsUpdate = true; PD.kraft.id = null;
  PD.U = { pdGobo: { value: gt }, pdRect: { value: new THREE.Vector4(-1600, -900, 1 / 3200, 1 / 1800) }, pdSunK: { value: new THREE.Vector2(PD.SUN.x / PD.SUN.y, PD.SUN.z / PD.SUN.y) } };
  { const g = PD.goboCv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 400, 225); }
  const A = PD.AMB;
  scene.add(PD.amb = new THREE.AmbientLight(new THREE.Color(A[0], A[1], A[2]), Math.PI));
  const sun = PD.sun = new THREE.DirectionalLight(new THREE.Color(1 - A[0], 1 - A[1], 1 - A[2]), Math.PI / PD.SUN.y);
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.radius = 3; sun.shadow.bias = -.0004; sun.shadow.normalBias = .5;
  scene.add(sun, sun.target);
  // the desk's paper: its tooth and fibres, repeating with the page
  const pc = _cv(1600, 900), pg = pc.getContext('2d'); pg.fillStyle = DESK.lit; pg.fillRect(0, 0, 1600, 900); paperGrain(pg, 1);
  const pt = new THREE.CanvasTexture(pc); pt.colorSpace = THREE.SRGBColorSpace; pt.wrapS = pt.wrapT = THREE.MirroredRepeatWrapping; pt.repeat.set(12, 12); pt.anisotropy = 8; pt.userData.shared = true;
  const geo = new THREE.PlaneGeometry(19200, 10800); geo.rotateX(-Math.PI / 2); geo.userData.shared = true;
  const desk = PD.deskMesh = new THREE.Mesh(geo, pdLit(pdPaper({ map: pt })));
  desk.receiveShadow = true; desk.name = 'desk'; desk.userData.flat = true; scene.add(desk);
  PD.worldStyle = ''; PD.deskTex = { '': pt };
  // a world let go gives its graphics memory back at once (a shadow map, the room's reflections, the lenses' picture and
  // every print are large: a render page that drew a few takes in a row could not make another context, 2026-12-01)
  const letGo = renderer.dispose.bind(renderer);
  renderer.dispose = function () {
    try { if (PD.rt) PD.rt.dispose(); PD.rt = null; if (sun.shadow.map) sun.shadow.map.dispose(); PD.env.dispose(); pm.dispose(); gt.dispose(); pt.dispose(); geo.dispose(); } catch (e) {}
    letGo();
    try { renderer.forceContextLoss(); } catch (e) {}
  };
}
const __pdV = new THREE.Vector3(), __pdD = new THREE.Vector3();
function pdFit(camera) {
  camera.getWorldDirection(__pdD);
  const t = __pdD.y < -.05 ? -camera.position.y / __pdD.y : 1200, aim = __pdV.copy(camera.position).addScaledVector(__pdD, t);
  const half = Math.max(260, t * Math.tan(camera.fov * Math.PI / 360) * 2.4), R = 3000, sun = PD.sun, s = sun.shadow.camera;
  sun.position.copy(aim).addScaledVector(PD.SUN, R); sun.target.position.copy(aim); sun.target.updateMatrixWorld();
  s.left = -half; s.right = half; s.top = half; s.bottom = -half; s.near = R - 900; s.far = R + 900; s.updateProjectionMatrix();
}
function render(renderer, scene, camera) {
  pdFit(camera);
  const L = PD.lenses.filter(l => { for (let o = l; o; o = o.parent) { if (!o.visible) return false; if (o === scene) return true; } return false; });
  if (L.length) {
    // what lies under the glass, drawn without it; each lens then shows that picture larger about its own middle
    const size = renderer.getDrawingBufferSize(new THREE.Vector2());
    if (!PD.rt || PD.rt.width !== size.x || PD.rt.height !== size.y) { PD.rt?.dispose(); PD.rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: 4 }); }
    // (what lies on the glass, its own marks and things, is not seen through it)
    const over = []; scene.traverse(o => { if (o.visible && o.userData.overGlass) over.push(o); });
    L.forEach(l => { l.visible = false; }); over.forEach(o => { o.visible = false; });
    renderer.setRenderTarget(PD.rt); renderer.clear(); renderer.render(scene, camera); renderer.setRenderTarget(null);
    over.forEach(o => { o.visible = true; });
    const vp = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    L.forEach(l => { l.visible = true; const u = l.userData.glass.uniforms; u.pdScene.value = PD.rt.texture; u.pdVP.value.copy(vp); l.getWorldPosition(__pdP); u.pdC.value.set(__pdP.x, 0, __pdP.z); });
  }
  renderer.render(scene, camera);
}

// ── the stage a part's drawing plays on ──
const __pdFlatGeo = (() => { const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); g.userData.shared = true; return g; })();
function pdCanvasTex(cv) { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function pdFlat(cv) {
  const m = new THREE.Mesh(__pdFlatGeo, pdLit(pdPaper({ map: pdCanvasTex(cv), transparent: true, depthWrite: false })));
  m.userData.flat = true; m.receiveShadow = true; m.castShadow = false; return m;
}
/** A part's stage: build() returns it. o.rect the page area its ink covers, in px from the node's middle ([-800, -450, 1600, 900]); o.ppu its ink's sharpness; o.live: it moves by the ambient clock too. */
function pdStage(draw, o = {}) {
  const g = new THREE.Group();
  g.userData.pd = { draw, rect: typeof o.rect === 'function' ? o.rect({}) : o.rect || [-800, -450, 1600, 900], rectOf: typeof o.rect === 'function' ? o.rect : null, ppu: o.ppu || PD.PPU, ppu0: o.ppu || PD.PPU, y0: o.y || 0, live: !!o.live, unlit: !!o.unlit, layers: [], pool: {}, used: {}, seq: [], key: null, g, top: 0, li: -1, c: null, over: false };
  return g;
}
function pdLayer(S, y) {
  const i = ++S.li, [rx, ry, rw, rh] = S.rect;
  let L = S.layers[i];
  if (L && (L.cv.width !== Math.round(rw * S.ppu) || L.cv.height !== Math.round(rh * S.ppu))) { L.cv.width = Math.round(rw * S.ppu); L.cv.height = Math.round(rh * S.ppu); L.mesh.material.map.dispose(); L.mesh.material.map = pdCanvasTex(L.cv); L.mesh.scale.set(rw, 1, rh); }
  if (!L) {
    const cv = _cv(Math.round(rw * S.ppu), Math.round(rh * S.ppu)), c = cv.getContext('2d'), mesh = pdFlat(cv);
    mesh.userData.ink = true; if (S.unlit) { mesh.material = new THREE.MeshBasicMaterial({ map: mesh.material.map, transparent: true, depthWrite: false }); mesh.receiveShadow = false; } mesh.scale.set(rw, 1, rh); S.g.add(mesh); L = S.layers[i] = { cv, c, mesh };
  }
  const c = L.c; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.filter = 'none'; c.shadowBlur = 0; c.shadowColor = 'transparent';
  c.clearRect(0, 0, L.cv.width, L.cv.height); c.setTransform(S.ppu, 0, 0, S.ppu, -rx * S.ppu, -ry * S.ppu); c.lineCap = 'butt'; c.lineJoin = 'miter';
  L.mesh.position.set(rx + rw / 2, y + .15, ry + rh / 2); L.mesh.visible = true; L.used = true; L.mesh.userData.overGlass = S.over;
  S.seq.push(L.mesh); S.c = c;
  return c;
}
/** Ink from here on lies over the things built so far (bars, a rule): c = pdAbove(c). */
function pdAbove(c, lift = .4) {
  const S = PD.cur; if (!pdMine(c)) return c;
  const m = c.getTransform(), a = c.globalAlpha, n = pdLayer(S, S.top + lift);
  n.setTransform(m.a, m.b, m.c, m.d, m.e, m.f); n.globalAlpha = a;
  return n;
}
/** Where a point of the drawing lies on the stage: [x, z] from the node's middle, the drawing's scale and turn there. */
function pdAt(c, x, y) {
  const S = PD.cur, m = c.getTransform();
  return { x: (m.a * x + m.c * y + m.e) / S.ppu + S.rect[0], z: (m.b * x + m.d * y + m.f) / S.ppu + S.rect[1], s: Math.hypot(m.a, m.b) / S.ppu, rot: Math.atan2(m.b, m.a), a: c.globalAlpha };
}
function pdPool(kind, make) {
  const S = PD.cur, pool = S.pool[kind] ??= [], i = S.used[kind] = (S.used[kind] || 0) + 1;
  if (!pool[i - 1]) { pool[i - 1] = make(); S.g.add(pool[i - 1]); }
  pool[i - 1].visible = true; pool[i - 1].userData.overGlass = S.over; return pool[i - 1];
}
const pdMine = (c) => !!PD.cur && PD.cur.layers.some(L => L.c === c);
function pdPlay(g, p, ch, x) {
  const S = g.userData.pd; pdWorld((p && p.style) || '');
  if (PD.tick !== x) { PD.tick = x; PD.order = 0; PD.lenses = PD.lenses.filter(l => l.parent); }
  const key = JSON.stringify(ch) + (S.live ? '|' + (x.t || 0).toFixed(3) : '') + '|' + Object.keys(globalThis.__ASSETS || {}).length;
  if (key !== S.key) {
    S.key = key; S.seq = []; S.used = {}; S.top = S.y0; S.li = -1; S.over = false; for (const L of S.layers) L.used = false;
    // (a stage whose ink runs far along the desk at times: its page area follows the channels, less sharp when it is long)
    if (S.rectOf) { S.rect = S.rectOf(ch); S.ppu = Math.min(S.ppu0, 8000 / S.rect[2]); }
    PD.cur = S; PD.style = (p && p.style) || '';
    try { S.draw(pdLayer(S, S.top), p, ch, x); } finally { PD.cur = null; PD.style = ''; }
    for (const L of S.layers) { L.mesh.visible = !!L.used; if (L.used) L.mesh.material.map.needsUpdate = true; }
    for (const kind of Object.keys(S.pool)) S.pool[kind].forEach((o, i) => { o.visible = i < (S.used[kind] || 0); });
  }
  // sheets and their shadows in the order they were laid, then the ink (what a sheet covers was wiped from it)
  for (const m of S.seq) if (!m.userData.ink) m.renderOrder = ++PD.order;
  for (const m of S.seq) if (m.userData.ink) m.renderOrder = ++PD.order;
}

// ── sheets of paper ──
const PD_SHADOW_FS = `
uniform vec2 half_; uniform float rad; uniform vec4 s1; uniform vec4 s2; uniform float op; uniform float hole; varying vec2 vP;
float sdR(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
void main() {
  float a1 = s1.w * (1. - smoothstep(-s1.z, s1.z, sdR(vP - s1.xy, half_, rad)));
  float a2 = s2.w * (1. - smoothstep(-s2.z, s2.z, sdR(vP - s2.xy, half_, rad)));
  float a = op * (1. - (1. - a1) * (1. - a2));
  if (hole > 0.) a *= smoothstep(hole * .9, hole * 1.01, length(vP));
  gl_FragColor = vec4(.0423, .0273, .013, a);
  #include <colorspace_fragment>
}`;
function pdShadowMesh() {
  const m = new THREE.Mesh(__pdFlatGeo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { half_: { value: new THREE.Vector2() }, rad: { value: 3 }, s1: { value: new THREE.Vector4() }, s2: { value: new THREE.Vector4() }, op: { value: 1 }, hole: { value: 0 } },
    vertexShader: 'uniform vec2 quad; varying vec2 vP; void main() { vP = position.xz * quad; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: PD_SHADOW_FS }));
  m.material.uniforms.quad = { value: new THREE.Vector2() }; m.userData.flat = true; m.castShadow = false; m.receiveShadow = false; return m;
}
/** A soft shadow of a w × h rounded shape lying at (x, z), turned by rot: lifted `lift` off what it lies on. */
function pdShadowSet(m, x, z, w, h, rot, o = {}) {
  const { lift = 10, r = 3, a = 1, y = .1, k1 = .5, k2 = .34 } = o, u = m.material.uniforms, pad = lift * 1.3 + Math.max(2, lift * .85) * 2 + 8;
  // the sun's offset in the sheet's own frame (the quad turns with the sheet)
  const ox = -lift * .9, oz = lift * 1.05, cs = Math.cos(-rot), sn = Math.sin(-rot);
  u.half_.value.set(w / 2, h / 2); u.rad.value = r; u.quad.value.set(w + pad * 2, h + pad * 2); u.op.value = a; u.hole.value = 0;
  u.s1.value.set(ox * cs - oz * sn, ox * sn + oz * cs, Math.max(2, lift * .85), k1 / (1 + lift / 60));
  u.s2.value.set(-2 * cs - 2.5 * sn, -2 * sn + 2.5 * cs, 1.6, k2);
  m.position.set(x, y, z); m.rotation.y = -rot; m.scale.set(w + pad * 2, 1, h + pad * 2);
}
/**
 * A sheet's shadow on the ink printed before it in the same drawing (the creator, comment 81: "no shadow from top paper
 * layer": a part's ink lies over every sheet and shadow, so a curve running out from under a slip stayed unshaded): the
 * same soft shape painted onto that ink, only where there is ink. (dx, dz) its offset on the desk and blur its softness
 * (a Gaussian's sigma), in world units; a its darkness.
 */
function pdInkShade(c, x, y, w, h, rot, o) {
  const { dx = 0, dz = 0, blur = 2, a = .3, col = '52,42,28', r = 3 } = o; if (a <= .004) return;
  const at = pdAt(c, x, y), m = c.getTransform(), px = Math.hypot(m.a, m.b), cr = Math.cos(-at.rot), sr = Math.sin(-at.rot), s = at.s || 1;
  const ox = (dx * cr - dz * sr) / s, oy = (dx * sr + dz * cr) / s;
  c.save(); c.globalCompositeOperation = 'source-atop'; c.globalAlpha = 1; c.filter = 'blur(' + Math.max(.5, blur / s * px).toFixed(1) + 'px)';
  c.fillStyle = 'rgba(' + col + ',' + clamp(a).toFixed(3) + ')'; c.translate(x + ox, y + oy); c.rotate(rot); c.beginPath(); if (c.roundRect) c.roundRect(-w / 2, -h / 2, w, h, r); else c.rect(-w / 2, -h / 2, w, h); c.fill(); c.restore();
}
// sheet(c, x, y, w, h, o, draw): a real sheet on the desk (its print is its own picture, its shadow soft down-right)
function sheet(c, x, y, w, h, o = {}, draw) {
  if (!pdMine(c)) return sheet2d(c, x, y, w, h, o, draw);
  if (PD.style === 'collage') { if (o.kx !== null && kxSheet(c, x, y, w, h, o, draw)) return; }
  const { rot = 0, col = DESK.sheet, lift = 10, r = 3, a = 1, edge = DESK.sheetEdge, clip = true, up = 0 } = o; if (a <= 0) return;
  const S = PD.cur, at = pdAt(c, x, y), W_ = w * at.s, H_ = h * at.s, al = clamp(a) * at.a, turn = at.rot + rot;
  // what was inked under it is covered
  c.save(); c.translate(x, y); c.rotate(rot); c.globalCompositeOperation = 'destination-out'; c.globalAlpha = clamp(a); c.fillRect(-w / 2, -h / 2, w, h); c.restore();
  { const L = lift * at.s; pdInkShade(c, x, y, w, h, rot, { dx: -L * .9, dz: L * 1.05, blur: Math.max(2, L * .85) * .6, a: al * .5 / (1 + L / 60), col: '58,46,29', r }); pdInkShade(c, x, y, w, h, rot, { dx: -2, dz: 2.5, blur: 1, a: al * .34, col: '58,46,29', r }); }
  const sh = pdPool('shadow', pdShadowMesh); pdShadowSet(sh, at.x, at.z, W_, H_, turn, { lift: lift * at.s, r: r * at.s, a: al, y: S.top + .1 }); S.seq.push(sh);
  const ob = pdPool('sheet', () => { const cv = _cv(8, 8); const m = pdFlat(cv); m.userData.cv = cv; return m; });
  const q = Math.min(S.ppu * at.s, 4096 / Math.max(w, h)), cw = Math.max(2, Math.round(w * q)), chh = Math.max(2, Math.round(h * q)), cv = ob.userData.cv;
  if (cv.width !== cw || cv.height !== chh) { cv.width = cw; cv.height = chh; ob.material.map.dispose(); ob.material.map = pdCanvasTex(cv); }
  const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, cw, chh); g.setTransform(cw / w, 0, 0, chh / h, cw / 2, chh / 2);
  g.beginPath(); if (g.roundRect) g.roundRect(-w / 2, -h / 2, w, h, r); else g.rect(-w / 2, -h / 2, w, h);
  g.fillStyle = col; g.fill();
  if (edge) { g.save(); g.strokeStyle = edge; g.lineWidth = 1.5; g.globalAlpha = .7; g.stroke(); g.restore(); }
  if (draw) { g.save(); if (clip) g.clip(); draw(g); g.restore(); }
  ob.material.map.needsUpdate = true; ob.material.opacity = al;
  ob.position.set(at.x, S.top + .15 + up, at.z); ob.rotation.y = -turn; ob.scale.set(W_, 1, H_); S.seq.push(ob);
}

// ── bars of card ──
// The creator's reference (comment 32): flat strips of card set side by side, each a hair higher than the one at its
// left, so it throws a narrow shade on it; their tones alternate; a soft shadow to the left on the paper.
function pdBarsMesh() {
  const n = 64, geo = new THREE.BufferGeometry();
  for (const [name, k] of [['position', 3], ['normal', 3], ['color', 3], ['aShade', 4], ['aU', 1]]) geo.setAttribute(name, new THREE.BufferAttribute(new Float32Array(n * 54 * k), k));
  const mat = pdLit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, metalness: 0 })), base = mat.onBeforeCompile;
  // aShade: the distance to the bar's right edge, the top of the higher bar there, how wide its shade, how dark
  mat.onBeforeCompile = (sh) => {
    base(sh);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aShade; attribute float aU; varying vec4 vShade; varying vec2 vLoc; varying float vU;').replace('#include <project_vertex>', 'vShade = aShade; vLoc = position.xz; vU = aU;\n#include <project_vertex>');
    sh.uniforms.pdKraft = PD.kraft; sh.uniforms.pdKraftK = mat.userData.kraftK;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vShade; varying vec2 vLoc; varying float vU; uniform sampler2D pdKraft; uniform float pdKraftK;')
      .replace('#include <opaque_fragment>', `{ float q = clamp(1. - vShade.x / max(vShade.z, .5), 0., 1.); float core = smoothstep(0., .75, q);
        float under = smoothstep(vShade.y - 1., vShade.y + vShade.z * 1.6, vLoc.y); outgoingLight *= 1. - vShade.w * core * under;
        // the card's tooth
        float g = fract(sin(dot(floor(vLoc * 1.1), vec2(12.9898, 78.233))) * 43758.5453) - .5; outgoingLight *= 1. + g * .018;
        // the second style: kraft strips, a little curled (lighter along the middle, darker at the sides)
        if (pdKraftK > 0.) { vec3 tx = texture2D(pdKraft, vLoc / 620.).rgb, rel = tx / vec3(.53, .34, .134);
          // a bar dyed blue (or red) keeps the kraft's tooth as light and dark only, and shows the strokes of its dye along
          // its length (polish note #30–32: the average's bar was a flat blue among the kraft)
          float dyed = smoothstep(.04, .16, abs(vColor.b - vColor.r)), lum = dot(rel, vec3(.3, .59, .11));
          float streak = fract(sin(dot(floor(vec2(vLoc.x * .7, vLoc.y * .012)), vec2(12.9898, 78.233))) * 43758.5453) - .5;
          rel = mix(rel, vec3(lum * (1. + streak * .07)), dyed);
          outgoingLight *= mix(vec3(1.), rel, (.75 + .2 * dyed) * pdKraftK); float cu = vU * 2. - 1.; outgoingLight *= 1. + pdKraftK * (.07 - .2 * cu * cu + .05 * cu); } }\n#include <opaque_fragment>`);
  };
  mat.userData.kraftK = { value: 0 }; mat.customProgramCacheKey = () => 'pd-bars2';
  const m = new THREE.Mesh(geo, mat); m.castShadow = false; m.receiveShadow = true; m.frustumCulled = false; return m;
}
const __pdC = new THREE.Color();
function pdBarsSet(m, bars, T) {
  // bars: {x0, x1, z0, z1, col, t (its thickness, 0…1), right: the bar at its right or null} in stage units (z1 the foot)
  const A = m.geometry.attributes, P = A.position.array, N = A.normal.array, C = A.color.array, H = A.aShade.array;
  let v = 0, cur = null;
  const tri = (a, b, c, col) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2];
    let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    for (const q of [a, b, c]) {
      P[v * 3] = q[0]; P[v * 3 + 1] = q[1]; P[v * 3 + 2] = q[2]; N[v * 3] = nx; N[v * 3 + 1] = ny; N[v * 3 + 2] = nz; C[v * 3] = col.r; C[v * 3 + 1] = col.g; C[v * 3 + 2] = col.b;
      H[v * 4] = cur.x1 - q[0]; H[v * 4 + 1] = cur.rz; H[v * 4 + 2] = cur.sw; H[v * 4 + 3] = cur.sk; A.aU.array[v] = (q[0] - cur.x0) / Math.max(.01, cur.x1 - cur.x0); v++;
    }
  };
  const quad = (a, b, c, d, col) => { tri(a, b, c, col); tri(a, c, d, col); };
  for (const B of bars.slice(0, 64)) {
    const x0 = Math.min(B.x0, B.x1), x1 = Math.max(B.x0, B.x1), z1 = Math.max(B.z0, B.z1), z0 = Math.min(B.z0, B.z1), w = x1 - x0; if (z1 - z0 < .4 || w < .4) continue;
    const t = T * (B.t ?? 1), R = B.right, dz = R ? z0 - R.z0 : 0;
    cur = { x0, x1, rz: R ? R.z0 : 1e6, sw: Math.min(w * .3, 4.2 + 2.6 * clamp(dz / 160)) * (B.t ?? 1), sk: R ? .56 * (R.t ?? 1) * (B.t ?? 1) : 0 };
    // it lies like a louvre: its left edge a little over its neighbour's right one
    const tip = Math.min(3.2, w * .09, t * .4), ch = Math.min(1.5, w * .08, (z1 - z0) * .4), drop = Math.min(ch, t * .4), hl = t + tip - drop, hr = t - drop, col = __pdC.set(B.col).clone(), lit = col.clone().multiplyScalar(1.1);
    const a = [x0, 0, z0], b = [x1, 0, z0], c = [x1, 0, z1], d = [x0, 0, z1], a1 = [x0, hl, z0], b1 = [x1, hr, z0], c1 = [x1, hr, z1], d1 = [x0, hl, z1];
    const a2 = [x0 + ch, t + tip, z0 + ch], b2 = [x1 - ch, t, z0 + ch], c2 = [x1 - ch, t, z1 - ch], d2 = [x0 + ch, t + tip, z1 - ch];
    quad(a2, d2, c2, b2, col);                                                    // the face
    quad(a1, d1, d2, a2, lit); quad(b1, a1, a2, b2, lit); quad(c1, b1, b2, c2, col); quad(d1, c1, c2, d2, col);   // its worn edges: left, far, right, near
    quad(a, d, d1, a1, col); quad(b, a, a1, b1, col); quad(c, b, b1, c1, col); quad(d, c, c1, d1, col);         // the sides
  }
  m.geometry.setDrawRange(0, v);
  A.position.needsUpdate = A.normal.needsUpdate = A.color.needsUpdate = A.aShade.needsUpdate = A.aU.needsUpdate = true;
}
// slabBars(c, x0, base, bw, hs, {col, cols, gap, a, k, depth | thick, fade: [0…1 a bar: it sinks into the paper]})
function slabBars(c, x0, base, bw, hs, o = {}) {
  if (!pdMine(c)) return slabBars2d(c, x0, base, bw, hs, o);
  const { col = DESK.stone, gap = 0, a = 1, k = 1, hot = -1, hotCol = DESK.cobalt, depth = 9, cols = null, thick = null, fade = null } = o; if (a <= 0) return;
  const S = PD.cur, T = thick ?? depth * .8, al = clamp(a) * c.globalAlpha, bars = [], at = [];
  hs.forEach((h, i) => { const hh = h * k; at[i] = null; if (hh < .5) return; const A = pdAt(c, x0 + i * bw + gap / 2, base), B = pdAt(c, x0 + (i + 1) * bw - gap / 2, base - hh), f = fade ? clamp(fade[i]) : 0; bars.push(at[i] = { x0: Math.min(A.x, B.x), x1: Math.max(A.x, B.x), z0: Math.min(A.z, B.z), z1: Math.max(A.z, B.z), col: mixc(cols ? cols[i] : i === hot ? hotCol : col, '#E9DCC2', f * .72), t: 1 - .86 * f, s: A.s, right: null }); });
  at.forEach((b, i) => { if (b && at[i + 1] && gap < 8) b.right = at[i + 1]; });
  // each one's soft shadow on what it stands on, to the left and a little down
  for (const b of bars) {
    const w = b.x1 - b.x0, h = b.z1 - b.z0; if (h < 2) continue;
    const L = Math.min(11, w * .3, h * .5) * b.t, sh = pdPool('shadow', pdShadowMesh), u = sh.material.uniforms, pad = L * 3 + 10;
    // (it starts a little under the bar's top and ends at its foot)
    const hh = Math.max(1, h - L * 1.5) / 2, dz = (b.z0 + L * .5 + hh) - (b.z0 + b.z1) / 2;
    u.half_.value.set(w / 2, hh); u.rad.value = 1; u.quad.value.set(w + pad * 2, h + pad * 2); u.op.value = al * b.t; u.hole.value = 0;
    u.s1.value.set(-L * .95, dz, Math.max(1.5, L), .52); u.s2.value.set(-1.8, dz, 1.8, .34);
    sh.position.set((b.x0 + b.x1) / 2, S.top + .1, (b.z0 + b.z1) / 2); sh.rotation.y = 0; sh.scale.set(w + pad * 2, 1, h + pad * 2); S.seq.push(sh);
  }
  const m = pdPool('bars', pdBarsMesh); pdBarsSet(m, bars, T); m.material.userData.kraftK.value = PD.style === 'collage' && !o.plain ? (pdImg('cl-kraft', PD.kraft) ? 1 : .55) : 0;
  m.material.transparent = al < 1; m.material.opacity = al; m.material.depthWrite = al > .5; m.position.y = S.top; S.seq.push(m);   // (fading, it lies in its place among the prints: later ink stays over it)
  S.top += T + 3.2;
}

// ── balls, the coin, the sphere ──
const __pdBallGeo = (() => { const g = new THREE.SphereGeometry(1, 40, 24); g.userData.shared = true; return g; })();
const __pdM4 = new THREE.Matrix4(), __pdQ = new THREE.Quaternion(), __pdS = new THREE.Vector3(), __pdP = new THREE.Vector3();
function pdBall(c, x, y, r, tone, o = {}) {
  const S = PD.cur, at = pdAt(c, x, y), kind = 'balls-' + tone + ((o.a ?? 1) < 1 ? '-fade' : '');
  let im = S.pool[kind]?.[0];
  if (!S.used[kind]) { im = pdPool(kind, () => { const m = new THREE.InstancedMesh(__pdBallGeo, pdMat(tone, 'card').clone(), 400); pdLit(m.material); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; return m; }); im.count = 0; }
  const R = r * at.s; __pdM4.compose(__pdP.set(at.x, (o.on ?? 0) + R + (o.lift || 0) * at.s, at.z), __pdQ.identity(), __pdS.set(R, R, R));
  if (im.count < 400) { im.setMatrixAt(im.count++, __pdM4); im.instanceMatrix.needsUpdate = true; }
  const al = clamp(o.a ?? 1) * at.a; im.material.transparent = al < 1; im.material.opacity = al; im.material.depthWrite = al >= 1; im.castShadow = al > .4;   // (a fading ball does not cut what is painted after it)
}
function ball3(c, x, y, r = 10, tone = 'cobalt', o = {}) { if (!pdMine(c)) return ball3_2d(c, x, y, r, tone, o); pdBall(c, x, y, r, tone, o); }
function ball(c, x, y, r, tone = 'stone', a = 1, shadow = true) { if (!pdMine(c)) return ball2d(c, x, y, r, tone, a, shadow); pdBall(c, x, y, r, tone, { a }); }
function pdDiscShade() {
  const geo = new THREE.PlaneGeometry(2, 2); geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { soft: { value: .1 }, op: { value: .5 } },
    vertexShader: 'varying vec2 vP; void main() { vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform float soft, op; varying vec2 vP; void main() { float r = length(vP) * (1. + soft); gl_FragColor = vec4(.0423, .0273, .013, op * (1. - smoothstep(1. - soft, 1. + soft, r)));\n#include <colorspace_fragment>\n}' }));
  m.userData.flat = true; m.castShadow = m.receiveShadow = false; m.frustumCulled = false; return m;
}
// (2026-12-02, the creator: "coin more like the one on ref, but not that old": a heavy slab-serif H / T struck with sloped
// sides, a ring of beads inside a broad rim, a reeded edge, and its finish as a map baked in Blender, darker in the recesses)
const PD_COIN = '/scenes/models/sff-coin-3727c92d.glb';
/**
 * coinPath(p, {h, s0, from, n, e}): a coin's move as a real one makes it, p 0…1 over the whole of it. It flies on one
 * parabola (thrown up from the page to the height h; or, with s0 = h, dropped from rest at h; or thrown in from `from` px
 * to the side, starting at the height s0), lands, bounces n times, each e² as high as the last, rocks and settles.
 * Returns { lift, dx, tilt, fly } (fly: 0…1 over the flight alone, for its turn; 1 once it has landed).
 * (the creator, 2026-12-02: "coin should be dropped with simulated animation of bouncing, apply such simulation everywhere")
 */
function coinPath(p, o = {}) {
  const { h = 300, s0 = 0, from = 0, n = 3, e = .36 } = o, a = Math.max(h, s0 + .01), d = a - s0;
  const v = 2 * d + 2 * Math.sqrt(d * a), g = 2 * (s0 + v), vi = 2 * s0 + v;            // (in units of the flight's time: y(1) = 0, apex a)
  const seg = [1]; for (let k = 1; k <= n; k++) seg.push(2 * vi * Math.pow(e, k) / g); const W = .55, T = seg.reduce((x, y) => x + y, 0) + W;
  let t = clamp(p) * T;
  if (t < 1) { const y = s0 + v * t - g / 2 * t * t; return { lift: Math.max(0, y), dx: from * (1 - t), tilt: 0, fly: t }; }
  t -= 1;
  for (let k = 1; k <= n; k++) { const dur = seg[k]; if (t < dur) { const vk = vi * Math.pow(e, k), y = vk * t - g / 2 * t * t; return { lift: Math.max(0, y), dx: 0, tilt: .05 * Math.pow(e, k - 1) * Math.sin(Math.PI * t / dur) * (k % 2 ? 1 : -1), fly: 1 }; } t -= dur; }
  const w = clamp(t / W); return { lift: 0, dx: 0, tilt: .035 * Math.sin(w * Math.PI * 2 * 2.5) * Math.pow(1 - w, 2), fly: 1 };
}
function pdCoinMake() {
  const g = new THREE.Group(), spin = new THREE.Group(); g.add(spin);
  // its shadow fades with it: the shadow map is drawn through a screen of dots as dense as the coin is opaque (a shadow
  // map has no half shadows, and a coin switching its shadow on or off showed as a jump: comments 59, 60, 70)
  const uA = { value: 1 }, depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  depth.onBeforeCompile = (sh) => { sh.uniforms.pdCoinA = uA; sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform float pdCoinA;\nfloat pdBayer(vec2 p) { vec2 q = mod(floor(p), 4.); float i = q.x + q.y * 4.; return fract(i * .4375 + floor(i / 4.) * .3125 + floor(i / 8.) * .125) ; }\nvoid main() {\n  if (pdBayer(gl_FragCoord.xy) >= pdCoinA) discard;'); };
  depth.customProgramCacheKey = () => 'pd-coin-depth'; g.userData.uA = uA; g.userData.depth = depth;
  const holder = MODELS.load(PD_COIN, (m) => { m.traverse(o => { if (o.isMesh) { const map = o.material && o.material.map; o.material = pdLit(new THREE.MeshStandardMaterial({ map: map || null, color: pdHex(map ? '#E4DCD0' : '#B4B0A8'), roughness: .52, metalness: .72, envMap: PD.env, envMapIntensity: .46 })); o.receiveShadow = true; o.customDepthMaterial = depth; } }); const b = new THREE.Box3().setFromObject(m); g.userData.box = b; if (g.userData.last) pdCoinAlpha(g, g.userData.last); });   // (the model arrives after the frame set it: it takes the frame's opacity and shadows, not the loader's, or its first frame showed hard shadows: comment 60)
  spin.add(holder); g.userData.spin = spin; g.userData.holder = holder; return g;
}
// coin3(c, x, y, r, {turn, lift, a, tilt}): the nickel coin: turn 0 heads up, .5 tails up, between them mid flip
function coin3(c, x, y, r = 60, o = {}) {
  if (!pdMine(c)) return coin3_2d(c, x, y, r, o);
  const S = PD.cur, at = pdAt(c, x, y), g = pdPool('coin', pdCoinMake), sc = r / 60 * at.s, t = (((o.turn || 0) % 1) + 1) % 1;
  const tip = 60 * Math.abs(Math.sin(t * 2 * Math.PI)), lift = Math.max((o.lift || 0) * at.s, (o.fly ? 0 : tip * 1.07) * sc);
  g.position.set(at.x, S.top + lift, at.z); g.scale.setScalar(sc);
  // its shadow: the disc as the sun sees it at this turn (two edges of it laid on the desk), softer the higher it is
  { const sh = pdPool('coinshade', pdDiscShade), ph = t * 2 * Math.PI, sx = PD.SUN.x / PD.SUN.y, sz = PD.SUN.z / PD.SUN.y, R = 60 * sc, y = lift + 3.5 * sc, al = clamp(o.a ?? 1) * at.a, thin = 5 * sc;
    const bx = Math.sin(ph) * sx * R, bz = Math.cos(ph) * R + Math.sin(ph) * sz * R, bl = Math.hypot(bx, bz) || 1, q = Math.max(1, thin / bl), soft = Math.min(.6, .05 + lift / (R * 5.5)), grow = 1 + soft;
    sh.matrixAutoUpdate = false; sh.matrix.makeBasis(__pdV.set(R * grow, 0, 0), __pdD.set(0, 1, 0), __pdP.set(bx * q * grow, 0, bz * q * grow)); sh.matrix.setPosition(at.x - y * sx, S.top + .12, at.z - y * sz); sh.matrixWorldNeedsUpdate = true;
    sh.material.uniforms.soft.value = soft; sh.material.uniforms.op.value = al * .24 * clamp(1 - lift / 20); sh.visible = al > .01 && lift < 20; S.seq.push(sh); }   // (only its contact now: the coin always throws its real shadow)
  // it turns about its own middle (the model stands on y = 0, 7 thick)
  g.userData.spin.position.y = 3.5; g.userData.holder.position.y = -3.5; g.userData.spin.rotation.x = t * 2 * Math.PI; g.userData.spin.rotation.z = o.tilt || 0;
  g.userData.last = clamp(o.a ?? 1) * at.a; pdCoinAlpha(g, g.userData.last);   // (lying, its relief throws its own small shadows; in the air its soft disc is enough)
  // fading, it is laid after the sheets under it and stops hiding them (it had left a hole of bare desk in the chart under it)
  { const dw = g.userData.last > .5; g.traverse(m => { if (m.isMesh) { m.material.depthWrite = dw; S.seq.push(m); } }); }
}
/** A coin's opacity: its shadow always cast, as dense as it is opaque (see pdCoinMake). */
function pdCoinAlpha(g, a) { pdAlpha(g, a, true); g.traverse(m => { if (m.isMesh) m.castShadow = a > .01; }); g.userData.uA.value = a; }
function pdAlpha(o, a, casts = true) { o.traverse(m => { if (!m.isMesh) return; for (const mt of [].concat(m.material)) { mt.transparent = a < 1; mt.opacity = a; } m.castShadow = casts && a > .4; }); o.visible = a > .004; }
const pdOwn = (m) => pdLit(m.clone());
function sphere3(c, x, y, r = 70, o = {}) {
  if (!pdMine(c)) return sphere3_2d(c, x, y, r, o);
  const S = PD.cur, at = pdAt(c, x, y - r), R = r * at.s;
  const m = pdPool('sphere', () => { const t = pdSphereGlaze(o.tone === 'jet' ? '#141416' : '#1E4BA8'), s = new THREE.Mesh(new THREE.SphereGeometry(1, 128, 96), pdLit(new THREE.MeshStandardMaterial({ map: t.map, bumpMap: t.bump, bumpScale: .9, roughnessMap: t.bump, roughness: .62, metalness: 0, envMap: PD.env, envMapIntensity: .14 }))); s.castShadow = true; s.receiveShadow = true; return s; });
  // it rolls: moving towards −x it turns about +z (the creator, comment 57: "it does not look like it's rolling"; it turned the other way, and a ball of one colour shows no turn)
  m.position.set(at.x, S.top + R, at.z); m.scale.setScalar(R); m.rotation.z = (o.turn || 0) * 2 * Math.PI;
}
/** A glazed ceramic ball's skin: the colour a little uneven, fine speckles and a few pinholes in the glaze, so that it can be seen to turn. */
function pdSphereGlaze(col) {
  const W2 = 2048, H2 = 1024, cv = _cv(W2, H2), g = cv.getContext('2d'), bc = _cv(W2, H2), b = bc.getContext('2d'), base = pdHex(col);
  g.fillStyle = col; g.fillRect(0, 0, W2, H2); b.fillStyle = '#7f7f7f'; b.fillRect(0, 0, W2, H2);
  // the glaze pooled thicker and thinner: soft patches a shade darker and lighter
  for (let i = 0; i < 70; i++) { const x = hash(i, 301) * W2, y = H2 * (.1 + .8 * hash(i, 302)), r = 60 + 200 * hash(i, 303), lt = hash(i, 304) < .5, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, lt ? 'rgba(120,160,235,.07)' : 'rgba(8,20,60,.12)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; for (const dx of [-W2, 0, W2]) { g.save(); g.translate(dx, 0); g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore(); } }
  // speckles of the clay through the glaze, and pinholes
  for (let i = 0; i < 5200; i++) { const x = hash(i, 311) * W2, y = H2 * Math.acos(1 - 2 * hash(i, 312)) / Math.PI, big = hash(i, 313) < .06, r = big ? 2.2 + 3 * hash(i, 314) : .8 + 1.4 * hash(i, 315), sx = 1 / Math.max(.15, Math.sin(Math.PI * y / H2)), dark = hash(i, 316) < .62;
    g.fillStyle = dark ? 'rgba(6,14,40,' + (.45 + .4 * hash(i, 317)).toFixed(2) + ')' : 'rgba(200,215,240,' + (.35 + .35 * hash(i, 318)).toFixed(2) + ')'; g.beginPath(); g.ellipse(x, y, r * sx, r, 0, 0, Math.PI * 2); g.fill();
    if (big || hash(i, 319) < .3) { b.fillStyle = big ? '#2a2a2a' : '#5c5c5c'; b.beginPath(); b.ellipse(x, y, r * sx, r, 0, 0, Math.PI * 2); b.fill(); } }
  // one pale ring where the glaze was wiped, round the ball at a slant: the turn reads by it
  for (const [w, al] of [[34, .16], [14, .5]]) { g.save(); g.strokeStyle = 'rgba(214,226,248,' + al + ')'; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); for (let x = 0; x <= W2; x += 8) { const lam = x / W2 * Math.PI * 2, phi = Math.atan(Math.tan(.62) * Math.sin(lam)), y = H2 / 2 - phi / Math.PI * H2; if (x) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke(); g.restore(); }
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; map.wrapS = THREE.RepeatWrapping;
  const bump = new THREE.CanvasTexture(bc); bump.anisotropy = 8; bump.wrapS = THREE.RepeatWrapping; void base;
  return { map, bump };
}

// ── the glass lens ──
const PD_LENS_FS = `
uniform sampler2D pdScene; uniform mat4 pdVP; uniform vec3 pdC; uniform float pdR, pdM, pdA, pdH; uniform vec2 pdSun;
varying vec3 vW; varying vec3 vN;
vec3 page(vec2 q) { vec4 cl = pdVP * vec4(q.x, 0., q.y, 1.); return texture2D(pdScene, cl.xy / cl.w * .5 + .5).rgb; }
void main() {
  vec3 v = normalize(vW - cameraPosition);
  // the ray goes on to the disc's foot, bent towards straight down as glass bends it
  vec3 bent = normalize(mix(v, vec3(0., -1., 0.), .34));
  vec3 foot = vW + bent * (max(0., vW.y - .3) / max(.05, -bent.y));
  vec3 straight = vW + v * (vW.y / max(.05, -v.y));
  vec2 d = foot.xz - pdC.xz; float rb = length(d - vec2(-.075, .135) * pdR) / pdR, rr = length(vW.xz - pdC.xz) / pdR, side = 1. - smoothstep(.35, .8, vN.y);
  vec2 q = pdC.xz + d / pdM; float e = pdR * .0035;
  vec3 col = (page(q) * 2. + page(q + vec2(e, 0.)) + page(q - vec2(e, 0.)) + page(q + vec2(0., e)) + page(q - vec2(0., e))) / 6.;
  // the body: a grey-white milk that takes the ink down to grey
  col = mix(col, vec3(.47, .56, .55), .42);
  vec2 dir = normalize(vW.xz - pdC.xz + 1e-5), fd = normalize(d + 1e-5); float toSun = dot(dir, -pdSun);
  // the foot's edge seen through the glass: a soft dark arc, clear glass beyond it
  float arc = smoothstep(.80, .93, rb) * (1. - smoothstep(.93, .955, rb)); col *= 1. - arc * .13;
  float beyond = smoothstep(.935, .965, rb) * (1. - side); col = mix(col, mix(page(q), vec3(.60, .75, .73), .4), beyond);
  // shade gathers on the side away from the sun, light on the side towards it
  col *= 1. - .14 * smoothstep(.2, 1., rr) * smoothstep(-.1, .9, toSun); col += .07 * smoothstep(.3, 1., rr) * smoothstep(.1, .9, -toSun);
  // the rim: a fine bright line, and a second one inside it
  // (crisper, polish note #19–23: a narrower, brighter rim, and the thin dark line of the glass's edge just inside it)
  float rim = smoothstep(.962, .97, rr) * (1. - smoothstep(.992, 1.002, rr)); col = mix(col, vec3(1., .98, .93), rim * (.24 + .46 * smoothstep(-.2, .9, toSun)));
  float edgeDk = smoothstep(.944, .951, rr) * (1. - smoothstep(.955, .961, rr)); col *= 1. - edgeDk * (.2 + .14 * smoothstep(-.9, .4, -toSun));
    // the window on its face: one soft streak along the light
  float band = 1. - smoothstep(.0, .075, abs(dot(vW.xz - pdC.xz, vec2(.62, .785)) / pdR - .3)); col = mix(col, vec3(1., .97, .9), band * .24 * smoothstep(.98, .5, rr));
  // the wall
  col = mix(col, vec3(.25, .54, .55), smoothstep(.84, .985, rr) * .38 * (1. - side));   // (the green of thick glass at its edge: comment 71)
  col = mix(col, mix(page(straight.xz), vec3(.30, .58, .57), .62) * (.9 + .12 * toSun), side * .85);
  col = mix(col, vec3(1., .97, .9), side * (1. - smoothstep(.0, .12, vW.y / pdH)) * .3);
  gl_FragColor = vec4(mix(page(straight.xz), col, pdA), 1.);
  #include <colorspace_fragment>
}`;
function pdLensMake() {
  // a thick disc of glass: an upright wall, a rounded shoulder, a face almost flat (radius 1, 0.2 thick)
  const pts = [[0, 0], [.97, 0], [.992, .012], [1, .035], [1, .15], [.993, .172], [.975, .187], [.945, .194], [.6, .199], [.3, .2], [0, .2]].map(q => new THREE.Vector2(q[0], q[1]));
  const mat = new THREE.ShaderMaterial({ uniforms: { pdScene: { value: null }, pdVP: { value: new THREE.Matrix4() }, pdC: { value: new THREE.Vector3() }, pdR: { value: 1 }, pdM: { value: 1.4 }, pdA: { value: 1 }, pdH: { value: 40 }, pdSun: { value: new THREE.Vector2(-.65, .76) } },
    vertexShader: 'varying vec3 vW; varying vec3 vN; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: PD_LENS_FS });
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 160), mat); m.castShadow = false; m.receiveShadow = false; m.userData.noShadow = true; m.userData.glass = mat; m.renderOrder = 9000;
  return m;
}
// lens(c, x, y, r, inside, {a, lift, m}): a glass disc on the page: what lies under it shows m times larger
function lens(c, x, y, r, inside, o = {}) {
  if (!pdMine(c)) return lens2d(c, x, y, r, inside, o);
  const { a = 1, lift = 0, m = 1.4 } = o; if (a <= 0) return;
  const S = PD.cur, at = pdAt(c, x, y), R = r * at.s, al = clamp(a) * at.a, d = (r * .26 + lift) * at.s;
  // its shadow, and in it the light the glass gathers
  const sh = pdPool('shadow', pdShadowMesh), u = sh.material.uniforms, pad = d * 1.4 + 50;
  u.half_.value.set(R, R); u.rad.value = R; u.quad.value.set(R * 2 + pad * 2, R * 2 + pad * 2); u.op.value = al; u.hole.value = lift > 6 ? 0 : R;
  u.s1.value.set(-d * 1.05, d * .95, 11 + lift * .5, .56 / (1 + lift / 50)); u.s2.value.set(-4, 4, 5, .3 * (1 - clamp(lift / 30)));
  sh.position.set(at.x, S.top + .1, at.z); sh.rotation.y = 0; sh.scale.set(R * 2 + pad * 2, 1, R * 2 + pad * 2); S.seq.push(sh);
  // (the light the glass gathers: a soft bright patch in the shade beyond its foot)
  if (lift < 30) { c.save(); c.globalCompositeOperation = 'destination-over'; c.globalAlpha *= clamp(a) * .75 * (1 - lift / 30); c.translate(x - r * .83, y + r * .78); c.rotate(.75); const cg = c.createRadialGradient(0, 0, 0, 0, 0, r * .3); cg.addColorStop(0, 'rgba(255,243,214,.95)'); cg.addColorStop(.4, 'rgba(255,240,208,.5)'); cg.addColorStop(1, 'rgba(255,238,200,0)'); c.scale(1.25, .55); c.fillStyle = cg; c.fillRect(-r, -r, r * 2, r * 2); c.restore(); }
  const g = pdPool('lens', pdLensMake), U = g.material.uniforms;
  g.position.set(at.x, S.top + .3 + lift * at.s, at.z); g.scale.set(R, R, R);
  U.pdC.value.set(g.position.x, 0, g.position.z); U.pdR.value = R; U.pdM.value = m; U.pdA.value = al; U.pdH.value = R * .2;
  if (!PD.lenses.includes(g)) PD.lenses.push(g);
}

// ── a pane of glass ──
const PD_PANE_FS = `
uniform sampler2D pdScene, pdGobo; uniform mat4 pdVP; uniform vec3 pdC; uniform vec2 pdHalf; uniform float pdA, pdMilk, pdT; uniform vec4 pdRect; uniform vec2 pdSunK;
varying vec3 vW; varying vec3 vN;
vec3 page(vec2 q) { vec4 cl = pdVP * vec4(q.x, 0., q.y, 1.); return texture2D(pdScene, cl.xy / cl.w * .5 + .5).rgb; }
vec3 soft(vec2 q, float e) { return (page(q) * 2. + page(q + vec2(e, e)) + page(q + vec2(-e, e)) + page(q + vec2(e, -e)) + page(q - vec2(e, e))) / 6.; }
void main() {
  vec3 v = normalize(vW - cameraPosition), foot = vW + v * (max(0., vW.y) / max(.05, -v.y));
  vec2 p = vW.xz - pdC.xz, d = pdHalf - abs(p); float ed = min(d.x, d.y), side = 1. - smoothstep(.4, .8, vN.y);
  vec2 n = d.x < d.y ? vec2(sign(p.x), 0.) : vec2(0., sign(p.y));
  vec3 sun = texture2D(pdGobo, (vW.xz - vW.y * pdSunK - pdRect.xy) * pdRect.zw).rgb;
  // glass bends what lies under it a little, and its bevel bends it a lot
  float bevel = 1. - smoothstep(0., 9.5, ed);   // (a narrower, crisper bevel: polish note #33–36)
  vec2 q = foot.xz + vec2(-2.2, 2.6) * (1. - bevel) - n * bevel * 17.;
  vec3 col = soft(q, .8);
  col = mix(col, vec3(.74, .80, .79) * sun, pdMilk);
  col *= vec3(.94, .985, .985);
  // the window on it: two soft streaks along the light
  float s = dot(p, vec2(.62, .785)), w1 = 1. - smoothstep(0., 60., abs(s + 190.)), w2 = 1. - smoothstep(0., 20., abs(s + 84.));
  col += (w1 * .085 + w2 * .06) * sun;
  // the bevel: pale towards the sun (the upper right), green and dark away from it, and the worn edge
  float lit = dot(n, normalize(vec2(.65, -.76)));
  col = mix(col, vec3(.28, .56, .56) * sun, bevel * (.16 + .22 * smoothstep(.1, -.9, lit)));
  // (no second line inside the edge: it read as a border, comment 54)
  col = mix(col, vec3(1., .99, .95) * sun, smoothstep(1.9, .55, ed) * (.55 + .4 * smoothstep(-.3, .8, lit)));
  // the cut edge itself
  col = mix(col, mix(page(foot.xz), vec3(.20, .48, .50), .7) * (.75 + .4 * smoothstep(-.4, .8, dot(vN.xz, vec2(.65, -.76)))), side);
  gl_FragColor = vec4(mix(page(foot.xz), col, pdA), 1.);
  #include <colorspace_fragment>
}`;
function pdPaneMake() {
  const mat = new THREE.ShaderMaterial({ uniforms: { ...PD.U, pdScene: { value: null }, pdVP: { value: new THREE.Matrix4() }, pdC: { value: new THREE.Vector3() }, pdHalf: { value: new THREE.Vector2(1, 1) }, pdA: { value: 1 }, pdMilk: { value: .2 }, pdT: { value: 14 } },
    vertexShader: 'varying vec3 vW; varying vec3 vN; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normal; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: PD_PANE_FS });
  const geo = new THREE.BoxGeometry(1, 1, 1); geo.translate(0, .5, 0);
  const m = new THREE.Mesh(geo, mat); m.castShadow = false; m.receiveShadow = false; m.userData.glass = mat; m.renderOrder = 9000; return m;
}
/** pane(c, x, y, w, h, {a, lift, milk, thick}): a sheet of glass lying over what is on the desk; returns the ink that is drawn on it (c = pane(c, …)). */
function pane(c, x, y, w, h, o = {}) {
  if (!pdMine(c)) return c;
  const { a = 1, lift = 0, milk = .2, thick = 14 } = o; if (a <= 0) return c;
  const S = PD.cur, at = pdAt(c, x, y), W_ = w * at.s, H_ = h * at.s, al = clamp(a) * at.a, d = thick * 1.1 + lift;
  // glass throws a thin shadow: dark along its edge, hardly any in the middle (a ring of shade, and light through it)
  const sh = pdPool('shadow', pdShadowMesh); pdShadowSet(sh, at.x, at.z, W_, H_, 0, { lift: d, r: 3, a: al * .62, y: S.top + .1 }); S.seq.push(sh);
  const g = pdPool('pane', pdPaneMake), U = g.material.uniforms;
  g.position.set(at.x, S.top + .3 + lift * at.s, at.z); g.scale.set(W_, thick, H_);
  U.pdC.value.set(g.position.x, 0, g.position.z); U.pdHalf.value.set(W_ / 2, H_ / 2); U.pdA.value = al; U.pdMilk.value = milk; U.pdT.value = thick;
  if (!PD.lenses.includes(g)) PD.lenses.push(g);
  S.top += thick + .4 + lift * at.s; S.over = true;
  return pdAbove(c, .3);
}

// ── the brass rule ──
function brassRuler(c, x, y, w, h, o = {}) {
  if (!pdMine(c)) return brassRuler2d(c, x, y, w, h, o);
  const { x0 = x + w / 2, a = 1 } = o; if (a <= 0) return;
  const S = PD.cur, at = pdAt(c, x + w / 2, y + h / 2), T = 9, al = clamp(a) * at.a;
  const g = pdPool('rule', () => {
    const cv = _cv(8, 8), top = pdLit(new THREE.MeshStandardMaterial({ map: pdCanvasTex(cv), roughness: .5, metalness: .35, envMap: PD.env, envMapIntensity: .5 })), side = pdLit(new THREE.MeshStandardMaterial({ color: pdHex('#A88B45'), roughness: .42, metalness: .8, envMap: PD.env, envMapIntensity: .9 }));
    const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), [side, side, top, side, side, side]); m.geometry.translate(0, .5, 0);
    m.castShadow = true; m.receiveShadow = true; m.userData.cv = cv; m.userData.top = top; return m;
  });
  const wood = PD.style === 'collage', key = JSON.stringify([w, h, x0 - x, o.unit, o.title, o.lo, o.hi, o.big, o.foot, o.labA, wood, wood && !!_asset('cl-wood')?.img]), cv = g.userData.cv;
  if (g.userData.key !== key) {
    g.userData.key = key; const q = Math.min(2.4, 4096 / w); cv.width = Math.round(w * q); cv.height = Math.round(h * q); const k = cv.getContext('2d'); k.setTransform(q, 0, 0, q, 0, 0);
    if (wood) woodRule2d(k, w, h, { ...o, x0: x0 - x }); else brassRuler2d(k, 0, 0, w + .001, h, { ...o, a: 1, x0: x0 - x });
    if (wood) { g.material[2].roughness = .85; g.material[2].metalness = 0; g.material[2].envMapIntensity = .05; g.material[0].color.set('#9A6E3E'); g.material[0].metalness = 0; g.material[0].roughness = .9; g.material[0].envMapIntensity = .02; }   // (its sides take no light from the room's reflections: the side away from the window is in shade, comment 74)
    g.userData.top.map.dispose(); g.userData.top.map = pdCanvasTex(cv); g.userData.top.needsUpdate = true;
  }
  g.position.set(at.x, S.top, at.z); g.rotation.y = -at.rot; g.scale.set(w * at.s, T, h * at.s); pdAlpha(g, al);
  S.top += T;
}

// ── the dark sheet that peels away ──
function pdPeelMake() {
  const SX = 220, SZ = 20, geo = new THREE.PlaneGeometry(1, 1, SX, SZ); geo.rotateX(-Math.PI / 2);
  const cv = _cv(8, 8), front = new THREE.Mesh(geo, pdLit(pdPaper({ map: pdCanvasTex(cv), side: THREE.FrontSide }))), back = new THREE.Mesh(geo, pdLit(new THREE.MeshPhysicalMaterial({ color: pdHex('#6E6658'), roughness: .34, metalness: .45, envMap: PD.env, envMapIntensity: .55, clearcoat: .35, clearcoatRoughness: .35, side: THREE.BackSide, transparent: true, opacity: .95 })));
  const g = new THREE.Group(); g.add(front, back); front.castShadow = back.castShadow = true; front.receiveShadow = back.receiveShadow = true; front.frustumCulled = back.frustumCulled = false;
  g.userData = { cv, front, geo, base: geo.attributes.position.array.slice() }; return g;
}
// peel(c, k, o, top): the dark sheet lying over the page rolls itself up along a slanted fold that travels across it
function peel(c, k, o, top) {
  if (!pdMine(c)) return peel2d(c, k, o, top);
  const { from = [1750, -80], to = [-420, 980], ang = 1.95, pad = [60, 60] } = o || {}; k = clamp(k); if (k >= 1) return;
  const S = PD.cur, g = pdPool('peel', pdPeelMake), U = g.userData, PW = W + pad[0] * 2, PH = H + pad[1] * 2, q = Math.min(1.6, 4096 / PW);
  const cw = Math.round(PW * q), chh = Math.round(PH * q), cv = U.cv;
  if (cv.width !== cw || cv.height !== chh) { cv.width = cw; cv.height = chh; U.front.material.map.dispose(); U.front.material.map = pdCanvasTex(cv); }
  const t = cv.getContext('2d'); t.setTransform(1, 0, 0, 1, 0, 0); t.globalAlpha = 1; t.fillStyle = DESK.night; t.fillRect(0, 0, cw, chh); t.setTransform(q, 0, 0, q, pad[0] * q, pad[1] * q);
  top(t);
  U.front.material.map.needsUpdate = true;
  // the fold: through F, along (dx, dy); N points to the side still lying flat
  const fx = from[0] + (to[0] - from[0]) * k, fy = from[1] + (to[1] - from[1]) * k, dx = Math.cos(ang), dy = Math.sin(ang), sg = dy < 0 ? 1 : -1, NX = dy * sg, NY = -dx * sg;
  // along the fold (0 at the frame's top, 1 at its foot) the curl widens to the flap's tip and narrows again
  const pos = U.geo.attributes.position, B = U.base, grow = clamp(k * 7) * clamp((1 - k) * 7), sm = (v) => v * v * (3 - 2 * v);
  for (let i = 0; i < pos.count; i++) {
    const px = B[i * 3] * PW + W / 2, py = B[i * 3 + 2] * PH + H / 2, d0 = -((px - fx) * NX + (py - fy) * NY);
    let X = px, Y = 0, Z = py;
    if (d0 > 0 && k > 0) {
      // the foot of this point on the fold, and how far along the fold it lies
      const ox = px + NX * d0, oy = py + NY * d0, t = clamp(oy / H), w = t < .64 ? t / .64 : 1 - (t - .64) / .36 * .82;
      const R = 13 + (20 + 56 * sm(w)) * grow, reach = Math.PI * R + 330 * w * grow, d = Math.min(d0, reach), half = Math.PI * R;
      if (d < half) { const th = d / R, lx = R * Math.sin(th); X = ox - NX * lx; Z = oy - NY * lx; Y = R - R * Math.cos(th); }
      else { const f = d - half; X = ox + NX * f; Z = oy + NY * f; Y = 2 * R + f * .05 + 7 * Math.sin(f / 34) * Math.min(1, f / 60); }
    }
    pos.setXYZ(i, X - W / 2, Y, Z - H / 2);
  }
  pos.needsUpdate = true; U.geo.computeVertexNormals();
  const at = pdAt(c, W / 2, H / 2); g.position.set(at.x, S.top + .7, at.z);
}
function deskLight(c, o) { if (pdMine(c)) return; deskLight2d(c, o); }

// ── a satin ribbon along a path (the title's) ──
function pdRibbonGeo(pts, w0, w1, o = {}) {
  // a band along pts with one long crease that runs from one edge to the other (o.crease [from, to], across −1…1), so its
  // two faces take the light differently; o.fade 'end' | 'start': that end dissolves over o.fadeLen of its length
  const { rise = 22, crease = [-1, 1], ridge = 13, across = 48, fade = '', fadeLen = .24 } = o, n = pts.length, pos = [], idx = [], col = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, u = i / (n - 1), nx = -dy / l, ny = dx / l;
    const w = (w0 + (w1 - w0) * u) / 2, vr = crease[0] + (crease[1] - crease[0]) * u, al = fade === 'end' ? clamp((1 - u) / fadeLen) : fade === 'start' ? clamp(u / fadeLen) : 1;
    for (let j = 0; j <= across; j++) {
      const v = j / across * 2 - 1, dv = Math.abs(v - vr), y = 3 + rise * Math.sin(Math.PI * u) + ridge * Math.exp(-dv * dv * 5) + (v > vr ? -1 : 1) * 3 * v;
      pos.push(pts[i][0] + nx * v * w - 800, Math.max(1, y), pts[i][1] + ny * v * w - 450); col.push(1, 1, 1, al * al * (3 - 2 * al));
    }
    if (i < n - 1) for (let j = 0; j < across; j++) { const p = i * (across + 1) + j, q2 = p + across + 1; idx.push(p, q2, p + 1, p + 1, q2, q2 + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(idx); g.computeVertexNormals();
  g.userData.per = across * 6; g.userData.n = n; return g;
}
/** A satin ribbon along pts (page px), drawn on as far as k. */
function ribbon3(c, id, pts, w0, w1, k, o = {}) {
  const m = pdPool('ribbon-' + id, () => { const r = new THREE.Mesh(pdRibbonGeo(pts, w0, w1, o), pdLit(new THREE.MeshPhysicalMaterial({ color: pdHex(o.col || '#15348F'), roughness: .36, metalness: .12, sheen: .5, sheenRoughness: .4, sheenColor: pdHex('#4F78E0'), envMap: PD.env, envMapIntensity: .22, side: THREE.DoubleSide, vertexColors: true, transparent: true }))); r.castShadow = false; r.receiveShadow = false; r.frustumCulled = false; r.renderOrder = 6000; return r; });
  // its shadow on the paper, as far as it is drawn, fading where the ribbon fades (a shadow map has no half shadows)
  { const n = pts.length, e = Math.round((n - 1) * clamp(k)), fl = o.fadeLen ?? .24; c.save(); c.filter = 'blur(' + (9 * _zoom(c)).toFixed(1) + 'px)'; c.translate(-20, 24); c.lineCap = 'butt'; c.lineWidth = w0 * .92; c.strokeStyle = 'rgb(58,46,30)'; const ga = c.globalAlpha; for (let i = 0; i < e; i += 2) { const u = i / (n - 1), al = o.fade === 'end' ? clamp((1 - u) / fl - .35) : o.fade === 'start' ? clamp(u / fl - .35) : 1; if (al <= 0) continue; const j = Math.min(e, i + 2); c.globalAlpha = ga * .4 * al; c.beginPath(); c.moveTo(pts[i][0], pts[i][1]); c.lineTo(pts[j][0], pts[j][1]); c.stroke(); } c.restore(); }
  const at = pdAt(c, 800, 450); m.position.set(at.x, PD.cur.top, at.z);
  m.geometry.setDrawRange(0, Math.max(0, Math.round((m.geometry.userData.n - 1) * clamp(k))) * m.geometry.userData.per); m.visible = k > .005;
}
/** A block of card standing off the page: x, y its middle, w × d its plan, T its height (the teaser's). */
function block3(c, id, x, y, w, d, T, col, o = {}) {
  const at = pdAt(c, x, y), m = pdPool('block-' + id, () => { const b = new THREE.Mesh(new ADD.RoundedBoxGeometry(1, 1, 1, 3, .06), pdOwn(pdMat(col, o.kind || 'card'))); b.geometry.translate(0, .5, 0); b.castShadow = true; b.receiveShadow = true; return b; });
  m.position.set(at.x, PD.cur.top, at.z); m.scale.set(w * at.s, T, d * at.s); pdAlpha(m, clamp(o.a ?? 1) * at.a);
}

// ── fills ──
/**
 * hatch(c, path, col, {a, gap, lw, ang, box, k, edge}): ruled hatching inside path(c) (which traces the shape): even
 * parallel strokes, k of them drawn (0…1), and the shape's outline when edge > 0 (its width).
 */
function hatch(c, path, col, o = {}) {
  const { a = 1, gap = 12, lw = 2, ang = -Math.PI / 4, box = [0, 0, W, H], k = 1, edge = 0 } = o; if (a <= 0 || k <= 0) return;
  const [bx, by, bw, bh] = box, cx = bx + bw / 2, cy = by + bh / 2, R = Math.hypot(bw, bh) / 2 + gap, n = Math.ceil(R / gap);
  c.save(); c.globalAlpha *= clamp(a);
  c.save(); c.beginPath(); path(c); c.clip(); c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'butt'; c.translate(cx, cy); c.rotate(ang); c.beginPath();
  const last = -n + Math.ceil(2 * n * clamp(k)); for (let i = -n; i <= last; i++) { c.moveTo(-R, i * gap); c.lineTo(R, i * gap); } c.stroke(); c.restore();
  if (edge > 0) { c.save(); c.strokeStyle = col; c.lineWidth = edge; c.lineJoin = 'round'; c.beginPath(); path(c); c.stroke(); c.restore(); }
  c.restore();
}
/** marker(c, pts, {col, lw, a, k}): a felt marker's stroke along pts: a round-ended line whose ink is a little uneven, drawn on as far as k. */
function marker(c, pts, o = {}) {
  const { col = DESK.cobalt, lw = 7, a = 1, k = 1, seed = 1 } = o; if (a <= 0 || k <= 0 || pts.length < 2) return;
  const P2 = []; for (let i = 0; i + 1 < pts.length; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], l = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / l, uy = (y1 - y0) / l, m = Math.floor(l / 26); for (let j = i ? 1 : 0; j <= m; j++) { const w = j ? (hash(seed + i * 17 + j, 5) - .5) * 1.6 : 0; P2.push([x0 + ux * j * 26 - uy * w, y0 + uy * j * 26 + ux * w]); } P2.push([x1, y1]); }
  inkLine(c, P2, { col, lw, a: a * .88, k }); inkLine(c, P2.map(q => [q[0] + .6, q[1] + .8]), { col, lw: lw * .5, a: a * .5, k });
}
/** Small tiles of card lying on the page: list [{x, y, s, h, col, lift, turn}] (page px, s its side); up to 256 of them. Ink on them: pdAbove. */
// (small squares of coloured paper, a card's thickness, matte, with the paper's tooth and a cut edge a shade lighter, each
// laid by hand a hair off square: the creator's comment 80, "small paper squares instead of plastic like cubes", in place
// of comment 75's moulded dice)
function pdTileMat(seeded = false) {   // (seeded: the grain follows a per-square aSeed, not where the square lies, so a moving square keeps it)
  const mt = pdLit(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .9, metalness: 0, envMap: PD.env, envMapIntensity: .08 })), base = mt.onBeforeCompile;
  mt.defines = { PD_MATTE: '' };
  mt.onBeforeCompile = (sh) => {
    base(sh);
    // the tile's own place: its corner-to-corner position in page px, and a seed from where it lies (moves with it)
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vTl; varying vec3 vTs;' + (seeded ? '\nattribute float aSeed;' : ''))
      .replace('#include <project_vertex>', 'vTl = position.xz; vTs = vec3(' + (seeded ? 'vec2(aSeed * 7.13, aSeed * 3.71)' : 'instanceMatrix[3].xz') + ', length(instanceMatrix[0].xyz));\n#include <project_vertex>');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vTl; varying vec3 vTs;\nfloat pdTh(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }\nfloat pdTn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(pdTh(i), pdTh(i + vec2(1., 0.)), f.x), mix(pdTh(i + vec2(0., 1.)), pdTh(i + vec2(1., 1.)), f.x), f.y); }')
      .replace('#include <opaque_fragment>', `{ vec2 p = vTl * vTs.z + floor(vTs.xy * .37) * 3.1;
        float tooth = pdTh(floor(p * 1.25)) - .5, mott = pdTn(p / 4.2) + .5 * pdTn(p / 1.6) - .75;
        float rim = 1. - smoothstep(.0, 1.1 / max(vTs.z, 4.), .5 - max(abs(vTl.x), abs(vTl.y)));
        outgoingLight *= (1. + tooth * .022 + mott * .055) * (1. + rim * .09); }\n#include <opaque_fragment>`);
  };
  mt.customProgramCacheKey = () => 'pd-tile-paper' + (seeded ? '-seeded' : ''); return mt;
}
const __pdE = new THREE.Euler(0, 0, 0, 'YXZ');
function tiles3(c, list, o = {}) {
  if (!pdMine(c) || !list.length) return;
  const S = PD.cur, al = clamp(o.a ?? 1) * c.globalAlpha; if (al <= 0) return;
  const im = pdPool('tiles-paper', () => { const geo = new THREE.BoxGeometry(1, 1, 1); geo.translate(0, .5, 0); const m = new THREE.InstancedMesh(geo, pdTileMat(), 256); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.renderOrder = 5000; m.setColorAt(0, new THREE.Color('#fff')); return m; });
  let n = 0;
  for (const t of list.slice(0, 256)) {
    const at = pdAt(c, t.x, t.y), s = t.s * at.s, seed = Math.round(t.x * 7 + t.y * 13), yaw = t.yaw ?? (hash(seed, 31) - .5) * .05, tone = .955 + .07 * hash(seed, 47);
    __pdM4.compose(__pdP.set(at.x, S.top + (t.lift || 0) * at.s, at.z), __pdQ.setFromEuler(__pdE.set(t.turn || 0, yaw, 0)), __pdS.set(s, (t.h ?? o.h ?? 1.8) * at.s, s));
    im.setMatrixAt(n, __pdM4); im.setColorAt(n, __pdC.set(t.col).multiplyScalar(tone)); n++;
  }
  im.count = n; im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true;
  im.material.transparent = al < 1; im.material.opacity = al; im.castShadow = al > .4; S.seq.push(im);
  S.top += Math.max(...list.slice(0, 256).map(t => t.h ?? o.h ?? 1.8)) + .4;
}


// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// The second style, 'collage' (the creator's eight frames, docs/statistics-for-finance/ep1/v4/refs-collage): the same
// drawings on torn paper, stacks with paper clips, index cards, kraft strips, a rule of wood and newsprint. The stuff is
// the board's pictures (cl-torn, cl-news, cl-wood, cl-kraft, cl-black, cl-white: Qwen-Image on this Mac); every word,
// number and line is drawn by code on top of it. A part asks for it with sheet(…, {kx: {…}}), which the first style ignores:
//   torn 'lrtb' (which sides), dark, stack n, clip [dx, dy, rot], pin [dx, dy], rules (index card), newsprint
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════
const KX = { lit: '#F3ECDC', paper: '#F8F5EC', ink: '#16140F', dark: '#0B0F17', kraft: ['#C4AE92', '#BBA486', '#CDB99E'], wood: '#D9AC74', card: '#F2E3C4' };   // card: warm cardstock, for cards that must stand off the cream desk (the creator's polish notes, 2026-12-02)
const kxOn = () => PD.style === 'collage';
/** The world's paper in this style: a whiter desk. */
function pdWorld(style) {
  if (PD.worldStyle === style || !PD.deskMesh) return; PD.worldStyle = style;
  if (!PD.deskTex[style]) { const pc = _cv(1600, 900), g = pc.getContext('2d'); g.fillStyle = KX.lit; g.fillRect(0, 0, 1600, 900); paperGrain(g, .8); const t = new THREE.CanvasTexture(pc); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.repeat.set(12, 12); t.anisotropy = 8; t.userData.shared = true; PD.deskTex[style] = t; }
  PD.deskMesh.material.map = PD.deskTex[style]; PD.deskMesh.material.needsUpdate = true; PD.scene.background = pdHex(style ? KX.lit : DESK.lit);
}
/** A board picture as a repeating texture in a uniform; false until it has loaded. */
function pdImg(id, u) {
  const it = _asset(id); if (!it || !it.img) return false;
  if (u.id !== id) { const cv = _cv(512, 512); cv.getContext('2d').drawImage(it.img, 0, 0, 512, 512); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.anisotropy = 4; u.value = t; u.id = id; }
  return true;
}
/** A picture laid over what is painted on g, as its stuff: multiply, the picture brought to a mean of white first. */
const __kxTex = new Map();
function kxTex(id, mean, k = 1) {
  const key = id + k; if (__kxTex.has(key)) return __kxTex.get(key); const it = _asset(id); if (!it || !it.img) return null;
  const cv = _cv(768, 768), g = cv.getContext('2d'); g.drawImage(it.img, 0, 0, 768, 768);
  // its mean is measured and taken out, so that the colour under it stays
  const s = _cv(1, 1), sg = s.getContext('2d'); sg.imageSmoothingQuality = 'high'; const half = _cv(32, 32); half.getContext('2d').drawImage(cv, 0, 0, 32, 32); sg.drawImage(half, 0, 0, 1, 1); const d = sg.getImageData(0, 0, 1, 1).data;
  const im = g.getImageData(0, 0, 768, 768), a = im.data; for (let i = 0; i < a.length; i += 4) for (let j = 0; j < 3; j++) a[i + j] = Math.max(0, Math.min(255, 246 + (a[i + j] - d[j]) * k)); g.putImageData(im, 0, 0);
  __kxTex.set(key, cv); return cv;
}
// ── chalk: in this style the black sheet is a slate written on in chalk (the creator's reference 3, 2026-12-02: grainy
// strokes, a little dust at their edges, lines and type that give no light of their own). chalkFill(c, col) is a fill or
// stroke style of chalk in that colour, one grain to a pixel of the ink; chalkLine(c, pts, o) a stroke drawn on as far as k.
const __chalkCv = new Map();
function chalkFill(c, col = '#F1EDE4', dense = .8) {
  const [R, G, B] = _hx(col).map(v => Math.min(255, Math.round(v / 6) * 6)), key = R + ',' + G + ',' + B + '|' + dense; let cv = __chalkCv.get(key);   // (a colour that changes from frame to frame keeps to a few tiles)
  if (!cv) {
    const n = 160; cv = _cv(n, n); const g = cv.getContext('2d'), im = g.createImageData(n, n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      // the slate's tooth: pits the chalk skips over, clumps where it lies thick (wrapped, so the tiles meet without a seam)
      const i = y * n + x, cl = hash((Math.floor(x / 3) % 53) + (Math.floor(y / 3) % 53) * 97, 611), px = hash(i, 613);
      let a = cl < .17 ? .22 + px * .3 : .7 + px * .3; if (px < (1 - dense) * .45) a *= .3;
      im.data[i * 4] = R; im.data[i * 4 + 1] = G; im.data[i * 4 + 2] = B; im.data[i * 4 + 3] = Math.round(255 * a);
    }
    g.putImageData(im, 0, 0); __chalkCv.set(key, cv);
  }
  const p = c.createPattern(cv, 'repeat'), z = _zoom(c); if (p && p.setTransform) p.setTransform(new DOMMatrix([1 / z, 0, 0, 1 / z, 0, 0])); return p || col;
}
function chalkLine(c, pts, o = {}) {
  const { col = '#F1EDE4', lw = 5, a = 1, k = 1, dash = null, seed = 1, dust = 1, wob = 1 } = o; if (a <= 0 || k <= 0 || pts.length < 2) return;
  const f = (pts.length - 1) * clamp(k), n = Math.floor(f), r = f - n, P = pts.slice(0, n + 1);
  if (r > 0 && n + 1 < pts.length) P.push([pts[n][0] + (pts[n + 1][0] - pts[n][0]) * r, pts[n][1] + (pts[n + 1][1] - pts[n][1]) * r]);
  const path = (dx, dy, j) => { c.beginPath(); P.forEach((q, i) => { const u = j ? (hash(i * 7 + seed, 41) - .5) * j : 0, v = j ? (hash(i * 7 + seed, 43) - .5) * j : 0; if (i) c.lineTo(q[0] + dx + u, q[1] + dy + v); else c.moveTo(q[0] + dx + u, q[1] + dy + v); }); };
  c.save(); c.globalAlpha *= clamp(a); c.lineCap = 'round'; c.lineJoin = 'round'; if (dash) c.setLineDash(dash);
  if (dust > 0) { c.save(); c.globalAlpha *= .1 * dust; c.strokeStyle = col; c.lineWidth = lw * 2.6; c.filter = 'blur(' + (lw * .7 * _zoom(c)).toFixed(1) + 'px)'; path(0, 0, 0); c.stroke(); c.restore(); }
  c.strokeStyle = chalkFill(c, col); c.lineWidth = lw; path(0, 0, lw * .16 * wob); c.stroke();
  c.globalAlpha *= .55; c.lineWidth = lw * .5; path(lw * .14, -lw * .1, lw * .3 * wob); c.stroke();
  c.restore();
}
/** chalkArrow(c, x, y, ang, s, o): an arrowhead of two chalk strokes at x, y pointing along ang. */
function chalkArrow(c, x, y, ang, s, o = {}) { const L = (t) => [x - Math.cos(ang + t) * s, y - Math.sin(ang + t) * s]; chalkLine(c, [L(.55), [x, y], L(-.55)], { ...o, wob: .4 }); }
// (the black sheet's lines are chalk in the second style; the first keeps its lit lines)
function glowLine(c, pts, o = {}) {
  if (!kxOn()) return glowLine2d(c, pts, o);
  const { col = DESK.crimsonLit, lw = 4, a = 1, k = 1 } = o;
  chalkLine(c, pts, { col: mixc(col, '#EDE6DA', .1), lw: Math.max(3, lw * .95), a, k, seed: pts.length });
}
function kxStuff(g, id, x, y, w, h, a = 1, k = 1, sc = 1) {
  const t = kxTex(id, 0, k); if (!t) return; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.globalCompositeOperation = 'multiply'; g.globalAlpha *= a; const s = 620 * sc; let iy = 0; for (let yy = y; yy < y + h; yy += s, iy++) { let ix = 0; for (let xx = x; xx < x + w; xx += s, ix++) { g.save(); g.translate(xx + (ix % 2 ? s : 0), yy + (iy % 2 ? s : 0)); g.scale(ix % 2 ? -1 : 1, iy % 2 ? -1 : 1); g.drawImage(t, 0, 0, s + .5, s + .5); g.restore(); } } g.restore();   // (tiles mirrored in turn, so no seam shows where they meet: comments 63, 64)
}
// the torn sheet: its picture stretched so that only the named sides are torn; `body` the mask inside its white torn band
const __kxTorn = new Map();
function kxTorn(sides, pw, ph) {
  const it = _asset('cl-torn'); if (!it || !it.img) return null;
  const key = sides + '|' + pw + '|' + ph; if (__kxTorn.has(key)) return __kxTorn.get(key);
  const big = sides.length < 3 ? .42 : .2, l = sides.includes('l') ? 0 : big, r = sides.includes('r') ? 0 : big, t = sides.includes('t') ? 0 : big * 1.15, b = sides.includes('b') ? 0 : big * 1.15;   // (the sides that are not torn lie outside; the fewer are torn, the larger the tear is drawn)
  const full = _cv(pw, ph), g = full.getContext('2d'), W1 = pw * (1 + l + r), H1 = ph * (1 + t + b); g.imageSmoothingQuality = 'high'; g.drawImage(it.img, -pw * l, -ph * t, W1, H1);
  // the printed face stops short of the torn edge, and is itself torn (comment 58): the picture's alpha, a little blurred
  // (on a wider canvas, so that a side that is not torn stays whole), cut high and hard, nudged by a slow noise (the tear
  // wanders, the white band narrows and widens), a quick one and a grain (the face rips, it is not cut); then fibres of
  // the white paper cross the edge
  const P = 40, band = Math.max(9, Math.min(pw, ph) * .022), wide = _cv(pw + 2 * P, ph + 2 * P), wg = wide.getContext('2d'); wg.filter = 'blur(' + band.toFixed(1) + 'px)'; wg.drawImage(it.img, P - pw * l + (sides.includes('l') ? band * .9 : 0), P - ph * t, W1, H1); wg.filter = 'none';
  const oct = (cell, seed) => { const nz = _cv(Math.ceil(pw / cell) + 2, Math.ceil(ph / cell) + 2), ng = nz.getContext('2d'), ni = ng.createImageData(nz.width, nz.height); for (let i = 0; i < ni.data.length; i += 4) { const v = 255 * hash(i, seed); ni.data[i] = ni.data[i + 1] = ni.data[i + 2] = v; ni.data[i + 3] = 255; } ng.putImageData(ni, 0, 0); const nb = _cv(pw, ph), nbg = nb.getContext('2d'); nbg.imageSmoothingQuality = 'high'; nbg.drawImage(nz, 0, 0, pw + cell, ph + cell); return nbg.getImageData(0, 0, pw, ph).data; };
  const n1 = oct(48, 17), n2 = oct(11, 29), n3 = oct(4, 41);
  const m = _cv(pw, ph), mg = m.getContext('2d'); mg.drawImage(wide, -P, -P);
  const im = mg.getImageData(0, 0, pw, ph), a = im.data, edge = [];
  for (let i = 0; i < a.length; i += 4) { const n = (n1[i] / 255 - .5) * 150 + (n2[i] / 255 - .5) * 50 + (n3[i] / 255 - .5) * 28, a0 = a[i + 3]; a[i] = a[i + 1] = a[i + 2] = 255; const v = a0 >= 250 ? 255 : Math.max(0, Math.min(255, (a0 + n - 188) * 16)); a[i + 3] = v; if (v > 30 && v < 225 && hash(i, 53) < .045) edge.push(i >> 2); }
  mg.putImageData(im, 0, 0);
  mg.save(); mg.globalCompositeOperation = 'destination-out'; mg.lineCap = 'round';
  for (let j = 0; j < edge.length; j++) { const e = edge[j], x = e % pw, y = (e / pw) | 0, ang = hash(j, 61) * Math.PI * 2, len = 2 + 9 * hash(j, 62) * hash(j, 63); mg.globalAlpha = .55 + .45 * hash(j, 64); mg.lineWidth = .7 + .9 * hash(j, 65); mg.beginPath(); mg.moveTo(x, y); mg.quadraticCurveTo(x + Math.cos(ang + .6) * len * .5, y + Math.sin(ang + .6) * len * .5, x + Math.cos(ang) * len, y + Math.sin(ang) * len); mg.stroke(); }
  mg.restore();
  // a dark sheet's own torn edge (the creator, 2026-12-02: "dark paper on top of white, but its torn part not white:
  // the same black paper, lit differently"): the picture's fibres, in a black a few shades lighter than its face
  // (darker and crisp, not the picture's soft fluff: the creator, "a bit darker torn edge and less blurry and smudged")
  const core = _cv(pw, ph), kg = core.getContext('2d'); kg.drawImage(full, 0, 0); { const ci = kg.getImageData(0, 0, pw, ph), ca = ci.data; for (let i = 0; i < ca.length; i += 4) { const lum = (ca[i] + ca[i + 1] + ca[i + 2]) / 765, t2 = 30 + 14 * (lum - .85) * 4; ca[i] = t2; ca[i + 1] = t2 + 4; ca[i + 2] = t2 + 10; ca[i + 3] = ca[i + 3] > 150 ? 255 : 0; } kg.putImageData(ci, 0, 0); }
  const out = { full, body: m, core }; __kxTorn.set(key, out); if (__kxTorn.size > 24) __kxTorn.delete(__kxTorn.keys().next().value); return out;
}
/** A flat thing of any outline: paint(g, q) fills a canvas (local units, its middle at 0, 0); its shadow is its own outline's. */
function kxCut(c, x, y, w, h, o, paint) {
  const { rot = 0, lift = 10, a = 1, up = 0, sk = .5 } = o, S = PD.cur, at = pdAt(c, x, y), turn = at.rot + rot, al = clamp(a) * at.a, W_ = w * at.s, H_ = h * at.s; if (al <= 0) return;
  c.save(); c.translate(x, y); c.rotate(rot); c.globalCompositeOperation = 'destination-out'; c.globalAlpha = clamp(a); c.fillRect(-w * .48, -h * .48, w * .96, h * .96); c.restore();
  pdInkShade(c, x, y, w * .97, h * .97, rot, { dx: -lift * .8 * at.s, dz: lift * .95 * at.s, blur: lift * .5 * at.s, a: al * sk / (1 + lift / 90) * 1.15, r: 2 });   // (its shadow on the ink under it: comment 81)
  const q = Math.min(S.ppu * at.s, 3000 / Math.max(w, h)), cw = Math.max(2, Math.round(w * q)), chh = Math.max(2, Math.round(h * q));
  const ob = pdPool('cut', () => { const cv = _cv(8, 8), m = pdFlat(cv); m.userData.cv = cv; return m; }), cv = ob.userData.cv; if (cv.width !== cw || cv.height !== chh) { cv.width = cw; cv.height = chh; ob.material.map.dispose(); ob.material.map = pdCanvasTex(cv); }
  const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.filter = 'none'; g.clearRect(0, 0, cw, chh); g.setTransform(cw / w, 0, 0, chh / h, cw / 2, chh / 2); paint(g, q, cv); ob.material.map.needsUpdate = true; ob.material.opacity = al;
  // its shade: the same outline, dark and blurred, thrown down-left as far as it is lifted
  const pad = .14, sw = Math.max(16, Math.round(cw * .3 * (1 + pad * 2))), shh = Math.max(16, Math.round(chh * .3 * (1 + pad * 2)));
  const sd = pdPool('cutshade', () => { const c2 = _cv(8, 8), m = new THREE.Mesh(__pdFlatGeo, new THREE.MeshBasicMaterial({ map: pdCanvasTex(c2), transparent: true, depthWrite: false })); m.userData.cv = c2; m.userData.flat = true; m.castShadow = m.receiveShadow = false; return m; }), c2 = sd.userData.cv; if (c2.width !== sw || c2.height !== shh) { c2.width = sw; c2.height = shh; sd.material.map.dispose(); sd.material.map = pdCanvasTex(c2); }
  const s2 = c2.getContext('2d'); s2.setTransform(1, 0, 0, 1, 0, 0); s2.globalCompositeOperation = 'source-over'; s2.filter = 'none'; s2.clearRect(0, 0, sw, shh); s2.filter = 'blur(' + Math.max(1, lift * .5 * .3 * q).toFixed(1) + 'px)'; s2.drawImage(cv, sw * pad / (1 + 2 * pad), shh * pad / (1 + 2 * pad), sw / (1 + 2 * pad), shh / (1 + 2 * pad)); s2.filter = 'none'; s2.globalCompositeOperation = 'source-in'; s2.fillStyle = 'rgb(52,42,28)'; s2.fillRect(0, 0, sw, shh); sd.material.map.needsUpdate = true; sd.material.opacity = al * sk / (1 + lift / 90);
  sd.position.set(at.x - lift * .8 * at.s, S.top + .1, at.z + lift * .95 * at.s); sd.rotation.y = -turn; sd.scale.set(W_ * (1 + pad * 2), 1, H_ * (1 + pad * 2)); S.seq.push(sd);
  ob.position.set(at.x, S.top + .15 + up, at.z); ob.rotation.y = -turn; ob.scale.set(W_, 1, H_); S.seq.push(ob);
}
/** sheet() in this style; true when it drew it. */
function kxSheet(c, x, y, w, h, o, draw) {
  const kx = o.kx || {}, a = clamp(o.a ?? 1); if (a <= 0) return true;
  const dark = kx.dark || (typeof o.col === 'string' && /^#0/.test(o.col)), face = dark ? kx.darkCol || KX.dark : kx.col || (o.col && /^#[A-D]/i.test(o.col) && !kx.white ? o.col : KX.paper);
  // (the pages that peeked out under a sheet are gone: they read as borders, comment 69)
  for (let i = 0; i > 0; i--) sheet(c, x + (i % 2 ? 7 : -6) * i * .8, y + 6 * i, w, h, { ...o, kx: { stuff: 1 }, rot: (o.rot || 0) + (i % 2 ? .016 : -.013) * i, lift: 5, col: i % 2 ? '#F1ECDF' : '#EDE7D8' }, null);
  const body = (g) => {
    g.fillStyle = face; g.fillRect(-w / 2, -h / 2, w, h); kxStuff(g, dark ? 'cl-black' : kx.newsprint ? 'cl-kraft' : 'cl-white', -w / 2, -h / 2, w, h, dark ? .9 : kx.newsprint ? .25 : .75, dark ? 1.4 : .9);
    if (kx.rules) { g.save(); g.lineWidth = 1.6; g.strokeStyle = 'rgba(120,140,165,.45)'; const st = kx.rules === true ? 46 : kx.rules; g.beginPath(); for (let yy = -h / 2 + st * 1.7; yy < h / 2 - 12; yy += st) { g.moveTo(-w / 2, yy); g.lineTo(w / 2, yy); } g.stroke(); g.strokeStyle = 'rgba(196,74,74,.55)'; g.beginPath(); g.moveTo(-w / 2, -h / 2 + st * 1.15); g.lineTo(w / 2, -h / 2 + st * 1.15); g.stroke(); g.restore(); }
    if (draw) { g.save(); draw(g); g.restore(); }
    // paper is never quite flat (comment 69): a gentle curl across it, lit from the upper right: the left side turns a
    // little away from the light, a soft sheen just right of the middle, the right edge lifts and darkens a touch
    if (!dark && kx.bend !== 0) { g.save(); g.globalCompositeOperation = 'source-atop'; const gx = g.createLinearGradient(-w / 2, 0, w / 2, 0); gx.addColorStop(0, 'rgba(70,52,30,.14)'); gx.addColorStop(.24, 'rgba(70,52,30,.03)'); gx.addColorStop(.58, 'rgba(255,252,244,.13)'); gx.addColorStop(.86, 'rgba(255,252,244,0)'); gx.addColorStop(1, 'rgba(70,52,30,.12)'); g.fillStyle = gx; g.fillRect(-w / 2, -h / 2, w, h);
      const gy = g.createLinearGradient(0, -h / 2, 0, h / 2); gy.addColorStop(0, 'rgba(255,252,244,.06)'); gy.addColorStop(.5, 'rgba(255,252,244,0)'); gy.addColorStop(1, 'rgba(70,52,30,.06)'); g.fillStyle = gy; g.fillRect(-w / 2, -h / 2, w, h); g.restore(); }
  };
  if (kx.torn) {
    kxCut(c, x, y, w, h, { ...o, lift: o.lift ?? 12 }, (g, q, cv) => {
      const T = kxTorn(kx.torn, Math.min(1400, Math.round(cv.width * .75)), Math.min(1400, Math.round(cv.height * .75)));
      if (!T) { body(g); return; }
      const tmp = _cv(cv.width, cv.height), t = tmp.getContext('2d'); t.setTransform(cv.width / w, 0, 0, cv.height / h, cv.width / 2, cv.height / 2); body(t); t.globalCompositeOperation = 'destination-in';
      // the black sheet lies on top; where it is torn, its own core shows, a lighter black, not white
      g.drawImage(dark ? T.core : T.full, -w / 2, -h / 2, w, h); t.drawImage(T.body, -w / 2, -h / 2, w, h); g.drawImage(tmp, -w / 2, -h / 2, w, h);
    });
  } else {
    kxCut(c, x, y, w, h, { ...o, lift: o.lift ?? 10 }, (g) => { const r = o.r ?? 2; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, r); g.clip(); body(g); });   // (no drawn border: comment 69)
  }
  const spot = (dx, dy) => { const t = o.rot || 0; return [x + dx * Math.cos(t) - dy * Math.sin(t), y + dx * Math.sin(t) + dy * Math.cos(t)]; };
  if (kx.clip) { const [px, py] = spot(kx.clip[0], kx.clip[1]); kxClip(c, px, py, (o.rot || 0) + (kx.clip[2] || 0), kx.clip[3] || 1, a); }
  if (kx.pin) { const [px, py] = spot(kx.pin[0], kx.pin[1]); kxPin(c, px, py, a); }
  return true;
}
/** A paper clip of wire over a sheet's edge. */
function kxClip(c, x, y, rot = 0, sc = 1, a = 1) {
  const S = PD.cur, at = pdAt(c, x, y), m = pdPool('clip', () => {
    const P = [[9, -20], [9, 22], [0, 34], [-9, 22], [-9, -34], [2, -50], [14, -36], [14, 30], [0, 48], [-15, 32], [-15, -14]], curve = new THREE.CatmullRomCurve3(P.map(q => new THREE.Vector3(q[0], 3.2, q[1])), false, 'catmullrom', .32);
    const k = new THREE.Mesh(new THREE.TubeGeometry(curve, 160, 2.1, 8), pdLit(new THREE.MeshStandardMaterial({ color: pdHex('#A9A7A2'), roughness: .3, metalness: .95, envMap: PD.env, envMapIntensity: 1.1 }))); k.castShadow = true; k.receiveShadow = false; return k; });
  m.position.set(at.x, S.top + .6, at.z); m.rotation.y = -(at.rot + rot); m.scale.setScalar(sc * at.s); pdAlpha(m, clamp(a) * at.a); m.visible = a > .3;
}
/** A push pin. */
function kxPin(c, x, y, a = 1) {
  const S = PD.cur, at = pdAt(c, x, y), m = pdPool('pin', () => { const g = new THREE.Group(), mt = () => pdLit(new THREE.MeshStandardMaterial({ color: pdHex('#B79A6C'), roughness: .5, metalness: .1, envMap: PD.env, envMapIntensity: .3 })), prof = [[0, 0], [7, 0], [8, 2], [5, 6], [4.6, 14], [8.5, 18], [9.5, 22], [8, 26], [0, 27]].map(q => new THREE.Vector2(q[0], q[1])), k = new THREE.Mesh(new THREE.LatheGeometry(prof, 32), mt()); k.castShadow = true; g.add(k); return g; });
  m.position.set(at.x, S.top + .4, at.z); m.scale.setScalar(1.25 * at.s); m.rotation.x = -.18; m.rotation.z = -.14; pdAlpha(m, clamp(a) * at.a); m.visible = a > .3;
}
/** The rule of wood, drawn flat (its box is brassRuler's): ticks along its top edge, big figures, its name. */
function woodRule2d(k, w, h, o = {}) {
  const { x0 = w / 2, unit = 94, title = 'Daily return', lo = -5, hi = 6, labA = 1 } = o, it = _asset('cl-wood');   // (labA: its printed figures and name fade as one)
  k.fillStyle = KX.wood; k.fillRect(0, 0, w, h); if (it && it.img) { const ih = Math.min(it.h, it.w * h / w); k.drawImage(it.img, 0, (it.h - ih) / 2, it.w, ih, 0, 0, w, h); }
  const gr = k.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,236,200,.3)'); gr.addColorStop(.08, 'rgba(255,236,200,0)'); gr.addColorStop(1, 'rgba(90,50,14,.16)'); k.fillStyle = gr; k.fillRect(0, 0, w, h); k.save(); k.globalCompositeOperation = 'multiply'; k.fillStyle = 'rgb(234,222,236)'; k.fillRect(0, 0, w, h); k.restore();
  k.strokeStyle = 'rgba(40,24,8,.85)'; k.fillStyle = 'rgba(34,20,6,.92)'; k.textAlign = 'center'; k.textBaseline = 'middle';
  for (let v = Math.ceil((-x0) / unit * 10); v <= (w - x0) / unit * 10; v++) { const xx = x0 + v * unit / 10; if (xx < 10 || xx > w - 10) continue; k.lineWidth = v % 10 === 0 ? 2.6 : 1.5; k.beginPath(); k.moveTo(xx, 0); k.lineTo(xx, h * (v % 10 === 0 ? .2 : v % 5 === 0 ? .15 : .1)); k.stroke(); if (v % 20 === 0 && v / 10 >= lo && v / 10 <= hi) { const q = v / 10; k.font = SANS(Math.min(44, h * .2), 600); k.globalAlpha = labA; k.fillText((q > 0 ? '+' : q < 0 ? '−' : '') + Math.abs(q) + '%', xx, h * (o.foot ? .285 : .4)); k.globalAlpha = 1; } }
  if (title) { k.globalAlpha = labA; k.font = SANS(Math.min(38, h * (o.foot ? .135 : .16)), 500); try { k.letterSpacing = '1px'; } catch (e) {} k.fillText(String(title).toUpperCase(), o.titleX ?? x0, h * (o.foot ? .445 : .7)); }
}
/** The rule of wood lying along the histogram's foot (the axis of this style): its top edge is the base line. */
function kxFoot(c, o = {}) {
  const { a = 1, title = 1, labels = 1 } = o; if (a <= 0) return; const x = h4X(-6.4), w = h4X(6.4) - x, la = Math.round(clamp(labels) * 12) / 12;   // (its figures fade in twelve steps, each a new print of its face, rather than going in one frame)
  c.save(); c.globalAlpha *= a; brassRuler(c, x, H4.base + 2, w, 260, { x0: h4X(0), unit: H4.unit, lo: la > 0 ? -4 : 99, hi: 4, labA: la, title: title > 0 && la > 0 ? 'Daily return' : '', titleX: h4X(0) - x, foot: 1, a: 1 }); c.restore();
}
/** A heading in this style's heavy serif; sub under it. */
function kxHead(c, text, y = 84, a = 1, sub, o = {}) {
  if (a <= 0) return; c.save(); c.globalAlpha *= clamp(a); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = o.col || KX.ink; c.font = SERIF(o.size || 88, 700); try { c.letterSpacing = '1px'; } catch (e) {} c.fillText(text, o.x ?? 800, y + 8 * (1 - clamp(a))); try { c.letterSpacing = '0px'; } catch (e) {} if (sub) { c.font = SERIF(46, 400); c.fillText(sub, o.x ?? 800, y + 82); } c.restore();
}
/** The newspaper: a folded stack of newsprint (the picture), and what paint(g) prints on its face. */
function kxNews(c, x, y, w, o, paint) {
  const it = _asset('cl-news'), h = it && it.img ? w * it.h / it.w : w * .86;
  kxCut(c, x, y, w, h, { lift: 18, sk: .55, ...o }, (g) => { if (it && it.img) { g.save(); g.scale(-1, 1); g.drawImage(it.img, -w / 2, -h / 2, w, h); g.restore();   // (mirrored: the picture's own shade falls to the left, away from the light at the upper right: comment 72)
 g.save(); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = .5; g.fillStyle = '#E9DCC0'; g.fillRect(-w / 2, -h / 2, w, h); g.restore(); } else { g.fillStyle = '#D9D3C4'; g.fillRect(-w / 2, -h / 2, w, h); } g.save(); g.globalCompositeOperation = 'multiply'; paint(g, w, h); g.restore(); });
}
/** Columns of print too small to read (lines of words), for newsprint. */
function kxPrint(g, x, y, w, h, cols, seed = 1, size = 15) {
  const gut = size * 1.4, cw = (w - gut * (cols - 1)) / cols, lh = size * 1.5; g.save(); g.fillStyle = 'rgba(40,36,30,.62)';
  for (let k = 0; k < cols; k++) for (let r = 0; r * lh < h; r++) { let xx = x + k * (cw + gut); const end = xx + cw * (hash(r + k * 91, seed + 3) < .12 ? .45 : 1); let i = 0; while (xx < end - 4) { const ww = Math.min(end - xx, size * (.9 + 3.4 * hash(r * 37 + i, seed + k))); g.fillRect(xx, y + r * lh, ww, size * .5); xx += ww + size * .38; i++; } }
  g.restore();
}
