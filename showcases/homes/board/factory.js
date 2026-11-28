// ==== 02 BUILD (showcases/homes/PLAN.md; refs/sheet-a's second panel): the factory, its hall drawn as a cutaway
// (columns, the back wall and its clerestory in hairline, no roof), five stations along the floor: floor frame → stud
// walls → services and roof → cladding and interior → wrapped for the road; a gantry lifting a wall panel. The week
// (the chart's handle) moves the line along: each module slides to the next station and takes its next layer there.
// The two-track chart beside it: ten weeks factory-built (the pads poured on site meanwhile) against seven months built
// on site. A sample wall stands at the hall's end for the close-up: frame, services, insulation, cladding, pulled apart.
// In cm; the drawing lies at LAYOUT.build on the sheet.
// Channels: week (0 → 30), layers (the sample wall: whole → apart), hl (1-5 a station; 11-14 a layer), clock.
// Anchors: st-1 … st-5, wk-a, wk-b, wk-now, ly-a, ly-b, frame, utilities, insulation, cladding, wall-pin.
const O = LAYOUT.panels.build;
const LINE = { x: 0, z0: 1350, step: 660 };              // station 1 at z0, the next ones along -z
const NAMES = ['Floor', 'Walls', 'Services', 'Cladding', 'Wrapped'];
const WALL = [2350, 0, -350];                             // the sample wall: where it stands, apart from the line (its face toward +x)
const ML = 1200, MW = 420;

function build(p) {
  const root = new THREE.Group(), g = new THREE.Group(), A = {}, S = { states: [], last: '', lastW: -1 };
  root.userData.anchors = A; root.userData.state = S; g.position.set(O[0], 0, O[1]); root.add(g); S.g = g; stageOf(g, O[0], O[1]);
  const zOf = (u) => LINE.z0 - u * LINE.step;
  g.add(groundOf({ pads: [[WALL[0] + 100, WALL[2], 520, 460, 4]], hills: [[-2400, -2900, 2000, 4], [2800, 2800, 2200, 4.5], [-800, 3600, 1400, 3]], step: .22 }));
  // ---- the floor: a polished slab under the hall, a painted lane along the line, the stations' names along it
  const slab = texBox(2600, 14, 4700, 'slab'); slab.position.set(-50, 0, -650); slab.castShadow = false; g.add(slab);
  const lane = []; for (const x of [-ML / 2 - 70, ML / 2 + 70]) lane.push([x, 15, LINE.z0 + 420], [x, 15, zOf(4) - 420]);
  g.add(solidLines(lane, { col: P.terra, w: 1, opacity: .55 }));
  NAMES.forEach((n, i) => {
    const lab = lettering([{ text: `0${i + 1} ${n.toUpperCase()}`, px: 12, weight: 600, col: P.terra, track: .14 }], { scale: 4.2, base: 'middle', turn: ALONG_Z });
    lab.position.set(ML / 2 + 200, 15, zOf(i) + MW / 2 - 40); g.add(lab); lod(lab, 1e9, 2400);
  });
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
    // a pale back wall behind the lines, so the line reads against it
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(z0 - z1, hgt - 14), FH.hallWall ??= new THREE.MeshBasicMaterial({ color: '#e9e5dd', transparent: true, opacity: .55, depthWrite: false, toneMapped: false }));
    wall.rotation.y = Math.PI / 2; wall.position.set(x0 - 2, (hgt + 14) / 2, (z0 + z1) / 2); wall.userData.noInk = true; wall.userData.flat = true; wall.renderOrder = -2; g.add(wall);
  }
  // ---- the five states a module passes through, each built once; the week moves them along the line
  for (let s = 0; s < 5; s++) { const m = stateOf(s); g.add(m); S.states.push(m); }
  S.exit = stateOf(4); g.add(S.exit);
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
  peopleAt(g, [[-760, LINE.z0 - 40, .8], [700, zOf(1) + 100, -2.2], [-720, zOf(2) - 60, 1.2, 'walk'], [720, zOf(3) + 60, -2.6], [880, zOf(4) - 820, -2.0, 'walk']].map(([x, z, t, pose]) => [x, z, t, pose, 14]));
  treesAt(g, [[-2900, 1300, 620, 'round', 2], [2900, 1800, 520, 'round', 7], [3100, -2400, 640, 'round', 5], [-1900, -3300, 560, 'bare', 3]]);
  // ---- the sample wall: four layers on a low stand
  S.layers = {}; S.hl = {};
  { const w = sampleWall(S); w.position.set(...WALL); w.rotation.y = Math.PI / 2; g.add(w); const base = pbox(300, 16, 80, FH.rimMat); base.position.set(WALL[0] - 20, 0, WALL[2]); base.rotation.y = Math.PI / 2; g.add(base); S.lines = dotted([[0, 0, 0], [0, 1, 0]], { col: P.line, w: 1, dash: 10, gap: 10, opacity: .7 }); S.lines.visible = false; g.add(S.lines); }
  // ---- the chart: printed beside the line, facing the sheet; its cursor and its status written as the week changes
  S.chart = chartSprite(); lod(S.chart, 7000);
  const C0 = onSheet(-3300, 1040); S.chartAt = [C0[0], 0, C0[1]]; S.chart.position.set(...S.chartAt); g.add(S.chart);
  S.cursor = solidLines([[0, 0, 0], [0, 1, 0]], { col: P.terra, w: 1.6, opacity: 1 }); S.cursor.renderOrder = 8; S.cursor.material.depthTest = false; g.add(S.cursor);
  S.status = null;
  return root;
}

// the weeks as two dimension strings, as a drawing gives time (refs/sheet-a's "FACTORY PRODUCTION LINE … WEEKS 1-10"):
// the Fieldhouse home bracketed into its stages, and under it the same home built on its site, three times as long.
// Laid out in the sheet's pixels as the Build view shows them (drawn three times as fine), k cm of sheet each
const CH = { k: 4.4, w: 760, h: 170, x0: 112, x1: 742, rows: [46, 108], axis: 158, S: 3 };
const wx = (w) => CH.x0 + (CH.x1 - CH.x0) * w / 30;
function chartSprite() {
  const cv = document.createElement('canvas'); cv.width = CH.w * CH.S; cv.height = CH.h * CH.S;
  const c = cv.getContext('2d'); c.scale(CH.S, CH.S); c.lineCap = 'round';
  const font = (px, w) => `${w} ${px}px ${FONT}`;
  const caps = (str, x, y, px, col, w = 600, tr = .14, align = 'left') => { c.font = font(px, w); const width = [...str].reduce((a, ch) => a + c.measureText(ch).width + tr * px, -tr * px); let xx = align === 'center' ? x - width / 2 : align === 'right' ? x - width : x; c.fillStyle = col; for (const ch of str) { c.fillText(ch, xx, y); xx += c.measureText(ch).width + tr * px; } };
  const ink = 'rgba(47,43,39,.85)', terra = P.terra;
  // a dimension string: the line, a slash at each mark, each stretch named over it
  const string = (y, marks, names, col = ink) => {
    c.strokeStyle = col; c.lineWidth = .9; c.beginPath(); c.moveTo(wx(marks[0]) - 6, y); c.lineTo(wx(marks[marks.length - 1]) + 6, y); c.stroke();
    for (const m of marks) { const x = wx(m); c.beginPath(); c.moveTo(x - 3.5, y + 3.5); c.lineTo(x + 3.5, y - 3.5); c.stroke(); c.beginPath(); c.moveTo(x, y - 6); c.lineTo(x, y + 6); c.lineWidth = .6; c.stroke(); c.lineWidth = .9; }
    names.forEach((n, i) => { if (!n) return; const a = wx(marks[i]), b = wx(marks[i + 1]); caps(n, (a + b) / 2, y - 6, 8, terra, 600, .12, 'center'); });
  };
  caps('FIELDHOUSE', 0, CH.rows[0] - 2, 9.5, '#2f2b27', 700, .18); c.fillStyle = '#8f897e'; c.font = font(9, 400); c.fillText('10 weeks, order to keys', 0, CH.rows[0] + 11);
  caps('BUILT ON SITE', 0, CH.rows[1] - 2, 9.5, '#2f2b27', 700, .18); c.fillStyle = '#8f897e'; c.font = font(9, 400); c.fillText('7 months, order to keys', 0, CH.rows[1] + 11);
  string(CH.rows[0], [0, 2, 8, 10], ['DESIGN', 'ON THE LINE', 'SET + FINISH']);
  // the pads, poured on site meanwhile: a dashed string under the line's
  { const y = CH.rows[0] + 13, a = wx(2.6), b = wx(7.4); c.strokeStyle = ink; c.lineWidth = .8; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(a, y); c.lineTo(b, y); c.stroke(); c.setLineDash([]); for (const x of [a, b]) { c.beginPath(); c.moveTo(x, y - 4); c.lineTo(x, y + 4); c.stroke(); } caps('PADS POURED ON SITE, MEANWHILE', (a + b) / 2, y + 11, 7.5, '#6b645a', 600, .1, 'center'); }
  string(CH.rows[1], [0, 5, 9, 15, 18, 22, 29.4], ['DESIGN & PERMITS', 'FOUNDATION', 'FRAMING', 'ROOF', 'SERVICES', 'FINISH']);
  c.strokeStyle = terra; c.lineWidth = 1; for (const w of [10.4, 11.6, 13.2, 15.8, 16.5]) { const x = wx(w), y = CH.rows[1] + 9; c.beginPath(); c.moveTo(x - 2.5, y - 2.5); c.lineTo(x + 2.5, y + 2.5); c.moveTo(x + 2.5, y - 2.5); c.lineTo(x - 2.5, y + 2.5); c.stroke(); }
  caps('× WEATHER DAYS LOST', wx(10.1), CH.rows[1] + 22, 7.5, terra, 700, .1);
  for (const [row, w] of [[0, 10], [1, 29.4]]) caps('KEYS', wx(w) + 9, CH.rows[row] + 3, 8, terra, 700, .14);
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthWrite: false, depthTest: false, toneMapped: false }));
  sp.scale.set(CH.w * CH.k, CH.h * CH.k, 1); sp.center.set(0, 1); sp.userData.noInk = true; sp.userData.noAO = true; sp.userData.flat = true; sp.renderOrder = 6;
  return sp;
}

// ---- a module at a station: 0 the floor frame, 1 its stud walls, 2 services, insulation and the roof cassette, 3 clad and
// fitted out, 4 wrapped in film and strapped for the road
function stateOf(s) {
  const g = new THREE.Group(), birch = FH.studMat ??= mat(P.birch), edge = FH.floorEdge ??= mat(P.birchDeep);
  if (s >= 3) {
    const m = moduleOf({ id: 'line', size: [ML, H0, MW], clad: 'sage', front: 'window', back: 'window', left: 'solid', right: 'window', room: s === 3 ? 'kitchen' : undefined, roof: 'flat' }, { near: 5600 });
    m.position.y = 14; g.add(m);
    if (s === 4) {
      const film = texBox(ML + 24, H0 + 34, MW + 24, 'film'); film.position.y = 8; film.material = FH.filmMat ??= new THREE.MeshStandardMaterial({ color: '#ffffff', map: tex('film'), roughness: .5, transparent: true, opacity: .62, depthWrite: false }); film.castShadow = false; film.userData.noInk = true; g.add(film);
      const mark = decalFront(520, 70, (c, w, h) => { c.fillStyle = 'rgba(47,43,39,.78)'; c.font = `600 44px ${FONT}`; let x = 10; for (const ch of 'FIELDHOUSE') { c.fillText(ch, x, 52); x += c.measureText(ch).width + 13; } }, { ppu: 2, lit: false }); mark.position.set(-ML * .18, 150, MW / 2 + 13); g.add(mark);
      const st = new THREE.Group(); for (const f of [-.36, 0, .36]) { const b = pbox(6, H0 + 40, MW + 30, FH.strap ??= mat(P.terra)); b.position.set(ML * f, 6, 0); st.add(b); } mergeStatic(st); g.add(st);
      for (const x of [-ML * .3, ML * .3]) for (const z of [-MW * .3, MW * .3]) { const w = pbox(50, 14, 30, FH.rimMat ??= mat(P.charcoal)); w.position.set(x, 0, z); g.add(w); }
    }
    return g;
  }
  const f = new THREE.Group();
  // the floor cassette: its rim, joists every 40 cm, the deck laid over half of it at the first station
  for (const z of [-MW / 2 + 5, MW / 2 - 5]) { const b = pbox(ML, 24, 10, edge); b.position.set(0, 14, z); f.add(b); }
  for (const x of [-ML / 2 + 5, ML / 2 - 5]) { const b = pbox(10, 24, MW, edge); b.position.set(x, 14, 0); f.add(b); }
  for (let x = -ML / 2 + 40; x < ML / 2 - 20; x += 40) { const j = pbox(5, 24, MW - 20, birch); j.position.set(x, 14, 0); f.add(j); }
  const deck = texBox(s === 0 ? ML * .45 : ML, 2, MW, 'ply'); deck.position.set(s === 0 ? -ML * .275 : 0, 38, 0); f.add(deck);
  if (s >= 1) {
    // stud walls: studs every 60 cm, plates top and bottom, openings framed
    const H = H0 - 24, y = 40;
    const studs = (len, place) => { for (let u = -len / 2 + 3; u <= len / 2 - 3; u += 60) { const st = pbox(5, H - 10, 12, birch); place(st, u, y + 5); f.add(st); } for (const yy of [y, y + H - 5]) { const pl = pbox(len, 5, 12, birch); place(pl, 0, yy); f.add(pl); } };
    studs(ML, (o, u, yy) => o.position.set(u, yy, -MW / 2 + 6)); studs(ML, (o, u, yy) => { o.position.set(u, yy, MW / 2 - 6); }); studs(MW - 24, (o, u, yy) => { o.position.set(-ML / 2 + 6, yy, u); o.rotation.y = Math.PI / 2; }); studs(MW - 24, (o, u, yy) => { o.position.set(ML / 2 - 6, yy, u); o.rotation.y = Math.PI / 2; });
    for (const x of [-ML * .2, ML * .24]) { const hd = pbox(240, 10, 12, edge); hd.position.set(x, y + 210, MW / 2 - 6); f.add(hd); const sl = pbox(240, 6, 12, edge); sl.position.set(x, y + 80, MW / 2 - 6); f.add(sl); }
  }
  if (s >= 2) {
    // the services on the studs, insulation in two walls, the roof cassette on top
    const copper = FH.copper ??= mat('#b5734a'), power = FH.conduit ??= mat('#3f3c39');
    for (const [a, b] of [[[-ML * .35, 48, -MW / 2 + 16], [-ML * .35, 200, -MW / 2 + 16]], [[-ML * .35, 200, -MW / 2 + 16], [ML * .1, 200, -MW / 2 + 16]], [[ML * .3, 48, -MW / 2 + 16], [ML * .3, 260, -MW / 2 + 16]]]) f.add(rod(a, b, 3, copper));
    f.add(rod([-ML * .1, 60, -MW / 2 + 18], [-ML * .1, 250, -MW / 2 + 18], 2, power)); f.add(rod([-ML * .1, 250, -MW / 2 + 18], [ML * .4, 250, -MW / 2 + 18], 2, power));
    const ins = FH.insMat ??= mat(P.insulation); for (const x of [-ML * .3, -ML * .05, ML * .2]) { const b = pbox(230, 230, 8, ins); b.position.set(x, 48, -MW / 2 + 3); f.add(b); }
    const rim = pbox(ML + 8, 20, MW + 8, FH.rimMat ??= mat(P.charcoal)); rim.position.y = 14 + H0; f.add(rim); const dk = texBox(ML - 22, 2, MW - 22, 'membrane'); dk.position.y = 34 + H0; f.add(dk);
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

function update(root, p, ch) {
  const S = root.userData.state, A = root.userData.anchors; if (!S) return;
  const g = S.g, wk = Math.max(0, Math.min(30, (ch.week ?? 0) * 30)), zOf = (u) => LINE.z0 - u * LINE.step;
  const W = (x, y, z) => [O[0] + x, y, O[1] + z];
  // ---- the line: each state at its station, slid along by the week (half a station a week), handed on at the midpoint
  const f = wk * .5, d = ((f + .5) % 1 + 1) % 1 - .5;
  S.states.forEach((m, s) => { const u = s + d; m.position.set(0, 0, zOf(u)); m.visible = !(s === 0 && d < -.3); });
  S.exit.position.set(0, 0, zOf(5 + d)); S.exit.visible = d < .25;
  for (let i = 0; i < 5; i++) A[`st-${i + 1}`] = W(0, 360, zOf(i));
  // ---- the gantry's hoist: the panel lowered to the walls station and raised again, on the clock
  const t = unsmooth(ch.clock ?? 0) * 600, k = .5 - .5 * Math.cos(t * .55);
  S.panel.position.y = 150 + k * 380; S.rope.geometry.setPositions([0, 770, 0, 0, S.panel.position.y + 262, 0]);
  // ---- the chart: the cursor at the week, the status above it
  const C = S.chartAt, axisY = -CH.axis * CH.k, a = faceAt(C, wx(0) * CH.k, axisY), b = faceAt(C, wx(30) * CH.k, axisY), u = wx(wk) * CH.k;
  const top = faceAt(C, u, -(CH.rows[0] - 22) * CH.k), bot = faceAt(C, u, axisY);
  S.cursor.geometry.setPositions([...top, ...bot]);
  A['wk-a'] = W(...a); A['wk-b'] = W(...b); A['wk-now'] = W(...faceAt(C, u, axisY));
  const w = Math.round(wk);
  if (w !== S.lastW) {
    S.lastW = w; if (S.status) g.remove(S.status);
    const fh = w < 2 ? 'designing it with you' : w < 8 ? 'modules on the line, pads poured on site' : w < 9 ? 'set day' : w < 10 ? 'finishing inside' : 'moved in';
    const sb = w < 5 ? 'design and permits' : w < 9 ? 'digging the foundation' : w < 15 ? 'framing (weather permitting)' : w < 18 ? 'the roof' : w < 22 ? 'services' : w < 29 ? 'finishing' : 'moved in';
    S.status = lettering([{ text: `WEEK ${w}`, px: 15, weight: 700, col: P.terra, track: .2 }, { text: `Fieldhouse: ${fh}.  Built on site: ${sb}.`, px: 15, weight: 400, col: '#4a453f' }], { scale: 4.8, base: 'bottom' });
    const q = faceAt(C, 0, 40); S.status.position.set(q[0], q[1], q[2]); g.add(S.status);
  }
  // ---- the sample wall's layers apart along its face (+x of the drawing), the hovered layer warmed, dotted lines back
  const kL = eio(Math.max(0, Math.min(1, ch.layers ?? 0))), out = { frame: 0, utilities: 85, insulation: 170, cladding: 255 }, hl = Math.round(ch.hl ?? 0);
  for (const [name, o] of Object.entries(S.layers)) o.position.z = o.userData.z0 + kL * out[name];
  for (const [n, list] of Object.entries(S.hl)) for (const m of list) { if (!m?.emissive) continue; m.emissive.set(+n === hl ? P.terra : '#000000'); m.emissiveIntensity = +n === hl ? .35 : 0; }
  const lk = kL.toFixed(3);
  if (lk !== S.last) {
    S.last = lk; const seg = [];
    if (kL > .01) for (const [y, z] of [[16, -140], [306, -140], [306, 140]]) seg.push([WALL[0], y, WALL[2] - z], [WALL[0] + kL * 255 + 22, y, WALL[2] - z]);
    // each layer's footprint on the ground where it stands now
    for (const [name, o] of Object.entries(S.layers)) { const x0 = WALL[0] + o.position.z - 8, x1 = x0 + (name === 'insulation' ? 12 : name === 'frame' ? 12 : 4), z0 = WALL[2] - 142, z1 = WALL[2] + 142; seg.push([x0, 2, z0], [x1, 2, z0], [x1, 2, z0], [x1, 2, z1], [x1, 2, z1], [x0, 2, z1], [x0, 2, z1], [x0, 2, z0]); }
    S.lines.visible = seg.length > 0; if (seg.length) { S.lines.geometry.dispose(); S.lines.geometry = new LINES.LineSegmentsGeometry(); S.lines.geometry.setPositions(seg.flat(2)); S.lines.computeLineDistances(); }
  }
  for (const name of Object.keys(out)) A[name] = W(WALL[0] + S.layers[name].position.z - S.layers[name].userData.z0 + 20, 306, WALL[2] - 130);
  A['ly-a'] = W(WALL[0] + 40, 0, WALL[2] + 210); A['ly-b'] = W(WALL[0] + 340, 0, WALL[2] + 210); A['wall-pin'] = W(WALL[0] + 20, 380, WALL[2] - 150);
}
