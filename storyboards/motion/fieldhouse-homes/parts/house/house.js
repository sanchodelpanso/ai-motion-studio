// Fieldhouse Homes, the look pilot (showcases/homes/PLAN.md, phase 1): one family house of three modules on its pad,
// cut out of the contour lines, after refs/sheet-b-one-drawing. Built from data (D.modules): each module from the same
// kit (floor cassette, corner frame, walls with their openings, roof cassette, furniture), so every later stage can
// draw any home. In cm; the house stands centred on the origin, its front (+z) to the camera's left.
// Channels: explode (House Explode: the upper module lifts, its roof lifts more, the back module slides away, dotted
// lines from where each sat), layers (Assembly Explode: the upper module's end wall comes apart outward along +x,
// utilities → insulation → cladding, its roof up), hl (the hovered label's piece: 1 cladding, 2 insulation, 3 utilities,
// 4 frame, 5 roof, 6 living, 7 kitchen, 8 bedroom).
// Anchors: cladding, insulation, utilities, frame, roof, living, kitchen, bedroom, porch, pad, dim-len, dim-h.
const D = /*D*/{"pad":[1800,1600],"modules":[{"id":"living","at":[0,0,210],"size":[1200,300,420],"clad":"birch","front":"glass","back":"none","left":"solid","right":"window","room":"living"},{"id":"kitchen","at":[0,0,-210],"size":[1200,300,420],"clad":"charcoal","front":"none","back":"window","left":"window","right":"solid","room":"kitchen"},{"id":"bedroom","at":[170,300,0],"size":[1080,300,420],"clad":"sage","front":"glass","back":"window","left":"solid","right":"layers","room":"bedroom"}],"porch":{"at":[-330,0,520],"size":[480,180]}}/*/D*/;
const T = 16; // a wall's thickness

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
  // ---- the porch: a birch deck and two steps in front of the living module
  const porch = new THREE.Group(), [px, , pz] = D.porch.at, [plw, pld] = D.porch.size;
  for (let i = 0; i < 9; i++) { const b = box(plw, 6, pld / 9 - 2, P.birch); b.position.set(0, 40, -pld / 2 + (i + .5) * pld / 9); porch.add(b); }
  const under = box(plw - 20, 40, pld - 20, P.birchDeep); porch.add(under);
  for (let s = 0; s < 2; s++) { const st = box(160, 14, 34, P.birch); st.position.set(-plw / 2 + 120, s * 16 + (s ? 0 : 0), pld / 2 + 34 - s * 30); st.position.y = s ? 18 : 2; porch.add(st); }
  porch.position.set(px, 0, pz + pld / 2); porch.name = 'porch'; g.add(porch);
  anchors.porch = [px - plw / 2 + 60, 46, pz + pld];
  // ---- figures and trees round the pad
  const f1 = figure({ turn: -.6, h: 130 }); f1.position.set(-680, 0, 760); g.add(f1);
  const f2 = figure({ turn: 2.2, pose: 'walk', h: 130 }); f2.position.set(450, 0, 650); g.add(f2);
  for (const [x, z, h, kind, seed] of [[-1700, -1400, 700, 'round', 2], [-2100, 300, 600, 'round', 5], [-1600, 1300, 540, 'bare', 3], [1500, -1500, 760, 'round', 4], [-300, -1700, 640, 'round', 11], [1900, 1500, 480, 'bare', 6]]) {
    const t = inkTree({ h, kind, seed }); t.position.set(x, 0, z); g.add(t);
  }
  // ---- the drafting marks: a dimension along the front, one up the side, a dashed approach path with its arrow
  const terra = { col: P.terra, w: 1.1, opacity: .95 };
  const L = 1200, zf = 420 + 520, y0 = 2;
  g.add(solidLines([[-L / 2, y0, zf], [L / 2, y0, zf], [-L / 2, y0, 420 + 40], [-L / 2, y0, zf + 60], [L / 2, y0, 420 + 40], [L / 2, y0, zf + 60], ...slash(-L / 2, y0, zf), ...slash(L / 2, y0, zf)], terra));
  anchors['dim-len'] = [0, y0, zf];
  const xs = 170 + 540 + 300, zs = -210;
  g.add(solidLines([[xs, 0, zs], [xs, 600, zs], [xs - 40, 0, zs], [xs + 60, 0, zs], [xs - 40, 300, zs], [xs + 60, 300, zs], [xs - 40, 600, zs], [xs + 60, 600, zs]], terra));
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
  // floor cassette and ceiling: birch ply edge, a pale floor
  const floor = box(L, 24, W, P.birchDeep); o.add(floor);
  const top = box(L - 2 * T, 2, W - 2 * T, P.sand); top.position.y = 24; o.add(top);
  // the frame: four corner posts
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const post = box(T, H - 24, T, P.birchDeep); post.position.set(x * (L - T) / 2, 24, z * (W - T) / 2); o.add(post); }
  // the walls
  const sides = { front: [0, W / 2 - T / 2, 0, L], back: [0, -W / 2 + T / 2, Math.PI, L], left: [-L / 2 + T / 2, 0, -Math.PI / 2, W], right: [L / 2 - T / 2, 0, Math.PI / 2, W] };
  for (const [side, [x, z, ry, len]] of Object.entries(sides)) {
    const kind = m[side]; if (!kind || kind === 'none') continue;
    const w = kind === 'layers' ? layeredWall(len - 2 * T, H - 24, S, m.id) : wall(len - 2 * T, H - 24, kind, own, m.clad === 'charcoal');
    w.position.set(x, 24, z); w.rotation.y = ry; w.name = `${m.id}-${side}`; o.add(w);
  }
  // the roof cassette: a concrete-grey top inside a charcoal rim
  const roof = new THREE.Group(); roof.name = `${m.id}-roof`;
  const rim = box(L + 8, 26, W + 8, P.charcoal); roof.add(rim);
  const deck = box(L - 30, 2, W - 30, P.concrete); deck.position.y = 26; roof.add(deck);
  roof.position.y = H; o.add(roof); o.userData.roof = roof;
  if (m.id === 'bedroom') S.hlMats.roof = [rim.material = mat(P.charcoal, { own: true })];
  // the room inside
  o.add(roomOf(m.room, L, W));
  return o;
}

// a wall len long and h high along x, its outside facing +z: solid, glass (a glazed front with mullions), window (a
// solid wall with two windows), clad in its module's material; charcoal walls carry vertical ribs
function wall(len, h, kind, own, ribs) {
  const g = new THREE.Group();
  const open = kind === 'glass' ? [[-len / 2 + 30, len / 2 - 30, 20, h - 30]] : kind === 'window' ? (len > 600 ? [[-len * .32, -len * .08, 80, h - 50], [len * .12, len * .36, 80, h - 50]] : [[-len * .22, len * .22, 90, h - 50]]) : [];
  // the solid parts: piers between openings, sills under, headers over
  let u = -len / 2;
  const piece = (u0, u1, y0, y1) => { if (u1 - u0 < 1 || y1 - y0 < 1) return; const b = new THREE.Mesh(new THREE.BoxGeometry(u1 - u0, y1 - y0, T).translate(0, (y1 - y0) / 2, 0), own); b.castShadow = b.receiveShadow = true; b.position.set((u0 + u1) / 2, y0, 0); g.add(b); };
  for (const [a, b, y0, y1] of open) { piece(u, a, 0, h); piece(a, b, 0, y0); piece(a, b, y1, h); u = b; addGlass(g, a, b, y0, y1, kind === 'glass'); }
  piece(u, len / 2, 0, h);
  if (ribs) {
    const n = Math.floor(len / 16), geo = shared('rib', () => new THREE.BoxGeometry(4, 1, 3).translate(0, .5, 0)), inst = new THREE.InstancedMesh(geo, mat(P.charcoalDeep), n);
    const M = new THREE.Matrix4(); let k = 0;
    for (let i = 0; i < n; i++) { const x = -len / 2 + 8 + i * 16; if (open.some(([a, b]) => x > a - 4 && x < b + 4)) continue; M.makeScale(1, h, 1).setPosition(x, 0, T / 2 + 1.5); inst.setMatrixAt(k++, M); }
    inst.count = k; inst.castShadow = true; inst.receiveShadow = true; g.add(inst);
  }
  return g;
}
function addGlass(g, a, b, y0, y1, mullions) {
  const pane = new THREE.Mesh(new THREE.BoxGeometry(b - a, y1 - y0, 2).translate(0, (y1 - y0) / 2, 0), mat(P.glass, { transparent: true, opacity: .28, depthWrite: false }));
  pane.position.set((a + b) / 2, y0, 0); pane.userData.noAO = true; g.add(pane);
  const fr = (x, y, w, h) => { const m = box(w, h, T + 2, P.charcoal); m.position.set(x, y, 0); g.add(m); };
  fr((a + b) / 2, y0 - 4, b - a, 5); fr((a + b) / 2, y1 - 1, b - a, 5); fr(a + 2.5, y0, 5, y1 - y0); fr(b - 2.5, y0, 5, y1 - y0);
  if (mullions) { const n = Math.max(1, Math.round((b - a) / 280)); for (let i = 1; i < n; i++) fr(a + (b - a) * i / n, y0, 5, y1 - y0); }
}
// the bedroom's end wall as its layers, inside to out (along +z of the wall): frame (studs), utilities (a service
// board with its runs), insulation, cladding; each its own group that Assembly Explode moves
function layeredWall(len, h, S, id) {
  const g = new THREE.Group();
  const frame = new THREE.Group(); frame.name = 'frame';
  for (let i = 0; i <= 6; i++) { const s = box(5, h, 12, P.birch); s.position.set(-len / 2 + 2.5 + i * (len - 5) / 6, 0, 0); frame.add(s); }
  for (const y of [0, h - 5]) { const r = box(len, 5, 12, P.birch); r.position.y = y; frame.add(r); }
  const util = new THREE.Group(); util.name = 'utilities';
  const board = new THREE.Group(); for (const y of [0, h - 4]) { const r = box(len, 4, 4, P.birch); r.position.y = y; board.add(r); } for (const x of [-len / 2 + 2, len / 2 - 2]) { const st = box(4, h, 4, P.birch); st.position.x = x; board.add(st); } util.add(board);
  const pipe = (pts, r, col) => { const t = tube(pts.map(([x, y]) => [x, y, 4]), r, col, { seg: 40 }); util.add(t); };
  pipe([[-len * .38, 10], [-len * .38, h * .55], [len * .1, h * .55], [len * .1, h - 20]], 3, '#c08a5a');
  pipe([[-len * .3, 10], [-len * .3, h * .45], [len * .32, h * .45], [len * .32, h * .7]], 2.2, P.white);
  pipe([[len * .38, 10], [len * .38, h * .3]], 2.6, P.inkSoft);
  const ins = new THREE.Group(); ins.name = 'insulation'; const speck = (() => { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256; const x = cv.getContext('2d'), rr = rng(5); x.fillStyle = P.insulation; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 2200; i++) { x.fillStyle = rr() < .5 ? 'rgba(150,120,50,.35)' : 'rgba(255,245,200,.45)'; x.fillRect(rr() * 256, rr() * 256, 1.6, 1.6); } const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const wool = box(len, h, 12, P.insulation); wool.material = new THREE.MeshStandardMaterial({ color: '#ffffff', map: speck, roughness: 1 }); ins.add(wool);
  const clad = new THREE.Group(); clad.name = 'cladding'; const cmat = mat(P.sage, { own: true });
  for (let i = 0; i < 12; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(len / 12 - 1.2, h, 3).translate(0, h / 2, 0), cmat); b.castShadow = b.receiveShadow = true; b.position.x = -len / 2 + (i + .5) * len / 12; clad.add(b); }
  S.hlMats.cladding = [cmat]; S.hlMats.insulation = [wool.material]; S.hlMats.utilities = [];
  S.hlMats.frame = []; frame.traverse(o => { if (o.isMesh) { o.material = S.hlMats.frame[0] ?? mat(P.birch, { own: true }); S.hlMats.frame[0] = o.material; } });
  const z0 = { frame: -T / 2 + 6, utilities: T / 2 + 1, insulation: T / 2 + 9, cladding: T / 2 + 17 };
  for (const [k, o] of Object.entries({ frame, utilities: util, insulation: ins, cladding: clad })) { o.position.z = z0[k]; o.userData.z0 = z0[k]; g.add(o); S.layers[k] = o; }
  return g;
}
// the room: a few pieces of furniture, simple blocks
function roomOf(room, L, W) {
  const g = new THREE.Group(), y = 26, put = (w, h, d, col, x, z, yy) => { const b = box(w, h, d, col); b.position.set(x, y + (yy ?? 0), z); g.add(b); return b; };
  if (room === 'living') { put(240, 40, 90, P.sand, -220, -90); put(240, 30, 18, P.sand, -220, -140, 40); put(260, 2, 180, P.white, -220, 20); put(110, 38, 70, P.birch, -220, 40); put(180, 74, 90, P.birch, 280, -40); for (const dx of [-60, 60]) put(44, 46, 44, P.charcoal, 280 + dx, 40); }
  if (room === 'kitchen') { put(L * .55, 90, 62, P.white, -L * .12, -W / 2 + 50); put(L * .55, 4, 66, P.concrete, -L * .12, -W / 2 + 50, 90); put(200, 90, 90, P.birch, 50, 30); put(120, 210, 62, P.white, L / 2 - 120, -W / 2 + 50); }
  if (room === 'bedroom') { put(200, 40, 160, P.birch, -170, -40); put(200, 16, 150, P.white, -170, -40, 40); put(40, 16, 150, P.sand, -255, -40, 56); put(60, 50, 40, P.birch, -40, -110); put(160, 220, 60, P.birchDeep, 260, -W / 2 + 50); }
  return g;
}

function update(g, p, ch) {
  const S = g.userData.state, anchors = g.userData.anchors; if (!S) return;
  const e = eio(clamp01(ch.explode ?? 0)), k = eio(clamp01(ch.layers ?? 0)), hl = Math.round(ch.hl ?? 0);
  const up = S.mods.bedroom, back = S.mods.kitchen, liv = S.mods.living;
  // House Explode: the upper module lifts, its roof lifts more, the back module slides away
  up.position.y = 300 + e * 300; up.userData.roof.position.y = 300 + e * 190 + k * 160;
  back.position.z = -210 - e * 260;
  liv.userData.roof.position.y = 300 + e * 0;
  // Assembly Explode: the end wall's layers out along the wall's outside (+x of the house)
  const out = { frame: 0, utilities: 120, insulation: 240, cladding: 360 };
  for (const [name, o] of Object.entries(S.layers)) o.position.z = o.userData.z0 + k * out[name];
  // the hovered label's piece warms terracotta
  const which = { 1: 'cladding', 2: 'insulation', 3: 'utilities', 4: 'frame', 5: 'roof', 6: 'living', 7: 'kitchen', 8: 'bedroom' }[hl];
  for (const [name, list] of Object.entries(S.hlMats)) for (const m of list) { if (!m) continue; m.emissive.set(name === which ? P.terra : '#000000'); m.emissiveIntensity = name === which ? .35 : 0; }
  // the dotted lines from where each piece sat to where it is
  const key = `${e.toFixed(3)}|${k.toFixed(3)}`;
  if (key !== S.last) {
    S.last = key; const seg = [], ub = [170, 0], [UL, , UW] = D.modules[2].size;
    if (e > .01) {
      for (const [x, z] of [[-UL / 2, -UW / 2], [UL / 2, -UW / 2], [UL / 2, UW / 2], [-UL / 2, UW / 2]]) seg.push([ub[0] + x, 300, z], [ub[0] + x, up.position.y, z]);
      for (const [x, z] of [[-600, -420], [600, -420]]) seg.push([x, 2, z], [x, 2, back.position.z - 210]);
    }
    const ry = up.position.y + 300, rt = up.position.y + up.userData.roof.position.y;
    if (rt - ry > 6) for (const [x, z] of [[-UL / 2, -UW / 2], [UL / 2, -UW / 2], [UL / 2, UW / 2], [-UL / 2, UW / 2]]) seg.push([ub[0] + x, ry, z], [ub[0] + x, rt, z]);
    if (k > .01) { const xe = 170 + UL / 2; for (const [y, z] of [[24, -UW / 2 + T], [300, -UW / 2 + T], [300, UW / 2 - T]]) seg.push([xe, up.position.y + y, z], [xe + k * 360 + 20, up.position.y + y, z]); }
    S.lines.visible = seg.length > 0;
    if (seg.length) { S.lines.geometry.dispose(); S.lines.geometry = new LINES.LineSegmentsGeometry(); S.lines.geometry.setPositions(seg.flat(2)); S.lines.computeLineDistances(); }
  }
  // anchors (world): the layers at their top front corner as they stand now; the modules at their front top
  const xe = 170 + 540, yU = up.position.y;
  for (const [name, dz] of Object.entries(out)) anchors[name] = [xe + S.layers[name].position.z - (S.layers[name].userData.z0 ?? 0) + 18, yU + 300, -170];
  anchors.roof = [170 - 540, yU + up.userData.roof.position.y + 14, 214];
  anchors.bedroom = [170 - 540, yU + 180, 210];
  anchors.living = [-600, 150, 420];
  anchors.kitchen = [600, 200, back.position.z - 100];
}
