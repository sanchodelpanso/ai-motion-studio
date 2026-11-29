// ==== 02 BUILD (showcases/homes/PLAN.md; refs/sheet-a's second panel): the factory, its hall drawn as a cutaway
// (columns, the back wall and its clerestory in hairline, no roof), five stations along the floor: 01 floor chassis →
// 02 wall cassettes → 03 services → 04 cladding (the client's own) → 05 wrapped for the road; a gantry lifting a wall
// panel; past the line, the yard: the client's home wrapped, one load a module. The modules on the line are the client's
// (their lengths and rooms in turn). The line steps on by itself while the whole line is in view; a station's view
// (bay) holds it and lights that bay. The X-ray (xray) peels every module back: finished → its timber frame → its
// frame with the services and the insulation in it. A sample wall stands at the hall's end for the close-up: frame,
// services, insulation, cladding, pulled apart with the X-ray (layers).
// In cm; the drawing lies at LAYOUT.build on the sheet.
// Channels: preset, clad, roof (the client's home), xray (0 finished, .5 framing, 1 services and insulation), bay (0 the
// whole line, k/5 station k held and lit), layers (the sample wall: whole → apart), hl (11-14 a layer), clock.
// Anchors: st-1 … st-5 (each station's mark), yard, frame, utilities, insulation, cladding, wall-pin.
const O = LAYOUT.panels.build;
const LINE = { x: 0, z0: 1350, step: 660 };              // station 1 at z0, the next ones along -z
const NAMES = ['Floor', 'Walls', 'Services', 'Cladding', 'Wrapped'];
const WALL = [2350, 0, -350];                             // the sample wall: where it stands, apart from the line (its face toward +x)
const YARD = [1900, 0, -2350];                            // the yard's first load (more follow along -z)
const ML = 1200, MW = 420;

function build(p) {
  const root = new THREE.Group(), g = new THREE.Group(), A = {}, S = { bays: [], key: '', lastW: -1, last: '' };
  root.userData.anchors = A; root.userData.state = S; g.position.set(O[0], 0, O[1]); root.add(g); S.g = g; stageOf(g, O[0], O[1]);
  const zOf = (u) => LINE.z0 - u * LINE.step;
  g.add(groundOf({ pads: [[WALL[0] + 145, WALL[2], 610, 460, 4]], hills: [[-2400, -2900, 2000, 4], [2800, 2800, 2200, 4.5], [-800, 3600, 1400, 3]], step: .22 }));
  // ---- the floor: a polished slab under the hall, a painted lane along the line, a lit bay's square on it
  const slab = texBox(2600, 14, 4700, 'slab'); slab.position.set(-50, 0, -650); slab.castShadow = false; g.add(slab);
  const lane = []; for (const x of [-ML / 2 - 70, ML / 2 + 70]) lane.push([x, 15, LINE.z0 + 420], [x, 15, zOf(4) - 420]);
  g.add(solidLines(lane, { col: P.terra, w: 1, opacity: .55 }));
  // (each bay's edges across the lane, as a floor's painted lines)
  { const seg = []; for (let i = 0; i <= 5; i++) { const z = zOf(i - .5); seg.push([-ML / 2 - 70, 15, z], [ML / 2 + 70, 15, z]); } g.add(solidLines(seg, { col: P.terra, w: .8, opacity: .3 })); }
  S.bayMark = new THREE.Group(); g.add(S.bayMark);
  { const hatch = FH.bayHatch ??= (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d'); c.strokeStyle = 'rgba(155,74,51,.55)'; c.lineWidth = 2; for (let k = -64; k < 128; k += 16) { c.beginPath(); c.moveTo(k, 64); c.lineTo(k + 64, 0); c.stroke(); } const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(26, 12); t.colorSpace = THREE.SRGBColorSpace; return t; })();
    const m = new THREE.Mesh(new THREE.PlaneGeometry(ML + 140, LINE.step - 20).rotateX(-Math.PI / 2), FH.bayFill2 ??= new THREE.MeshBasicMaterial({ map: hatch, transparent: true, depthWrite: false, toneMapped: false })); m.position.y = 15.5; m.userData.noInk = true; m.userData.flat = true; m.renderOrder = -1; S.bayMark.add(m);
    const e = solidLines([[-ML / 2 - 70, 16, -LINE.step / 2 + 10], [ML / 2 + 70, 16, -LINE.step / 2 + 10], [ML / 2 + 70, 16, LINE.step / 2 - 10], [-ML / 2 - 70, 16, LINE.step / 2 - 10], [-ML / 2 - 70, 16, -LINE.step / 2 + 10], [-ML / 2 - 70, 16, LINE.step / 2 - 10], [ML / 2 + 70, 16, -LINE.step / 2 + 10], [ML / 2 + 70, 16, LINE.step / 2 - 10]], { col: P.terra, w: 1.6, opacity: 1 }); S.bayMark.add(e); }
  S.bayMark.visible = false;
  // the line's arrow along the floor, out to the yard
  { const a = [ML / 2 + 90, 16, LINE.z0 + 300], b = [ML / 2 + 90, 16, zOf(4) - 500]; g.add(solidLines([a, b], { col: P.terra, w: 1.4, opacity: .9 })); g.add(arrowHead([b[0], 17, b[2]], [0, -1], P.terra, 1.2)); }
  // ---- the hall as a cutaway: the back wall (along the line's far side) and the end wall in hairline, columns, a
  // clerestory, roof trusses dotted overhead
  {
    const x0 = -1350, x1 = 1250, z0 = 2050, z1 = -3000, hgt = 900, ink = [], faint = [];
    for (let z = z0; z >= z1 - 1; z -= 1260) { ink.push([x0, 14, z], [x0, hgt, z]); faint.push([x0, hgt, z], [x1, hgt, z]); }
    for (let x = x0; x <= x1 + 1; x += 650) ink.push([x, 14, z1], [x, hgt, z1]);
    ink.push([x0, hgt, z0], [x0, hgt, z1], [x0, hgt, z1], [x1, hgt, z1], [x0, 14, z0], [x0, 14, z1], [x0, 14, z1], [x1, 14, z1]);
    for (let z = z0 - 160; z > z1 + 200; z -= 630) { const y0 = hgt - 260, y1 = hgt - 90; ink.push([x0, y0, z], [x0, y0, z - 420], [x0, y1, z], [x0, y1, z - 420], [x0, y0, z], [x0, y1, z], [x0, y0, z - 420], [x0, y1, z - 420]); }
    g.add(solidLines(ink, { col: P.line, w: .9, opacity: .5 }));
    g.add(dotted(faint, { col: P.line, w: .8, dash: 16, gap: 14, opacity: .35 }));
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(z0 - z1, hgt - 14), FH.hallWall ??= new THREE.MeshBasicMaterial({ color: '#e9e5dd', transparent: true, opacity: .55, depthWrite: false, toneMapped: false }));
    wall.rotation.y = Math.PI / 2; wall.position.set(x0 - 2, (hgt + 14) / 2, (z0 + z1) / 2); wall.userData.noInk = true; wall.userData.flat = true; wall.renderOrder = -2; g.add(wall);
  }
  // ---- the bays: each holds a module in its state, in each of the X-ray's three ways (built when the home changes)
  for (let s = 0; s < 6; s++) { const b = new THREE.Group(); g.add(b); S.bays.push(b); }
  S.yard = new THREE.Group(); g.add(S.yard);
  // ---- the gantry over the walls station: two portals on rails, a beam, its hoist, a wall panel on the hook
  {
    const gm = FH.gantry ??= mat('#e8e4dc'), gz = zOf(1), gw = new THREE.Group();
    for (const dz of [-380, 380]) { for (const x of [-860, 860]) { const lg = pbox(22, 760, 22, gm); lg.position.set(x, 14, gz + dz); gw.add(lg); } const bm = pbox(1760, 34, 26, gm); bm.position.set(0, 760, gz + dz); gw.add(bm); }
    for (const x of [-860, 860]) { const r = pbox(22, 22, 820, gm); r.position.set(x, 786, gz); gw.add(r); }
    mergeStatic(gw); g.add(gw);
    const hoist = new THREE.Group(); const tr = pbox(120, 40, 820, FH.rimMat ??= mat(P.charcoal)); tr.position.y = 790; hoist.add(tr);
    const panel = new THREE.Group(); for (let i = 0; i < 6; i++) { const st = pbox(5, 260, 12, P.birch); st.position.set(-190 + i * 76, 0, 0); panel.add(st); } for (const y of [0, 255]) { const r = pbox(385, 5, 12, P.birch); r.position.set(0, y, 0); panel.add(r); }
    mergeStatic(panel); panel.position.set(0, 330, 0); hoist.add(panel); S.panel = panel;
    S.rope = solidLines([[0, 0, 0], [0, 1, 0]], { col: '#5d5a56', w: 1, opacity: .9 }); hoist.add(S.rope);
    hoist.position.set(0, 0, gz); g.add(hoist); S.hoist = hoist;
  }
  // ---- timber stacks and sheet pallets by the first stations; people at work
  { const st = new THREE.Group(); for (let i = 0; i < 5; i++) { const b = texBox(420, 9, 60, 'plank'); b.position.set(-1050, 14 + i * 10, LINE.z0 + 180 + (i % 2) * 6); st.add(b); } for (let i = 0; i < 6; i++) { const b = texBox(240, 3, 120, 'ply'); b.position.set(-1050, 14 + i * 3.2, zOf(1) + 60); st.add(b); } mergeStatic(st); g.add(st); }
  peopleAt(g, [[-760, LINE.z0 - 40, .8], [700, zOf(1) + 100, -2.2], [-720, zOf(2) - 60, 1.2, 'walk'], [720, zOf(3) + 60, -2.6]].map(([x, z, t, pose]) => [x, z, t, pose, 14]));
  treesAt(g, [[-2900, 1300, 620, 'round', 2], [2900, 1800, 520, 'round', 7], [3100, -1000, 640, 'round', 5], [-1900, -3300, 560, 'bare', 3]]);
  // ---- the sample wall: four layers on a low stand
  S.layers = {}; S.hl = {};
  { const w = sampleWall(S); w.position.set(...WALL); w.rotation.y = Math.PI / 2; g.add(w); const base = pbox(300, 16, 80, FH.rimMat); base.position.set(WALL[0] - 20, 0, WALL[2]); base.rotation.y = Math.PI / 2; g.add(base); S.lines = dotted([[0, 0, 0], [0, 1, 0]], { col: P.line, w: 1, dash: 10, gap: 10, opacity: .7 }); S.lines.visible = false; g.add(S.lines); }
  S.yardWord = null; S.yardHold = lod(new THREE.Group(), 7000, 2600); g.add(S.yardHold);
  return root;
}

// ---- a module at a station, as the X-ray shows it: s 0 the floor chassis, 1 its stud walls, 2 services, insulation and
// the roof cassette, 3 clad (the client's cladding) and fitted out, 4 wrapped in film and strapped for the road; xr 0 as
// built so far, 1 peeled to its timber, 2 its timber with the services and insulation in it. spec: the client's module.
function stateOf(s, spec, xr) {
  const g = new THREE.Group(), birch = FH.studMat ??= mat(P.birch), edge = FH.floorEdge ??= mat(P.birchDeep);
  const L = spec.size[0], W = spec.size[2];
  const shown = xr === 0 ? s : xr === 1 ? Math.min(s, 1) : s === 0 ? 0 : 2;
  if (shown >= 3) {
    const m = moduleOf({ id: 'line', size: [L, H0, W], clad: spec.clad, front: 'window', back: 'window', left: 'solid', right: 'window', room: shown === 3 ? spec.room : undefined, roof: 'flat' }, { near: 5600 });
    m.position.y = 14; g.add(m);
    if (shown === 4) {
      const film = texBox(L + 24, H0 + 34, W + 24, 'film'); film.position.y = 8; film.material = FH.filmMat ??= new THREE.MeshStandardMaterial({ color: '#ffffff', map: tex('film'), roughness: .5, transparent: true, opacity: .62, depthWrite: false }); film.castShadow = false; film.userData.noInk = true; g.add(film);
      const mark = decalFront(520, 70, (c) => { c.fillStyle = 'rgba(47,43,39,.78)'; c.font = `600 44px ${FONT}`; let x = 10; for (const ch of 'FIELDHOUSE') { c.fillText(ch, x, 52); x += c.measureText(ch).width + 13; } }, { ppu: 2, lit: false }); mark.position.set(-L * .18, 150, W / 2 + 13); g.add(mark);
      const st = new THREE.Group(); for (const f of [-.36, 0, .36]) { const b = pbox(6, H0 + 40, W + 30, FH.strap ??= mat(P.terra)); b.position.set(L * f, 6, 0); st.add(b); } mergeStatic(st); g.add(st);
      for (const x of [-L * .3, L * .3]) for (const z of [-W * .3, W * .3]) { const w = pbox(50, 14, 30, FH.rimMat ??= mat(P.charcoal)); w.position.set(x, 0, z); g.add(w); }
    }
    return g;
  }
  const f = new THREE.Group();
  // the floor chassis: its LVL rim, joists every 40 cm, the deck laid over half of it at the first station; under it the
  // closed-cell foam (seen from the side as a pale band) and the radiant loops on the deck
  for (const z of [-W / 2 + 5, W / 2 - 5]) { const b = pbox(L, 24, 10, edge); b.position.set(0, 14, z); f.add(b); }
  for (const x of [-L / 2 + 5, L / 2 - 5]) { const b = pbox(10, 24, W, edge); b.position.set(x, 14, 0); f.add(b); }
  for (let x = -L / 2 + 40; x < L / 2 - 20; x += 40) { const j = pbox(5, 24, W - 20, birch); j.position.set(x, 14, 0); f.add(j); }
  const deck = texBox(s === 0 ? L * .45 : L, 2, W, 'ply'); deck.position.set(s === 0 ? -L * .275 : 0, 38, 0); f.add(deck);
  if (s === 0) {
    // the radiant loops laid on the open half, and the closed-cell underbelly (R-42) under the chassis
    const loopM = FH.loopMat ??= mat(xr === 2 ? '#c4553a' : '#b9654a'); for (let k = 0; k < 7; k++) { const z = -W / 2 + 34 + k * (W - 68) / 6; f.add(rod([L * .02, 41, z], [L / 2 - 30, 41, z], 3.2, loopM)); if (k < 6) { const z2 = -W / 2 + 34 + (k + 1) * (W - 68) / 6, xe = k % 2 ? L * .02 : L / 2 - 30; f.add(rod([xe, 41, z], [xe, 41, z2], 3.2, loopM)); } }
    const belly = pbox(L + 6, xr === 2 ? 14 : 8, W + 6, FH.foamMat ??= mat(P.insulation)); belly.position.y = xr === 2 ? 2 : 8; f.add(belly);
  }
  if (shown >= 1) {
    // stud walls: studs every 60 cm, plates top and bottom, openings framed
    const H = H0 - 24, y = 40;
    const studs = (len, place) => { for (let u = -len / 2 + 3; u <= len / 2 - 3; u += 60) { const st = pbox(5, H - 10, 12, birch); place(st, u, y + 5); f.add(st); } for (const yy of [y, y + H - 5]) { const pl = pbox(len, 5, 12, birch); place(pl, 0, yy); f.add(pl); } };
    studs(L, (o, u, yy) => o.position.set(u, yy, -W / 2 + 6)); studs(L, (o, u, yy) => { o.position.set(u, yy, W / 2 - 6); }); studs(W - 24, (o, u, yy) => { o.position.set(-L / 2 + 6, yy, u); o.rotation.y = Math.PI / 2; }); studs(W - 24, (o, u, yy) => { o.position.set(L / 2 - 6, yy, u); o.rotation.y = Math.PI / 2; });
    for (const x of [-L * .2, L * .24]) { const hd = pbox(Math.min(240, L * .3), 10, 12, edge); hd.position.set(x, y + 210, W / 2 - 6); f.add(hd); const sl = pbox(Math.min(240, L * .3), 6, 12, edge); sl.position.set(x, y + 80, W / 2 - 6); f.add(sl); }
  }
  if (shown >= 2) {
    // the services on the studs (copper water, black power, white ERV ducts), insulation in the walls, the roof cassette
    const copper = FH.copper ??= mat('#b5734a'), power = FH.conduit ??= mat('#3f3c39'), duct = FH.ductMat ??= mat('#f4f2ec');
    for (const [a, b] of [[[-L * .35, 48, -W / 2 + 16], [-L * .35, 200, -W / 2 + 16]], [[-L * .35, 200, -W / 2 + 16], [L * .1, 200, -W / 2 + 16]], [[L * .3, 48, -W / 2 + 16], [L * .3, 260, -W / 2 + 16]]]) f.add(rod(a, b, 3, copper));
    f.add(rod([-L * .1, 60, -W / 2 + 18], [-L * .1, 250, -W / 2 + 18], 2, power)); f.add(rod([-L * .1, 250, -W / 2 + 18], [L * .4, 250, -W / 2 + 18], 2, power));
    f.add(rod([-L * .42, 268, 0], [L * .42, 268, 0], 9, duct)); for (const x of [-L * .3, L * .1, L * .35]) f.add(rod([x, 268, 0], [x, 268, W / 2 - 30], 6, duct));
    // and on the front wall and the right end, where the camera looks: copper water, black power, a white ERV run
    const zf = W / 2 - 18, xe = L / 2 - 18;
    for (const [a, b, r, m] of [[[-L * .3, 48, zf], [-L * .3, 230, zf], 3.6, copper], [[-L * .3, 230, zf], [L * .05, 230, zf], 3.6, copper], [[L * .05, 230, zf], [L * .05, 120, zf], 3.6, copper],
      [[-L * .12, 48, zf], [-L * .12, 250, zf], 2.6, power], [[-L * .12, 250, zf], [L * .38, 250, zf], 2.6, power], [[L * .38, 250, zf], [L * .38, 110, zf], 2.6, power],
      [[xe, 60, -W * .3], [xe, 240, -W * .3], 3.6, copper], [[xe, 240, -W * .3], [xe, 240, W * .3], 3.6, copper], [[xe, 70, W * .1], [xe, 255, W * .1], 2.6, power]]) f.add(rod(a, b, r, m));
    for (const [x, y] of [[L * .05, 115], [L * .38, 105], [-L * .12, 140]]) { const bx = pbox(10, 12, 6, power); bx.position.set(x, y, zf + 2); f.add(bx); }
    f.add(rod([L * .2, 262, zf - 4], [L * .2, 262, 0], 7, duct));
    if (xr === 2) for (const x of [-L * .4, -L * .2, L * .2]) { if (Math.abs(x) > L / 2 - 100) continue; const b = pbox(Math.min(110, L * .12), 200, 8, FH.insMat ??= mat(P.insulation)); b.position.set(x, 60, zf - 6); f.add(b); }
    const ins = FH.insMat ??= mat(P.insulation);
    for (const x of [-L * .3, -L * .05, L * .2]) { if (Math.abs(x) > L / 2 - 120) continue; const b = pbox(Math.min(230, L * .28), 230, 8, ins); b.position.set(x, 48, -W / 2 + 3); f.add(b); }
    for (const sx of [-1, 1]) { const b = pbox(8, 230, W - 60, ins); b.position.set(sx * (L / 2 - 3), 48, 0); f.add(b); }
    const rim = pbox(L + 8, 20, W + 8, FH.rimMat ??= mat(P.charcoal)); rim.position.y = 14 + H0; f.add(rim); const dk = texBox(L - 22, 2, W - 22, 'membrane'); dk.position.y = 34 + H0; f.add(dk);
  }
  mergeStatic(f); g.add(f);
  return g;
}

// ---- the sample wall: frame, services on a pale board, insulation, cladding (each its own group, apart along +z)
function sampleWall(S) {
  const len = 280, h = 290, g = new THREE.Group();
  const frame = new THREE.Group(); frame.name = 'frame';
  for (let i = 0; i <= 4; i++) { const s = pbox(5, h, 12, P.birch); s.position.set(-len / 2 + 2.5 + i * (len - 5) / 4, 16, 0); frame.add(s); }
  for (const y of [16, 16 + h - 5]) { const r = pbox(len, 5, 12, P.birch); r.position.y = y; frame.add(r); }
  const util = new THREE.Group(); util.name = 'utilities';
  const bmat = mat('#ebe4d6', { own: true }), board = new THREE.Mesh(new THREE.BoxGeometry(len, h, 2).translate(0, h / 2 + 16, 0), bmat); board.castShadow = board.receiveShadow = true; util.add(board);
  const pipe = (pts, r, col) => { for (let i = 1; i < pts.length; i++) util.add(rod([pts[i - 1][0], pts[i - 1][1] + 16, 2 + r], [pts[i][0], pts[i][1] + 16, 2 + r], r, col)); for (const [x, y] of pts.slice(1, -1)) { const j = ball(r * 1.35, col); j.position.set(x, y + 16, 2 + r); util.add(j); } };
  pipe([[-len * .38, 12], [-len * .38, h * .62], [-len * .05, h * .62], [-len * .05, h - 30]], 3.4, '#b5734a');
  pipe([[-len * .28, 12], [-len * .28, h * .5], [len * .05, h * .5], [len * .05, h * .7]], 3.4, '#b5734a');
  pipe([[len * .4, h - 12], [len * .4, h * .36], [len * .16, h * .36]], 2.2, '#3f3c39');
  for (const [x, y] of [[len * .16, h * .36], [len * .4, h * .78]]) { const bx = pbox(9, 9, 5, '#3f3c39'); bx.position.set(x, y + 11.5, 4.5); util.add(bx); }
  const duct = pbox(len * .44, 16, 10, P.white); duct.position.set(-len * .12, h - 34 + 16, 6); util.add(duct);
  const ins = new THREE.Group(); ins.name = 'insulation';
  const speck = FH.speck ??= (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 256; const x = cv.getContext('2d'), r = rng(5); x.fillStyle = P.insulation; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 2200; i++) { x.fillStyle = r() < .5 ? 'rgba(150,120,50,.35)' : 'rgba(255,245,200,.45)'; x.fillRect(r() * 256, r() * 256, 1.6, 1.6); } const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const wool = pbox(len, h, 12, new THREE.MeshStandardMaterial({ color: '#ffffff', map: speck, roughness: 1 })); wool.position.y = 16; ins.add(wool);
  const clad = new THREE.Group(); clad.name = 'cladding'; const cm = mat(P.sage, { own: true });
  for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(len / 9 - 1.2, h, 3).translate(0, h / 2 + 16, 0), cm); b.castShadow = b.receiveShadow = true; b.position.x = -len / 2 + (i + .5) * len / 9; clad.add(b); }
  for (let i = 0; i <= 9; i++) { const b = pbox(4, h, 2.5, FH.battenMat ??= mat(P.sageDeep)); b.position.set(-len / 2 + i * len / 9, 16, 3); clad.add(b); }
  S.hl = { 11: [cm], 12: [wool.material], 13: [bmat], 14: [] };
  const fm = mat(P.birch, { own: true }); frame.traverse(o => { if (o.isMesh) o.material = fm; }); S.hl[14] = [fm];
  const z0 = { frame: -10, utilities: 3, insulation: 11, cladding: 19 };
  for (const [k, o] of Object.entries({ frame, utilities: util, insulation: ins, cladding: clad })) { o.position.z = z0[k]; o.userData.z0 = z0[k]; g.add(o); S.layers[k] = o; }
  return g;
}

/** The bays and the yard again for a home: each bay's module (the home's modules in turn) in the X-ray's three ways. */
function lay(S, ch) {
  const pi = Math.round(stopOf(ch.preset, 4)), ci = Math.round(stopOf(ch.clad, 4)), key = `${pi}|${ci}`;
  if (key === S.key) return;
  S.key = key;
  const spec = homeSpec(pi, ci, 0), mods = spec.modules;
  S.mods = mods;
  S.bays.forEach((b, s) => {
    b.clear(); b.userData.ways = [];
    // (bay 5 is the module handed on past the last station, wrapped)
    const m = mods[(s + mods.length * 2 - 1) % mods.length], st = Math.min(4, s);
    for (let xr = 0; xr < 3; xr++) { const v = stateOf(st, m, xr); v.visible = xr === 0; v.userData.faded = false; b.add(v); b.userData.ways.push(v); }
  });
  // the yard: the home's modules wrapped and strapped, one load a module, in set order (the last to set first out)
  // the count of the client's home along the line's exit arrow: its modules on this line, its loads out
  S.yardWays = [];
  if (S.yardWord) S.yardHold.remove(S.yardWord);
  S.yardWord = lettering([{ text: `YOUR HOME · ${mods.length} MODULES · ${mods.length} LOADS OUT`, px: 12, weight: 700, col: P.terra, track: .18 }], { scale: 4.6, base: 'bottom', turn: ALONG_Z });
  S.yardWord.position.set(ML / 2 + 160, 16, LINE.z0 - 4 * LINE.step - 120); S.yardHold.add(S.yardWord);
}

/** The X-ray's three ways shown by their weights (a crossfade while the chips change it). */
function xrayShow(ways, x) {
  const w = [Math.max(0, 1 - x * 2), Math.max(0, 1 - Math.abs(x * 2 - 1)), Math.max(0, x * 2 - 1)];
  ways.forEach((v, i) => { const k = w[i]; if (k < .01) { v.visible = false; return; } if (k > .99) { if (v.userData.faded !== false) { fadeTo(v, 1); v.userData.faded = false; } v.visible = true; return; } fadeTo(v, k); v.userData.faded = true; });
}

function update(root, p, ch) {
  const S = root.userData.state, A = root.userData.anchors; if (!S) return;
  lay(S, ch);
  const zOf = (u) => LINE.z0 - u * LINE.step, W = (x, y, z) => [O[0] + x, y, O[1] + z];
  const t = unsmooth(ch.clock ?? 0) * 600, bay = Math.round(stopOf(ch.bay ?? 0, 6)), xr = Math.max(0, Math.min(1, ch.xray ?? 0));
  // ---- the line: steps on by itself (a station every 9 s, sliding the last 2 s), held still while a bay is looked at
  const cyc = 9, ph = t / cyc, k = bay ? 0 : Math.max(0, (ph % 1) - (1 - 2 / cyc)) / (2 / cyc), slide = eio(k);
  S.bays.forEach((b, s) => { b.position.set(0, 0, zOf(s + slide)); b.visible = !(s === 5 && slide < .02) && !(s === 0 && false); xrayShow(b.userData.ways, xr); });
  // (the module coming onto the first station rises out of the floor's edge as the line steps)
  S.bays[0].visible = true;
  for (const ways of S.yardWays ?? []) xrayShow(ways, xr);
  S.bayMark.visible = bay > 0; if (bay) S.bayMark.position.set(0, 0, zOf(bay - 1));
  for (let i = 0; i < 5; i++) A[`st-${i + 1}`] = W(ML / 2 + 330, 15, zOf(i) + 140);
  // ---- the gantry's hoist: the panel lowered to the walls station and raised again, on the clock
  const kk = .5 - .5 * Math.cos(t * .55);
  S.panel.position.y = 150 + kk * 380; S.rope.geometry.setPositions([0, 770, 0, 0, S.panel.position.y + 262, 0]);
  // ---- the sample wall's layers apart along its face (+x of the drawing), the hovered layer warmed, dotted lines back;
  // the widest gap in front of the services board, so its pipes and conduit show past the insulation
  const kL = eio(Math.max(0, Math.min(1, ch.layers ?? 0))), out = { frame: 0, utilities: 100, insulation: 260, cladding: 350 }, hl = Math.round(ch.hl ?? 0);
  for (const [name, o] of Object.entries(S.layers)) o.position.z = o.userData.z0 + kL * out[name];
  for (const [n, list] of Object.entries(S.hl)) for (const m of list) { if (!m?.emissive) continue; m.emissive.set(+n === hl ? P.terra : '#000000'); m.emissiveIntensity = +n === hl ? .35 : 0; }
  const lk = kL.toFixed(3);
  if (lk !== S.last) {
    S.last = lk; const seg = [];
    if (kL > .01) for (const [y, z] of [[16, -140], [306, -140], [306, 140]]) seg.push([WALL[0], y, WALL[2] - z], [WALL[0] + kL * out.cladding + 22, y, WALL[2] - z]);
    for (const [name, o] of Object.entries(S.layers)) { const x0 = WALL[0] + o.position.z - 8, x1 = x0 + (name === 'insulation' ? 12 : name === 'frame' ? 12 : 4), z0 = WALL[2] - 142, z1 = WALL[2] + 142; seg.push([x0, 2, z0], [x1, 2, z0], [x1, 2, z0], [x1, 2, z1], [x1, 2, z1], [x0, 2, z1], [x0, 2, z1], [x0, 2, z0]); }
    S.lines.visible = seg.length > 0; if (seg.length) { S.lines.geometry.dispose(); S.lines.geometry = new LINES.LineSegmentsGeometry(); S.lines.geometry.setPositions(seg.flat(2)); S.lines.computeLineDistances(); }
  }
  for (const name of Object.keys(out)) A[name] = W(WALL[0] + S.layers[name].position.z - S.layers[name].userData.z0 + 20, 306, WALL[2] - 130);
  A['wall-pin'] = W(WALL[0] + 20, 380, WALL[2] - 150);
}
