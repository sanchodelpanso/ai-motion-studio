// ── Ledger as a world (2026-12-08) ──
// The page is the floor of a 3D world: 1 unit = 1 px of the 1600 × 900 page, the page's middle (800, 450) is the world's
// origin, x right, z down the page, y up out of it. Seen straight down, a frame is the flat page as drawn in 2D.
//
// A component is one of two kinds:
//   · ink — it has draw(c, p, ch, x) and nothing else. Its drawing is printed flat on the page, unlit, in the exact
//     colours of P (scripts/ledger.mjs gives it build / update: ldStage and ldPlay).
//   · a thing — it has build(p, x) → a THREE.Object3D and update(obj, p, ch, x). Built with ldMat (matte, one colour),
//     ldPrint (a face printed by drawing code), ldBox / ldDisc / ldTube, it stands on the page, lit by one soft key, and
//     throws a short shadow on the paper and on the ink.
// A drawing can also stand things up from inside draw: ldPool(kind, make) gives one of its own objects each frame, and
// ldAt(c, x, y) says where a point of the drawing lies in the world; c = ldAbove(c) for ink that lies over them.
const LD = { PPU: 2, order: 0, tick: null, cur: null, sun: null, SUN: new THREE.Vector3(-.36, 1, -.5).normalize(), AMB: .68, KEY: .38 };
const ldCv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const ldTex = (cv) => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t; };

function setup(scene, renderer) {
  LD.tick = null; LD.order = 0;
  renderer.toneMapping = THREE.NoToneMapping;          // the palette's colours as written
  renderer.shadowMap.type = THREE.PCFShadowMap;
  scene.background = new THREE.Color(P.paper);
  scene.add(new THREE.AmbientLight(0xffffff, Math.PI * LD.AMB));
  const sun = LD.sun = new THREE.DirectionalLight(0xffffff, Math.PI * LD.KEY / LD.SUN.y);
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.radius = 2.5; sun.shadow.bias = -.0004; sun.shadow.normalBias = .4;
  scene.add(sun, sun.target);
  // what takes the things' shadows: a clear sheet just over the ink
  const g = new THREE.PlaneGeometry(40000, 40000); g.rotateX(-Math.PI / 2);
  const sh = new THREE.Mesh(g, new THREE.ShadowMaterial({ color: new THREE.Color(P.ink), opacity: .2, depthWrite: false }));
  sh.position.y = .3; sh.renderOrder = 1e6; sh.receiveShadow = true; sh.userData.flat = true; sh.name = 'shade'; scene.add(sh);
}
function render(renderer, scene, camera) {
  const t = camera.userData.target || [0, 0, 0], reach = camera.position.distanceTo(new THREE.Vector3(t[0], t[1], t[2]));
  const half = Math.max(700, reach * Math.tan((camera.fov || 24) * Math.PI / 360) * 2.4), R = 4000, sun = LD.sun, s = sun.shadow.camera;
  sun.position.set(t[0], 0, t[2]).addScaledVector(LD.SUN, R); sun.target.position.set(t[0], 0, t[2]); sun.target.updateMatrixWorld();
  s.left = -half; s.right = half; s.top = half; s.bottom = -half; s.near = R - 1500; s.far = R + 1500; s.updateProjectionMatrix();
  renderer.render(scene, camera);
}

// ── the paper itself ──
/** The page as a floor far past the frame: cream graph paper, its grid on the page's own lines; ldGroundSet(g, dark) turns it to the night ground. */
function ldGround(pitch = TUNE.grid, grid = true) {
  const tile = (bg, line) => {
    const k = 4, cv = ldCv(pitch * k, pitch * k), c = cv.getContext('2d'); c.fillStyle = bg; c.fillRect(0, 0, cv.width, cv.height);
    if (grid) { c.strokeStyle = line; c.lineWidth = 1.5 * k; c.beginPath(); for (const u of [0, pitch * k]) { c.moveTo(u, 0); c.lineTo(u, cv.height); c.moveTo(0, u); c.lineTo(cv.width, u); } c.stroke(); }
    const t = ldTex(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(400, 400); return t;
  };
  const geo = new THREE.PlaneGeometry(400 * pitch, 400 * pitch); geo.rotateX(-Math.PI / 2);
  const g = new THREE.Group(), day = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tile(P.paper, P.grid) })), night = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tile(P.night, P.nightGrid), transparent: true, opacity: 0, depthWrite: false }));
  // (its corner on a grid line of the page: the page's (0, 0) is the world's (−800, −450))
  for (const m of [day, night]) { m.userData.flat = true; m.userData.ground = true; }
  const ox = ((800 % pitch) + pitch) % pitch, oz = ((450 % pitch) + pitch) % pitch;
  day.position.set(-ox, 0, -oz); night.position.set(-ox, .04, -oz); night.renderOrder = -10; night.visible = false;
  g.add(day, night); g.userData.night = night;
  return g;
}
function ldGroundSet(g, dark) { const n = g.userData.night, d = clamp(dark || 0); n.visible = d > .002; n.material.opacity = d; }

// ── the stage a component's drawing is printed on ──
const __ldFlat = (() => { const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); g.userData.shared = true; return g; })();
/** A drawing's stage: build() returns it. o.rect: the page area its ink covers, px from the node's middle ([-800, -450, 1600, 900]), or a function of its channels; o.ppu: its sharpness; o.live: it moves by the ambient clock too. */
function ldStage(draw, o = {}) {
  const g = new THREE.Group();
  g.userData.ld = { draw, rect: typeof o.rect === 'function' ? o.rect({}) : o.rect || [-800, -450, 1600, 900], rectOf: typeof o.rect === 'function' ? o.rect : null, ppu: o.ppu || LD.PPU, ppu0: o.ppu || LD.PPU, live: !!o.live, layers: [], pool: {}, used: {}, seq: [], key: null, g, top: 0, li: -1 };
  g.userData.noShadow = true;
  return g;
}
function ldLayer(S, y) {
  const i = ++S.li, [rx, ry, rw, rh] = S.rect, w = Math.round(rw * S.ppu), h = Math.round(rh * S.ppu);
  let L = S.layers[i];
  if (L && (L.cv.width !== w || L.cv.height !== h)) { L.cv.width = w; L.cv.height = h; L.mesh.material.map.dispose(); L.mesh.material.map = ldTex(L.cv); }
  if (!L) {
    const cv = ldCv(w, h), mesh = new THREE.Mesh(__ldFlat, new THREE.MeshBasicMaterial({ map: ldTex(cv), transparent: true, depthWrite: false }));
    mesh.userData.flat = true; mesh.userData.ink = true; S.g.add(mesh); L = S.layers[i] = { cv, c: cv.getContext('2d'), mesh };
  }
  const c = L.c; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.filter = 'none'; c.shadowBlur = 0; c.shadowColor = 'transparent';
  c.clearRect(0, 0, L.cv.width, L.cv.height); c.setTransform(S.ppu, 0, 0, S.ppu, -rx * S.ppu, -ry * S.ppu); c.lineCap = 'butt'; c.lineJoin = 'miter';
  L.mesh.scale.set(rw, 1, rh); L.y = y; L.mesh.position.set(rx + rw / 2, y + .15, ry + rh / 2); L.mesh.visible = true; L.used = true;
  S.seq.push(L.mesh);
  return c;
}
const ldMine = (c) => !!LD.cur && LD.cur.layers.some(L => L.c === c);
/** Ink from here on lies over the things stood up so far, `lift` above the tallest: c = ldAbove(c). */
function ldAbove(c, lift = .4) {
  const S = LD.cur; if (!ldMine(c)) return c;
  const m = c.getTransform(), a = c.globalAlpha, n = ldLayer(S, S.top + lift);
  n.setTransform(m.a, m.b, m.c, m.d, m.e, m.f); n.globalAlpha = a;
  return n;
}
/** Where a point of the drawing lies on its stage: x, z from the node's middle; s the drawing's scale there, rot its turn, a its opacity. */
function ldAt(c, x, y) {
  const S = LD.cur, m = c.getTransform();
  return { x: (m.a * x + m.c * y + m.e) / S.ppu + S.rect[0], z: (m.b * x + m.d * y + m.f) / S.ppu + S.rect[1], s: Math.hypot(m.a, m.b) / S.ppu, rot: Math.atan2(m.b, m.a), a: c.globalAlpha };
}
/** One of the drawing's own things this frame (the 1st, 2nd… of its kind asked for), made once; ldTop(y) tells the stage how tall what stands on it is. */
function ldPool(kind, make) {
  const S = LD.cur, pool = S.pool[kind] ??= [], i = S.used[kind] = (S.used[kind] || 0) + 1;
  if (!pool[i - 1]) { const o = pool[i - 1] = make(); o.traverse(m => { if (m.isMesh && !m.userData.flat) { m.castShadow = true; m.receiveShadow = true; } }); S.g.add(o); }
  pool[i - 1].visible = true; return pool[i - 1];
}
function ldTop(y) { if (LD.cur) LD.cur.top = Math.max(LD.cur.top, y); }
function ldPlay(g, p, ch, x) {
  const S = g.userData.ld;
  if (LD.tick !== x) { LD.tick = x; LD.order = 0; LD.floor = 0; }
  const key = JSON.stringify(ch) + (S.live ? '|' + (x.t || 0).toFixed(3) : '') + '|' + Object.keys(globalThis.__ASSETS || {}).length;
  if (key !== S.key) {
    S.key = key; S.seq = []; S.used = {}; S.top = 0; S.li = -1; for (const L of S.layers) L.used = false;
    if (S.rectOf) { S.rect = S.rectOf(ch); S.ppu = Math.min(S.ppu0, 8000 / S.rect[2]); }
    LD.cur = S;
    try { S.draw(ldLayer(S, 0), p, ch, x); } finally { LD.cur = null; }
    for (const L of S.layers) { L.mesh.visible = !!L.used; if (L.used) L.mesh.material.map.needsUpdate = true; }
    for (const kind of Object.keys(S.pool)) S.pool[kind].forEach((o, i) => { o.visible = i < (S.used[kind] || 0); });
  }
  // ink lies in the order the nodes and their layers were drawn, and over the bars and tiles of the nodes before it
  // (a callout laid on a histogram was cut by its blocks)
  for (const L of S.layers) if (L.used) L.mesh.position.y = L.y + .15 + LD.floor;
  for (const m of S.seq) m.renderOrder = ++LD.order;
  if (S.top > 0) LD.floor = Math.max(LD.floor, S.top + .4);
}

// ── what things are made of ──
/** Matte, one colour of the look (a role's name or a hex); lit by the key, so its sides read darker than its top. */
function ldMat(col, o = {}) { return new THREE.MeshLambertMaterial({ color: new THREE.Color(P[col] || col), ...o }); }
/** The same, unlit: exactly the colour, whatever way it faces. */
function ldFlatMat(col, o = {}) { return new THREE.MeshBasicMaterial({ color: new THREE.Color(P[col] || col), ...o }); }
/** A face printed by drawing code: fn(c, w, h) draws in a w × h box whose origin is its middle; `px` its sharpness. Lit like ldMat. */
function ldPrint(w, h, fn, o = {}) {
  const k = o.px || 3, cv = ldCv(w * k, h * k), c = cv.getContext('2d'); c.setTransform(k, 0, 0, k, w * k / 2, h * k / 2); fn(c, w, h);
  return new THREE.MeshLambertMaterial({ map: ldTex(cv), transparent: !!o.clear });
}
/** A block w wide, h tall, d deep (down the page), standing on y = 0 with its middle at the origin. */
function ldBox(w, h, d, mat) { const g = new THREE.BoxGeometry(w, h, d); g.translate(0, h / 2, 0); return new THREE.Mesh(g, typeof mat === 'string' ? ldMat(mat) : mat); }
/** A disc r wide and th thick, lying on y = 0: its rim in `rim`, its two faces as given (materials, e.g. ldPrint). The back face reads the right way up once it is turned over about the page's vertical. */
function ldDisc(r, th, rim, top, back) {
  const g = new THREE.Group(), side = new THREE.Mesh(new THREE.CylinderGeometry(r, r, th, 72, 1, true), typeof rim === 'string' ? ldMat(rim) : rim);
  const a = new THREE.CircleGeometry(r, 72); a.rotateX(-Math.PI / 2); a.translate(0, th / 2, 0);
  const b = new THREE.CircleGeometry(r, 72); b.rotateX(Math.PI / 2); b.rotateY(Math.PI); b.translate(0, -th / 2, 0);
  g.add(side, new THREE.Mesh(a, top), new THREE.Mesh(b, back || top));
  for (const m of g.children) m.position.y = th / 2;
  return g;
}
/** A round tube along a path of [x, y, z] points (a curve standing in space, a 3D plot's line). */
function ldTube(pts, r = 3, mat = 'ink') {
  const curve = new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(q[0], q[1], q[2])), false, 'catmullrom', .2);
  return new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(8, pts.length * 4), r, 10, false), typeof mat === 'string' ? ldMat(mat) : mat);
}

// ── bars and tiles: blocks of card lying on the page (the look's slabs() comes here) ──
const __ldCols = new Map(), __ldUnit = (() => { const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, .5, 0); g.userData.shared = true; return g; })();
const ldColor = (s) => { let c = __ldCols.get(s); if (!c) { c = new THREE.Color(); c.setStyle(String(s).replace(/rgba\(([^,]+),([^,]+),([^,]+),[^)]+\)/, 'rgb($1,$2,$3)')); __ldCols.set(s, c); } return c; };
const __ldM = new THREE.Matrix4(), __ldQ = new THREE.Quaternion(), __ldV = new THREE.Vector3(), __ldS = new THREE.Vector3(), __ldUp = new THREE.Vector3(0, 1, 0);
function ldSlabs(c, th = 8, o = {}) {
  const cap = o.cap || 4096, a = c.globalAlpha, clip = o.clip;
  const m = ldPool('slabs' + cap, () => { const im = new THREE.InstancedMesh(__ldUnit, new THREE.MeshLambertMaterial({ color: 0xffffff }), cap); im.frustumCulled = false; im.setColorAt(0, new THREE.Color()); return im; });
  m.count = 0; m.material.transparent = a < .999; m.material.opacity = a; m.material.depthWrite = a > .5; m.castShadow = a > .5; m.visible = a > .003;
  ldTop(th);
  return { rect(x, y, w, h, col) {
    if (clip) { const x1 = Math.min(x + w, clip[2]), y1 = Math.min(y + h, clip[3]); x = Math.max(x, clip[0]); y = Math.max(y, clip[1]); w = x1 - x; h = y1 - y; }
    if (w <= 0 || h <= 0 || m.count >= cap) return;
    const p = ldAt(c, x + w / 2, y + h / 2);
    m.setMatrixAt(m.count, __ldM.compose(__ldV.set(p.x, .2, p.z), __ldQ.setFromAxisAngle(__ldUp, -p.rot), __ldS.set(w * p.s, Math.max(.05, th), h * p.s)));
    m.setColorAt(m.count, ldColor(col)); m.count++; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true;
  } };
}
