// SC 18 · slow: his fortune by age on graph paper; Wall Street: a wall of tickers; the line crawls flat from 35, a tiny
// snowball at its head; ×1.2 A YEAR; <1% at 50; 3% at 65; a whip-zoom onto 97% AFTER 65 as the line turns up; the
// trading floor for "a win this quarter"; back to the card, the snowball swelling at the top of the line.
import { take } from '../../sff3d/kit.mjs';
import { reel } from '../kit2.mjs';
export const BOARD = 'buffett-legal-loophole';
export const SLOW_CAM = [800, 470, 1.04];   // (the whole card: its title at x 180 stays in)

export function build(style = 'collage') {
  const X = take(BOARD, 'slow', style), { T, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Close on the flat years, riding the line; out to the whole card as the line shoots up on 97%; the card at the end.', at: { x: 0, y: 0 }, params: { view: [800, 466, 1] } });
  X.node({ id: 's12', type: 's12', about: 'His fortune by age, the snowball (scripts/buffett2/parts/s12.js).', at: { x: 800, y: 450 } });
  X.node({ id: 'reel', type: 'reel', about: 'The ticker wall; the trading floor.', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'Even light over the desk (no sun band).', at: { x: 800, y: 450 } });
  // one brutal requirement: a hard cut to the card; Wall Street hates: the ticker wall rushes in
  k('s12', 'paper', 0, 1); go('s12', 'brk', .1, .45, 0, 1, 'linear');
  const w0 = T('wall') - .05, w1 = T('it') - .05;
  k('reel', 'tick', 0, 0);   // (no ticker wall: it was up 1.2 s, under the three-second floor; the camera stays on the flat early line)
  X.beat(0, ['s12'], 'HIS FORTUNE · BY AGE'); 
  // painfully slow: the line crawls flat from 35; 20% a year; boring for decades; <1% at 50; 3% at 65
  k('s12', 'age', 0, 35); k('s12', 'age', T('wall') - .1, 35);   /* (crawling from "Wall Street": the close grid is never empty) */ k('s12', 'age', T('fifty') + .1, 50, 'linear'); k('s12', 'age', T('sixty-five') + .1, 65, 'linear');
  go('s12', 'rate', T('twenty') - .1, T('twenty') + .3, 0, 1, 'linear'); go('s12', 'rateUp', T('looks') - .2, T('looks') + .45, 0, 1, 'eio');
  go('s12', 'd50', T('less') - .1, T('less') + .3, 0, 1, 'linear'); go('s12', 'd65', T('sixty-five') - .05, T('sixty-five') + .3, 0, 1, 'linear'); go('s12', 'd65t', T('three') - .1, T('three') + .3, 0, 1, 'linear');
  X.beat(T('painfully'), ['s12'], 'the line flat from 35; ×1.2 A YEAR; <1% at 50; 3% at 65');
  // 97% after most people retire: the line turns up; a whip onto 97% AFTER 65
  const e0 = T('ninety-seven') - .1;
  k('s12', 'age', e0, 65); k('s12', 'age', T('wealth') + .2, 96, 'eout');   // (the rise is up while 97% is said)
  go('s12', 'fill', e0 + .2, e0 + .7, 0, 1, 'linear'); go('s12', 'f97', e0, e0 + .25, 0, 1, 'linear'); go('s12', 'ret', T('retire') - .1, T('retire') + .4, 0, 1, 'linear');
  X.beat(e0, ['s12'], 'the line turns up: 97% AFTER 65');
  // Wall Street wants a win this quarter: the floor
  const f0 = T('wall', 1) - .08, f1 = T('buffett', 1) - .1;
  // (no floor cut here: it was 2.4 s, and the card's return after it under 3; the card holds to the end)
  // Buffett refused to interrupt the math: back to the card, the snowball swells at the top of the line
  go('s12', 'pop', T('refused') - .05, T('refused') + .55, 0, 1, 'linear');
  X.beat(f1, ['s12'], 'the snowball at the top of the line swells');
  // the camera
  k('camera', 'view', 0, [800, 466, 1]); k('camera', 'view', 1.5, [560, 600, 1.55], 'eio'); k('camera', 'view', w0 - .01, [540, 610, 1.6], 'linear'); k('camera', 'view', w1, [470, 640, 1.7]); k('camera', 'view', T('twenty') - .35, [500, 640, 1.72], 'linear');
  k('camera', 'view', T('twenty') + .55, [800, 450, 1], 'eio'); k('camera', 'view', T('decades'), [792, 456, 1.03], 'linear'); k('camera', 'view', T('decades') + 1, [540, 640, 1.75], 'eio');   /* (out once for ×1.2 A YEAR and wide through "boring", back in on "decades": no whip) */ k('camera', 'view', T('less'), [575, 632, 1.72], 'linear'); k('camera', 'view', T('sixty-five') + .1, [690, 620, 1.5], 'eio');
  k('camera', 'view', e0 - .05, [700, 616, 1.48], 'linear'); k('camera', 'view', e0 + .25, [826, 464, 1.1], 'expo'); k('camera', 'view', T('wealth') + .3, [824, 462, 1.11], 'linear');   // (the 97% block and the line it labels, together)
  k('camera', 'view', T('after') + .3, [800, 466, 1], 'eio'); k('camera', 'view', f0, [812, 462, 1.04], 'linear'); k('camera', 'view', T('quarter') + .3, [740, 500, 1.07], 'eio'); k('camera', 'view', L, SLOW_CAM, 'eio');   // (in on the flat early years for "this quarter", out to the whole curve for "the math")
  return { key: 'slow@collage', graph: X.done('Buffett recut SC 18 (scripts/buffett2/takes/18-slow.mjs).') };
}
