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

// The stopwatch (PS-07 tier 2, reading and measuring): a chunky toy stopwatch modelled in Blender
// (blender/models/pencil-stopwatch, PS-15's test model) and given the pencil finish by DS.model. Stands on its rim on
// the ground line, about 120 across, its face to +z.
//   in 0…1    drops in and lands with a squash       run       the hand's turns (1 = once round)
//   hot 0…1   the body washed in the lane's colour   press 0…1 the button pressed (0 → 1 → 0 in a press)
//   read 0…1  the readout under it shows   secs  the time it reads (params.fmt: 's2' → `0.02 s`, 'mmss' → `8:00`;
//   params.hero 1: the hand and the readout in the lane's colour)
// The whole watch faces the camera (its face square to the view, in a flat or an isometric shot alike): a card beside
// it faces the camera too, so nothing in a shot stands at an angle of its own.
const SW_URL = '/scenes/models/pencil-stopwatch-64a68cb4.glb';
const __sw = (v) => Math.max(0, Math.min(1, v));
function build(p, x) {
  const g = new THREE.Group(), facing = new THREE.Group(), rig = new THREE.Group(); facing.userData.face = 'camera'; g.add(facing); facing.add(rig);
  const model = DS.model(SW_URL, { seed: 13 });
  rig.add(model);
  DS.smudge(facing, { spread: 1.1 });
  const fs = p.size || 44, hero = p.hero === 1, rw = fs * 4.6, rh = fs * 1.7;
  const read = DS.printFront(rw + 14, rh + 14, (c, w, h, st) => {
    if (!st) return;
    c.save(); c.translate(w / 2 - 3, h / 2 - 3);
    c.fillStyle = KIT2D.tx('hatch', { col: DS.color('line'), gap: 3, lw: 1.2, angle: -0.5 }); c.globalAlpha *= 0.5; KIT2D.rr(c, -rw / 2 + 4, -rh / 2 + 6, rw, rh, 12); c.fill(); c.globalAlpha /= 0.5;
    c.fillStyle = DS.color('cream'); KIT2D.rr(c, -rw / 2, -rh / 2, rw, rh, 12); c.fill(); c.strokeStyle = DS.color('line'); c.lineWidth = 2.2; c.stroke();
    DS.textEm(c, st.text, 0, 1, fs, { face: 'numeral', align: 'center', base: 'middle', col: hero ? 'hero' : 'ink' });
    c.restore();
  }, { ppu: 3, state: null });
  read.position.y = -rh * 0.75; facing.add(read);
  g.userData.sw = { rig, model, read, hero };
  return g;
}
function update(o, p, ch, x) {
  const S = o.userData.sw, k = __sw(ch.in ?? 1);
  const drop = Math.pow(1 - Math.min(1, k * 1.4), 2) * 260, land = k > 0.7 ? DS.squash((k - 0.7) / 0.3, 0.12) : [1, 1];
  S.rig.visible = k > 0.01; S.rig.position.y = drop; S.rig.scale.set(land[0], land[1], land[0]);
  const hand = S.model.userData.part('hand'); if (hand) hand.rotation.z = -Math.PI * 2 * (ch.run ?? 0);
  const btn = S.model.userData.part('button'); if (btn) { if (btn.userData.y0 === undefined) btn.userData.y0 = btn.position.y; btn.position.y = btn.userData.y0 - 5 * Math.sin(Math.PI * __sw(ch.press ?? 0)); }
  const body = S.model.userData.part('body'); if (body) DS.wash(body, __sw(ch.hot ?? 0));
  if (hand && S.hero) DS.wash(hand, 1);
  const ra = __sw(ch.read ?? 0), secs = Math.max(0, +(ch.secs ?? 0));
  S.read.visible = ra > 0.01; S.read.material.opacity = ra;
  const text = p.fmt === 'mmss' ? `${Math.floor(secs / 60)}:${String(Math.floor(secs % 60)).padStart(2, '0')}` : `${secs.toFixed(2)} s`;
  DS.reprint(S.read, { text });
}
