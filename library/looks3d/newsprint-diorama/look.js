/* RECIPE — Newsprint Diorama (3D)
   The Newsprint Collage made solid: the off-white paper board is a real tabletop (it is drawn by setup: never build a
   ground of your own), and every piece on it is a physical paper model with thickness, as if cut with a blade and stood
   on the board by hand. Scale: 1 unit = 1 cm of the model. A tag is about 14 × 8, a card 40 × 30, a server rack 60 wide
   and 190 tall, a building 40–160 tall, a country cut from paper a few hundred across; a scene spreads within about
   ±700 of the origin. y is up and things stand on y = 0.
   - Paper (card, cardFlat, slab): white card #FCFBF7 or warm-grey land #D8D2C4, 0.4–1.5 thick, fibre grain, edges a
     shade darker. Printed faces (printed, glyphTile) carry type, numbers, charts and halftone, drawn on a canvas.
   - Cardboard (kraft, kraftTower): kraft faces #C9A77A with corrugated tan edges #B08A5C, for machines, buildings,
     columns and boxes; a part that opens slides out along one axis (lift, slide) and settles back.
   - Words and numbers in the world are cut-out letter tiles (glyphTile, word): one tile per character, slightly
     uneven in size and tilt, charcoal on paper, paper on crimson for the falling number. Labels over the picture
     (the kit's text and tags) are drawn flat by the engine.
   - Routes are yarn (yarn) between map pins (pin), sagging a little; flows of money are paper slips (slips) travelling.
   - Colour: crimson P.fail only for the one thing falling, failing or dangerous; steel blue P.calm only for the calm
     comparison (the US, the Nasdaq 100, capital); yellow P.mark only for the one key discovery; everything else is
     paper, kraft, charcoal and warm grey.
   - Motion: pieces drop onto the board (settle), stand up out of it (rise), slide apart (lift, slide) and pop with a
     short overshoot (pop). Nothing glows, spins fast or bounces more than once. */
const P = {
  bg: '#F4F1EA', card: '#FCFBF7', ink: '#18181B', muted: '#5C5C61', dim: '#D8D2C4', pencil: '#77777C',
  fail: '#E62E2D', failDeep: '#B81F1F', mark: '#FFE600', kraft: '#C9A77A', flute: '#B08A5C', kraftDeep: '#8F6C44',
  calm: '#2E5A8E', calmDeep: '#1F3F66', water: '#A7BAD0', land: '#D8D2C4', landEdge: '#BDB5A4', charcoal: '#18181B',
  blueprint: '#0D1520', bpLine: '#A7BAD0', grey: '#9A968D', steel: '#B9BDC2', lamp: '#FFE600',
};

/** Seeded noise: the same seed, the same numbers (no Math.random anywhere in the look). */
function rng(seed) {
  let a = (seed | 0) + 0x9e3779b9;
  return () => { a |= 0; a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const __tex = {};
/** A canvas texture drawn once and shared, by key: draw(c, w, h) in canvas px. */
function canvasTex(key, w, h, draw) {
  let t = __tex[key];
  if (!t) {
    const cv = document.createElement('canvas'); cv.width = Math.max(2, Math.round(w)); cv.height = Math.max(2, Math.round(h));
    draw(cv.getContext('2d'), cv.width, cv.height);
    t = __tex[key] = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData.shared = true;
  }
  return t;
}
// grain(colour): paper fibre over a flat colour, a small tile that repeats
function grain(col) {
  return canvasTex(`grain${col}`, 256, 256, (c, w, h) => {
    c.fillStyle = col; c.fillRect(0, 0, w, h);
    const r = rng(7);
    for (let i = 0; i < 1400; i++) { c.fillStyle = r() < .5 ? 'rgba(0,0,0,.035)' : 'rgba(255,255,255,.05)'; c.fillRect(r() * w, r() * h, 1 + r() * 2, 1); }
    c.strokeStyle = 'rgba(0,0,0,.03)'; c.lineWidth = 1;
    for (let i = 0; i < 60; i++) { const x = r() * w, y = r() * h; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - .5) * 30, y + (r() - .5) * 6); c.stroke(); }
  });
}
const __mats = {};
// mat(colour): a matte paper material of the palette with its fibre grain, made once per colour
function mat(col) {
  if (!__mats[col]) { const t = grain(col).clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 1); t.needsUpdate = true; t.userData.shared = true; __mats[col] = new THREE.MeshLambertMaterial({ color: '#ffffff', map: t }); }
  return __mats[col];
}
// flat(colour): a plain matte material with no grain (small parts, pins, yarn)
function flat(col) { const k = `flat${col}`; return __mats[k] || (__mats[k] = new THREE.MeshLambertMaterial({ color: new THREE.Color(col) })); }
// corrugated(): the cut edge of cardboard: tan with its fluting as fine vertical waves
function corrugated() {
  const k = 'corrugated';
  if (!__mats[k]) {
    const t = canvasTex('flutes', 128, 32, (c, w, h) => {
      c.fillStyle = P.flute; c.fillRect(0, 0, w, h);
      c.strokeStyle = P.kraftDeep; c.lineWidth = 2;
      c.beginPath(); for (let x = 0; x <= w; x += 2) c.lineTo(x, h / 2 + Math.sin(x / 8 * Math.PI) * h * .3); c.stroke();
      c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(0, 0, w, 3); c.fillRect(0, h - 3, w, 3);
    }).clone();
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 6); t.needsUpdate = true; t.userData.shared = true;
    __mats[k] = new THREE.MeshLambertMaterial({ color: '#ffffff', map: t });
  }
  return __mats[k];
}

/** The 0.5–1 % unevenness of a hand-cut piece: a small tilt and offset from a seed. */
function hand(o, seed, amount) { const r = rng(seed || 1), a = amount ?? 1; o.rotation.y += (r() - .5) * .06 * a; o.rotation.z += (r() - .5) * .02 * a; return o; }
// at(object, x, y, z, turn): placed and turned about y
function at(o, x, y, z, turn) { o.position.set(x, y || 0, z || 0); if (turn) o.rotation.y = turn; return o; }

// box(w, h, d, colour): a paper-covered block standing on y = 0, centred on x and z, its edges a shade darker
function box(w, h, d, col, edge) {
  const g = new THREE.BoxGeometry(w, h, d); g.translate(0, h / 2, 0);
  const side = mat(edge || col), top = mat(col);
  return new THREE.Mesh(g, [side, side, top, top, top, top]);
}
// kraft(w, h, d): a cardboard block: kraft faces, corrugated edges on its sides, standing on y = 0
function kraft(w, h, d, face) {
  const g = new THREE.BoxGeometry(w, h, d); g.translate(0, h / 2, 0);
  const f = mat(face || P.kraft), e = corrugated();
  return new THREE.Mesh(g, [e, e, f, f, f, f]);
}
// cyl(r, h, colour, segments): an upright paper cylinder standing on y = 0
function cyl(r, h, col, seg) {
  const g = new THREE.CylinderGeometry(r, r, h, seg || 28); g.translate(0, h / 2, 0);
  return new THREE.Mesh(g, mat(col));
}

// torn(w, h, seed, amt): a w × h outline round its centre, its edges torn inward by up to amt (a cut or torn piece)
function torn(w, h, seed, amt) {
  const r = rng(seed || 3), a = amt ?? Math.min(w, h) * .03, pts = [], step = Math.max(2, Math.min(w, h) / 10);
  const edge = (x0, y0, x1, y1) => { const L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(2, Math.round(L / step)); for (let i = 0; i < n; i++) { const t = i / n, j = (r() - .2) * a; const nx = -(y1 - y0) / L, ny = (x1 - x0) / L; pts.push([x0 + (x1 - x0) * t - nx * j, y0 + (y1 - y0) * t - ny * j]); } };
  edge(-w / 2, -h / 2, w / 2, -h / 2); edge(w / 2, -h / 2, w / 2, h / 2); edge(w / 2, h / 2, -w / 2, h / 2); edge(-w / 2, h / 2, -w / 2, -h / 2);
  return pts;
}
// card(w, h, t, colour, o): a card of paper standing upright on y = 0, facing +z, t thick; o.torn tears its outline (seed o.seed);
// o.face is a texture printed on its front (printed()); returns the mesh
function card(w, h, t, col, o) {
  const opt = o || {}, outline = opt.torn ? torn(w, h, opt.seed, opt.torn === true ? undefined : opt.torn) : [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
  const shape = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: t || .6, bevelEnabled: false });
  g.translate(0, h / 2, -(t || .6) / 2);
  // the front's texture coordinates: the card's face from its bottom left
  const pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + w / 2) / w, pos.getY(i) / h);
  const edge = mat(opt.edge || (col === P.card ? P.dim : col));
  let front = mat(col);
  if (opt.face) { front = new THREE.MeshLambertMaterial({ map: opt.face }); }
  const m = new THREE.Mesh(g, [front, edge]);
  return m;
}
// cardFlat(w, d, t, colour, o): the same card lying flat on the board (its face up), for a map piece, a sheet, a strip
function cardFlat(w, d, t, col, o) {
  const m = card(w, d, t, col, o), g = new THREE.Group();
  m.rotation.x = -Math.PI / 2; m.position.set(0, (t || .6) / 2, d / 2);
  g.add(m); g.userData.card = m;
  return g;
}
// slab(outline [[x, z], …], t, colour, edge): a flat piece of paper cut to an outline (a country, a block), lying on y = 0, t thick
function slab(outline, t, col, edge) {
  const shape = new THREE.Shape(outline.map(([x, z]) => new THREE.Vector2(x, -z)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: t || 1, bevelEnabled: false });
  // texture coordinates over its bounds, so the grain is the same size on any piece
  g.computeBoundingBox(); const bb = g.boundingBox, uv = g.attributes.uv, pos = g.attributes.position, sx = Math.max(1, bb.max.x - bb.min.x), sy = Math.max(1, bb.max.y - bb.min.y);
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) - bb.min.x) / sx * sx / 200, (pos.getY(i) - bb.min.y) / sy * sy / 200);
  g.rotateX(-Math.PI / 2);
  return new THREE.Mesh(g, [mat(col), mat(edge || P.landEdge)]);
}

// printed(key, w, h, draw, ppu): a face printed once on paper: draw(c, w, h) in units (canvas scaled), for a card's o.face
// or a printed plane; the paper colour is drawn first (P.card unless draw fills its own)
function printed(key, w, h, draw, ppu) {
  const k = Math.min(ppu || 12, 2048 / Math.max(w, h));
  return canvasTex(`printed:${key}`, w * k, h * k, (c, cw, ch) => { c.scale(k, k); c.fillStyle = P.card; c.fillRect(0, 0, w, h); draw(c, w, h); });
}
// sheet(w, h, key, draw): a printed plane standing upright (facing +z) on y = 0, no thickness (a poster on a card, a screen)
function sheet(w, h, key, draw) {
  const g = new THREE.PlaneGeometry(w, h); g.translate(0, h / 2, 0);
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: printed(key, w, h, draw), transparent: true }));
  return m;
}
// type(c, text, x, y, size, colour, o): condensed newsprint type on a printed face ({align, weight, mono})
function type(c, text, x, y, size, col, o) {
  const opt = o || {};
  c.save(); c.fillStyle = col || P.ink; c.textAlign = opt.align || 'center'; c.textBaseline = 'middle';
  c.font = `${opt.weight || 700} ${size}px ${opt.mono ? '"DM Mono", monospace' : '"Roboto Condensed", "Archivo Variable", sans-serif'}`;
  c.fillText(String(text), x, y); c.restore();
}
// halftone(c, x, y, w, h, shade(u, v) 0..1, cell): a charcoal dot screen over a printed face (shade 1: full dots)
function halftone(c, x, y, w, h, shade, cell) {
  const s = cell || Math.max(w, h) / 40;
  c.save(); c.fillStyle = P.charcoal;
  for (let j = 0; j < h / s; j++) for (let i = 0; i < w / s; i++) {
    const v = Math.max(0, Math.min(1, shade(i * s / w, j * s / h))); if (v < .04) continue;
    c.beginPath(); c.arc(x + (i + .5) * s, y + (j + .5) * s, s * .5 * Math.sqrt(v), 0, Math.PI * 2); c.fill();
  }
  c.restore();
}

// glyphTile(ch, size, o): one character cut out as a paper tile standing on y = 0 ({ink, paper, seed, t}): a cut-out letter
function glyphTile(ch, size, o) {
  const opt = o || {}, r = rng(opt.seed || ch.charCodeAt(0)), w = size * (/[0-9$€¥%,.]/.test(ch) ? (ch === ',' || ch === '.' ? .32 : .62) : .7) * (.92 + r() * .16), h = size * (.94 + r() * .12);
  const ink = opt.ink || P.ink, paper = opt.paper || P.card;
  const face = printed(`glyph${ch}${ink}${paper}${Math.round(w)}x${Math.round(h)}`, w, h, (c, cw, chh) => { c.fillStyle = paper; c.fillRect(0, 0, cw, chh); type(c, ch, cw / 2, chh * .54, chh * .86, ink); }, 24);
  const m = card(w, h, opt.t || size * .06, paper, { face, torn: size * .015, seed: opt.seed });
  m.rotation.z = (r() - .5) * .08;
  m.userData.w = w;
  return m;
}
// word(text, size, o): a row of glyph tiles centred on x = 0, standing on y = 0; returns {group, tiles} (each tile its own part, to drop or crumble)
function word(text, size, o) {
  const g = new THREE.Group(), tiles = [], opt = o || {};
  const chars = [...String(text)], made = chars.map((ch, i) => ch === ' ' ? null : glyphTile(ch, size, { ...opt, seed: (opt.seed || 11) * 31 + i }));
  const widths = made.map(m => m ? m.userData.w + size * .06 : size * .35), total = widths.reduce((a, b) => a + b, 0);
  let x = -total / 2;
  made.forEach((m, i) => { if (m) { m.position.x = x + widths[i] / 2; g.add(m); tiles.push(m); } x += widths[i]; });
  return { group: g, tiles, width: total };
}

// pin(colour, h): a map pin standing on y = 0: a needle with a round head
function pin(col, h) {
  const g = new THREE.Group(), H = h || 14;
  const n = new THREE.Mesh(new THREE.CylinderGeometry(.25, .05, H, 6), flat(P.steel)); n.position.y = H / 2; g.add(n);
  const b = new THREE.Mesh(new THREE.SphereGeometry(H * .16, 16, 12), flat(col || P.fail)); b.position.y = H; g.add(b);
  return g;
}
// yarn(points [[x, y, z], …], r, colour): yarn pinned through points, sagging between them (a route); returns the mesh.
// Its draw range can be grown to draw it on: yarnShow(mesh, k)
function yarn(points, r, col, sag) {
  const pts = [];
  for (let i = 0; i < points.length - 1; i++) {
    const a = new THREE.Vector3(...points[i]), b = new THREE.Vector3(...points[i + 1]);
    for (let k = 0; k < 12; k++) { const t = k / 12, p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI) * (sag ?? a.distanceTo(b) * .04); pts.push(p); }
  }
  pts.push(new THREE.Vector3(...points[points.length - 1]));
  const curve = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(curve, Math.max(24, pts.length * 3), r || .6, 6, false);
  const m = new THREE.Mesh(g, flat(col || P.fail)); m.userData.count = g.index ? g.index.count : g.attributes.position.count; m.userData.curve = curve;
  return m;
}
// yarnShow(mesh, k): shows the yarn from its start to k (0..1) of its length
function yarnShow(m, k) { const n = Math.floor(m.userData.count * Math.max(0, Math.min(1, k)) / 6) * 6; m.geometry.setDrawRange(0, n); m.visible = n > 0; }
// slips(n, colour, seed): n small paper slips (banknotes, orders) as one instanced mesh; place them with slipsAlong
function slips(n, col, seed) {
  const g = new THREE.BoxGeometry(6, .3, 3); g.translate(0, .15, 0);
  const im = new THREE.InstancedMesh(g, mat(col || P.calm), n); im.userData.seed = seed || 5; im.userData.n = n;
  return im;
}
// slipsAlong(im, curve, k, spread): slips travelling a curve (a yarn's userData.curve), k the run 0..1 (they loop), spread how far they scatter
function slipsAlong(im, curve, k, spread) {
  const r = rng(im.userData.seed), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < im.userData.n; i++) {
    const off = r(), u = ((k + off) % 1 + 1) % 1, p = curve.getPointAt(u), s = spread || 4;
    e.set((r() - .5) * .6, r() * Math.PI, (r() - .5) * .6); q.setFromEuler(e);
    m.compose(new THREE.Vector3(p.x + (r() - .5) * s, p.y + 2 + r() * s * .5, p.z + (r() - .5) * s), q, new THREE.Vector3(1, 1, 1));
    im.setMatrixAt(i, m);
  }
  im.instanceMatrix.needsUpdate = true;
}

/** k eased out and kept to 0..1. */
function ease(k) { const e = Math.max(0, Math.min(1, k)); return 1 - Math.pow(1 - e, 3); }
/** k with a short overshoot past 1 before it settles (a piece slapped down). */
function popEase(k) { const e = Math.max(0, Math.min(1, k)); const c1 = 1.7, c3 = c1 + 1; return 1 + c3 * Math.pow(e - 1, 3) + c1 * Math.pow(e - 1, 2); }
// rise(object, k): stands it up out of the board as k goes 0 → 1, hidden at 0
function rise(o, k) { const e = ease(k); o.visible = e > .001; o.scale.y = Math.max(.001, e); }
// settle(object, k, height, base): drops it onto the board from height above as k goes 0 → 1 (hidden at 0)
function settle(o, k, h, base) { const e = ease(k); o.visible = e > .001; o.position.y = (base || 0) + (1 - e) * h; }
// pop(object, k): grows it from nothing with a short overshoot, hidden at 0
function pop(o, k) { const e = k <= 0 ? 0 : popEase(k); o.visible = e > .001; o.scale.setScalar(Math.max(.001, e)); }
// lift(object, k, height, base): raises it apart from what it sits on as k goes 0 → 1 (an exploded view), eased both ways
function lift(o, k, h, base) { const e = Math.max(0, Math.min(1, k)), s = e < .5 ? 4 * e * e * e : 1 - Math.pow(-2 * e + 2, 3) / 2; o.position.y = (base || 0) + s * h; }
// slide(object, k, [dx, dy, dz], from [x, y, z]): slides it out along one axis as k goes 0 → 1, eased both ways
function slide(o, k, d, from) { const e = Math.max(0, Math.min(1, k)), s = e < .5 ? 4 * e * e * e : 1 - Math.pow(-2 * e + 2, 3) / 2, f = from || [0, 0, 0]; o.position.set(f[0] + d[0] * s, f[1] + d[1] * s, f[2] + d[2] * s); }
// tint(mesh, colour): the mesh in another palette colour (a block turning crimson, a die failing), materials shared per colour
function tint(m, col) { if (Array.isArray(m.material)) m.material = m.material.map(() => mat(col)); else m.material = mat(col); }

// kraftTower(w, h, d, o): a cardboard column on y = 0 ({face: colour, lid: true}) with a paper cap: valuation columns,
// buildings, sector blocks. Grow it with rise or by setting scale.y.
function kraftTower(w, h, d, o) {
  const opt = o || {}, g = new THREE.Group(), face = opt.face || P.kraft;
  // bare cardboard shows its corrugated edges; a tower wrapped in coloured paper shows that colour all round, its sides a shade deeper
  const deep = { [P.fail]: P.failDeep, [P.calm]: P.calmDeep, [P.card]: P.dim, [P.mark]: P.kraft, [P.charcoal]: P.muted }[face];
  g.add(face === P.kraft ? kraft(w, h, d) : box(w, h, d, face, deep || P.flute));
  if (opt.lid) g.add(at(box(w * 1.03, Math.max(.6, h * .008), d * 1.03, opt.cap || P.card, P.dim), 0, h, 0));
  return g;
}

// setup: the paper board as a tabletop under a warm key light high on the left, one crisp short shadow per piece, colours as they are
function setup(scene, renderer) {
  scene.background = new THREE.Color(P.bg);
  renderer.toneMapping = THREE.NoToneMapping;
  scene.add(new THREE.HemisphereLight('#fffaf0', '#cfc6b4', 1.3));
  const key = new THREE.DirectionalLight('#fff6e6', 1.0);
  key.position.set(-500, 900, 420);
  key.castShadow = true;
  key.shadow.mapSize.set(4096, 4096);
  const s = key.shadow.camera; s.left = -1100; s.right = 1100; s.top = 1100; s.bottom = -1100; s.near = 10; s.far = 3200;
  key.shadow.bias = -.0003; key.shadow.normalBias = .3; key.shadow.radius = 2;
  scene.add(key); scene.add(key.target);
  // the board: off-white paper with a faint 60-unit grid, wide enough to fill every view
  const tex = canvasTex('board', 2048, 2048, (c, w, h) => {
    c.fillStyle = P.bg; c.fillRect(0, 0, w, h);
    const r = rng(19);
    for (let i = 0; i < 9000; i++) { c.fillStyle = r() < .5 ? 'rgba(0,0,0,.025)' : 'rgba(255,255,255,.06)'; c.fillRect(r() * w, r() * h, 1 + r() * 3, 1); }
    c.strokeStyle = 'rgba(24,24,27,.08)'; c.lineWidth = 2;
    for (let x = 0; x <= w; x += 64) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
    for (let y = 0; y <= h; y += 64) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
  }).clone();
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(4, 4); tex.needsUpdate = true; tex.userData.shared = true;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(7680, 7680), new THREE.MeshLambertMaterial({ map: tex }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -.05; ground.receiveShadow = true; ground.userData.flat = true;
  scene.add(ground);
  scene.fog = new THREE.Fog(P.bg, 2600, 7000);
}
