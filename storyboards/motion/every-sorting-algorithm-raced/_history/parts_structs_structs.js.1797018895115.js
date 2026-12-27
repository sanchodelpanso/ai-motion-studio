// Sorting, simulated (the sorting race, video 1): every algorithm runs on the same input and leaves a trace with one
// tick per comparison, the race's clock. The row is always a reordering of the same values (merges and insertions
// move values by rotation, never by copying), so every frame shows each value once. Self-contained, no imports: the
// board's parts include this file as it is, and the website can later.
//   SORT_INPUT(n, seed, kind)  → values 1…n; kind 'shuffled' | 'almost' (two tall values moved early) | 'nearly'
//                                (sorted, a few neighbours swapped) | 'reversed' | 'sorted'
//   (quickfirst: quick sort with the first value as the pivot; tim's binary search leaves the range it still searches, [l, h), as the span)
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
  if (kind === 'sorted') return a;
  // natural runs: the shuffled values cut into stretches of uneven length, each already in order (one in three falling)
  if (kind === 'runs') { for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } const out = []; for (let at = 0, r = 0; at < n; r++) { const len = Math.min(n - at, Math.round(n * (0.03 + rnd() * 0.12))); const part = a.slice(at, at + len).sort((x, y) => x - y); if (r % 3 === 2) part.reverse(); out.push(...part); at += len; } return out; }
  // almost in order, visibly: sorted, with two tall values moved early (31 to place 3 and 24 to place 14 of 32)
  if (kind === 'almost') { for (const [from, to] of [[n - 2, Math.round(n / 16)], [Math.round(n * 0.75) - 1, Math.round(n * 0.42)]]) { const [v] = a.splice(from, 1); a.splice(to, 0, v); } return a; }
  if (kind === 'nearly') { for (let k = 0; k < Math.max(1, Math.round(n / 16)); k++) { const i = Math.floor(rnd() * (n - 1)); [a[i], a[i + 1]] = [a[i + 1], a[i]]; } return a; }
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// every > 1: the row is kept only every that many ticks (frames[q] is the row before tick q·every; a big row)
function SORT_RUN(name, input, every = 1) {
  const a = input.slice(), n = a.length, rec = [], pairs = [], spans = [], held = [], bound = [];
  // what the algorithm is working on (set before its comparisons): the span [S0, S1) and the held place H
  let S0 = 0, S1 = n, H = -1, Bd = -1;
  const span = (lo, hi, h = -1) => { S0 = lo; S1 = hi; H = h; };
  // a tick: is the value at i smaller than the value at j? (the row is recorded as it was before the comparison)
  const lt = (i, j) => { if ((pairs.length / 2) % every === 0) rec.push(a.slice()); pairs.push(i, j); spans.push(S0, S1); held.push(H); bound.push(Bd); return a[i] < a[j]; };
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
    quick() { this.__quick((lo, hi) => (lo + hi) >> 1); },
    quickfirst() { this.__quick((lo) => lo); },
    __quick(pick) {
      const sort = (lo, hi) => {
        if (lo >= hi) return;
        swap(pick(lo, hi), hi); let i = lo; span(lo, hi + 1, hi);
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
        for (const end = Math.min(n, lo + minrun); hi < end; hi++) { let l = lo, h = hi; while (l < h) { const mid = (l + h) >> 1; span(l, h, hi); if (lt(hi, mid)) h = mid; else l = mid + 1; } rot(l, hi); }
        runs.push({ at: lo, len: hi - lo }); collapse(); lo = hi;
      }
      while (runs.length > 1) mergeAt(runs.length - 2);
    },
  };
  if (!algos[name] || name.startsWith('__')) throw new Error(`no sort "${name}"`);
  algos[name]();
  rec.push(a.slice());
  for (let k = 0; k < n; k++) if (a[k] !== k + 1) throw new Error(`${name} did not sort`);
  const ticks = pairs.length / 2, frames = new (n > 255 ? Uint16Array : Uint8Array)(rec.length * n);
  rec.forEach((row, k) => frames.set(row, k * n));
  return { name, n, ticks, every, frames, pairs: Int16Array.from(pairs), spans: Int16Array.from(spans), held: Int16Array.from(held), bound: Int16Array.from(bound) };
}
function SORT_PLACED(run, k) { const n = run.n, at = Math.min(run.ticks, Math.max(0, k | 0)) * n; let c = 0; for (let i = 0; i < n; i++) if (run.frames[at + i] === i + 1) c++; return c; }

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
    const cap = (t, cx, a) => { if (a > 0.3) { c.save(); c.globalAlpha *= a; DS.captionDraw(c, t, cx, CAP, { size: 14, spacing: 2, align: 'center' }); c.restore(); } };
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
