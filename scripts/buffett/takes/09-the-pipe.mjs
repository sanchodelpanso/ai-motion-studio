// SC 09 · the-pipe (docs/buffett/plans/05-16-staging.md, round 4): more tanks; the float from $19M to $178B; a pipe from
// it to everything he buys; the cash they send back takes way 1 every time (one dividend, 1967); the loop, and the
// machine's parts counted: the third still to come. Scene 8's letter is held until the cream sheet covers it.
import { take } from '../../sff3d/kit.mjs';
import { S8_CAM, S8_END } from './08-the-tank.mjs';
export const BOARD = 'why-berkshire-didnt-crash';
export const S9_CAM = [800, 444, 1.04];
const SPEED = 380;

export function build(style = 'collage') {
  const X = take(BOARD, 'the-pipe', style), { T, E, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Straight down; close on the first bar and riding the bars up; on each thing the pipe reaches; close on the one coin; back for the loop.', at: { x: 0, y: 0 }, params: { view: S8_CAM } });
  X.node({ id: 's8', type: 's8', about: 'Scene 8 as it ended: his letter on the navy panel, until the cream sheet covers it.', at: { x: 800, y: 450 } });
  X.node({ id: 's9', type: 's9', about: 'Everything of scene 9, by channels (scripts/buffett/parts/s9.js).', means: 'free money from the float, piped into wonderful businesses, their cash always reinvested', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'Even light over the desk (no sun band).', at: { x: 800, y: 450 } });
  for (const [ch, v] of Object.entries(S8_END)) k('s8', ch, 0, v);
  k('s8', 'navy', .62, 1); k('s8', 'navy', .64, 0, 'linear'); k('s8', 'letter', .62, 1); k('s8', 'letter', .64, 0, 'linear');
  k('s9', 'tt', 0, 0); k('s9', 'tt', L, L, 'linear');
  // more tanks, joined
  go('s9', 'paper', 0, .6, 0, 1, 'linear'); go('s9', 'tank1', .2, .7, 0, 1, 'linear');
  go('s9', 'tank2', T('geico') - .2, T('geico') + .25, 0, 1, 'linear'); go('s9', 'tank3', T('reinsurance') - .2, T('reinsurance') + .25, 0, 1, 'linear');
  X.beat(0, ['s9'], "three tanks joined: National Indemnity's, GEICO's, General Re's");
  // the float, a bar a decade; the tanks shrink into the corner
  const n1 = T('float') - .35;
  go('s9', 'navy1', n1, n1 + .65, 0, 1, 'linear'); go('s9', 'mini', n1, n1 + .7, 0, 1, 'eio');
  k('s9', 'bars', 0, 0); k('s9', 'bars', T('from') - .1, 0); k('s9', 'bars', T('from') + .35, 1 / 8, 'eout'); k('s9', 'bars', T('to') - .1, 1 / 8); k('s9', 'bars', T('billion') + .15, 1, 'linear');
  go('s9', 'f19', T('nineteen') - .1, T('nineteen') + .3, 0, 1, 'linear'); go('s9', 'tie', T('from') - .35, T('nineteen') + .1, 0, 1, 'linear'); go('s9', 'f178', T('billion') - .15, T('billion') + .25, 0, 1, 'linear');
  X.beat(n1, ['s9'], 'the float: $19M in 1967 … $178B in 2025, a bar a decade');
  // a pipe from the tank to everything he buys
  const p0 = T('pipe') - .4;
  k('s9', 'navy1', p0, 1); k('s9', 'navy1', p0 + .65, 2, 'linear'); k('s9', 'tanksOut', p0 + .66, 0); k('s9', 'tanksOut', p0 + .68, 1, 'linear');
  go('s9', 'ftank', p0 + .1, p0 + .6, 0, 1, 'linear'); go('s9', 'pipe', T('runs') - .1, E('buys') + .2, 0, 1, 'linear');
  k('s9', 'dots', 0, 0); k('s9', 'dots', E('buys'), 0); k('s9', 'dots', L, L - E('buys'), 'linear');
  go('s9', 'bottle', T('coca-cola') - .15, T('coca-cola') + .3, 0, 1, 'linear'); go('s9', 'y1', T('eighty-eight') - .1, T('eighty-eight') + .3, 0, 1, 'linear');
  go('s9', 'train', T('bnsf') - .15, T('bnsf') + .3, 0, 1, 'linear'); go('s9', 'y2', T('ten') - .1, T('ten') + .3, 0, 1, 'linear');
  go('s9', 'apple', T('apple') - .15, T('apple') + .3, 0, 1, 'linear'); go('s9', 'y3', T('sixteen') - .1, T('sixteen') + .3, 0, 1, 'linear');
  X.beat(p0, ['s9'], 'the FLOAT tank, a green pipe to Coca-Cola 1988, BNSF 2010, Apple 2016');
  // the cash they send back runs home along the bottom … to Berkshire's frame: way 1, every time; one coin, 1967
  go('s9', 'ret', T('cash') - .1, E('back') + .1, 0, 1, 'linear'); k('s9', 'retF', 0, 0); k('s9', 'retF', T('those'), 0); k('s9', 'retF', L, L - T('those'), 'linear');
  X.beat(T('cash') - .1, ['s9'], 'the cash they send back comes home along the bottom');
  const b0 = T('berkshire') - .45, f1 = T('takes') - .2;
  go('s9', 'navy2', b0, b0 + .65, 0, 1, 'linear'); go('s9', 'biz', b0 + .4, b0 + .85, 0, 1, 'linear'); go('s9', 'earn', b0 + .5, b0 + .9, 0, 1, 'linear');
  go('s9', 'track', T('takes') - .3, T('way') + .1, 0, 1, 'linear'); go('s9', 'one', T('one') - .15, T('one') + .25, 0, 1, 'linear');
  k('s9', 'flow1', 0, 0); k('s9', 'flow1', f1, 0); k('s9', 'flow1', L, SPEED * (L - f1), 'linear');
  X.beat(b0, ['s9'], "Berkshire's frame: every bill goes up way 1");
  go('s9', 'dash', T('way') - .1, T('way') + .4, 0, 1, 'linear'); go('s9', 'two', T('one') + .1, T('one') + .5, 0, 1, 'linear'); go('s9', 'tray', T('one') + .2, T('one') + .65, 0, 1, 'linear');
  go('s9', 'coin', T('dividend') - .15, T('once') + .2, 0, 1, 'linear'); go('s9', 'dime', T('once') - .05, T('once') + .35, 0, 1, 'linear');
  X.beat(T('dividend') - .15, ['s9'], 'way 2, to the shareholders: one coin in sixty years, 1967 · 10¢');
  // the loop turning; the parts counted
  const l0 = E('once') + .15;
  k('s9', 'navy2', l0, 1); k('s9', 'navy2', l0 + .7, 2, 'linear'); go('s9', 'loop', l0 + .2, l0 + 1.1, 0, 1, 'linear');
  go('s9', 'ftap', T('arriving') - .3, T('arriving') + .2, 0, 1, 'linear'); k('s9', 'inF', 0, 0); k('s9', 'inF', T('arriving'), 0); k('s9', 'inF', L, L - T('arriving'), 'linear');
  go('s9', 'd12', T('one', 1) - .2, T('one', 1) + .6, 0, 1, 'linear'); go('s9', 'd3', T('slowest') - .25, T('slowest') + .2, 0, 1, 'linear');
  X.beat(l0, ['s9'], 'the loop turning: money in, piped out, cash home; parts 1, 2 and an empty 3');
  // the camera
  k('camera', 'view', 0, S8_CAM); k('camera', 'view', .7, [800, 456, 1.0], 'eio'); k('camera', 'view', n1, [800, 450, 1.03], 'linear');
  k('camera', 'view', n1 + .7, [520, 480, 1.3], 'eio'); k('camera', 'view', T('to') - .1, [540, 484, 1.32], 'linear'); k('camera', 'view', T('billion') + .3, [800, 452, 1.0], 'eio');
  k('camera', 'view', p0, [800, 452, 1.0], 'linear'); k('camera', 'view', T('coca-cola') + .2, [820, 390, 1.08], 'eio'); k('camera', 'view', T('bnsf') + .2, [840, 470, 1.06], 'eio'); k('camera', 'view', T('apple') + .2, [836, 530, 1.07], 'eio');
  k('camera', 'view', T('cash'), [800, 470, 1.02], 'eio'); k('camera', 'view', b0 + .7, [800, 450, 1.0], 'eio'); k('camera', 'view', T('dividend') - .2, [880, 470, 1.06], 'linear');
  k('camera', 'view', T('once') + .1, [1250, 560, 1.5], 'eio'); k('camera', 'view', l0 + .2, [1240, 556, 1.48], 'linear'); k('camera', 'view', l0 + 1.1, [800, 450, 1.0], 'eio'); k('camera', 'view', L, S9_CAM, 'linear');
  return { key: 'the-pipe@collage', graph: X.done('Buffett SC 09 staged by hand (scripts/buffett/takes/09-the-pipe.mjs), round 4.') };
}
