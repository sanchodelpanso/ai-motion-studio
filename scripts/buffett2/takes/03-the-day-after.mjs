// SC 03 · the-day-after: the 2017 meeting freezes into a halftone print; 1 DECEMBER 2026, the headlines, AGED 96; the
// next morning's price card: it dipped at the open, then closed up +0.39% on an ordinary day's volume; his own words come
// back with a tick; his cut-out beside it; then the money printer: the float tank lands and the camera dives in.
import { take } from '../../sff3d/kit.mjs';
import { CLIP_AT, LEAD, pauseAt } from '../kit2.mjs';
import { S1_PRED_END } from './02-prediction.mjs';
export const BOARD = 'buffett-legal-loophole';

export function build(style = 'collage') {
  const X = take(BOARD, 'the-day-after', style), { T, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Still on the footage; along the price card and its line; a dive into the tank.', at: { x: 0, y: 0 }, params: { view: [800, 450, 1] } });
  X.node({ id: 's1', type: 's1', about: 'The day he died and the day after (scripts/buffett2/parts/s1.js).', at: { x: 800, y: 450 } });
  X.node({ id: 'v2', type: 'v2', about: 'The float tank: the money printer.', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'Even light over the desk (no sun band).', at: { x: 800, y: 450 } });
  // scene 2 as it ended: the 2017 meeting, his words on the slip (the shot runs on to its last frame)
  for (const [ch, v] of Object.entries(S1_PRED_END)) k('s1', ch, 0, v);
  const P = take(BOARD, 'prediction', style), prevC = pauseAt(P, 'p0203') + LEAD, prevL = P.L, at0 = CLIP_AT['ft-2017-died'] + (prevL - prevC);
  go('s1', 'play', 0, 1.2, at0, at0 + 1.2, 'linear');
  // 1 December 2026: it freezes into a halftone and shrinks to a print; the navy panel, the date, the headlines, his age
  const o = T('on');
  go('s1', 'ht', o - .1, o + .35, 0, 1, 'linear'); go('s1', 'go', o, T('december') + .3, 0, 1, 'eio'); go('s1', 'navy', o, T('first') + .1, 0, 1, 'eio');
  go('s1', 'band', T('first') - .05, T('first') + .45, 0, 1, 'linear');
  k('s1', 'news', 0, 0); k('s1', 'news', T('warren') - .1, 0); k('s1', 'news', T('died') + .5, 3, 'linear');
  go('s1', 'aged', T('ninety-six') - .05, T('ninety-six') + .4, 0, 1, 'linear');
  for (const ch of ['q', 'qDrop', 'qMark', 'qUp']) { k('s1', ch, o + .5, 1); k('s1', ch, o + .501, 0); }
  X.beat(o, ['s1'], '1 December 2026: he died, at 96');
  // the next morning: the card, the company, $1.2 trillion; yesterday's close drawn as they move aside (never under them)
  go('s1', 'frameOut', T('next') - .25, T('next') + .6, 0, 1, 'eio'); go('s1', 'card', T('next') - .2, T('next') + .6, 0, 1, 'eout');
  go('s1', 'close', T('crash') + .4, T('dipped') + .1, 0, 1, 'eio'); go('s1', 'co', T('his') - .1, T('his') + .3, 0, 1, 'linear'); go('s1', 'tril', T('one') - .1, T('one') + .35, 0, 1, 'linear');
  go('s1', 'trilBack', T('crash') + .2, T('dipped') - .1, 0, 1, 'eio');
  for (const ch of ['ft', 'ht', 'go', 'navy', 'band', 'aged', 'omaha', 'date', 'plate']) { k('s1', ch, T('next') + .7, ch === 'navy' ? 1 : 1); k('s1', ch, T('next') + .701, 0); }
  k('s1', 'news', T('next') + .7, 3); k('s1', 'news', T('next') + .701, 0); k('s1', 'frameOut', T('next') + .7, 1); k('s1', 'frameOut', T('next') + .701, 0);   // (held out till it goes: comment 4)
  X.beat(T('next') - .2, ['s1'], '2 December: the price against the day before; $1.2 trillion');
  // it dipped at the open, then closed up: the line dips, turns, ends up; +0.39%; his words come back with a tick
  k('s1', 'line', 0, 0); k('s1', 'line', T('dipped') - .05, 0); k('s1', 'line', T('open') + .25, .1, 'eout'); k('s1', 'line', T('closed') - .05, .16, 'linear'); k('s1', 'line', T('percent'), 1, 'eio');
  go('s1', 'up', T('zero') - .05, T('zero') + .4, 0, 1, 'linear');
  go('s1', 'bit', T('percent') + .1, T('percent') + .6, 0, 1, 'linear'); go('s1', 'tick', T('percent') + .5, T('percent') + .9, 0, 1, 'linear');
  X.beat(T('dipped'), ['s1'], 'dipped at the open, closed up +0.39%: as he said');
  // an ordinary Wednesday: the volume bars, today's as tall as the ten before
  k('s1', 'bars', 0, 0); k('s1', 'bars', T('completely') - .2, 0); k('s1', 'bars', T('wednesday') - .05, 10, 'linear'); k('s1', 'bars', T('wednesday') + .3, 11, 'eout'); k('s1', 'bars', T('wednesday') + .7, 12, 'linear');
  X.beat(T('completely'), ['s1'], 'an ordinary day: the same volume as the ten before');
  // how a single guy built an unkillable empire: his cut-out by the card; the line's dot
  go('s1', 'cut', T('single') - .45, T('single') + .05, 0, 1, 'eout'); go('s1', 'cutPlate', T('single'), T('guy') + .35, 0, 1, 'linear');
  go('s1', 'lineOn', T('unkillable') - .1, T('empire') + .2, 0, 1, 'eio');
  X.beat(T('single') - .45, ['s1'], 'one man, and a company that did not flinch');
  // the money printer he found in 1967: everything slides off; the float tank lands, filling; the camera dives into it
  go('s1', 'away', T('you') - .1, T('see') + .1, 0, 1, 'eio');
  k('v2', 'tt', 0, 0); k('v2', 'tt', L, L, 'linear');
  go('v2', 'otm', T('have'), T('see') + .2, 0, 1, 'eout'); go('v2', 'otmTap', T('money'), T('printer') + .2, 0, 1, 'eout'); go('v2', 'otmL', T('money'), L, .1, .7, 'linear');
  X.beat(T('see') - .1, ['v2'], 'the money printer: the float tank, filling');
  // the camera
  k('camera', 'view', 0, [800, 450, 1]); k('camera', 'view', o, [800, 450, 1]); k('camera', 'view', T('ninety-six') + .5, [806, 452, 1.01], 'eio');
  k('camera', 'view', T('next') + .6, [900, 460, 1.02], 'eio'); k('camera', 'view', T('dipped') - .1, [910, 455, 1.05], 'linear'); k('camera', 'view', T('percent') + .3, [930, 440, 1.08], 'eio');
  k('camera', 'view', T('ordinary'), [910, 470, 1.04], 'eio'); k('camera', 'view', T('single') - .5, [880, 462, 1.02], 'linear'); k('camera', 'view', T('single') + .3, [820, 455, 1.0], 'eio');
  k('camera', 'view', T('see') - .1, [820, 452, 1.02], 'linear'); k('camera', 'view', T('printer') + .2, [800, 470, 1.0], 'eio');
  k('camera', 'view', T('found'), [800, 476, 1.06], 'linear'); k('camera', 'view', L, [800, 478, 1.12], 'linear');   // (a slow push, then a clean cut: no dive into the green, comment 7)
  return { key: 'the-day-after@collage', graph: X.done('Buffett recut SC 03 (scripts/buffett2/takes/03-the-day-after.mjs).') };
}
