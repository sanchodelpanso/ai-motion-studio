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

// The results card (sorting video): a cream card facing the viewer, a spaced caption over a ranked list, one row per
// algorithm: its dark name chip, its comparisons right-aligned. One row can be orange; it can flip over to a second
// list (race 1's board and race 2's), the card turning about its middle.
//   params: rows ('tim:114,merge:122,…' in rank order; a name '?' is the mystery lane), rows2 (the second list),
//   title, title2 (the captions), hero (the row's name to wash orange; 'heap,?' for two, lit by hot and hot2), size
//   (row height, 40)
//   in 0…1     the card stands up        rows 0…N   how many rows show, top first
//   flip 0…1   to the second list        hot 0…1    the hero row in orange        loop 0…1  a pencil loop round it
//   hot2, loop2 the same for the second hero
const __bc = (v) => Math.max(0, Math.min(1, v));
const __rows = (s) => String(s || '').split(',').map(r => r.trim()).filter(Boolean).map(r => { const i = r.lastIndexOf(':'); return [r.slice(0, i), r.slice(i + 1)]; });
function boardDraw(p, which) {
  const rows = __rows(which ? p.rows2 : p.rows), title = which ? (p.title2 || p.title || '') : (p.title || ''), RH = p.size || 40, W = RH * 7.2, top = title ? RH * 1.3 : RH * 0.4, H = top + rows.length * RH + RH * 0.45;
  return { rows, title, RH, W, H, top, draw: (c, w, h, st) => {
    c.save(); c.translate(w / 2 + 3, h / 2 + 5); c.fillStyle = KIT2D.tx('hatch', { col: DS.color('line'), gap: 3, lw: 1.2, angle: -0.5 }); c.globalAlpha *= 0.45; KIT2D.wobRR(c, W, H, 12, 41 + which, 0.5); c.fill(); c.restore();
    c.save(); c.translate(w / 2, h / 2); c.fillStyle = DS.color('cream'); KIT2D.wobRR(c, W, H, 12, 41 + which, 0.5); c.fill(); c.strokeStyle = DS.color('line'); c.lineWidth = 1.8; c.stroke(); c.restore();
    const x0 = (w - W) / 2, y0 = (h - H) / 2;
    if (title) DS.captionDraw(c, title, x0 + RH * 0.45, y0 + RH * 0.72, { size: Math.round(RH * 0.32), spacing: 2 });
    rows.forEach(([name, n], i) => {
      if (!(st.rows > i + 0.01)) return;
      const hs = String(p.hero ?? '?').split(','), hi = hs.indexOf(name), lit = hi < 0 ? 0 : hi ? st.hot2 : st.hot, y = y0 + top + (i + 0.5) * RH, hero = lit > 0.5, a = __bc(st.rows - i), lp = hi < 0 ? 0 : hi ? st.loop2 : st.loop;
      c.save(); c.globalAlpha *= a;
      DS.textEm(c, String(i + 1), x0 + RH * 0.45, y, RH * 0.42, { face: 'code', align: 'left', base: 'middle', col: 'muted' });
      const o = { size: Math.round(RH * 0.5), ...(hero && { fill: 'hero' }) }, cs = DS.chipSize(name, o);
      DS.chipDraw(c, name, x0 + RH * 1.15 + cs[0] / 2, y, o);
      DS.textEm(c, n, x0 + W - RH * 0.45, y, RH * 0.62, { face: 'numeral', align: 'right', base: 'middle', col: hero ? 'hero' : 'ink' });
      if (hero && lp > 0.01) { c.strokeStyle = DS.color('hero'); c.lineWidth = 2.2; c.globalAlpha = a * lp; KIT2D.wobRR && (c.save(), c.translate(x0 + W / 2, y), KIT2D.wobRR(c, W - RH * 0.4, RH * 0.92, RH * 0.3, 77, 0.8), c.stroke(), c.restore()); }
      c.restore();
    });
  } };
}
function build(p, x) {
  const g = new THREE.Group(), cards = [0, 1].map(which => {
    const b = boardDraw(p, which), m = DS.printFront(b.W + 24, b.H + 24, b.draw, { ppu: 4, solid: true, state: { rows: 0, hot: 0, loop: 0, hot2: 0, loop2: 0 } });
    m.position.set(0, (b.H + 24) / 2, 0); m.userData.face = 'camera'; m.visible = false; g.add(m); return m;
  });
  g.userData.bd = { cards };
  return g;
}
function update(o, p, ch, x) {
  const [A, B] = o.userData.bd.cards, a = __bc(ch.in ?? 1), f = __bc(ch.flip ?? 0), s = (v) => 0.85 + 0.15 * v;
  const st = { rows: +Math.max(0, ch.rows ?? 99).toFixed(2), hot: __bc(ch.hot ?? 0), loop: +__bc(ch.loop ?? 0).toFixed(2), hot2: __bc(ch.hot2 ?? 0), loop2: +__bc(ch.loop2 ?? 0).toFixed(2) };
  for (const [m, on, fy] of [[A, f < 0.5, Math.cos(Math.PI * f)], [B, f >= 0.5, -Math.cos(Math.PI * f)]]) {
    m.visible = on && a > 0.01; m.material.opacity = a; m.scale.set(s(a), s(a) * Math.max(0.02, fy), 1);
    if (m.visible) DS.reprint(m, st);
  }
}
