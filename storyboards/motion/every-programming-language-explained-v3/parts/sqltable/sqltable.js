// The database (2026-11-16 rebuild, chapter 8): the videos table lying on the paper (VIDEOS and its row count, ID / TITLE
// / LIKES, rows 1 … 941, 942, 943 … 800,000,000; this video is row 942), lit clause by clause as the SQL is typed: the
// table's name, the LIKES column, row 942 outlined and its count stepping. SELECT slides the ten most liked titles out to
// its right. The planner (a graphite block, C++'s logo) weighs two plans: Seq Scan (a sweep racing down the rows, its
// cost 800,000,000 rows, greyed) and Index Scan (3 pages, chosen); the index above the table is a tree of signposts with
// their id ranges, and the like's dot hops it 1, 2, 3 to row 942. A latch closes on the row; two likes pass in turn
// (41, 42, 43), TAPS 2 · LIKES +2 in green.
// params: planner [x, z] and tree [x, z] (from the node), top (the top ten's titles).
// channels: arrive 0 → 1 the like's dot comes in to the table's head; open 0 → 1 the table unfolds; rows (the count at
// its head, climbing); name, col, row 0 → 1 the clauses' lights; count (row 942's likes); top 0 → 1 the top ten slide out;
// wake 0 → 1 the planner wakes; seq 0 → 1 plan one: its line, the sweep down the rows, its counter, then grey; idx 0 → 1
// plan two: the tree comes up, its line, chosen; hops 0 → 3 the dot hops the tree; lock 0 → 1 the latch; pass 0 → 2 two
// likes through the latch in turn; done 0 → 1 TAPS 2 · LIKES +2.
const __stK = { CARD: '#ffffff', SIDE: '#dcd4c4', INK: '#26282c', SOFT: '#6b6f74', ORA: '#ff6a3d', WARM: '#ffe2cc', GRN: '#2fa266', RED: '#e0343f', ROW: '#f4f1ea', GREY: '#b8b3a8', BLK: '#2b2d31', BLKS: '#1b1c1f', LT: '#e6e8ec', SIGN: '#f7f4ee' };
const __stW = 440, __stD = 380, __stRH = 28;
const __stROWS = [['1', 'Cats vs. Cucumbers', '9,812'], ['2', 'How to Fold a Shirt', '3,104'], ['3', 'Lo-fi Beats to Code To', '88,321'], ['⋮', '', ''], ['941', 'The Moon, Up Close', '12,007'], ['942', 'Every Programming Language…', '*'], ['943', 'Tiny Desk: The Basement', '5,566'], ['⋮', '', ''], ['800,000,000', 'Rain on a Tin Roof', '77']];
const __stMINE = 5;
function __stC(v) { return Math.max(0, Math.min(1, v)); }
function __stW_(v, a, b) { return __stC((v - a) / (b - a)); }
function __stE(k) { const t = __stC(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function __stQ(v) { return Math.round(__stC(v) * 30) / 30; }
const __stRowY = (i) => 76 + i * __stRH;
function __stTable(c, W, H, s) {
  s = s || {};
  // the name and the count at the head
  if ((s.name || 0) > .01) { c.fillStyle = `rgba(255,226,204,${s.name})`; rr(c, 8, 6, 120, 30, 6); c.fill(); }
  txt(c, 'VIDEOS', 16, 22, 18, { font: 'cond', weight: 800, col: __stK.INK, base: 'middle', track: .14 });
  if (s.scan != null) txt(c, `${Math.round(s.scan).toLocaleString('en-US')} READ`, W - 16, 22, 16, { font: 'cond', weight: 800, col: __stK.INK, align: 'right', base: 'middle', track: .06 });
  else txt(c, `${Math.round(s.rows ?? 800000000).toLocaleString('en-US')} ROWS`, W - 16, 22, 16, { font: 'cond', weight: 800, col: __stK.ORA, align: 'right', base: 'middle', track: .06 });
  const cx = [16, 140, W - 16];
  // the LIKES column lit
  if ((s.col || 0) > .01) { c.fillStyle = `rgba(255,226,204,${s.col})`; rr(c, W - 100, 40, 92, H - 48, 6); c.fill(); }
  ['ID', 'TITLE', 'LIKES'].forEach((h, i) => txt(c, h, cx[i], 52, 12, { font: 'cond', weight: 800, col: __stK.SOFT, align: i === 2 ? 'right' : 'left', base: 'middle', track: .14 }));
  __stROWS.forEach((r, i) => {
    const y = __stRowY(i), mine = i === __stMINE, grey = s.sweep != null && s.sweep >= y && (s.greyA || 0) > .01;
    if (i % 2 && !mine) { c.fillStyle = __stK.ROW; c.fillRect(6, y - 13, W - 12, 26); }
    const col = grey ? __stK.GREY : __stK.INK;
    txt(c, r[0], cx[0], y + 1, 13, { font: 'mono', weight: 600, col, base: 'middle' });
    txt(c, r[1], cx[1], y + 1, 13, { font: 'sans', weight: 500, col, base: 'middle', max: W - 260 });
    const val = mine ? String(s.count ?? 41) : r[2];
    txt(c, val, cx[2], y + 1, mine ? 15 : 13, { font: 'mono', weight: mine ? 800 : 600, col: mine && (s.cgrn || 0) > .5 ? __stK.GRN : col, align: 'right', base: 'middle' });
  });
  // row 942 outlined
  if ((s.row || 0) > .01) { const y = __stRowY(__stMINE); c.save(); c.globalAlpha = s.row; c.strokeStyle = __stK.ORA; c.lineWidth = 3; rr(c, 4, y - 15, W - 8, 30, 6); c.stroke(); c.restore(); }
  // plan one's sweep: a bar racing down, the rows it passed grey
  if (s.sweep != null && s.sweep > 0) { c.fillStyle = `rgba(43,45,49,${.26 * (s.sweepA ?? 1)})`; c.fillRect(6, 64, W - 12, Math.min(H - 70, s.sweep - 64)); c.fillStyle = __stK.ORA; c.globalAlpha = s.sweepA ?? 1; c.fillRect(6, s.sweep - 3, W - 12, 6); c.globalAlpha = 1; }
}
function build(p) {
  const g = new THREE.Group(), U = {};
  U.table = card(__stW, __stD, __stTable, { t: 2, col: __stK.CARD, side: __stK.SIDE, r: 5, ppu: 6, state: {} });
  U.table.traverse(m => { if (m.isMesh && !m.userData.flat) m.castShadow = true; }); g.add(U.table);
  // the like's dot, arriving at the table's head
  U.dot = likeDot(6); U.dot.visible = false; g.add(U.dot);
  // the top ten, sliding out to the right
  const top = Array.isArray(p.top) && p.top.length ? p.top : ['Lo-fi Beats to Code To', 'Rain on a Tin Roof', 'Every Programming Language…', 'Cats vs. Cucumbers', 'The Moon, Up Close', 'Tiny Desk: The Basement', 'How to Fold a Shirt', 'Ocean Waves, 10 Hours', 'Learn SQL in 9 Minutes', 'Origami Crane, Slowly'];
  U.top = top.map((t, i) => { const o = card(250, 26, (c, W, H) => { txt(c, String(i + 1), 10, H / 2 + 1, 12, { font: 'mono', weight: 700, col: __stK.ORA, base: 'middle' }); txt(c, t, 34, H / 2 + 1, 12, { font: 'sans', weight: 500, col: __stK.INK, base: 'middle', max: W - 40 }); }, { t: 1.4, col: __stK.CARD, side: __stK.SIDE, r: 3, ppu: 8, state: 1 }); o.visible = false; g.add(o); return o; });
  // the planner and its two plans
  const pl = (Array.isArray(p.planner) ? p.planner : [-520, 300]).map(Number);
  U.pl = new THREE.Group(); U.pl.position.set(pl[0], 0, pl[1]); g.add(U.pl);
  U.pl.add(rbox(440, 12, 120, __stK.BLK, { r: 8, side: __stK.BLKS }));
  U.plFace = ink(430, 110, (c, W, H, s) => { s = s || {};
    logo(c, 'c-logo', 10, 8, 28, 28, (s.wake || 0) > .5 ? null : '#6b6f74'); txt(c, 'PLANNER', 46, 22, 14, { font: 'cond', weight: 800, col: (s.wake || 0) > .5 ? __stK.LT : '#6b6f74', base: 'middle', track: .24 });
    const line = (y, a, b, k, state) => { if (k <= .01) return; c.save(); c.globalAlpha = k; const col = state === 'grey' ? '#6b6f74' : state === 'on' ? '#7dffb0' : __stK.LT; txt(c, a, 14, y, 16, { font: 'mono', weight: 600, col, base: 'middle' }); txt(c, b, W - 14, y, 16, { font: 'mono', weight: 700, col, align: 'right', base: 'middle' }); if (state === 'grey') { c.strokeStyle = '#6b6f74'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(12, y); c.lineTo(W - 12, y); c.stroke(); } if (state === 'on') { c.strokeStyle = '#7dffb0'; c.lineWidth = 1.6; rr(c, 6, y - 13, W - 12, 26, 5); c.stroke(); } c.restore(); };
    line(56, 'Seq Scan on videos', '800,000,000 rows', s.l1 || 0, (s.g1 || 0) > .5 ? 'grey' : '');
    line(88, 'Index Scan on videos_pkey', '3 pages', s.l2 || 0, (s.c2 || 0) > .5 ? 'on' : '');
  }, { ppu: 8, lit: false, state: {} }); U.plFace.position.y = 12.1; U.plFace.material.depthWrite = false; U.pl.add(U.plFace);
  U.pl.traverse(m => { if (m.isMesh && !m.userData.flat) m.castShadow = true; });
  // the index: a tree of signposts with id ranges
  const tr = (Array.isArray(p.tree) ? p.tree : [0, -330]).map(Number);
  U.tr = new THREE.Group(); U.tr.position.set(tr[0], 0, tr[1]); g.add(U.tr);
  const nodes = [[0, -80, '1 – 800M', 1], [-150, 0, '1 – 450M', 0], [0, 0, '900 – 1,000', 1], [150, 0, '450M – 800M', 0], [-60, 80, '941', 0], [60, 80, '942', 1]];
  U.trLines = ink(420, 220, (c, W, H, s) => { s = s || {}; const k = s.k || 0; if (k <= .01) return; c.save(); c.globalAlpha = k; c.strokeStyle = '#9b9384'; c.lineWidth = 1.6; const P = (n) => [W / 2 + n[0], H / 2 + n[1]];
    [[0, 1], [0, 2], [0, 3], [2, 4], [2, 5]].forEach(([a, b]) => { const A = P(nodes[a]), B = P(nodes[b]); c.beginPath(); c.moveTo(A[0], A[1] + 14); c.lineTo(B[0], B[1] - 14); c.stroke(); }); c.restore(); }, { ppu: 6, state: {} });
  U.trLines.position.y = .05; U.trLines.material.depthWrite = false; U.tr.add(U.trLines);
  U.signs = nodes.map(([x, z, t, onPath]) => { const o = card(112, 28, (c, W, H, s) => { s = s || {}; if ((s.hot || 0) > .5) { c.fillStyle = __stK.WARM; rr(c, 0, 0, W, H, 4); c.fill(); } txt(c, t, W / 2, H / 2 + 1, 13, { font: 'mono', weight: 700, col: __stK.INK, align: 'center', base: 'middle' }); }, { t: 3, col: __stK.SIGN, side: __stK.SIDE, r: 4, ppu: 8, state: {} }); o.position.set(x, 0, z); o.traverse(m => { if (m.isMesh && !m.userData.flat) m.castShadow = true; }); o.visible = false; U.tr.add(o); return { o, onPath }; });
  U.hopDot = likeDot(5); U.hopDot.visible = false; U.tr.add(U.hopDot);
  U.hopTxt = ink(80, 30, (c, W, H, s) => { s = s || {}; if (!s.n) return; txt(c, String(s.n), W / 2, H / 2 + 1, 22, { font: 'mono', weight: 800, col: __stK.ORA, align: 'center', base: 'middle' }); }, { ppu: 8, state: {} });
  U.hopTxt.position.set(190, .05, -80); U.hopTxt.material.depthWrite = false; U.tr.add(U.hopTxt);
  // the latch on row 942 and the two likes waiting at it
  U.latch = new THREE.Mesh(new THREE.BoxGeometry(14, 14, 34), mat('#3a3d42')); U.latch.visible = false; g.add(U.latch);
  U.likes2 = [0, 1].map(() => { const d = likeDot(5); d.visible = false; g.add(d); return d; });
  U.done = ink(240, 30, (c, W, H, s) => { s = s || {}; if (!(s.a > .01)) return; c.globalAlpha = s.a; txt(c, 'TAPS 2  ·  LIKES +2', W / 2, H / 2 + 1, 20, { font: 'cond', weight: 800, col: __stK.GRN, align: 'center', base: 'middle', track: .12 }); }, { ppu: 8, state: {} });
  U.done.position.set(__stW / 2 + 140, .05, -__stD / 2 + __stRowY(__stMINE)); U.done.material.depthWrite = false; g.add(U.done);
  U.nodes = nodes; U.tree = tr;
  g.userData = U;
  return g;
}
function update(g, p, ch) {
  const U = g.userData, C = __stC, W = __stW_, E = __stE, Q = __stQ;
  const arrive = C(ch.arrive ?? 1), open = E(ch.open ?? 1), top = C(ch.top ?? 0), wake = C(ch.wake ?? 0), seq = C(ch.seq ?? 0), idx = C(ch.idx ?? 0), hops = Math.max(0, Math.min(3, ch.hops ?? 0)), lock = C(ch.lock ?? 0), pass = Math.max(0, Math.min(2, ch.pass ?? 0)), done = C(ch.done ?? 0);
  // the dot comes in from the left to the table's head, and sinks into it
  U.dot.visible = arrive > .002 && arrive < .98; U.dot.position.set(-__stW / 2 - 260 * (1 - E(arrive)), 2, -__stD / 2 + 22);
  U.table.visible = open > .002; U.table.scale.set(1, 1, Math.max(.001, open)); U.table.position.z = -__stD / 2 * (1 - open);
  const rowY = (i) => __stRowY(i);
  const sweepY = seq > .15 ? 64 + (__stD - 70) * E(W(seq, .15, .75)) : null;
  const scanning = seq > .12 && seq < .9;
  reink(U.table.userData.print, { scan: scanning ? Math.round(800000000 * E(W(seq, .15, .75)) / 1000) * 1000 : null, rows: Math.round(ch.rows ?? 800000000), name: Q(ch.name ?? 0), col: Q(ch.col ?? 0), row: Q(ch.row ?? 0), count: Math.round(ch.count ?? 41), cgrn: (ch.count ?? 41) > 41.5 ? 1 : 0, sweep: sweepY == null ? null : Math.round(sweepY), sweepA: Q(1 - W(seq, .85, 1)), greyA: Q(W(seq, .75, .9)) });
  // the top ten slide out of the table to its right, in order
  // (out of the table's near edge, one under another)
  U.top.forEach((o, i) => { const k = E(W(top, i * .06, i * .06 + .4)); o.visible = k > .002; o.position.set(-60, 2, __stD / 2 + 26 + i * 31 - (1 - k) * (40 + i * 31)); o.scale.setScalar(Math.max(.01, k)); });
  reink(U.plFace, { wake: wake, l1: Q(W(seq, 0, .15)), g1: W(seq, .85, 1) > .5 ? 1 : 0, l2: Q(W(idx, 0, .3)), c2: idx > .6 ? 1 : 0 });
  U.pl.visible = wake > .002 || seq > 0 || idx > 0; U.pl.scale.setScalar(Math.max(.001, E(Math.min(1, wake * 3))));
  // the tree comes up with plan two; the dot hops it
  const tk = E(W(idx, .2, .7)); U.signs.forEach((S, i) => { S.o.visible = tk > .01; S.o.scale.setScalar(Math.max(.01, E(W(tk, i * .1, i * .1 + .5)))); });
  reink(U.trLines, { k: Q(tk) });
  const path = [0, 2, 5], hp = Math.min(2, Math.floor(hops)), hf = hops - hp;
  U.signs.forEach((S, i) => reink(S.o.userData.print, { hot: path.slice(0, Math.min(3, Math.floor(hops + 1e-6))).includes(i) ? 1 : 0 }));
  // hop 1: in to the root; hop 2: root → 900 – 1,000; hop 3: → 942 (then the row is outlined on the table)
  U.hopDot.visible = hops > .01 && hops < 2.995;
  if (U.hopDot.visible) { const N = U.nodes, pts = [[N[0][0], N[0][1] - 60], [N[0][0], N[0][1]], [N[2][0], N[2][1]], [N[5][0], N[5][1]]], i = Math.min(2, Math.floor(hops)), k = E(hops - i), a = pts[i], b = pts[i + 1];
    U.hopDot.position.set(a[0] + (b[0] - a[0]) * k, 6 + Math.sin(Math.PI * k) * 18, a[1] + (b[1] - a[1]) * k); }
  reink(U.hopTxt, { n: hops >= 2.9 ? 3 : hops >= 1.9 ? 2 : hops >= .9 ? 1 : 0 });
  // the latch and the two likes
  const ry = -__stD / 2 + rowY(__stMINE);
  U.latch.visible = lock > .01; U.latch.position.set(-__stW / 2 - 14, 7 + (1 - E(lock)) * 30, ry);
  // (wait 0 → 1: the two likes slide in to wait at the latch; default: there with the latch)
  const wt = ch.wait == null ? (lock > .5 ? 1 : 0) : C(ch.wait);
  U.likes2.forEach((d, i) => { const k = W(pass - i, 0, 1); d.visible = wt > .01 && k < .999; const wait = -__stW / 2 - 60 - i * 26, from = wait - 220; const x0 = from + (wait - from) * E(W(wt, i * .2, .8 + i * .2)); d.position.set(k > 0 ? x0 + (-__stW / 2 + 30 - x0) * E(k) : x0, 3, ry); });
  reink(U.done, { a: Q(done) });
}
