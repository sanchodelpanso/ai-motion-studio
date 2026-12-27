// Data structures, drawn (sorting video, the end): four small pencil drawings facing the viewer, side by side: an
// array (a row of boxes with numbers), a linked list (boxes joined by arrows), a hash table (four buckets, each with
// its chain), a B-tree (a node of two keys over three nodes). They draw on one after another; then each stands in a
// lane of its own (a dashed lane line, a start mark, a lane number), the next race's line-up.
//   in 0…4     how many have drawn on (fractional: the one drawing)
//   lanes 0…1  the lanes drawn in under them
const __sc = (v) => Math.max(0, Math.min(1, v));
function build(p, x) {
  const g = new THREE.Group(), CW = 1440, CH = 330;
  const card = DS.printFront(CW, CH, (c, w, h, st) => {
    if (!st) return;
    const box = (bx, by, bw, bh, t, a) => { if (a <= 0) return; c.save(); c.globalAlpha *= a; c.fillStyle = DS.color('cream'); c.beginPath(); KIT2D.rr(c, bx, by, bw, bh, 6); c.fill(); c.strokeStyle = DS.color('line'); c.lineWidth = 2; c.stroke(); if (t) DS.textEm(c, t, bx + bw / 2, by + bh / 2, 22, { face: 'numeral', align: 'center', base: 'middle', col: 'ink' }); c.restore(); };
    const arrow = (ax, ay, bx, by, a) => { if (a <= 0) return; c.save(); c.globalAlpha *= a; c.strokeStyle = DS.color('line'); c.lineWidth = 2; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke(); const an = Math.atan2(by - ay, bx - ax); c.beginPath(); c.moveTo(bx - 9 * Math.cos(an - 0.45), by - 9 * Math.sin(an - 0.45)); c.lineTo(bx, by); c.lineTo(bx - 9 * Math.cos(an + 0.45), by - 9 * Math.sin(an + 0.45)); c.stroke(); c.restore(); };
    const A = __sc(st.in), B = __sc(st.in - 1), C = __sc(st.in - 2), D = __sc(st.in - 3), CAP = 268;
    const cap = (t, cx, a) => { if (a > 0.3) { c.save(); c.globalAlpha *= a; DS.captionDraw(c, t, cx, CAP, { size: 19, spacing: 2, align: 'center' }); c.restore(); } };
    // the lanes: a dashed line under each drawing, a start mark at its left, its number
    const LN = __sc(st.lanes ?? 0), SPANS = [[10, 340], [370, 740], [770, 1010], [1040, 1430]];
    if (LN > 0) SPANS.forEach(([x0, x1], i) => { const a = __sc(LN * 2.2 - i * 0.4); if (a <= 0) return; c.save(); c.globalAlpha *= a; c.strokeStyle = DS.color('line'); c.lineWidth = 1.6; c.setLineDash([7, 6]); c.beginPath(); c.moveTo(x0, 300); c.lineTo(x0 + (x1 - x0) * a, 300); c.stroke(); c.setLineDash([]); c.lineWidth = 2.4; c.beginPath(); c.moveTo(x0, 286); c.lineTo(x0, 314); c.stroke(); DS.textEm(c, String(i + 1), x0 + 16, 316, 19, { face: 'numeral', align: 'left', base: 'middle', col: 'ink' }); c.restore(); });
    // an array
    [3, 8, 12, 17, 21].forEach((v, i) => box(20 + i * 62, 130, 58, 58, String(v), __sc(A * 5 - i))); cap('array', 20 + 152, A);
    // a linked list
    [3, 8, 12, 17].forEach((v, i) => { const bx = 380 + i * 92; box(bx, 130, 58, 58, String(v), __sc(B * 4 - i)); if (i < 3) arrow(bx + 60, 159, bx + 90, 159, __sc(B * 4 - i - 0.6)); }); cap('linked list', 380 + 167, B);
    // a hash table: buckets 0-3 (the number mod 4), each with its chain
    const HB = [[12, 8], [5, 17], [], [3]];
    HB.forEach((chain, i) => { const by = 44 + i * 52, a = __sc(C * 5 - i); box(780, by, 40, 44, '', a); if (a > 0) { c.save(); c.globalAlpha *= a; DS.textEm(c, String(i), 800, by + 22, 15, { face: 'numeral', align: 'center', base: 'middle', col: 'line' }); c.restore(); }
      chain.forEach((v, j) => { const bx = 862 + j * 74, b = __sc(C * 5 - i - 0.4 - j * 0.3); arrow(j ? bx - 22 : 822, by + 22, bx - 2, by + 22, b); box(bx, by, 50, 44, String(v), b); }); });
    cap('hash table', 890, C);
    // a B-tree: one node of two keys over three nodes of two
    const node = (cx, cy, keys, a) => { const nw = 50 * keys.length; box(cx - nw / 2, cy, nw, 44, '', a); if (a <= 0) return; c.save(); c.globalAlpha *= a; c.strokeStyle = DS.color('line'); c.lineWidth = 1.6; for (let k = 1; k < keys.length; k++) { c.beginPath(); c.moveTo(cx - nw / 2 + 50 * k, cy + 4); c.lineTo(cx - nw / 2 + 50 * k, cy + 40); c.stroke(); } keys.forEach((v, k) => DS.textEm(c, String(v), cx - nw / 2 + 25 + 50 * k, cy + 22, 22, { face: 'numeral', align: 'center', base: 'middle', col: 'ink' })); c.restore(); };
    const KIDS = [[1110, [3, 5]], [1235, [12, 15]], [1360, [21, 30]]];
    node(1235, 50, [8, 17], __sc(D * 3));
    KIDS.forEach(([kx, keys], i) => { const a = __sc(D * 3.6 - 1 - i * 0.6); arrow(1210 + i * 25, 96, kx, 170, a); node(kx, 172, keys, a); });
    cap('b-tree', 1235, D > 0.9 ? 1 : 0);
  }, { ppu: 2, state: null });
  card.position.set(0, CH / 2, 0); card.userData.face = 'camera'; g.add(card);
  g.userData.sc = { card };
  return g;
}
function update(o, p, ch, x) { const C = o.userData.sc.card, a = Math.max(0, ch.in ?? 4); C.visible = a > 0.01; DS.reprint(C, { in: +a.toFixed(3), lanes: +Math.max(0, ch.lanes ?? 0).toFixed(3) }); }
