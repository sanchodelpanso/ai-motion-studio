// Video 1's presets and templates (docs/channel-design-system-plan.md PS-08, PS-07 tier 4), for the sorting board's
// takes. They work on either take kit: X from scripts/sff/kit.mjs take() (with words: X.T('word') gives a time) or S
// from scripts/sorting/sample-kit.mjs (times in seconds). Both have node, key, go. A preset keys one part's channels
// at a time; a template lays a whole beat on the stage from its slots and returns the times it used.
//
// The parts are the board's own (scripts/sorting/parts): stage (array-ops), race (lane-race), chart (chart-stage, with
// mascot), recap (recap-board), title (title-card). Promoted to the pencil system in phase 3.

// ── presets (PS-08): name → what it keys, how long by default ──
export const P = {
  /** the thing's way in (a part's `in` channel): 0.55 s */
  appear: (X, id, t, len = 0.55, ch = 'in') => X.go(id, ch, t, t + len, 0, 1, 'eout'),
  /** its way out: 0.35 s */
  vanish: (X, id, t, len = 0.35, ch = 'in') => X.go(id, ch, t, t + len, 1, 0, 'ein'),
  /** the pencil loop round it (a part's `loop` channel): 0.5 s */
  focus: (X, id, t, len = 0.5, ch = 'loop') => X.go(id, ch, t, t + len, 0, 1, 'eout'),
  /** a channel washed into the hero colour (or out of it: a = 1, b = 0): 0.5 s */
  wash: (X, id, t, ch = 'hot', a = 0, b = 1, len = 0.5) => X.go(id, ch, t, t + len, a, b),
  /** one hop, one squash, one blink of a part that has them */
  hop: (X, id, t, len = 0.5) => X.go(id, 'hop', t, t + len, 0, 1, 'linear'),
  squash: (X, id, t, len = 0.4) => X.go(id, 'squash', t, t + len, 0, 1, 'linear'),
  blink: (X, id, t) => X.go(id, 'blink', t, t + 0.2, 0, 1, 'linear'),
  /** the mascot's eyes to v (−1 left … 1 right) */
  lookAt: (X, id, t, v, len = 0.3) => { X.key(id, 'look', t, X.at?.(id, 'look', t) ?? 0); X.key(id, 'look', t + len, v, 'eio'); },
  /** a meter's channel ticking from a to b: 0.6 s */
  countUp: (X, id, ch, t, a, b, len = 0.6) => X.go(id, ch, t, t + len, a, b, 'eout'),
  /** the hero wash crossing a row, place by place (the stage's `wave`): by count, 0.05 s a place */
  wave: (X, id, t, n = 32) => X.go(id, 'wave', t, t + Math.max(0.8, n * 0.045), 0, 1, 'linear'),
  /** lift-swap and every compare mark on (the stage slowed down to read each tick) / off again (fast) */
  slow: (X, id, t, len = 0.3, marks = STAGE_MARKS) => { for (const c of marks) X.go(id, c, t, t + len, 0, 1); },
  fast: (X, id, t, len = 0.4, marks = STAGE_MARKS) => { for (const c of marks) X.go(id, c, t, t + len, 1, 0); },
  /** the clock run fast from tick `from` to the end over [t0, t1] (at least 3 s): time goes to the ticks where values
   *  move (a compare that moves nothing gets a sixth of a move's time), the speed building over the first 40 % and
   *  then even, so the row is seen to converge rather than strobe */
  fastForward: (X, id, run, t0, t1, from = 0, to = run.ticks, keys = 16) => {
    t1 = Math.max(t1, t0 + 3);
    const n = run.n, cum = new Float64Array(run.ticks + 1);
    for (let k = 0; k < run.ticks; k++) {
      let moved = false; for (let i = 0; i < n && !moved; i++) moved = run.frames[k * n + i] !== run.frames[(k + 1) * n + i];
      cum[k + 1] = cum[k] + (moved ? 1 : 0.16);
    }
    const c0 = cum[Math.floor(from)], tot = cum[to] - c0, prog = (u) => (u < 0.4 ? u * u / 0.8 : 0.2 + (u - 0.4)) / 0.8;
    X.key(id, 'tick', t0, from);
    for (let q = 1; q <= keys; q++) {
      const want = c0 + tot * prog(q / keys); let lo = Math.floor(from), hi = to;
      while (lo < hi) { const mid = (lo + hi) >> 1; if (cum[mid] < want) lo = mid + 1; else hi = mid; }
      X.key(id, 'tick', t0 + (t1 - t0) * q / keys, q === keys ? to : lo, 'linear');
    }
    return t1;
  },
};
export const STAGE_MARKS = ['hot', 'ptr', 'bracket', 'verdict', 'arcs', 'frame', 'lift', 'pause', 'values', 'index'];

// ── the stage's geometry, for cameras: a column every 24 units, round x = 0; value v 6 + 3.2·v tall ──
export const stageX = (k, n = 32) => (k - (n - 1) / 2) * 24;
/** named shots of the stage: the whole row with its chips, or close on places [a, b] */
export const SHOT = {
  // (the name chip and the counter stand over the row's two ends: the whole row is 0 … 210 high)
  row: (x = 0) => [x, 92, 0, 0, 20, 1260, 24],
  rowTight: (x = 0) => [x, 92, 0, 0, 20, 1160, 24],
  // close on places [a, b] with the counter brought over them (the stage's follow): the pair in the middle, the
  // columns, the pointers in front and the count above all in frame
  /** two rows, one 300 behind the other (side-by-side); k < 1 comes closer */
  pair: (k = 1) => [0, 110, -150, 0, 36, 1420 * k, 24],
  /** the places a close shot shows round tick k: the compared pair and the held place, at least 8 places wide */
  around: (run, k, place) => {
    const q = [run.pairs[2 * k], run.pairs[2 * k + 1]]; if (run.held[k] >= 0) q.push(run.held[k]);
    const lo = place ?? Math.min(...q), hi = place ?? Math.max(...q), half = Math.max(4.5, (hi - lo) / 2 + 3);
    // (near an end of the row the shot leans in, so no more than two empty places show past the end)
    const m = Math.max(half - 2.5, Math.min(run.n + 1.5 - half, (lo + hi) / 2));
    return [m - half, m + half];
  },
  close: (a, b, n = 32) => { const m = (stageX(a, n) + stageX(b, n)) / 2, w = Math.abs(stageX(b, n) - stageX(a, n)) + 24; return [m, 104, 0, 0, 16, Math.max(800, w * 1.4), 24]; },
};

// ── templates (PS-07 tier 4) ──

/** every-x-item: one algorithm on the stage. The row is there (or drops in at `t0`); its name chip shows at `name`;
 *  `slow` ticks one by one from `slowAt` to `slowEnd` with every mark on (the camera close on where it works);
 *  then the rest fast until `doneAt`; the wave and the loop round its count at `doneAt`. Slots: id, run (the
 *  algorithm's SORT_RUN), t0, name, slowAt, slowEnd, slow (ticks), doneAt, drop (true: the row drops in at t0),
 *  cam (the camera's id; null for none), place: the place the slow ticks happen round (default: the first compared). */
export function everyXItem(X, s) {
  const { id = 'row', run, t0 = 0, slowAt, slowEnd, slow = 6, doneAt, cam = 'camera', drop = true, from = 0, lead = 3 } = s;
  const name = s.name ?? t0 + 0.6;
  if (drop) { X.go(id, 'in', t0, t0 + 1.2, 0, 1, 'linear'); P.appear(X, id, t0 + 0.8, 0.5, 'meter'); }
  P.appear(X, id, name, 0.5, 'name');
  // slow: each tick a compare then a move; the marks on just before the first
  P.slow(X, id, slowAt - 0.3);
  // (from > 0: the clock runs fast to tick `from` over `lead` s before the camera goes close)
  if (from > 0) P.fastForward(X, id, run, slowAt - 1.1 - lead, slowAt - 1.1, 0, from);
  X.key(id, 'tick', slowAt, from); X.key(id, 'tick', slowEnd, from + slow, 'linear');
  // fast: the marks off, the clock runs out, the pair stays orange until the end
  const fastAt = slowEnd + 0.2;
  P.fast(X, id, slowEnd, 0.4, STAGE_MARKS.filter(c => c !== 'hot' && c !== 'frame'));
  P.fastForward(X, id, run, fastAt, doneAt - 0.1, from + slow);
  X.go(id, 'hot', doneAt - 0.2, doneAt, 1, 0); X.go(id, 'frame', doneAt - 0.3, doneAt, 1, 0);
  P.wave(X, id, doneAt + 0.1, run.n); P.focus(X, id, doneAt + 0.4);
  if (cam) {
    // close on what the first slow tick compares (and holds), panning to the last one's; the counter brought over
    // the right of it, clear of the bracket
    const [a0, b0] = SHOT.around(run, from, s.place), [a1, b1] = SHOT.around(run, Math.max(0, Math.min(run.ticks - 1, from + slow - 1)), s.place);
    X.key(cam, 'orbit', slowAt - 1.1, SHOT.row()); X.key(cam, 'orbit', slowAt - 0.1, SHOT.close(a0, b0, run.n), 'eio');
    X.key(cam, 'orbit', slowEnd, SHOT.close(a1, b1, run.n), 'linear');
    X.key(cam, 'orbit', fastAt + 1, SHOT.row(), 'eio');
    X.key(id, 'followAt', slowAt - 1.1, b0 - 2.6); X.key(id, 'followAt', slowEnd, b1 - 2.6, 'linear');
    X.go(id, 'follow', slowAt - 1.1, slowAt - 0.1, 0, 1); X.go(id, 'follow', fastAt, fastAt + 1, 1, 0);
    // the name chip leaves the close shot (it would be cut at the edge) and comes back wide
    X.go(id, 'name', slowAt - 1.1, slowAt - 0.5, 1, 0); X.go(id, 'name', fastAt + 0.4, fastAt + 1, 0, 1);
  }
  return { slowAt, slowEnd, fastAt, doneAt };
}

/** side-by-side: two runs on the same input, rows one behind the other (`a` in front at z 0, `b` at z −300), racing
 *  from `go` to the slower one's finish at `end`, one comparison a tick on both; the winner's count looped at its
 *  finish. Slots: a, b (node ids of two stage nodes), runs [ra, rb], go, end, cam. */
export function sideBySide(X, s) {
  const { a, b, runs: [ra, rb], go, end, cam = 'camera' } = s, rate = Math.max(ra.ticks, rb.ticks) / (end - go);
  for (const [id, r] of [[a, ra], [b, rb]]) { X.key(id, 'tick', go, 0); X.key(id, 'tick', go + r.ticks / rate, r.ticks, 'linear'); P.wash(X, id, go - 0.3, 'hot', 0, 1, 0.3); X.go(id, 'hot', go + r.ticks / rate, go + r.ticks / rate + 0.2, 1, 0); }
  const win = ra.ticks <= rb.ticks ? a : b, wr = ra.ticks <= rb.ticks ? ra : rb, wt = go + wr.ticks / rate;
  P.wave(X, win, wt + 0.05, wr.n); P.focus(X, win, wt + 0.3);
  // (the rows 300 apart: seen from 36° up, the back row stands clear above the front row's chips)
  if (cam) { X.key(cam, 'orbit', go - 0.6, SHOT.pair()); X.key(cam, 'orbit', end, SHOT.pair(0.94), 'linear'); }
  return { winAt: wt, winner: win };
}

/** recap-board: the eight results ranked (rows in from `t0`, bars growing), the winner starred at `star`, the row
 *  the voice names orange at `hot` (1 bubble … 8 the ? lane); `rematch` switches to race 2's counts and order over
 *  3.2 s. Slots: id, t0, star, hot: [[t, row]…], rematch. */
export function recapBoard(X, s) {
  const { id = 'recap', t0 = 0, star, hot = [], rematch } = s;
  X.go(id, 'in', t0, t0 + 1.4, 0, 1, 'linear'); X.key(id, 'grow', t0, 0); X.go(id, 'grow', t0 + 1, t0 + 2.4, 0, 1);
  if (star !== undefined) X.go(id, 'star', star, star + 0.1, 0, 1);
  for (const [t, row] of hot) { X.key(id, 'hot', t - 0.05, X.at?.(id, 'hot', t - 0.05) ?? 0); X.key(id, 'hot', t, row); }
  if (rematch !== undefined) X.go(id, 'race', rematch, rematch + 3.2, 0, 1, 'linear');
  return {};
}

/** next-video: everything but one thing leaves; the camera pushes in on it while the next video's title card stands
 *  up behind. Slots: keep (node id), leave (ids), title (a title node's id), at, push (the camera's last orbit). */
export function nextVideo(X, s) {
  const { leave = [], title, at, push, cam = 'camera' } = s;
  leave.forEach((id, i) => P.vanish(X, id, at + i * 0.08));
  if (title) { P.appear(X, title, at + 0.4, 0.6); X.go(title, 'p', at + 0.8, at + 2.2, 0, 1, 'linear'); X.go(title, 'sub', at + 2.2, at + 2.6, 0, 1); }
  if (cam && push) X.key(cam, 'orbit', at + 2.8, push, 'eio');
  return { end: at + 2.8 };
}

/** meet-the-stage: the row drops in on `row`, its places on `places`, the counter card on `counter` (over the first
 *  pair: the camera goes close for it), one comparison slowly on `tick` (the count goes up as the bracket closes), then
 *  back to the whole row. Slots: id, row, places, counter, tick, run (for the first pair), cam. */
export function meetTheStage(X, s) {
  const { id = 'row', row, places, tick, counter, cam = 'camera', run } = s;
  // the camera: the whole row, close on the first compared pair for the tick, back out for the counter
  X.key(id, 'name', 0, 0);
  if (cam) {
    const [a, b] = run ? SHOT.around(run, 0) : [-4, 5];
    const t1 = Math.min(counter, tick) - 0.9, back = Math.max(counter + 0.6, tick + 2.1);
    X.key(cam, 'orbit', row, SHOT.row()); X.key(cam, 'orbit', t1, SHOT.row());
    X.key(cam, 'orbit', t1 + 0.9, SHOT.close(a, b), 'eio'); X.key(cam, 'orbit', back, SHOT.close(a, b), 'linear');
    X.key(cam, 'orbit', back + 1.2, SHOT.row(), 'eio');
    X.key(id, 'followAt', 0, b - 2.6); X.go(id, 'follow', 0, 0.01, 1, 1);
    X.go(id, 'follow', back + 0.2, back + 1.2, 1, 0);
  }
  X.go(id, 'in', row, row + 1.2, 0, 1, 'linear');
  X.go(id, 'index', places, places + 0.5, 0, 1); X.go(id, 'values', places + 0.2, places + 0.7, 0, 1);
  for (const c of ['hot', 'ptr', 'bracket', 'verdict', 'lift', 'pause']) X.go(id, c, tick - 0.3, tick, 0, 1);
  X.key(id, 'tick', tick, 0); X.key(id, 'tick', tick + 1.6, 1, 'linear');
  X.key(id, 'meter', 0, 0); P.appear(X, id, counter, 0.5, 'meter'); P.focus(X, id, counter + 0.5);
  return {};
}
