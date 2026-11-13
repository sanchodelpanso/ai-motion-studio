/* FIELD MANUAL (creator, 2026-11-13: "palette, details and overall style" from their 10 s animation and the anatomy
   page; the plain server and the boxed tags from the second picture) */
// The desk is warm cream paper, never a grid. Every solid part is inked by the look with one even dark line (its
// silhouette and folds), faces matte and lit evenly, a close soft shadow under what hovers: a flat illustration made
// solid. Hardware in the video's colours: a muted green board with gold traces and pads, charcoal chips, a slate case,
// plain charcoal server units. Tags: a real logo and the name in condensed capitals in a thin rounded box on a cream
// card, one thin dark line to the part ending in a dot. Notes and the stack: dark ink flat to the screen, the stack's
// floors filled in the anatomy page's muted colours. Orange (P.signal) is the like and what happens now; teal (P.net)
// is the network: the packet and the server answering; only those two glow. Red wrong, green right; logos keep their
// colours. Where a flat drawing explains better, the 3D thing becomes it with a camera move.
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
// the paper (creator, 2026-11-12: "flat blue is boring", "not a grid", then their picture of layered blue paper
// ridges): paper-cut layers of blue with a rough lit relief (below); a second plane
// over it only darkens where something shades it, so every object keeps its close soft shadow. The sun stands high and a
// little behind; a small studio round the desk gives the hardware real reflections, so metal and plastic read rich.
// the key light low from the front right (creator, 2026-11-13, set with the light tool: 26° round from +z toward +x,
// 16° above the ground), so shadows fall long behind the parts
const __SUN2 = new THREE.Vector3(.425, .280, .861).normalize();
function setup(scene, renderer) {
  scene.background = new THREE.Color(P.paperEdge);
  scene.fog = new THREE.Fog(P.paperEdge, TUNE.fogNear, TUNE.fogFar);
  renderer.toneMapping = THREE.NoToneMapping;
  // the studio the hardware reflects: a warm grey room, a cream floor, a broad soft light overhead, a warm key front-left, a cool rim
  const env = new THREE.Scene(), add = (geo, col, k, at, rot) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(...at); if (rot) m.rotation.set(...rot); env.add(m); };
  add(new THREE.BoxGeometry(80, 40, 80), '#bdb6a6', 1, [0, 0, 0]);
  add(new THREE.PlaneGeometry(46, 46), '#ffffff', 2.2, [0, 19.5, 0], [Math.PI / 2, 0, 0]);
  add(new THREE.PlaneGeometry(26, 16), '#fff1df', 2.6, [-30, 6, 30], [0, Math.PI / 4, 0]);
  add(new THREE.PlaneGeometry(18, 22), '#cfe2ff', 1.6, [34, 4, -30], [0, -Math.PI / 4 - Math.PI, 0]);
  add(new THREE.PlaneGeometry(80, 80), '#e9e2cf', .9, [0, -19.5, 0], [-Math.PI / 2, 0, 0]);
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
  // the backdrop, switchable (creator, 2026-11-12: "functionality to switch such backgrounds so I could test which I
  // like"): TUNE.backdrop picks one of BACKDROPS, the look's knobs panel shows them as a list. 0 and 1 lie on the desk
  // in the world; the others are wallpapers behind the 3D, flat to the frame (their dots, ribs and crosses stay crisp
  // and undistorted), drifting a little with the camera so the world still moves over them. Shadows fall on all of them.
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(12000, 12000), new THREE.ShaderMaterial({
    uniforms: { mode: { value: Math.round(TUNE.backdrop ?? 0) }, grainK: { value: TUNE.backdropGrain ?? .5 }, res: { value: new THREE.Vector2(1600, 900) }, drift: { value: new THREE.Vector2() },
      cLight: { value: new THREE.Color(P.paperHi) }, cMid: { value: new THREE.Color(P.paper) }, cDeep: { value: new THREE.Color(P.paperEdge) },
      ctr: { value: new THREE.Vector2(TUNE.poolX, TUNE.poolZ) }, dir: { value: new THREE.Vector2(-Math.sin(TUNE.ridgeYaw * Math.PI / 180), -Math.cos(TUNE.ridgeYaw * Math.PI / 180)) },
      band: { value: TUNE.ridgeBand }, wave: { value: TUNE.ridgeWave }, layers: { value: TUNE.ridgeLayers }, relief: { value: TUNE.relief }, grain: { value: TUNE.grainSize } },
    vertexShader: 'varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform int mode; uniform float grainK; uniform vec2 res, drift;
      uniform vec3 cLight, cMid, cDeep; uniform vec2 ctr, dir; uniform float band, wave, layers, relief, grain; varying vec3 vW;
      float hash(vec2 p) { p = fract(p * vec2(127.1, 311.7)); p += dot(p, p + 34.53); return fract(p.x * p.y); }
      float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p); vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y); }
      float fbm(vec2 p) { float h = 0.0, a = .5; for (int o = 0; o < 5; o++) { h += a * vnoise(p); p *= 2.03; a *= .5; } return h; }
      float n1(float x) { float i = floor(x), f = fract(x); float u = f * f * (3.0 - 2.0 * f); return mix(hash(vec2(i, 7.0)), hash(vec2(i + 1.0, 7.0)), u); }
      vec3 hx(float r, float g, float b) { return pow(vec3(r, g, b) / 255.0, vec3(2.2)); }
      float height(vec2 p, float px) { float h = 0.0, a = .5, f = 1.0 / grain;
        for (int o = 0; o < 6; o++) { float fade = 1.0 - smoothstep(.35, .7, px * f); h += a * (vnoise(p * f) - .5) * fade; f *= 2.03; a *= .52; } return h; }
      // film grain on the frame's pixels: crisp, never a blur
      vec3 grainy(vec3 c, float k) { float g = hash(floor(gl_FragCoord.xy)) - .5, g2 = hash(floor(gl_FragCoord.xy) + 17.3) - .5; return c * (1.0 + k * (g * .9 + g2 * .5)); }
      // 0 · royal glow: a soft cyan-tinted pool round the desk, royal blue, deep indigo far off
      vec3 royal(vec2 p) { float r = length((p - ctr) * vec2(1.0, 1.25)), a = 1.0 - smoothstep(0.0, 520.0, r), k = smoothstep(300.0, 1700.0, r);
        return mix(mix(hx(54.0, 103.0, 192.0), hx(79.0, 143.0, 218.0), a * a), hx(22.0, 40.0, 106.0), k * k * (3.0 - 2.0 * k)); }
      // 1 · paper ridges: layered paper-cut ridges, lighter toward the back, a rough relief lit like paper
      vec3 ridges(vec2 p) {
        vec2 d = normalize(dir), q = vec2(d.y, -d.x);
        float t = dot(p - ctr, q), s = dot(p - ctr, d);
        s += wave * (n1(t / 720.0 + 3.1) + n1(t / 250.0 + 11.7) * .45 + n1(t / 90.0 + 5.3) * .16 + n1(t / 34.0 + 1.7) * .05 - .83);
        float L = s / band, i = floor(L), f = fract(L), lev = clamp((i + layers * .5) / layers, 0.0, 1.0);
        vec3 c = lev < .5 ? mix(cDeep, cMid, lev * 2.0) : mix(cMid, cLight, (lev - .5) * 2.0);
        c *= 1.0 - .3 * pow(1.0 - smoothstep(0.0, .3, f), 1.6); c *= 1.0 + .07 * smoothstep(.95, 1.0, f);
        vec3 v = normalize(vW - cameraPosition); float el = clamp(abs(v.y), .2, 1.0); vec2 hd = normalize(v.xz + vec2(1e-5)), hp = vec2(hd.y, -hd.x);
        vec2 g = hp * dot(p, hp) + hd * dot(p, hd) * el; float px = length(fwidth(g)), e = max(px, .4);
        float h0 = height(g, px), hX = height(g + vec2(e, 0.0), px), hZ = height(g + vec2(0.0, e), px);
        vec3 n = normalize(vec3(-(hX - h0) / e * relief, 1.0, -(hZ - h0) / e * relief));
        return c * clamp(.9 + .75 * dot(n - vec3(0, 1, 0), normalize(vec3(-.35, .0, -.9))), .55, 1.35);
      }
      // 2 · grain split: deep navy above, a teal field below a soft diagonal, heavy film grain
      vec3 split(vec2 uv) {
        vec3 c = mix(hx(10.0, 14.0, 42.0), hx(36.0, 46.0, 98.0), smoothstep(1.0, .25, uv.y));
        vec2 A = vec2(.18, .22), B = vec2(1.05, .64), n = normalize(vec2(-(B.y - A.y), B.x - A.x));
        float dd = dot(uv - A, n), side = smoothstep(.012, -.012, dd);
        vec3 teal = mix(hx(14.0, 72.0, 98.0), hx(46.0, 158.0, 178.0), exp(-length((uv - vec2(.62, .44)) * vec2(1.0, 1.6)) * 2.6));
        return grainy(mix(c, teal, side), .55 * grainK + .1);
      }
      // 3 · halftone: blue dots on charcoal, their size following a slow cloudy field, fuller toward the bottom
      vec3 halftone(vec2 fc) {
        float pitch = 15.0 * res.y / 900.0; vec2 cell = floor(fc / pitch), cc = (cell + .5) * pitch, uv = cc / res;
        float f = fbm(uv * vec2(3.0, 2.2) + vec2(1.7, 4.1)) * 1.25 + (.62 - uv.y) * 1.25 - .35;
        float r = pitch * .46 * clamp(f, 0.0, 1.0), d = length(fc - cc), aa = 1.0;
        float dot0 = 1.0 - smoothstep(r - aa, r + aa, d);
        return mix(hx(30.0, 30.0, 34.0), hx(58.0, 120.0, 196.0), dot0 * step(.06, f));
      }
      // 4 · aurora grain: a mesh of blue, violet, ember orange and magenta, grained
      vec3 aurora(vec2 uv) {
        vec2 a = vec2(res.x / res.y, 1.0), p = uv * a; vec3 acc = vec3(0.0); float ws = 0.0;
        vec3 cols[5]; vec2 pts[5];
        cols[0] = hx(48.0, 140.0, 196.0); pts[0] = vec2(1.45, .95); cols[1] = hx(28.0, 40.0, 120.0); pts[1] = vec2(.25, .9);
        cols[2] = hx(110.0, 40.0, 140.0); pts[2] = vec2(.35, .5); cols[3] = hx(226.0, 132.0, 52.0); pts[3] = vec2(.05, .12); cols[4] = hx(200.0, 38.0, 90.0); pts[4] = vec2(1.5, .05);
        for (int i = 0; i < 5; i++) { float w = exp(-dot(p - pts[i], p - pts[i]) / .22); acc += cols[i] * w; ws += w; }
        return grainy(acc / max(ws, 1e-4), .6 * grainK + .12);
      }
      // 5 · HUD: a dark navy plate, faint diagonal stripes, a field of tiny crosses, large crosshairs on a wider grid,
      // two tinted tiles
      vec3 hud(vec2 fc) {
        float k = res.y / 900.0; vec2 q = fc / k; vec3 c = hx(5.0, 16.0, 28.0);
        if (fract((q.x + q.y) / 18.0) < .5) c += hx(8.0, 18.0, 30.0) * .25;
        vec2 big = mod(q, 150.0), small = mod(q, 37.5);
        vec2 tile = floor(q / 150.0);
        if ((tile.x == 6.0 && tile.y == 4.0) || (tile.x == 1.0 && tile.y == 1.0)) c = mix(c, hx(14.0, 48.0, 66.0), .55);
        float lineG = (min(big.x, 150.0 - big.x) < .6 || min(big.y, 150.0 - big.y) < .6) ? .06 : 0.0;
        vec2 sd = min(small, 37.5 - small), bd = min(big, 150.0 - big);
        float tiny = (sd.x < .55 && sd.y < 3.0) || (sd.y < .55 && sd.x < 3.0) ? .35 : 0.0;
        float cross = (bd.x < .9 && bd.y < 11.0) || (bd.y < .9 && bd.x < 11.0) ? .85 : 0.0;
        return mix(c, hx(200.0, 214.0, 228.0), max(max(tiny, cross), lineG));
      }
      // 6 · fluted glass: a soft ember-and-blue light seen through vertical glass ribs
      vec3 fluted(vec2 fc) {
        float k = res.y / 900.0, w = 11.0 * k, i = floor(fc.x / w), f = fract(fc.x / w);
        float xs = (i + .5) * w + (f - .5) * w * -1.4;
        vec2 uv = vec2(xs, fc.y) / res, a = vec2(res.x / res.y, 1.0);
        vec3 c = hx(10.0, 18.0, 48.0);
        c = mix(c, hx(232.0, 120.0, 86.0), exp(-dot((uv - vec2(.0, .62)) * a, (uv - vec2(.0, .62)) * a) / .1));
        c = mix(c, hx(240.0, 170.0, 150.0), .6 * exp(-dot((uv - vec2(.08, .5)) * a, (uv - vec2(.08, .5)) * a) / .03));
        c = mix(c, hx(74.0, 120.0, 184.0), exp(-dot((uv - vec2(.72, .22)) * a, (uv - vec2(.72, .22)) * a) / .14));
        float prof = .78 + .34 * sin(f * 3.14159); c *= prof; c *= 1.0 - .35 * smoothstep(.9, 1.0, f);
        return c;
      }
      // 7 · cream paper (creator, 2026-11-13): the video's warm cream, a slow mottle (no fibre: it read as lines), deeper
      // toward the frame's edges, a whisper of grain: paper, not a flat fill
      vec3 cream(vec2 fc, vec2 uv) {
        float k = res.y / 900.0; vec2 q = fc / k, a = vec2(res.x / res.y, 1.0);
        vec3 c = mix(cMid, cDeep, .55 * smoothstep(.45, 1.25, length((uv - vec2(.5, .5)) * a * vec2(.85, 1.1))));
        c = mix(c, cLight, .35 * (1.0 - smoothstep(0.0, .5, length((uv - vec2(.5, .55)) * a))));
        c *= 1.0 + (fbm(q / 300.0 + 3.7) - .5) * .045;
        return grainy(c, .09 * grainK);
      }
      void main() {
        vec2 fc = gl_FragCoord.xy + drift, uv = fc / res;
        vec3 c = mode == 1 ? ridges(vW.xz) : mode == 2 ? split(uv) : mode == 3 ? halftone(fc) : mode == 4 ? aurora(uv) : mode == 5 ? hud(fc) : mode == 6 ? fluted(fc) : mode == 7 ? cream(fc, uv) : royal(vW.xz);
        c += (hash(gl_FragCoord.xy) - .5) / 255.0;
        gl_FragColor = vec4(max(c, 0.0), 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  // the wallpapers know the frame's size and drift a touch with the camera's aim, so the world moves over them
  paper.onBeforeRender = (rd, sc, cam) => { const u = paper.material.uniforms; rd.getDrawingBufferSize(u.res.value); const t = cam.position; u.drift.value.set(t.x * .12, -t.z * .06).multiplyScalar(u.res.value.y / 900); };
  paper.rotation.x = -Math.PI / 2; paper.position.y = -.08; paper.userData.ground = true;
  // the paper writes no depth and the shade over it is pushed toward the eye: 0.03 mm apart they fought in the depth
  // buffer on wide shots (near 1 mm, a metre out the depth's step is ~0.06 mm) and the shadows came and went in bands
  paper.material.depthWrite = false; paper.renderOrder = -10;
  scene.add(paper);
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(12000, 12000), new THREE.ShadowMaterial({ color: new THREE.Color(P.shadow), opacity: TUNE.shadow, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -6 }));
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
// only what is orange or red (the like, a signal, a fault) or teal (the network) glows: ink lines and rings stay crisp
function __sort(scene) {
  const out = [];
  const warm = (m) => { const k = m.color; return !!k && ((k.r > .7 && k.g < .72 && k.b < .5) || (k.r < .2 && k.g > .45 && k.b > .3)); };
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
