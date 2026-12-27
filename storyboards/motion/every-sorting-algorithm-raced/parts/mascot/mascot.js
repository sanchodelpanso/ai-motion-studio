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

// The box mascot (PS-07 tier 2, characters): v2's mascot() as a 3D thing, in putty pencil like the rest of the world
// (param fill: 'hero' makes it the lane's colour for good); washed in the lane's colour on `hot`, when it is the subject:
// a rounded body on two short legs, stubby arms, tall eyes with a glint. It never walks or slides (no people, people
// stand still): it hops, squashes, looks and blinks, and holds a pose. Stands on y = 0, facing +z, about 200 wide at
// sc 1 (param sc scales it).
//   in 0…1       drops in with a squash                      look −1…1  eyes left … right
//   up 0…1       eyes up                                      blink 0…1  the lids closing (a blink: 0 → 1 → 0 in 0.2 s)
//   hop 0…1      one hop (0 → 1)                              squash 0…1 one squash (0 → 1)
//   glad 0…1     both arms up                                 puzzled 0…1 a tilt, one arm up to its head, eyes apart
//   tired 0…1    arms down, lids half shut, a slump           hot 0…1    washed in the lane's colour
const __mc = (v) => Math.max(0, Math.min(1, v));
function build(p, x) {
  const g = new THREE.Group(), rig = new THREE.Group(); g.add(rig);
  const F = p.fill || 'rest', legO = F === 'hero' ? { fill: 'hero', wash: 'heroShade', k: 0.45 } : { fill: 'rest', wash: 'line', k: 0.22 };
  for (const side of [-1, 1]) { const leg = DS.block(26, 28, 26, { ...legO, seed: 8 + side, smudge: false }); leg.position.x = side * 46; rig.add(leg); }
  const torso = new THREE.Group(); torso.position.y = 26; rig.add(torso);
  const body = DS.block(200, 160, 150, { fill: F, r: 16, seed: 3, smudge: false }); torso.add(body);
  // arms hang from shoulders (pivots), so a pose turns them
  const arms = [-1, 1].map(side => {
    const pivot = new THREE.Group(); pivot.position.set(side * 100, 112, 40);
    const arm = DS.block(30, 52, 30, { fill: F, r: 10, seed: 23 + side, smudge: false }); arm.position.set(side * 8, -52, 28); pivot.add(arm);
    torso.add(pivot); return pivot;
  });
  // the face: eyes and cheeks, drawn again when the look, the lids or the mood change
  const face = DS.decal(body, (c, w, h, st) => {
    st = st || { lx: 0, ly: 0, lid: 0, apart: 0 };
    c.save(); c.globalAlpha = 1; c.translate(w / 2, h / 2);
    for (const side of [-1, 1]) {
      c.save(); c.translate(side * (42 + st.apart * 6) + st.lx * 15, -12 - st.ly * 13);
      const eh = 34 * (1 - st.lid * 0.92);
      c.fillStyle = DS.color('line'); KIT2D.wobRR(c, 18, Math.max(3, eh), Math.min(7, eh / 2), 3 + 40 + side, 0.6); c.fill();
      if (st.lid < 0.5) { c.fillStyle = DS.color('cream'); c.globalAlpha = 0.92; KIT2D.rr(c, -5, -eh * 0.38, 4.5, 7.5 * (1 - st.lid), 2); c.fill(); }
      c.restore();
    }
    c.strokeStyle = DS.color('heroShade'); c.lineWidth = 1.6; c.globalAlpha = 0.65; c.beginPath();
    for (const side of [-1, 1]) for (let i = 0; i < 3; i++) { const px = side * 66 + (i - 1) * 7, py = 20; c.moveTo(px - 3, py + 5); c.lineTo(px + 3, py - 5); }
    c.stroke(); c.restore();
  }, { state: { lx: 0, ly: 0, lid: 0, apart: 0 } });
  DS.smudge(g, { spread: 1.25 });
  g.scale.setScalar(p.sc || 1);
  g.userData.m = { rig, torso, arms, face, sc: p.sc || 1 };
  return g;
}
function update(o, p, ch, x) {
  const M = o.userData.m, inK = __mc(ch.in ?? 1), glad = __mc(ch.glad ?? 0), puz = __mc(ch.puzzled ?? 0), tired = __mc(ch.tired ?? 0);
  // in: drops from above and lands with a squash
  const drop = Math.pow(1 - Math.min(1, inK * 1.4), 2) * 320, land = inK > 0.7 ? DS.squash((inK - 0.7) / 0.3, 0.16) : [1, 1];
  const [sw, sh] = DS.squash(__mc(ch.squash ?? 0)), hop = DS.hop(__mc(ch.hop ?? 0), 60);
  M.rig.visible = inK > 0.01;
  M.rig.position.y = drop + hop;
  M.rig.scale.set(sw * land[0], sh * land[1] * (1 - tired * 0.06), sw * land[0]);
  M.torso.rotation.z = puz * 0.12 - tired * 0.0;
  M.torso.rotation.x = tired * 0.08;
  // arms: hanging (0), up (glad), one to the chin (puzzled), limp (tired)
  M.arms.forEach((a, i) => {
    const side = i ? 1 : -1, chin = side > 0 ? puz : 0;
    a.rotation.z = side * (glad * 2.5 + chin * 2.1) - side * tired * 0.1;
    a.rotation.x = -chin * 0.5;
  });
  { const k = __mc(ch.hot ?? 0); DS.wash(M.torso, k); }
  const blink = __mc(ch.blink ?? 0), lid = Math.max(Math.sin(Math.PI * blink), tired * 0.5);
  DS.reprint(M.face, { lx: +(ch.look ?? 0).toFixed(2), ly: +(__mc(ch.up ?? 0) - tired * 0.3).toFixed(2), lid: +lid.toFixed(2), apart: +puz.toFixed(2) });
}
