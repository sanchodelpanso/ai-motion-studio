// The airport lesson's stage (showcases/english/lesson-plan.md): its photos, generated, and never its words or numbers.
// One photo at a time lies on a plane facing +z, 1 px = 1 mm, and they crossfade as the lesson moves from one to the
// next. Each is pushed toward the camera by its depth map, so a camera moving across it sees a little parallax.
// Over the photos, the lesson draws what is read in code: the scale's weight display (seven segments) and the
// departure board's rows (the Lisbon flight's gate flipping like split-flap letters).
// Each photo has named regions in its own px (its things, for clicks and comments: passport, suitcase…) and named points
// (anchors: where pins and speech bubbles point).
// Assets: each photo by its id, its depth map as <id>-depth (white near, black far).
// Channels:
// - show: which photo (0, 1, 2… of ORDER; between two, both, crossfading);
// - shoes / book / jacket: 0 in the suitcase → 1 in the carry-on (the scale reads the weight);
// - gate: the board's Lisbon row: 0 on time at B23, .5 its gate changing, 1 at B32 (flip adds to it, a move's part);
// - drift: 0 → 1, a slow sway of the whole picture while a step rests (parallax on the depth);
// - takeoff: 0 → 1, a jet (asset plane, a cut-out) climbing across the gate's windows, on the photos that have a sky path.
// DZ: how far the nearest of a photo stands out (mm). Kept faint: an estimated depth is wrong on glass and frames, and
// a deep push bends them as the camera moves; this much gives the glide a little depth and bends nothing seen.
const W = 1536, H = 832, DZ = 42, SEG = [192, 104];
// each photo once: where its things are (px), its points, what is drawn over it
const PHOTOS = {
  // the departure hall: check-in desks on the left, a jet at the gate through the windows on the right
  hall: { regions: { desks: [0, 180, 640, 760], windows: [1000, 0, 1536, 832], plane: [1120, 340, 1460, 560] }, anchors: { plane: [1290, 470] } },
  // the check-in desk as the traveller stands at it: passport and boarding pass on the counter, the scale's display,
  // a suitcase and a carry-on, a departure screen behind (its rows drawn here, out of focus as the photo's are)
  desk: {
    regions: { desk: [0, 330, 620, 500], passport: [143, 508, 432, 600], boardingPass: [432, 540, 568, 616], suitcase: [912, 450, 1306, 832], carryOn: [736, 560, 1232, 832], scale: [985, 115, 1205, 465], board: [860, 0, 1128, 98], monitor: [68, 62, 432, 278], printer: [432, 180, 602, 280] },
    anchors: { desk: [330, 420], passport: [290, 552], boardingPass: [505, 582], suitcase: [1110, 520], carryOn: [985, 618], scale: [1095, 172], board: [995, 48], agent: [250, 160] },
    screens: [
      { kind: 'rows', corners: [[866, 0], [1124, 0], [1124, 94], [866, 94]], w: 774, h: 282 },
      // the passport's cover (its spine on the left, its top the far edge) and the boarding pass beside it
      { kind: 'passport', corners: [[203, 513], [428, 531], [316, 593], [146, 557]], w: 500, h: 340 },
      { kind: 'pass', corners: [[428, 541], [560, 557], [468, 613], [338, 594]], w: 440, h: 230 },
    ],
  },
  // the suitcase on the scale (the photo mirrored: the display left of the suitcase), the display's weight drawn here
  scale: {
    regions: { display: [540, 150, 850, 350], suitcase: [906, 125, 1226, 770], scale: [700, 570, 1360, 832] },
    anchors: { display: [700, 250], limit: [826, 200], bag: [1066, 430], platform: [700, 660] },
    screens: [{ kind: 'lcd', corners: [[580, 194], [803, 180], [826, 295], [602, 323]], w: 480, h: 260 }],
  },
  // the check-in agent across the counter (the lesson's one person): her monitor and the boarding pass printer beside her
  agent: { regions: { agent: [760, 30, 1270, 832], monitor: [238, 478, 540, 720], printer: [66, 570, 232, 710], counter: [0, 590, 980, 832] }, anchors: { agent: [870, 262], chin: [955, 352], printer: [150, 590] },
    screens: [{ kind: 'badge', corners: [[983, 567], [1053, 562], [1053, 580], [983, 585]], w: 280, h: 72 }] },
  // the departure board, the screen straight on: its rows drawn here
  board: {
    regions: { departureBoard: [300, 105, 1200, 655] },
    anchors: { departures: [748, 380], strip: [748, 545] },
    screens: [{ kind: 'board', corners: [[308, 120], [1188, 120], [1188, 642], [308, 642]], w: 1600, h: 950 }],
  },
  // the gate at sunrise (the photo mirrored: the jet right of a split step's panel): the jet at its bridge, seats in front
  gate: { regions: { plane: [766, 260, 1206, 530], jetBridge: [156, 300, 776, 470], seats: [486, 520, 1536, 832] }, anchors: { jet: [936, 420] },
    // a jet climbing across the pane of sky between the parked jet and the window's middle bar (clear of the reading
    // panel on the left and the header above), fading out at the window frame on the right
    sky: { from: [838, 338], to: [1112, 272], w0: 88, w1: 118, tilt: .21 } },
};
// the photos in the lesson's order (show 0, 1, 2…): a crossfade is always between neighbours, a photo seen twice is two
// of them (its texture and depth made once)
const ORDER = ['hall', 'desk', 'hall', 'agent', 'scale', 'agent', 'board', 'gate'];
const BAG = { start: 24.6, limit: 23, parts: { shoes: .9, book: .8, jacket: .7 } };
const FLIGHTS = [
  ['09:55', 'MADRID', 'BB 1184', 'A07', 'DEPARTED'], ['10:10', 'AMSTERDAM', 'BB 0336', 'A12', 'GATE CLOSED'], ['10:25', 'DUBLIN', 'BB 0712', 'B04', 'DELAYED'],
  ['10:40', 'LISBON', 'BB 2490', 'B23', 'ON TIME'], ['10:55', 'ROME', 'BB 0918', 'C15', 'ON TIME'],
];
const LISBON = 3;

// a photo's depth, sampled on the plane's grid (0 far … 1 near): the map drawn small, which averages it
function __depth(id) {
  const d = asset(`${id}-depth`), cw = SEG[0] + 1, ch = SEG[1] + 1;
  if (!d) return { grid: null, at: () => 0 };
  const c = document.createElement('canvas'); c.width = cw; c.height = ch;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(d.img, 0, 0, cw, ch);
  const px = x.getImageData(0, 0, cw, ch).data, grid = new Float32Array(cw * ch);
  for (let i = 0; i < grid.length; i++) grid[i] = px[i * 4] / 255;
  // bilinear, at a point of the photo in px
  const at = (u, v) => {
    const gx = Math.max(0, Math.min(cw - 1.001, u / W * (cw - 1))), gy = Math.max(0, Math.min(ch - 1.001, v / H * (ch - 1))), x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0;
    const g = (xx, yy) => grid[yy * cw + xx];
    return (g(x0, y0) * (1 - fx) + g(x0 + 1, y0) * fx) * (1 - fy) + (g(x0, y0 + 1) * (1 - fx) + g(x0 + 1, y0 + 1) * fx) * fy;
  };
  return { grid, at };
}
// a point of a photo (px) on the plane: x right, y up, z toward the camera by its nearness
const __on = (dp, u, v, lift) => [u - W / 2, H / 2 - v, dp.at(u, v) * DZ + (lift ?? 0)];
// the unit square onto four corners (top left, top right, bottom right, bottom left), as a projective map
function __quad([[x0, y0], [x1, y1], [x2, y2], [x3, y3]]) {
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
  let g = 0, h = 0;
  if (Math.abs(dx3) > 1e-9 || Math.abs(dy3) > 1e-9) { const det = dx1 * dy2 - dx2 * dy1; g = (dx3 * dy2 - dx2 * dy3) / det; h = (dx1 * dy3 - dx3 * dy1) / det; }
  const a = x1 - x0 + g * x1, b = x3 - x0 + h * x3, d = y1 - y0 + g * y1, e = y3 - y0 + h * y3;
  return (s, t) => { const w = g * s + h * t + 1; return [(a * s + b * t + x0) / w, (d * s + e * t + y0) / w]; };
}
// a picture drawn in code laid over a part of a photo (its four corners in px), following its depth
function __screen(dp, corners, tex) {
  const geo = new THREE.PlaneGeometry(1, 1, 12, 12), pos = geo.attributes.position, uv = geo.attributes.uv, map = __quad(corners);
  for (let i = 0; i < pos.count; i++) { const [u, v] = map(uv.getX(i), 1 - uv.getY(i)), p = __on(dp, u, v, 1.5); pos.setXYZ(i, p[0], p[1], p[2]); }
  pos.needsUpdate = true; geo.computeBoundingSphere();
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, transparent: true, depthTest: false, depthWrite: false }));
  m.renderOrder = 30; m.raycast = () => {};
  return m;
}
function __tex(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { c, x: c.getContext('2d'), t, key: '' }; }

// ---- the scale's display: a weight in seven segments, red over the limit, green within it ----
const __SEGS = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
function __digit(x, d, X, Y, w, h, t, on, off) {
  const half = h / 2, segs = { a: [X + t * .6, Y, w - t * 1.2, t, 0], g: [X + t * .6, Y + half - t / 2, w - t * 1.2, t, 0], d: [X + t * .6, Y + h - t, w - t * 1.2, t, 0], f: [X, Y + t * .6, t, half - t * .7, 1], b: [X + w - t, Y + t * .6, t, half - t * .7, 1], e: [X, Y + half + t * .1, t, half - t * .7, 1], c: [X + w - t, Y + half + t * .1, t, half - t * .7, 1] };
  for (const [k, [sx, sy, sw, sh, v]] of Object.entries(segs)) {
    x.fillStyle = (__SEGS[d] ?? '').includes(k) ? on : off;
    x.beginPath();
    if (!v) { x.moveTo(sx, sy + sh / 2); x.lineTo(sx + sh / 2, sy); x.lineTo(sx + sw - sh / 2, sy); x.lineTo(sx + sw, sy + sh / 2); x.lineTo(sx + sw - sh / 2, sy + sh); x.lineTo(sx + sh / 2, sy + sh); }
    else { x.moveTo(sx + sw / 2, sy); x.lineTo(sx + sw, sy + sw / 2); x.lineTo(sx + sw, sy + sh - sw / 2); x.lineTo(sx + sw / 2, sy + sh); x.lineTo(sx, sy + sh - sw / 2); x.lineTo(sx, sy + sw / 2); }
    x.closePath(); x.fill();
  }
}
function __lcd(s, kg) {
  const text = kg.toFixed(1), over = kg > BAG.limit + 1e-6, key = `${text}${over}`;
  if (s.key === key) return;
  s.key = key;
  const { x, c } = s, w = c.width, h = c.height, on = over ? '#FF5446' : '#43E08A', off = over ? 'rgba(255, 84, 70, .07)' : 'rgba(67, 224, 138, .07)';
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0C1411'); g.addColorStop(1, '#070B09');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.save(); x.shadowColor = on; x.shadowBlur = h * .06;
  // three digit cells and a decimal point, a little slanted, then the unit
  const dh = h * .62, dw = dh * .5, t = dh * .12, y0 = (h - dh) / 2, chars = text.padStart(4, ' ').split('');
  x.transform(1, 0, -.08, 1, h * .04, 0);
  let X = w * .07;
  for (const ch of chars) {
    if (ch === '.') { x.fillStyle = on; x.beginPath(); x.arc(X + t * .2, y0 + dh - t / 2, t * .55, 0, Math.PI * 2); x.fill(); X += t * 1.6; continue; }
    __digit(x, ch === ' ' ? -1 : +ch, X, y0, dw, dh, t, on, off); X += dw + t * 1.3;
  }
  x.restore();
  x.fillStyle = on; x.font = `700 ${Math.round(h * .26)}px "Lesson Jakarta", sans-serif`; x.textBaseline = 'alphabetic';
  x.fillText('kg', w * .8, y0 + dh);
  s.t.needsUpdate = true;
}

// ---- the departure board: flights in amber on black, the Lisbon row's gate changing ----
function __flap(n) { const A = 'ABC0123456789'; let s = ''; for (let i = 0; i < 3; i++) s += A[(n * 7 + i * 5 + Math.floor(n / 3)) % A.length]; return s; }
function __board(s, state) {
  const flipping = state > .5 + 1e-3 && state < 1 - 1e-3, key = flipping ? `f${Math.floor(state * 60)}` : state >= 1 - 1e-3 ? 'b32' : state >= .5 - 1e-3 ? 'chg' : 'b23';
  if (s.key === key) return;
  s.key = key;
  const { x, c } = s, w = c.width, h = c.height, font = (wt, px) => `${wt} ${Math.round(px)}px "Lesson Jakarta", sans-serif`;
  x.fillStyle = '#05070A'; x.fillRect(0, 0, w, h);
  // a title bar (the board's name, the clock), then the columns' names, then the flights
  // the flights end a little past halfway down the screen: its foot is left empty, for the announcement's words (and the dock)
  const bar = h * .1, labels = h * .07, top = bar + labels, rowH = (h * .56 - top) / FLIGHTS.length, cols = [.035, .16, .5, .68, .79], amber = '#FFB547';
  x.fillStyle = '#0E131A'; x.fillRect(0, 0, w, bar);
  x.textBaseline = 'middle'; x.font = font(800, bar * .5); x.fillStyle = '#F4F6F8'; x.fillText('DEPARTURES', w * .035, bar * .52);
  x.textAlign = 'right'; x.fillStyle = amber; x.fillText('10:01', w * .965, bar * .52); x.textAlign = 'left';
  x.font = font(700, labels * .5); x.fillStyle = '#8B95A5';
  ['TIME', 'DESTINATION', 'FLIGHT', 'GATE', 'REMARKS'].forEach((t, i) => x.fillText(t, w * cols[i] - (i === 3 ? rowH * .12 : 0), bar + labels * .55));
  FLIGHTS.forEach((f, r) => {
    const y = top + r * rowH, mid = y + rowH / 2, ours = r === LISBON;
    let [time, dest, flight, gate, note] = f, noteColor = note === 'DELAYED' || note === 'GATE CLOSED' ? '#FF7A59' : note === 'BOARDING' ? '#43E08A' : note === 'DEPARTED' ? '#7F8A99' : '#C9D2DC';
    if (ours && key !== 'b23') {
      x.fillStyle = key === 'b32' ? 'rgba(67, 224, 138, .16)' : 'rgba(255, 181, 71, .2)'; x.fillRect(0, y + 2, w, rowH - 4);
      gate = key === 'b32' ? 'B32' : key === 'chg' ? '- - -' : __flap(Math.floor(state * 60));
      note = key === 'b32' ? 'GO TO GATE' : 'GATE CHANGE'; noteColor = key === 'b32' ? '#43E08A' : amber;
    } else if (r % 2) { x.fillStyle = 'rgba(255, 255, 255, .025)'; x.fillRect(0, y, w, rowH); }
    x.font = font(700, rowH * .44);
    x.fillStyle = amber; x.fillText(time, w * cols[0], mid);
    x.fillStyle = '#F4F6F8'; x.fillText(dest, w * cols[1], mid);
    x.fillStyle = amber; x.fillText(flight, w * cols[2], mid);
    // the gate in its own cell, as split-flap letters
    const gx = w * cols[3] - rowH * .12, gw = w * .085;
    x.fillStyle = ours && key !== 'b23' ? '#1A1F27' : '#10151C'; x.fillRect(gx, y + rowH * .16, gw, rowH * .68);
    x.fillStyle = 'rgba(0, 0, 0, .55)'; x.fillRect(gx, mid - 1, gw, 2);
    x.fillStyle = ours && key === 'b32' ? '#43E08A' : amber; x.font = font(800, rowH * .46); x.fillText(gate, gx + rowH * .14, mid + 1);
    x.font = font(700, rowH * .4); x.fillStyle = noteColor; x.fillText(note, w * cols[4], mid);
  });
  s.t.needsUpdate = true;
}

// the departure screen behind the desk: a few rows, as soft as the photo's focus there
function __rows(s) {
  if (s.key) return;
  s.key = 'rows';
  const { x, c } = s, w = c.width, h = c.height;
  x.fillStyle = '#06080B'; x.fillRect(0, 0, w, h);
  // as out of focus as the photo is there: drawn small, then blurred well past a pixel at the size it shows
  x.filter = 'blur(7px)';
  x.textBaseline = 'middle'; x.font = `700 ${Math.round(h * .13)}px "Lesson Jakarta", sans-serif`;
  FLIGHTS.slice(0, 5).forEach((f, r) => {
    const y = h * (.12 + r * .19);
    x.fillStyle = '#E8A443'; x.fillText(f[0], w * .06, y);
    x.fillStyle = '#C9CED6'; x.fillText(f[1], w * .26, y);
    x.fillStyle = '#E8A443'; x.fillText(f[3], w * .74, y);
  });
  x.filter = 'none';
  s.t.needsUpdate = true;
}

// the passport's cover: a gold crest and the word, as on a real one (drawn once, transparent round them)
function __passport(s) {
  if (s.key) return;
  s.key = 'passport';
  const { x, c } = s, w = c.width, h = c.height, gold = '#D8B66A';
  x.clearRect(0, 0, w, h);
  x.fillStyle = gold; x.strokeStyle = gold; x.lineWidth = 7; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = `800 ${Math.round(h * .13)}px "Lesson Jakarta", sans-serif`;
  x.fillText('PASSPORT', w / 2, h * .26);
  x.beginPath(); x.arc(w / 2, h * .6, h * .17, 0, Math.PI * 2); x.stroke();
  x.beginPath(); x.arc(w / 2, h * .6, h * .1, 0, Math.PI * 2); x.stroke();
  x.fillRect(w / 2 - h * .17, h * .6 - 3, h * .34, 6);
  s.t.needsUpdate = true;
}
// the boarding pass on the counter: the lesson's own pass (its header, the route, a barcode), as code draws it everywhere else
function __pass(s) {
  if (s.key) return;
  s.key = 'pass';
  const { x, c } = s, w = c.width, h = c.height, font = (wt, px) => `${wt} ${Math.round(px)}px "Lesson Jakarta", sans-serif`;
  x.fillStyle = '#F7F8FB'; x.fillRect(0, 0, w, h);
  x.fillStyle = '#16213E'; x.fillRect(0, 0, w, h * .26);
  x.fillStyle = '#FFFFFF'; x.font = font(800, h * .13); x.textBaseline = 'middle'; x.fillText('BOARDING PASS', w * .05, h * .13);
  x.fillStyle = '#16213E'; x.font = font(800, h * .24); x.fillText('LHR', w * .05, h * .52);
  x.fillText('LIS', w * .45, h * .52);
  x.fillStyle = '#4A5BD4'; x.font = font(700, h * .16); x.fillText('✈', w * .3, h * .52);
  x.fillStyle = '#505C78'; x.font = font(600, h * .11); x.fillText('BB 2490   SEAT 14C   10:10', w * .05, h * .82);
  x.fillStyle = '#16213E';
  for (let i = 0, bx = w * .74; bx < w * .95; i++) { const bw = [3, 1.5, 4.5, 1.5, 2.5][i % 5]; x.fillRect(bx, h * .36, bw, h * .52); bx += bw + 2.5; }
  s.t.needsUpdate = true;
}
// the agent's name badge: her name in navy
function __badge(s) {
  if (s.key) return;
  s.key = 'badge';
  const { x, c } = s, w = c.width, h = c.height;
  x.fillStyle = '#FBFCFE'; x.fillRect(0, 0, w, h);
  x.fillStyle = '#4A90D9'; x.beginPath(); x.arc(h * .5, h * .5, h * .22, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#16213E'; x.font = `800 ${Math.round(h * .5)}px "Lesson Jakarta", sans-serif`; x.textBaseline = 'middle';
  x.fillText('AMY', h * .95, h * .54);
  s.t.needsUpdate = true;
}

function build() {
  const g = new THREE.Group(), anchors = {}, made = {};
  // a photo's texture, depth and displaced plane, once
  const once = (id) => made[id] ??= (() => {
    const a = asset(id), dp = __depth(id), geo = new THREE.PlaneGeometry(W, H, SEG[0], SEG[1]);
    if (dp.grid) { const pos = geo.attributes.position; for (let k = 0; k < pos.count; k++) pos.setZ(k, dp.grid[k] * DZ); pos.needsUpdate = true; geo.computeBoundingSphere(); }
    const t = new THREE.Texture(a ? a.img : undefined); t.needsUpdate = !!a; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return { a, dp, geo, t };
  })();
  const photos = ORDER.map((id, i) => {
    const p = PHOTOS[id], { a, dp, geo, t } = once(id);
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: t, color: a ? '#FFFFFF' : '#C9D2DC', toneMapped: false, transparent: true }));
    // the photo coming in is drawn over the one going, its depth its own
    mesh.onBeforeRender = (r) => { if (mesh.userData.clear) r.clearDepth(); };
    mesh.raycast = () => {};
    g.add(named(mesh, id));
    // its things: regions to click (invisible), at their depth, each named; the photo itself as one more, behind them
    const hits = named(new THREE.Group(), `${id}-things`), ghost = new THREE.MeshBasicMaterial({ visible: false });
    hits.add(named(new THREE.Mesh(new THREE.PlaneGeometry(W, H), ghost), `${id} photo`));
    for (const [name, [x0, y0, x1, y1]] of Object.entries(p.regions)) {
      const c = __on(dp, (x0 + x1) / 2, (y0 + y1) / 2, 3), m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, y1 - y0), ghost);
      m.position.set(c[0], c[1], c[2]); hits.add(named(m, name));
    }
    g.add(hits);
    // anchors are the part's, not a photo's: a name is one point (a photo seen twice gives it twice, the same)
    for (const [name, [u, v]] of Object.entries(p.anchors)) { if (anchors[name] && !ORDER.slice(0, i).includes(id)) console.warn(`[airport] the anchor "${name}" is on two photos`); anchors[name] = __on(dp, u, v, 4); }
    // what is drawn over it in code
    const overlays = (p.screens ?? []).map(sc => { const s = __tex(sc.w, sc.h), m = __screen(dp, sc.corners, s.t); g.add(m); return { kind: sc.kind, s, mesh: m }; });
    // a jet taking off across the photo's sky
    let jet = null;
    if (p.sky && asset('plane')) {
      const a2 = asset('plane'), t2 = new THREE.Texture(a2.img); t2.needsUpdate = true; t2.colorSpace = THREE.SRGBColorSpace;
      jet = new THREE.Mesh(new THREE.PlaneGeometry(1, a2.h / a2.w), new THREE.MeshBasicMaterial({ map: t2, transparent: true, toneMapped: false, depthTest: false, depthWrite: false }));
      jet.renderOrder = 40; jet.raycast = () => {}; jet.visible = false; g.add(jet);
    }
    return { mesh, hits, overlays, index: i, jet, sky: p.sky, dp };
  });
  g.userData = { photos, anchors, noShadow: true };
  return g;
}

function update(g, p, ch) {
  const { photos } = g.userData, n = photos.length;
  const s = Math.max(0, Math.min(n - 1, ch.show ?? 0)), base = Math.floor(s + 1e-6), f = s - base;
  for (const ph of photos) {
    const i = ph.index, w = i === base ? 1 : i === base + 1 ? f : 0;
    ph.mesh.visible = w > .002;
    ph.mesh.material.opacity = i === base ? 1 : w;
    ph.mesh.renderOrder = i === base ? 10 : 11;
    ph.mesh.userData.clear = i === base + 1;
    // only the photo shown is there to click
    ph.hits.visible = i === Math.round(s);
    // what is drawn over a photo is drawn with it: just after it, so the photo coming in fades over both
    for (const o of ph.overlays) {
      o.mesh.visible = w > .002; o.mesh.material.opacity = i === base ? 1 : w; o.mesh.renderOrder = ph.mesh.renderOrder + .5;
      if (o.kind === 'lcd') __lcd(o.s, BAG.start - Object.entries(BAG.parts).reduce((sum, [k, kg]) => sum + kg * Math.max(0, Math.min(1, ch[k] ?? 0)), 0));
      else if (o.kind === 'board') __board(o.s, Math.max(0, Math.min(1, (ch.gate ?? 0) + (ch.flip ?? 0))));
      else if (o.kind === 'rows') __rows(o.s);
      else if (o.kind === 'passport') __passport(o.s);
      else if (o.kind === 'pass') __pass(o.s);
      else if (o.kind === 'badge') __badge(o.s);
    }
  }
  // the jet, along its path while its photo shows: eased, fading in at the start and out at the end
  for (const ph of photos) {
    if (!ph.jet) continue;
    const k = Math.max(0, Math.min(1, ch.takeoff ?? 0)), on = Math.round(s) === ph.index && k > .001 && k < .999;
    ph.jet.visible = on;
    if (!on) continue;
    const u = k * k * (3 - 2 * k), sk = ph.sky, x = sk.from[0] + (sk.to[0] - sk.from[0]) * u, y = sk.from[1] + (sk.to[1] - sk.from[1]) * u, w = sk.w0 + (sk.w1 - sk.w0) * u;
    const p3 = __on(ph.dp, x, y, 6);
    ph.jet.position.set(p3[0], p3[1], p3[2]); ph.jet.scale.set(w, w, 1); ph.jet.rotation.z = sk.tilt;
    ph.jet.material.opacity = Math.max(0, Math.min(1, k / .15, (1 - k) / .25));
  }
  // the slow sway, over where the take puts it (set again each frame): a little sideways and a little round, so what is
  // near moves against what is far; the anchors go with it
  const d = Math.sin((ch.drift ?? 0) * Math.PI * 2);
  g.position.x += d * 14; g.rotation.y += d * .006;
}
