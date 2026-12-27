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

// The race (sorting video, scene 1; plan docs/sorting/plans/01-the-race.md): eight lanes, each a row of the same 32
// values as columns, each sorted by its own algorithm one comparison a tick (scripts/sorting/sim/sorts.js, put in front
// of this file when the part is pushed). Lanes run along x, back to front in depth; the front lane is the mystery one.
// Every value is a column (DS.bars: one height, eight copies, one per lane) that moves to its place at each tick with
// a small hop. Channels (all set by the take, scripts/sorting/takes/01-the-race.mjs):
//   grow 0…1   the columns dropped into the lanes, front lane first      names 0…1  the name chips, lane by lane
//   growQ, namesQ 0…1  when keyed (−1, the default: they follow grow, names), the ? lane on its own (grow and names then bring in the seven textbook lanes)
//   board 0…1  the counter cards                                         tick       race 1's clock (comparisons)
//   deal 0…1   the columns lifted and dealt race 2's row: sorted but for two tall values moved early   tick2  its clock
//   hot0…7     the lane's compared pair in orange (0…1)                  flash      the ? lane's staircase in orange
//   flashB     bubble's staircase in orange (race 2)                     w0…7       race 1's place, struck through, by race 2's
//   r0…7       race 1's rank chip, right of the lane's counter (0…1)    s0…7       race 2's
//   solo, soloK  the chips of every other lane fade (soloK 0…1)          logos 0…3  the logo cards in front of the ? lane
//   loopQ        the orange pencil loop round the mystery lane's race 2 rank chip
//   loopC 0…1  the pencil loop round bubble's counter                     loopR 0…1  round bubble's race 2 rank chip
const RACE = {
  n: 32, seed: 5, algos: ['bubble', 'selection', 'insertion', 'shell', 'heap', 'quick', 'merge', 'tim'],
  names: ['bubble', 'selection', 'insertion', 'shell', 'heap', 'quick', 'merge', '?'],
  laneZ: (i) => -490 + 140 * i, step: 24, w: 21, x: (k) => -372 + 24 * k, h: (v) => 6 + 3.2 * v,
  chipRight: -400, counterX: 482, finishX: 400, logos: ['google-chrome-logo', 'python-logo', 'android-logo'],
};
const __races = {};
function raceRuns() {
  if (__races.r) return __races.r;
  const one = (kind) => { const input = SORT_INPUT(RACE.n, RACE.seed, kind), runs = RACE.algos.map(a => SORT_RUN(a, input)); const sorted = [...runs.map(r => r.ticks)].sort((a, b) => a - b); return { input, runs, rank: runs.map(r => sorted.indexOf(r.ticks) + 1) }; };
  return (__races.r = [one('shuffled'), one('almost')]);
}
const __ord = (k) => `${k}${k % 10 === 1 && k !== 11 ? 'st' : k % 10 === 2 && k !== 12 ? 'nd' : k % 10 === 3 && k !== 13 ? 'rd' : 'th'}`;
const __back = (p) => 1 + 2.70158 * Math.pow(p - 1, 3) + 1.70158 * Math.pow(p - 1, 2);
const __e = (p) => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2, __c = (v) => Math.max(0, Math.min(1, v));
// where each value stands in a run at a fractional tick: [x, lift, dz] per value (index 0 = value 1), and the pair
// compared. A value that moves steps out of its row while it travels, in depth: values going left pass in front,
// values going right behind, so a column never passes through another (a merge's long move goes left, the values it
// passes go right one place)
function rowAt(run, t) {
  const n = run.n, k = Math.max(0, Math.min(run.ticks, Math.floor(t))), f = t >= run.ticks ? 0 : __c(t - k), a = k * n, b = Math.min(run.ticks, k + 1) * n;
  const pa = new Int16Array(n), pb = new Int16Array(n);
  for (let i = 0; i < n; i++) { pa[run.frames[a + i] - 1] = i; pb[run.frames[b + i] - 1] = i; }
  const e = __e(f), out = [];
  for (let v = 0; v < n; v++) {
    const i0 = pa[v], i1 = pb[v], arc = Math.sin(Math.PI * f);
    out.push(i0 === i1 ? [RACE.x(i0), 0, 0] : [RACE.x(i0) + (RACE.x(i1) - RACE.x(i0)) * e, arc * 5, arc * (i1 < i0 ? 1 : -1) * Math.min(30, 14 + 4 * Math.abs(i1 - i0))]);
  }
  const cmp = k < run.ticks ? [run.frames[a + run.pairs[2 * k]] - 1, run.frames[a + run.pairs[2 * k + 1]] - 1] : null;
  return { at: out, cmp, done: t >= run.ticks };
}

function build(p, x) {
  const g = new THREE.Group(), R = raceRuns(), L = RACE.algos.length;
  const bars = DS.bars(Array.from({ length: RACE.n }, (_, v) => RACE.h(v + 1)), L, { w: RACE.w, d: RACE.w, r: 4, seed: 11 });
  g.add(bars);
  const lanes = [];
  for (let i = 0; i < L; i++) {
    const z = RACE.laneZ(i), lane = { z };
    lane.gd = DS.ground({ x0: -404, x1: 424, z: z + RACE.w / 2 + 2 }); g.add(lane.gd);
    // one smudge along the row (the columns move every tick; their own smudges would redraw the paper each time)
    g.add(lane.sm = DS.mark('under', (c, m) => {
      if (!(m.state.a > 0.01)) return; c.save(); c.globalAlpha *= m.state.a;
      for (let s = 0; s < 8; s++) {
        const xa = -384 + s * 96, xb = xa + 96, A = m.at([xa, 0, z]), B = m.at([xb, 0, z]), F = m.at([xa, 0, z + 14]);
        KIT2D.smudge(c, (A[0] + B[0]) / 2, (A[1] + B[1]) / 2 + 2, Math.abs(B[0] - A[0]) * 1.08, { h: Math.max(4, Math.abs(F[1] - A[1]) * 1.6), a: 0.85, seed: 40 + i * 9 + s });
      }
      c.restore();
    }, { i, a: 0 }));
    // the name chip (the mystery lane's a bare ?: the orange star is the winner's)
    const name = RACE.names[i], cs = DS.chipSize(name, { size: 26 }), nm = DS.printFront(cs[0] + 12, cs[1] + 14, (c, w, h) => DS.chipDraw(c, name, w / 2 - 2, h / 2 - 3, { size: 26 }), { ppu: 5 });
    const nw = cs[0] + 12; nm.position.set(RACE.chipRight - nw / 2, 26, z); nm.userData.face = 'camera'; g.add(nm); lane.name = nm;
    // race 1's and race 2's rank chips, at the finish: right of the counter card
    lane.rank = [0, 1].map(r => {
      const rk = R[r].rank[i], txt = __ord(rk), o = { size: 24, star: rk === 1 }, s = DS.chipSize(txt, o);
      const m = DS.printFront(s[0] + 12, s[1] + 14, (c, w, h) => DS.chipDraw(c, txt, w / 2 - 2, h / 2 - 3, o), { ppu: 5 });
      m.position.set(RACE.counterX + 59 + 12 + (s[0] + 12) / 2, 47, z); m.userData.face = 'camera'; m.visible = false; g.add(m); return m;
    });
    // race 1's place again, pale and struck through, right of race 2's rank chip: the order that flipped
    {
      const r2 = DS.chipSize(__ord(R[1].rank[i]), { size: 24, star: R[1].rank[i] === 1 }), txt = `was ${__ord(R[0].rank[i])}`, o = { size: 20, fill: 'cream', txt: 'graphite.700' }, s = DS.chipSize(txt, o);
      const m = DS.printFront(s[0] + 12, s[1] + 14, (c, w, h) => {
        DS.chipDraw(c, txt, w / 2 - 2, h / 2 - 3, o);
        c.strokeStyle = DS.color('line'); c.lineWidth = 1.6; c.globalAlpha *= 0.8; c.beginPath(); c.moveTo(10, h / 2 - 2); c.quadraticCurveTo(w / 2, h / 2 - 5, w - 12, h / 2 - 4); c.stroke();
      }, { ppu: 5 });
      m.position.set(RACE.counterX + 59 + 12 + r2[0] + 12 + 10 + (s[0] + 12) / 2, 47, z); m.userData.face = 'camera'; m.visible = false; g.add(m); lane.was = m;
    }
    // the counter card: the lane's name over it, comparisons so far, big, and the word under it (so a close shot of the
    // results column says whose count is whose without the name chips at the other end)
    const cw = 118, ch = 84;
    const cnt = DS.printFront(cw, ch, (c, w, h, st) => {
      c.save(); c.translate(w / 2, h / 2); c.fillStyle = DS.color('cream'); KIT2D.wobRR(c, w - 6, h - 6, 8, 60 + i, 0.5); c.fill(); c.strokeStyle = DS.color('line'); c.lineWidth = 1.6; c.stroke(); c.restore();
      DS.captionDraw(c, RACE.algos[i] === 'tim' ? '?' : RACE.algos[i], w / 2, h * 0.19, { size: 11, spacing: 2, align: 'center', col: 'ink' });
      DS.textEm(c, String(st ? st.n : 0), w / 2, h * 0.52, 32, { face: 'numeral', align: 'center', base: 'middle', col: 'ink' });
      DS.captionDraw(c, 'comparisons', w / 2, h * 0.83, { size: 10.5, spacing: 1.6, align: 'center' });
    }, { ppu: 5, state: { n: 0 } });
    cnt.position.set(RACE.counterX, 47, z); cnt.userData.face = 'camera'; g.add(cnt); lane.count = cnt;
    lanes.push(lane);
  }
  const fin = DS.dash([RACE.finishX, 0, -560], [RACE.finishX, 0, 560], { p: 0, lw: 1.6 }); g.add(fin);
  // the logo cards: a row on the empty paper in front of the mystery lane
  const LS = 170, logos = RACE.logos.map((id, k) => {
    const m = DS.printFront(LS, LS, (c, w, h, st) => {
      c.save(); c.translate(w / 2, h / 2); c.fillStyle = DS.color('cream'); KIT2D.wobRR(c, w - 8, h - 8, 12, 80 + k, 0.5); c.fill(); c.restore();
      c.save(); c.globalAlpha *= 0.94; KIT2D.pic(c, id, w / 2, h / 2, w * 0.62, h * 0.62); c.restore();
      c.save(); c.globalAlpha *= 0.3; c.fillStyle = KIT2D.tx('grain', { col: DS.color('paper'), size: 2, density: 0.2 }); c.fillRect(0, 0, w, h); c.restore();
    }, { ppu: 4, solid: true, state: { ready: DS.picReady(id) } });
    m.position.set(-250 + k * 200, LS / 2 + 10, RACE.laneZ(L - 1) + 230); m.userData.face = 'camera'; m.userData.y0 = m.position.y; m.visible = false; g.add(m); return m;
  });
  const loopC = DS.loop(lanes[0].count, { pad: 9, p: 0 }), loopR = DS.loop(lanes[0].rank[1], { pad: 12, p: 0 }), loopQ = DS.loop(lanes[L - 1].rank[1], { pad: 12, p: 0 });
  g.add(loopC, loopR, loopQ);
  g.userData.race = { bars, lanes, logos, loopC, loopR, loopQ, fin };
  return g;
}

function update(o, p, ch, x) {
  const S = o.userData.race, R = raceRuns(), L = RACE.algos.length, deal = __c(ch.deal ?? 0), grow = __c(ch.grow ?? 1);
  for (let i = 0; i < L; i++) {
    const z = RACE.laneZ(i), lane = S.lanes[i], r1 = R[0].runs[i], r2 = R[1].runs[i];
    const A = rowAt(r1, ch.tick ?? 0), B = deal > 0 ? rowAt(r2, ch.tick2 ?? 0) : null;
    const hot = __c(ch[`hot${i}`] ?? 0), flash = i === L - 1 ? __c(ch.flash ?? 0) : i === 0 ? __c(ch.flashB ?? 0) : 0;
    // dropped in lane by lane, front first; each column a little after its left neighbour
    const solo7 = (ch.growQ ?? -1) >= 0, g0 = solo7 && i === L - 1 ? __c(ch.growQ) : __c((grow * 1.6 - (L - (solo7 ? 2 : 1) - i) * 0.08));
    // the lane's ground line draws on as its columns come; its smudge with them
    DS.set(lane.gd, { p: __c(g0 * 2) }); DS.set(lane.sm, { a: __c(g0 * 1.5 - 0.3) });
    for (let v = 0; v < RACE.n; v++) {
      let [px, lift, dz] = A.at[v], k = flash;
      if (A.cmp && (A.cmp[0] === v || A.cmp[1] === v) && deal === 0) k = Math.max(k, hot);
      if (B) {
        // dealt again: up, across to the almost-sorted row's place, down; then race 2
        const d = __c(deal * 1.25 - (v / RACE.n) * 0.25), [qx, ql, qz] = B.at[v];
        px = px + (qx - px) * __e(d); lift = Math.sin(Math.PI * d) * 70 + (d >= 1 ? ql : 0); dz = d >= 1 ? qz : dz * (1 - d);
        if (d >= 1 && B.cmp && (B.cmp[0] === v || B.cmp[1] === v)) k = hot;
      }
      const drop = __c(g0 * 1.5 - (v / RACE.n) * 0.5), y = (1 - __e(drop)) * 260;
      S.bars.userData.set(v, i, { x: px, y: lift + y + (drop <= 0 ? -10000 : 0), z: z + dz, k });
    }
    // chips: the lane's name, race 1's rank (gone as the rows are dealt again), race 2's
    const nameA = (ch.namesQ ?? -1) >= 0 && i === L - 1 ? __c(ch.namesQ) : __c((ch.names ?? 1) * 1.6 - (L - ((ch.namesQ ?? -1) >= 0 ? 2 : 1) - i) * 0.08), solo = ch.solo ?? -1, sk = __c(ch.soloK ?? 0), dim = solo >= 0 && solo !== i ? 1 - sk : 1;
    lane.name.material.opacity = nameA * dim; lane.name.visible = nameA > 0.01; lane.name.scale.setScalar(0.8 + 0.2 * __e(nameA));
    [[ch[`r${i}`] ?? 0, 1 - __c(deal * 3)], [ch[`s${i}`] ?? 0, 1]].forEach(([q, keep], r) => {
      const m = lane.rank[r], a = __c(q) * keep * dim; m.visible = a > 0.01; m.material.opacity = a; m.scale.setScalar(0.5 + 0.5 * __back(__c(q))); m.position.y = 47 + DS.hop(__c(q * 1.3), 18);
    });
    { const q = __c(ch[`w${i}`] ?? 0); lane.was.visible = q > 0.01; lane.was.material.opacity = q; lane.was.scale.setScalar(0.5 + 0.5 * __back(q)); }
    // the counter: this race's comparisons so far
    const run = deal >= 0.5 ? r2 : r1, t = deal >= 0.5 ? (ch.tick2 ?? 0) : (ch.tick ?? 0), n = Math.min(run.ticks, Math.max(0, Math.floor(t)));
    const ba = __c(ch.board ?? 1) * (deal > 0 && deal < 1 ? Math.abs(1 - 2 * deal) : 1);
    lane.count.material.opacity = ba * dim; lane.count.visible = ba > 0.01;
    DS.reprint(lane.count, { n: deal > 0.3 && deal < 0.5 ? r1.ticks : n });
  }
  S.logos.forEach((m, k) => { const q = __c((ch.logos ?? 0) - k); m.visible = q > 0.01; m.material.opacity = q; m.scale.setScalar(0.7 + 0.3 * __e(q)); m.position.y = m.userData.y0 + DS.hop(q, 20); DS.reprint(m, { ready: DS.picReady(RACE.logos[k]) }); });
  DS.set(S.fin, { p: __c(grow * 1.4 - 0.4) });
  DS.set(S.loopC, { p: __c(ch.loopC ?? 0) }); DS.set(S.loopR, { p: __c(ch.loopR ?? 0) }); DS.set(S.loopQ, { p: __c(ch.loopQ ?? 0) });
}
