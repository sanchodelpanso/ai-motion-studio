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

// Radix sort (sorting video, chapter 13's coda): the race's 32 values as thin bars facing the viewer, ten buckets
// 0…9 under them. Pass one drops each value into the bucket of its last digit and collects them back bucket by bucket;
// pass two does the same by the tens digit, and the row is sorted. The digit in use is orange on each value's number.
// No comparison is made: the counter stays at 0.
//   params: n (32), seed (5), w (640), name ('radix')
//   in 0…1   the row and the buckets    pass 0…4   0→1 drop by ones, 1→2 collect, 2→3 drop by tens, 3→4 collect
//   meter 0…1  the counter (0 comparisons)
const __rx = (v) => Math.max(0, Math.min(1, v)), __rxe = (p) => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
function radixPlan(p) {
  const n = p.n || 32, a0 = SORT_INPUT(n, p.seed || 5, 'shuffled'), passes = [];
  let row = a0.slice();
  for (const div of [1, 10]) {
    const buckets = Array.from({ length: 10 }, () => []); row.forEach(v => buckets[Math.floor(v / div) % 10].push(v));
    const next = buckets.flat(); passes.push({ div, from: row.slice(), buckets, to: next }); row = next;
  }
  return { n, a0, passes };
}
function build(p, x) {
  const g = new THREE.Group(), Pl = radixPlan(p), n = Pl.n, W = p.w || 640, CW = W + 60, CH = 520;
  const card = DS.printFront(CW, CH, (c, w, h, st) => {
    if (!st) return;
    const x0 = 30, step = W / n, bw = step * 0.66, rowBase = 170, hk = 3.4, bkTop = 300, bkH = 150, bkW = W / 10 - 10, bkX = (b) => x0 + b * (W / 10) + 5;
    const rowPos = (i) => [x0 + i * step + (step - bw) / 2, rowBase, bw];
    const bkPos = (b, j) => { const sw = (bkW - 8) / 10; return [bkX(b) + 4 + j * sw, bkTop + bkH - 6, sw - 1.5]; };
    c.save(); c.globalAlpha *= st.in;
    // buckets: open boxes with their digit under them
    for (let b = 0; b < 10; b++) { const bx = bkX(b); c.strokeStyle = DS.color('line'); c.lineWidth = 2.2; c.beginPath(); c.moveTo(bx, bkTop); c.lineTo(bx, bkTop + bkH); c.lineTo(bx + bkW, bkTop + bkH); c.lineTo(bx + bkW, bkTop); c.stroke(); DS.textEm(c, String(b), bx + bkW / 2, bkTop + bkH + 24, 24, { face: 'numeral', align: 'center', base: 'middle', col: 'ink' }); }
    c.strokeStyle = DS.color('line'); c.lineWidth = 2.2; c.beginPath(); c.moveTo(x0 - 8, rowBase); c.lineTo(x0 + W + 8, rowBase); c.stroke();
    // which pass: a value's spot is a mix of where it was and where it goes, staggered
    const ps = st.pass, q = Math.min(1, Math.floor(ps / 2)), phase = ps - 2 * q, P = Pl.passes[Math.min(1, q)], done = ps >= 4;
    const bars = [];
    for (const v of Pl.a0) {
      let A, B, u;
      const bi = Math.floor(v / P.div) % 10, j = P.buckets[bi].indexOf(v);
      if (done) { A = B = rowPos(Pl.passes[1].to.indexOf(v)); u = 1; }
      else if (phase < 1) { const i = P.from.indexOf(v); A = rowPos(i); B = bkPos(bi, j); u = __rxe(__rx((phase - (i / n) * 0.5) / 0.5)); }
      else { const k = P.to.indexOf(v); A = bkPos(bi, j); B = rowPos(k); u = __rxe(__rx((phase - 1 - (k / n) * 0.5) / 0.5)); }
      const xx = A[0] + (B[0] - A[0]) * u, yy = A[1] + (B[1] - A[1]) * u - Math.sin(Math.PI * u) * 40, ww = A[2] + (B[2] - A[2]) * u;
      bars.push([v, xx, yy, ww]);
    }
    for (const [v, xx, yy, ww] of bars) {
      const hh = 6 + v * hk; c.fillStyle = DS.color('rest'); c.beginPath(); KIT2D.rr(c, xx, yy - hh, ww, hh, 2); c.fill(); c.strokeStyle = DS.color('line'); c.lineWidth = 1.4; c.stroke();
      if (ww > 9) { const s = String(v).padStart(2, ' '), digit = q === 0 ? 1 : 0, fs = 12; const tx = xx + ww / 2; const t0 = s[0] === ' ' ? '' : s[0], t1 = s[1];
        DS.textEm(c, t0, tx - 3.5, yy - hh - 10, fs, { face: 'numeral', align: 'center', base: 'middle', col: !done && digit === 0 ? 'hero' : 'ink' });
        DS.textEm(c, t1, tx + 3.5, yy - hh - 10, fs, { face: 'numeral', align: 'center', base: 'middle', col: !done && digit === 1 ? 'hero' : 'ink' }); }
    }
    if (st.meter > 0.01) { c.globalAlpha = st.in * st.meter; DS.textEm(c, '0', x0 + W, 40, 48, { face: 'numeral', align: 'right', base: 'middle', col: 'ink' }); DS.captionDraw(c, 'comparisons', x0 + W, 76, { size: 12, spacing: 2, align: 'right' }); }
    { const o = { size: 26 }; c.globalAlpha = st.in; DS.chipDraw(c, p.name || 'radix', x0 + DS.chipSize(p.name || 'radix', o)[0] / 2, 40, o); }
    c.restore();
  }, { ppu: 2, state: null });
  card.position.set(0, CH / 2, 0); card.userData.face = 'camera'; g.add(card);
  g.userData.rx = { card };
  return g;
}
function update(o, p, ch, x) {
  const C = o.userData.rx.card, a = __rx(ch.in ?? 1); C.visible = a > 0.01;
  DS.reprint(C, { in: +a.toFixed(2), pass: +Math.max(0, Math.min(4, ch.pass ?? 0)).toFixed(3), meter: +__rx(ch.meter ?? 1).toFixed(2) });
}
