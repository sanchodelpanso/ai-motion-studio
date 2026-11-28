// Fieldhouse Homes, the look pilot (showcases/homes/PLAN.md, phase 1): one family house of three modules on its pad,
// cut out of the contour lines, after refs/sheet-b-one-drawing. Built from data (D.modules): each module from the same
// kit (floor cassette, corner frame, walls with their openings, roof cassette, furniture), so every later stage can
// draw any home. In cm; the house stands centred on the origin, its front (+z) to the camera's left.
// Channels: explode (House Explode: the upper module lifts, its roof lifts more, the back module slides away, dotted
// lines from where each sat), layers (Assembly Explode: the upper module's end wall comes apart outward along +x,
// utilities → insulation → cladding, its roof up), hl (the hovered label's piece: 1 cladding, 2 insulation, 3 utilities,
// 4 frame, 5 roof, 6 living, 7 kitchen, 8 bedroom).
// Anchors: cladding, insulation, utilities, frame, roof, living, kitchen, bedroom, porch, pad, dim-len, dim-h.
const D = /*D*/{"pad":[1800,1600],"modules":[{"id":"living","at":[0,30,210],"size":[1200,300,420],"clad":"birch","front":"glass","back":"none","left":"door","right":"window","room":"living"},{"id":"kitchen","at":[0,30,-210],"size":[1200,300,420],"clad":"charcoal","front":"none","back":"window","left":"window","right":"solid","room":"kitchen"},{"id":"bedroom","at":[170,330,0],"size":[1080,300,420],"clad":"sage","front":"frame","back":"window","left":"frame","right":"layers","room":"bedroom"}],"porch":{"at":[-330,0,520],"size":[480,180]}}/*/D*/;
const T = 16; // a wall's thickness
const B = 30; // the plinth the ground modules stand on
const ASSETS = '/scenes/assets/fieldhouse-homes/';
const CRANE = { at: [-1500, 0, 650], turn: .41, s: .8 };
// the truck: where its wheels stand (cm, from showcases/homes/blender/kit.py's TRUCK), its route (the kingpin's path, x and z) and where it stops
const TD = { steer: { x: 375, z: 102, r: 52 }, drive: { x: [30, -105], z: 92, r: 52 }, trail: { x: [-1220, -1350, -1480], z: 98, r: 40 }, cabPivot: [505, 110], bogie: -1350, deck: 116 };
const ROUTE = [[-6300, 2330], [-5400, 2380], [-3500, 2220], [-2050, 1830], [-667, 1408], [330, 1270], [1550, 1430], [3100, 2020], [5100, 2950], [5900, 3300]], STOP = [-667, 1408];
// one cycle, seconds (the lesson's move "haul" runs house.drive 0 → 1 over CYCLE): cruise in, brake, stand, pull away
const CYCLE = 31, T_IN = 8.7, T_BRAKE = 3.2, T_HOLD = 13, T_ACC = 5;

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
  for (const id of ['living', 'kitchen', 'bedroom']) { const l = new THREE.PointLight('#fff0d8', 2.2, 1100, 1); l.position.set(0, 220, 0); S.mods[id].add(l); }
  // ---- the porch: a birch deck and two steps in front of the living module
  const porch = new THREE.Group(), [px, , pz] = D.porch.at, [plw, pld] = D.porch.size;
  for (let i = 0; i < 9; i++) { const b = texBox(plw, 6, pld / 9 - 2, 'plank'); b.position.set(0, 48, -pld / 2 + (i + .5) * pld / 9); porch.add(b); }
  const under = box(plw - 30, 48, pld - 30, P.charcoalDeep); porch.add(under);
  for (let s = 0; s < 3; s++) { const st = texBox(170, 6, 32, 'plank'); st.position.set(-plw / 2 + 120, 12 + s * 15, pld / 2 + 70 - s * 30); porch.add(st); const rs = box(170, 12 + s * 15, 4, P.charcoalDeep); rs.position.set(-plw / 2 + 120, 0, pld / 2 + 56 - s * 30); porch.add(rs); }
  // a bench and a planter on the deck
  const bench = texBox(150, 5, 40, 'plank'); bench.position.set(plw / 2 - 110, 92, -pld / 2 + 40); porch.add(bench); for (const dx of [-60, 60]) { const lg = box(5, 40, 34, P.charcoal); lg.position.set(plw / 2 - 110 + dx, 54, -pld / 2 + 40); porch.add(lg); }
  porch.position.set(px, 0, pz + pld / 2); porch.name = 'porch'; g.add(porch);
  anchors.porch = [px - plw / 2 + 60, 46, pz + pld];
  // ---- figures and trees round the pad
  const f1 = figure({ turn: -.6, h: 175 }); f1.position.set(-680, 0, 760); g.add(f1);
  const f2 = figure({ turn: 2.2, pose: "walk", h: 175 }); f2.position.set(450, 0, 650); g.add(f2);
  for (const [x, z, h, kind, seed] of [[70, -2150, 700, 'round', 2], [1370, -1660, 620, 'round', 5], [-3500, -700, 640, 'round', 3], [-2500, 1900, 520, 'bare', 4], [2900, 300, 480, 'bare', 8], [2500, -700, 540, 'round', 7]]) {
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
  // the truck's route across the sheet (its kingpin's path), drawn as the sheets draw movement: dashes and arrowheads
  S.route = new THREE.CatmullRomCurve3(ROUTE.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal', .5); S.routeLen = S.route.getLength();
  { let best = 0, bd = 1e9; for (let i = 0; i <= 600; i++) { const q = S.route.getPointAt(i / 600), d = Math.hypot(q.x - STOP[0], q.z - STOP[1]); if (d < bd) { bd = d; best = i / 600; } } S.s1 = best * S.routeLen; }
  { const seg = []; for (let i = 0; i < 260; i++) { const a = S.route.getPointAt(.08 + i / 260 * .84), b = S.route.getPointAt(.08 + (i + 1) / 260 * .84); seg.push([a.x, 3, a.z], [b.x, 3, b.z]); }
    g.add(dotted(seg, { col: P.terra, w: 1.1, dash: 34, gap: 30, opacity: .55 }));
    for (const u of [.3, .52, .8]) { const q = S.route.getPointAt(u), d = S.route.getTangentAt(u), h = new THREE.Mesh(new THREE.ConeGeometry(22, 70, 3), mat(P.terra)); h.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); h.position.set(q.x, 5, q.z); h.scale.z = .15; h.userData.noInk = true; h.castShadow = false; g.add(h); } }
  // ---- the kit (showcases/homes/blender/kit.py): the furniture, the crane, the truck
  S.kit = {};
  MODELS.track(new Promise(done => { const model = MODELS.load(ASSETS + 'models/kit.glb', m => {
    m.traverse(o => { if (o.isMesh) { o.userData.kitName = o.material?.name; o.material = kitMat(o.material?.name); o.castShadow = true; o.receiveShadow = true; if (o.material.transparent) { o.castShadow = false; o.userData.noAO = true; } } });
    for (const c of [...m.children]) { S.kit[c.name] = c; c.visible = false; }
    furnish(S);
    if (S.terrace) for (const [name, x, z, turn, sc] of [['planter', -470, 150, 0, 1], ['planter', 480, 150, 0, 1], ['lounge', -300, 120, 2.6, 1], ['side_table', -200, 140, 0, .8], ['plant_small', 380, 110, 0, 1]]) { const o = kitPiece(S, name, sc); if (o) { o.position.set(x, 26, z); o.rotation.y = turn; S.terrace.add(o); } }
    // the planter on the porch
    const pl = kitPiece(S, 'planter'); if (pl) { pl.position.set(px + plw / 2 - 60, 54, pz + 40); g.add(pl); }
    // the tower crane on its own gravel, behind and to the left; a roof cassette on its hook
    const cr = kitPiece(S, 'crane'); if (cr) { ghost(cr, false); cr.position.set(...CRANE.at); cr.rotation.y = CRANE.turn; cr.scale.multiplyScalar(CRANE.s); g.add(cr); }
    // the truck on the approach, a wrapped module on its low bed
    S.truck = truckRig(S); if (S.truck) g.add(S.truck.root);
    done();
  }); model.visible = false; g.add(model); }));
  g.add(stipple(760, 760, { y: .4, dots: 520, seed: 9 }).translateX(CRANE.at[0]).translateZ(CRANE.at[2]));
  // the cassette on the hook: where the jib's trolley hangs (9 m out along the jib), its four slings
  { const hx = CRANE.at[0] + Math.cos(CRANE.turn) * 900 * CRANE.s, hz = CRANE.at[2] - Math.sin(CRANE.turn) * 900 * CRANE.s, hy = 1035 * CRANE.s;
    const cas = new THREE.Group(), rim = box(608, 26, 428, P.charcoal), deck = texBox(578, 2, 398, 'membrane'); deck.position.y = 26; cas.add(rim, deck); cas.position.set(hx, hy - 210, hz); cas.rotation.y = .5; g.add(cas);
    const sl = []; for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const c = Math.cos(.5), sn = Math.sin(.5), lx = sx * 290, lz = sz * 200; sl.push([hx, hy, hz], [hx + lx * c + lz * sn, hy - 182, hz - lx * sn + lz * c]); }
    g.add(solidLines(sl, { col: P.line, w: 1.1, opacity: .9 }));
    g.add(dotted([[hx - 304, 2, hz], [hx + 304, 2, hz], [hx, 2, hz - 214], [hx, 2, hz + 214]], { col: P.line, w: 1, dash: 10, gap: 10, opacity: .5 })); }
  // the dotted lines of the explodes, rewritten as they move
  S.lines = dotted([[0, 0, 0], [0, 1, 0]], { col: P.line, w: 1, dash: 10, gap: 10, opacity: .75 }); S.lines.visible = false; g.add(S.lines);
  return g;
}

// ---- textures, generated once: birch ply panels, planks, the roof membrane, concrete, plaster
const TEX = {};
function tex(kind) {
  if (TEX[kind]) return TEX[kind];
  const N = 512, cv = document.createElement('canvas'); cv.width = cv.height = N; const c = cv.getContext('2d'), r = rng(kind.length * 97 + 3);
  const base = { birch: '#e8d8bc', plank: '#dcc4a0', membrane: '#cfccc5', concrete: '#c8c5be', plaster: '#f1ede5', floor: '#e6d2b0', sage: '#a4ae95', charcoal: '#4b4845' }[kind];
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
  const rim = box(L + 8, 20, W + 8, P.charcoal); roof.add(rim);
  const deck = texBox(L - 22, 2, W - 22, 'membrane'); deck.position.y = 20; roof.add(deck);
  if (m.id === 'bedroom') { const sk = box(120, 14, 90, P.charcoal); sk.position.set(-L * .2, 20, 0); roof.add(sk); const gl = new THREE.Mesh(new THREE.BoxGeometry(104, 2, 74).translate(0, 1, 0), mat('#c9d4d4')); gl.position.set(-L * .2, 34, 0); roof.add(gl); }
  const vent = rod([L * .3, 20, -W * .25], [L * .3, 50, -W * .25], 5, P.charcoal); roof.add(vent);
  roof.position.y = H; o.add(roof); o.userData.roof = roof;
  if (m.id === 'bedroom') S.hlMats.roof = [rim.material = mat(P.charcoal, { own: true })];
  if (m.id === 'living') { const tz = W / 2 - 100, dk = new THREE.Group(); dk.name = 'terrace'; for (let i = 0; i < 8; i++) { const b = texBox(L - 60, 4, 19, 'plank'); b.position.set(0, 22, tz - 76 + i * 21.5); dk.add(b); }
    const rail = new THREE.Mesh(new THREE.BoxGeometry(L - 50, 95, 1.5).translate(0, 47.5, 0), mat('#eef2f1', { transparent: true, opacity: .14, depthWrite: false })); rail.position.set(0, 26, W / 2 - 8); rail.userData.noAO = true; rail.castShadow = false; dk.add(rail); const cap = box(L - 50, 3, 4, P.charcoal); cap.position.set(0, 121, W / 2 - 8); dk.add(cap); for (let i = 0; i <= 4; i++) { const ps = box(3, 95, 3, P.charcoal); ps.position.set(-(L - 50) / 2 + i * (L - 50) / 4, 26, W / 2 - 8); dk.add(ps); }
    roof.add(dk); S.terrace = dk; }
  // a downpipe down the back corner
  const dp = box(8, H + 10, 8, P.charcoal); dp.position.set(L / 2 - 14, 0, -W / 2 - 6); o.add(dp);
  // the room inside
  if (m.room) o.add(roomOf(m.room, L, W));
  return o;
}

// a wall len long and h high along x, its outside facing +z: solid, glass (a glazed front with mullions), window (a
// solid wall with two windows), clad in its module's material; charcoal walls carry vertical ribs
function wall(len, h, kind, own, clad) {
  const g = new THREE.Group();
  if (kind === 'frame') { for (let i = 0; i <= Math.round(len / 270); i++) { const n = Math.round(len / 270), ps = box(7, h, 9, P.birchDeep); ps.position.set(-len / 2 + 3.5 + i * (len - 7) / n, 0, 0); g.add(ps); } const tb = box(len, 9, 9, P.birchDeep); tb.position.y = h - 9; g.add(tb); return g; }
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
  const pane = new THREE.Mesh(new THREE.BoxGeometry(b - a, y1 - y0, 1).translate(0, (y1 - y0) / 2, 0), mat('#eef2f1', { transparent: true, opacity: .1, depthWrite: false }));
  pane.position.set((a + b) / 2, y0, -2); pane.userData.noAO = true; pane.userData.noInk = true; pane.castShadow = false; g.add(pane);
  const fr = (x, y, w, h, d, z) => { const m = box(w, h, d ?? 5, P.charcoal); m.position.set(x, y, z ?? -2); g.add(m); };
  fr((a + b) / 2, y1 - 3.5, b - a, 3.5); fr(a + 1.75, y0, 3.5, y1 - y0); fr(b - 1.75, y0, 3.5, y1 - y0);
  if (y0 > 5) { fr((a + b) / 2, y0, b - a, 3.5); fr((a + b) / 2, y0 - 2.5, b - a + 8, 2.5, T + 7, 3.5); }
  else fr((a + b) / 2, 0, b - a, 2.5, T + 2, 0);
  if (mullions) { const n = Math.max(1, Math.round((b - a) / 280)); for (let i = 1; i < n; i++) fr(a + (b - a) * i / n, y0, 3, y1 - y0); }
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
// the rooms: what is built in (the bath core's partition) here; the furniture from the kit (FURNISH), placed when it loads
function roomOf(room, L, W) {
  const g = new THREE.Group(), y = 26; g.name = 'room';
  if (room === 'kitchen') { const bx = L / 2 - 210; for (const [w, d, x, z] of [[4, W - 40, bx, 0], [100, 4, bx + 160, -30]]) { const pw = texBox(w, 240, d, 'plaster'); pw.position.set(x, y, z); g.add(pw); } }
  g.userData.room = room; return g;
}
// each room's pieces: [piece, x, z, turn (rad), y above the floor, scale]; cm in the module's frame, +z its glazed front
const FURNISH = {
  living: [['rug_living', -250, 30], ['sofa', -250, -118], ['coffee_table', -250, 30, Math.PI / 2], ['lounge', -60, 70, -2.3], ['ottoman', -450, 60, .3], ['side_table', -420, -130], ['vase', -420, -130, 0, 55],
    ['plant_tall', -545, -140], ['pillows', -250, -110, 0, 44, .8],
    ['dining_table', 300, -10], ['dining_chair', 240, -85], ['dining_chair', 300, -85], ['dining_chair', 360, -85], ['dining_chair', 240, 65, Math.PI], ['dining_chair', 300, 65, Math.PI], ['dining_chair', 360, 65, Math.PI],
    ['pendant', 300, -10, 0, 150], ['vase', 300, -10, 0, 75, .7], ['plant_small', 535, 150]],
  kitchen: [['stair', -360, 140], ['kitchen', 130, -160], ['fridge', 330, -158], ['island', 110, 20], ['bar_stool', 50, 95], ['bar_stool', 110, 95], ['bar_stool', 170, 95], ['bath', 560, -140, -Math.PI / 2], ['plant_small', -20, -165, 0, 90, .6]],
  bedroom: [['rug_bed', -210, 10], ['bed', -210, -85], ['side_table', -340, -160, 0, 0, .8], ['side_table', -80, -160, 0, 0, .8], ['vase', -340, -160, 0, 44, .6], ['wardrobe', 340, -160], ['desk', 80, 150, Math.PI], ['dining_chair', 80, 95],
    ['lounge', -440, 90, 2.2], ['plant_tall', 480, 120, 0, 0, .9], ['shelves', -505, -100, Math.PI / 2], ['books', -505, -100, Math.PI / 2, 100, .6]],
};
// the kit's materials by name, in the look's matte colours
const KIT = { cab: '#f7f5f0', chassis: '#8f8b84', tank: '#dedbd4', tyre: '#6b6761', rim: '#e9e6df', trailer: '#b9b5ad', deck: '#e0ceaf', tint: '#a9b4b5', board: '#f1ece1', beacon: '#d9a658', linen: '#e6dfd2', sand: P.sand, white: P.white, birch: P.birch, oak: '#b99670', walnut: '#8a6a4c', charcoal: P.charcoal, steel: '#a3a29d', concrete: P.concrete, sage: P.sage, foliage: P.foliageDeep, terra: P.terra, rubber: '#33312f', black: '#2f2e2c', cream: '#ebe5d8' };
function kitMat(name) {
  const n = String(name || '').replace(/\.\d+$/, '');
  if (n === 'glass') return mat('#d4dcdc', { transparent: true, opacity: .3, depthWrite: false });
  if (n === 'lamp') return shared('kit-lamp', () => glowMat('#fff0d2', .55));
  return mat(KIT[n] ?? P.clay, { rough: .95 });
}
// a piece of the kit, as a fresh copy (its meshes shared), in cm
const GHOST = { glass: '#e3e8e7', rubber: '#8d8982', charcoal: '#bdb8ae', steel: '#f1eee7', concrete: '#e9e5dc', terra: P.terra, oak: '#e6d9c2', lamp: '#f6f1e6', white: '#f8f6f1' };
function ghost(o, cast) { o.traverse(m => { if (m.isMesh) { const n = String(m.userData.kitName || '').replace(/\.\d+$/, ''); m.material = mat(GHOST[n] ?? '#f4f1ea', { rough: 1 }); m.castShadow = !!cast; if (!cast) { m.userData.noShadow = true; m.customDepthMaterial = null; } } }); return o; }
function kitPiece(S, name, scale) {
  const src = S.kit[name]; if (!src) return null;
  const o = src.clone(true); o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(100 * (scale ?? 1)); o.visible = true; return o;
}
function furnish(S) {
  for (const [id, m] of Object.entries(S.mods)) {
    const room = m.children.find(c => c.name === 'room'); if (!room) continue;
    for (const [name, x, z, turn, yy, sc] of FURNISH[room.userData.room] ?? []) { const o = kitPiece(S, name, sc); if (!o) continue; o.position.set(x, 26 + (yy ?? 0), z); o.rotation.y = turn ?? 0; room.add(o); }
  }
}


// ---- the truck: tractor and trailer coupled at the kingpin, every wheel its own, the sprung bodies apart from the axles
function truckRig(S) {
  if (!S.kit.truck_chassis) return null;
  const root = new THREE.Group(); root.name = 'truck';
  const tractor = new THREE.Group(), body = new THREE.Group(), cab = new THREE.Group(), trailer = new THREE.Group(), tbody = new THREE.Group(), wheels = [];
  const piece = (name) => { const o = kitPiece(S, name); o.traverse(m => { if (m.isMesh && /^(beacon)/.test(m.userData.kitName || '')) (S.beacons ??= []).push(m); }); return o; };
  const wheel = (parent, name, x, track, r, steer) => { for (const sz of [1, -1]) { const hold = new THREE.Group(), spin = piece(name); hold.position.set(x, r, sz * track); hold.rotation.y = sz > 0 ? 0 : Math.PI; hold.add(spin); parent.add(hold); wheels.push({ hold, spin, r, sz, steer: !!steer }); } };
  body.add(piece('truck_chassis'));
  const cp = new THREE.Group(); cp.position.set(TD.cabPivot[0], TD.cabPivot[1], 0); cab.position.set(-TD.cabPivot[0], -TD.cabPivot[1], 0); cab.add(piece('truck_cab')); cp.add(cab); body.add(cp);
  tractor.add(body); wheel(tractor, 'wheel_steer', TD.steer.x, TD.steer.z, TD.steer.r, true); for (const x of TD.drive.x) wheel(tractor, 'wheel_drive', x, TD.drive.z, TD.drive.r);
  // the trailer's body turns on its bogie: the page pitches it there so its neck rides the fifth wheel
  const bp = new THREE.Group(); bp.position.set(TD.bogie, 0, 0); tbody.position.set(-TD.bogie, 0, 0); tbody.add(piece('truck_trailer'));
  const load = moduleOf({ id: 'load', size: [1080, 300, 420], clad: 'sage', front: 'window', back: 'solid', left: 'solid', right: 'solid' }, { hlMats: {}, layers: {} }); load.position.set(-975, TD.deck, 0); tbody.add(load);
  for (const x of [-1400, -975, -550]) { const strap = box(5, 334, 434, P.terra); strap.position.set(x, TD.deck - 2, 0); tbody.add(strap); }
  bp.add(tbody); trailer.add(bp); for (const x of TD.trail.x) wheel(trailer, 'wheel_trailer', x, TD.trail.z, TD.trail.r);
  root.add(tractor, trailer);
  return { root, tractor, body, cp, trailer, bp, wheels, load };
}
// an underdamped spring's answer to a step, 0 → 1 with its overshoot (z damping, w rad/s)
const stepR = (t, z, w) => t <= 0 ? 0 : 1 - Math.exp(-z * t) * (Math.cos(w * t) + z / w * Math.sin(w * t));
// the road's unevenness under a wheel at s (cm): two slow waves
const bump = (s) => .7 * Math.sin(s / 170) + .45 * Math.sin(s / 61 + 1.3);
function driveTruck(S, u) {
  const R = S.truck; if (!R) return;
  // (the player eases a move between its keys by a smoothstep: undone here, so t runs in true seconds)
  const lin = .5 - Math.sin(Math.asin(1 - 2 * clamp01(u)) / 3), t = lin * CYCLE, S1 = S.s1, S2 = S.routeLen - S1, tb = T_IN - T_BRAKE, v0 = S1 / (tb + T_BRAKE / 2), dec = v0 / T_BRAKE;
  const tGo = T_IN + T_HOLD, T_OUT = CYCLE - tGo, acc = S2 / (T_ACC * T_ACC / 2 + T_ACC * (T_OUT - T_ACC));
  // where it is and how fast: cruise in, brake at a steady rate, stand, pull away at a steady rate, cruise out
  let s, v;
  if (t < tb) { s = v0 * t; v = v0; }
  else if (t < T_IN) { const q = t - tb; s = v0 * tb + v0 * q - dec * q * q / 2; v = v0 - dec * q; }
  else if (t < tGo) { s = S1; v = 0; }
  else { const q = t - tGo; if (q < T_ACC) { s = S1 + acc * q * q / 2; v = acc * q; } else { s = S1 + acc * T_ACC * T_ACC / 2 + acc * T_ACC * (q - T_ACC); v = acc * T_ACC; } }
  // the bodies' answer to each change of pace (cm/s²): the chassis stiff, the cab on its own softer mounts
  const steps = [[tb, -dec], [T_IN, dec], [tGo, acc], [tGo + T_ACC, -acc]];
  let aCh = 0, aCab = 0; for (const [t0, da] of steps) { aCh += da * stepR(t - t0, 3.4, 9); aCab += da * stepR(t - t0, 2.1, 6.2); }
  const L = S.routeLen, at = (d) => S.route.getPointAt(clamp01((s + d) / L)), k = at(0), ahead = at(TD.steer.x), tail = at(TD.bogie);
  const head = Math.atan2(-(ahead.z - k.z), ahead.x - k.x), tHead = Math.atan2(-(k.z - tail.z), k.x - tail.x);
  R.tractor.position.set(k.x, 0, k.z); R.tractor.rotation.y = head; R.trailer.position.set(k.x, 0, k.z); R.trailer.rotation.y = tHead;
  // the front wheels turn into the bend (the path's turn over the wheelbase)
  const far = at(TD.steer.x * 2), steer = Math.atan2(-(far.z - ahead.z), far.x - ahead.x) - head;
  const live = Math.min(1, v / 300), hF = bump(s + TD.steer.x) * live, hR = bump(s - 40) * live, hT = bump(s + TD.bogie) * live;
  const idle = v < 1 ? .1 * Math.sin(t * 58) : 0;
  // the chassis: its ends ride the road, it noses down under braking and squats pulling away
  const kCh = .5 / 240 * Math.PI / 180, kCab = 1.5 / 240 * Math.PI / 180;
  R.body.position.y = (hF + hR) / 2; R.body.rotation.z = (hF - hR) / (TD.steer.x + 40) + kCh * aCh;
  R.cp.rotation.z = kCab * (aCab - aCh * .3); R.cp.position.y = TD.cabPivot[1] + idle;
  // lean in the bends: the cab most, the load a little
  const lat = v * v * Math.sin(steer) / TD.steer.x, roll = clamp01(Math.abs(lat) / 400) * Math.sign(lat) * .02;
  R.cp.rotation.x = roll; R.bp.rotation.x = roll * .5;
  // the trailer: its neck follows the fifth wheel's rise and fall, its tail the road under the bogie
  const neckY = R.body.position.y + (0 - (TD.steer.x - 40) / 2) * 0 + kCh * aCh * -30;
  R.bp.position.y = hT; R.bp.rotation.z = (neckY - hT) / -TD.bogie;
  for (const w of R.wheels) { w.spin.rotation.z = -w.sz * s / w.r; if (w.steer) w.hold.rotation.y = (w.sz > 0 ? 0 : Math.PI) + steer; }
  // the beacons turn while it moves
  for (const b of S.beacons ?? []) { b.material = v > 5 && Math.sin(t * 9) > 0 ? S.beaconOn ??= glowMat('#f2a23a', 1.6) : S.beaconOff ??= mat('#d9a658'); }
  S.truckAt = [k.x - Math.cos(tHead) * 975, TD.deck + 330, k.z + Math.sin(tHead) * 975];
}

function update(g, p, ch) {
  const S = g.userData.state, anchors = g.userData.anchors; if (!S) return;
  driveTruck(S, ch.drive ?? .4);
  const e = eio(clamp01(ch.explode ?? 0)), k = eio(clamp01(ch.layers ?? 0)), hl = Math.round(ch.hl ?? 0);
  const up = S.mods.bedroom, back = S.mods.kitchen, liv = S.mods.living;
  // House Explode: the upper module lifts, its roof lifts more, the back module slides away
  const e1 = eio(clamp01((ch.explode ?? 0) * 2)), e2 = eio(clamp01((ch.explode ?? 0) * 2 - 1));
  up.position.y = 330 + e1 * 90 + e2 * 230; up.userData.roof.position.y = 300 + e1 * 230 + k * 60;
  back.position.z = -210 - e2 * 260; if (back.userData.plinth) back.userData.plinth.position.z = back.position.z;
  liv.userData.roof.position.y = 300 + e2 * 150; back.userData.roof.position.y = 300 + e2 * 120;
  // Assembly Explode: the end wall's layers out along the wall's outside (+x of the house)
  const out = { frame: 0, utilities: 210, insulation: 420, cladding: 630 };
  for (const [name, o] of Object.entries(S.layers)) o.position.z = o.userData.z0 + k * out[name];
  // the hovered label's piece warms terracotta
  const which = { 1: 'cladding', 2: 'insulation', 3: 'utilities', 4: 'frame', 5: 'roof', 6: 'living', 7: 'kitchen', 8: 'bedroom' }[hl];
  for (const [name, list] of Object.entries(S.hlMats)) for (const m of list) { if (!m) continue; m.emissive.set(name === which ? P.terra : '#000000'); m.emissiveIntensity = name === which ? .35 : 0; }
  // the dotted lines from where each piece sat to where it is
  const key = `${(ch.explode ?? 0).toFixed(3)}|${k.toFixed(3)}`;
  if (key !== S.last) {
    S.last = key; const seg = [], ub = [170, 0], [UL, , UW] = D.modules[2].size;
    if (up.position.y > 332) for (const [x, z] of [[-UL / 2, -UW / 2], [UL / 2, -UW / 2], [UL / 2, UW / 2], [-UL / 2, UW / 2]]) seg.push([ub[0] + x, 330, z], [ub[0] + x, up.position.y, z]);
    if (e2 > .01) {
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
  anchors['roof-r'] = [170 + 540, yU + up.userData.roof.position.y + 10, -214]; anchors['bedroom-r'] = [170 + 546, yU + 230, -100];
  anchors.living = [600, 120, 420];
  anchors.crane = [CRANE.at[0], 1900 * CRANE.s, CRANE.at[2]];
  anchors.truck = S.truckAt ?? [STOP[0] - 900, 446, STOP[1] + 200];
  anchors.kitchen = [600, 200, back.position.z - 100];
}
