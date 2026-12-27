// Sorting, simulated (the sorting race, video 1): every algorithm runs on the same input and leaves a trace with one
// tick per comparison, the race's clock. The row is always a reordering of the same values (merges and insertions
// move values by rotation, never by copying), so every frame shows each value once. Self-contained, no imports: the
// board's parts include this file as it is, and the website can later.
//   SORT_INPUT(n, seed, kind)  → values 1…n; kind 'shuffled' | 'nearly' (sorted, a few neighbours swapped) | 'reversed'
//   SORT_RUN(name, input)      → { name, n, ticks, frames: Uint8Array (ticks + 1) × n, the row before each comparison
//                                  and at the end; pairs: Int16Array ticks × 2, the two places compared at each tick;
//                                  spans: Int16Array ticks × 2, the part of the row being worked on [lo, hi); held:
//                                  Int16Array ticks, the place of the value the algorithm holds (selection's smallest
//                                  so far, insertion's value moving left, heap's sinking parent, quick's pivot), or -1;
//                                  bound: Int16Array ticks, quick's partition line (the places [lo, bound) hold values
//                                  smaller than the pivot, [bound, j) the larger ones), or -1 }
//   SORT_PLACED(run, k)        → how many places hold their final value at tick k
//   SORTS                      → the names, in the race's lane order
const SORTS = ['bubble', 'selection', 'insertion', 'shell', 'merge', 'heap', 'quick', 'tim'];

function SORT_INPUT(n = 64, seed = 7, kind = 'shuffled') {
  let s = seed >>> 0 || 1;
  const rnd = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  const a = Array.from({ length: n }, (_, i) => i + 1);
  if (kind === 'reversed') return a.reverse();
  // almost in order, visibly: sorted, with two tall values moved early (31 to place 3 and 24 to place 14 of 32)
  if (kind === 'almost') { for (const [from, to] of [[n - 2, Math.round(n / 16)], [Math.round(n * 0.75) - 1, Math.round(n * 0.42)]]) { const [v] = a.splice(from, 1); a.splice(to, 0, v); } return a; }
  if (kind === 'nearly') { for (let k = 0; k < Math.max(1, Math.round(n / 16)); k++) { const i = Math.floor(rnd() * (n - 1)); [a[i], a[i + 1]] = [a[i + 1], a[i]]; } return a; }
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

function SORT_RUN(name, input) {
  const a = input.slice(), n = a.length, rec = [], pairs = [], spans = [], held = [], bound = [];
  // what the algorithm is working on (set before its comparisons): the span [S0, S1) and the held place H
  let S0 = 0, S1 = n, H = -1, Bd = -1;
  const span = (lo, hi, h = -1) => { S0 = lo; S1 = hi; H = h; };
  // a tick: is the value at i smaller than the value at j? (the row is recorded as it was before the comparison)
  const lt = (i, j) => { rec.push(a.slice()); pairs.push(i, j); spans.push(S0, S1); held.push(H); bound.push(Bd); return a[i] < a[j]; };
  const swap = (i, j) => { const t = a[i]; a[i] = a[j]; a[j] = t; };
  // the value at `from` moves to `to` (to < from), the ones between step right by one
  const rot = (to, from) => { const v = a[from]; for (let k = from; k > to; k--) a[k] = a[k - 1]; a[to] = v; };
  // merge the sorted runs [lo, mid) and [mid, hi) in place: the same comparisons as a merge through a buffer
  const merge = (lo, mid, hi) => { span(lo, hi); let i = lo, j = mid; while (i < j && j < hi) { if (lt(j, i)) { rot(i, j); j++; } i++; } };
  const algos = {
    bubble() { for (let end = n - 1; end > 0; end--) { span(0, end + 1); let moved = false; for (let i = 0; i < end; i++) if (lt(i + 1, i)) { swap(i, i + 1); moved = true; } if (!moved) break; } },
    selection() { for (let i = 0; i < n - 1; i++) { let m = i; for (let j = i + 1; j < n; j++) { span(i, n, m); if (lt(j, m)) m = j; } if (m !== i) swap(i, m); } },
    insertion() { for (let i = 1; i < n; i++) for (let j = i; j > 0; j--) { span(0, i + 1, j); if (!lt(j, j - 1)) break; swap(j, j - 1); } },
    // Ciura's gaps; the span is the pair a gap apart
    shell() { for (const g of [57, 23, 10, 4, 1].filter(g => g < n)) for (let i = g; i < n; i++) for (let j = i; j >= g; j -= g) { span(j - g, j + 1, j); if (!lt(j, j - g)) break; swap(j, j - g); } },
    merge() { const sort = (lo, hi) => { if (hi - lo < 2) return; const mid = (lo + hi) >> 1; sort(lo, mid); sort(mid, hi); merge(lo, mid, hi); }; sort(0, n); },
    heap() {
      const down = (i, size) => { for (;;) { span(0, size, i); let m = i; const l = 2 * i + 1, r = l + 1; if (l < size && lt(m, l)) m = l; if (r < size && lt(m, r)) m = r; if (m === i) return; swap(i, m); i = m; } };
      for (let i = (n >> 1) - 1; i >= 0; i--) down(i, n);
      for (let end = n - 1; end > 0; end--) { swap(0, end); down(0, end); }
    },
    // the middle value as the pivot, moved to the end; Lomuto's partition
    quick() {
      const sort = (lo, hi) => {
        if (lo >= hi) return;
        swap((lo + hi) >> 1, hi); let i = lo; span(lo, hi + 1, hi);
        for (let j = lo; j < hi; j++) { Bd = i; if (lt(j, hi)) { swap(i, j); i++; } }
        Bd = -1; swap(i, hi); sort(lo, i - 1); sort(i + 1, hi);
      };
      sort(0, n - 1);
    },
    // simplified Timsort: natural runs (a falling one reversed), each grown to minrun by binary insertion, merged by the
    // run stack's rules; no galloping (it changes little at this size)
    tim() {
      let r = 0, m = n; while (m >= 64) { r |= m & 1; m >>= 1; } const minrun = m + r, runs = [];
      const mergeAt = (s) => { const A = runs[s], B = runs[s + 1]; merge(A.at, B.at, B.at + B.len); runs.splice(s, 2, { at: A.at, len: A.len + B.len }); };
      const collapse = () => {
        while (runs.length > 1) {
          let s = runs.length - 2;
          if ((s > 0 && runs[s - 1].len <= runs[s].len + runs[s + 1].len) || (s > 1 && runs[s - 2].len <= runs[s - 1].len + runs[s].len)) { if (runs[s - 1].len < runs[s + 1].len) s--; }
          else if (runs[s].len > runs[s + 1].len) break;
          mergeAt(s);
        }
      };
      for (let lo = 0; lo < n;) {
        let hi = lo + 1; span(lo, n);
        if (hi < n) {
          if (lt(hi, lo)) { while (hi + 1 < n && lt(hi + 1, hi)) hi++; for (let x = lo, y = hi; x < y; x++, y--) swap(x, y); }
          else while (hi + 1 < n && !lt(hi + 1, hi)) hi++;
        }
        hi++;
        for (const end = Math.min(n, lo + minrun); hi < end; hi++) { span(lo, hi + 1, hi); let l = lo, h = hi; while (l < h) { const mid = (l + h) >> 1; if (lt(hi, mid)) h = mid; else l = mid + 1; } rot(l, hi); }
        runs.push({ at: lo, len: hi - lo }); collapse(); lo = hi;
      }
      while (runs.length > 1) mergeAt(runs.length - 2);
    },
  };
  if (!algos[name]) throw new Error(`no sort "${name}"`);
  algos[name]();
  rec.push(a.slice());
  for (let k = 0; k < n; k++) if (a[k] !== k + 1) throw new Error(`${name} did not sort`);
  const ticks = pairs.length / 2, frames = new Uint8Array((ticks + 1) * n);
  rec.forEach((row, k) => frames.set(row, k * n));
  return { name, n, ticks, frames, pairs: Int16Array.from(pairs), spans: Int16Array.from(spans), held: Int16Array.from(held), bound: Int16Array.from(bound) };
}
function SORT_PLACED(run, k) { const n = run.n, at = Math.min(run.ticks, Math.max(0, k | 0)) * n; let c = 0; for (let i = 0; i < n; i++) if (run.frames[at + i] === i + 1) c++; return c; }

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
