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

// The quote card (sorting video, scene 1): a cream card always facing the viewer, a quoted record rather than a caption:
// a question typing out in the mono face under a spaced caption (who asked, where, when), a pencilled rule, then a
// quoted answer pencilling in with its own caption; one phrase of the answer can take the hero wash; one pulse (the
// hero loop drawn round the card and gone).
//   params: q (the question), qby (its caption), a (the answer), aby (its caption), hero (a phrase of the answer)
//   in 0…1 the card shows   type 0…1 the question types out   ans 0…1 the answer pencils in
//   wash 0…1 the hero wash behind the phrase   pulse 0…1 the loop draws round (0 → 0.6) and fades (0.6 → 1)
const __qc = (v) => Math.max(0, Math.min(1, v));
const QC = { w: 1400, pad: 90, qs: 50, as: 44, cap: 20 };
function quoteWrap(text, size, face, max) {
  const out = []; let line = '';
  for (const w of String(text).split(' ')) { const t = line ? line + ' ' + w : w; if (line && DS.textEmWidth(t, size, { face }) > max) { out.push(line); line = w; } else line = t; }
  if (line) out.push(line); return out;
}
function quoteLayout(p) {
  const max = QC.w - QC.pad * 2, AS = p.as || QC.as, ql = p.q ? quoteWrap(p.q, QC.qs, 'code', max) : [], al = quoteWrap(`"${p.a || 'Answer.'}"`, AS, 'code', max);
  const qTop = QC.pad + 40, qlh = QC.qs * 1.45, rule = ql.length ? qTop + ql.length * qlh + 22 : -1, aTop = ql.length ? rule + 62 : QC.pad + 20, alh = AS * 1.45, by = aTop + al.length * alh + 14;
  return { ql, al, qTop, qlh, rule, aTop, alh, by, AS, h: by + 40 + QC.pad * 0.7 };
}
function build(p, x) {
  const g = new THREE.Group(), L = quoteLayout(p);
  const total = L.ql.reduce((s, l) => s + l.length, 0);
  const card = DS.printFront(QC.w, L.h, (c, w, h, st) => {
    if (!st) return;
    // a hatched graphite shadow down-right, the cream card, a firm outline
    c.save(); c.translate(w / 2 + 12, h / 2 + 14); c.fillStyle = KIT2D.tx('hatch', { col: DS.color('line'), gap: 5, lw: 2, angle: -0.5 }); c.globalAlpha *= 0.45; KIT2D.wobRR(c, w - 34, h - 34, 22, 72, 1.2); c.fill(); c.restore();
    c.save(); c.translate(w / 2 - 6, h / 2 - 6); c.fillStyle = DS.color('cream'); KIT2D.wobRR(c, w - 30, h - 30, 22, 71, 1.2); c.fill(); c.strokeStyle = DS.color('line'); c.lineWidth = 4.2; c.stroke(); c.restore();
    if (L.ql.length) DS.captionDraw(c, String(p.qby || ''), QC.pad, QC.pad - 6, { size: QC.cap, spacing: 5, align: 'left' });
    // the question, typed to st.n characters, a caret after it while typing
    let left = st.n, cx = QC.pad, cy = L.qTop;
    L.ql.forEach((ln, i) => {
      const y = L.qTop + i * L.qlh, part = ln.slice(0, Math.max(0, left)); left -= ln.length;
      if (part) DS.textEm(c, part, QC.pad, y, QC.qs, { face: 'code', align: 'left', base: 'middle', col: 'ink' });
      if (part.length && part.length <= ln.length) { cx = QC.pad + DS.textEmWidth(part, QC.qs, { face: 'code' }); cy = y; }
    });
    if (st.n > 0 && st.n < total && st.caret) { c.fillStyle = DS.color('ink'); c.fillRect(cx + 4, cy - QC.qs * 0.42, QC.qs * 0.5, QC.qs * 0.84); }
    if (st.ans > 0) {
      c.save(); c.globalAlpha *= Math.min(1, st.ans * 4);
      if (L.rule > 0) KIT2D.pline(c, QC.pad, L.rule, QC.pad + (w - QC.pad * 2) * Math.min(1, st.ans * 1.4), L.rule, 1, { lw: 2.4, seed: 73 });
      // the hero wash behind the phrase, under the answer's type
      if (p.hero && st.wash > 0) L.al.forEach((ln, i) => {
        const k = ln.indexOf(p.hero); if (k < 0) return;
        const x0 = QC.pad + DS.textEmWidth(ln.slice(0, k), L.AS, { face: 'code' }), ww = DS.textEmWidth(p.hero, L.AS, { face: 'code' }) * st.wash + 16, hh = L.AS * 1.25, hero = DS.color('hero');
        c.save(); c.translate(x0 - 8 + ww / 2, L.aTop + i * L.alh); KIT2D.wobRR(c, ww, hh, 8, 19, 0.8); c.globalAlpha *= 0.85 * (0.75 + 0.25 * (st.glow || 0)); c.fillStyle = hero; c.fill(); c.restore();
      });
      L.al.forEach((ln, i) => { const f = Math.max(0, Math.min(1, st.ans * L.al.length - i)); if (f <= 0) return; c.save(); c.beginPath(); c.rect(0, L.aTop + (i - 0.8) * L.alh, QC.pad + (w - QC.pad) * f, L.alh * 1.6); c.clip(); DS.textEm(c, ln, QC.pad, L.aTop + i * L.alh, L.AS, { face: 'code', align: 'left', base: 'middle', col: 'ink' }); c.restore(); });
      DS.captionDraw(c, String(p.aby || ''), QC.pad, L.by + 20, { size: QC.cap, spacing: 5, align: 'left' });
      c.restore();
    }
  }, { ppu: 1.6, state: null, solid: p.solid !== 0 });
  card.userData.face = 'camera'; card.position.y = 0;
  // the pulse: the hero loop round the card as it stands on screen (its own corners: a box round a turned card is
  // far bigger than the card)
  const loop = DS.mark('over', (c, m) => {
    const st = m.state; if (!(st.p > 0.01)) return;
    const P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => m.at([sx * QC.w / 2, sy * L.h / 2, 0])), xs = P.map(q => q[0]), ys = P.map(q => q[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    c.save(); c.globalAlpha *= st.a;
    KIT2D.focus(c, (x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0, st.p, { pad: 14, col: DS.color('hero'), seed: 5 });
    c.restore();
  }, { p: 0, a: 1 });
  card.add(loop); g.add(card);
  g.userData.q = { card, loop, total };
  return g;
}
function update(o, p, ch, x) {
  const Q = o.userData.q, a = __qc(ch.in ?? 1), ty = __qc(ch.type ?? 1), n = Math.round(ty * Q.total);
  Q.card.visible = a > 0.01; Q.card.material.opacity = a;
  const pu = __qc(ch.pulse ?? 0);
  DS.reprint(Q.card, { n, caret: ty < 1 && ty > 0, ans: +__qc(ch.ans ?? 1).toFixed(2), wash: +__qc(ch.wash ?? 0).toFixed(2), glow: +(pu > 0 && pu < 1 ? Math.sin(Math.PI * pu) : 0).toFixed(2) });
  DS.set(Q.loop, { p: +(pu <= 0 || pu >= 1 ? 0 : pu < 0.6 ? pu / 0.6 : 1).toFixed(3), a: +(pu < 0.6 ? 1 : 1 - (pu - 0.6) / 0.4).toFixed(3) });
}
