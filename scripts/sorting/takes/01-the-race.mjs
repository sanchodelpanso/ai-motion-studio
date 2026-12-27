// Scene 1 · the race (staging plan docs/sorting/plans/01-03-pilot.md v3, the creator's script v4): isometric,
// orthographic, from the first frame. The flight list (a card facing the viewer) with its pointer on `Price`: the press,
// the rows snap into price order, a stopwatch reads 0.02 s; the wrong sort: the rows fall back, the card greys under a
// spinner, a second stopwatch runs to 8:00; the stopwatches go, the card folds down, the eight lanes drop in (the logos
// on their names), race 1 (only the ? lane orange) to the ? lane's win, the logos again, bubble's 496; the deal, race 2.
// Every key on a word.
import { readFileSync } from 'node:fs';
import { take } from '../../sff/kit.mjs';
export const BOARD = 'every-sorting-algorithm-raced';

const SIM = new Function(`${readFileSync(new URL('../sim/sorts.js', import.meta.url), 'utf8')}; return { SORT_INPUT, SORT_RUN };`)();
const ALGOS = ['bubble', 'selection', 'insertion', 'shell', 'heap', 'quick', 'merge', 'tim'], N = 32, SEED = 5;
const runs = (kind) => { const input = SIM.SORT_INPUT(N, SEED, kind); return ALGOS.map(a => SIM.SORT_RUN(a, input).ticks); };

// the iso camera: screen axes in the world (yaw 45°, pitch 35.26°), a point on the screen as a world point
const YAW = 45, PITCH = 35.26, r = [Math.SQRT1_2, 0, -Math.SQRT1_2], d = [0.57735, 0.57735, 0.57735], u = [-0.40825, 0.8165, -0.40825];
export const W3 = (sx, sy, depth = 0) => [0, 1, 2].map(i => sx * r[i] + sy * u[i] + depth * d[i]);
/** an orbit looking at screen point (sx, sy) of the world, H units tall */
export const ISO = (sx, sy, H) => [...W3(sx, sy).map(v => +v.toFixed(1)), YAW, PITCH, 2400, 24, H];
// shots: [screen x, screen y, H]
const RES = [405, -180, 740], RES2 = [409, -183, 720], END1 = [62, -15, 965], WIDE = [40, 40, 1000], CARD = [40, 40, 960], WIN = [-268, -150, 905], NEAR = [40, 30, 960], START = [-76, 40, 800];
// the card (x 0.44 of the frame, about half its width) and the two stopwatches in a column at x 0.80
const AT = (sx, sy, depth, sc, rot = 0) => { const p = W3(sx, sy, depth); return { x: +p[0].toFixed(1), y: +p[1].toFixed(1), z: +p[2].toFixed(1), sc, rot }; };

export function build() {
  const X = take(BOARD, 'the-race'), { T, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Isometric, orthographic: the flight card, a slow push; wide on the eight lanes; in on the ? lane as it wins, wide for bubble\'s 496, the deal and race 2.', at: { x: 0, y: 0, z: 0 }, params: { orbit: ISO(...WIDE) } });
  X.node({ id: 'race', type: 'race', about: 'Eight lanes of the same 32 shuffled columns, each sorted by its own algorithm one comparison a tick; the ? lane wins; dealt again almost in order, bubble comes second.', means: 'every sorting algorithm, raced on the same data', at: { x: 0, y: 0, z: 0 } });
  X.node({ id: 'fl', type: 'flights', about: 'The flight list: a million results, the Price button pressed, the rows snapping into price order; then frozen under a spinner.', means: 'sorting, felt: the same click, a fast sort or a slow one', at: AT(-67, 40, 1200, 0.72) });
  X.node({ id: 'sw1', type: 'stopwatch', about: 'The fast sort\'s stopwatch: 0.02 s.', at: AT(560, 215, 1300, 1.25, 0.785), params: { fmt: 's2' } });
  X.node({ id: 'sw2', type: 'stopwatch', about: 'The wrong sort\'s stopwatch, running to 8:00 (orange).', at: AT(560, -175, 1300, 1.25, 0.785), params: { fmt: 'mmss', hero: 1 } });

  const price = T('price'), use = T('use'), mins = T('minutes'), yet = T('yet'), every = T('every'), seven = T('seven'), go0 = T('go'), first = T('firstless'), that = T('that');
  const bub = T('bubble'), work = T('work'), deal = T('deal'), second = T('second', 1);   // "second" is said first in "a second"
  const snaps = T('snaps'), now = T('now'), flips = T('flips'), bub2 = T('bubble', 1);

  // ── the camera ──
  const CAM = [], cam = (t, s, e) => CAM.push([t, s, e]);
  cam(0, START); cam(snaps - 0.7, START, 'linear'); cam(snaps + 0.35, WIDE, 'eio'); cam(every, CARD, 'linear'); cam(every + 1.2, WIDE, 'eio'); cam(go0, NEAR, 'linear');
  cam(go0 + 0.9, NEAR); cam(first - 0.15, WIN, 'eio'); cam(first + 0.45, WIN); cam(bub + 0.2, WIDE, 'eio');
  // the flip: a push onto the results column (counters and rank chips, bubble at the top, the ? lane at the bottom)
  cam(deal + 1.05, WIDE); cam(second - 0.45, END1, 'linear'); cam(second + 0.75, RES, 'eio'); cam(L, RES2, 'linear');
  for (const [t, s, e] of CAM) k('camera', 'orbit', t, ISO(...s), e);

  // ── 1 · the pointer on Price; the press on "price"; the rows snap; the stopwatch: 0.02 s ──
  const pr = snaps - 0.3;
  k('fl', 'ptr', 0, 1); k('fl', 'glide', 0, 0); go('fl', 'glide', 0.05, price - 0.05, 0, 1, 'linear');
  k('fl', 'hover', 0, 0); go('fl', 'hover', price - 0.25, price + 0.05, 0, 1, 'linear');
  k('fl', 'on', 0, 0); k('fl', 'on', pr + 0.02, 0); k('fl', 'on', pr + 0.05, 1);
  k('fl', 'press', 0, 0); go('fl', 'press', pr, pr + 0.6, 0, 1, 'linear');
  k('fl', 'sorted', 0, 0); go('fl', 'sorted', snaps - 0.1, snaps + 0.6, 0, 1, 'linear');
  k('fl', 'count', 0, 0); go('fl', 'count', T('million') - 0.05, T('million') + 0.5, 0, 1, 'eout');
  k('sw1', 'in', 0, 0); go('sw1', 'in', snaps - 0.05, snaps + 0.3, 0, 1, 'linear'); k('sw1', 'run', 0, 0); go('sw1', 'run', snaps - 0.1, snaps + 0.5, 0, 0.02, 'linear');
  k('sw1', 'read', 0, 0); go('sw1', 'read', snaps - 0.05, snaps + 0.25, 0, 1, 'linear'); k('sw1', 'secs', 0, 0); go('sw1', 'secs', snaps - 0.1, snaps + 0.5, 0, 0.02, 'linear');
  k('sw1', 'press', 0, 0); go('sw1', 'press', T('hundredths') - 0.1, T('hundredths') + 0.25, 0, 1, 'linear');
  X.beat(0, ['fl'], 'a million flights; the pointer on Price');
  X.beat(pr, ['fl', 'sw1'], 'pressed: the rows snap into price order; 0.02 s');

  // ── 2 · the wrong sort: the rows fall back, the card greys, the spinner, the second stopwatch to 8:00 ──
  go('fl', 'sorted', use - 0.05, use + 0.4, 1, 0, 'linear'); k('fl', 'on', use - 0.05, 1); k('fl', 'on', use + 0.2, 0);
  go('fl', 'ptr', use - 0.05, use + 0.3, 1, 0, 'linear'); go('fl', 'hover', use - 0.05, use + 0.3, 1, 0, 'linear');
  k('fl', 'frozen', 0, 0); go('fl', 'frozen', use + 0.25, use + 0.7, 0, 1, 'linear');
  k('fl', 'spin', 0, 0); k('fl', 'spin', use + 0.25, 0); k('fl', 'spin', every + 0.9, +((every + 0.65 - use) * 1.1).toFixed(2), 'linear');
  k('sw2', 'in', 0, 0); go('sw2', 'in', use + 0.55, use + 1.05, 0, 1, 'linear'); k('sw2', 'read', 0, 0); go('sw2', 'read', use + 0.9, use + 1.15, 0, 1, 'linear');
  k('sw2', 'secs', 0, 0); k('sw2', 'secs', use + 1.1, 0); k('sw2', 'secs', mins + 0.15, 480, 'eio');
  k('sw2', 'run', 0, 0); k('sw2', 'run', use + 1.1, 0); k('sw2', 'run', mins + 0.15, 5, 'eio');
  X.beat(use, ['fl', 'sw2'], 'the wrong sort: frozen under a spinner, the second stopwatch running to 8:00');

  // ── 3 · "Every textbook": the stopwatches go, the card folds down, the seven textbook lanes drop in by "seven";
  //        "Yet the one…": the eighth, the ? lane in front; the logos on their names ──
  go('sw1', 'in', every - 0.1, every + 0.3, 1, 0, 'linear'); go('sw2', 'in', every - 0.05, every + 0.35, 1, 0, 'linear');
  go('sw1', 'read', every - 0.1, every + 0.2, 1, 0, 'linear'); go('sw2', 'read', every - 0.05, every + 0.25, 1, 0, 'linear');
  k('fl', 'fold', 0, 0); go('fl', 'fold', every + 0.3, every + 0.9, 0, 1, 'linear');
  k('race', 'grow', 0, 0); go('race', 'grow', every + 0.7, Math.max(every + 2.0, seven + 0.4), 0, 1, 'linear');
  k('race', 'names', 0, 0); go('race', 'names', every + 1.2, Math.max(every + 2.2, seven + 0.6), 0, 1, 'linear');
  k('race', 'growQ', 0, 0); go('race', 'growQ', yet - 0.05, yet + 0.6, 0, 1, 'linear');
  k('race', 'namesQ', 0, 0); go('race', 'namesQ', yet + 0.3, yet + 0.8, 0, 1, 'linear');
  k('race', 'board', 0, 0); go('race', 'board', yet + 0.5, yet + 1.2, 0, 1);
  const chr = T('chrome'), py = T('python'), an = T('android');
  k('race', 'logos', 0, 0); k('race', 'logos', chr - 0.15, 0); k('race', 'logos', chr + 0.25, 1, 'eout'); k('race', 'logos', py - 0.15, 1); k('race', 'logos', py + 0.25, 2, 'eout'); k('race', 'logos', an - 0.15, 2); k('race', 'logos', an + 0.25, 3, 'eout');
  k('race', 'logos', T('see') - 0.3, 3); k('race', 'logos', T('see') + 0.2, 0, 'eio');
  for (let i = 0; i < 8; i++) k('race', `hot${i}`, 0, 0);
  X.beat(every, ['fl', 'race'], 'the card folds away; the seven textbook lanes');
  X.beat(yet, ['race'], 'the eighth: the ? lane, in front');
  X.beat(chr, ['race'], 'the sort inside Chrome, Python and Android');

  // ── 4 · race 1 (only the ? lane orange): slow to the ? lane's 114 on "first", fast to bubble's 496 on "work" ──
  const [t1, t2] = [runs('shuffled'), runs('almost')];
  const R1 = [[go0, 0], [first - 0.15, t1[7]], [first + 0.5 * (bub + 0.3 - first), 300], [bub + 0.3, Math.max(...t1)]];
  const timeOf1 = (n) => { for (let i = 1; i < R1.length; i++) if (n <= R1[i][1]) return R1[i - 1][0] + (n - R1[i - 1][1]) / (R1[i][1] - R1[i - 1][1]) * (R1[i][0] - R1[i - 1][0]); return R1.at(-1)[0]; };
  R1.forEach(([t, v], i) => k('race', 'tick', t, v, i ? 'linear' : undefined));
  k('race', 'hot7', go0 - 0.05, 0); k('race', 'hot7', go0, 1); k('race', 'hot7', first + 0.1, 1); k('race', 'hot7', first + 0.3, 0);
  X.beat(go0, ['race'], 'the race: only the ? lane is orange');
  // the ? lane wins on "first"; the ranks as each lane finishes; the other chips step back; the logos again from "That"
  k('race', 'flash', 0, 0); k('race', 'flash', first - 0.05, 0); k('race', 'flash', first + 0.12, 1, 'eout'); k('race', 'flash', first + 0.7, 1); k('race', 'flash', first + 1.2, 0, 'eio');
  ALGOS.forEach((_, i) => { const a = timeOf1(t1[i]); k('race', `r${i}`, 0, 0); k('race', `r${i}`, a - 0.02, 0); k('race', `r${i}`, a + 0.35, 1, 'eout'); });
  k('race', 'solo', 0, 7); k('race', 'soloK', 0, 0); k('race', 'soloK', first + 0.1, 0); k('race', 'soloK', first + 0.6, 1); k('race', 'soloK', bub - 0.3, 1); k('race', 'soloK', bub + 0.4, 0);
  k('race', 'logos', that - 0.1, 0); k('race', 'logos', that + 0.9, 3, 'eout'); k('race', 'logos', bub - 0.1, 3); k('race', 'logos', bub + 0.5, 0, 'eio');
  X.beat(first - 0.2, ['race'], 'the winner: the ? lane, 114; the logos in front of it');
  // bubble's lane: orange, its counter racing to 496 and looped, in the wide shot with the ? lane's 114
  k('race', 'hot0', bub - 0.2, 0); k('race', 'hot0', bub + 0.2, 1); k('race', 'hot0', work + 0.1, 1); k('race', 'hot0', work + 0.35, 0);
  k('race', 'loopC', 0, 0); k('race', 'loopC', bub + 0.25, 0); k('race', 'loopC', bub + 0.85, 1, 'eout'); k('race', 'loopC', deal - 0.2, 1); k('race', 'loopC', deal + 0.3, 0);
  X.beat(bub, ['race'], "less than a quarter of bubble sort's work: 114 against 496");

  // ── 5 · dealt again, almost in order; race 2 after "ago": insertion first, bubble second, the ? lane fifth ──
  go('race', 'deal', now - 0.05, now + 0.95, 0, 1, 'linear');
  const rate2 = (t2[0] - t2[2]) / ((bub2 + 0.15) - (flips + 0.1)), go2 = Math.max(now + 1.0, flips + 0.1 - t2[2] / rate2), timeOf2 = (n) => go2 + n / rate2;
  k('race', 'tick2', 0, 0); k('race', 'tick2', go2, 0); k('race', 'tick2', L, +((L - go2) * rate2).toFixed(2), 'linear');
  k('race', 'hot0', go2 - 0.2, 0); k('race', 'hot0', go2, 1); k('race', 'hot0', timeOf2(t2[0]) + 0.1, 1); k('race', 'hot0', timeOf2(t2[0]) + 0.3, 0);
  ALGOS.forEach((_, i) => { const a = timeOf2(t2[i]); k('race', `s${i}`, 0, 0); if (a > L) return; k('race', `s${i}`, a - 0.02, 0); k('race', `s${i}`, a + 0.45, 1, 'eout'); });
  k('race', 'flashB', 0, 0); k('race', 'flashB', second - 0.05, 0); k('race', 'flashB', second + 0.12, 1, 'eout'); k('race', 'flashB', second + 0.8, 1); k('race', 'flashB', second + 1.3, 0, 'eio');
  for (const [i, a] of [[2, timeOf2(t2[2]) + 0.3], [0, second + 0.35], [7, timeOf2(t2[7]) + 0.3]]) { k('race', `w${i}`, 0, 0); k('race', `w${i}`, a, 0); k('race', `w${i}`, a + 0.5, 1, 'linear'); }
  k('race', 'loopR', 0, 0); k('race', 'loopR', second + 0.05, 0); k('race', 'loopR', second + 0.7, 1, 'eout');
  X.beat(deal - 0.1, ['race'], 'dealt again: a price list almost in order');
  X.beat(second - 0.3, ['race'], 'bubble sort jumps to second; the ? lane drops to fifth');

  const g = X.done('Scene 1 staged by hand from plan docs/sorting/plans/01-03-pilot.md v3 (scripts/sorting/takes/01-the-race.mjs).');
  g.dim = '3d';
  for (const n of g.instances) n.at = { x: 0, y: 0, z: 0, a: 1, rot: 0, sc: 1, ...(n.at ?? {}) };
  return { key: 'the-race@pencil', graph: g, end: { go2, rate2, L } };
}
