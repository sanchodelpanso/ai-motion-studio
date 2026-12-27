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

// The stage (sorting video, the array-ops pattern of docs/channel-design-system-plan.md PS-07): one row of the race's
// values as columns, sorted by one algorithm a comparison a tick (scripts/sorting/sim/sorts.js, put in front of this
// file when the part is pushed). Same units as the race (scripts/sorting/parts/race.js): a column 21 wide every 24,
// value v stands 6 + 3.2·v tall, so a lane of the race and this row are the same thing. The row runs along x round the
// part's origin, on the ground line, facing +z.
//   params: algo (bubble…tim), kind (shuffled | almost | nearly | reversed), n, seed, name (the chip's text; algo if
//   empty), held (what the held pointer says: '' = the algorithm's own word)
//   in 0…1       the columns dropped in, left to right          name 0…1   the name chip, over the row's left end
//   meter 0…1    the counter card, over the row's right end      tick       the clock, in comparisons
//   follow 0…1   the counter card slides over place `followAt` (a close shot keeps the count in view)
//   hot 0…1      the compared pair in the hero colour            values 0…1 each column's value on its face
//   index 0…1    the places, 0 … n−1, printed on the paper in front of the row
//   ptr 0…1      pointers under the row: the compared places (i, j) and the held one (min, key, pivot, parent)
//   bracket 0…1  the compare bracket over the pair               arcs 0…1   the swap arcs over the values that move
//   verdict 0…1  the compare's outcome on the bracket: swap / shift / take (hero) or keep, new min… (graphite)
//   frame 0…1    the frame: corner marks round the part being worked on
//   lift 0…1     slow moves: a moving value lifts (5 → 40), slides, lands, one after the other
//   pause 0…1    slow ticks: the first part of each tick (up to 35 %) compares, then the values move
// A slow tick: the pointers glide to the new pair, the pair washes in, the bracket draws, the count goes up by one and
// the verdict shows; then the movers lift, slide and land. Nothing pops at a tick's start.
//   sides 0…1    quick's partition: under the row, the places holding values smaller than the pivot and those
//                holding larger ones, each with its bracket and word
//   wave 0…1     the hero wash crossing the row left to right (a finished row), gone at both ends
//   loop 0…1     the pencil loop round the counter card
//   carry 0…1    the compared pair's hero wash only on its larger value (bubble's carried number)
//   flag 0…1     the `swapped` flag at the row's right end: down at a pass's start, up at the pass's first move
//   floor 0…1    a faint dashed floor mark with `?` under the counter card (floorN > 0: that number instead of `?`)
//   floorA 0…1   the floor mark's strength: 0.35 pencilled faintly, 1 sharp (default)
//   m1 m2 m3     the memo lines left of the counter card (params.memo: lines split by '|', a leading '*' orange), each
//                line's darkness (0.35 pencilled faintly, 1 dark)
//   tally 0…1    under the memo: how many ticks so far moved values (params.tally: 'swaps', 'slides') and, with
//                params.tally2 ('stops'), how many did not
//   travel 0…1   each value's slide in an insertion sort, as an arc under the row from where it was taken to where it
//                landed, one after the other (params.travelOnly: only these values, '1,5')
//   marked 0…1   the values in params.mark ('31,23') washed in the hero colour
//   links 0…1    shell's gap group: arcs over the columns `gap` places apart, from place `gapAt`
//   rename 0…1   the name chip flips over to params.name2
// More params: tall (units a value adds to its column, 3.2 as in the race), chips (the name chip's and counter
// card's size, ×), plane ('front': places, pointers and the frame stand in the picture plane under the ground line,
// for a flat front view; 'paper': they lie on the paper in front of the row, for a view from above)
const ST = { step: 24, w: 21, h: (v) => 6 + 3.2 * v };
const __st = {};
const __h = (p) => { const t = p.tall || 3.2; return (v) => 6 + t * v; };
const __front = (p) => (p.plane || 'front') === 'front';
// per tick: where its pass started, whether it moved anything, whether its pass moved anything before it
function __passes(run) {
  if (run.__ps) return run.__ps;
  const n = run.n, T = run.ticks, start = new Int32Array(T + 1), moved = new Uint8Array(T + 1), before = new Uint8Array(T + 1);
  for (let k = 0; k < T; k++) {
    let m = 0; for (let i = 0; i < n && !m; i++) m = run.frames[k * n + i] !== run.frames[(k + 1) * n + i] ? 1 : 0;
    moved[k] = m; start[k] = k > 0 && run.pairs[2 * k] > run.pairs[2 * k - 2] ? start[k - 1] : k;
    before[k] = k === start[k] ? 0 : (before[k - 1] | moved[k - 1]);
  }
  start[T] = T ? start[T - 1] : 0; before[T] = T ? (before[T - 1] | moved[T - 1]) : 0;
  const cum = new Int32Array(T + 1); for (let k = 0; k < T; k++) cum[k + 1] = cum[k] + moved[k];
  return run.__ps = { start, moved, before, cum };
}
function stageRun(p) {
  const key = `${p.algo}|${p.kind}|${p.n}|${p.seed}`;
  return __st[key] ??= SORT_RUN(p.algo || 'bubble', SORT_INPUT(p.n || 32, p.seed || 5, p.kind || 'shuffled'));
}
const __sx = (n, k) => (k - (n - 1) / 2) * ST.step;
const __back = (p) => 1 + 2.70158 * Math.pow(p - 1, 3) + 1.70158 * Math.pow(p - 1, 2);
const __e = (p) => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2, __c = (v) => Math.max(0, Math.min(1, v));
const HELD = { selection: 'min', insertion: 'key', shell: 'key', heap: 'parent', quick: 'pivot', quickfirst: 'pivot', tim: 'key' };
// insertion's slides: how many earlier values are bigger than each value of the input (where it lands, that many left)
function __slides(p) { const a = SORT_INPUT(p.n || 32, p.seed || 5, p.kind || 'shuffled'); return a.map((v, i) => { let d = 0; for (let j = 0; j < i; j++) if (a[j] > v) d++; return [v, i, d]; }); }
// the row at a fractional tick: per value [x, lift, dz]; the pair compared, the span, the held place, the movers. A
// value that moves steps out of the row in depth while it travels (left-going in front, right-going behind) and
// lifts, so no column passes through another
// pause: the share of each tick spent comparing before anything moves (0 fast … 0.6 slow)
function stageAt(run, t, lift, pause = 0) {
  const n = run.n, k = Math.max(0, Math.min(run.ticks, Math.floor(t))), f0 = t >= run.ticks ? 0 : __c(t - k), f = f0 <= pause ? 0 : (f0 - pause) / (1 - pause), a = k * n, b = Math.min(run.ticks, k + 1) * n;
  const pa = new Int16Array(n), pb = new Int16Array(n);
  for (let i = 0; i < n; i++) { pa[run.frames[a + i] - 1] = i; pb[run.frames[b + i] - 1] = i; }
  // fast: rise and slide together; slow (lift 1): lift over the first quarter, slide, land over the last quarter
  const ramp = (u) => u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u);
  const e = __e(f) * (1 - lift) + __e(__c((f - 0.25) / 0.5)) * lift, arc = Math.sin(Math.PI * f) * (1 - lift) + Math.min(ramp(f / 0.25), ramp((1 - f) / 0.25)) * lift, out = [], movers = [];
  for (let v = 0; v < n; v++) {
    const i0 = pa[v], i1 = pb[v];
    if (i0 === i1) { out.push([__sx(n, i0), 0, 0]); continue; }
    movers.push([v, i0, i1]);
    out.push([__sx(n, i0) + (__sx(n, i1) - __sx(n, i0)) * e, arc * (5 + 35 * lift), arc * (i1 < i0 ? 1 : -1) * Math.min(30, 14 + 4 * Math.abs(i1 - i0))]);
  }
  const live = k < run.ticks, at = (q) => run.frames[a + q] - 1;
  const span = live ? [run.spans[2 * k], run.spans[2 * k + 1]] : [0, n], span1 = k + 1 < run.ticks ? [run.spans[2 * k + 2], run.spans[2 * k + 3]] : span;
  return {
    at: out, f, f0, k, live, movers: movers.sort((x, y) => Math.abs(y[2] - y[1]) - Math.abs(x[2] - x[1])),
    cmp: live ? [run.pairs[2 * k], run.pairs[2 * k + 1]] : null, cmpV: live ? [at(run.pairs[2 * k]), at(run.pairs[2 * k + 1])] : null,
    held: live ? run.held[k] : -1, held1: k + 1 < run.ticks ? run.held[k + 1] : -1, span: span.map((s, q) => s + (span1[q] - s) * e), frame: (q) => run.frames[a + q],
    prev: k > 0 && k <= run.ticks ? { cmp: [run.pairs[2 * k - 2], run.pairs[2 * k - 1]], cmpV: [run.frames[a - n + run.pairs[2 * k - 2]] - 1, run.frames[a - n + run.pairs[2 * k - 1]] - 1], held: run.held[k - 1] } : null,
  };
}

function build(p, x) {
  const g = new THREE.Group(), run = stageRun(p), n = run.n, X = (k) => __sx(n, k), W = ST.w, HH = __h(p), FR = __front(p), K = p.chips || 1;
  const x0 = X(0) - ST.step / 2, x1 = X(n - 1) + ST.step / 2;
  const bars = DS.bars(Array.from({ length: n }, (_, v) => HH(v + 1)), 1, { w: W, d: W, r: 4, seed: 11 });
  g.add(bars);
  g.add(DS.ground({ x0: x0 - 30, x1: x1 + 30, z: W / 2 + 2 }));
  g.add(DS.mark('under', (c, m) => {
    const segs = Math.ceil(n / 4);
    for (let s = 0; s < segs; s++) {
      const xa = x0 + s * (x1 - x0) / segs, xb = xa + (x1 - x0) / segs, A = m.at([xa, 0, 0]), B = m.at([xb, 0, 0]), F = m.at([xa, 0, 14]);
      KIT2D.smudge(c, (A[0] + B[0]) / 2, (A[1] + B[1]) / 2 + 2, Math.abs(B[0] - A[0]) * 1.08, { h: Math.max(4, Math.abs(F[1] - A[1]) * 1.6), a: 0.85, seed: 40 + s });
    }
  }, {}));
  // each value's number on its column's face
  const vals = Array.from({ length: n }, (_, v) => {
    const m = DS.printFront(W - 2, 16, (c, w, h) => DS.textEm(c, String(v + 1), w / 2, h / 2, 12, { face: 'numeral', align: 'center', base: 'middle', col: 'ink' }), { ppu: 8 });
    m.visible = false; g.add(m); return m;
  });
  // the places, printed on the paper in front of the row
  const index = (FR ? DS.printFront : DS.print)(x1 - x0, 16, (c, w, h) => { for (let k = 0; k < n; k++) DS.textEm(c, String(k), (X(k) - x0) * w / (x1 - x0), h / 2, FR ? 11 : 9, { face: 'code', align: 'center', base: 'middle', col: 'muted' }); }, { ppu: 6 });
  if (FR) index.position.set((x0 + x1) / 2, -16, W / 2 + 1); else index.position.set((x0 + x1) / 2, 0.3, W / 2 + 16);
  index.visible = false; g.add(index);
  // pointers: chips standing on the paper in front of the places, an arrow up to the place
  const ptrOf = (txt) => { const o = { size: 16, fill: 'cream', txt: 'ink' }, s = DS.chipSize(txt, o), m = DS.printFront(s[0] + 10, s[1] + 12, (c, w, h) => DS.chipDraw(c, txt, w / 2 - 2, h / 2 - 3, o), { ppu: 6 }); m.userData.face = 'camera'; m.userData.ph = s[1] + 12; m.visible = false; g.add(m); return m; };
  const heldWord = p.held || HELD[p.algo] || 'key', PY = -66;
  const ptrs = { i: ptrOf('i'), j: ptrOf('j'), held: ptrOf(heldWord) };
  const ptrMark = DS.mark('over', (c, m) => {
    const st = m.state; if (!(st.a > 0.01)) return;
    c.save(); c.globalAlpha *= st.a;
    for (const [cx, px, ph, a] of st.xs) { c.globalAlpha = a; const [ax, ay] = FR ? m.at([cx, PY + ph / 2 + 3, W / 2 + 2]) : m.at([cx, ph + 3, W / 2 + 84]), [bx, by] = FR ? m.at([px, -27, W / 2 + 2]) : m.at([px, 0, W / 2 + 26]); KIT2D.flow(c, ax, ay, bx, by, 1, { lw: 2, dash: false, head: true, packet: false, seed: 31 }); }
    c.restore();
  }, { a: 0, xs: [] });
  g.add(ptrMark);
  // the compare bracket over the pair, and the swap arcs over the values that move
  const brMark = DS.mark('over', (c, m) => {
    const st = m.state; if (!(st.a > 0.01) || st.xa === undefined) return;
    const [ax, ay] = m.at([st.xa, st.ya, 0]), [bx, by] = m.at([st.xb, st.yb, 0]), y = Math.min(ay, by, m.at([(st.xa + st.xb) / 2, st.yt, 0])[1]) - 22, lw = DS.T.line.mark;
    c.save(); c.globalAlpha *= st.a;
    KIT2D.pline(c, ax, ay - 4, ax, y, 1, { lw, seed: 11 }); KIT2D.pline(c, ax, y, bx, y, 1, { lw, seed: 12 }); KIT2D.pline(c, bx, y, bx, by - 4, 1, { lw, seed: 13 });
    // the outcome over the bracket, the word grown from the bracket's middle
    if (st.wa > 0.01) {
      c.globalAlpha = st.a * st.wa; let yy = y - 8 - 4 * (1 - st.wa);
      if (st.word) { DS.textEm(c, st.word, (ax + bx) / 2, yy, 30, { face: 'strong', align: 'center', base: 'bottom', col: st.hot ? 'hero' : 'ink' }); yy -= 38; }
      if (st.cmp) DS.textEm(c, st.cmp, (ax + bx) / 2, yy, 34, { face: 'code', align: 'center', base: 'bottom', col: 'ink' });
    }
    c.restore();
  }, { a: 0 });
  const arcMark = DS.mark('over', (c, m) => {
    const st = m.state; if (!(st.a > 0.01)) return;
    c.save(); c.globalAlpha *= st.a;
    for (const [xa, xb, top, sd] of st.arcs) { const [ax, ay] = m.at([xa, top + 16, 0]), [bx, by] = m.at([xb, top + 16, 0]); KIT2D.flow(c, ax, ay, bx, by, st.p, { lw: 2, dash: false, head: true, packet: false, bend: Math.sign(bx - ax) * Math.min(0.32, 60 / (Math.abs(bx - ax) || 1)), seed: sd }); }
    c.restore();
  }, { a: 0, arcs: [], p: 0 });
  // the frame round the part being worked on: four corner marks on the paper
  const frMark = DS.mark('under', (c, m) => {
    const st = m.state; if (!(st.a > 0.01)) return;
    const za = -W / 2 - 10, zb = W / 2 + 8, arm = 26, lw = DS.T.line.mark, yt = HH(n) + 10, zf = W / 2 + 2;
    c.save(); c.globalAlpha *= st.a;
    [[st.x0, 1], [st.x1, -1]].forEach(([xx, s], q) => [[za, 1], [zb, -1]].forEach(([zz, t], r) => {
      const P = FR ? m.at([xx, r ? -5 : yt, zf]) : m.at([xx, 0, zz]), A = FR ? m.at([xx + s * arm, r ? -5 : yt, zf]) : m.at([xx + s * arm, 0, zz]), B = FR ? m.at([xx, r ? -5 + arm : yt - arm, zf]) : m.at([xx, 0, zz + t * arm * 0.8]);
      KIT2D.pline(c, A[0], A[1], P[0], P[1], 1, { lw, seed: 50 + q * 2 + r }); KIT2D.pline(c, P[0], P[1], B[0], B[1], 1, { lw, seed: 60 + q * 2 + r });
    }));
    c.restore();
  }, { a: 0, x0: 0, x1: 0 });
  // quick's two sides, drawn on the paper between the places and the pointers
  const sdMark = DS.mark('under', (c, m) => {
    const st = m.state; if (!(st.a > 0.01)) return;
    const z = W / 2 + 46, lw = DS.T.line.mark;
    c.save(); c.globalAlpha *= st.a;
    for (const [xa, xb, word, sd] of st.parts) {
      if (xb - xa < 4) continue;
      const A = m.at([xa + 2, 0, z]), B = m.at([xb - 2, 0, z]), Au = m.at([xa + 2, 0, z - 10]), Bu = m.at([xb - 2, 0, z - 10]);
      KIT2D.pline(c, Au[0], Au[1], A[0], A[1], 1, { lw, seed: sd }); KIT2D.pline(c, A[0], A[1], B[0], B[1], 1, { lw, seed: sd + 1 }); KIT2D.pline(c, B[0], B[1], Bu[0], Bu[1], 1, { lw, seed: sd + 2 });
      if (B[0] - A[0] > 60) DS.textEm(c, word, (A[0] + B[0]) / 2, (A[1] + B[1]) / 2 + 7, 20, { face: 'code', align: 'center', base: 'top', col: 'ink' });
    }
    c.restore();
  }, { a: 0, parts: [] });
  g.add(brMark, arcMark, frMark, sdMark);
  // the swapped flag: a pole right of the row, its pennant up when the pass has moved something, the word over it
  const flMark = DS.mark('over', (c, m) => {
    const st = m.state; if (!(st.a > 0.01)) return;
    const xf = st.x, yb = st.y, lw = DS.T.line.mark, [ax, ay] = m.at([xf, yb, 0]), [bx, by] = m.at([xf, yb + 100 * K, 0]), ph = by - ay, yp = ay + ph * (0.06 + 0.76 * st.u), [ex] = m.at([xf + 46 * K, yb, 0]);
    c.save(); c.globalAlpha *= st.a;
    KIT2D.pline(c, ax, ay, bx, by, 1, { lw, seed: 91 });
    c.beginPath(); c.moveTo(ax, yp); c.lineTo(ex, yp + ph * 0.09); c.lineTo(ax, yp + ph * 0.18); c.closePath();
    c.fillStyle = DS.color('line'); c.globalAlpha = st.a * (0.45 + 0.55 * st.u); c.fill();
    c.globalAlpha = st.a; DS.textEm(c, 'swapped', bx - 6, by - 10, Math.max(20, (ex - ax) * 0.42), { face: 'code', align: 'left', base: 'bottom', col: 'ink' });
    c.restore();
  }, { a: 0, u: 0, x: 0, y: 0 });
  g.add(flMark);
  // the name chip, left of the row, and the counter card, right of it
  const name = p.name || p.algo || 'bubble', cs = DS.chipSize(name, { size: 26 }), nm = DS.printFront(cs[0] + 12, cs[1] + 14, (c, w, h) => DS.chipDraw(c, name, w / 2 - 2, h / 2 - 3, { size: 26 }), { ppu: 5 });
  const TOP = HH(n) + 12;
  nm.position.set(x0 + K * (cs[0] + 12) / 2 - 6, TOP + K * (cs[1] + 14) / 2, 0); nm.userData.face = 'camera'; nm.userData.k = K; g.add(nm);
  const cw = 118, chh = 84;
  const cnt = DS.printFront(cw, chh, (c, w, h, st) => {
    c.save(); c.translate(w / 2, h / 2); c.fillStyle = DS.color('cream'); KIT2D.wobRR(c, w - 6, h - 6, 8, 61, 0.5); c.fill(); c.strokeStyle = DS.color('line'); c.lineWidth = 1.6; c.stroke(); c.restore();
    DS.textEm(c, String(st ? st.n : 0), w / 2, h * 0.44, 34, { face: 'numeral', align: 'center', base: 'middle', col: 'ink' });
    DS.captionDraw(c, 'comparisons', w / 2, h * 0.8, { size: 9, spacing: 2, align: 'center' });
  }, { ppu: 5, state: { n: 0 } });
  cnt.position.set(x1 - K * cw / 2 + 6, TOP + 6 + K * chh / 2, 0); cnt.userData.face = 'camera'; cnt.userData.k = K; g.add(cnt); cnt.userData.home = cnt.position.x; cnt.userData.y0 = cnt.position.y;
  const loop = DS.loop(cnt, { pad: 9, p: 0 }); g.add(loop);
  // the floor: over the counter card, card-wide: `floor`, a dashed rule, `?`
  const flr = DS.mark('over', (c, m) => {
    const st = m.state, r = m.rect(cnt); if (!(st.a > 0.01) || !r) return;
    const em = Math.max(18, r[3] * 0.26), y = r[1] - em * 0.95, lx = r[0] - r[2] * 0.5, col = st.hot > 0.5 ? 'hero' : 'ink';
    c.save(); c.globalAlpha *= Math.min(1, st.a * 8) * 0.9 * (st.fa ?? 1);
    const tw = DS.textEm(c, 'floor', lx, y, em, { face: 'code', align: 'left', base: 'middle', col });
    const qa = lx + tw + em * 0.45, qb = r[0] + r[2] - em * 0.95;
    KIT2D.flow(c, qa, y, qb, y, __c(st.a * 1.1 - 0.08), { lw: 2, dash: [7, 6], head: false, packet: false, seed: 97, col: DS.color(st.hot > 0.5 ? 'hero' : 'line') });
    if (st.a > 0.96) DS.textEm(c, st.n > 0 ? String(Math.round(st.n)) : '?', qb + em * 0.25, y, em * 1.4, { face: 'strong', align: 'left', base: 'middle', col });
    c.restore();
  }, { a: 0, hot: 0, n: 0, fa: 1 }, { track: [cnt] });
  g.add(flr);
  // n = 32: a chip left of the row, halfway up
  const nt = `n = ${n}`, ns = DS.chipSize(nt, { size: 22, fill: 'cream', txt: 'ink' }), nl = DS.printFront(ns[0] + 12, ns[1] + 14, (c, w, h) => DS.chipDraw(c, nt, w / 2 - 2, h / 2 - 3, { size: 22, fill: 'cream', txt: 'ink' }), { ppu: 5 });
  nl.position.set(x0 - 16 - K * (ns[0] + 12) / 2, K * (ns[1] + 14) / 2, 0); nl.scale.setScalar(K); nl.userData.face = 'camera'; nl.visible = false; g.add(nl);
  // the second name, for rename (the chip flips over)
  const name2 = p.name2 || '', cs2 = DS.chipSize(name2 || ' ', { size: 26 }), nm2 = DS.printFront(cs2[0] + 12, cs2[1] + 14, (c, w, h) => DS.chipDraw(c, name2 || ' ', w / 2 - 2, h / 2 - 3, { size: 26 }), { ppu: 5 });
  nm2.position.set(x0 + K * (cs2[0] + 12) / 2 - 6, TOP + K * (cs2[1] + 14) / 2, 0); nm2.userData.face = 'camera'; nm2.userData.k = K; nm2.visible = false; g.add(nm2);
  // the memo lines and the tally, right-aligned left of the counter card, the tally on the card's lower line
  const memo = String(p.memo || '').split('|').filter(s => s.trim());
  const mmMark = DS.mark('over', (c, m) => {
    const st = m.state, r = m.rect(cnt); if (!r || !(st.with > 0.01)) return;
    const em = Math.max(17, r[3] * 0.27), lh = em * 1.32, rx = r[0] - em * 0.7, yb = r[1] + r[3] * 0.62;
    c.save();
    if (st.ta > 0.01 && st.tally) { c.globalAlpha = st.with * st.ta; DS.textEm(c, st.tally, rx, yb, em, { face: 'code', align: 'right', base: 'middle', col: 'ink' }); }
    const y0 = yb - (st.ta > 0.01 && st.tally ? lh : 0);
    st.lines.forEach(([txt, a], i) => { if (!(a > 0.01)) return; const hero = txt[0] === '*'; c.globalAlpha = st.with * a; DS.textEm(c, hero ? txt.slice(1) : txt, rx, y0 - (st.lines.length - 1 - i) * lh, em, { face: 'code', align: 'right', base: 'middle', col: hero ? 'hero' : 'ink' }); });
    c.restore();
  }, { with: 0, ta: 0, tally: '', lines: [] }, { track: [cnt] });
  // insertion's slides as arcs under the row; shell's gap links over it
  const slides = __slides(p).filter(([v, i, d]) => d > 0 && (!p.travelOnly || String(p.travelOnly).split(',').map(Number).includes(v)));
  const trMark = DS.mark('over', (c, m) => {
    const st = m.state; if (!(st.a > 0.01)) return;
    const N = slides.length, dur = Math.min(1, 3 / (N + 2)), lw = DS.T.line.mark;
    c.save(); c.strokeStyle = DS.color('line'); c.lineWidth = lw * 1.1; c.lineCap = 'round';
    slides.forEach(([v, i, d], j) => {
      const u = __c((st.p - (N > 1 ? j * (1 - dur) / (N - 1) : 0)) / dur); if (u <= 0) return;
      const [ax, ay] = m.at([X(i), st.y, W / 2 + 2]), [bx, by] = m.at([X(i - d), st.y, W / 2 + 2]), [, dy] = m.at([X(i), st.y - Math.min(st.deep, 9 + 3.2 * d), W / 2 + 2]);
      c.globalAlpha = st.a * (0.55 + 0.45 * Math.min(1, d / 6));
      const q = (t) => [ (1 - t) * (1 - t) * ax + 2 * (1 - t) * t * (ax + bx) / 2 + t * t * bx, (1 - t) * (1 - t) * ay + 2 * (1 - t) * t * (2 * dy - ay) + t * t * by ];
      c.beginPath(); c.moveTo(ax, ay); const S = 18; for (let s = 1; s <= Math.ceil(S * u); s++) { const [px, py] = q(Math.min(u, s / S)); c.lineTo(px, py); } c.stroke();
      if (u >= 1) { const [px, py] = q(0.9); const an = Math.atan2(by - py, bx - px), hl = 9; c.beginPath(); c.moveTo(bx - hl * Math.cos(an - 0.45), by - hl * Math.sin(an - 0.45)); c.lineTo(bx, by); c.lineTo(bx - hl * Math.cos(an + 0.45), by - hl * Math.sin(an + 0.45)); c.stroke(); }
    });
    c.restore();
  }, { a: 0, p: 0, y: -40, deep: 110 });
  const lkMark = DS.mark('over', (c, m) => {
    const st = m.state; if (!(st.a > 0.01) || !(st.gap >= 1)) return;
    c.save(); c.globalAlpha *= st.a; c.strokeStyle = DS.color('line'); c.lineWidth = DS.T.line.mark; c.lineCap = 'round';
    for (let q = st.at; q + st.gap < n; q += st.gap) {
      const ya = st.tops[q] + 14, yb2 = st.tops[q + st.gap] + 14, [ax, ay] = m.at([X(q), ya, 0]), [bx, by] = m.at([X(q + st.gap), yb2, 0]), [, ty] = m.at([X(q), Math.max(ya, yb2) + 18 + st.gap * 2.2, 0]);
      c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo((ax + bx) / 2, 2 * ty - (ay + by) / 2, bx, by); c.stroke();
      c.fillStyle = DS.color('line'); c.beginPath(); c.arc(ax, ay, 3.2, 0, Math.PI * 2); c.arc(bx, by, 3.2, 0, Math.PI * 2); c.fill();
    }
    c.restore();
  }, { a: 0, gap: 0, at: 0, tops: [] });
  g.add(mmMark, trMark, lkMark);
  const marked = new Set(String(p.mark || '').split(',').map(Number).filter(v => v > 0));
  g.userData.stage = { bars, vals, index, ptrs, ptrMark, brMark, arcMark, frMark, sdMark, flMark, flr, nl, nm, nm2, cnt, loop, cw: 118, chh: 84, mmMark, trMark, lkMark, memo, marked };
  return g;
}

// verbs: what a compare that moves values does, by algorithm (otherwise 'swap')
const VERB = { insertion: 'shift', shell: 'shift', tim: 'shift', merge: 'take' };
function update(o, p, ch, x) {
  const S = o.userData.stage, run = stageRun(p), n = run.n, X = (k) => __sx(n, k), W = ST.w;
  const lift = __c(ch.lift ?? 0), A = stageAt(run, Math.max(0, ch.tick ?? 0), lift, __c(ch.pause ?? 0) * 0.35), hot = __c(ch.hot ?? 0), carry = __c(ch.carry ?? 0), grow = __c(ch.in ?? 1), wave = __c(ch.wave ?? 0), va = __c(ch.values ?? 0);
  const HH = __h(p), FR = __front(p), top = (v) => HH(v + 1), sm = (u) => { u = __c(u); return u * u * (3 - 2 * u); };
  // a tick's start: the new pair washes in and the last one out over its first eighth (fast ticks: at once)
  const ease = lift > 0.01 ? sm(A.f0 / 0.12) : 1;
  for (let v = 0; v < n; v++) {
    const [px, ly, dz] = A.at[v];
    let k = A.cmpV && (A.cmpV[0] === v || A.cmpV[1] === v) ? hot * ease * (v === Math.max(...A.cmpV) ? 1 : 1 - carry) : 0;
    if (A.prev && ease < 1 && (A.prev.cmpV[0] === v || A.prev.cmpV[1] === v)) k = Math.max(k, hot * (1 - ease) * (v === Math.max(...A.prev.cmpV) ? 1 : 1 - carry));
    // the wave: a band of hero crossing the finished row, by place
    if (wave > 0 && wave < 1) { const pl = Math.round(px / ST.step + (n - 1) / 2), d = wave * (n + 6) - 3 - pl; k = Math.max(k, d > -3 && d < 3 ? 1 - Math.abs(d) / 3 : 0); }
    if (S.marked.has(v + 1)) k = Math.max(k, __c(ch.marked ?? 0));
    const drop = __c(grow * 1.5 - (v / n) * 0.5), y = (1 - __e(drop)) * (p.dropH ?? 260);
    S.bars.userData.set(v, 0, { x: px, y: ly + y + (drop <= 0 ? -10000 : 0), z: dz, k });
    const m = S.vals[v], a = va * (drop >= 1 ? 1 : 0), above = top(v) < 34; m.visible = a > 0.01; m.material.opacity = a; m.position.set(px, ly + y + (above ? top(v) + 10 : top(v) - 12), dz + (above ? 0 : W / 2 + 0.6));
  }
  { const a = __c(ch.index ?? 0); S.index.visible = a > 0.01; S.index.material.opacity = a; }
  // pointers: i and j on the compared places (i the left one), the held word on the held place; on a slow tick they
  // glide from where they stood a tick ago, a chip with no place then fading in (or out)
  const pa = __c(ch.ptr ?? 0), xs = [];
  const layout = (cmp, h) => {
    const on = [];
    if (cmp) { const [lo, hi] = cmp[0] < cmp[1] ? cmp : [cmp[1], cmp[0]]; if (h !== lo) on.push([S.ptrs.i, lo]); if (h !== hi) on.push([S.ptrs.j, hi]); if (h >= 0) on.push([S.ptrs.held, h]); }
    on.sort((a, b) => a[1] - b[1]);
    const cx = on.map(([m, q]) => X(q)), half = on.map(([m]) => m.geometry?.parameters?.width / 2 || 14);
    for (let it = 0; it < 4; it++) for (let k = 1; k < cx.length; k++) { const need = half[k - 1] + half[k] + 6 - (cx[k] - cx[k - 1]); if (need > 0) { cx[k - 1] -= need / 2; cx[k] += need / 2; } }
    return new Map(on.map(([m, q], k) => [m, [cx[k], X(q)]]));
  };
  const now = layout(A.cmp, A.held), was = ease < 1 && A.prev ? layout(A.prev.cmp, A.prev.held) : null, g = sm(A.f0 / 0.15);
  for (const m of [S.ptrs.i, S.ptrs.j, S.ptrs.held]) {
    const b = now.get(m), w = was ? was.get(m) : null;
    let a = 0, at = null;
    if (b && w) { a = pa; at = [w[0] + (b[0] - w[0]) * g, w[1] + (b[1] - w[1]) * g]; }
    else if (b) { a = pa * (was ? g : 1); at = b; }
    else if (w) { a = pa * (1 - g); at = w; }
    m.visible = a > 0.01; m.material.opacity = a;
    if (at) { if (FR) m.position.set(at[0], -66, W / 2 + 2); else m.position.set(at[0], m.userData.ph / 2, W / 2 + 84); if (a > 0.01) xs.push([at[0], at[1], m.userData.ph, a]); }
  }
  DS.set(S.ptrMark, { a: pa, xs });
  // the compare bracket over the pair (both places' columns as they stand): it draws in, then the outcome shows; it
  // goes as the values start to move
  // (a short column's number stands over it: the bracket starts over the number)
  const lab = (h) => h < 34 ? h + 22 * va : h;
  const cmpAt = 0.15, drawn = lift > 0.01 ? sm(A.f0 / cmpAt) : 1;
  if (A.cmp) {
    const [qa, qb] = A.cmp, lo = Math.min(qa, qb), hi = Math.max(qa, qb); let yt = 0; for (let q = lo + 1; q < hi; q++) yt = Math.max(yt, top(A.frame(q) - 1));
    const moves = A.movers.length > 0, newHeld = !moves && A.held >= 0 && A.held1 >= 0 && A.held1 !== A.held;
    let word = moves ? (VERB[p.algo] || 'swap') : newHeld ? `new ${p.held || HELD[p.algo] || 'key'}` : 'keep';
    if (p.algo === 'quick' || p.algo === 'quickfirst') word = A.frame(A.cmp[0]) < A.frame(A.cmp[1]) ? 'smaller' : 'bigger';
    if (p.algo === 'tim') word = A.held < 0 ? (moves ? 'flip' : A.frame(A.cmp[0]) < A.frame(A.cmp[1]) ? 'falling' : 'run ends') : A.frame(A.cmp[0]) < A.frame(A.cmp[1]) ? 'left half' : (moves ? 'insert' : 'right half');
    const va_ = A.frame(lo), vb_ = A.frame(hi), how = p.verdictAs || 'word', cmp = how === 'word' ? '' : `${va_} ${va_ > vb_ ? '>' : '<'} ${vb_}`;
    DS.set(S.brMark, { a: __c(ch.bracket ?? 0) * drawn * (1 - __c(A.f / 0.25)), xa: X(lo), xb: X(hi), ya: lab(top(A.frame(lo) - 1)), yb: lab(top(A.frame(hi) - 1)), yt: lab(yt), word: how === 'cmp' ? '' : word, cmp, hot: moves, wa: __c(ch.verdict ?? 0) * sm((A.f0 - cmpAt * 0.62) / 0.05) });
  }
  else DS.set(S.brMark, { a: 0 });
  // swap arcs: the longest move, and its partner when two values trade places
  const arcs = [], mv = A.movers;
  // (a neighbour's swap shows by its lift and step aside: an arc only over a move of two places or more)
  if (mv.length && A.f > 0 && Math.abs(mv[0][2] - mv[0][1]) >= 2) {
    const [v, i0, i1] = mv[0]; let yt = top(v); for (let q = Math.min(i0, i1); q <= Math.max(i0, i1); q++) yt = Math.max(yt, top(A.frame(q) - 1));
    arcs.push([X(i0), X(i1), yt, 71]);
    if (mv.length === 2 && mv[1][1] === i1 && mv[1][2] === i0) arcs.push([X(mv[1][1]), X(mv[1][2]), arcs[0][2], 73]);
  }
  // drawn as the values slide, gone as they land
  DS.set(S.arcMark, { a: __c(ch.arcs ?? 0) * (A.f > 0 ? 1 : 0) * (1 - __c((A.f - 0.85) / 0.15)), arcs, p: __c(A.f * 1.4) });
  // quick's sides: [lo, bound) smaller than the pivot, [bound, j) larger (j the place being compared), gliding
  {
    const a = __c(ch.sides ?? 0), k = A.k, B = run.bound;
    if (a > 0.01 && B && A.live && B[k] >= 0) {
      const at = (q) => { const lo = run.spans[2 * q], bd = B[q], j = run.pairs[2 * q]; return [lo, bd, j]; };
      const now = at(k), nx = k + 1 < run.ticks && B[k + 1] >= 0 && run.spans[2 * k + 2] === now[0] ? at(k + 1) : now, e = sm(A.f);
      const [lo, bd, j] = now.map((v, q) => v + (nx[q] - v) * e), xe = (q) => X(q) - ST.step / 2;
      DS.set(S.sdMark, { a, parts: [[xe(lo), xe(bd), '< pivot', 81], [xe(bd), xe(j), '> pivot', 85]] });
    } else DS.set(S.sdMark, { a: 0 });
  }
  // the frame: the span's edges, sliding
  const fto = ch.frameTo ?? 0;
  DS.set(S.frMark, { a: __c(ch.frame ?? 0) * (A.live || fto > 0 ? 1 : 0), x0: X(A.span[0]) - ST.step / 2 - 4, x1: (fto > 0 ? X(fto - 1) : X(A.span[1] - 1)) + ST.step / 2 + 4 });
  // chips
  // (the chips and the counter come and go with the row when it leaves: `in` back to 0)
  const with_ = __c(grow * 3 - 2);
  {
    const a = __c(ch.name ?? 1) * with_, rn = __c(ch.rename ?? 0), sc = 0.8 + 0.2 * __e(a);
    for (const [m, on, fy] of [[S.nm, rn < 0.5, Math.cos(Math.PI * rn)], [S.nm2, rn >= 0.5, -Math.cos(Math.PI * rn)]]) { m.visible = on && a > 0.01; m.material.opacity = a; m.scale.set(m.userData.k * sc, m.userData.k * sc * Math.max(0.02, fy), m.userData.k * sc); }
  }
  // the counter: up by one as the bracket closes (a slow tick: with a small hop); it slides over `followAt` on `follow`
  {
    const a = __c(ch.meter ?? 1) * with_, c = S.cnt; c.visible = a > 0.01; c.material.opacity = a;
    const counted = Math.min(run.ticks, Math.max(0, A.k + (A.live && A.f0 >= cmpAt ? 1 : 0)));
    DS.reprint(c, { n: counted });
    const fo = __e(__c(ch.follow ?? 0)), fx = X(Math.max(-8, Math.min(n + 12, ch.followAt ?? 0)));
    const hop = lift > 0.01 && A.live ? Math.sin(Math.PI * __c((A.f0 - cmpAt) / 0.14)) * 7 * lift : 0;
    c.position.x = c.userData.home + (fx - c.userData.home) * fo; c.position.y = c.userData.y0 + ((ch.followY ?? 0) > 0 ? ch.followY - c.userData.y0 : 24) * fo + hop; c.scale.setScalar(c.userData.k * (1 + ((ch.followSc ?? 0.78) - 1) * fo));
  }
  DS.set(S.loop, { p: __c(ch.loop ?? 0) * with_ });
  DS.set(S.flr, { a: __c(ch.floor ?? 0) * with_, hot: __c(ch.floorHot ?? 0), n: ch.floorN ?? 0, fa: __c(ch.floorA ?? 1) });
  // the memo lines and the tally
  {
    const P = __passes(run), counted = Math.min(run.ticks, Math.max(0, A.k + (A.live && A.f0 >= cmpAt ? 1 : 0))), mvd = P.cum[counted];
    const one = (n, w) => `${n} ${n === 1 ? String(w).replace(/s$/, '') : w}`, tally = p.tally ? `${one(mvd, p.tally)}${p.tally2 ? ` · ${one(counted - mvd, p.tally2)}` : ''}` : '';
    DS.set(S.mmMark, { with: with_, ta: __c(ch.tally ?? 0), tally, lines: S.memo.map((t, i) => [t, __c(ch[`m${i + 1}`] ?? 0)]) });
  }
  DS.set(S.trMark, { a: __c(ch.travel ?? 0) > 0 ? Math.min(1, __c(ch.travel ?? 0) * 8) * with_ * __c(ch.trA ?? 1) : 0, p: __c(ch.travel ?? 0) });
  {
    const a = __c(ch.links ?? 0), tops = []; if (a > 0.01) for (let q = 0; q < n; q++) tops.push(top(A.frame(q) - 1));
    DS.set(S.lkMark, { a: a * with_, gap: Math.round(ch.gap ?? 0), at: Math.round(ch.gapAt ?? 0), tops });
  }
  { const a = __c(ch.nlabel ?? 0) * with_; S.nl.visible = a > 0.01; S.nl.material.opacity = a; }
  // the flag: up from the middle of a pass's first move; at a pass's start it drops over the tick's first third
  {
    const a = __c(ch.flag ?? 0) * with_;
    if (a > 0.01) {
      const P = __passes(run), k = A.k, T = run.ticks;
      let u = k >= T ? P.before[T] : P.before[k] ? 1 : P.moved[k] ? sm((A.f - 0.2) / 0.4) : 0;
      if (k < T && k > 0 && P.start[k] === k && (P.before[k - 1] | P.moved[k - 1])) u = Math.max(u, 1 - sm(A.f0 / 0.6));
      u = Math.max(u, __c(ch.flagUp ?? 0));
      const cc = S.cnt, kk = cc.scale.x;
      DS.set(S.flMark, { a, u, x: cc.position.x + kk * S.cw / 2 + 30, y: cc.position.y - kk * S.chh / 2 + 6 });
    } else DS.set(S.flMark, { a: 0 });
  }
}
