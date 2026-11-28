// Fieldhouse Homes, the look pilot (showcases/homes/PLAN.md, phase 1): one family house of three modules on its pad,
// cut out of the contour lines, after refs/sheet-b-one-drawing. Built from data (D.modules): each module from the same
// kit (floor cassette, corner frame, walls with their openings, roof cassette, furniture), so every later stage can
// draw any home. In cm; the house stands centred on the origin, its front (+z) to the camera's left.
// Channels: explode (House Explode: the upper module lifts, its roof lifts more, the back module slides away, dotted
// lines from where each sat), layers (Assembly Explode: the upper module's end wall comes apart outward along +x,
// utilities → insulation → cladding, its roof up), hl (the hovered label's piece: 1 cladding, 2 insulation, 3 utilities,
// 4 frame, 5 roof, 6 living, 7 kitchen, 8 bedroom).
// Anchors: cladding, insulation, utilities, frame, roof, living, kitchen, bedroom, porch, pad, dim-len, dim-h.
const D = /*D*/{"pad":[1800,1600],"modules":[{"id":"living","at":[0,30,210],"size":[1200,300,420],"clad":"birch","front":"glass","back":"none","left":"door","right":"window","room":"living"},{"id":"kitchen","at":[0,30,-210],"size":[1200,300,420],"clad":"charcoal","front":"none","back":"window","left":"window","right":"solid","room":"kitchen"},{"id":"bedroom","at":[170,330,0],"size":[1080,300,420],"clad":"sage","front":"glass","back":"window","left":"solid","right":"layers","room":"bedroom"}],"porch":{"at":[-330,0,520],"size":[480,180]}}/*/D*/;
const T = 16; // a wall's thickness
const B = 30; // the plinth the ground modules stand on

function build(p) {
  const g = new THREE.Group(), anchors = {}, S = { mods: {}, layers: {}, hlMats: {}, lines: null, last: '' };
  g.userData.anchors = anchors; g.userData.state = S;
  // ---- the ground: contour lines with the pad cut out, the pad's gravel, its earth edge
  const [pw, pd] = D.pad;
  g.add(contours(9000, 6400, { hills: [[-3600, -2000, 2400, 7], [3200, 2200, 2000, 5], [600, -2900, 1500, 3.2], [-2300, 2500, 1300, 2.6], [3400, -1600, 1100, 2]], step: .2, holes: [[0, 0, pw + 40, pd + 40]], tilt: 1.2 }));
  const grit = stipple(pw, pd, { y: .4, dots: 520 }); grit.name = 'pad'; g.add(grit);
  anchors.pad = [-pw / 2 + 180, 0, pd / 2 - 120];
  // ---- the modules
  for (const m of D.modules) { const o = moduleOf(m, S); o.position.set(...m.at); g.add(o); S.mods[m.id] = o; }
  // the plinth: a recessed concrete base under each ground module, its shadow line under the floor
  for (const m of D.modules.filter(m => m.at[1] < 100)) { const [L, , W] = m.size, pl = texBox(L - 40, B, W - 40, 'concrete'); pl.position.set(m.at[0], 0, m.at[2]); g.add(pl); (m.id === 'kitchen' ? S.mods.kitchen : S.mods.living).userData.plinth = pl; }
  // a warm light inside each module, as daylight bounced off birch (no shadows)
  for (const id of ['living', 'kitchen', 'bedroom']) { const l = new THREE.PointLight('#ffe2b8', .9, 900, 1.2); l.position.set(0, 220, 0); S.mods[id].add(l); }
  // ---- the porch: a birch deck and two steps in front of the living module
  const porch = new THREE.Group(), [px, , pz] = D.porch.at, [plw, pld] = D.porch.size;
  for (let i = 0; i < 9; i++) { const b = texBox(plw, 6, pld / 9 - 2, 'plank'); b.position.set(0, 48, -pld / 2 + (i + .5) * pld / 9); porch.add(b); }
  const under = box(plw - 30, 48, pld - 30, P.charcoalDeep); porch.add(under);
  for (let s = 0; s < 3; s++) { const st = texBox(170, 6, 32, 'plank'); st.position.set(-plw / 2 + 120, 12 + s * 15, pld / 2 + 70 - s * 30); porch.add(st); const rs = box(170, 12 + s * 15, 4, P.charcoalDeep); rs.position.set(-plw / 2 + 120, 0, pld / 2 + 56 - s * 30); porch.add(rs); }
  // a bench and a planter on the deck
  const bench = texBox(150, 5, 40, 'plank'); bench.position.set(plw / 2 - 110, 92, -pld / 2 + 40); porch.add(bench); for (const dx of [-60, 60]) { const lg = box(5, 40, 34, P.charcoal); lg.position.set(plw / 2 - 110 + dx, 54, -pld / 2 + 40); porch.add(lg); }
  const pot = box(50, 50, 50, P.concrete); pot.position.set(-plw / 2 + 40, 54, -pld / 2 + 40); porch.add(pot); const bush = canopyTree({ h: 90, seed: 8 }); bush.position.set(-plw / 2 + 40, 70, -pld / 2 + 40); porch.add(bush);
  porch.position.set(px, 0, pz + pld / 2); porch.name = 'porch'; g.add(porch);
  anchors.porch = [px - plw / 2 + 60, 46, pz + pld];
  // ---- figures and trees round the pad
  const f1 = figure({ turn: -.6, h: 175 }); f1.position.set(-680, 0, 760); g.add(f1);
  const f2 = figure({ turn: 2.2, pose: "walk", h: 175 }); f2.position.set(450, 0, 650); g.add(f2);
  for (const [x, z, h, kind, seed] of [[-1700, -1400, 700, 'round', 2], [-2100, 300, 600, 'round', 5], [-1600, 1300, 540, 'bare', 3], [1500, -1500, 760, 'round', 4], [-300, -1700, 640, 'round', 11], [1900, 1500, 480, 'bare', 6]]) {
    const t = inkTree({ h, kind, seed }); t.position.set(x, 0, z); g.add(t);
  }
  // ---- the drafting marks: a dimension along the front, one up the side, a dashed approach path with its arrow
  const terra = { col: P.terra, w: 1.1, opacity: .95 };
  const L = 1200, zf = 420 + 520, y0 = 2;
  g.add(solidLines([[-L / 2, y0, zf], [L / 2, y0, zf], [-L / 2, y0, 420 + 40], [-L / 2, y0, zf + 60], [L / 2, y0, 420 + 40], [L / 2, y0, zf + 60], ...slash(-L / 2, y0, zf), ...slash(L / 2, y0, zf)], terra));
  anchors['dim-len'] = [0, y0, zf];
  const xs = 170 + 540 + 300, zs = -210;
  g.add(solidLines([[xs, 0, zs], [xs, 630, zs], [xs - 40, 0, zs], [xs + 60, 0, zs], [xs - 40, 330, zs], [xs + 60, 330, zs], [xs - 40, 630, zs], [xs + 60, 630, zs]], terra));
  anchors['dim-h'] = [xs, 450, zs];
  const path = []; let prev = null;
  for (let i = 0; i <= 40; i++) { const t = i / 40, x = -3600 + t * 2350, z = 2600 - Math.sin(t * Math.PI * .5) * 1500 - t * 300; if (prev) path.push(prev, [x, 4, z]); prev = [x, 4, z]; }
  g.add(dotted(path, { col: P.terra, w: 1.3, dash: 30, gap: 28, opacity: .9 }));
  const last = path[path.length - 1], before = path[path.length - 2], dir = new THREE.Vector3(last[0] - before[0], 0, last[2] - before[2]).normalize();
  const head = new THREE.Mesh(new THREE.ConeGeometry(26, 80, 3), mat(P.terra)); head.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); head.position.set(last[0] + dir.x * 40, 6, last[2] + dir.z * 40); head.scale.z = .15; head.userData.noInk = true; head.castShadow = false; g.add(head);
  // the dotted lines of the explodes, rewritten as they move
  S.lines = dotted([[0, 0, 0], [0, 1, 0]], { col: P.line, w: 1, dash: 10, gap: 10, opacity: .75 }); S.lines.visible = false; g.add(S.lines);
  return g;
}

// ---- textures, generated once: birch ply panels, planks, the roof membrane, concrete, plaster
const TEX = {};
function tex(kind) {
  if (TEX[kind]) return TEX[kind];
  const N = 512, cv = document.createElement('canvas'); cv.width = cv.height = N; const c = cv.getContext('2d'), r = rng(kind.length * 97 + 3);
  const base = { birch: '#dcc6a2', plank: '#d2b48a', membrane: '#cfccc5', concrete: '#c8c5be', plaster: '#f1ede5', floor: '#dcc29a', sage: '#a4ae95', charcoal: '#4b4845' }[kind];
  c.fillStyle = base; c.fillRect(0, 0, N, N);
  const grain = (a, n, len) => { for (let i = 0; i < n; i++) { c.strokeStyle = `rgba(120,85,45,${a * (.4 + r() * .6)})`; c.lineWidth = .6 + r() * 1.2; const x = r() * N, y = r() * N; c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + len * .3, y + (r() - .5) * 6, x + len * .7, y + (r() - .5) * 6, x + len, y + (r() - .5) * 4); c.stroke(); } };
  const speck = (n, dark, light) => { for (let i = 0; i < n; i++) { c.fillStyle = r() < .5 ? dark : light; const q = .8 + r() * 1.6; c.fillRect(r() * N, r() * N, q, q); } };
  if (kind === 'birch' || kind === 'floor' || kind === 'plank') { c.save(); if (kind === 'birch') { c.translate(N, 0); c.rotate(Math.PI / 2); } grain(.16, 180, 160); c.restore(); }
  if (kind === 'birch') { c.fillStyle = 'rgba(90,62,35,.55)'; c.fillRect(0, 0, 3, N); }                       // a panel joint every 120 cm
  if (kind === 'floor') { c.fillStyle = 'rgba(90,62,35,.35)'; for (let i = 0; i < 4; i++) c.fillRect(0, i * N / 4, N, 2); for (let i = 0; i < 4; i++) c.fillRect(((i * 0.37) % 1) * N, i * N / 4, 2, N / 4); }
  if (kind === 'plank') { c.fillStyle = 'rgba(80,55,30,.4)'; c.fillRect(0, 0, N, 3); }
  if (kind === 'membrane' || kind === 'concrete') speck(9000, 'rgba(90,85,78,.22)', 'rgba(255,255,255,.25)');
  if (kind === 'plaster') speck(2500, 'rgba(120,110,95,.08)', 'rgba(255,255,255,.2)');
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  t.userData = { cm: { birch: 120, floor: 240, plank: 160, membrane: 200, concrete: 200, plaster: 200 }[kind] ?? 200 };
  return TEX[kind] = t;
}
const TMATS = {};
function texMat(kind, own) { const make = () => new THREE.MeshStandardMaterial({ color: '#ffffff', map: tex(kind), roughness: .92, metalness: 0, envMapIntensity: .3 }); if (own) return make(); return TMATS[kind] ??= make(); }
// a box (standing on y 0) whose texture keeps its size in cm on every face
function texBox(w, h, d, kind, own) {
  const g = new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), uv = g.attributes.uv, cm = tex(kind).userData.cm;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) { const i = f * 4 + v; uv.setXY(i, uv.getX(i) * dims[f][0] / cm, uv.getY(i) * dims[f][1] / cm); }
  const m = new THREE.Mesh(g, kind.isMaterial ? kind : texMat(kind, own)); m.castShadow = m.receiveShadow = true; return m;
}
// soft upholstered pieces: a rounded slab, its centre on x and z, standing on y 0
function soft(w, h, d, col, r) { return slab(w, h, d, col, { r: r ?? Math.min(w, d) * .12, b: Math.min(h, 8) * .5, bb: 1.5 }); }

function slash(x, y, z) { const s = 30; return [[x - s, y, z + s], [x + s, y, z - s]]; }
function solidLines(pts, o) {
  const g = new LINES.LineSegmentsGeometry(); g.setPositions(pts.flat());
  const m = new LINES.LineMaterial({ color: o.col, linewidth: o.w, worldUnits: false, transparent: true, opacity: o.opacity ?? 1 }); m.userData.px = o.w;
  const l = new LINES.LineSegments2(g, m); l.userData.noInk = true; l.userData.noAO = true; l.castShadow = false; return l;
}

const CLAD = { birch: [P.birch, P.birchDeep], sage: [P.sage, P.sageDeep], charcoal: [P.charcoal, P.charcoalDeep], concrete: [P.concrete, P.concreteDeep] };
// one module from the kit: floor, frame, four walls by kind, roof, its room
function moduleOf(m, S) {
  const o = new THREE.Group(), [L, H, W] = m.size, [cl] = CLAD[m.clad] ?? CLAD.birch;
  o.name = m.id; o.userData.size = m.size;
  const own = mat(cl, { own: true }); S.hlMats[m.id] = [own];
  if (m.clad === 'birch') { S.birchMat = texMat('birch', true); S.hlMats[m.id] = [S.birchMat]; }
  // floor cassette and ceiling: birch ply edge, a pale floor
  const floor = box(L, 24, W, P.birchDeep); o.add(floor);
  const top = texBox(L - 2 * T, 2, W - 2 * T, 'floor'); top.position.y = 24; o.add(top);
  // the frame: four corner posts
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const post = box(T, H - 24, T, P.birchDeep); post.position.set(x * (L - T) / 2, 24, z * (W - T) / 2); o.add(post); }
  // the walls
  const sides = { front: [0, W / 2 - T / 2, 0, L], back: [0, -W / 2 + T / 2, Math.PI, L], left: [-L / 2 + T / 2, 0, -Math.PI / 2, W], right: [L / 2 - T / 2, 0, Math.PI / 2, W] };
  for (const [side, [x, z, ry, len]] of Object.entries(sides)) {
    const kind = m[side]; if (!kind || kind === 'none') continue;
    const w = kind === 'layers' ? layeredWall(len - 2 * T, H - 24, S, m.id) : wall(len - 2 * T, H - 24, kind, m.clad === 'birch' ? S.birchMat ??= texMat('birch', true) : own, m.clad);
    w.position.set(x, 24, z); w.rotation.y = ry; w.name = `${m.id}-${side}`; o.add(w);
  }
  // the roof cassette: a concrete-grey top inside a charcoal rim
  const roof = new THREE.Group(); roof.name = `${m.id}-roof`;
  const rim = box(L + 8, 26, W + 8, P.charcoal); roof.add(rim);
  const deck = texBox(L - 30, 2, W - 30, 'membrane'); deck.position.y = 26; roof.add(deck);
  if (m.id === 'bedroom') { const sk = box(120, 14, 90, P.charcoal); sk.position.set(-L * .2, 26, 0); roof.add(sk); const gl = new THREE.Mesh(new THREE.BoxGeometry(104, 2, 74).translate(0, 1, 0), mat('#c9d4d4')); gl.position.set(-L * .2, 40, 0); roof.add(gl); }
  const vent = rod([L * .3, 26, -W * .25], [L * .3, 56, -W * .25], 5, P.charcoal); roof.add(vent);
  roof.position.y = H; o.add(roof); o.userData.roof = roof;
  if (m.id === 'bedroom') S.hlMats.roof = [rim.material = mat(P.charcoal, { own: true })];
  // a downpipe down the back corner
  const dp = box(8, H + 10, 8, P.charcoal); dp.position.set(L / 2 - 14, 0, -W / 2 - 6); o.add(dp);
  // the room inside
  o.add(roomOf(m.room, L, W));
  return o;
}

// a wall len long and h high along x, its outside facing +z: solid, glass (a glazed front with mullions), window (a
// solid wall with two windows), clad in its module's material; charcoal walls carry vertical ribs
function wall(len, h, kind, own, clad) {
  const g = new THREE.Group();
  const open = kind === 'glass' ? [[-len / 2 + 30, len / 2 - 30, 20, h - 30]]
    : kind === 'door' ? [[-len * .3, len * .02, 0, h - 40], [len * .14, len * .36, 90, h - 50]]
    : kind === 'window' ? (len > 600 ? [[-len * .32, -len * .08, 80, h - 50], [len * .12, len * .36, 80, h - 50]] : [[-len * .22, len * .22, 90, h - 50]]) : [];
  // the solid parts: piers between openings, sills under, headers over; their inside face plastered
  let u = -len / 2;
  const piece = (u0, u1, y0, y1) => {
    if (u1 - u0 < 1 || y1 - y0 < 1) return;
    const b = own.map ? texBox(u1 - u0, y1 - y0, T, own) : new THREE.Mesh(new THREE.BoxGeometry(u1 - u0, y1 - y0, T).translate(0, (y1 - y0) / 2, 0), own);
    b.castShadow = b.receiveShadow = true; b.position.set((u0 + u1) / 2, y0, 0); g.add(b);
    const pl = texBox(u1 - u0, y1 - y0, 1, 'plaster'); pl.position.set((u0 + u1) / 2, y0, -T / 2 - .6); pl.castShadow = false; g.add(pl);
  };
  for (const [a, b, y0, y1] of open) { piece(u, a, 0, h); piece(a, b, 0, y0); piece(a, b, y1, h); u = b; addGlass(g, a, b, y0, y1, kind === 'glass'); }
  piece(u, len / 2, 0, h);
  // the cladding's battens: charcoal standing seams every 16 cm, sage board-and-batten every 30
  const rib = clad === 'charcoal' ? [16, 4, 3, P.charcoalDeep] : clad === 'sage' ? [30, 5, 2.5, P.sageDeep] : null;
  if (rib) {
    const [step, wv, dv, col] = rib, n = Math.floor(len / step), geo = shared(`rib${wv}|${dv}`, () => new THREE.BoxGeometry(wv, 1, dv).translate(0, .5, 0)), inst = new THREE.InstancedMesh(geo, mat(col), n);
    const M = new THREE.Matrix4(); let k = 0;
    for (let i = 0; i < n; i++) { const x = -len / 2 + step / 2 + i * step; if (open.some(([a, b]) => x > a - 6 && x < b + 6)) continue; M.makeScale(1, h, 1).setPosition(x, 0, T / 2 + dv / 2); inst.setMatrixAt(k++, M); }
    inst.count = k; inst.castShadow = true; inst.receiveShadow = true; g.add(inst);
  }
  return g;
}
// an opening: a charcoal frame set back in a reveal, a sill that sticks out, the glass, mullions on a glazed wall
function addGlass(g, a, b, y0, y1, mullions) {
  const pane = new THREE.Mesh(new THREE.BoxGeometry(b - a, y1 - y0, 1.5).translate(0, (y1 - y0) / 2, 0), mat('#d4dcdc', { transparent: true, opacity: .3, depthWrite: false }));
  pane.position.set((a + b) / 2, y0, -2); pane.userData.noAO = true; g.add(pane);
  const fr = (x, y, w, h, d, z) => { const m = box(w, h, d ?? 7, P.charcoal); m.position.set(x, y, z ?? -2); g.add(m); };
  fr((a + b) / 2, y1 - 6, b - a, 6); fr(a + 3, y0, 6, y1 - y0); fr(b - 3, y0, 6, y1 - y0);
  if (y0 > 5) { fr((a + b) / 2, y0, b - a, 6); fr((a + b) / 2, y0 - 3, b - a + 10, 3, T + 8, 4); }  // the frame's foot and the sill
  else fr((a + b) / 2, 0, b - a, 3, T + 2, 0);                                                     // a door's threshold
  if (mullions) { const n = Math.max(1, Math.round((b - a) / 240)); for (let i = 1; i < n; i++) fr(a + (b - a) * i / n, y0, 5, y1 - y0); }
  // the reveal's sides, plastered: the wall's thickness reads at every opening
  for (const x of [a, b]) { const rv = texBox(1, y1 - y0, T, 'plaster'); rv.position.set(x, y0, 0); g.add(rv); }
}
// the bedroom's end wall as its layers, inside to out (along +z of the wall): frame (studs), utilities (a service
// board with its runs), insulation, cladding; each its own group that Assembly Explode moves
function layeredWall(len, h, S, id) {
  const g = new THREE.Group();
  const frame = new THREE.Group(); frame.name = 'frame';
  for (let i = 0; i <= 6; i++) { const s = box(5, h, 12, P.birch); s.position.set(-len / 2 + 2.5 + i * (len - 5) / 6, 0, 0); frame.add(s); }
  for (const y of [0, h - 5]) { const r = box(len, 5, 12, P.birch); r.position.y = y; frame.add(r); }
  const util = new THREE.Group(); util.name = 'utilities';
  // a pale service board (the layer reads as a sheet), its runs fixed on it, coloured by service: copper water,
  // charcoal power conduit to its boxes, a white air duct
  const bmat = mat('#ebe4d6', { own: true }), board = new THREE.Mesh(new THREE.BoxGeometry(len, h, 2).translate(0, h / 2, 0), bmat); board.castShadow = board.receiveShadow = true; util.add(board);
  const pipe = (pts, r, col) => { for (let i = 1; i < pts.length; i++) util.add(rod([pts[i - 1][0], pts[i - 1][1], 2 + r], [pts[i][0], pts[i][1], 2 + r], r, col)); for (const [x, y] of pts.slice(1, -1)) { const j = ball(r * 1.35, col); j.position.set(x, y, 2 + r); util.add(j); } };
  const water = '#b5734a', power = '#3f3c39';
  pipe([[-len * .4, 12], [-len * .4, h * .62], [-len * .05, h * .62], [-len * .05, h - 30]], 3.4, water);
  pipe([[-len * .32, 12], [-len * .32, h * .5], [len * .02, h * .5], [len * .02, h * .7]], 3.4, water);
  pipe([[len * .42, h - 12], [len * .42, h * .36], [len * .14, h * .36]], 2.2, power);
  pipe([[len * .42, h * .36], [len * .42, 40]], 2.2, power);
  for (const [x, y] of [[len * .14, h * .36], [len * .42, 40], [len * .42, h * .78]]) { const bx = box(9, 9, 5, power); bx.position.set(x, y - 4.5, 4.5); util.add(bx); }
  const duct = box(len * .44, 16, 10, P.white); duct.position.set(-len * .12, h - 34, 6); util.add(duct);
  const grille = box(24, 12, 2, P.inkFaint); grille.position.set(len * .08, h - 32, 11.5); util.add(grille);
  for (const x of [-len / 2 + 2, len / 2 - 2]) { const st = box(4, h, 4, P.birch); st.position.x = x; util.add(st); }
  const ins = new THREE.Group(); ins.name = 'insulation'; const speck = (() => { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256; const x = cv.getContext('2d'), rr = rng(5); x.fillStyle = P.insulation; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 2200; i++) { x.fillStyle = rr() < .5 ? 'rgba(150,120,50,.35)' : 'rgba(255,245,200,.45)'; x.fillRect(rr() * 256, rr() * 256, 1.6, 1.6); } const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const wool = box(len, h, 12, P.insulation); wool.material = new THREE.MeshStandardMaterial({ color: '#ffffff', map: speck, roughness: 1 }); ins.add(wool);
  const clad = new THREE.Group(); clad.name = 'cladding'; const cmat = mat(P.sage, { own: true });
  for (let i = 0; i < 12; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(len / 12 - 1.2, h, 3).translate(0, h / 2, 0), cmat); b.castShadow = b.receiveShadow = true; b.position.x = -len / 2 + (i + .5) * len / 12; clad.add(b); }
  S.hlMats.cladding = [cmat]; S.hlMats.insulation = [wool.material]; S.hlMats.utilities = [bmat];
  S.hlMats.frame = []; frame.traverse(o => { if (o.isMesh) { o.material = S.hlMats.frame[0] ?? mat(P.birch, { own: true }); S.hlMats.frame[0] = o.material; } });
  const z0 = { frame: -T / 2 + 6, utilities: T / 2 + 1, insulation: T / 2 + 9, cladding: T / 2 + 17 };
  for (const [k, o] of Object.entries({ frame, utilities: util, insulation: ins, cladding: clad })) { o.position.z = z0[k]; o.userData.z0 = z0[k]; g.add(o); S.layers[k] = o; }
  return g;
}
// the rooms: furniture at real sizes, soft pieces rounded, wood in birch and oak, textiles in sand and white
function roomOf(room, L, W) {
  const g = new THREE.Group(), y = 26;
  const add = (o, x, z, yy, ry) => { o.position.set(x, y + (yy ?? 0), z); if (ry) o.rotation.y = ry; g.add(o); return o; };
  const legs = (x, z, w, d, h, col, inset) => { const i = inset ?? 4; for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) add(box(3.5, h, 3.5, col ?? P.charcoal), x + sx * (w / 2 - i), z + sz * (d / 2 - i)); };
  const table = (x, z, w, d, h, top) => { legs(x, z, w, d, h - 3, P.charcoal, 6); add(texBox(w, 3, d, top ?? 'plank'), x, z, h - 3); };
  const chair = (x, z, ry) => { const c = new THREE.Group(); const s0 = texBox(42, 3, 42, 'plank'); s0.position.y = 44; c.add(s0); const bk = texBox(42, 36, 3, 'plank'); bk.position.set(0, 47, -19.5); c.add(bk); for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const l = box(3, 44, 3, P.charcoal); l.position.set(sx * 18, 0, sz * 18); c.add(l); } add(c, x, z, 0, ry); };
  const lamp = (x, z, h, yy) => { add(rod([0, 0, 0], [0, h, 0], 1.2, P.charcoal), x, z, yy ?? 0); const sh = lathe([[0, 0], [16, 0], [10, 20], [0, 20]], P.white); sh.material = glowMat('#fff3dc', .5); add(sh, x, z, (yy ?? 0) + h - 4); };
  const plant = (x, z, h) => { add(lathe([[0, 0], [17, 0], [20, 34], [0, 34]], P.concrete), x, z); const b = canopyTree({ h, seed: Math.round(x) }); add(b, x, z, 20); };
  const books = (x, z, w, yy) => { let u = -w / 2; const r = rng(Math.round(x * 7)); while (u < w / 2 - 4) { const bw = 2.5 + r() * 3, bh = 18 + r() * 9; add(box(bw, bh, 18, ['#c9b79a', '#a9b29a', '#d8d2c6', '#8f8a80', '#b98c6e'][Math.floor(r() * 5)]), x + u + bw / 2, z, yy); u += bw + .4; } };
  const rug = (x, z, w, d, col) => add(soft(w, 1.2, d, col ?? '#e6dfd2', 4), x, z, 0);
  if (room === 'living') {
    rug(-200, 20, 300, 200);
    // the sofa: base, three seat cushions, back cushions, arms
    add(soft(250, 38, 92, '#cfc5b3', 6), -200, -95); for (let i = 0; i < 3; i++) add(soft(74, 14, 70, '#ddd4c3', 8), -200 + (i - 1) * 76, -88, 38); for (let i = 0; i < 3; i++) add(soft(74, 42, 20, '#ddd4c3', 8), -200 + (i - 1) * 76, -128, 40);
    for (const dx of [-135, 135]) add(soft(20, 62, 92, '#cfc5b3', 6), -200 + dx, -95);
    table(-200, 30, 110, 60, 40);
    add(soft(80, 40, 80, '#a9b29a', 8), -380, 90, 0, .5); add(soft(80, 12, 72, '#b7bfa8', 8), -380, 90, 40, .5);
    lamp(-360, -110, 150); plant(-60, -140, 130);
    // the shelving on the end wall and the dining table with chairs
    const sx = -L / 2 + 40; for (const yy of [0, 60, 120, 180]) add(texBox(30, 3, 170, 'plank'), sx, -40, yy); for (const zz of [-125, 45]) add(box(30, 183, 3, P.charcoal), sx, zz); for (const yy of [3, 63, 123]) books(sx - 0, -40, 1, yy);
    table(280, -20, 200, 95, 75); for (const dx of [-55, 55]) { chair(280 + dx, -95, 0); chair(280 + dx, 55, Math.PI); }
    const pend = lathe([[0, 0], [22, 0], [14, 14], [0, 14]], P.charcoal); add(pend, 280, -20, 190); add(rod([0, 0, 0], [0, 70, 0], .5, P.charcoal), 280, -20, 204);
  }
  if (room === 'kitchen') {
    // the run of cabinets along the back wall: fronts with their gaps, a worktop, a sink, a hob, open shelves over
    const run = L * .5, x0 = -L * .2, zb = -W / 2 + 46;
    for (let i = 0; i < 8; i++) add(box(run / 8 - 1, 86, 58, i % 2 ? '#f2efe8' : '#eeebe3'), x0 - run / 2 + (i + .5) * run / 8, zb);
    add(texBox(run, 4, 62, 'concrete'), x0, zb, 86); add(box(56, 2, 40, '#9a9a96'), x0 - run * .2, zb, 90); add(box(60, 2, 50, '#2f2e2c'), x0 + run * .22, zb, 90);
    for (const yy of [140, 185]) add(texBox(run * .7, 3, 28, 'plank'), x0, zb - 16, yy);
    add(box(70, 210, 62, '#e9e5dd'), x0 + run / 2 + 40, zb);
    // the island and its stools
    add(box(180, 88, 80, '#e9e5dd'), 40, 40); add(texBox(196, 4, 92, 'plank'), 40, 40, 88); for (const dx of [-55, 0, 55]) { add(rod([0, 0, 0], [0, 64, 0], 1.6, P.charcoal), 40 + dx, 110); add(disc(18, 4, '#cdbb9f'), 40 + dx, 110, 64); }
    // the bath core: a partition with its door, a shower glass, a basin
    const bx = L / 2 - 170; add(texBox(4, 240, W - 40, 'plaster'), bx, 0); add(texBox(150, 240, 4, 'plaster'), bx + 75, 40);
    add(box(60, 80, 45, P.white), bx + 50, -W / 2 + 45); add(box(4, 200, 90, '#cfd8d8'), L / 2 - 110, -40);
  }
  if (room === 'bedroom') {
    rug(-170, -30, 260, 220, '#ddd5c7');
    // the bed: frame, headboard, mattress, duvet folded back, pillows, a throw
    add(texBox(186, 26, 214, 'plank'), -170, -50); add(texBox(196, 90, 6, 'plank'), -170, -160);
    add(soft(180, 20, 205, P.white, 8), -170, -50, 26); add(soft(182, 8, 140, '#ece6db', 10), -170, -5, 44); add(soft(184, 3, 50, '#a9b29a', 4), -170, 50, 52);
    for (const dx of [-45, 45]) add(soft(70, 13, 40, '#f6f3ec', 10), -170 + dx, -128, 46);
    for (const dx of [-140, 140]) { add(texBox(48, 48, 40, 'plank'), -170 + dx, -140); lamp(-170 + dx, -140, 40, 48); }
    // the wardrobe: doors as panels with their gaps; a desk and its chair by the glass
    for (let i = 0; i < 3; i++) add(texBox(59, 220, 60, 'plank'), 200 + i * 60, -W / 2 + 50);
    table(40, 120, 120, 55, 74); chair(40, 70, 0); plant(-20, 150, 90);
  }
  return g;
}

function update(g, p, ch) {
  const S = g.userData.state, anchors = g.userData.anchors; if (!S) return;
  const e = eio(clamp01(ch.explode ?? 0)), k = eio(clamp01(ch.layers ?? 0)), hl = Math.round(ch.hl ?? 0);
  const up = S.mods.bedroom, back = S.mods.kitchen, liv = S.mods.living;
  // House Explode: the upper module lifts, its roof lifts more, the back module slides away
  up.position.y = 330 + e * 300; up.userData.roof.position.y = 300 + e * 190 + k * 160;
  back.position.z = -210 - e * 260; if (back.userData.plinth) back.userData.plinth.position.z = back.position.z;
  liv.userData.roof.position.y = 300 + e * 0;
  // Assembly Explode: the end wall's layers out along the wall's outside (+x of the house)
  const out = { frame: 0, utilities: 210, insulation: 420, cladding: 630 };
  for (const [name, o] of Object.entries(S.layers)) o.position.z = o.userData.z0 + k * out[name];
  // the hovered label's piece warms terracotta
  const which = { 1: 'cladding', 2: 'insulation', 3: 'utilities', 4: 'frame', 5: 'roof', 6: 'living', 7: 'kitchen', 8: 'bedroom' }[hl];
  for (const [name, list] of Object.entries(S.hlMats)) for (const m of list) { if (!m) continue; m.emissive.set(name === which ? P.terra : '#000000'); m.emissiveIntensity = name === which ? .35 : 0; }
  // the dotted lines from where each piece sat to where it is
  const key = `${e.toFixed(3)}|${k.toFixed(3)}`;
  if (key !== S.last) {
    S.last = key; const seg = [], ub = [170, 0], [UL, , UW] = D.modules[2].size;
    if (e > .01) {
      for (const [x, z] of [[-UL / 2, -UW / 2], [UL / 2, -UW / 2], [UL / 2, UW / 2], [-UL / 2, UW / 2]]) seg.push([ub[0] + x, 330, z], [ub[0] + x, up.position.y, z]);
      for (const [x, z] of [[-600, -420], [600, -420]]) seg.push([x, 32, z], [x, 32, back.position.z - 210]);
    }
    const ry = up.position.y + 300, rt = up.position.y + up.userData.roof.position.y;
    if (rt - ry > 6) for (const [x, z] of [[-UL / 2, -UW / 2], [UL / 2, -UW / 2], [UL / 2, UW / 2], [-UL / 2, UW / 2]]) seg.push([ub[0] + x, ry, z], [ub[0] + x, rt, z]);
    if (k > .01) { const xe = 170 + UL / 2; for (const [y, z] of [[24, -UW / 2 + T], [300, -UW / 2 + T], [300, UW / 2 - T]]) seg.push([xe, up.position.y + y, z], [xe + k * 630 + 20, up.position.y + y, z]); }
    S.lines.visible = seg.length > 0;
    if (seg.length) { S.lines.geometry.dispose(); S.lines.geometry = new LINES.LineSegmentsGeometry(); S.lines.geometry.setPositions(seg.flat(2)); S.lines.computeLineDistances(); }
  }
  // anchors (world): the layers at their top front corner as they stand now; the modules at their front top
  const xe = 170 + 540, yU = up.position.y;
  for (const [name, dz] of Object.entries(out)) anchors[name] = [xe + S.layers[name].position.z - (S.layers[name].userData.z0 ?? 0) + 18, yU + 300, -170];
  anchors.roof = [170 - 540, yU + up.userData.roof.position.y + 14, 214];
  anchors.bedroom = [170 - 540, yU + 180, 210];
  anchors.living = [-600, 180, 420];
  anchors.kitchen = [600, 200, back.position.z - 100];
}
