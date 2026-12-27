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

// A skyline (sorting video, chapter 11): a big row (1,000 values) drawn as one pencil skyline on a card-less strip
// facing the viewer, sorted by one algorithm (sim/sorts.js, the row kept every `every` comparisons), its name chip at
// the left, its counter card at the right. Under it, brackets under the stretches already in order (runs).
//   params: n (1000), algo (tim | merge), kind (shuffled | reversed | runs), seed (5), w (1100), h (230), name, every
//   in 0…1      the skyline draws on, left to right     tick       the clock, in comparisons
//   runs 0…1    brackets under the stretches in order (at least 2 % of the row)
//   name 0…1, meter 0…1, loop 0…1 (a pencil loop round the counter), hot 0…1 (the skyline's top line in orange)
const __sk = {};
const __skc = (v) => Math.max(0, Math.min(1, v));
const skyRun = (p) => __sk[`${p.algo}|${p.kind}|${p.n}|${p.seed}|${p.every}`] ??= SORT_RUN(p.algo || 'tim', SORT_INPUT(p.n || 1000, p.seed || 5, p.kind || 'shuffled'), p.every || 20);
function skyRow(run, t) { const q = t >= run.ticks ? run.frames.length / run.n - 1 : Math.floor(Math.max(0, t) / run.every); return run.frames.subarray(q * run.n, (q + 1) * run.n); }
function build(p, x) {
  const g = new THREE.Group(), run = skyRun(p), n = run.n, W = p.w || 1100, Hh = p.h || 230, PAD = 14;
  const sky = DS.printFront(W + 2 * PAD, Hh + 70, (c, w, h, st) => {
    if (!st) return;
    const row = skyRow(run, st.t), x0 = PAD, base = Hh + 8, bw = W / n, reach = __skc(st.in) * n;
    c.save();
    c.beginPath(); c.moveTo(x0, base);
    for (let i = 0; i < reach; i++) { const y = base - row[i] / n * Hh; c.lineTo(x0 + i * bw, y); c.lineTo(x0 + (i + 1) * bw, y); }
    c.lineTo(x0 + reach * bw, base); c.closePath();
    c.fillStyle = DS.color('rest'); c.fill();
    c.globalAlpha = 0.35; c.fillStyle = KIT2D.tx('hatch', { col: DS.color('line'), gap: 4, lw: 1, angle: -0.6 }); c.fill(); c.globalAlpha = 1;
    c.strokeStyle = DS.color(st.hot > 0.5 ? 'hero' : 'line'); c.lineWidth = 1; c.globalAlpha = 0.7; c.lineJoin = 'round'; c.beginPath();
    for (let i = 0; i < reach; i++) { const y = base - row[i] / n * Hh; if (i === 0) c.moveTo(x0, y); c.lineTo(x0 + i * bw, y); c.lineTo(x0 + (i + 1) * bw, y); }
    c.stroke(); c.globalAlpha = 1;
    c.strokeStyle = DS.color('line'); c.lineWidth = 2.2; c.beginPath(); c.moveTo(x0 - 6, base); c.lineTo(x0 + W * __skc(st.in) + 6, base); c.stroke();
    // the runs: brackets under each stretch already in order
    if (st.runs > 0.01) {
      c.globalAlpha = st.runs; c.strokeStyle = DS.color('line'); c.lineWidth = 2;
      const min = Math.max(8, Math.round(n * 0.02));
      for (let a = 0; a < n;) { let b = a + 1; while (b < n && row[b] > row[b - 1]) b++; if (b - a >= min) { const xa = x0 + a * bw + 2, xb = x0 + b * bw - 2, y = base + 14; c.beginPath(); c.moveTo(xa, y - 8); c.lineTo(xa, y); c.lineTo(xb, y); c.lineTo(xb, y - 8); c.stroke(); } a = b; }
      c.globalAlpha = 1;
    }
    c.restore();
  }, { ppu: 2, state: null });
  sky.position.set(0, (Hh + 70) / 2 - 8, 0); sky.userData.face = 'camera'; g.add(sky);
  const name = p.name || p.algo || 'tim', cs = DS.chipSize(name, { size: 26 }), nm = DS.printFront(cs[0] + 12, cs[1] + 14, (c, w, h) => DS.chipDraw(c, name, w / 2 - 2, h / 2 - 3, { size: 26 }), { ppu: 5 });
  nm.position.set(-W / 2 - 24 - (cs[0] + 12) / 2, Hh * 0.55, 0); nm.userData.face = 'camera'; g.add(nm);
  const cw = 150, chh = 84, cnt = DS.printFront(cw, chh, (c, w, h, st) => {
    c.save(); c.translate(w / 2, h / 2); c.fillStyle = DS.color('cream'); KIT2D.wobRR(c, w - 6, h - 6, 8, 61, 0.5); c.fill(); c.strokeStyle = DS.color('line'); c.lineWidth = 1.6; c.stroke(); c.restore();
    DS.textEm(c, (st ? st.n : 0).toLocaleString('en-US'), w / 2, h * 0.44, 34, { face: 'numeral', align: 'center', base: 'middle', col: 'ink' });
    DS.captionDraw(c, 'comparisons', w / 2, h * 0.8, { size: 9, spacing: 2, align: 'center' });
  }, { ppu: 5, state: { n: 0 } });
  cnt.position.set(W / 2 + 24 + cw / 2, Hh * 0.55, 0); cnt.userData.face = 'camera'; g.add(cnt);
  const loop = DS.loop(cnt, { pad: 9, p: 0 }); g.add(loop);
  g.userData.sky = { sky, nm, cnt, loop };
  return g;
}
function update(o, p, ch, x) {
  const S = o.userData.sky, run = skyRun(p), t = Math.max(0, Math.min(run.ticks, ch.tick ?? 0)), inA = __skc(ch.in ?? 1);
  S.sky.visible = inA > 0.005;
  DS.reprint(S.sky, { t: t >= run.ticks ? run.ticks : Math.floor(t / run.every) * run.every, in: +inA.toFixed(3), runs: +__skc(ch.runs ?? 0).toFixed(2), hot: __skc(ch.hot ?? 0) > 0.5 ? 1 : 0 });
  DS.reprint(S.cnt, { n: Math.floor(t) });
  { const a = __skc(ch.meter ?? 1) * (inA > 0.3 ? 1 : 0); S.cnt.visible = a > 0.01; S.cnt.material.opacity = a; }
  { const a = __skc(ch.name ?? 1) * (inA > 0.05 ? 1 : 0); S.nm.visible = a > 0.01; S.nm.material.opacity = a; }
  DS.set(S.loop, { p: __skc(ch.loop ?? 0) });
}
