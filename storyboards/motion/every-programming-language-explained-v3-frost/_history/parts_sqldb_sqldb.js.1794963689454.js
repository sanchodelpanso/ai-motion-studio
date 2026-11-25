// The database (chapter 8, scenes 32–33): the rack's sled opened flat on the paper into a table of videos, a row each
// (ID, TITLE, LIKES; rows 1, 2, 3 … 941, 942, 943 … 800,000,000; this video is row 942), 800,000,000 ROWS at its head.
// Above it the planner, a flat graphite block with C++'s logo; the SQL card drops onto it, two lines of SQL and, under
// them, what it does not have (no loop, no note, no memory row, each struck). Route A, a sweep down every row, runs and
// greys out; beside the table an index tree on the paper, three levels, and an orange dot hops down it, one, two, three,
// to row 942. A latch closes on that row; two likes wait at it and pass one at a time, the row's count 41 → 42 → 43,
// green, TAPS 2 · LIKES +2.
// open 0 → 1 the table unfolds from its edge by the rack; card 0 → 1 the SQL card drops onto the planner; none 0 → 1
// the struck list under the SQL; wake 0 → 1 the planner wakes (C++ lit) and route A sweeps the rows, greying out at the
// end; hops 0 → 3 the dot's hops (3: it reaches the row); lock 0 → 1 the latch closes; pass 0 → 2 the two likes pass in
// turn; done 0 → 1 TAPS 2 · LIKES +2.
const __sdK = { CARD: '#ffffff', SIDE: '#dcd4c4', INK: '#26282c', SOFT: '#6b6f74', ORA: '#ff6a3d', RED: '#e0343f', GRN: '#2fa266', BLK: '#2b2d31', BLKS: '#1b1c1f', LT: '#e6e8ec', ROW: '#f3efe6', HI: '#fff1e6' };
const __sdW = 390, __sdD = 336, __sdRH = 26, __sdR0 = -__sdD / 2 + 66;
const __sdROWS = [['1', 'Cats vs. Cucumbers', '9,812'], ['2', 'How to Fold a Shirt', '3,104'], ['3', 'Lo-fi Beats to Code To', '88,321'], ['⋮', '', ''], ['941', 'The Moon, Up Close', '12,007'], ['942', 'Every Programming Language…', 'LIKES'], ['943', 'Tiny Desk: Live', '5,566'], ['⋮', '', ''], ['800,000,000', 'Newest Upload', '0']];
const __sdMINE = 5;
function __sdC(v) { return Math.max(0, Math.min(1, v)); }
function __sdWn(v, a, b) { return __sdC((v - a) / (b - a)); }
function __sdE(k) { const t = __sdC(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
const __sdRowZ = (i) => __sdR0 + i * __sdRH;
function __sdTable(c, W, H, s) {
  s = s || {}; const X = (x) => x + W / 2, Z = (z) => z + H / 2;
  txt(c, 'VIDEOS', 16, 20, 15, { font: 'cond', weight: 800, col: __sdK.INK, base: 'middle', track: .14 });
  txt(c, '800,000,000 ROWS', W - 16, 20, 15, { font: 'cond', weight: 800, col: __sdK.ORA, align: 'right', base: 'middle', track: .08 });
  const cx = [16, 110, W - 16];
  ['ID', 'TITLE', 'LIKES'].forEach((h, i) => txt(c, h, cx[i], 44, 10, { font: 'cond', weight: 800, col: __sdK.SOFT, align: i === 2 ? 'right' : 'left', base: 'middle', track: .14 }));
  __sdROWS.forEach((r, i) => {
    const y = Z(__sdRowZ(i)), mine = i === __sdMINE;
    if (mine) { c.fillStyle = __sdK.HI; c.fillRect(6, y - 12, W - 12, 24); }
    else if (i % 2) { c.fillStyle = __sdK.ROW; c.fillRect(6, y - 12, W - 12, 24); }
    // route A: the sweep's bar over the rows it has reached, greyed once dropped
    const val = mine ? String(41 + Math.round(s.n || 0)) : r[2];
    txt(c, r[0], cx[0], y + 1, 12, { font: 'mono', weight: 600, col: __sdK.INK, base: 'middle' });
    txt(c, r[1], cx[1], y + 1, 12, { font: 'sans', weight: mine ? 700 : 500, col: __sdK.INK, base: 'middle' });
    txt(c, val, cx[2], y + 1, 12, { font: 'mono', weight: 700, col: mine && (s.n || 0) > .5 ? __sdK.GRN : __sdK.INK, align: 'right', base: 'middle' });
  });
  if ((s.sweep || 0) > .01) { const k = s.sweep, y = Z(__sdRowZ(0)) - 12 + (__sdRowZ(__sdROWS.length - 1) - __sdRowZ(0) + 24) * Math.min(1, k / .8);
    c.save(); c.globalAlpha = 1 - __sdWn(k, .8, 1) * .75; c.fillStyle = k < .8 ? 'rgba(255,106,61,.16)' : 'rgba(120,124,130,.14)'; c.fillRect(6, Z(__sdRowZ(0)) - 12, W - 12, y - Z(__sdRowZ(0)) + 12);
    c.fillStyle = k < .8 ? __sdK.ORA : '#8d9299'; c.fillRect(6, y - 1.5, W - 12, 3); c.restore();
    if (k > .8) { c.save(); c.globalAlpha = __sdWn(k, .85, 1); txt(c, 'ROUTE A: EVERY ROW', W / 2, H - 14, 12, { font: 'cond', weight: 800, col: '#8d9299', align: 'center', base: 'middle', track: .12 }); c.fillStyle = '#8d9299'; c.fillRect(W / 2 - 74, H - 15, 148, 2); c.restore(); } }
}
function __sdSql(c, W, H, s) {
  s = s || {};
  logo(c, 'sql-logo', W - 36, 8, 26, 26);
  txt(c, 'UPDATE videos SET likes = likes + 1', 14, 22, 12.5, { font: 'mono', weight: 600, col: __sdK.INK, base: 'middle' });
  txt(c, 'WHERE id = 942', 14, 44, 12.5, { font: 'mono', weight: 600, col: __sdK.INK, base: 'middle' });
  const k = s.none || 0; if (k <= .01) return;
  const items = ['NO LOOP', 'NO NOTE', 'NO MEMORY ROW']; let x = 14;
  items.forEach((t, i) => { const a = __sdC(k * 3 - i); if (a <= .01) { x += 96; return; } c.save(); c.globalAlpha = a; const w = txt(c, t, x, H - 16, 11, { font: 'cond', weight: 800, col: __sdK.SOFT, base: 'middle', track: .12 }); c.fillStyle = __sdK.RED; c.fillRect(x - 2, H - 17, w + 4, 2); c.restore(); x += w + 22; });
}
function build(p) {
  const g = new THREE.Group(), U = {};
  const tbl = new THREE.Group(); g.add(tbl); U.tbl = tbl;
  const cd = card(__sdW, __sdD, __sdTable, { t: 1.6, col: __sdK.CARD, side: __sdK.SIDE, r: 3, ppu: 8, state: {} }); tbl.add(cd); U.tp = cd.userData.print;
  // the planner, north of the table, and the SQL card on it
  const pl = new THREE.Group(); pl.position.set(0, 0, -__sdD / 2 - 92); g.add(pl); U.pl = pl;
  pl.add(rbox(380, 16, 118, __sdK.BLK, { r: 6, side: __sdK.BLKS }));
  U.plTop = ink(370, 110, (c, W, H, s) => { txt(c, 'PLANNER', 14, H - 14, 12, { font: 'cond', weight: 800, col: __sdK.LT, base: 'middle', track: .2 }); c.save(); c.globalAlpha = .35 + .65 * (s?.wake || 0); logo(c, 'c-logo-2', W - 40, H - 34, 28, 28); txt(c, 'C++', W - 46, H - 18, 12, { font: 'cond', weight: 800, col: __sdK.LT, align: 'right', base: 'middle' }); c.restore(); }, { ppu: 8, lit: false, state: {} });
  U.plTop.position.y = 16.2; U.plTop.material.depthWrite = false; pl.add(U.plTop);
  U.sql = new THREE.Group(); pl.add(U.sql);
  const sc = card(350, 78, __sdSql, { t: 1.2, col: __sdK.CARD, side: __sdK.SIDE, r: 3, ppu: 8, state: {} }); U.sql.add(sc); U.sp = sc.userData.print; U.sql.position.set(-6, 16.5, -10);
  // the index tree, east of the table: three levels of discs and their links (a print), the dot that hops
  const tx = __sdW / 2 + 130, lv = [[[tx, -110]], [[tx - 70, -40], [tx, -40], [tx + 70, -40]], [[tx - 32, 30], [tx, 30], [tx + 32, 30]]];
  U.nodes = lv; U.path = [lv[0][0], lv[1][1], lv[2][1], [__sdW / 2 + 6, __sdRowZ(__sdMINE)]];
  U.tree = ink(260, 220, (c, W, H) => { const X = (x) => x - tx + W / 2, Z = (z) => z + 140; c.strokeStyle = 'rgba(38,40,44,.55)'; c.lineWidth = 2;
    lv[1].forEach(q => { c.beginPath(); c.moveTo(X(lv[0][0][0]), Z(lv[0][0][1])); c.lineTo(X(q[0]), Z(q[1])); c.stroke(); });
    lv[2].forEach(q => { c.beginPath(); c.moveTo(X(lv[1][1][0]), Z(lv[1][1][1])); c.lineTo(X(q[0]), Z(q[1])); c.stroke(); });
    txt(c, 'INDEX', X(tx), Z(-148), 12, { font: 'cond', weight: 800, col: __sdK.SOFT, align: 'center', base: 'middle', track: .2 }); }, { ppu: 8, state: 1 });
  U.tree.position.set(tx, .05, -30); U.tree.material.depthWrite = false; U.tree.material.transparent = true; g.add(U.tree);
  U.discs = lv.flat().map(q => { const m = new THREE.Mesh(__shared('sdDisc', () => new THREE.CylinderGeometry(9, 9, 5, 20)), mat(__sdK.BLK)); m.position.set(q[0], 2.5, q[1]); g.add(m); return m; });
  U.hopsLab = ink(90, 24, (c, W, H, s) => txt(c, (s?.n || 0) + (s?.n === 1 ? ' HOP' : ' HOPS'), W / 2, H / 2 + 1, 15, { font: 'cond', weight: 800, col: __sdK.ORA, align: 'center', base: 'middle', track: .1 }), { ppu: 8, state: { n: 0 } });
  U.hopsLab.position.set(tx + 90, .05, -110); U.hopsLab.material.depthWrite = false; U.hopsLab.material.transparent = true; g.add(U.hopsLab);
  U.dot = new THREE.Mesh(__shared('sdDot', () => new THREE.SphereGeometry(7, 16, 12)), glow(__sdK.ORA).clone()); U.dot.userData.flat = true; g.add(U.dot);
  // the latch on row 942's west edge, and two likes waiting at it
  U.latch = new THREE.Group(); U.latch.position.set(-__sdW / 2 - 4, 0, __sdRowZ(__sdMINE)); g.add(U.latch);
  U.bar = rbox(10, 14, 34, '#9da1a8', { r: 2, side: '#7d8288' }); U.bar.position.set(0, 0, -17); U.latch.add(U.bar);
  U.likes = [0, 1].map(() => { const m = new THREE.Mesh(__shared('sdLike', () => new THREE.SphereGeometry(6, 16, 12)), glow(__sdK.ORA).clone()); m.userData.flat = true; m.visible = false; g.add(m); return m; });
  U.done = ink(200, 30, (c, W, H) => txt(c, 'TAPS 2 · LIKES +2', W / 2, H / 2 + 1, 18, { font: 'cond', weight: 800, col: __sdK.GRN, align: 'center', base: 'middle', track: .08 }), { ppu: 8, state: 1 });
  U.done.position.set(0, .05, __sdD / 2 + 24); U.done.material.depthWrite = false; U.done.material.transparent = true; g.add(U.done);
  g.traverse(o => { if (o.isMesh && !o.userData.flat) { o.castShadow = true; o.receiveShadow = true; } });
  [U.tree, U.hopsLab, U.done, U.plTop].forEach(m => { m.castShadow = false; });
  g.userData = U;
  return g;
}
function update(g, p, ch) {
  const U = g.userData, C = __sdC, W = __sdWn, E = __sdE;
  const open = C(ch.open ?? 1), cardK = C(ch.card ?? 0), none = C(ch.none ?? 0), wake = C(ch.wake ?? 0), hops = Math.max(0, Math.min(3, ch.hops ?? 0)), lock = C(ch.lock ?? 0), pass = Math.max(0, Math.min(2, ch.pass ?? 0)), done = C(ch.done ?? 0);
  g.visible = open > .002;
  // the table unfolds from its west edge (by the rack)
  const ok = E(open); U.tbl.scale.set(Math.max(.001, ok), 1, 1); U.tbl.position.x = -__sdW / 2 * (1 - ok);
  const rest = E(W(open, .5, 1)); U.pl.visible = rest > .01; U.pl.scale.setScalar(Math.max(.001, .5 + .5 * rest));
  U.tree.material.opacity = rest; U.discs.forEach(m => { m.visible = rest > .01; m.scale.set(1, Math.max(.001, rest), 1); });
  // the SQL card drops onto the planner
  const ck = E(cardK); U.sql.visible = cardK > .002; U.sql.position.y = 16.5 + 60 * (1 - ck);
  reink(U.sp, { none: Math.round(none * 30) / 30 });
  reink(U.plTop, { wake: Math.round(W(wake, 0, .3) * 20) / 20 });
  // the dot: from the planner down the tree, hop by hop, to the row
  const k = Math.floor(hops), f = hops - k; U.dot.visible = hops > .001 && hops < 3.4 && rest > .99;
  if (U.dot.visible) { const a = U.path[Math.min(3, k)], b = U.path[Math.min(3, k + 1)], e = E(f); U.dot.position.set(a[0] + (b[0] - a[0]) * e, 10 + 26 * Math.sin(Math.PI * f), a[1] + (b[1] - a[1]) * e); }
  reink(U.hopsLab, { n: Math.min(3, Math.round(hops - .3 < 0 ? 0 : Math.ceil(hops - .3))) }); U.hopsLab.material.opacity = W(hops, .3, .6);
  // the latch swings shut; the likes wait at it, then pass one at a time (the count with them)
  U.latch.rotation.y = -Math.PI / 2 * (1 - E(lock)); U.latch.visible = rest > .99;
  U.likes.forEach((m, i) => { const q = C(pass - i), wait = lock > .5 && q < 1; m.visible = rest > .99 && lock > .3 && q < .98;
    if (m.visible) { const x0 = -__sdW / 2 - 30 - i * 22, x1 = -__sdW / 2 + 2; m.position.set(x0 + (x1 - x0) * E(q), 8, __sdRowZ(__sdMINE)); } void wait; });
  reink(U.tp, { sweep: Math.round(W(wake, .15, 1) * 40) / 40, n: Math.round(pass * 2) / 2 >= 2 ? 2 : Math.floor(pass + .02) });
  U.done.material.opacity = done;
}
