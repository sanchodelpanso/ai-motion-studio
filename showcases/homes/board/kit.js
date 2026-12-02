// ==== Fieldhouse Homes: the kit every part of the board builds from (showcases/homes/board/kit.js). make-board.ts puts
// it in front of each part's own code, after LAYOUT (where each stage's drawing lies on the sheet), so the parts share one
// way of drawing a home: textures that keep their size in cm, walls with their openings, modules, the four homes a
// client can choose, the furniture from the model kit (showcases/homes/blender/kit.py), words printed on the sheet.
// What is heavy is made once for the page (globalThis.__fieldhouse): the textures, the kit's file. Units cm, y up.
const FH = globalThis.__fieldhouse ??= { tex: {}, tmats: {}, kit: null, asked: false, waiters: [] };
const ASSETS = '/scenes/assets/fieldhouse-homes/';
const T = 16;   // a wall's thickness
const B = 30;   // the plinth the ground modules stand on
const H0 = 300; // a module's height, floor cassette to roof cassette

// ---- the fixed camera (yaw 45, pitch 30, orthographic): the sheet's own across and down, on the paper and in the air
const SQ2 = Math.SQRT2;
/** A point on the paper from where it is on the sheet: cm across (right), cm down. */
function onSheet(sx, sy) { return [(sx + 2 * sy) / SQ2, (2 * sy - sx) / SQ2]; }
/** The sheet's right and up as world directions (what faces the camera lies in their plane). */
const RIGHT = new THREE.Vector3(Math.SQRT1_2, 0, -Math.SQRT1_2), UPV = new THREE.Vector3(-.35355, .86603, -.35355), TOWARD = new THREE.Vector3(.61237, .5, .61237);
/** A point on a plane facing the camera through p: u cm right, v cm up (as the sheet reads). */
function faceAt(p, u, v, out = []) { out[0] = p[0] + RIGHT.x * u + UPV.x * v; out[1] = p[1] + RIGHT.y * u + UPV.y * v; out[2] = p[2] + RIGHT.z * u + UPV.z * v; return out; }

// ---- textures, generated once for the page: birch ply panels, planks, the roof membrane, concrete, plaster, film
function tex(kind) {
  if (FH.tex[kind]) return FH.tex[kind];
  const N = 512, cv = document.createElement('canvas'); cv.width = cv.height = N; const c = cv.getContext('2d'), r = rng(kind.length * 97 + 3);
  const base = { birch: '#b3875b', plank: '#ab8259', membrane: '#5a5754', concrete: '#cdcac3', plaster: '#f2eee6', floor: '#e6d2b0', film: '#f4f3ef', slab: '#dad6cd', ply: '#e9dcc3' }[kind] ?? '#e8e2d6';
  c.fillStyle = base; c.fillRect(0, 0, N, N);
  const grain = (a, n, len) => { for (let i = 0; i < n; i++) { c.strokeStyle = `rgba(120,85,45,${a * (.4 + r() * .6)})`; c.lineWidth = .6 + r() * 1.2; const x = r() * N, y = r() * N; c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + len * .3, y + (r() - .5) * 6, x + len * .7, y + (r() - .5) * 6, x + len, y + (r() - .5) * 4); c.stroke(); } };
  const speck = (n, dark, light) => { for (let i = 0; i < n; i++) { c.fillStyle = r() < .5 ? dark : light; const q = .8 + r() * 1.6; c.fillRect(r() * N, r() * N, q, q); } };
  if (kind === 'birch' || kind === 'floor' || kind === 'plank' || kind === 'ply') { c.save(); if (kind === 'birch') { c.translate(N, 0); c.rotate(Math.PI / 2); } grain(kind === 'ply' ? .1 : .16, 180, 160); c.restore(); }
  // (vertical timber boards, eight to the tile: each its own tone, a dark joint between, as the reference's cladding)
  if (kind === 'birch') { for (let b = 0; b < 8; b++) { const x0 = b * N / 8; c.fillStyle = r() < .5 ? `rgba(70,36,12,${.03 + r() * .13})` : `rgba(255,226,180,${.03 + r() * .12})`; c.fillRect(x0, 0, N / 8, N); c.fillStyle = 'rgba(58,32,14,.62)'; c.fillRect(x0, 0, 2.6, N); c.fillStyle = 'rgba(255,235,200,.16)'; c.fillRect(x0 + 2.6, 0, 1.4, N); } }
  if (kind === 'floor') { c.fillStyle = 'rgba(90,62,35,.32)'; for (let i = 0; i < 4; i++) c.fillRect(0, i * N / 4, N, 2); for (let i = 0; i < 4; i++) c.fillRect(((i * 0.37) % 1) * N, i * N / 4, 2, N / 4); }
  if (kind === 'plank') { c.fillStyle = 'rgba(60,36,16,.55)'; c.fillRect(0, 0, N, 4); c.fillStyle = `rgba(70,36,12,${.05 + r() * .1})`; c.fillRect(0, 0, N, N); }
  if (kind === 'membrane') speck(7000, 'rgba(20,18,16,.25)', 'rgba(255,255,255,.07)');
  if (kind === 'concrete' || kind === 'slab') speck(kind === 'slab' ? 5000 : 9000, 'rgba(90,85,78,.2)', 'rgba(255,255,255,.25)');
  if (kind === 'slab') { c.strokeStyle = 'rgba(90,85,78,.18)'; c.lineWidth = 1.5; c.strokeRect(0, 0, N, N); }
  if (kind === 'plaster') speck(2500, 'rgba(120,110,95,.08)', 'rgba(255,255,255,.2)');
  if (kind === 'film') { for (let i = 0; i < 40; i++) { c.strokeStyle = `rgba(150,150,150,${.05 + r() * .08})`; c.lineWidth = 1 + r() * 3; c.beginPath(); const y = r() * N; c.moveTo(0, y); c.bezierCurveTo(N * .3, y + (r() - .5) * 60, N * .6, y + (r() - .5) * 60, N, y + (r() - .5) * 30); c.stroke(); } }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  t.userData = { cm: { birch: 120, floor: 240, plank: 160, membrane: 200, concrete: 200, plaster: 200, film: 300, slab: 400, ply: 200 }[kind] ?? 200 };
  return FH.tex[kind] = t;
}
function texMat(kind, own) { const make = () => new THREE.MeshStandardMaterial({ color: '#ffffff', map: tex(kind), roughness: .92, metalness: 0, envMapIntensity: .3 }); if (own) return make(); return FH.tmats[kind] ??= make(); }
/** A box standing on y 0, centred on x and z, its texture (a kind, or a textured material) keeping its size in cm on every face. */
function texBox(w, h, d, kind, own) {
  const g = new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), mt = kind.isMaterial ? kind : texMat(kind, own), cm = mt.map?.userData?.cm ?? 200, uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) { const i = f * 4 + v; uv.setXY(i, uv.getX(i) * dims[f][0] / cm, uv.getY(i) * dims[f][1] / cm); }
  const m = new THREE.Mesh(g, mt); m.castShadow = m.receiveShadow = true; return m;
}
/** A plain box standing on y 0 in a material (made fresh: it is merged later). */
function pbox(w, h, d, mt) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), mt.isMaterial ? mt : mat(mt)); m.castShadow = m.receiveShadow = true; return m; }
/** An upholstered piece: a rounded slab standing on y 0. */
function soft(w, h, d, col, r) { return slab(w, h, d, col, { r: r ?? Math.min(w, d) * .12, b: Math.min(h, 8) * .5, bb: 1.5 }); }
function slash(x, y, z) { const s = 30; return [[x - s, y, z + s], [x + s, y, z - s]]; }
/** Solid lines (pairs of points) in screen pixels' width. */
function solidLines(pts, o) {
  const g = new LINES.LineSegmentsGeometry(); g.setPositions(pts.flat());
  const m = new LINES.LineMaterial({ color: o.col, linewidth: o.w, worldUnits: false, transparent: true, opacity: o.opacity ?? 1 }); m.userData.px = o.w;
  const l = new LINES.LineSegments2(g, m); l.userData.noInk = true; l.userData.noAO = true; l.castShadow = false; return l;
}
/** A polyline's points [[x, y, z]…] as segment pairs. */
function segs(pts) { const out = []; for (let i = 1; i < pts.length; i++) out.push(pts[i - 1], pts[i]); return out; }
/** A flat arrowhead lying on the paper at p, pointing along dir (x, z). */
function arrowHead(p, dir, col, s) {
  const d = new THREE.Vector3(dir[0], 0, dir[1]).normalize(), h = new THREE.Mesh(shared(`arrowhead${s ?? 1}`, () => new THREE.ConeGeometry(22 * (s ?? 1), 70 * (s ?? 1), 3)), mat(col ?? P.terra));
  h.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); h.position.set(p[0], p[1] ?? 5, p[2]); h.scale.z = .15; h.userData.noInk = true; h.castShadow = false; return h;
}

// ---- words printed on the sheet: a canvas facing the camera, as a drawing's lettering (never inked, never shadowed)
const FONT = '"Lesson Inter", Inter, -apple-system, "Helvetica Neue", Arial, sans-serif';
/**
 * Lines of lettering [{ text, px, weight, col, track, caps }…] as a sprite h cm tall per 100 canvas px; o.align left |
 * centre | right (where p is), o.base top | middle | bottom.
 */
function lettering(lines, o) {
  o = o || {}; const pad = 8, cv = document.createElement('canvas'), c = cv.getContext('2d'), S = 2;
  const font = (l) => `${l.weight ?? 400} ${l.px * S}px ${l.serif ? '"Lesson Serif", "Source Serif 4", Georgia, serif' : FONT}`;
  let W = 0, Hh = pad * 2 * S;
  for (const l of lines) { c.font = font(l); const t = l.caps ? l.text.toUpperCase() : l.text; l._w = c.measureText(t).width + (l.track ?? 0) * l.px * S * Math.max(0, t.length - 1); W = Math.max(W, l._w); Hh += l.px * S * (l.lh ?? 1.25); }
  cv.width = Math.ceil(W + pad * 2 * S); cv.height = Math.ceil(Hh);
  let y = pad * S;
  for (const l of lines) {
    c.font = font(l); c.fillStyle = l.col ?? P.ink; c.textBaseline = 'top';
    const t = l.caps ? l.text.toUpperCase() : l.text, x0 = o.align === 'center' ? (cv.width - l._w) / 2 : o.align === 'right' ? cv.width - pad * S - l._w : pad * S;
    if (l.track) { let x = x0; for (const ch of t) { c.fillText(ch, x, y); x += c.measureText(ch).width + l.track * l.px * S; } }
    else c.fillText(t, x0, y);
    y += l.px * S * (l.lh ?? 1.25);
  }
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthWrite: false, toneMapped: false, depthTest: o.depthTest ?? false }));
  const k = (o.scale ?? 1) / S; s.scale.set(cv.width * k, cv.height * k, 1);
  s.center.set(o.align === 'center' ? .5 : o.align === 'right' ? 1 : 0, o.base === 'bottom' ? 0 : o.base === 'middle' ? .5 : 1);
  if (o.turn) s.material.rotation = o.turn;
  s.userData.noInk = true; s.userData.noAO = true; s.userData.flat = true; s.renderOrder = o.order ?? 6; s.name = 'lettering';
  return s;
}

// ---- what is still is drawn as few meshes as can be: every mesh under root baked into one per material (and per
// whether it is inked, shadowed), in root's own space; what is marked keep (or moves) is left as it is
function mergeStatic(root) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), M = new THREE.Matrix4(), N3 = new THREE.Matrix3(), v = new THREE.Vector3();
  const bins = new Map(), drop = [];
  const take = (o, geo, Mw) => {
    const key = [o.material.uuid, o.userData.noInk ? 1 : 0, o.userData.noAO ? 1 : 0, o.castShadow ? 1 : 0, o.renderOrder].join('|');
    let b = bins.get(key); if (!b) bins.set(key, b = { m: o.material, o, pos: [], nor: [], uv: [] });
    const g = geo.index ? geo.toNonIndexed() : geo, P3 = g.attributes.position, NN = g.attributes.normal, UV = g.attributes.uv;
    M.multiplyMatrices(inv, Mw); N3.getNormalMatrix(M);
    for (let i = 0; i < P3.count; i++) {
      v.fromBufferAttribute(P3, i).applyMatrix4(M); b.pos.push(v.x, v.y, v.z);
      if (NN) { v.fromBufferAttribute(NN, i).applyMatrix3(N3).normalize(); b.nor.push(v.x, v.y, v.z); } else b.nor.push(0, 1, 0);
      if (UV) b.uv.push(UV.getX(i), UV.getY(i)); else b.uv.push(0, 0);
    }
  };
  root.traverse(o => {
    if (o === root || !o.isMesh || o.userData.keep || Array.isArray(o.material) || o.isSkinnedMesh) return;
    for (let p = o.parent; p && p !== root; p = p.parent) if (p.userData.keep) return;
    if (o.isInstancedMesh) { const I = new THREE.Matrix4(), W = new THREE.Matrix4(); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, I); take(o, o.geometry, W.multiplyMatrices(o.matrixWorld, I)); } }
    else take(o, o.geometry, o.matrixWorld);
    drop.push(o);
  });
  for (const o of drop) o.parent?.remove(o);
  for (const b of bins.values()) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, b.m); m.castShadow = b.o.castShadow; m.receiveShadow = b.o.receiveShadow; m.renderOrder = b.o.renderOrder; Object.assign(m.userData, { noInk: b.o.userData.noInk, noAO: b.o.userData.noAO, merged: true });
    root.add(m);
  }
  return root;
}

// ---- claddings: the four a client chooses from (the signature mix keeps each module's own)
const CLAD = { birch: P.birch, sage: '#82906e', charcoal: '#4a4845', concrete: P.concrete };
const CLADS = ['mix', 'birch', 'sage', 'charcoal'];
function cladMat(clad) {
  if (clad === 'birch') return FH.birchMat ??= texMat('birch', true);
  return FH['clad_' + clad] ??= mat(CLAD[clad] ?? P.birch, { own: true });
}

// a wall len long and h high along x, its outside facing +z: solid, glass (a glazed front with mullions), window (two
// windows), door (a glazed door and a window), bays (a sliding glazed door, a window and a second door between panels,
// the panels between them inset in the other material: charcoal in a timber wall, timber in a charcoal or sage one),
// frame (posts only: the room seen into), clad in its module's material;
// charcoal walls carry standing seams, sage walls board-and-batten; o.lit: the glass is a warm-lit pane (evening)
function wall(len, h, kind, clad, o) {
  o = o || {}; const g = new THREE.Group(), own = cladMat(clad);
  if (kind === 'frame') { const n = Math.max(1, Math.round(len / 270)); for (let i = 0; i <= n; i++) { const ps = pbox(7, h, 9, P.birchDeep); ps.position.set(-len / 2 + 3.5 + i * (len - 7) / n, 0, 0); g.add(ps); } const tb = pbox(len, 9, 9, P.birchDeep); tb.position.y = h - 9; g.add(tb); return g; }
  const inset = kind === 'bays' ? cladMat(clad === 'birch' ? 'charcoal' : 'birch') : null, insets = [];
  const open = kind === 'glass' ? [[-len / 2 + 30, len / 2 - 30, 20, h - 30]]
    : kind === 'bays' ? (len > 900 ? [[-len * .43, -len * .19, 0, h - 36], [-len * .07, len * .1, 72, h - 46], [len * .2, len * .42, 0, h - 36]] : [[-len * .3, len * .06, 0, h - 36]])
    : kind === 'door' ? [[-len * .3, len * .02, 0, h - 40], [len * .14, len * .36, 90, h - 50]]
    : kind === 'window' ? (len > 600 ? [[-len * .32, -len * .08, 80, h - 50], [len * .12, len * .36, 80, h - 50]] : [[-len * .22, len * .22, 90, h - 50]]) : [];
  let u = -len / 2;
  const piece = (u0, u1, y0, y1, mt = own) => {
    if (u1 - u0 < 1 || y1 - y0 < 1) return;
    const b = mt.map ? texBox(u1 - u0, y1 - y0, T, mt) : pbox(u1 - u0, y1 - y0, T, mt); b.position.set((u0 + u1) / 2, y0, 0); g.add(b);
    if (!o.bare) { const pl = texBox(u1 - u0, y1 - y0, 1, 'plaster'); pl.position.set((u0 + u1) / 2, y0, -T / 2 - .6); pl.castShadow = false; g.add(pl); }
  };
  for (const [i, [a, b, y0, y1]] of open.entries()) { const ins = inset && i > 0; if (ins) insets.push([u, a]); piece(u, a, 0, h, ins ? inset : own); piece(a, b, 0, y0); piece(a, b, y1, h); u = b; glazing(g, a, b, y0, y1, kind === 'glass' || (kind === 'bays' && y0 === 0), o); }
  piece(u, len / 2, 0, h);
  const rib = clad === 'charcoal' ? [16, 4, 3, '#3b3936'] : clad === 'sage' ? [30, 5, 2.5, '#768465'] : null;
  if (rib) {
    const [step, wv, dv, col] = rib, rm = FH['rib_' + col] ??= mat(col);
    for (let i = 0, n = Math.floor(len / step); i < n; i++) { const x = -len / 2 + step / 2 + i * step; if (open.some(([a, b]) => x > a - 6 && x < b + 6) || insets.some(([a, b]) => x > a && x < b)) continue; const r = pbox(wv, h, dv, rm); r.position.set(x, 0, T / 2 + dv / 2); g.add(r); }
  }
  return g;
}
// an opening: a charcoal frame set back in a reveal, a sill that sticks out, the glass (warm-lit for the evening when
// o.lit), mullions on a glazed wall
function glazing(g, a, b, y0, y1, mullions, o) {
  const pane = new THREE.Mesh(new THREE.BoxGeometry(b - a, y1 - y0, 1).translate(0, (y1 - y0) / 2, 0), o.lit ? (FH.litPane ??= glowMat('#f6c27a', .9)) : (FH.pane ??= mat('#eef2f1', { transparent: true, opacity: .1, depthWrite: false })));
  pane.position.set((a + b) / 2, y0, o.lit ? -6 : -2); pane.userData.noAO = true; pane.userData.noInk = true; pane.castShadow = false; if (!o.lit) pane.userData.pane = true; g.add(pane);
  const fm = FH.frameMat ??= mat(P.charcoal), fr = (x, y, w, h, d, z) => { const m = pbox(w, h, d ?? 5, fm); m.position.set(x, y, z ?? -2); g.add(m); };
  fr((a + b) / 2, y1 - 6, b - a, 6, 7); fr(a + 3, y0, 6, y1 - y0, 7); fr(b - 3, y0, 6, y1 - y0, 7);
  if (y0 > 5) { fr((a + b) / 2, y0, b - a, 3.5); fr((a + b) / 2, y0 - 2.5, b - a + 8, 2.5, T + 7, 3.5); }
  else fr((a + b) / 2, 0, b - a, 2.5, T + 2, 0);
  if (mullions) { const n = Math.max(b - a > 200 ? 2 : 1, Math.round((b - a) / 280)); for (let i = 1; i < n; i++) fr(a + (b - a) * i / n, y0, 3, y1 - y0); }
  if (!o.bare) for (const x of [a, b]) { const rv = texBox(1, y1 - y0, T, 'plaster'); rv.position.set(x, y0, 0); g.add(rv); }
}

/**
 * One module from the kit: its floor cassette, corner posts, four walls by kind, its roof (a flat cassette, a gable, or
 * none), the room inside (furnished when the kit's file lands). spec: { size [L, H, W], clad, front, back, left, right,
 * room, roof: 'flat' | 'gable' | 'none', skylight, terrace }; o.lit: lit windows; o.bare: no plaster or room (a far house).
 * The module's own pieces are merged; its roof and room stay apart (they move, and the room may be hidden far out).
 */
function moduleOf(spec, o) {
  o = o || {}; const g = new THREE.Group(), [L, H, W] = spec.size, clad = spec.clad ?? 'birch';
  g.name = spec.id ?? 'module'; g.userData.spec = spec;
  const body = new THREE.Group(); body.name = 'body';
  const fascia = FH.fasciaMat ??= mat('#4a4845');
  FH.floorEdge ??= mat(P.birchDeep);   // (the timber edge other pieces still use: beams, joists)
  const floor = pbox(L + 3, 24, W + 3, fascia); body.add(floor);
  if (!o.bare) { const top = texBox(L - 2 * T, 2, W - 2 * T, 'floor'); top.position.y = 24; body.add(top); }
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const post = pbox(T + 2, H - 24, T + 2, fascia); post.position.set(x * (L - T) / 2, 24, z * (W - T) / 2); body.add(post); }
  const sides = { front: [0, W / 2 - T / 2, 0, L], back: [0, -W / 2 + T / 2, Math.PI, L], left: [-L / 2 + T / 2, 0, -Math.PI / 2, W], right: [L / 2 - T / 2, 0, Math.PI / 2, W] };
  for (const [side, [x, z, ry, len]] of Object.entries(sides)) {
    const kind = spec[side]; if (!kind || kind === 'none' || kind === 'layers') continue;
    const w = wall(len - 2 * T, H - 24, kind, clad, o); w.position.set(x, 24, z); w.rotation.y = ry; body.add(w);
  }
  // a downpipe down the back corner
  const dp = pbox(8, H + 10, 8, FH.frameMat ??= mat(P.charcoal)); dp.position.set(L / 2 - 14, 0, -W / 2 - 6); body.add(dp);
  g.add(mergeStatic(body));
  // the roof: a flat cassette (a concrete-grey membrane inside a charcoal rim), or a gable over the module
  const roof = new THREE.Group(); roof.name = 'roof'; roof.position.y = H;
  if (spec.roof === 'gable') roof.add(gable(L, W, clad));
  else if (spec.roof !== 'none') {
    const rim = pbox(L + 8, 20, W + 8, FH.rimMat ??= mat(P.charcoal)); roof.add(rim);
    const deck = texBox(L - 22, 2, W - 22, 'membrane'); deck.position.y = 20; roof.add(deck);
    if (spec.skylight) { const sk = pbox(120, 14, 90, FH.rimMat); sk.position.set(-L * .2, 20, 0); roof.add(sk); const gl = pbox(104, 2, 74, FH.skyGlass ??= mat('#c9d4d4')); gl.position.set(-L * .2, 34, 0); roof.add(gl); }
    roof.add(Object.assign(rod([L * .3, 20, -W * .25], [L * .3, 50, -W * .25], 5, P.charcoal), {}));
    if (spec.terrace) {
      const tz = W / 2 - 100;
      for (let i = 0; i < 8; i++) { const b = texBox(L - 60, 4, 19, 'plank'); b.position.set(0, 22, tz - 76 + i * 21.5); roof.add(b); }
      const rail = new THREE.Mesh(new THREE.BoxGeometry(L - 50, 95, 1.5).translate(0, 47.5, 0), FH.pane ??= mat('#eef2f1', { transparent: true, opacity: .1, depthWrite: false })); rail.position.set(0, 26, W / 2 - 8); rail.userData.noAO = true; rail.userData.noInk = true; rail.castShadow = false; roof.add(rail);
      const cap = pbox(L - 50, 3, 4, FH.rimMat); cap.position.set(0, 121, W / 2 - 8); roof.add(cap); for (let i = 0; i <= 4; i++) { const ps = pbox(3, 95, 3, FH.rimMat); ps.position.set(-(L - 50) / 2 + i * (L - 50) / 4, 26, W / 2 - 8); roof.add(ps); }
      roof.userData.terrace = true;
    }
    mergeStatic(roof);
    if (spec.terrace && o.lived) withKit(() => { const tz = W / 2 - 100; for (const [name, x, z, turn, sc] of [['lounge', -L * .3, tz - 20, .5, .85], ['lounge', -L * .16, tz + 10, -.5, .85], ['side_table', -L * .23, tz + 40, 0, .7], ['plant_small', L * .4, tz, 0, .8]]) { const k = kitPiece(name, sc); if (!k) continue; k.position.set(x, 26, z); k.rotation.y = turn; roof.add(k); } });
  }
  g.add(roof); g.userData.roof = roof;
  // the room: what is built in here; the furniture placed when the kit's file lands (and shown only close up)
  if (spec.room && !o.bare) {
    const room = new THREE.Group(); room.name = 'room'; room.userData.room = spec.room; room.userData.L = L; room.userData.W = W;
    if (spec.room === 'bath') {
      // the wet-wall utility hub: a partition between the wet room and the plant, the heat-pump water heater, the 200 A
      // panel, the radiant floor's manifold with its loops' copper tails
      const px = L / 2 - 150, pw = texBox(4, 240, W - 40, 'plaster'); pw.position.set(px, 26, 0); room.add(pw);
      const tank = new THREE.Mesh(shared('wh-tank', () => new THREE.CylinderGeometry(30, 30, 175, 24).translate(0, 87.5, 0)), FH.whMat ??= mat('#f4f2ec')); tank.position.set(px + 70, 26, -W / 2 + 60); tank.castShadow = tank.receiveShadow = true; room.add(tank);
      const cap = new THREE.Mesh(shared('wh-cap', () => new THREE.CylinderGeometry(31, 31, 14, 24).translate(0, 7, 0)), FH.rimMat ??= mat(P.charcoal)); cap.position.set(px + 70, 201, -W / 2 + 60); room.add(cap);
      const panel = pbox(60, 90, 14, FH.panelMat ??= mat('#8f8b84')); panel.position.set(L / 2 - 30, 120, W / 2 - 110); panel.rotation.y = -Math.PI / 2; room.add(panel);
      const mani = pbox(70, 10, 10, FH.copper ??= mat('#b5734a')); mani.position.set(px + 60, 70, -W / 2 + 140); room.add(mani);
      for (let k = 0; k < 5; k++) { const tl = pbox(3, 44, 3, FH.copper); tl.position.set(px + 32 + k * 14, 26, -W / 2 + 140); room.add(tl); }
    }
    if (spec.room === 'kitchen' && L > 900) { const bx = L / 2 - 210; for (const [w, d, x, z] of [[4, W - 40, bx, 0], [100, 4, bx + 160, -30]]) { const pw = texBox(w, 240, d, 'plaster'); pw.position.set(x, 26, z); room.add(pw); } }
    g.add(room); g.userData.room = room;
    lod(room, o.near ?? 5200);
    room.userData.short = L < 900; room.userData.stair = !!spec.stair;
    withKit(() => furnish(room));
  }
  return g;
}
/** A gable roof over a module L by W: two sloped cassettes with their thickness (in the cladding's tone), charcoal fascia
 * boards along the eaves and a ridge cap, ply gable ends under the slopes, its ridge along x. */
function gable(L, W, clad) {
  const g = new THREE.Group(), rise = W * .42, eave = 22, th = 18, len = L + 2 * eave;
  // (a standing-seam roof: charcoal over timber and charcoal homes, sage green over sage ones)
  const mt = clad === 'sage' ? (FH.gableSage3 ??= mat('#8c957a')) : clad === 'concrete' ? (FH.gableCo ??= mat(P.concreteDeep)) : (FH.gableCh2 ??= mat('#4b4946')), seamM = clad === 'sage' ? (FH.seamSage2 ??= mat('#6f7a5e')) : clad === 'concrete' ? (FH.seamCo ??= mat('#a5a199')) : (FH.seamCh ??= mat('#3a3836'));
  const half = W / 2 + eave, slope = Math.hypot(half, rise), ang = Math.atan2(rise, half);
  for (const sz of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(len, th, slope), mt); p.castShadow = p.receiveShadow = true;
    p.rotation.x = sz * ang; p.position.set(0, rise / 2 + th / 2, sz * half / 2); g.add(p);
    // its seams, every 45 cm up the slope
    for (let x = -len / 2 + 22; x < len / 2 - 10; x += 45) { const sm = new THREE.Mesh(shared(`seam${Math.round(slope)}`, () => new THREE.BoxGeometry(6, 6, slope - 6)), seamM); sm.castShadow = false; sm.receiveShadow = true; sm.rotation.x = sz * ang; sm.position.set(x, rise / 2 + th / 2 + Math.cos(ang) * (th / 2 + 2), sz * half / 2 - sz * Math.sin(ang) * (th / 2 + 2)); g.add(sm); }
    const fascia = pbox(len + 4, 16, 5, FH.rimMat ??= mat(P.charcoal)); fascia.position.set(0, -4, sz * (half + 1)); g.add(fascia);
  }
  const ridge = pbox(len + 6, 12, 22, FH.rimMat); ridge.position.y = rise + th - 4; g.add(ridge);
  const endMat = FH.gableEnd ??= texMat('ply');
  for (const sx of [-1, 1]) { const tri = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-W / 2, 0), new THREE.Vector2(W / 2, 0), new THREE.Vector2(0, rise - 6)]), { depth: 4, bevelEnabled: false }), endMat); tri.rotation.y = Math.PI / 2; tri.position.set(sx * (L / 2 - 2) - 2, 0, 0); tri.castShadow = tri.receiveShadow = true; g.add(tri); }
  const rim = pbox(L + 8, 8, W + 8, FH.rimMat); rim.position.y = -8; g.add(rim);
  return mergeStatic(g);
}
// ---- the homes a client can choose: modules (where each stands, its walls, its room), a porch; cm, the home's front +z.
// Every home has its bath core (the wet-wall utility hub: the one point its water, power and waste connect at); the
// Cabin is two modules, the Standard three, the Family four (one up), the Compound five (two up, one cantilevered).
const PRESETS = {
  cabin: { label: 'Cabin', modules: [
    { id: 'a', at: [0, 0, 210], size: [1200, H0, 420], clad: 'birch', front: 'bays', back: 'window', left: 'door', right: 'window', room: 'living', skylight: true },
    { id: 'b', at: [-300, 0, -210], size: [600, H0, 420], clad: 'charcoal', front: 'none', back: 'window', left: 'window', right: 'solid', room: 'bath' }],
    porch: { at: [-230, 572], size: [720, 290] } },
  standard: { label: 'Standard', modules: [
    { id: 'a', at: [0, 0, 210], size: [1200, H0, 420], clad: 'birch', front: 'bays', back: 'none', left: 'door', right: 'window', room: 'living', skylight: true },
    { id: 'b', at: [-300, 0, -210], size: [600, H0, 420], clad: 'charcoal', front: 'none', back: 'window', left: 'window', right: 'solid', room: 'bath' },
    { id: 'c', at: [300, 0, -210], size: [600, H0, 420], clad: 'sage', front: 'none', back: 'window', left: 'none', right: 'window', room: 'bedroom' }],
    porch: { at: [-230, 572], size: [720, 290] } },
  family: { label: 'Family', modules: [
    { id: 'a', at: [0, 0, 210], size: [1200, H0, 420], clad: 'birch', front: 'bays', back: 'none', left: 'door', right: 'window', room: 'living', terrace: true },
    { id: 'b', at: [-300, 0, -210], size: [600, H0, 420], clad: 'charcoal', front: 'none', back: 'window', left: 'window', right: 'solid', room: 'bath' },
    { id: 'c', at: [300, 0, -210], size: [600, H0, 420], clad: 'birch', front: 'none', back: 'window', left: 'none', right: 'window', room: 'kitchen', stair: true },
    { id: 'd', at: [170, H0 + B, 0], size: [1080, H0, 420], clad: 'charcoal', front: 'bays', back: 'window', left: 'solid', right: 'window', room: 'bedroom', skylight: true }],
    porch: { at: [-230, 572], size: [720, 290] } },
  compound: { label: 'Compound', modules: [
    { id: 'a', at: [0, 0, 210], size: [1200, H0, 420], clad: 'birch', front: 'bays', back: 'none', left: 'door', right: 'window', room: 'living' },
    { id: 'b', at: [-300, 0, -210], size: [600, H0, 420], clad: 'charcoal', front: 'none', back: 'window', left: 'window', right: 'solid', room: 'bath' },
    { id: 'c', at: [300, 0, -210], size: [600, H0, 420], clad: 'birch', front: 'none', back: 'window', left: 'none', right: 'window', room: 'kitchen', stair: true },
    { id: 'd', at: [360, H0 + B, 210], size: [1200, H0, 420], clad: 'charcoal', front: 'bays', back: 'window', left: 'solid', right: 'window', room: 'bedroom', skylight: true },
    { id: 'e', at: [-300, H0 + B, -210], size: [600, H0, 420], clad: 'sage', front: 'window', back: 'window', left: 'window', right: 'solid', room: 'bedroom' }],
    porch: { at: [-230, 572], size: [720, 290] } },
};
// a module's room by name, as the drawings letter it; a module's size in feet and inches
const ROOM_NAMES = { living: 'Living', kitchen: 'Kitchen', bath: 'Bath core', bedroom: 'Bedroom', study: 'Study', porch: 'Porch' };
function feet(cm) { const inch = Math.round(cm / 2.54), f = Math.floor(inch / 12), i = inch - f * 12; return `${f}′-${i}″`; }
/** The same in the sheet's units (the title block's switch): metric, in metres to the centimetre. */
function lengthOf(cm, metric) { return metric ? `${(cm / 100).toFixed(2)} m` : feet(cm); }
/** A floor's area in the sheet's units, from its sides in cm. */
function areaOf(a, b, metric) { return metric ? `${Math.round(a * b / 1e4)} m²` : `${Math.floor(a * b / 929.03)} sq ft`; }
const PRESET_IDS = ['cabin', 'standard', 'family', 'compound'];
/** What a choice of knobs builds: the preset's modules in the chosen cladding (mix: each its own) and roof (gable on the top modules). */
function homeSpec(pi, ci, ri) {
  const pr = PRESETS[PRESET_IDS[Math.max(0, Math.min(3, pi))]], clad = CLADS[Math.max(0, Math.min(3, ci))], gableOn = ri > 0;
  const top = Math.max(...pr.modules.map(m => m.at[1]));
  return { ...pr, key: `${pi}|${ci}|${ri}`, modules: pr.modules.map(m => ({ ...m, clad: clad === 'mix' ? m.clad : clad, roof: gableOn && m.at[1] === top ? 'gable' : 'flat', terrace: gableOn ? false : m.terrace })) };
}
/**
 * A home: its modules (each a group in the home, its rest place in userData.rest), the plinths under its ground modules,
 * its porch. o as moduleOf's. Returns { root, mods: [group…], plinths, porch }.
 */
function homeOf(spec, o) {
  o = o || {}; const root = new THREE.Group(), mods = [], plinths = [];
  root.name = 'home';
  for (const m of spec.modules) {
    const g = moduleOf(m, o); const rest = [m.at[0], m.at[1] + B, m.at[2]]; g.position.set(...rest); g.userData.rest = rest; root.add(g); mods.push(g);
    if (m.at[1] === 0) { const [L, , W] = m.size, pl = texBox(L - 40, B, W - 40, 'concrete'); pl.position.set(m.at[0], 0, m.at[2]); root.add(pl); plinths.push(pl); g.userData.plinth = pl; }
  }
  let porch = null;
  if (spec.porch && !o.noPorch) {
    porch = new THREE.Group(); const [px, pz] = spec.porch.at, [plw, pld] = spec.porch.size;
    for (let i = 0; i < 9; i++) { const b = texBox(plw, 6, pld / 9 - 2, 'plank'); b.position.set(0, 48, -pld / 2 + (i + .5) * pld / 9); porch.add(b); }
    porch.add(pbox(plw - 30, 48, pld - 30, P.charcoalDeep));
    for (let s = 0; s < 3; s++) { const st = texBox(170, 6, 32, 'plank'); st.position.set(-plw / 2 + 120, 12 + s * 15, pld / 2 + 70 - s * 30); porch.add(st); const rs = pbox(170, 12 + s * 15, 4, P.charcoalDeep); rs.position.set(-plw / 2 + 120, 0, pld / 2 + 56 - s * 30); porch.add(rs); }
    const bench = texBox(150, 5, 40, 'plank'); bench.position.set(plw / 2 - 110, 92, -pld / 2 + 40); porch.add(bench); for (const dx of [-60, 60]) { const lg = pbox(5, 40, 34, P.charcoal); lg.position.set(plw / 2 - 110 + dx, 54, -pld / 2 + 40); porch.add(lg); }
    mergeStatic(porch); porch.position.set(px, 0, pz); root.add(porch);
    if (o.lived) withKit(() => { for (const [name, x, z, turn, sc] of [['lounge', -plw * .1, 20, 2.7, .9], ['lounge', plw * .12, 40, -2.5, .9], ['side_table', plw * .01, 70, 0, .75], ['planter', plw * .4, pld * .3, 0, .8], ['plant_tall', -plw * .42, -pld * .28, 0, .7]]) { const k = kitPiece(name, sc); if (!k) continue; k.position.set(x, 54, z); k.rotation.y = turn; porch.add(k); } });
  }
  return { root, mods, plinths, porch };
}

// ---- the furniture: each room's pieces [piece, x, z, turn (rad), y above the floor, scale]; cm in the module's frame
const FURNISH = {
  living: [['rug_living', -250, 30], ['sofa', -250, -118], ['coffee_table', -250, 30, Math.PI / 2], ['lounge', -60, 70, -2.3], ['ottoman', -450, 60, .3], ['side_table', -420, -130], ['vase', -420, -130, 0, 55],
    ['plant_tall', -545, -140], ['pillows', -250, -110, 0, 44, .8], ['dining_table', 300, -10], ['dining_chair', 240, -85], ['dining_chair', 300, -85], ['dining_chair', 360, -85],
    ['dining_chair', 240, 65, Math.PI], ['dining_chair', 300, 65, Math.PI], ['dining_chair', 360, 65, Math.PI], ['pendant', 300, -10, 0, 150], ['vase', 300, -10, 0, 75, .7], ['plant_small', 535, 150]],
  kitchen: [['kitchen', 130, -160], ['fridge', 330, -158], ['island', 110, 20], ['bar_stool', 50, 95], ['bar_stool', 110, 95], ['bar_stool', 170, 95], ['bath', 560, -140, -Math.PI / 2], ['plant_small', -20, -165, 0, 90, .6]],
  bedroom: [['rug_bed', -210, 10], ['bed', -210, -85], ['side_table', -340, -160, 0, 0, .8], ['side_table', -80, -160, 0, 0, .8], ['vase', -340, -160, 0, 44, .6], ['wardrobe', 340, -160], ['desk', 80, 150, Math.PI], ['dining_chair', 80, 95],
    ['lounge', -440, 90, 2.2], ['plant_tall', 480, 120, 0, 0, .9], ['shelves', -500, -100], ['books', -500, -100, 0, 100, .6]],
  study: [['rug_bed', -150, 0], ['desk', -250, -150], ['dining_chair', -250, -100, Math.PI], ['shelves', -540, 0, Math.PI / 2], ['books', -540, 0, Math.PI / 2, 100, .6], ['lounge', 200, 60, -2.4], ['ottoman', 300, -40], ['plant_tall', 520, -150], ['bed', 330, -80, 0, 0, .9]],
  bath: [['bath', 0, -60], ['plant_small', 220, 120]],
  bath_s: [['bath', -230, -150], ['plant_small', -260, 120, 0, 0, .8]],
  kitchen_s: [['kitchen', -100, -160], ['fridge', 130, -158], ['island', -190, 10, 0, 0, .8], ['bar_stool', -245, 85], ['bar_stool', -175, 85], ['plant_small', 240, -150, 0, 90, .6]],
  bedroom_s: [['rug_bed', -60, 10], ['bed', -60, -85], ['side_table', -190, -160, 0, 0, .8], ['side_table', 70, -160, 0, 0, .8], ['vase', -190, -160, 0, 44, .6], ['wardrobe', 200, -160], ['plant_tall', 230, 120, 0, 0, .9]],
  porch: [['lounge', -120, 0, 2.6], ['side_table', 0, 30, 0, 0, .8], ['planter', 160, -100], ['plant_tall', -230, -110, 0, 0, .8]],
};
const KIT_COL = { skin_a: '#e0b899', skin_b: '#96694d', skin_c: '#c7946f', hair_a: '#564438', hair_b: '#96683f', hair_c: '#3a332e', vest: '#d99553', band: '#f6efdf', helmet: '#f9f5ea', shirt_a: '#98a0a5', shirt_b: '#c4bdad', work: '#666b72', denim: '#6d7d92', chino: '#c4b294', top_cream: '#efe6d4', top_rust: '#b97250', top_sage: '#9aa68c', foliage_l: '#84975c', foliage_m: '#687d47', foliage_d: '#4b6238', conifer: '#5d7550', conifer_d: '#465d3d', trunk: '#75604a', carpaint: '#bdbbb5', carpaint2: '#8f9499', grass: '#a6a86c', blade: '#7c8e6e', stone: '#d2ccbf', cab: '#f7f5f0', chassis: '#8f8b84', tank: '#dedbd4', tyre: '#6b6761', rim: '#e9e6df', trailer: '#b9b5ad', deck: '#e0ceaf', tint: '#a9b4b5', board: '#f1ece1', beacon: '#d9a658', linen: '#e6dfd2', sand: P.sand, white: P.white, birch: P.birch, oak: '#b99670', walnut: '#8a6a4c', charcoal: P.charcoal, steel: '#a3a29d', concrete: P.concrete, sage: P.sage, foliage: P.foliageDeep, terra: P.terra, rubber: '#33312f', black: '#2f2e2c', cream: '#ebe5d8', mast: '#efece6', jib: '#efece6', cable: '#5d5a56' };
function kitMat(name) {
  const n = String(name || '').replace(/\.\d+$/, '');
  if (n === 'glass') return FH.kitGlass ??= mat('#d4dcdc', { transparent: true, opacity: .3, depthWrite: false });
  if (n === 'lamp') return FH.kitLamp ??= glowMat('#fff0d2', .55);
  return mat(KIT_COL[n] ?? P.clay, { rough: .95 });
}
/** The kit's pieces by name, once its file has landed (cb at once when it has). */
function withKit(cb) {
  if (FH.kit) { cb(FH.kit); return; }
  FH.waiters.push(cb);
  if (FH.asked) return;
  FH.asked = true;
  MODELS.track(new Promise(done => {
    MODELS.load(ASSETS + 'models/kit.glb', m => {
      m.traverse(o => { if (o.isMesh) { o.userData.kitName = String(o.material?.name || '').replace(/\.\d+$/, ''); o.material = kitMat(o.userData.kitName); o.castShadow = true; o.receiveShadow = true; if (o.material.transparent) { o.castShadow = false; o.userData.noAO = true; } } });
      FH.kit = {}; for (const c of [...m.children]) { FH.kit[c.name] = c; c.visible = false; }
      const w = FH.waiters.splice(0); for (const f of w) { try { f(FH.kit); } catch (e) { console.warn('Fieldhouse kit:', e); } }
      done();
    });
  }));
}
/** A piece of the kit as a fresh copy (its meshes shared), in cm. */
function kitPiece(name, scale) {
  const src = FH.kit?.[name]; if (!src) return null;
  const o = src.clone(true); o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(100 * (scale ?? 1)); o.visible = true; return o;
}
function furnish(room) {
  const r = room.userData.room, list = (room.userData.short && FURNISH[r + '_s']) || FURNISH[r] || [];
  for (const [name, x, z, turn, yy, sc] of [...list, ...(room.userData.stair && room.userData.short ? [['stair', 104, 152]] : [])]) { const o = kitPiece(name, sc); if (!o) continue; o.position.set(x, 26 + (yy ?? 0), z); o.rotation.y = turn ?? 0; room.add(o); }
}
/**
 * Planted things from the kit, placed when its file lands: list of [piece, x, z, scale, turn, y]. Each is kept in
 * S.plants (with a phase) so a part may sway them a little on its clock; o.sway false leaves a kind still (shrubs, cars).
 */
function plantAt(g, list, S) {
  withKit(() => { for (const [name, x, z, sc, turn, y] of list) { const o = kitPiece(name, sc ?? 1); if (!o) continue; o.position.set(x, y ?? 0, z); o.rotation.y = turn ?? 0; if (/^(tree|conifer)/.test(name)) { const hold = lod(new THREE.Group(), 1e9, 1300); hold.add(o); g.add(hold); if (S) (S.plants ??= []).push({ o, ph: x * .013 + z * .007 }); } else g.add(o); } });   // (trees stay out of the close-ups: a crown would fill a detail's frame)
}
/** The plants' sway at time t (s): a slow lean of a degree, each at its own phase. */
function sway(S, t) { for (const pl of S.plants ?? []) { pl.o.rotation.z = .011 * Math.sin(t * .9 + pl.ph); pl.o.rotation.x = .008 * Math.sin(t * .7 + pl.ph * 1.7); } }
/** A piece drawn pale (a crane, a machine beside the house): its own tones lifted toward the paper. */
const GHOST = { glass: '#e3e8e7', rubber: '#8d8982', charcoal: '#bdb8ae', steel: '#f1eee7', concrete: '#e9e5dc', terra: P.terra, oak: '#e6d9c2', lamp: '#f6f1e6', white: '#f8f6f1', mast: '#ddd8cd', jib: '#ddd8cd', cable: '#8d8982' };
function ghost(o, cast) { o.traverse(m => { if (m.isMesh) { m.material = mat(GHOST[m.userData.kitName] ?? '#f4f1ea', { rough: 1 }); m.castShadow = !!cast; } }); return o; }

// ---- the ground of a drawing: contour lines over its panel of the sheet (turned 45° so its edges run with the
// sheet's, fading out toward them), pads cut out of them (world-square rectangles [x, z, w, d] in the drawing's own
// cm), gravel on each pad
function groundOf(o) {
  o = o || {}; const g = new THREE.Group(), [W, Hs] = LAYOUT.panel, w = W, d = Hs * 2, c = Math.SQRT1_2;
  // a point of the drawing (x, z) in the turned decal's own (u along the sheet's right, v along its down)
  const uv = (x, z) => [(x - z) * c, (x + z) * c];
  const polys = (o.pads ?? []).map(([x, z, pw, pd]) => { const a = pw / 2 + 20, b = pd / 2 + 20; return [[x - a, z - b], [x + a, z - b], [x + a, z + b], [x - a, z + b]].map(([X, Z]) => uv(X, Z)); });
  const ct = contours(w, d, { hills: o.hills, step: o.step ?? .22, polys, tilt: o.tilt ?? 1.1, ppu: o.ppu });
  ct.rotation.y = Math.PI / 4; g.add(lod(ct, 1e9, 1500));
  for (const [x, z, pw, pd, seed] of o.pads ?? []) { const s = o.lawn ? lawn(pw, pd, seed ?? 5) : stipple(pw, pd, { y: .4, dots: 520, seed: seed ?? 5 }); s.position.x += x; s.position.z += z; g.add(s); }
  return g;
}
/** A lawn: a soft rounded patch of pale green, flecked, lying on the paper (refs/1-neighbourhood, sheet-a's Live). */
function lawn(w, d, seed) {
  const r = rng(seed * 13 + 1);
  // (no slope offset on the print: seen at 30° it would draw the lawn over anything under ~11 cm on it, a bed, a stone)
  const lw = decal(w + 260, d + 260, (c, W, D) => {
    const cx = W / 2, cy = D / 2, n = 28, pts = [];
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, k = .86 + r() * .14; pts.push([cx + Math.cos(a) * W / 2 * k, cy + Math.sin(a) * D / 2 * k]); }
    c.beginPath(); pts.forEach(([x, y], i) => { const [px, py] = pts[(i + n - 1) % n]; i ? c.quadraticCurveTo(px, py, (x + px) / 2, (y + py) / 2) : c.moveTo(x, y); }); c.closePath();
    c.fillStyle = 'rgba(170, 182, 132, .86)'; c.fill(); c.lineWidth = 2.2; c.strokeStyle = 'rgba(104, 122, 78, .5)'; c.stroke();
    c.fillStyle = 'rgba(96, 120, 70, .26)'; for (let i = 0; i < W * D / 900; i++) { const x = r() * W, y = r() * D; c.fillRect(x, y, 2, 2); }
  }, { ppu: .9, y: .3, order: 1, lit: false });
  lw.material.polygonOffset = false; return lw;
}
/** Paper-white ink trees and white figures at [x, z, h, kind, seed] / [x, z, turn, pose]. */
// (modelled trees from the Blender kit since the opening's reference: round and bare kinds a broadleaf, pines a conifer,
// each by its seed; hAt: the ground's height under one, on a slope)
function treesAt(g, list, S, hAt) { plantAt(g, list.map(([x, z, h, kind, seed]) => { const sd = Math.abs(Math.round(seed ?? x + z)), pine = kind === 'pine'; return [pine ? ['conifer_a', 'conifer_b'][sd % 2] : ['tree_a', 'tree_b', 'tree_c'][sd % 3], x, z, h / (pine ? 760 : 700) * (kind === 'bare' ? .85 : 1), sd * 1.7, hAt ? hAt(x, z) : 0]; }), S ?? (g.userData.plantS ??= {})); }
/** People from the Blender kit (2026-12-01, in place of the look's white pins), standing where they are put: a list of
 * [piece, x, z, turn (0 looks along +x), y]; kept out of the close-ups. Returns their holders, in order. */
function peopleAt(g, list, o) {
  return list.map(([name, x, z, turn, y]) => { const h = new THREE.Group(); h.name = 'person'; h.position.set(x, y ?? 0, z); h.rotation.y = turn ?? 0; g.add(o?.near ? h : lod(h, 1e9, o?.min ?? 1400)); withKit(() => { const q = kitPiece(name, 1); if (q) h.add(q); }); return h; });
}
/** An underdamped spring's answer to a step, 0 → 1 with its overshoot (z damping, w rad/s). */
const stepR = (t, z, w) => t <= 0 ? 0 : 1 - Math.exp(-z * t) * (Math.cos(w * t) + z / w * Math.sin(w * t));
/** The angle on the sheet of a way along the ground (dx, dz), turned so words along it read left to right. */
function wayAngle(dx, dz) { const sx = (dx - dz) / SQ2, sy = (dx + dz) / (2 * SQ2); return sx >= 0 ? Math.atan2(-sy, sx) : Math.atan2(sy, -sx); }
/** The angle on the sheet of the drawing's -z (a row of modules, a line of stations): lettering turned to run along it. */
const ALONG_Z = Math.atan2(.35355, .70711);
/** The player eases a move between its keys by a smoothstep: its inverse, so a loop's value runs in true time. */
const unsmooth = (u) => .5 - Math.sin(Math.asin(1 - 2 * Math.max(0, Math.min(1, u))) / 3);
/** A channel's stop index from a knob's value (0 → 1 over n stops), and how far it is between two. */
const stopOf = (v, n) => Math.max(0, Math.min(n - 1, (v ?? 0) * (n - 1)));
// ==== the part's own code follows
