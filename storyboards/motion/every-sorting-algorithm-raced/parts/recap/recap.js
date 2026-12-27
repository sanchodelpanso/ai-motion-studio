// Sorting, simulated (the sorting race, video 1): every algorithm runs on the same input and leaves a trace with one
// tick per comparison, the race's clock. The row is always a reordering of the same values (merges and insertions
// move values by rotation, never by copying), so every frame shows each value once. Self-contained, no imports: the
// board's parts include this file as it is, and the website can later.
//   SORT_INPUT(n, seed, kind)  → values 1…n; kind 'shuffled' | 'nearly' (sorted, a few neighbours swapped) | 'reversed'
//   SORT_RUN(name, input)      → { name, n, ticks, frames: Uint8Array (ticks + 1) × n, the row before each comparison
//                                  and at the end; pairs: Int16Array ticks × 2, the two places compared at each tick;
//                                  spans: Int16Array ticks × 2, the part of the row being worked on [lo, hi); held:
//                                  Int16Array ticks, the place of the value the algorithm holds (selection's smallest
//                                  so far, insertion's value moving left, heap's sinking parent, quick's pivot), or -1 }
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
  const a = input.slice(), n = a.length, rec = [], pairs = [], spans = [], held = [];
  // what the algorithm is working on (set before its comparisons): the span [S0, S1) and the held place H
  let S0 = 0, S1 = n, H = -1;
  const span = (lo, hi, h = -1) => { S0 = lo; S1 = hi; H = h; };
  // a tick: is the value at i smaller than the value at j? (the row is recorded as it was before the comparison)
  const lt = (i, j) => { rec.push(a.slice()); pairs.push(i, j); spans.push(S0, S1); held.push(H); return a[i] < a[j]; };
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
        for (let j = lo; j < hi; j++) if (lt(j, hi)) { swap(i, j); i++; }
        swap(i, hi); sort(lo, i - 1); sort(i + 1, hi);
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
  return { name, n, ticks, frames, pairs: Int16Array.from(pairs), spans: Int16Array.from(spans), held: Int16Array.from(held) };
}
function SORT_PLACED(run, k) { const n = run.n, at = Math.min(run.ticks, Math.max(0, k | 0)) * n; let c = 0; for (let i = 0; i < n; i++) if (run.frames[at + i] === i + 1) c++; return c; }

// The recap board (PS-07 scoreboard-row, the recap-board template's stage): every algorithm's result on one board.
// Rows lie on the paper, one per algorithm, ranked front (first) to back: a name chip, a putty bar as long as its
// comparisons (1 unit a comparison), the count at its end. Switching to the rematch (race 2, almost in order) grows
// the bars to their new lengths and slides the rows into their new order. From scripts/sorting/sim/sorts.js, seed 5.
//   in 0…1     the rows appear, front first          grow 0…1   the bars grow from the left
//   race 0…1   race 1 (shuffled) → race 2 (almost in order): new lengths, new order
//   hot 0…8    the row in the hero colour (1 bubble … 8 the ? lane; 0 none)   star 0…1  the winner's ✦
const RC = { x0: -230, gap: 64, d: 34, h: 16, k: 1 };
let __rc = null;
function recapRuns() {
  if (__rc) return __rc;
  const one = (kind) => { const input = SORT_INPUT(32, 5, kind), t = SORTS.map(a => SORT_RUN(a, input).ticks), order = SORTS.map((_, i) => i).sort((a, b) => t[a] - t[b] || a - b); return { t, rank: SORTS.map((_, i) => order.indexOf(i)) }; };
  return (__rc = [one('shuffled'), one('almost')]);
}
const __re = (p) => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2, __rcl = (v) => Math.max(0, Math.min(1, v));
function build(p, x) {
  const g = new THREE.Group(), R = recapRuns(), N = SORTS.length;
  const rows = SORTS.map((a, i) => {
    const row = new THREE.Group(), name = a === 'tim' ? '?' : a;
    const cs = DS.chipSize(name, { size: 22 }), chip = DS.printFront(cs[0] + 12, cs[1] + 14, (c, w, h, st) => DS.chipDraw(c, name, w / 2 - 2, h / 2 - 3, { size: 22, star: !!(st && st.star) }), { ppu: 5, state: { star: false } });
    chip.position.set(RC.x0 - 24 - (cs[0] + 12) / 2 - 10, (cs[1] + 14) / 2, 0); chip.userData.face = 'camera'; row.add(chip);
    // a bar for each race, grown by its scale from the left (a thin block lying on the paper)
    const bars = [0, 1].map(r => { const len = R[r].t[i] * RC.k, b = DS.block(len, RC.h, RC.d, { fill: 'rest', r: 5, seed: 90 + i * 2 + r }); const piv = new THREE.Group(); piv.position.x = RC.x0; b.position.x = len / 2; piv.add(b); row.add(piv); return piv; });
    const num = DS.printFront(96, 40, (c, w, h, st) => DS.textEm(c, String(st ? st.n : 0), 6, h / 2, 26, { face: 'numeral', align: 'left', base: 'middle', col: 'ink' }), { ppu: 5, state: { n: 0 } });
    num.userData.face = 'camera'; row.add(num);
    g.add(row); return { row, chip, bars, num };
  });
  g.add(DS.mark('under', (c, m) => { const A = m.at([RC.x0 - 4, 0, -RC.gap * N / 2]), B = m.at([RC.x0 - 4, 0, RC.gap * N / 2]); KIT2D.pline(c, A[0], A[1], B[0], B[1], 1, { lw: DS.T.line.ground, seed: 5, wob: 0.6 }); }, {}));
  g.userData.rc = { rows };
  return g;
}
function update(o, p, ch, x) {
  const S = o.userData.rc, R = recapRuns(), N = SORTS.length, race = __rcl(ch.race ?? 0), grow = __rcl(ch.grow ?? 1), inK = __rcl(ch.in ?? 1), hot = Math.round(ch.hot ?? 0);
  S.rows.forEach((r, i) => {
    // place: rank 1 at the front (+z), sliding to race 2's rank
    const z0 = (R[0].rank[i] - (N - 1) / 2) * -RC.gap, z1 = (R[1].rank[i] - (N - 1) / 2) * -RC.gap, mv = __re(__rcl((race - 0.35) / 0.4));
    // a row moving forward lifts over the ones it passes
    r.row.position.z = z0 + (z1 - z0) * mv; r.row.position.y = z1 > z0 ? Math.sin(Math.PI * mv) * 40 : 0;
    const a = __rcl(inK * N - (N - 1 - R[0].rank[i]) * 0.7) ; r.row.visible = a > 0.01;
    r.chip.material.opacity = a;
    // race 1's bar shrinks away, race 2's grows (the first 35 % of the switch, then the rows slide)
    const g1 = grow * (1 - __re(__rcl(race / 0.35))), g2 = __re(__rcl((race - 0.75) / 0.25));
    r.bars[0].scale.x = Math.max(0.001, g1 * a); r.bars[1].scale.x = Math.max(0.001, g2);
    r.bars[0].visible = g1 * a > 0.002; r.bars[1].visible = g2 > 0.002;
    const k = hot === i + 1 ? 1 : 0; DS.wash(r.bars[0], k); DS.wash(r.bars[1], k);
    const t = race < 0.5 ? R[0].t[i] : R[1].t[i], len = race < 0.5 ? R[0].t[i] * g1 * a : R[1].t[i] * g2;
    r.num.position.set(RC.x0 + len * RC.k + 54, 20, 0); r.num.material.opacity = race < 0.5 ? g1 * a : g2; r.num.visible = r.num.material.opacity > 0.01;
    DS.reprint(r.num, { n: Math.round(t * (race < 0.5 ? __rcl(g1 * 1.05) : __rcl(g2 * 1.05))) });
    const first = (race < 0.5 ? R[0].rank[i] : R[1].rank[i]) === 0; DS.reprint(r.chip, { star: first && (ch.star ?? 0) > 0.5 });
  });
}
