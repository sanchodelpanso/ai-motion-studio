// The database (2026-11-16 rebuild, chapter 8): the videos table lying on the paper (VIDEOS and its row count, ID / TITLE
// / LIKES, rows 1 … 941, 942, 943 … 800,000,000; this video is row 942), lit clause by clause as the SQL is typed: the
// table's name, the LIKES column, row 942 outlined and its count stepping. SELECT sorts the LIKES column (▼) and slides
// the ten most liked titles out under the table, each with its likes, high to low. The planner (a graphite block, C++'s
// logo) weighs two plans, both lit: Seq Scan (a sweep racing down the rows, its cost 800,000,000 rows) and Index Scan (3
// pages); then picks: the scan struck through, the index outlined green. The index above the table is a tree of
// signposts whose children split their parent in order (1 – 800M; 1 – 1,000 · 1,001 – 400M · 400M – 800M; leaves 941 ·
// 942 · 943 under 1 – 1,000); the like's dot hops it root → 1 – 1,000 → 942, the hops staying lit as a trail, and a lit
// path runs from the 942 leaf to row 942. A padlock closes on the row; two likes wait at it and pass in turn, the count
// sliding 41 → 42 → 43 (old value out below, new in from above), TAPS 2 · LIKES +2 in green.
// params: planner [x, z] and tree [x, z] (from the node), top (the top ten: [title, likes] pairs), feed (the network
// line's path on the paper, [[x, z] …] from the node: from the rack's drawer to the table's head).
// channels: arrive 0 → 1 the like's dot comes in to the table's head (hopping along feed on an arc, no line drawn,
// when given); lineoff 0 → 1 the teal line fades once the like has landed; open 0 → 1 the table unfolds from its head; rows
// (the count at its head, climbing); name, col, row 0 → 1 the clauses' lights; sort 0 → 1 the LIKES column sorted (▼);
// count (row 942's likes, a fraction slides the value); top 0 → 1 the top ten slide out; wake 0 → 1 the planner wakes;
// seq 0 → 1 plan one: its line, the sweep down the rows; idx 0 → 1 plan two: its line, the tree comes up; pick 0 → 1 the
// planner chooses (scan struck, index green); hops 0 → 3 the dot hops the tree; link 0 → 1 the lit path from the leaf
// to row 942; lock 0 → 1 the padlock grows and shuts; wait 0 → 1 the two likes arrive at it; pass 0 → 2 they go through
// in turn (the shackle lifting for each); done 0 → 1 TAPS 2 · LIKES +2.
const __stK = { CARD: P.crease, SIDE: P.paperEdge, INK: P.ink, SOFT: P.inkSoft, ORA: P.signal, WARM: '#ffe2cc', GRN: P.right, RED: P.wrong, ROW: P.paperHi, GREY: '#868b92', BLK: '#eceef1', BLKS: '#cfd4da', /* (frosted try) */ LT: P.memoryInk, SIGN: P.card };
const __stW = 440, __stD = 380, __stRH = 28;
const __stROWS = [['1', 'Cats vs. Cucumbers', '9,812'], ['2', 'How to Fold a Shirt', '3,104'], ['3', 'Lo-fi Beats to Code To', '88,321'], ['⋮', '', ''], ['941', 'The Moon, Up Close', '12,007'], ['942', 'Every Programming Language…', '*'], ['943', 'Tiny Desk: The Basement', '5,566'], ['⋮', '', ''], ['800,000,000', 'Rain on a Tin Roof', '77']];
const __stMINE = 5;
const __stTOP = [['Ocean Waves, 10 Hours', '52,410,337'], ['Learn SQL in 9 Minutes', '38,902,114'], ['Origami Crane, Slowly', '31,775,020'], ['Rain Sounds for Sleep', '27,130,488'], ['Grandma Tries Synths', '22,604,951'], ['Fastest Cube Solve', '19,887,203'], ['Street Food, Hanoi', '16,342,770'], ['Piano Cover at 3 A.M.', '14,019,655'], ['Cat Opens the Door', '12,556,109'], ['Tiny Boat, Big Sea', '11,208,940']];
function __stC(v) { return Math.max(0, Math.min(1, v)); }
function __stW_(v, a, b) { return __stC((v - a) / (b - a)); }
function __stE(k) { const t = __stC(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function __stQ(v) { return Math.round(__stC(v) * 30) / 30; }
const __stRowY = (i) => 76 + i * __stRH;
function __stTable(c, W, H, s) {
  s = s || {};
  // the name and the count at the head
  if ((s.name || 0) > .01) { c.save(); c.globalAlpha = s.name; glowBand(c, 8, 7, 110, 30, 6, { fill: 0, line: 1.2, blur: 4 }); c.restore(); }
  txt(c, 'VIDEOS', 16, 22, 18, { font: 'cond', weight: 800, col: __stK.INK, base: 'middle', track: .14 });
  if (s.scan != null) txt(c, `${Math.round(s.scan).toLocaleString('en-US')} READ`, W - 16, 22, 16, { font: 'cond', weight: 800, col: __stK.INK, align: 'right', base: 'middle', track: .06 });
  // (creator 1089) the row count is not what the viewer reads: small and quiet
  else txt(c, `${Math.round(s.rows ?? 800000000).toLocaleString('en-US')} ROWS`, W - 16, 22, 11, { font: 'cond', weight: 700, col: '#9a9fa6', align: 'right', base: 'middle', track: .08 });
  const cx = [16, 140, W - 16];
  // the LIKES column lit (stronger while it is sorted)
  const colA = Math.max(s.col || 0, s.sort || 0);
  // (comment 524) no yellow: a lit or sorted column is one thin outline (the cards' highlight), its ▼ on LIKES
  if (colA > .01) { c.save(); c.globalAlpha = colA; glowBand(c, W - 100, 40, 92, H - 48, 6, { fill: 0, line: 1.2, blur: 4 }); c.restore(); }
  ['ID', 'TITLE', 'LIKES'].forEach((h, i) => txt(c, h, cx[i] - (i === 2 ? 14 * (s.sort || 0) : 0), 52, 12, { font: 'cond', weight: 800, col: i === 2 && (s.sort || 0) > .5 ? __stK.INK : __stK.SOFT, align: i === 2 ? 'right' : 'left', base: 'middle', track: .14 }));
  if ((s.sort || 0) > .01) { c.save(); c.globalAlpha = s.sort; c.fillStyle = __stK.INK; c.beginPath(); c.moveTo(W - 22, 48); c.lineTo(W - 12, 48); c.lineTo(W - 17, 56); c.closePath(); c.fill(); c.restore(); }
  // (creator 1037) a light grid: a rule under every row and between the columns, so it reads as a table
  // (creator 1089: "look more like a table, light cell borders") every cell bordered, the header row tinted, a frame round all
  c.save(); const yA = __stRowY(0) - 13, yZ = __stRowY(__stROWS.length - 1) + 13, yH = yA - 26;
  c.fillStyle = 'rgba(38,40,44,.05)'; c.fillRect(6, yH, W - 12, yA - yH);
  c.strokeStyle = 'rgba(38,40,44,.24)'; c.lineWidth = 1.1;
  for (let i = 0; i <= __stROWS.length; i++) { const y = __stRowY(i) - 13; c.beginPath(); c.moveTo(6, y); c.lineTo(W - 6, y); c.stroke(); }
  for (const x of [cx[1] - 12, W - 112]) { c.beginPath(); c.moveTo(x, yH); c.lineTo(x, yZ); c.stroke(); }
  c.strokeStyle = 'rgba(38,40,44,.34)'; c.lineWidth = 1.4; rr(c, 6, yH, W - 12, yZ - yH, 4); c.stroke();
  c.restore();
  __stROWS.forEach((r, i) => {
    const y = __stRowY(i), mine = i === __stMINE, grey = s.sweep != null && s.sweep >= y && (s.greyA || 0) > .01;
    // (comment 1115, the yellow) zebra rows a faint grey, not the paper's cream: pale warm tints render as butter yellow
    if (i % 2 && !mine) { c.fillStyle = 'rgba(38,40,44,.035)'; c.fillRect(6, y - 13, W - 12, 26); }
    // row 942 marked the way the video marks what is acting now: solid coral, its type white (its soft coral tint rendered pale yellow)
    const hot = mine ? Math.max(0, Math.min(1, s.row || 0)) : 0;
    if (hot > .01) { c.save(); c.globalAlpha = hot; c.fillStyle = P.signal; rr(c, 6, y - 13, W - 12, 26, 3); c.fill(); c.restore(); }
    const col = hot > .5 ? '#ffffff' : grey ? __stK.GREY : __stK.INK;
    txt(c, r[0], cx[0], y + 1, 14, { font: 'mono', weight: 700, col, base: 'middle' });
    txt(c, r[1], cx[1], y + 1, 14, { font: 'sans', weight: 600, col, base: 'middle', max: W - 260 });
    if (!mine) { txt(c, r[2], cx[2], y + 1, 14, { font: 'mono', weight: 700, col, align: 'right', base: 'middle' }); return; }
    // row 942's count: a fraction slides it like a tape, the old value out below, the new in from above
    const cv = s.count ?? 41, lo = Math.floor(cv + 1e-6), f = cv - lo, vcol = hot > .5 ? '#ffffff' : (s.cgrn || 0) > .5 ? __stK.GRN : __stK.INK;
    const o = { font: 'mono', weight: 800, col: vcol, align: 'right', base: 'middle' };
    if (f < .001) txt(c, String(lo), cx[2], y + 1, 15, o);
    else { c.save(); c.beginPath(); c.rect(W - 80, y - 12, 72, 24); c.clip(); txt(c, String(lo), cx[2], y + 1 + f * 24, 15, o); txt(c, String(lo + 1), cx[2], y + 1 - (1 - f) * 24, 15, o); c.restore(); }
  });
  // row 942 outlined (id cell to its count)
  // (creator 1091: "highlight this row with color") row 942 solid coral with white type, drawn with the rows (one clean edge, no outline)
  // plan one's sweep: a bar racing down, the rows it passed grey
  // (review 2026-11-25: "the scan washes out the whole table") no wash over the rows it passed: their type greys, the coral bar runs
  if (s.sweep != null && s.sweep > 0) { c.fillStyle = __stK.ORA; c.globalAlpha = s.sweepA ?? 1; c.fillRect(6, s.sweep - 3, W - 12, 6); c.globalAlpha = 1; }
}
// the index tree: nodes [x, z, range, width] in the tree's frame; edges; the path the dot takes; the link to row 942
const __stNODES = [[0, -80, '1 – 800M', 112], [-150, 0, '1 – 1,000', 112], [0, 0, '1,001 – 400M', 112], [150, 0, '400M – 800M', 112], [-250, 80, '941', 84], [-150, 80, '942', 84], [-50, 80, '943', 84]];
const __stEDGES = [[0, 1], [0, 2], [0, 3], [1, 4], [1, 5], [1, 6]];
const __stPATH = [0, 1, 5];
// the tree's lines canvas: x −380…380, z −130…430 of the tree's frame
const __stTL = { W: 760, H: 560, oz: 150 };
function __stLinkPts(tr) { const rz = -__stD / 2 + __stRowY(__stMINE) - tr[1]; return [[-150, 94], [-150, 117], [-245, 117], [-245, rz], [-222, rz]]; }
function __stPolyAt(pts, d) { let acc = 0; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (acc + L >= d || i === pts.length - 2) { const k = L > 0 ? __stC((d - acc) / L) : 1; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; } acc += L; } return pts[pts.length - 1]; }
function __stPolyLen(pts) { let L = 0; for (let i = 0; i < pts.length - 1; i++) L += Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); return L; }
// (creator, 2026-11-19 "why orange, not consistent with the first scene where the point is a bit glowing") the like's
// dot as the first scene draws it: a pale hot centre in the coral, a soft coral glow round it on the paper
function __stDot(r) { return likeDot(r); }
function build(p) {
  const g = new THREE.Group(), U = {};
  U.table = card(__stW, __stD, __stTable, { t: 2, col: __stK.CARD, side: __stK.SIDE, r: 5, ppu: 6, state: {} });
  U.table.traverse(m => { if (m.isMesh && !m.userData.flat) m.castShadow = true; }); g.add(U.table);
  // (creator 1036) it is a database, not a sheet: the table rests on a stack of record sheets (eight hundred million rows
  // below the ones shown), and a database drum stands at its corner
  // (creator 1089: "why there is another layer under") no stack of sheets under the table: it is one table with its grid;
  // (creator 1088: "use sql logo colors") the drum in the SQL badge's blues with ink bands
  if (p.records !== false) { U.recs = new THREE.Group(); g.add(U.recs);
    U.drum = new THREE.Group(); U.drum.position.set(__stW / 2 + 44, 0, -__stD / 2 + 44); g.add(U.drum);
    // (frosted, the creator's comment 1099 with the server picture: "should be close in style to server") the drum is built as the
    // data centre's servers are: three white units stacked, each with a perforated band round its middle framed by thin glowing
    // mint rings, a short column of mint lights at its front; a plain white lid
    const SEG = 19.6, GAP = 2.2, mint = __shared('stMint', () => new THREE.MeshBasicMaterial({ color: new THREE.Color('#3fdcb6'), fog: false }));
    const meshM = __shared('stDrumMesh', () => { const cv = document.createElement('canvas'); cv.width = 128; cv.height = 32; const c = cv.getContext('2d');
      c.fillStyle = '#e4e7eb'; c.fillRect(0, 0, 128, 32); c.fillStyle = '#7f8894'; for (let y = 3, r = 0; y < 31; y += 4.2, r++) for (let x = 2 + (r % 2) * 2.1; x < 128; x += 4.2) { c.beginPath(); c.arc(x, y, 1.25, 0, 7); c.fill(); }
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.set(6, 1); t.anisotropy = 8;
      return new THREE.MeshStandardMaterial({ map: t, roughness: .6, metalness: 0 }); });
    for (let i = 0; i < 3; i++) { const y0 = i * (SEG + GAP);
      const body = new THREE.Mesh(__shared('stDrumU', () => new THREE.CylinderGeometry(30, 30, SEG, 56).translate(0, SEG / 2, 0)), mat('#f1f2f4')); body.position.y = y0; body.castShadow = true; body.receiveShadow = true; U.drum.add(body);
      const band = new THREE.Mesh(__shared('stDrumBand', () => new THREE.CylinderGeometry(30.22, 30.22, SEG * .54, 64, 1, true).translate(0, SEG * .27, 0)), meshM); band.position.y = y0 + SEG * .23; U.drum.add(band);
      for (const yy of [y0 + SEG * .23 - .1, y0 + SEG * .77 + .1]) { const r = new THREE.Mesh(__shared('stDrumRing', () => new THREE.TorusGeometry(30.35, .62, 8, 72).rotateX(Math.PI / 2)), mint); r.position.y = yy; r.userData.flat = true; r.castShadow = false; U.drum.add(r); }
      for (let k = 0; k < 3; k++) { const a = .62, led = new THREE.Mesh(__shared('stLed', () => new THREE.SphereGeometry(.85, 12, 8)), mint); led.position.set(30.4 * Math.sin(a), y0 + SEG * .32 + k * SEG * .18, 30.4 * Math.cos(a)); led.userData.flat = true; led.castShadow = false; U.drum.add(led); } }
    const lid = new THREE.Mesh(__shared('stDrumLid', () => new THREE.CircleGeometry(26, 48).rotateX(-Math.PI / 2)), mat('#e3e6ea')); lid.position.y = 3 * SEG + 2 * GAP + .12; U.drum.add(lid); }
  // the like's dot, arriving at the table's head (along the network line from the rack, when feed is given)
  U.dot = __stDot(6); U.dot.visible = false; g.add(U.dot);
  U.feed = Array.isArray(p.feed) && p.feed.length > 1 ? p.feed.map(q => [Number(q[0]), Number(q[1])]) : null;
  if (U.feed) {
    U.feedM = glow(P.net || P.net).clone(); U.feedM.transparent = true; U.feedM.depthWrite = false;
    U.feedSegs = [];
    for (let i = 0; i < U.feed.length - 1; i++) {
      const a = U.feed[i], b = U.feed[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), U.feedM); m.userData.flat = true; m.visible = false;
      m.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]); g.add(m); U.feedSegs.push({ m, a, b, L });
    }
    U.feedLen = U.feedSegs.reduce((s, x) => s + x.L, 0);
  }
  // the top ten, sliding out under the table, their likes right under its LIKES column
  const top = Array.isArray(p.top) && p.top.length ? p.top.map(t => Array.isArray(t) ? t : [String(t), '']) : __stTOP;
  U.top = top.map((t, i) => { const o = card(300, 26, (c, W, H) => { txt(c, String(i + 1), 10, H / 2 + 1, 12, { font: 'mono', weight: 700, col: __stK.INK, base: 'middle' }); txt(c, t[0], 34, H / 2 + 1, 12, { font: 'sans', weight: 500, col: __stK.INK, base: 'middle', max: 160 }); txt(c, t[1], W - 10, H / 2 + 1, 12, { font: 'mono', weight: 700, col: __stK.INK, align: 'right', base: 'middle' }); }, { t: 2, col: __stK.CARD, side: __stK.SIDE, r: 3, ppu: 8, state: 1 }); o.traverse(m => { if (m.isMesh && !m.userData.flat) m.castShadow = true; }); o.visible = false; g.add(o); return o; });
  // the planner and its two plans
  const pl = (Array.isArray(p.planner) ? p.planner : [-520, 300]).map(Number);
  U.pl = new THREE.Group(); U.pl.position.set(pl[0], 0, pl[1]); g.add(U.pl);
  U.pl.add(rbox(440, 12, 190, __stK.BLK, { r: 8, side: __stK.BLKS }));   // (creator 1040) taller: two options, each with its cost bar
  U.plFace = ink(430, 180, (c, W, H, s) => { s = s || {};
    logo(c, 'c-logo', 10, 8, 28, 28, (s.wake || 0) > .5 ? null : P.inkSoft);
    // (creator, 2026-11-19 "we narrate its engine and planner but show nothing") the block is named as the voice names it:
    // DATABASE ENGINE (C++'s logo: written in C++), then · PLANNER as its planner weighs the plans
    { const tw = txt(c, 'DATABASE ENGINE', 46, 22, 14, { font: 'cond', weight: 800, col: (s.wake || 0) > .5 ? __stK.LT : P.inkSoft, base: 'middle', track: .24 });
      if ((s.l1 || 0) > .01) { c.save(); c.globalAlpha = s.l1; txt(c, '·  PLANNER', 46 + (tw || 150) + 12, 22, 14, { font: 'cond', weight: 800, col: __stK.LT, base: 'middle', track: .24 }); c.restore(); } }
    // (creator 1040) two options, each a box with its cost as a bar: scanning every row is a bar to the edge, the index a
    // sliver; the one chosen gets a green tick and a ring, the other is struck grey
    const opt = (y, name, sub, cost, frac, k, state) => { if (k <= .01) return; c.save(); c.globalAlpha = k;
      // (frosted, reviewers 2026-11-26) the planner's card is light now: its inks dark, its bars soft, the chosen one a clear green
      const on = state === 'on', grey = state === 'grey', col = grey ? '#9aa0a8' : __stK.LT, GRN = '#1f8f55';
      if (on) glowBand(c, 6, y - 30, W - 12, 64, 8, { fill: 0, line: 2.2, blur: 6, col: '47,162,102', edge: '#2fa266' });
      txt(c, name, 16, y - 12, 15, { font: 'cond', weight: 800, col: on ? GRN : col, base: 'middle', track: .08 });
      txt(c, sub, 16, y + 10, 13, { font: 'mono', weight: 600, col: grey ? '#9aa0a8' : '#6f757d', base: 'middle' });
      const bx = 200, bw = W - 214; c.fillStyle = 'rgba(38,40,44,.07)'; rr(c, bx, y - 20, bw, 14, 4); c.fill();
      c.fillStyle = grey ? '#c3c8cf' : on ? '#2fa266' : '#8fa5dd'; rr(c, bx, y - 20, Math.max(5, bw * frac * Math.min(1, k * 1.4)), 14, 4); c.fill();
      txt(c, cost, W - 14, y + 12, 13, { font: 'mono', weight: 700, col: on ? GRN : col, align: 'right', base: 'middle' });
      if (grey) { c.strokeStyle = P.wrong; c.lineWidth = 2.4; c.beginPath(); c.moveTo(12, y); c.lineTo(W - 12, y); c.stroke(); }
      c.restore(); };
    // (review 2026-11-25: "an empty charcoal box for about 7 s") its task under its name while it works out how; both options
    // in quietly as it weighs them (opts), each lit in full when it is tried
    const tk = (s.task || 0) * (1 - Math.min(1, Math.max(s.l1 || 0, s.l2 || 0) * 3)); if (tk > .01) { c.save(); c.globalAlpha = tk; txt(c, 'TASK', 16, 72, 13, { font: 'cond', weight: 800, col: '#9aa0a8', base: 'middle', track: .2 }); txt(c, 'find row 942, add 1 to its likes', 16, 100, 19, { font: 'mono', weight: 600, col: __stK.LT, base: 'middle' }); c.restore(); }
    opt(70, 'SCAN EVERY ROW', 'Seq Scan · videos', '800,000,000 rows', 1, s.l1 || 0, (s.g1 || 0) > .5 ? 'grey' : '');
    opt(142, 'USE THE INDEX', 'Index Scan · videos_pkey', '3 pages', .012, s.l2 || 0, (s.c2 || 0) > .5 ? 'on' : '');
  }, { ppu: 8, lit: false, state: {} }); U.plFace.position.y = 12.1; U.plFace.material.depthWrite = false; U.pl.add(U.plFace);
  U.pl.traverse(m => { if (m.isMesh && !m.userData.flat) m.castShadow = true; });
  // the index: a tree of signposts with id ranges, its lines, the hops' trail and the link down to row 942
  const tr = (Array.isArray(p.tree) ? p.tree : [0, -330]).map(Number);
  U.tr = new THREE.Group(); U.tr.position.set(tr[0], 0, tr[1]); g.add(U.tr);
  const link = __stLinkPts(tr); U.link = link; U.linkLen = __stPolyLen(link);
  U.trLines = ink(__stTL.W, __stTL.H, (c, W, H, s) => { s = s || {}; const k = s.k || 0; if (k <= .01) return; const P_ = (n) => [W / 2 + n[0], H / 2 - __stTL.oz + n[1]];
    c.save(); c.globalAlpha = k; c.strokeStyle = '#9b9384'; c.lineWidth = 1.6;
    __stEDGES.forEach(([a, b]) => { const A = P_(__stNODES[a]), B = P_(__stNODES[b]); c.beginPath(); c.moveTo(A[0], A[1] + 14); c.lineTo(B[0], B[1] - 14); c.stroke(); }); c.restore();
    // the trail: each hop's edge lit as the dot runs it, staying lit
    c.save(); c.strokeStyle = __stK.ORA; c.lineWidth = 3.2; c.lineCap = 'round';
    [[0, 1], [1, 5]].forEach(([a, b], i) => { const f = __stC((s.h || 0) - (i + 1)); if (f <= .01) return; const A = P_(__stNODES[a]), B = P_(__stNODES[b]), y0 = A[1] + 14, y1 = B[1] - 14; c.beginPath(); c.moveTo(A[0], y0); c.lineTo(A[0] + (B[0] - A[0]) * f, y0 + (y1 - y0) * f); c.stroke(); });
    // the link: from the 942 leaf down beside the table to row 942
    const lk = s.lk || 0; if (lk > .01) { const d = U.linkLen * lk; c.beginPath(); let acc = 0; c.moveTo(...P_(link[0])); for (let i = 0; i < link.length - 1; i++) { const a = link[i], b = link[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (acc + L <= d) { c.lineTo(...P_(b)); acc += L; } else { const f = (d - acc) / L; c.lineTo(...P_([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f])); break; } } c.stroke(); }
    c.restore(); }, { ppu: 6, state: {} });
  U.trLines.position.set(0, .05, __stTL.oz); U.trLines.material.depthWrite = false; U.tr.add(U.trLines);
  U.signs = __stNODES.map(([x, z, t, w]) => { const o = card(w, 28, (c, W, H, s) => { s = s || {}; if ((s.hot || 0) > .5) { c.strokeStyle = P.ringWarm; c.lineWidth = 1.4; rr(c, 1.5, 1.5, W - 3, H - 3, 4); c.stroke(); } txt(c, t, W / 2, H / 2 + 1, 13, { font: 'mono', weight: 700, col: __stK.INK, align: 'center', base: 'middle' }); }, { t: 3, col: __stK.SIGN, side: __stK.SIDE, r: 4, ppu: 8, state: {} }); o.position.set(x, 0, z); o.traverse(m => { if (m.isMesh && !m.userData.flat) m.castShadow = true; }); o.visible = false; U.tr.add(o); return { o }; });
  U.hopDot = __stDot(5); U.hopDot.visible = false; U.tr.add(U.hopDot);
  U.hopTxt = ink(80, 30, (c, W, H, s) => { s = s || {}; if (!s.n) return; txt(c, String(s.n), W / 2, H / 2 + 1, 22, { font: 'mono', weight: 800, col: __stK.INK, align: 'center', base: 'middle' }); }, { ppu: 8, state: {} });
  U.hopTxt.visible = false; U.hopOff = true;   // (creator 1041) no hop counter: the lit path down the tree says it
  U.hopTxt.position.set(190, .05, -80); U.hopTxt.material.depthWrite = false; U.tr.add(U.hopTxt);
  // the padlock at row 942's left end, and the two likes waiting at it
  // (creator, 2026-11-19 "use 2d lock icon, 3d lock from top is not recognizable") the padlock is a flat icon on the paper:
  // a dark body with a cream keyhole, its shackle an arch that stands up open and drops into the body shut
  U.lock = ink(40, 54, (c, W, H, s) => { s = s || {}; const up = s.up || 0, by = 24;
    c.lineCap = 'round'; c.strokeStyle = __stK.INK; c.lineWidth = 5;
    const sy = by - 2 - 9 * up; c.beginPath(); c.moveTo(9.5, sy + 10); c.lineTo(9.5, sy); c.arc(20, sy, 10.5, Math.PI, 0); c.lineTo(30.5, sy + (up > .5 ? 4 : 10)); c.stroke();
    c.fillStyle = __stK.INK; rr(c, 3, by, 34, 27, 5); c.fill();
    c.fillStyle = P.card; c.beginPath(); c.arc(20, by + 11, 3.6, 0, 7); c.fill(); c.fillRect(18.6, by + 12, 2.8, 8);
  }, { ppu: 10, state: { up: 1 } });
  U.lock.material.depthWrite = false; U.lock.castShadow = false; U.lock.visible = false; g.add(U.lock);
  U.likes2 = [0, 1].map(() => { const d = __stDot(5); d.visible = false; g.add(d); return d; });
  U.done = ink(240, 30, (c, W, H, s) => { s = s || {}; if (!(s.a > .01)) return; c.globalAlpha = s.a; txt(c, 'TAPS 2  ·  LIKES +2', W / 2, H / 2 + 1, 20, { font: 'cond', weight: 800, col: __stK.GRN, align: 'center', base: 'middle', track: .12 }); }, { ppu: 8, state: {} });
  // (2026-11-19) closer beside row 942, so the camera keeps it in frame
  // (creator 1094: "not fully visible") under the table, centred, where the camera framing the table always has it
  U.done.position.set(0, .05, __stD / 2 + 34); U.done.material.depthWrite = false; g.add(U.done);
  U.tree = tr;
  g.userData = U;
  return g;
}
function update(g, p, ch) {
  const U = g.userData, C = __stC, W = __stW_, E = __stE, Q = __stQ;
  const arrive = C(ch.arrive ?? 1), open = E(ch.open ?? 1), top = C(ch.top ?? 0), wake = C(ch.wake ?? 0), seq = C(ch.seq ?? 0), idx = C(ch.idx ?? 0), hops = Math.max(0, Math.min(3, ch.hops ?? 0)), lock = C(ch.lock ?? 0), pass = Math.max(0, Math.min(2, ch.pass ?? 0)), done = C(ch.done ?? 0);
  const link = ch.link == null ? (hops >= 2.99 ? 1 : 0) : C(ch.link), lineoff = C(ch.lineoff ?? 0), sort = C(ch.sort ?? 0);
  // the dot comes in to the table's head: along the network line from the rack (feed), the teal line growing behind it
  if (U.feed) {
    const d = U.feedLen * arrive; let acc = 0;
    const fa = (arrive > .002 ? 1 : 0) * (1 - E(lineoff));
    U.feedM.opacity = fa;
    // (creator, 2026-11-23: no teal line anywhere in the video) the route is never drawn: the dot hops along it on an arc
    U.feedSegs.forEach(S => { const shown = C((d - acc) / S.L) * S.L; acc += S.L; S.m.visible = false;
      if (S.m.visible) { const ux = (S.b[0] - S.a[0]) / S.L, uz = (S.b[1] - S.a[1]) / S.L; S.m.scale.set(shown + 7, 1, 7); S.m.position.set(S.a[0] + ux * shown / 2, .4, S.a[1] + uz * shown / 2); } });
    const pt = __stPolyAt(U.feed, d); U.dot.visible = arrive > .002 && arrive < .995 && Number(p.hop ?? 1) !== 0; /* hop 0: no dot (comment 950: the like reaches the rack by radio, the camera goes on to the table) */ U.dot.position.set(pt[0], 2 + Math.sin(Math.PI * arrive) * Math.min(70, U.feedLen * .3), pt[1]); U.dot.scale.setScalar(2.2);
  } else { U.dot.visible = arrive > .002 && arrive < .98 && Number(p.hop ?? 1) !== 0; U.dot.position.set(-__stW / 2 - 260 * (1 - E(arrive)), 2, -__stD / 2 + 22); }
  U.table.visible = open > .002; U.table.scale.set(1, 1, Math.max(.001, open)); U.table.position.z = -__stD / 2 * (1 - open);
  if (U.recs) { U.recs.visible = open > .002; U.recs.scale.set(1, 1, Math.max(.001, open)); U.recs.position.z = -__stD / 2 * (1 - open); const dk = __stE(__stW_(open, .5, 1)); U.drum.visible = dk > .002; U.drum.scale.setScalar(Math.max(.001, dk)); }
  const sweepY = seq > .15 ? 64 + (__stD - 70) * E(W(seq, .15, .75)) : null;
  const scanning = seq > .12 && seq < .9;
  const pick = ch.pick == null ? null : C(ch.pick);
  const cnt = ch.count ?? 41;
  reink(U.table.userData.print, { scan: scanning ? Math.round(800000000 * E(W(seq, .15, .75)) / 1000) * 1000 : null, rows: Math.round(ch.rows ?? 800000000), name: Q(ch.name ?? 0), col: Q(ch.col ?? 0), sort: Q(sort), row: Q(ch.row ?? 0), count: Math.round(cnt * 24) / 24, cgrn: done > .5 ? 1 : 0, sweep: sweepY == null ? null : Math.round(sweepY), sweepA: Q(1 - W(seq, .85, 1)), greyA: Q(W(seq, .75, .9) * (1 - (pick == null ? 0 : pick))) });
  // the top ten slide out of the table's near edge, one under another, their likes under the LIKES column
  U.top.forEach((o, i) => { const k = E(W(top, i * .06, i * .06 + .4)); o.visible = k > .002; o.position.set(62, 8, __stD / 2 + 26 + i * 31 - (1 - k) * (40 + i * 31)); o.scale.setScalar(Math.max(.01, k)); });
  // the planner: both plans lit as they are named, then the pick (pick absent: the old timing on seq and idx)
  reink(U.plFace, { wake: wake, task: Q(C(ch.task ?? 0)), l1: Q(Math.max(W(seq, 0, .15), .6 * C(ch.opts ?? 0))), g1: (pick == null ? W(seq, .85, 1) : pick) > .5 ? 1 : 0, l2: Q(Math.max(W(idx, 0, .3), .6 * C(ch.opts ?? 0))), c2: (pick == null ? (idx > .6 ? 1 : 0) : pick) > .5 ? 1 : 0 });
  U.pl.visible = wake > .002 || seq > 0 || idx > 0; U.pl.scale.setScalar(Math.max(.001, E(Math.min(1, wake * 3))));
  // the tree comes up with plan two; the dot hops it, root → 1 – 1,000 → 942, then runs the link to row 942
  const tk = E(W(idx, .2, .7)); U.signs.forEach((S, i) => { S.o.visible = tk > .01; S.o.scale.setScalar(Math.max(.01, E(W(tk, i * .1, i * .1 + .4)))); });
  reink(U.trLines, { k: Q(tk), h: Math.round(hops * 30) / 30, lk: Q(link) });
  U.signs.forEach((S, i) => reink(S.o.userData.print, { hot: __stPATH.slice(0, Math.min(3, Math.floor(hops + 1e-6))).includes(i) ? 1 : 0 }));
  const N = __stNODES;
  U.hopDot.visible = hops > .01 && link < .995;
  if (U.hopDot.visible) {
    if (hops < 2.999 || link <= 0) { const pts = [[N[0][0], N[0][1] - 60], [N[0][0], N[0][1]], [N[1][0], N[1][1]], [N[5][0], N[5][1]]], i = Math.min(2, Math.floor(Math.min(hops, 2.9999))), k = E(Math.min(hops, 3) - i), a = pts[i], b = pts[i + 1];
      U.hopDot.position.set(a[0] + (b[0] - a[0]) * k, 6 + Math.sin(Math.PI * k) * 18, a[1] + (b[1] - a[1]) * k); }
    else { const pt = __stPolyAt(U.link, U.linkLen * E(link)); U.hopDot.position.set(pt[0], 3, pt[1]); }
  }
  reink(U.hopTxt, { n: hops >= 2.9 ? 3 : hops >= 1.9 ? 2 : hops >= .9 ? 1 : 0 });
  // the padlock: grows in place with its shackle up, then the shackle drops shut; it lifts for each like that passes
  const ry = -__stD / 2 + __stRowY(__stMINE), LX = -268, LS = 1.5;
  const lg = E(W(lock, 0, .5)), shut = E(W(lock, .5, 1));
  const bump = (f) => f <= 0 || f >= 1 ? 0 : Math.sin(Math.PI * C(f / .75));
  const lift = Math.max(bump(pass), bump(pass - 1));
  U.lock.visible = lg > .01; U.lock.position.set(LX, 2.2, ry - 4); U.lock.scale.setScalar(Math.max(.01, lg) * LS * .85);
  const openK = Math.max(1 - shut, lift); reink(U.lock, { up: Math.round(openK * 20) / 20 });
  // (wait 0 → 1: the two likes arrive together and wait at the lock; default: there with the lock)
  const wt = ch.wait == null ? (lock > .5 ? 1 : 0) : C(ch.wait);
  U.likes2.forEach((d, i) => { const k = W(pass - i, 0, 1); d.visible = wt > .01 && k < .999; const wait = LX - 36 - i * 26, kin = E(W(wt, i * .2, .8 + i * .2)), zin = ry - 560 * (1 - kin);
    // they come down beside the table from above the frame; the second, while the first goes through, steps up to the lock
    const x1 = i === 1 ? wait + 26 * E(W(pass, .5, 1)) : wait;
    d.position.set(k > 0 ? x1 + (-__stW / 2 + 30 - x1) * E(k) : x1, 3 + (k > 0 ? Math.sin(Math.PI * k) * 6 : 0), k > 0 ? ry : zin); });
  reink(U.done, { a: Q(done) });
}
