// The chart (PS-07 tier 2, reading and measuring): a cream board standing on the ground line with ruled pencil axes,
// comparisons against the number of values: bubble's n(n−1)/2 and merge's n·log₂n as curves drawing on, the eight
// race results at n = 32 as dots (scripts/sorting/sim/sorts.js, seed 5), an x range that grows (the row getting
// longer), and a marker reading both curves at one n. Board 720 × 440, its face at z = 7.
//   in 0…1      the board stands up                 axes 0…1   the axes and their words rule on
//   c1 0…1      the n² curve draws on               c2 0…1     the n log n curve draws on
//   hot 0…2     which curve is the hero colour (1 n², 2 n log n, 0 neither; between: both fading)
//   dots 0…1    the race's eight results at n = 32  xmax       the x axis's last n (32 … 1000)
//   at          the marker's n                      atK 0…1    the marker shows
const CH = { w: 720, h: 440, pad: [104, 50, 40, 78] }; // left, top, right, bottom
const __cc = (v) => Math.max(0, Math.min(1, v));
const __fmt = (v) => Math.round(v).toLocaleString('en-US');
const __n2 = (n) => n * (n - 1) / 2, __nl = (n) => n * Math.log2(Math.max(1, n));
let __dots = null;
function chartDots() {
  if (__dots) return __dots;
  const input = SORT_INPUT(32, 5, 'shuffled');
  return (__dots = SORTS.map(a => ({ name: a === 'tim' ? '?' : a, v: SORT_RUN(a, input).ticks })));
}
function chartDraw(c, w, h, st) {
  if (!st) return;
  const [L, Tp, R, B] = CH.pad, x0 = L, x1 = w - R, y0 = h - B, y1 = Tp, xmax = Math.max(48, st.xmax), ymax = __n2(xmax) * 1.06;
  const X = (n) => x0 + (x1 - x0) * n / xmax, Y = (v) => y0 - (y0 - y1) * v / ymax, lw = DS.T.line.mark;
  c.save(); c.globalAlpha = 1;
  // the plot printed on the board: a cream ground quiets the board's own long strokes (they read as grid lines)
  c.fillStyle = DS.color('cream'); c.globalAlpha = 0.86 * __cc(st.axes * 3); c.fillRect(x0 + 2, y1 - 8, x1 - x0 + 6, y0 - y1 + 6); c.globalAlpha = 1;
  // axes, ruled on, and their words
  KIT2D.pline(c, x0, y0, x1, y0, __cc(st.axes * 2), { lw, seed: 3 }); KIT2D.pline(c, x0, y0, x0, y1, __cc(st.axes * 2 - 0.3), { lw, seed: 4 });
  if (st.axes > 0.6) {
    c.globalAlpha = __cc((st.axes - 0.6) / 0.4);
    DS.captionDraw(c, 'values in the row', (x0 + x1) / 2, y0 + 54, { size: 15, spacing: 2, align: 'center', col: 'ink' });
    c.save(); c.translate(x0 - 84, (y0 + y1) / 2); c.rotate(-Math.PI / 2); DS.captionDraw(c, 'comparisons', 0, 0, { size: 15, spacing: 2, align: 'center', col: 'ink' }); c.restore();
    // ticks: a round step that gives four or five on each axis
    const nice = (m) => { const e = Math.pow(10, Math.floor(Math.log10(m / 4))), f = m / 4 / e; return (f < 1.5 ? 1 : f < 3.5 ? 2.5 : f < 7.5 ? 5 : 10) * e; };
    const sx = nice(xmax), sy = nice(ymax);
    for (let n = sx; n <= xmax + 1e-6; n += sx) { KIT2D.pline(c, X(n), y0, X(n), y0 + 7, 1, { lw: 1.4, seed: 7 + n }); DS.textEm(c, __fmt(n), X(n), y0 + 24, 16, { face: 'code', align: 'center', base: 'middle', col: 'ink' }); }
    for (let v = sy; v <= ymax + 1e-6; v += sy) { KIT2D.pline(c, x0 - 7, Y(v), x0, Y(v), 1, { lw: 1.4, seed: 9 + v }); DS.textEm(c, __fmt(v), x0 - 12, Y(v), 16, { face: 'code', align: 'right', base: 'middle', col: 'ink' }); }
    c.globalAlpha = 1;
  }
  // the curves, drawing on from n = 0; the hero one in the lane's colour, the other graphite
  const curve = (fn, p, hero, label, seed) => {
    if (p <= 0) return;
    const pts = []; for (let i = 0; i <= 80; i++) { const n = xmax * i / 80; pts.push([X(n), Y(fn(n))]); }
    const end = p * 80, col = hero > 0.5 ? DS.color('hero') : DS.color('line');
    c.strokeStyle = col; c.lineWidth = hero > 0.5 ? 4 : 2.6; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath();
    for (let i = 0; i <= Math.ceil(end); i++) { const k = Math.min(i, end), a = pts[Math.floor(k)], b = pts[Math.min(80, Math.ceil(k))], f = k - Math.floor(k), q = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; if (i) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); }
    c.stroke();
    if (p >= 0.98) {
      // at 60 % of the way along, above the curve (the end is the marker's)
      const q = pts[48], col = hero > 0.5 ? 'hero' : 'ink', sup = label.endsWith('^2'), txt = sup ? label.slice(0, -2) : label, lx = q[0] - (sup ? 30 : 4), ly = q[1] - (sup ? 16 : 12);
      DS.textEm(c, txt, lx, ly, 28, { face: 'strong', align: 'right', base: 'bottom', col });
      if (sup) DS.textEm(c, '2', lx + 16, ly - 16, 17, { face: 'strong', align: 'right', base: 'bottom', col });
    }
  };
  curve(__n2, st.c1, st.hot === 1 ? 1 : 0, 'n^2', 21); curve(__nl, st.c2, st.hot === 2 ? 1 : 0, 'n log n', 22);
  // the race's results at n = 32: dots, each with its name
  if (st.dots > 0) {
    c.globalAlpha = st.dots;
    const ds = chartDots().map(d => ({ ...d, y: Y(d.v) })).sort((a, b) => b.y - a.y), x = X(32), gap = 23;
    // labels from the bottom up, each at least a line above the one under it (two equal counts share one label)
    const rows = []; for (const d of ds) { const same = rows.find(r => r.v === d.v); if (same) { same.name += ' · ' + d.name; continue; } const ly = Math.min(d.y, rows.length ? rows.at(-1).ly - gap : d.y); rows.push({ ...d, ly }); }
    for (const r of rows) {
      const hero = r.name === '?'; c.fillStyle = DS.color(hero ? 'hero' : 'line'); c.beginPath(); c.arc(x, r.y, 5.5, 0, Math.PI * 2); c.fill();
      const la = st.dots * (1 - __cc(st.c2 * 4)) * (xmax <= 64 ? 1 : 0);
      if (la > 0.01) { c.save(); c.globalAlpha *= la; KIT2D.pline(c, x - 8, r.y, x - 30, r.ly, 1, { lw: 1.2, seed: 40 + r.v }); DS.textEm(c, r.name, x - 36, r.ly, 18, { face: 'code', align: 'right', base: 'middle', col: hero ? 'hero' : 'ink' }); c.restore(); }
    }
    c.globalAlpha = 1;
  }
  // the marker: a dashed rule at n, each curve's count beside it
  if (st.atK > 0 && st.at > 0) {
    c.globalAlpha = st.atK; const x = X(Math.min(st.at, xmax));
    c.setLineDash([7, 7]); KIT2D.pline(c, x, y0, x, y1, 1, { lw: 1.6, seed: 31 }); c.setLineDash([]);
    const left = x > (x0 + x1) / 2, side = left ? -1 : 1, al = left ? 'right' : 'left';
    DS.textEm(c, `n = ${__fmt(st.at)}`, x, y1 - 18, 16, { face: 'code', align: left ? 'right' : 'center', base: 'middle', col: 'ink' });
    [[__n2, st.hot === 1], [__nl, st.hot === 2]].forEach(([fn, hero], i) => { const v = fn(st.at), y = Math.min(y0 - 44, Math.max(y1 + 16, Y(v))); c.fillStyle = DS.color(hero ? 'hero' : 'line'); c.beginPath(); c.arc(x, Y(v), 6, 0, Math.PI * 2); c.fill(); DS.textEm(c, __fmt(v), x + side * 16, y + (i ? -10 : -4), 26, { face: 'numeral', align: al, base: 'middle', col: hero ? 'hero' : 'ink' }); });
    // the gap between the two counts: a brace beside the rule and how many times over
    if (st.gap > 0) {
      // (on the readouts' side of the rule, between them: the brace clear of both numbers, the words beside it)
      const ya = Y(__n2(st.at)) + 44, yb = Y(__nl(st.at)) - 30, bx = x + side * 22, ratio = Math.round(__n2(st.at) / __nl(st.at));
      c.globalAlpha = st.atK * st.gap;
      KIT2D.pline(c, bx, ya, bx, yb, __cc(st.gap * 1.6), { lw: DS.T.line.mark, seed: 91 });
      KIT2D.pline(c, bx, ya, bx - side * 10, ya, 1, { lw: DS.T.line.mark, seed: 92 }); KIT2D.pline(c, bx, yb, bx - side * 10, yb, 1, { lw: DS.T.line.mark, seed: 93 });
      if (st.gap > 0.6) { c.globalAlpha = st.atK * __cc((st.gap - 0.6) / 0.4); DS.textEm(c, `${ratio}× more`, bx + side * 18, ya + (yb - ya) * 0.72, 34, { face: 'numeral', align: al, base: 'middle', col: 'hero' }); }
    }
    c.globalAlpha = 1;
  }
  c.restore();
}
function build(p, x) {
  const g = new THREE.Group(), board = DS.plate(CH.w, CH.h, 14, { fill: 'cream', r: 8, seed: 70 });
  g.add(board);
  const face = DS.decal(board, chartDraw, { ppu: 3, state: null });
  DS.smudge(board, { spread: 1.05 });
  g.userData.chart = { board, face };
  return g;
}
function update(o, p, ch, x) {
  const C = o.userData.chart, k = __cc(ch.in ?? 1);
  C.board.visible = k > 0.01; C.board.rotation.x = -(1 - k) * Math.PI / 2; C.board.scale.setScalar(0.85 + 0.15 * k);
  const hot = ch.hot ?? 0, r = (v, d = 3) => +(+v).toFixed(d);
  DS.reprint(C.face, { axes: r(__cc(ch.axes ?? 1)), c1: r(__cc(ch.c1 ?? 0)), c2: r(__cc(ch.c2 ?? 0)), hot: hot > 1.5 ? 2 : hot > 0.5 ? 1 : 0, dots: r(__cc(ch.dots ?? 0)), xmax: Math.round(ch.xmax ?? 32), at: Math.round(ch.at ?? 0), atK: r(__cc(ch.atK ?? 0)), gap: r(__cc(ch.gap ?? 0)) });
}
