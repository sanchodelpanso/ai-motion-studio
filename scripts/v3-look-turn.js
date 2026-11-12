/* BLUEPRINT (creator, 2026-11-12: "3D mixed with blueprint-like drawings") */
// The desk is a sheet of blueprint paper: a saturated blue with a faint pale grid (a line every 10 units, a stronger one
// every 50) and a slow mottle, never cream. Hardware stays real and solid in its own colours (a green logic board,
// black chips, a light phone shell, the black rack), no outlines, soft contact shadows. What is abstract is drawn ON
// the blue in two ways: pale ink line drawings (P.ink, thin even strokes, dimension lines with arrowheads, hatching)
// and flat filled illustrations (P.fill bodies with P.fillLine outlines and P.fillShade shading, as the Switch page's
// small front-view drawing), both lying in the paper's plane. Explanation (headings, callouts, numbered notes, the
// stack's words) faces the screen; labels on a part or a cell lie on that face in perspective: a print lifts its words
// to the screen only when it asks (ink(..., {face: true})). Where a flat drawing explains better, the 3D thing becomes
// it with a camera move (square-on, perspective flattening, shading draining to flat fills): never a drawing from
// nowhere. Orange (P.signal) is the like and what is happening now and the only thing that glows; red wrong, green
// right; logos keep their colours.
/* RECIPE */
// pageDisc(c, x, y, r, n, col?): the navy number disc (P.disc), its numeral white, centred on x, y with radius r.
// pageWrap(c, s, px, max, font?, weight?): s broken into lines no wider than max at that type size.
// pageHead(c, x, y, o): a numbered heading at its top-left x, y: o.num, o.head (set in capitals), o.lines (copy,
//   each wrapped to o.w), o.size (the heading's type height: the disc, the copy and the leading follow it), o.fig
//   (a large light figure under the copy, as −1) in o.tone, o.col (ink), o.soft (the copy's ink). Returns the
//   block's height. The heading part draws it in paper units; an overlay draws it in frame px.
// bpLine(c, pts, {w, col, dash}): a pale ink polyline [[x, y], …] on a print. bpArrow(c, x0, y0, x1, y1, {w, col,
//   head}): a line ending in a filled arrowhead. bpDim(c, x0, y0, x1, y1, label, {off, col, size}): a dimension line
//   offset off from the edge it measures, arrowheads both ends, extension lines, its label in the middle.
//   bpHatch(c, x, y, w, h, {step, col}): diagonal hatching clipped to the box. bpBox(c, x, y, w, h, {fill, line, r,
//   lw}): a filled illustration's body (P.fill and P.fillLine unless said).
function pageDisc(c, x, y, r, n, col) {
  c.save(); c.fillStyle = col || P.disc; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
  c.strokeStyle = P.ink; c.lineWidth = Math.max(.3, r * .08); c.stroke();
  txt(c, String(n), x, y + r * .06, r * 1.3, { font: 'cond', weight: 800, col: '#ffffff', align: 'center', base: 'middle', track: 0 });
  c.restore();
}
function bpLine(c, pts, o) {
  const q = o || {}; c.save(); c.strokeStyle = q.col || P.ink; c.lineWidth = q.w ?? .5; c.lineCap = 'round'; c.lineJoin = 'round';
  if (q.dash) c.setLineDash(q.dash);
  c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); c.restore();
}
function bpArrow(c, x0, y0, x1, y1, o) {
  const q = o || {}, h = q.head ?? 2.4, a = Math.atan2(y1 - y0, x1 - x0), col = q.col || P.ink;
  bpLine(c, [[x0, y0], [x1 - Math.cos(a) * h * .8, y1 - Math.sin(a) * h * .8]], q);
  c.save(); c.fillStyle = col; c.beginPath(); c.moveTo(x1, y1);
  c.lineTo(x1 - Math.cos(a - .38) * h, y1 - Math.sin(a - .38) * h); c.lineTo(x1 - Math.cos(a + .38) * h, y1 - Math.sin(a + .38) * h); c.closePath(); c.fill(); c.restore();
}
function bpDim(c, x0, y0, x1, y1, label, o) {
  const q = o || {}, off = q.off ?? 4, col = q.col || P.inkSoft, size = q.size ?? 3.2, a = Math.atan2(y1 - y0, x1 - x0), nx = -Math.sin(a) * off, ny = Math.cos(a) * off;
  bpLine(c, [[x0, y0], [x0 + nx * 1.25, y0 + ny * 1.25]], { w: .3, col }); bpLine(c, [[x1, y1], [x1 + nx * 1.25, y1 + ny * 1.25]], { w: .3, col });
  const ax = x0 + nx, ay = y0 + ny, bx = x1 + nx, by = y1 + ny, mx = (ax + bx) / 2, my = (ay + by) / 2;
  bpArrow(c, mx, my, ax, ay, { w: .3, col, head: size * .6 }); bpArrow(c, mx, my, bx, by, { w: .3, col, head: size * .6 });
  if (label) { c.save(); c.translate(mx, my); c.rotate(Math.abs(a) > Math.PI / 2 ? a + Math.PI : a); const tw = String(label).length * size * .55 + size * .6; c.fillStyle = P.paper; c.fillRect(-tw / 2, -size * .7, tw, size * 1.4); txt(c, label, 0, 0, size, { font: 'cond', weight: 700, col, align: 'center', base: 'middle' }); c.restore(); }
}
function bpHatch(c, x, y, w, h, o) {
  const q = o || {}, s = q.step ?? 1.6; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.strokeStyle = q.col || P.inkFaint; c.lineWidth = q.w ?? .25;
  for (let t = -h; t < w; t += s) { c.beginPath(); c.moveTo(x + t, y + h); c.lineTo(x + t + h, y); c.stroke(); } c.restore();
}
function bpBox(c, x, y, w, h, o) {
  const q = o || {}; rr(c, x, y, w, h, q.r ?? 1); c.fillStyle = q.fill || P.fill; c.fill();
  c.strokeStyle = q.line || P.fillLine; c.lineWidth = q.lw ?? .5; c.stroke();
}
// the paper (creator, 2026-11-12: "flat blue is boring, the picture looks desaturated"): a deep, saturated blueprint
// blue with a soft pool of light round the desk, darker toward the far edges, and a crisp blueprint grid drawn in the
// shader (anti-aliased per pixel, fading where it would get too fine, so it never blurs or shimmers); a second plane
// over it only darkens where something shades it, so every object keeps its close soft shadow. The sun stands high and a
// little behind; a small studio round the desk gives the hardware real reflections, so metal and plastic read rich.
const __SUN2 = new THREE.Vector3(30, 600, -70).normalize();
function setup(scene, renderer) {
  scene.background = new THREE.Color(P.paperEdge);
  scene.fog = new THREE.Fog(P.paperEdge, TUNE.fogNear, TUNE.fogFar);
  renderer.toneMapping = THREE.NoToneMapping;
  // the studio the hardware reflects: a deep blue room, a broad soft light overhead, a warm key front-left, a cool rim
  const env = new THREE.Scene(), add = (geo, col, k, at, rot) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(...at); if (rot) m.rotation.set(...rot); env.add(m); };
  add(new THREE.BoxGeometry(80, 40, 80), '#1d2f52', 1, [0, 0, 0]);
  add(new THREE.PlaneGeometry(46, 46), '#ffffff', 2.2, [0, 19.5, 0], [Math.PI / 2, 0, 0]);
  add(new THREE.PlaneGeometry(26, 16), '#fff1df', 2.6, [-30, 6, 30], [0, Math.PI / 4, 0]);
  add(new THREE.PlaneGeometry(18, 22), '#cfe2ff', 1.6, [34, 4, -30], [0, -Math.PI / 4 - Math.PI, 0]);
  add(new THREE.PlaneGeometry(80, 80), '#2a4f8f', .9, [0, -19.5, 0], [-Math.PI / 2, 0, 0]);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(env, .04).texture; pm.dispose();
  scene.environmentIntensity = TUNE.env;
  scene.add(new THREE.HemisphereLight(TUNE.skyColor, TUNE.groundColor, TUNE.sky));
  const back = new THREE.DirectionalLight(TUNE.backColor, TUNE.back); back.position.set(-420, 300, 520); scene.add(back);
  const sun = new THREE.DirectionalLight(TUNE.sunColor, TUNE.sun);
  sun.position.copy(__SUN2).multiplyScalar(800); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
  const s = sun.shadow.camera; s.left = -900; s.right = 900; s.top = 900; s.bottom = -900; s.near = 10; s.far = 2400;
  sun.shadow.bias = -.0004; sun.shadow.normalBias = .3; sun.shadow.radius = TUNE.shadowSoft;
  scene.add(sun); scene.add(sun.target); __fx.sun = sun;
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(12000, 12000), new THREE.ShaderMaterial({
    uniforms: { cIn: { value: new THREE.Color(P.paper) }, cOut: { value: new THREE.Color(P.paperEdge) }, cGrid: { value: new THREE.Color(P.gridLine) },
      ctr: { value: new THREE.Vector2(TUNE.poolX, TUNE.poolZ) }, r0: { value: TUNE.pool0 }, r1: { value: TUNE.pool1 }, gA: { value: TUNE.gridMinor }, gB: { value: TUNE.gridMajor } },
    vertexShader: 'varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform vec3 cIn, cOut, cGrid; uniform vec2 ctr; uniform float r0, r1, gA, gB; varying vec3 vW;
      float grid(vec2 p, float step, float wd) {
        vec2 q = p / step, fw = fwidth(q), g = abs(fract(q - .5) - .5) / max(fw, vec2(1e-5));
        float l = 1.0 - min(min(g.x, g.y) / wd, 1.0);
        return l * (1.0 - smoothstep(.08, .32, max(fw.x, fw.y)));
      }
      void main() {
        float r = length(vW.xz - ctr), k = smoothstep(r0, r1, r);
        vec3 c = mix(cIn, cOut, k * k * (3.0 - 2.0 * k));
        float g = max(grid(vW.xz, 10.0, 1.0) * gA, grid(vW.xz, 50.0, 1.3) * gB);
        c = mix(c, cGrid, g * (1.0 - .6 * k));
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  paper.rotation.x = -Math.PI / 2; paper.position.y = -.08; paper.userData.ground = true;
  scene.add(paper);
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(12000, 12000), new THREE.ShadowMaterial({ color: new THREE.Color(P.shadow), opacity: TUNE.shadow, depthWrite: false }));
  shade.rotation.x = -Math.PI / 2; shade.position.y = -.05; shade.receiveShadow = true; shade.userData.ground = true; shade.userData.flat = true;
  scene.add(shade);
}
// the grade: a little more saturation and contrast at the very end of the frame (patched into the look's finishing
// shader once, the first frame it exists), so the picture never reads washed out
function __grade() {
  if (!__pp || __pp.graded) return;
  const m = __pp.quad.material, sat = (TUNE.sat ?? 1.15).toFixed(3), con = (TUNE.con ?? 1.06).toFixed(3);
  m.fragmentShader = m.fragmentShader.replace('gl_FragColor = vec4(c, 1.0);', `{ float lg = dot(c, vec3(.2126, .7152, .0722)); c = max(mix(vec3(lg), c, ${sat}), 0.0); c = pow(c / .18, vec3(${con})) * .18; }\n        gl_FragColor = vec4(c, 1.0);`);
  m.needsUpdate = true; __pp.graded = true;
}
function __fitShadow(camera) {
  __grade();
  const sun = __fx.sun;
  if (!sun) return;
  camera.getWorldDirection(__dir);
  const o = camera.position, t = __dir.y < -1e-3 ? -o.y / __dir.y : 0;
  __mid.copy(o).addScaledVector(__dir, t); __mid.y = 0;
  const span = camera.isOrthographicCamera ? (camera.top - camera.bottom) / camera.zoom : 2 * o.distanceTo(__mid) * Math.tan(camera.fov * Math.PI / 360);
  const e = Math.max(30, Math.min(1400, span * 1.15)), s = sun.shadow.camera;
  sun.position.copy(__mid).addScaledVector(__SUN2, 1200); sun.target.position.copy(__mid); sun.target.updateMatrixWorld();
  if (s.right !== e) { s.left = -e; s.right = e; s.top = e; s.bottom = -e; s.updateProjectionMatrix(); }
}
// only what is orange or red glows (the like, a signal, a fault): pale ink lines and white rings stay crisp
function __sort(scene) {
  const out = [];
  const warm = (m) => { const k = m.color; return !!k && k.r > .7 && k.g < .72 && k.b < .5; };
  const walk = (o, solid, acc) => {
    if (!o.visible) return;
    solid = solid || !!o.userData.solid; acc = acc || !!o.userData.accent;
    if (o.isMesh && o.material) {
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      const glow = (!!m.isMeshBasicMaterial && m.fog === false && m.colorWrite !== false) || !!m.isShaderMaterial;
      out.push({ o, glow, lit: glow && !m.map && m.visible !== false && m.opacity >= .4 && !m.isShaderMaterial && warm(m), flat: !!o.userData.flat || (m.transparent && m.opacity < 1), solid, accent: acc, ground: !!o.userData.ground });
    } else if ((o.isLine || o.isPoints) && o.material) out.push({ o, glow: false, lit: false, flat: true, solid, accent: acc, ground: false });
    for (const k of o.children) walk(k, solid, acc);
  };
  walk(scene, false, false);
  return out;
}
// the video's type (creator, 2026-11-12: "fonts are bad"): headings and labels in Roboto Condensed bold, the Switch
// page's condensed capitals; copy in DM Sans; codes and numbers in DM Mono; no serif numerals
const TYPE = { cond: '"Roboto Condensed", "Archivo Variable", sans-serif', sans: '"DM Sans Variable", "DM Sans", sans-serif', mono: '"DM Mono", "JetBrains Mono", monospace', serif: '"DM Sans Variable", sans-serif' };
function pageWrap(c, s, px, max, font, weight) {
  c.save(); c.font = `${weight || 700} ${px}px ${TYPE[font] || TYPE.sans}`;
  const words = String(s ?? '').split(/\s+/).filter(Boolean), out = []; let line = '';
  for (const w of words) { const t = line ? line + ' ' + w : w; if (line && c.measureText(t).width * 1.04 > max) { out.push(line); line = w; } else line = t; }
  if (line) out.push(line); c.restore(); return out;
}
function pageHead(c, x, y, o) {
  const size = o.size || 8, R = size * .7, col = o.col || P.ink, soft = o.soft || P.inkSoft, w = o.w || size * 14;
  const hx = x + 2 * R + size * .45, lh = size * 1.08, cs = size * .62, cl = cs * 1.34, max = w - (hx - x);
  const heads = pageWrap(c, String(o.head || '').toUpperCase(), size, max, 'cond', 800);
  pageDisc(c, x + R, y + R, R, o.num ?? 1, o.disc);
  const ty = heads.length > 1 ? y + size * .92 : y + R + size * .36;
  heads.forEach((l, i) => txt(c, l, hx, ty + i * lh, size, { font: 'cond', weight: 800, col, track: .02 }));
  let cy = Math.max(y + 2 * R, ty + (heads.length - 1) * lh + size * .28) + cl * .95;
  for (const para of (o.lines || [])) for (const l of pageWrap(c, para, cs, max, 'sans', 500)) { txt(c, l, hx, cy, cs, { font: 'sans', weight: 500, col: soft }); cy += cl; }
  if (o.fig) { cy += size * .25; c.fillStyle = o.tone || col; c.fillRect(hx, cy, size * 1.8, Math.max(.5, size * .06)); txt(c, String(o.fig), hx, cy + size * 2.3, size * 2.5, { font: 'serif', weight: 300, col: o.tone || col }); cy += size * 2.6; }
  return cy - y;
}

// the look's ink, owned by the board
function ink(w, d, draw, o) {
  const opt = o || {}, k = Math.min(opt.ppu || 20, 4096 / Math.max(w, d)), cv = document.createElement('canvas');
  cv.width = Math.max(2, Math.round(w * k)); cv.height = Math.max(2, Math.round(d * k));
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2);
  const props = { map: tex, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 };
  const m = new THREE.Mesh(g, opt.lit === false ? new THREE.MeshBasicMaterial(props) : new THREE.MeshLambertMaterial(props));
  m.material.userData.owner = m.uuid;
  m.userData.flat = true; m.receiveShadow = true;
  // its words lie in its own plane (a label on a part, a cell's value) unless it asks to face the screen (face: true)
  m.userData.ink = { cv, k, w, d, draw, want: null, missing: false, flat: opt.face === true, words: [] };
  reink(m, opt.state ?? null);
  return m;
}

// the look's reink, owned by the board
// Explanation flat to the screen, labels on their faces (creator, 2026-11-12, blueprint): a print that asks
// (ink(..., {face: true}): the stack's words, a card read as explanation) has each word lifted off its paper and stood
// upright facing the camera at its own place and size, drawn over the parts; every other print keeps its words in its
// own plane, in perspective, as a label on a part or a value in a cell is.
let __flatWords = null;
const __fwTex = new Map(), __fwA = new THREE.Vector3(), __fwQ = new THREE.Quaternion(), __fwS = new THREE.Vector3();
function __fwTexture(r) {
  const H = 64, key = [r.w8, r.fam, r.stretch, r.track, r.col, r.align, r.base, r.str].join('|');
  let t = __fwTex.get(key); if (t) return t;
  const cv = document.createElement('canvas'); let c = cv.getContext('2d');
  const setF = () => { c.font = `${r.w8} ${H}px ${r.fam}`; try { c.fontStretch = r.stretch; } catch (e) { /* older canvas */ } try { c.letterSpacing = `${r.track * H}px`; } catch (e) { /* older canvas */ } };
  setF();
  const mw = c.measureText(r.str).width, pad = H * .25;
  cv.width = Math.max(2, Math.ceil(mw + 2 * pad)); cv.height = Math.ceil(H * 1.7);
  c = cv.getContext('2d'); setF();
  const al = r.align === 'center' ? 'center' : (r.align === 'right' || r.align === 'end') ? 'right' : 'left';
  const ax = al === 'center' ? cv.width / 2 : al === 'right' ? cv.width - pad : pad;
  const ay = (r.base === 'top' || r.base === 'hanging') ? H * .2 : r.base === 'middle' ? H * .85 : r.base === 'bottom' ? H * 1.55 : H * 1.25;
  c.fillStyle = r.col; c.textAlign = al; c.textBaseline = r.base || 'alphabetic'; c.fillText(r.str, ax, ay);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  t = { tex, cw: cv.width, ch: cv.height, ax, ay, H };
  if (__fwTex.size > 3000) __fwTex.clear();
  __fwTex.set(key, t);
  return t;
}
function __fwSync(m, list) {
  const p = m.userData.ink;
  for (const o of p.words || []) { m.remove(o); o.geometry.dispose(); o.material.dispose(); }
  p.words = list.map((r) => {
    const t = __fwTexture(r), T = r.T, sy = Math.hypot(T.c, T.d) / p.k, sx = Math.hypot(T.a, T.b) / p.k;
    const hW = r.size * sy, u = hW / t.H, kx = r.k * (sy > 0 ? sx / sy : 1), gw = t.cw * u * kx, gh = t.ch * u;
    // held by the middle of its letters, where their middle was on the print
    const off = (r.base === 'top' || r.base === 'hanging') ? .5 : r.base === 'middle' ? 0 : r.base === 'bottom' ? -.5 : -.36;
    const geo = new THREE.PlaneGeometry(gw, gh); geo.translate(gw / 2 - t.ax * u * kx, (t.ay + off * t.H) * u - gh / 2, 0);
    const mt = new THREE.MeshBasicMaterial({ map: t.tex, transparent: true, depthTest: false, depthWrite: false });
    const w = new THREE.Mesh(geo, mt); w.renderOrder = 38; w.frustumCulled = false; w.castShadow = false; w.receiveShadow = false;
    const q = T.transformPoint(new DOMPoint(r.x, r.y + off * r.size));
    w.userData = { flat: true, word: { at: new THREE.Vector3(q.x / p.k - p.w / 2, .04, q.y / p.k - p.d / 2), a: r.a } };
    w.onBeforeRender = (rd, sc, cam) => __fwPlace(m, w, cam);
    m.add(w);
    return w;
  });
}
// the word upright to the camera at its anchor, at the print's own scale (its size on the paper, not foreshortened)
function __fwPlace(m, w, cam) {
  const W = w.userData.word, e = m.matrixWorld.elements;
  const s = Math.min(Math.hypot(e[0], e[1], e[2]), Math.hypot(e[8], e[9], e[10]));
  __fwA.copy(W.at).applyMatrix4(m.matrixWorld);
  cam.getWorldQuaternion(__fwQ);
  w.matrixWorld.compose(__fwA, __fwQ, __fwS.set(s, s, s));
  w.material.opacity = Math.max(0, Math.min(1, (m.material.opacity ?? 1) * (W.a ?? 1)));
}
function reink(m, state) {
  const p = m && m.userData.ink; if (!p) return;
  const want = JSON.stringify(state ?? null);
  if (p.want === want && !p.missing) return;
  const c = p.cv.getContext('2d');
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, p.cv.width, p.cv.height); c.scale(p.k, p.k);
  c.lineCap = 'round'; c.lineJoin = 'round';
  __inkMissing = false;
  if (p.flat) __flatWords = [];
  let words = null;
  try { p.draw(c, p.w, p.d, state); } finally { words = __flatWords; __flatWords = null; }
  if (p.flat) __fwSync(m, words || []);
  p.missing = __inkMissing; p.want = want;
  m.material.map.needsUpdate = true;
}

// the look's txt, owned by the board
function txt(c, s, x, y, size, o) {
  const opt = o || {}, f = opt.font || 'cond', str = String(s ?? '');
  c.save();
  c.font = `${opt.weight || (f === 'mono' ? 500 : f === 'sans' ? 500 : 700)} ${size}px ${TYPE[f] || TYPE.cond}`;
  try { c.letterSpacing = `${(opt.track ?? (f === 'cond' ? .02 : 0)) * size}px`; } catch (e) { /* older canvas */ }
  c.fillStyle = opt.col || P.ink; c.textAlign = opt.align || 'left'; c.textBaseline = opt.base || 'alphabetic';
  let w = c.measureText(str).width, k = 1;
  if (opt.max && w > opt.max) { k = opt.max / w; w = opt.max; }
  // inside a flat print: the word is not laid in the paper but lifted off it and set flat to the screen (__fwSync)
  if (__flatWords && str.trim()) {
    __flatWords.push({ str, x, y, size, k, T: c.getTransform(), w8: String(opt.weight || (f === 'mono' ? 500 : f === 'sans' ? 500 : 700)), fam: TYPE[f] || TYPE.cond, stretch: 'normal', track: opt.track ?? (f === 'cond' ? .02 : 0), col: String(c.fillStyle), align: c.textAlign, base: c.textBaseline, a: c.globalAlpha });
    c.restore(); return w;
  }
  c.translate(x, y); c.scale(k, 1); c.fillText(str, 0, 0);
  c.restore();
  return w;
}
