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

// The halving bar (sorting video, chapter 13): every possibility as one long bar facing the viewer; each yes-or-no
// question cuts it down the middle, one half fades away and the kept half stretches back to the bar's width (so the
// bar always shows what is left); a count of the questions and what is left under it. As a price strip (params.strip
// 1) the bar is a sorted list of rows, as binary search halves a sorted million.
//   params: of (the starting count, digits), unit (orders, flights), cuts (how many halvings to one), label (the
//   caption over the bar), strip (0 | 1), w (1000), h (110)
//   in 0…1     the bar and its caption show            cut 0…cuts   halvings done (fractional: the cut under way)
//   meter 0…1  the questions count                     left 0…1     what is left, under the bar
const __hv = (v) => Math.max(0, Math.min(1, v)), __hve = (p) => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
const __hside = (k) => ((k * 2654435761) >>> 0) % 2;
function __hleft(of, k) {
  let r = BigInt(String(of || '1')) / (2n ** BigInt(k)); if (r < 1n) r = 1n;
  const s = r.toString(); if (s.length <= 9) return [Number(s).toLocaleString('en-US'), ''];
  return [`${s[0]}.${s[1]} × 10`, String(s.length - 1)];
}
function build(p, x) {
  const g = new THREE.Group(), W = p.w || 1000, Hb = p.h || 110, PAD = 24, CW = W + 2 * PAD + 260, CH = Hb + 190;
  const card = DS.printFront(CW, CH, (c, w, h, st) => {
    if (!st) return;
    const x0 = PAD, y0 = 62, k = Math.floor(st.cut), f = st.cut - k, cuts = p.cuts || 118, done = k >= cuts;
    c.save(); c.globalAlpha *= st.in;
    if (p.label) DS.captionDraw(c, p.label, x0, 26, { size: 15, spacing: 2 });
    // the bar: the kept half (stretching back to full width) and the half going (fading, sliding away)
    const side = __hside(k), cutP = done ? 0 : __hv(f / 0.4), go = done ? 0 : __hve(__hv((f - 0.4) / 0.6));
    const keepX = side === 0 ? x0 : x0 + W / 2 * (1 - go), keepW = W / 2 + W / 2 * go, gone = done || go <= 0 ? null : [side === 0 ? x0 + W / 2 + W / 2 * go : x0 - W / 2 * go, W / 2, 1 - go];
    const bar = (bx, bw, a, seed) => {
      c.save(); c.globalAlpha *= a; c.beginPath(); KIT2D.rr(c, bx, y0, Math.max(2, bw), Hb, 8);
      c.fillStyle = DS.color('rest'); c.fill(); c.save(); c.clip(); c.globalAlpha *= 0.35; c.fillStyle = KIT2D.tx('hatch', { col: DS.color('line'), gap: 4, lw: 1, angle: -0.6 }); c.fillRect(bx, y0, bw, Hb);
      if (p.strip) { c.globalAlpha = a * 0.55; c.strokeStyle = DS.color('line'); c.lineWidth = 1; for (let q = 0; q < 40; q++) { const yy = y0 + 10 + q * 12; if (yy > y0 + Hb - 6) break; c.beginPath(); c.moveTo(bx + 8, yy); c.lineTo(bx + bw - 8, yy); c.stroke(); } }
      c.restore(); c.strokeStyle = DS.color('line'); c.lineWidth = 2; c.stroke(); c.restore();
    };
    c.save(); c.beginPath(); c.rect(x0 - 4, y0 - 14, W + 8, Hb + 28); c.clip();
    if (gone) bar(gone[0], gone[1], Math.pow(gone[2], 2) * 0.85, 2);
    bar(done ? x0 : (go > 0 ? keepX : x0), done ? W : (go > 0 ? keepW : W), 1, 1);
    if (!done && cutP > 0 && go <= 0) { c.strokeStyle = DS.color('hero'); c.lineWidth = 3; c.beginPath(); c.moveTo(x0 + W / 2, y0 - 10); c.lineTo(x0 + W / 2, y0 - 10 + (Hb + 20) * cutP); c.stroke(); }
    c.restore();
    // the count and what is left
    const asked = Math.min(cuts, k + (f >= 0.4 ? 1 : 0));
    if (st.meter > 0.01) { c.globalAlpha = st.in * st.meter; DS.textEm(c, String(asked), x0 + W + 40, y0 + Hb * 0.45, 64, { face: 'numeral', align: 'left', base: 'middle', col: done ? 'hero' : 'ink' }); DS.captionDraw(c, 'questions', x0 + W + 42, y0 + Hb * 0.45 + 46, { size: 13, spacing: 2 }); }
    if (st.left > 0.01) {
      c.globalAlpha = st.in * st.left; const [m, e] = __hleft(p.of, asked), y = y0 + Hb + 44, f2 = { face: 'numeral', align: 'left', base: 'middle', col: 'ink' };
      let xx = x0; DS.textEm(c, m, xx, y, 40, f2); xx += DS.textEmWidth(m, 40, { face: 'numeral' }) + 2;
      if (e) { DS.textEm(c, e, xx, y - 16, 24, f2); xx += DS.textEmWidth(e, 24, { face: 'numeral' }) + 6; }
      const unit = asked >= cuts || (!e && m === '1') ? String(p.unit || 'orders').replace(/s$/, '') : (p.unit || 'orders');
      DS.textEm(c, `${unit} left`, xx + 12, y + 4, 26, { face: 'code', align: 'left', base: 'middle', col: 'muted' });
    }
    c.restore();
  }, { ppu: 2, state: null });
  card.position.set((260) / 2 - 0, CH / 2, 0); card.userData.face = 'camera'; g.add(card);
  g.userData.hv = { card };
  return g;
}
function update(o, p, ch, x) {
  const C = o.userData.hv.card, a = __hv(ch.in ?? 1); C.visible = a > 0.01;
  DS.reprint(C, { in: +a.toFixed(2), cut: +Math.max(0, Math.min(p.cuts || 118, ch.cut ?? 0)).toFixed(3), meter: +__hv(ch.meter ?? 1).toFixed(2), left: +__hv(ch.left ?? 1).toFixed(2) });
}
