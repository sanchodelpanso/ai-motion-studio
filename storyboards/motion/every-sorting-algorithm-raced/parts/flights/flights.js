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

// The flight list (sorting video, scene 1; plan docs/sorting/plans/01-03-pilot.md v3): a cream card facing the viewer,
// a generic flight-search result (no airline, no booking brand): FLIGHTS, `1,000,000 results`, a `Price` sort button
// with its arrow, eight rows (route, time, price) in no order and `... 999,992 more` under them. A graphite arrow pointer
// rests on the button; a press fills it orange with one ripple and the rows snap into price order; later the rows fall
// back out of order, the card greys and a spinner turns over the list; then it folds down onto the paper.
// The baked type has no arrow or euro glyphs: the arrows are pencil strokes, the prices are in dollars.
//   in 0…1 the card shows   ptr 0…1 the pointer shows   hover 0…1 the button's graphite hatch   press 0…1 a press
//   (fills at once, one ripple ring 0.15 → 1)   on 0…1 the button stays filled   sorted 0…1 the rows in price order
//   (the rows move one after another, cheapest first)   count 0…1 the count's underline draws   frozen 0…1 greyed, the spinner shows   spin its turns   fold 0…1 folds down
const FL = {
  w: 1180, pad: 80, rowH: 66, top: 262,
  rows: [['LIS', 'BER', '07:40', 212], ['MAD', 'AMS', '09:15', 89], ['FCO', 'CDG', '06:05', 147], ['OSL', 'VIE', '13:50', 64],
    ['DUB', 'ATH', '17:25', 305], ['PRG', 'BCN', '11:10', 118], ['CPH', 'LIS', '20:35', 176], ['WAW', 'MXP', '08:45', 241]],
};
FL.h = FL.top + FL.rows.length * FL.rowH + 118;
FL.rank = FL.rows.map(r => FL.rows.filter(q => q[3] < r[3]).length);
const __fc = (v) => Math.max(0, Math.min(1, v)), __fe = (p) => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
function __flArrow(c, x0, y, x1, lw, head) {
  c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.moveTo(x1 - head, y - head * 0.8); c.lineTo(x1, y); c.lineTo(x1 - head, y + head * 0.8);
  c.lineWidth = lw; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke();
}
function build(p, x) {
  const g = new THREE.Group(), W = FL.w, H = FL.h, P = FL.pad;
  const bw = 236, bh = 64, bx = W - P - bw, by = 118;     // the button's box
  const card = DS.printFront(W, H, (c, w, h, st) => {
    if (!st) return;
    c.save(); c.translate(w / 2 + 12, h / 2 + 14); c.fillStyle = KIT2D.tx('hatch', { col: DS.color('line'), gap: 5, lw: 2, angle: -0.5 }); c.globalAlpha *= 0.45; KIT2D.wobRR(c, w - 34, h - 34, 22, 72, 1.2); c.fill(); c.restore();
    c.save(); c.translate(w / 2 - 6, h / 2 - 6); c.fillStyle = DS.color('cream'); KIT2D.wobRR(c, w - 30, h - 30, 22, 71, 1.2); c.fill(); c.strokeStyle = DS.color('line'); c.lineWidth = 4.2; c.stroke(); c.restore();
    const dim = 1 - 0.55 * st.frozen;
    // the header: FLIGHTS, the count, the button
    DS.captionDraw(c, 'FLIGHTS', P, P - 4, { size: 20, spacing: 5, align: 'left' });
    DS.textEm(c, '1,000,000', P, 150, 58, { face: 'numeral', align: 'left', base: 'middle', col: 'ink' });
    const cw = DS.textEmWidth('1,000,000', 58, { face: 'numeral' });
    DS.textEm(c, 'results', P + cw + 18, 156, 30, { face: 'label', align: 'left', base: 'middle', col: 'muted' });
    if (st.count > 0) KIT2D.pline(c, P - 4, 192, P - 4 + (cw + 8) * st.count, 194, 1, { lw: 3.2, seed: 31 });
    const on = Math.max(st.press > 0 ? 1 : 0, st.on) * (1 - st.frozen);
    c.save(); c.translate(bx + bw / 2, by + bh / 2);
    KIT2D.wobRR(c, bw, bh, bh / 2, 23, 0.8);
    if (on > 0) { c.save(); c.globalAlpha *= on; c.fillStyle = DS.color('ink'); c.fill(); c.restore(); }
    if (st.press > 0 && st.press < 1 && on > 0) { c.save(); c.globalAlpha *= on * (1 - Math.pow(st.press, 2)); c.fillStyle = DS.color('hero'); c.fill(); c.restore(); }
    if (st.hover > 0 && on < 1) { c.save(); c.globalAlpha *= st.hover * 0.5 * (1 - on); c.fillStyle = KIT2D.tx('hatch', { col: DS.color('line'), gap: 4, lw: 1.3, angle: -0.6 }); c.fill(); c.restore(); }
    c.strokeStyle = DS.color('line'); c.lineWidth = 3; c.stroke();
    const tc = on > 0.5 ? 'cream' : 'ink';
    DS.textEm(c, 'Price', -bw / 2 + 40, 2, 32, { face: 'strong', align: 'left', base: 'middle', col: tc });
    const ax = bw / 2 - 52; c.strokeStyle = DS.color(tc); c.lineWidth = 4; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(ax, 16); c.lineTo(ax, -16); c.moveTo(ax - 10, -6); c.lineTo(ax, -17); c.lineTo(ax + 10, -6); c.stroke();
    c.restore();
    if (st.press > 0.15 && st.press < 1) {   // one ripple ring
      const q = (st.press - 0.15) / 0.85; c.save(); c.translate(bx + bw / 2, by + bh / 2); c.globalAlpha *= 1 - q;
      KIT2D.wobRR(c, bw + 70 * q, bh + 70 * q, (bh + 70 * q) / 2, 29, 0.6); c.strokeStyle = DS.color('hero'); c.lineWidth = 3.5; c.stroke(); c.restore();
    }
    KIT2D.pline(c, P, 224, w - P, 224, 1, { lw: 2, seed: 37 });
    // the rows: each from its place in the list's order to its place in price order
    c.save(); c.globalAlpha *= 0.35;
    for (let k = 1; k < FL.rows.length; k++) KIT2D.pline(c, P, FL.top + k * FL.rowH, w - P, FL.top + k * FL.rowH, 1, { lw: 1.2, seed: 50 + k });
    c.restore();
    c.save(); c.globalAlpha *= dim;
    FL.rows.forEach((r, i) => {
      const e = __fe(__fc((st.sorted - 0.35 * FL.rank[i] / 7) / 0.65)), y = FL.top + FL.rowH * (i + (FL.rank[i] - i) * e) + FL.rowH / 2;
      DS.textEm(c, r[0], P, y, 32, { face: 'code', align: 'left', base: 'middle', col: 'ink' });
      const a0 = P + DS.textEmWidth(r[0], 32, { face: 'code' }) + 16, a1 = a0 + 46;
      c.strokeStyle = DS.color('ink'); __flArrow(c, a0, y, a1, 2.6, 8);
      DS.textEm(c, r[1], a1 + 16, y, 32, { face: 'code', align: 'left', base: 'middle', col: 'ink' });
      DS.textEm(c, r[2], 560, y, 30, { face: 'label', align: 'left', base: 'middle', col: 'muted' });
      DS.textEm(c, '$' + r[3], w - P, y, 36, { face: 'strong', align: 'right', base: 'middle', col: 'ink' });
    });
    DS.textEm(c, '... 999,992 more', P, FL.top + FL.rows.length * FL.rowH + 50, 26, { face: 'label', align: 'left', base: 'middle', col: 'muted' });
    c.restore();
    // frozen: the spinner over the list, a graphite arc with a darker head
    if (st.frozen > 0) {
      const sx = w / 2, sy = FL.top + FL.rowH * 4, R = 78;
      c.save(); c.globalAlpha *= st.frozen;
      c.beginPath(); c.arc(sx, sy, R + 34, 0, Math.PI * 2); c.fillStyle = DS.color('cream'); c.globalAlpha *= 0.92; c.fill(); c.globalAlpha /= 0.92;
      c.beginPath(); c.arc(sx, sy, R, 0, Math.PI * 2); c.strokeStyle = DS.color('line'); c.globalAlpha *= 0.22; c.lineWidth = 12; c.stroke(); c.globalAlpha /= 0.22;
      const a = st.spin * Math.PI * 2 - Math.PI / 2;
      c.beginPath(); c.arc(sx, sy, R, a - 1.9, a); c.strokeStyle = DS.color('line'); c.lineWidth = 12; c.lineCap = 'round'; c.stroke();
      c.beginPath(); c.arc(sx, sy, R, a - 0.35, a); c.strokeStyle = DS.color('ink'); c.lineWidth = 14; c.stroke();
      c.restore();
    }
    // the pointer: a graphite arrow with a cream fill and a soft shadow, its tip on the button
    if (st.ptr > 0) {
      const gl = __fe(st.glide ?? 1), px = bx + bw - 70 - (1 - gl) * 300, py = by + bh / 2 + 4 + (1 - gl) * 360, k = 2.6 * (1 - 0.08 * Math.sin(Math.PI * Math.min(1, st.press * 3)));
      const A = [[0, 0], [0, 23], [5.5, 17.5], [9.5, 26.5], [13, 25], [9, 16], [17, 16]];
      const path = (dx, dy) => { c.beginPath(); A.forEach(([u, v], j) => c[j ? 'lineTo' : 'moveTo'](px + dx + u * k, py + dy + v * k)); c.closePath(); };
      c.save(); c.globalAlpha *= st.ptr;
      path(5, 7); c.fillStyle = DS.color('line'); c.globalAlpha *= 0.25; c.fill(); c.globalAlpha /= 0.25;
      path(0, 0); c.fillStyle = DS.color('cream'); c.fill(); c.strokeStyle = DS.color('ink'); c.lineWidth = 3; c.lineJoin = 'round'; c.stroke();
      c.restore();
    }
  }, { ppu: 1.6, state: null, solid: true });
  card.userData.face = 'camera'; card.position.y = 0;
  g.add(card); g.userData.fl = { card };
  return g;
}
function update(o, p, ch, x) {
  const F = o.userData.fl, a = __fc(ch.in ?? 1), fold = __fc(ch.fold ?? 0), fe = __fe(fold), sy = Math.max(0.02, 1 - fe * 0.98);
  F.card.visible = a > 0.01 && fold < 0.999; F.card.material.opacity = a * (1 - Math.pow(fold, 3));
  F.card.scale.set(1 - 0.15 * fe, sy, 1); F.card.position.y = -FL.h / 2 * (1 - sy);
  const r2 = (v) => +(+v).toFixed(2);
  DS.reprint(F.card, { ptr: r2(__fc(ch.ptr ?? 1)), glide: r2(__fc(ch.glide ?? 1)), hover: r2(__fc(ch.hover ?? 0)), press: r2(__fc(ch.press ?? 0)), on: r2(__fc(ch.on ?? 0)),
    sorted: +__fc(ch.sorted ?? 0).toFixed(3), count: r2(__fc(ch.count ?? 0)), frozen: r2(__fc(ch.frozen ?? 0)), spin: +(+(ch.spin ?? 0) % 1).toFixed(3) });
}
