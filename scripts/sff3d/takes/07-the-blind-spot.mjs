// v4 SC 07 · the-blind-spot (references 7a–7d): the fact sheet again with the notes in the hand, ordinary days against
// extreme crashes, a coin against October 1987, and the bridge to episode 2.
import { take } from '../kit.mjs';
export const BOARD = 'sff-1-is-the-stock-market-random-v4';

export function build() {
  const X = take(BOARD, 'the-blind-spot'), { T, E, P: S, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Straight down on the desk.', at: { x: 0, y: 0 }, params: { view: [800, 450, 1] } });
  X.node({ id: 'desk', type: 'desk', about: 'The desk\'s bare paper.', space: 'screen', at: { x: 800, y: 450 } });
  X.node({ id: 'drops', type: 'drops', about: 'SC 06\'s nine drops, leaving.', at: { x: 800, y: 450 } });
  X.node({ id: 'teaser', type: 'teaser', about: 'On ruled paper: ordinary swings drifting lower, then a stone block up +50% and a crimson block down −50%, ending in the hatched gap −25%; EPISODE 2.', means: 'even without a crash, the swings themselves cost: next episode', at: { x: 800, y: 450 } });
  X.node({ id: 'limits', type: 'limits', about: 'Two sheets: a stone bell braced ORDINARY DAYS in cobalt; a crimson question mark braced EXTREME CRASHES.', means: 'volatility is a ruler for ordinary days, and says nothing of the worst', at: { x: 800, y: 450 } });
  X.node({ id: 'fund', type: 'fund', about: 'The opening\'s fact sheet: the loop round 15.8%, then ≈ 1.0% a day in the hand, and (ASSUMES BELL) in crimson.', means: 'how to read the number', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'The sun\'s light over everything; out for the dark split.', space: 'screen', params: { seq: 'v,b,c,v' }, at: { x: 800, y: 450 } });
  X.node({ id: 'split', type: 'split', about: 'On obsidian, the frame in two: A COIN, the nickel coin large in the dark; OCT 1987, Monday\'s fall lit crimson down to a ring.', means: 'a coin has no October 1987 inside it', at: { x: 800, y: 450 } });

  // SC 06's end leaves; the fact sheet returns
  for (const [ch, v] of [['in', 1], ['line', 1], ['level', 1], ['bm', 1], ['drops', 9], ['text', 1]]) k('drops', ch, 0, v);
  go('drops', 'at.x', .1, 1.2, 800, -1300, 'eio'); go('drops', 'in', 1.2, 1.3, 1, 0);
  k('fund', 'in', 0, 1); go('fund', 'at.x', .2, 1.4, 2500, 800, 'eio'); k('light', 'k', 0, 1); go('light', 'mix', .2, 1.4, 0, 1);
  const vol = T('volatility'), rough = T('roughly'), now = T('now');
  go('fund', 'loop', vol - .2, vol + .8, 0, 1, 'eio'); go('fund', 'arrow', rough - .3, rough + .3, 0, 1); go('fund', 'note', rough, rough + 1.5, 0, 1, 'linear'); go('fund', 'bell', now - .1, now + 1.1, 0, 1, 'linear');
  k('camera', 'view', 0, [800, 452, 1.02]); k('camera', 'view', 1.2, [800, 450, 1], 'eio'); k('camera', 'view', vol - .3, [800, 450, 1]); k('camera', 'view', now + 1.2, [850, 462, 1.05], 'eio');
  X.beat(.2, ['fund'], 'volatility 15.8% a year is about 1% a day, and assumes the bell');
  // what it measures, and what it cannot
  const its = S('p0702').t, ord = T('ordinary'), cannot = T('cannot'), worst = T('worst'), get = T('get');
  go('fund', 'at.x', its - .2, its + .9, 800, -1300, 'eio'); go('fund', 'in', its + .9, its + 1.0, 1, 0); k('camera', 'view', its - .2, [850, 462, 1.05]); k('camera', 'view', its + .9, [800, 450, 1], 'eio');
  go('light', 'mix', its - .2, its + .9, 1, 2);
  go('limits', 'left', its + .3, its + 1.2, 0, 1, 'linear'); go('limits', 'edge', its + .5, its + 1.5, 0, 1, 'linear'); go('limits', 'ord', ord - .3, ord + .5, 0, 1);
  go('limits', 'right', cannot - .1, cannot + .8, 0, 1, 'linear'); go('limits', 'q', worst - .1, worst + .4, 0, 1, 'eout'); go('limits', 'ext', get - .1, get + .7, 0, 1);
  X.beat(its, ['limits'], 'a ruler for ordinary days; no word on the worst ones');
  // a coin has no October 1987 inside it
  const coin = T('coin', 1, 'p0703'), oct = T('october'), inside = E('it', 1, 'p0703');
  k('split', 'in', 0, 0); go('split', 'in', coin - .7, coin - .2, 0, 1); go('light', 'k', coin - .7, coin - .3, 1, 0); go('desk', 'dark', coin - .9, coin - .3, 0, 1); go('desk', 'dark', T('here\'s') - .2, T('here\'s') + .5, 1, 0);
  // the camera comes down to the desk's level: the dark board stands before it, the coin lies in front
  k('camera', 'view', coin - 1.1, [800, 450, 1]); k('camera', 'view', coin - .1, [800, 450, 1, 12, 0, 24, 330], 'eio'); k('camera', 'view', T('here\'s') - .4, [800, 450, 1.03, 12, 0, 24, 330], 'linear');
  go('split', 'coin', coin - .3, coin + .5, 0, 1, 'linear'); go('split', 'line', oct - .1, oct + 1.3, 0, 1, 'ein'); go('limits', 'in', coin - .2, coin - .1, 1, 0);
  X.beat(coin - .7, ['split'], 'a coin, and October 1987');
  // the bridge to episode 2
  const heres = T('here\'s'), those = T('those'), f50 = T('50', 0, 'p0705'), l50 = T('50', 1, 'p0705'), doesnt = T('doesn\'t', 0, 'p0705'), hidden = T('hidden');
  k('teaser', 'in', 0, 0); k('teaser', 'in', heres - .3, 1); go('split', 'in', heres - .2, heres + .5, 1, 0); go('light', 'k', heres - .1, heres + .5, 0, 1); go('light', 'mix', heres - .2, heres + .5, 2, 3);
  go('teaser', 'base', heres + .2, heres + 1.6, 0, 1, 'linear'); go('teaser', 'swing', heres + .9, those + 3.6, 0, 1, 'linear');
  go('teaser', 'up', f50 - .3, f50 + .6, 0, 1, 'linear'); go('teaser', 'down', l50 - .3, l50 + .7, 0, 1, 'linear'); go('teaser', 'gap', doesnt, doesnt + 1.2, 0, 1, 'linear'); go('teaser', 'ep', hidden - .2, hidden + .5, 0, 1);
  X.beat(heres, ['teaser'], 'next: why +50% then −50% leaves you at −25%');
  k('camera', 'view', heres + .5, [800, 450, 1]); k('camera', 'view', L, [800, 452, 1.02], 'linear');
  return { key: 'the-blind-spot@desk', graph: X.done('v4 SC 07 staged by hand after the creator\'s reference sheet 7 (scripts/sff3d/takes/07-the-blind-spot.mjs).') };
}
