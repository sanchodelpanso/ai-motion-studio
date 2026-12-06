// SC 15 · the-day-after (docs/buffett/plans/05-16-staging.md, round 4): the day, over the businesses still running; both
// days on one navy panel; 2017: his guess, Wall Street dreaming (the card torn into five), the ordinary day, the card
// mended; his own shares leaving slowly: 99.5 %, $158 billion, a trust, his three children, 2034, four foundations.
// Scene 14's three businesses are held (still running) until the navy panel covers them.
import { take } from '../../sff3d/kit.mjs';
import { take as take2d } from '../../sff/kit.mjs';
import { S14_CAM } from './14-the-handover.mjs';
export const BOARD = 'why-berkshire-didnt-crash';
export const S15_CAM = [800, 466, 1.02];
export const S15_END = { stackMove: 1, shift17: 1, navy2: 1, stack: 1, stackPlate: 1, pct: 1, fortune: 1, arrow: 1, trust: 1, kids: 3, tl2: 1, y2034: 1, drain: 1, four: 1, cream: 1, navy: 1 };

export function build(style = 'collage') {
  const X = take(BOARD, 'the-day-after', style), { T, E, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Straight down; leaning to each day\'s close; to the bubble; to the card; to the trust; back for 2034.', at: { x: 0, y: 0 }, params: { view: S14_CAM } });
  X.node({ id: 's14', type: 's14', about: 'Scene 14 as it ended: the railroad, the tank, See\'s, still running.', at: { x: 800, y: 450 } });
  X.node({ id: 's15', type: 's15', about: 'Everything of scene 15, by channels (scripts/buffett/parts/s15.js).', means: 'the day he died changed nothing; even his shares leave slowly', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'Even light over the desk (no sun band).', at: { x: 800, y: 450 } });
  // scene 14 as it ended, still running
  const S14 = take2d(BOARD, 'the-handover'), f0 = S14.T('float') - .1, e0 = S14.T('businesses', 1) - .1, L14 = S14.L;
  for (const ch of ['house', 'navy', 'paper2', 'rail', 'ins', 'candy', 'c1', 'c2', 'c3', 'hq', 'floatIn', 'earn']) k('s14', ch, 0, 1);
  for (const [ch, v0] of [['tt', L14], ['run', L14 - f0], ['earnRun', L14 - e0]]) { k('s14', ch, 0, v0); k('s14', ch, 4, v0 + 4, 'linear'); }
  // so when the day came: its date; there was nothing left to change
  go('s15', 'date0', T('day') - .1, T('day') + .3, 0, 1, 'linear');
  k('s14', 'hq', T('day') - .45, 1); k('s14', 'hq', T('day') - .1, 0, 'linear');   // the Omaha marker lifts away as the date lands in its place
  X.beat(0, ['s15'], '2 DEC 2026 over the businesses, still running');
  // both days on one panel
  const n0 = T('minus') - .5;
  go('s15', 'navy', n0, n0 + .62, 0, 1, 'linear'); for (const ch of ['paper2', 'navy', 'house']) { k('s14', ch, n0 + .64, 1); k('s14', ch, n0 + .66, 0, 'linear'); }
  go('s15', 'red', T('minus') + .05, T('go') - .2, 0, 1, 'eio'); go('s15', 'redTag', T('percent') - .1, T('percent') + .3, 0, 1, 'linear');
  go('s15', 'green', T('plus'), T('nine') + .1, 0, 1, 'eio'); go('s15', 'greenTag', T('nine') - .05, T('nine') + .35, 0, 1, 'linear');
  X.beat(n0, ['s15'], 'one panel: 5 MAY 2025 −5.1% in red; 2 DEC 2026 +0.39% in green');
  // 2017: his guess; Wall Street dreaming of breaking it up
  const c0 = T('in') - .35;
  go('s15', 'cream', c0, c0 + .62, 0, 1, 'linear');
  go('s15', 'print17', T('twenty') - .05, T('twenty') + .4, 0, 1, 'linear'); go('s15', 'y17', T('seventeen') - .05, T('seventeen') + .3, 0, 1, 'linear');
  go('s15', 'slip', T('guess') - .35, T('guess') + .2, 0, 1, 'linear'); go('s15', 'slipSw', T('guess') + .2, T('guess') + .8, 0, 1, 'linear');
  go('s15', 'shift17', T('wall') - .35, T('wall') + .3, 0, 1, 'eio'); go('s15', 'wall', T('wall') + .1, T('wall') + .45, 0, 1, 'linear'); go('s15', 'bubble', T('wall') + .05, T('start') + .1, 0, 1, 'linear'); go('s15', 'logo', T('would', 1) - .05, T('would', 1) + .35, 0, 1, 'linear');
  k('s15', 'tear', 0, 0); k('s15', 'tear', T('dreaming') - .05, 0); k('s15', 'tear', T('dreaming') + .25, .14, 'linear'); k('s15', 'tear', T('breaking') + .1, .16, 'linear'); k('s15', 'tear', T('up') + .35, 1, 'eio');
  X.beat(c0, ['s15'], '2017: his guess on a slip; WALL STREET dreaming: the Berkshire card tears into five');
  // the stock did rise, a little, on an ordinary day; nothing had changed
  go('s15', 'card', T('stock') - .15, T('stock') + .3, 0, 1, 'linear'); go('s15', 'cardLine', T('did') - .05, T('rise') + .35, 0, 1, 'eio'); go('s15', 'bars', T('ordinary') - .1, T('day', 3) + .3, 0, 1, 'linear');
  k('s15', 'tear', T('nothing', 1) - .05, 1); k('s15', 'tear', T('changed') + .35, 0, 'eio');
  X.beat(T('the', 3), ['s15'], 'the 2 December card: up a little, its bar as tall as the rest; the card mends');
  // even his own shares will leave slowly
  const m0 = T('even') - .35;
  go('s15', 'navy2', m0, m0 + .62, 0, 1, 'linear');
  go('s15', 'stack', T('shares') - .15, T('shares') + .3, 0, 1, 'linear'); go('s15', 'stackPlate', T('will') - .05, T('will') + .3, 0, 1, 'linear');
  go('s15', 'pct', T('ninety-nine') - .1, T('ninety-nine') + .3, 0, 1, 'linear'); go('s15', 'fortune', T('hundred') - .1, T('hundred') + .35, 0, 1, 'linear');
  go('s15', 'stackMove', T('goes') - .5, T('goes') + .2, 0, 1, 'eio'); go('s15', 'arrow', T('goes') + .1, T('trust') + .15, 0, 1, 'linear'); go('s15', 'trust', T('trust') - .1, T('trust') + .3, 0, 1, 'linear');
  go('s15', 'kids', T('run') - .1, T('children') + .3, 0, 3, 'linear');
  X.beat(m0, ['s15'], 'HIS SHARES, 99.5%, $158 BILLION · HIS FORTUNE; TRUST; Howard, Peter, Susie (an outline)');
  // until the end of 2034; four family foundations
  go('s15', 'tl2', T('until') - .2, T('thirty-four') + .15, 0, 1, 'eio'); go('s15', 'y2034', T('thirty-four') - .05, T('thirty-four') + .35, 0, 1, 'linear');
  go('s15', 'drain', T('give') - .1, L - .25, 0, 1, 'linear'); go('s15', 'four', T('four') - .1, T('four') + .3, 0, 1, 'linear');
  X.beat(T('they'), ['s15'], '2026 → 2034; the shares drip off the stack along it into four columns, one after another');
  // the camera
  k('camera', 'view', 0, S14_CAM); k('camera', 'view', n0, [800, 452, 1], 'eio'); k('camera', 'view', n0 + .62, [800, 452, 1], 'linear');
  k('camera', 'view', T('go'), [860, 520, 1.06], 'eio'); k('camera', 'view', T('plus') + .1, [860, 520, 1.06], 'linear'); k('camera', 'view', T('nine') + .3, [860, 400, 1.06], 'eio');
  k('camera', 'view', c0, [840, 420, 1.04], 'linear'); k('camera', 'view', c0 + .62, [800, 450, 1], 'eio'); k('camera', 'view', T('wall'), [820, 450, 1], 'linear'); k('camera', 'view', T('up'), [825, 442, 1.01], 'eio');
  k('camera', 'view', T('stock') - .1, [825, 446, 1.01], 'linear'); k('camera', 'view', T('stock') + .5, [780, 480, 1.04], 'eio'); k('camera', 'view', T('nothing', 1), [800, 470, 1.03], 'linear'); k('camera', 'view', T('changed') + .4, [900, 450, 1.05], 'eio');
  k('camera', 'view', m0, [880, 450, 1.04], 'linear'); k('camera', 'view', m0 + .62, [800, 450, 1], 'eio'); k('camera', 'view', T('ninety-nine'), [760, 470, 1.22], 'eio'); k('camera', 'view', T('hundred') - .1, [790, 450, 1.03], 'eio'); k('camera', 'view', T('trust'), [820, 440, 1.03], 'linear'); k('camera', 'view', T('until'), [800, 460, 1.0], 'eio'); k('camera', 'view', L, S15_CAM, 'linear');
  return { key: 'the-day-after@collage', graph: X.done('Buffett SC 15 staged by hand (scripts/buffett/takes/15-the-day-after.mjs), round 4.') };
}
