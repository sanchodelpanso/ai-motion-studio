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

// Merge sort's tiers (sorting video, chapter 8): the race's 32 values as columns, split in halves down five tiers to
// single values (each tier lower, its pieces apart), then merged back up a round at a time: two sorted piles' fronts
// compared, the smaller taken up to the next slot of the merged piece on the tier above. Bottom-up rounds, so every
// round takes each value once: 32 takes a round, 160 in all, and a take compares only while both piles have values
// (122 comparisons on the race's row, as the race's merge sort). A flat front view; the columns face +z.
//   params: n (a power of two, 32), seed, kind, tall (units a value adds, 2.6), dy (a tier's drop, 130), g (the gap
//   between single pieces, 12), memo (lines left of the counter, '|'; a leading '*' orange)
//   in 0…1      the columns show              split 0…5   how deep the row has split (5: single values)
//   tick 0…160  takes done (fractional: the take under way: its fronts compared, then the value lifted up)
//   hot 0…1     the compared fronts (and the taken value) in orange      bracket 0…1  the compare bracket and `take`
//   name 0…1    the name chip                  meter 0…1   the counter card (comparisons)
//   rounds 0…1  round numbers 1…5 beside the tiers, each with its comparisons so far
//   ghost 0…1   the usual merge sort's second row: empty slots sliding out under the row
//   m1 m2       the memo lines' darkness       loop 0…1    a pencil loop round the counter
const TR = { step: 24, w: 21 };
const __tq = {};
const __tc = (v) => Math.max(0, Math.min(1, v)), __te = (p) => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2, __tsm = (u) => { u = __tc(u); return u * u * (3 - 2 * u); };
function tiersTrace(p) {
  const n = p.n || 32, key = `${n}|${p.seed}|${p.kind}`; if (__tq[key]) return __tq[key];
  const input = SORT_INPUT(n, p.seed || 5, p.kind || 'shuffled'), R = Math.round(Math.log2(n)), takes = [], last = new Map();
  let row = input.slice();
  for (let r = 1; r <= R; r++) {
    const s = 1 << (r - 1), next = row.slice();
    for (let lo = 0; lo < n; lo += 2 * s) {
      const mid = lo + s, hi = lo + 2 * s; let i = lo, j = mid, o = lo;
      while (o < hi) {
        let t, fa = -1, fb = -1;
        if (i < mid && j < hi) { fa = i; fb = j; t = row[j] < row[i] ? j++ : i++; } else t = i < mid ? i++ : j++;
        takes.push({ v: row[t], from: t, to: o, r, fa, fb, cmp: fa >= 0, va: fa >= 0 ? row[fa] : 0, vb: fb >= 0 ? row[fb] : 0 });
        next[o++] = row[t];
      }
    }
    row = next;
  }
  const cum = new Int32Array(takes.length + 1); takes.forEach((t, k) => { cum[k + 1] = cum[k] + (t.cmp ? 1 : 0); });
  // each value's takes, in order: [take index, round, to]
  const hist = new Map(input.map(v => [v, []])); takes.forEach((t, k) => hist.get(t.v).push([k, t.r, t.to]));
  const perRound = Array.from({ length: R + 1 }, () => new Int32Array(takes.length + 1));
  takes.forEach((t, k) => { for (let r = 1; r <= R; r++) perRound[r][k + 1] = perRound[r][k] + (t.cmp && t.r === r ? 1 : 0); });
  return __tq[key] = { n, R, input, takes, cum, hist, perRound };
}
// a place's x at a split depth (d may be fractional: the gaps open level by level)
function __tx(Q, p, place, d) {
  const R = Q.R, g = p.g ?? 12; let x = (place - (Q.n - 1) / 2) * TR.step;
  for (let l = 1; l <= R; l++) x += __tc(d - (l - 1)) * g * (1 << (R - l)) * ((((place >> (R - l)) & 1)) - 0.5);
  return x;
}
function build(p, x) {
  const g = new THREE.Group(), Q = tiersTrace(p), n = Q.n, H = (v) => 6 + (p.tall || 2.6) * v;
  const bars = DS.bars(Array.from({ length: n }, (_, v) => H(v + 1)), 1, { w: TR.w, d: TR.w, r: 4, seed: 17 }); g.add(bars);
  // the ground under each piece: a pencil line under consecutive columns standing on the same tier
  const gr = DS.mark('under', (c, m) => {
    const st = m.state; if (!st.cols || !(st.a > 0.01)) return;
    c.save(); c.globalAlpha *= st.a; c.strokeStyle = DS.color('line'); c.lineWidth = DS.T.line.ground; c.lineCap = 'round';
    const cols = st.cols.filter(q => q[2] < 1).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
    let run = null; const flush = () => { if (!run) return; const A = m.at([run[0] - TR.step / 2 + 1, run[2], TR.w / 2 + 2]), B = m.at([run[1] + TR.step / 2 - 1, run[2], TR.w / 2 + 2]); c.beginPath(); c.moveTo(A[0], A[1]); c.lineTo(B[0], B[1]); c.stroke(); run = null; };
    for (const [xx, yy] of cols) { if (run && Math.abs(yy - run[2]) < 0.5 && xx - run[1] <= TR.step + 0.5) run[1] = xx; else { flush(); run = [xx, xx, yy]; } }
    flush(); c.restore();
  }, { a: 0, cols: null });
  g.add(gr);
  // the compare bracket over the two fronts, `take` over it
  const br = DS.mark('over', (c, m) => {
    const st = m.state; if (!(st.a > 0.01)) return;
    const [ax, ay] = m.at([st.xa, st.ya + 8, 0]), [bx, by] = m.at([st.xb, st.yb + 8, 0]), y = Math.min(ay, by) - 18, lw = DS.T.line.mark;
    c.save(); c.globalAlpha *= st.a;
    KIT2D.pline(c, ax, ay, ax, y, 1, { lw, seed: 11 }); KIT2D.pline(c, ax, y, bx, y, 1, { lw, seed: 12 }); KIT2D.pline(c, bx, y, bx, by, 1, { lw, seed: 13 });
    if (st.wa > 0.01) { c.globalAlpha = st.a * st.wa; DS.textEm(c, 'take', st.left ? ax : bx, y - 8, 28, { face: 'strong', align: 'center', base: 'bottom', col: 'hero' }); }
    c.restore();
  }, { a: 0 });
  // round numbers beside the tiers, the ghost row's slots
  const rd = DS.mark('over', (c, m) => {
    const st = m.state; if (!(st.a > 0.01)) return;
    c.save();
    st.rows.forEach(([r, y, cnt, on]) => { if (!(on > 0.01)) return; const [lx, ly] = m.at([st.x, y + 40, 0]); c.globalAlpha = st.a * on; DS.textEm(c, `round ${r}`, lx, ly, 22, { face: 'code', align: 'right', base: 'middle', col: 'muted' }); DS.textEm(c, String(cnt), lx, ly + 30, 30, { face: 'numeral', align: 'right', base: 'middle', col: 'ink' }); });
    c.restore();
  }, { a: 0, rows: [], x: 0 });
  const gh = DS.mark('over', (c, m) => {
    const st = m.state; if (!(st.a > 0.01)) return;
    c.save(); c.globalAlpha *= st.a; c.strokeStyle = DS.color('line'); c.lineWidth = 1.6; c.setLineDash([5, 5]);
    for (let q = 0; q < n; q++) { const xx = (q - (n - 1) / 2) * TR.step + st.dx, A = m.at([xx - TR.w / 2, st.y, 0]), B = m.at([xx + TR.w / 2, st.y + 36, 0]); c.strokeRect(Math.min(A[0], B[0]), Math.min(A[1], B[1]), Math.abs(B[0] - A[0]), Math.abs(B[1] - A[1])); }
    c.setLineDash([]); const L = m.at([-(n / 2) * TR.step + st.dx - 14, st.y + 18, 0]); c.globalAlpha = st.a; DS.textEm(c, 'a second row', L[0], L[1], 22, { face: 'code', align: 'right', base: 'middle', col: 'ink' });
    c.restore();
  }, { a: 0, y: 0, dx: 0 });
  g.add(br, rd, gh);
  // the name chip and the counter card over tier 0's two ends
  const x0 = __tx(Q, p, 0, 0) - TR.step / 2, x1 = __tx(Q, p, n - 1, 0) + TR.step / 2, TOP = H(n) + 14;
  const name = p.name || 'merge', cs = DS.chipSize(name, { size: 26 }), nm = DS.printFront(cs[0] + 12, cs[1] + 14, (c, w, h) => DS.chipDraw(c, name, w / 2 - 2, h / 2 - 3, { size: 26 }), { ppu: 5 });
  nm.position.set(x0 + (cs[0] + 12) / 2 - 6, TOP + (cs[1] + 14) / 2, 0); nm.userData.face = 'camera'; g.add(nm);
  const cw = 118, chh = 84, cnt = DS.printFront(cw, chh, (c, w, h, st) => {
    c.save(); c.translate(w / 2, h / 2); c.fillStyle = DS.color('cream'); KIT2D.wobRR(c, w - 6, h - 6, 8, 61, 0.5); c.fill(); c.strokeStyle = DS.color('line'); c.lineWidth = 1.6; c.stroke(); c.restore();
    DS.textEm(c, String(st ? st.n : 0), w / 2, h * 0.44, 34, { face: 'numeral', align: 'center', base: 'middle', col: 'ink' });
    DS.captionDraw(c, 'comparisons', w / 2, h * 0.8, { size: 9, spacing: 2, align: 'center' });
  }, { ppu: 5, state: { n: 0 } });
  cnt.position.set(x1 - cw / 2 + 6, TOP + 6 + chh / 2, 0); cnt.userData.face = 'camera'; g.add(cnt);
  const loop = DS.loop(cnt, { pad: 9, p: 0 }); g.add(loop);
  const memo = String(p.memo || '').split('|').filter(s => s.trim());
  const mm = DS.mark('over', (c, m) => {
    const st = m.state, r = m.rect(cnt); if (!r) return;
    const em = Math.max(17, r[3] * 0.27), lh = em * 1.32, rx = r[0] - em * 0.7, yb = r[1] + r[3] * 0.62;
    c.save(); st.lines.forEach(([txt, a], i) => { if (!(a > 0.01)) return; const hero = txt[0] === '*'; c.globalAlpha = a; DS.textEm(c, hero ? txt.slice(1) : txt, rx, yb - (st.lines.length - 1 - i) * lh, em, { face: 'code', align: 'right', base: 'middle', col: hero ? 'hero' : 'ink' }); }); c.restore();
  }, { lines: [] }, { track: [cnt] });
  g.add(mm);
  g.userData.tr = { bars, gr, br, rd, gh, nm, cnt, loop, mm, memo, H, x0 };
  return g;
}
function update(o, p, ch, x) {
  const S = o.userData.tr, Q = tiersTrace(p), n = Q.n, R = Q.R, DY = p.dy || 130, H = S.H;
  const split = Math.max(0, Math.min(R, ch.split ?? 0)), t = Math.max(0, Math.min(Q.takes.length, ch.tick ?? 0)), k = Math.floor(t), f = t >= Q.takes.length ? 0 : t - k;
  const cur = k < Q.takes.length ? Q.takes[k] : null, cmpEnd = cur && cur.cmp ? 0.4 : 0.05, mv = __tsm((f - cmpEnd) / (1 - cmpEnd)), hot = __tc(ch.hot ?? 0), inA = __tc(ch.in ?? 1);
  const cols = [];
  for (let v = 1; v <= n; v++) {
    const hs = Q.hist.get(v); let tier, place, depth;
    // where it stands once takes < k are done: its last take's round output, or its own place before any
    let lastTake = null; for (const h of hs) { if (h[0] < k) lastTake = h; else break; }
    if (lastTake) { tier = R - lastTake[1]; place = lastTake[2]; depth = R - lastTake[1]; }
    else { tier = k > 0 ? R : split; place = Q.input.indexOf(v); depth = k > 0 ? R : split; }
    let xx = __tx(Q, p, place, depth), yy = -tier * DY, lift = 0, kk = 0;
    if (cur && cur.v === v) {
      const tx = __tx(Q, p, cur.to, R - cur.r), ty = -(R - cur.r) * DY;
      xx += (tx - xx) * __te(mv); yy += (ty - yy) * __te(mv); lift = Math.sin(Math.PI * mv) * 30; kk = hot;
    }
    if (cur && cur.cmp && f < cmpEnd + 0.05 && (v === cur.va || v === cur.vb)) kk = Math.max(kk, hot);
    S.bars.userData.set(v - 1, 0, { x: xx, y: (inA > 0.01 ? yy + lift : -10000), z: lift > 0.5 ? 12 : 0, k: kk });
    cols.push([xx, yy, lift]);
  }
  DS.set(S.gr, { a: inA, cols });
  // the bracket over the fronts while they are compared
  if (cur && cur.cmp && f < cmpEnd + 0.08) {
    const d = R - cur.r + 1, ya = -d * DY + H(cur.va), yb = -d * DY + H(cur.vb), drawn = __tsm(f / 0.12);
    DS.set(S.br, { a: __tc(ch.bracket ?? 0) * drawn * (1 - __tc((f - cmpEnd) / 0.08)), xa: __tx(Q, p, cur.fa, d), xb: __tx(Q, p, cur.fb, d), ya, yb, left: cur.v === cur.va, wa: __tsm((f - 0.18) / 0.08) });
  } else DS.set(S.br, { a: 0 });
  const counted = Q.cum[Math.min(Q.takes.length, k + (cur && cur.cmp && f >= 0.18 ? 1 : 0))];
  DS.reprint(S.cnt, { n: counted });
  { const a = __tc(ch.meter ?? 1) * inA; S.cnt.visible = a > 0.01; S.cnt.material.opacity = a; }
  { const a = __tc(ch.name ?? 1) * inA; S.nm.visible = a > 0.01; S.nm.material.opacity = a; }
  DS.set(S.loop, { p: __tc(ch.loop ?? 0) });
  const kk2 = Math.min(Q.takes.length, k + (cur && cur.cmp && f >= 0.18 ? 1 : 0));
  DS.set(S.rd, { a: __tc(ch.rounds ?? 0), x: __tx(Q, p, 0, R) - 60, rows: Array.from({ length: R }, (_, i) => { const r = i + 1, started = kk2 > (r - 1) * n || (r === 1 && ch.rounds > 0); return [r, -(R - r) * DY, Q.perRound[r][kk2], started ? 1 : 0]; }) });
  DS.set(S.gh, { a: __tc(ch.ghost ?? 0), y: -DY * 0.95, dx: -(1 - __te(__tc(ch.ghost ?? 0))) * 160 });
  DS.set(S.mm, { lines: S.memo.map((tx, i) => [tx, __tc(ch[`m${i + 1}`] ?? 0)]) });
}
