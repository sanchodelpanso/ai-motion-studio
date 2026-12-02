// Ep 2 SC 09 · square-it-halve-it (keyframes 4 #50 and 5 #4): the sum on lined paper, the three investments with strips as long as
// their drag, a year counted day by day, and thirty years of all three at the same average as stacks of money (the creator's
// review 2026-12-02: no squares here, the drag in dollars).
import { take } from '../../kit.mjs';
export const BOARD = 'sff-2-why-50-then-50-loses-money';

export function build(style = 'collage') {
  const X = take(BOARD, 'square-it-halve-it', style), { T, E, P: S, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Straight down; close on the heading and the sum, along three cards, out for the stacks, in on the smallest.', at: { x: 0, y: 0 }, params: { view: [1180, 420, 1.45] } });
  X.node({ id: 'desk', type: 'desk', about: 'The desk\'s bare paper.', at: { x: 800, y: 450 } });
  X.node({ id: 'cent', type: 'century', about: 'SC 08\'s path and bars, leaving.', at: { x: 800, y: 450 } });
  X.node({ id: 'two', type: 'twofunds', about: 'Thirty years at the same 10% average: $100 in the bond fund grows to $1,599, in global stocks to $1,228, in tech or crypto it shrinks to $3.61.', means: 'the drag in dollars', at: { x: 800, y: 450 } });
  X.node({ id: 'daily', type: 'daily', about: 'A year of ±4% days walks from $100 to $82; with 20% a year in it, back to $100.', means: 'at 64% it has to average 20% to stand still', at: { x: 800, y: 450 } });
  X.node({ id: 'halve', type: 'halve', about: 'A fund\'s volatility row and its swing; the sum 16 × 16, ÷ 2, ÷ 100 on lined paper; three investments with strips as long as their drag.', means: 'square it, halve it: the points a year it costs', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'The one sun band; its place and size follow the words.', at: { x: 800, y: 450 } });

  for (const [ch, v] of [['in', 1], ['head', 1], ['lay', 101], ['tags', 3], ['avg', 1], ['glass', 1], ['band', 1], ['bell', 1], ['square', 1], ['half', 1], ['rule', 1.8], ['fold', 1], ['actual', 1], ['tick', 1], ['loop19', 1], ['cardsOut', 1], ['small', 1], ['tagsOut', 1], ['lens', 1], ['lensOut', 1], ['night', 1], ['avgC', 1], ['realC', 1], ['voidK', 1]]) k('cent', ch, 0, v);
  go('cent', 'at.x', .05, 1.05, 800, -1100, 'eio'); go('cent', 'in', 1.05, 1.1, 1, 0);
  // in the head: 16 × 16, halved, over a hundred
  const best = T('best'), head = T('head'), funds = T('fund\'s', 0, 'p0901'), vol = T('volatility', 0, 'p0901'), size = T('size', 0, 'p0901'), typ = T('typical', 0, 'p0901'), swg = T('swing', 0, 'p0901'), square = T('square', 0, 'p0901'), halve = T('halve', 0, 'p0901'), div = T('divide', 0, 'p0901'), hund = T('hundred', 0, 'p0901'), pts = T('points', 0, 'p0901'), loses = T('loses', 0, 'p0901');
  k('halve', 'in', 0, 1); k('halve', 'at.x', 0, 2700); go('halve', 'at.x', .05, 1.05, 2700, 800, 'eio'); go('halve', 'head', .35, .95, 0, 1);
  go('halve', 'row', 1.0, 1.7, 0, 1, 'linear'); go('halve', 'swing', size - .1, swg + .3, 0, 1, 'linear');
  go('halve', 'tiles', square - .5, square + .1, 0, 1, 'linear'); go('halve', 'n256', square, halve - .2, 0, 1, 'linear'); go('halve', 'half', halve, div - .05, 0, 1, 'linear'); go('halve', 'n128', halve + .35, div + .05, 0, 1); go('halve', 'div', div + .1, hund + .6, 0, 1, 'linear'); go('halve', 'res', pts - .15, T('year', 0, 'p0901') + .5, 0, 1, 'linear');
  X.beat(funds, ['halve'], '16 × 16 = 256, ÷ 2 = 128, ÷ 100: 1.28 points a year');
  k('camera', 'view', 0, [1180, 420, 1.45]); k('camera', 'view', 1.05, [925, 236, 1.32], 'eio'); k('camera', 'view', funds, [928, 238, 1.33], 'linear'); k('camera', 'view', typ, [1000, 420, 1.3], 'eio'); k('camera', 'view', square - .3, [1004, 420, 1.31], 'linear'); k('camera', 'view', square + .5, [814, 520, 1.04], 'eio'); k('camera', 'view', halve + .6, [816, 522, 1.042], 'linear'); k('camera', 'view', hund, [816, 540, 1.05], 'eio'); k('camera', 'view', loses, [817, 541, 1.052], 'linear'); k('camera', 'view', E('moving', 0, 'p0901') + .1, [818, 542, 1.054], 'linear');   // (the card whole at the left, ±16% clear of the right edge)
  // three investments
  const eight = T('eight', 0, 'p0903');
  const tri = T('three', 0, 'p0902'), bond = T('bond', 0, 'p0902'), n8 = T('8', 0, 'p0902'), third = T('third'), glob = T('global'), n16 = T('16', 0, 'p0902'), n13 = T('13', 0, 'p0902'), tech = T('tech'), n64 = T('64', 0, 'p0902'), tw = T('twenty', 0, 'p0902'), every = T('every', 0, 'p0902');
  go('halve', 'out', T('try', 0, 'p0902') - .25, tri - .1, 0, 1, 'linear'); go('halve', 'line', tri - .2, tri + .5, 0, 1, 'linear');
  k('halve', 'cards', 0, 0); k('halve', 'cards', tri - .1, 0); k('halve', 'cards', T('investments') + .5, 3, 'linear');
  k('halve', 'squares', 0, 0); k('halve', 'labels', 0, 0); [[n8, third, 0], [n16, n13, 1], [n64, tw, 2]].forEach(([t0, t1, i]) => { k('halve', 'squares', t0 - .1, i); k('halve', 'squares', t0 + .8, i + 1, 'linear'); k('halve', 'labels', t1 - .2, i); k('halve', 'labels', t1 + .5, i + 1, 'linear'); });
  X.beat(tri, ['halve'], '8% costs 0.3 points, 16% 1.3, 64% 20');
  k('camera', 'view', T('try', 0, 'p0902') - .2, [818, 542, 1.054]); k('camera', 'view', tri, [800, 470, 1.0], 'eio'); k('camera', 'view', bond - .2, [800, 472, 1.0]); k('camera', 'view', bond + .6, [520, 680, 1.55], 'eio'); k('camera', 'view', glob - .2, [524, 680, 1.56], 'linear'); k('camera', 'view', glob + .6, [540, 676, 1.5], 'eio'); k('camera', 'view', tech - .2, [544, 676, 1.51], 'linear'); go('halve', 'head', typ - .3, typ + .3, 1, 0); go('halve', 'head', tech + .7, tech + 1.1, 0, 1); go('halve', 'head', eight - .55, eight - .15, 1, 0); k('camera', 'view', tech + .7, [880, 462, 1.04], 'eio'); k('camera', 'view', every, [880, 462, 1.045], 'linear');
  // eight times, sixty-four times
  const bf = T('bond', 0, 'p0903'), n64x = T('sixty-four'), drag = T('drag', 0, 'p0903'), bec = T('because'), sqr = T('square', 0, 'p0903'), at64 = T('at', 0, 'p0903'), yr = T('year', 0, 'p0903'), four = T('4', 0, 'p0903'), day = T('day', 0, 'p0903'), avg = T('average', 0, 'p0903'), twy = T('20', 0, 'p0903'), just = T('just', 0, 'p0903'), still = T('still', 0, 'p0903');
  go('halve', 'x8', eight - .1, bf + .6, 0, 1, 'linear'); go('halve', 'x64', n64x - .1, bec + .2, 0, 1, 'linear');
  k('camera', 'view', eight - .2, [880, 462, 1.045]); k('camera', 'view', eight + .6, [840, 496, 1.06], 'eio'); k('camera', 'view', sqr, [842, 496, 1.065], 'linear');
  X.beat(eight, ['halve'], 'eight times the swing, sixty-four times the drag');
  k('daily', 'in', 0, 0); k('daily', 'in', at64 - .6, 1); k('daily', 'at.x', 0, 2700); go('halve', 'at.x', at64 - .5, at64 + .65, 800, -1100, 'eio'); go('daily', 'at.x', at64 - .5, at64 + .65, 2700, 800, 'eio'); go('halve', 'in', at64 + .65, at64 + .7, 1, 0);
  go('daily', 'eq', yr - .1, four + .3, 0, 1, 'linear'); go('daily', 'walk', yr + .4, avg - .1, 0, 1, 'linear'); go('daily', 'tag', day - .1, day + .5, 0, 1); go('daily', 'l82', avg - .15, avg + .35, 0, 1); go('daily', 'need', twy - .25, twy + .4, 0, 1, 'linear'); go('daily', 'up', twy + .5, still + .1, 0, 1, 'linear'); go('daily', 'l100', still - .05, still + .4, 0, 1);
  X.beat(at64, ['daily'], '±4% a day turns $100 into $82; 20% a year only stands still');
  k('camera', 'view', at64 - .5, [842, 496, 1.065]); k('camera', 'view', at64 + .65, [800, 450, 1.0], 'eio'); k('camera', 'view', avg, [806, 450, 1.015], 'linear'); k('camera', 'view', still + .3, [810, 450, 1.02], 'linear');
  // thirty years at the same average, three stacks of money
  const nw = T('now', 0, 'p0904'), same = T('same', 0, 'p0904'), n10 = T('10', 0, 'p0904'), thirty = T('thirty'), hun = T('hundred', 0, 'p0904'), sixt = T('sixteen'), glob2 = T('global', 0, 'p0904'), twelve = T('twelve'), tech2 = T('tech', 0, 'p0904'), shr = T('shrinks'), four4 = T('four', 0, 'p0904');
  k('two', 'in', 0, 0); k('two', 'in', nw - .6, 1); k('two', 'at.x', 0, 2700); go('daily', 'at.x', nw - .45, nw + .75, 800, -1100, 'eio'); go('two', 'at.x', nw - .45, nw + .75, 2700, 800, 'eio'); go('daily', 'in', nw + .75, nw + .8, 1, 0);
  go('two', 'base', nw - .1, nw + .6, 0, 1, 'linear'); k('two', 'names', 0, 0); k('two', 'names', nw + .1, 0); k('two', 'names', same + .2, 3, 'linear'); go('two', 'slip', same - .1, n10 + .4, 0, 1, 'linear'); go('two', 'ref', thirty - .2, thirty + .7, 0, 1, 'linear');
  k('two', 'year', 0, 0); k('two', 'year', hun - .2, 0); k('two', 'year', glob2 + .3, 30, 'linear');
  k('two', 'vals', 0, 0); k('two', 'vals', nw + .4, 0); k('two', 'vals', nw + 1.1, 3, 'linear'); go('two', 'loop', four4 - .2, four4 + .5, 0, 1, 'linear');
  X.beat(nw, ['two'], 'the same 10% average for thirty years: $1,599, $1,228 and $3.61');
  k('camera', 'view', nw - .45, [810, 450, 1.02]); k('camera', 'view', nw + .75, [889, 548, 1.24], 'eio'); k('camera', 'view', hun - .2, [891, 548, 1.245], 'linear'); k('camera', 'view', glob2 + .3, [880, 500, 1.12], 'eio'); k('camera', 'view', tech2 - .2, [884, 500, 1.13], 'linear'); k('camera', 'view', four4 + .2, [890, 548, 1.22], 'eio'); k('camera', 'view', L, [892, 550, 1.23], 'linear');
  X.lightFrom(780, 640, 1080);
  X.light(.2, 800, 450, 1100, .9); X.light(funds, 1080, 420, 1000); X.light(square - .3, 440, 520, 960); X.light(div, 900, 600, 1060); X.light(tri - .2, 800, 560, 1120); X.light(bond, 380, 620, 880); X.light(glob, 700, 620, 880); X.light(tech, 1180, 500, 980); X.light(eight, 1200, 580, 960); X.light(at64, 800, 450, 1120); X.light(avg, 1000, 480, 1060); X.light(nw, 800, 450, 1120); X.light(tech2 - .3, 1180, 620, 960);
  return { key: 'square-it-halve-it@collage', graph: X.done('Ep 2 SC 09 staged by hand after the creator\'s keyframes (scripts/sff3d/ep2/takes/09-square-it-halve-it.mjs).') };
}
